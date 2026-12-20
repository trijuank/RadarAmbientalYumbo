import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { createApp } from '../src/app';

const TEST_SECRET = 'test-jwt-secret-fase3';

const mockReports = [
  {
    id: 'rep-1',
    anio: 2026,
    consecutivo: 1,
    code: 'YUM-2026-0001',
    nombre: 'Ana Gómez',
    celular: '3001112233',
    correo: 'ana@example.com',
    tipoDocumento: 'CC',
    numeroDocumento: '1144000111',
    tipoAlerta: 'QUEMA',
    descripcion: 'Quema de llantas cerca al río Yumbo',
    direccion: 'Calle 10 # 5-12',
    barrio: 'Belalcázar',
    duracion: 'HOY',
    duracionDetalle: null,
    latitud: null,
    longitud: null,
    estado: 'NUEVO',
    consentimientoAt: new Date('2026-12-20T05:00:00.000Z'),
    politicaVersion: '1.0',
    correoAdminEstado: 'ENVIADO',
    correoUsuarioEstado: 'ENVIADO',
    // 2026-12-20 00:00:00 en America/Bogota (UTC-5)
    createdAt: new Date('2026-12-20T05:00:00.000Z'),
    updatedAt: new Date('2026-12-20T05:00:00.000Z'),
  },
  {
    id: 'rep-2',
    anio: 2026,
    consecutivo: 2,
    code: 'YUM-2026-0002',
    nombre: '=CMD("calc")',
    celular: '3004445566',
    correo: 'carlos@example.com',
    tipoDocumento: 'CC',
    numeroDocumento: '1144000222',
    tipoAlerta: 'RUIDO',
    descripcion: '+Exceso de ruido industrial en la madrugada',
    direccion: 'Carrera 4 # 8-20',
    barrio: 'La Estancia',
    duracion: 'VARIOS_DIAS',
    duracionDetalle: '@noche',
    latitud: null,
    longitud: null,
    estado: 'EN_REVISION',
    consentimientoAt: new Date('2026-12-20T04:59:59.999Z'),
    politicaVersion: '1.0',
    correoAdminEstado: 'PENDIENTE',
    correoUsuarioEstado: 'PENDIENTE',
    // 2026-12-19 23:59:59.999 en America/Bogota (UTC-5)
    createdAt: new Date('2026-12-20T04:59:59.999Z'),
    updatedAt: new Date('2026-12-20T04:59:59.999Z'),
  },
];

const findManyMock = vi.fn();
const countMock = vi.fn();
const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const adminFindUniqueMock = vi.fn();

vi.mock('../src/lib/prisma', () => ({
  prisma: {
    admin: {
      findUnique: (...args: unknown[]) => adminFindUniqueMock(...args),
    },
    report: {
      findMany: (...args: unknown[]) => findManyMock(...args),
      count: (...args: unknown[]) => countMock(...args),
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      update: (...args: unknown[]) => updateMock(...args),
    },
  },
}));

function makeToken() {
  return jwt.sign({ email: 'admin@yumbo.gov.co' }, TEST_SECRET, {
    subject: 'admin-uuid-1',
    expiresIn: '8h',
  });
}

describe('API Admin y Auth (Fase 3)', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = '8h';
    findManyMock.mockReset();
    countMock.mockReset();
    findUniqueMock.mockReset();
    updateMock.mockReset();
    adminFindUniqueMock.mockReset();
  });

  it('deniega acceso sin token a rutas /api/admin/*', async () => {
    const app = createApp();

    const listRes = await request(app).get('/api/admin/reports');
    expect(listRes.status).toBe(401);
    expect(listRes.body.error.code).toBe('UNAUTHORIZED');

    const exportRes = await request(app).get('/api/admin/reports/export');
    expect(exportRes.status).toBe(401);

    const detailRes = await request(app).get('/api/admin/reports/rep-1');
    expect(detailRes.status).toBe(401);

    const patchRes = await request(app)
      .patch('/api/admin/reports/rep-1/status')
      .send({ estado: 'ATENDIDO' });
    expect(patchRes.status).toBe(401);
  });

  it('POST /api/auth/login devuelve JWT con credenciales válidas y 401 genérico si son inválidas', async () => {
    const hash = await bcrypt.hash('Secreto123!', 12);
    adminFindUniqueMock.mockResolvedValue({
      id: 'admin-uuid-1',
      email: 'admin@yumbo.gov.co',
      passwordHash: hash,
    });

    const app = createApp();

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@yumbo.gov.co', password: 'Secreto123!' });
    expect(okRes.status).toBe(200);
    expect(typeof okRes.body.token).toBe('string');
    expect(okRes.body.admin.email).toBe('admin@yumbo.gov.co');

    const badPassRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@yumbo.gov.co', password: 'OtraPassword' });
    expect(badPassRes.status).toBe(401);
    expect(badPassRes.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('GET /api/admin/reports aplica filtros combinados y paginación', async () => {
    findManyMock.mockResolvedValue([mockReports[0]]);
    countMock.mockResolvedValue(1);

    const app = createApp();
    const res = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${makeToken()}`)
      .query({
        q: 'quema',
        barrio: 'belalc',
        tipoAlerta: 'QUEMA',
        estado: 'NUEVO',
        page: '2',
        pageSize: '10',
      });

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.page).toBe(2);
    expect(res.body.pageSize).toBe(10);

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'desc' },
        skip: 10,
        take: 10,
        where: expect.objectContaining({
          tipoAlerta: 'QUEMA',
          estado: 'NUEVO',
          barrio: { contains: 'belalc', mode: 'insensitive' },
          OR: expect.any(Array),
        }),
      })
    );
  });

  it('GET /api/admin/reports filtra fechas en zona America/Bogota (borde de medianoche)', async () => {
    findManyMock.mockResolvedValue([mockReports[0]]);
    countMock.mockResolvedValue(1);

    const app = createApp();
    const res = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${makeToken()}`)
      .query({
        desde: '2026-12-20',
        hasta: '2026-12-20',
      });

    expect(res.status).toBe(200);
    const callArg = findManyMock.mock.calls[0][0];
    // 2026-12-20 00:00:00-05:00 -> 2026-12-20T05:00:00.000Z
    expect(callArg.where.createdAt.gte.toISOString()).toBe('2026-12-20T05:00:00.000Z');
    // 2026-12-20 23:59:59.999-05:00 -> 2026-12-21T04:59:59.999Z
    expect(callArg.where.createdAt.lte.toISOString()).toBe('2026-12-21T04:59:59.999Z');
  });

  it('GET /api/admin/reports/export devuelve CSV UTF-8 con BOM y escapa fórmulas', async () => {
    findManyMock.mockResolvedValue([mockReports[1]]);

    const app = createApp();
    const res = await request(app)
      .get('/api/admin/reports/export')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text.startsWith('\uFEFF')).toBe(true);
    // '=CMD("calc")' debe estar prefijado con apóstrofe y escapado con comillas dobles
    expect(res.text).toContain('"\'=CMD(""calc"")"');
    expect(res.text).toContain("'+Exceso de ruido industrial en la madrugada");
    expect(res.text).toContain("'@noche");
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 5000,
      })
    );
  });

  it('PATCH /api/admin/reports/:id/status actualiza el estado correctamente', async () => {
    findUniqueMock.mockResolvedValue(mockReports[0]);
    updateMock.mockResolvedValue({ ...mockReports[0], estado: 'ATENDIDO' });

    const app = createApp();
    const res = await request(app)
      .patch('/api/admin/reports/rep-1/status')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({ estado: 'ATENDIDO' });

    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('ATENDIDO');
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 'rep-1' },
      data: { estado: 'ATENDIDO' },
    });
  });
});

