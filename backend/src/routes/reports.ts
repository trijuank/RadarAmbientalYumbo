import { Router, Request, Response, NextFunction } from 'express';
import { reportRateLimiter } from '../middleware/rateLimit';
import { reportSchema } from '../schemas/reportSchema';
import { verifyTurnstileToken } from '../services/turnstileService';
import { createReport } from '../services/reportService';
import { notificationService } from '../services/notificationService';
import { isMailDisabled } from '../services/mailService';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Orden obligatorio: rate limit -> honeypot -> Zod -> Turnstile -> guardar
router.post('/reports', reportRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};

    // 1. Honeypot: si trae valor, responder 400 genérico y no guardar
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      throw new AppError(400, 'BAD_REQUEST', 'No se pudo procesar la solicitud.');
    }

    // 2. Validación Zod
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new AppError(400, 'VALIDATION_ERROR', 'Revisa los campos del formulario.', details);
    }

    // 3. Verificación Turnstile (fail-closed)
    const isHuman = await verifyTurnstileToken(parsed.data.turnstileToken, req.ip);
    if (!isHuman) {
      throw new AppError(
        400,
        'TURNSTILE_FAILED',
        'No pudimos verificar que eres una persona. Recarga la verificación e intenta de nuevo.'
      );
    }

    // 4. Guardar reporte en BD dentro de transacción
    const report = await createReport(parsed.data);

    // 5. Notificaciones por correo (en paralelo con Promise.allSettled; no lanza)
    if (!isMailDisabled()) {
      const notifyResult = await notificationService.notifyNewReport(report);
      try {
        await prisma.report.update({
          where: { id: report.id },
          data: {
            correoAdminEstado: notifyResult.admin.success ? 'ENVIADO' : 'FALLIDO',
            correoUsuarioEstado: notifyResult.citizen?.success ? 'ENVIADO' : 'FALLIDO',
          },
        });
      } catch {
        console.error(`[reports] No se pudo actualizar estado de correo (radicado ${report.code})`);
      }
    }

    res.status(201).json({ code: report.code });
  } catch (err) {
    next(err);
  }
});

export default router;

