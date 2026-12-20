import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import * as turnstileService from '../src/services/turnstileService';

let counterValue = 0;
const reportUpdateMock = vi.fn().mockResolvedValue({});

vi.mock('../src/lib/prisma', () => ({
  prisma: {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    report: {
      update: (...args: unknown[]) => reportUpdateMock(...args),
    },
    $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        counter: {
          upsert: vi.fn(async () => {
            counterValue += 1;
            return { year: 2026, value: counterValue };
          }),
        },
        report: {
          create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
            id: `uuid-${counterValue}`,
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          })),
        },
      };
      return cb(tx);
    }),
  },
}));

const validPayload = {
  nombre: 'María José Peña',
  celular: '+573001234567',
  correo: 'maria@example.com',
  tipoDocumento: 'CC',
  numeroDocumento: '1144098765',
  tipoAlerta: 'QUEMA',
  descripcion: 'Se observa una quema de residuos plásticos cerca del humedal desde temprano.',
  direccion: 'Calle 15 # 4-23',
  barrio: 'Belalcázar',
  duracion: 'HOY',
  duracionDetalle: 'Desde las 6:00 am',
  consentimiento: true,
  turnstileToken: 'valid-token',
};

describe('API /api/health y /api/reports', () => {
  beforeEach(() => {
    counterValue = 0;
    reportUpdateMock.mockClear();
    process.env.MAIL_DISABLED = 'true';
    vi.restoreAllMocks();
  });

  it('GET /api/health responde 200 sin tocar BD', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/reports rechaza honeypot con 400 genérico', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/reports')
      .send({ ...validPayload, website: 'http://spam.example.com' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(counterValue).toBe(0);
  });

  it('POST /api/reports falla cerrado si Turnstile devuelve false', async () => {
    vi.spyOn(turnstileService, 'verifyTurnstileToken').mockResolvedValue(false);
    const app = createApp();

    const res = await request(app).post('/api/reports').send(validPayload);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('TURNSTILE_FAILED');
    expect(counterValue).toBe(0);
  });

  it('POST /api/reports genera radicados concurrentes sin duplicados', async () => {
    vi.spyOn(turnstileService, 'verifyTurnstileToken').mockResolvedValue(true);
    const app = createApp();

    const responses = await Promise.all([
      request(app).post('/api/reports').set('X-Forwarded-For', '10.0.0.1').send(validPayload),
      request(app).post('/api/reports').set('X-Forwarded-For', '10.0.0.2').send(validPayload),
      request(app).post('/api/reports').set('X-Forwarded-For', '10.0.0.3').send(validPayload),
    ]);

    const codes = responses.map((r) => {
      expect(r.status).toBe(201);
      return r.body.code as string;
    });

    expect(new Set(codes).size).toBe(3);
  });

  it('POST /api/reports aplica rate limit: la 6.ª petición devuelve 429', async () => {
    vi.spyOn(turnstileService, 'verifyTurnstileToken').mockResolvedValue(true);
    const app = createApp();
    const ip = '192.168.100.50';

    for (let i = 0; i < 5; i++) {
      const res = await request(app).post('/api/reports').set('X-Forwarded-For', ip).send(validPayload);
      expect(res.status).toBe(201);
    }

    const sixth = await request(app).post('/api/reports').set('X-Forwarded-For', ip).send(validPayload);
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('POST /api/reports responde 201, guarda el reporte y marca correos FALLIDO si Brevo falla o hace timeout', async () => {
    vi.spyOn(turnstileService, 'verifyTurnstileToken').mockResolvedValue(true);
    process.env.MAIL_DISABLED = 'false';
    process.env.BREVO_API_KEY = 'test-api-key';
    process.env.MAIL_FROM_EMAIL = 'remitente@example.com';
    process.env.MAIL_FROM_NAME = 'Alertas Ambientales Yumbo';
    process.env.ADMIN_NOTIFY_EMAIL = 'admin@example.com';

    const abortError = new Error('The operation was aborted.');
    abortError.name = 'AbortError';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(abortError);

    const app = createApp();
    const res = await request(app)
      .post('/api/reports')
      .set('X-Forwarded-For', '10.10.10.99')
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^YUM-\d{4}-0001$/);
    expect(counterValue).toBe(1);
    expect(reportUpdateMock).toHaveBeenCalledWith({
      where: { id: 'uuid-1' },
      data: {
        correoAdminEstado: 'FALLIDO',
        correoUsuarioEstado: 'FALLIDO',
      },
    });
  });
});

