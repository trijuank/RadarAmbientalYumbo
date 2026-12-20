import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { adminReportsQuerySchema, updateReportStatusSchema } from '../schemas/adminSchema';
import {
  listAdminReports,
  exportAdminReportsCsv,
  getAdminReportById,
  updateAdminReportStatus,
} from '../services/adminReportService';

const router = Router();

router.use('/admin', requireAuth);

// GET /api/admin/reports
router.get('/admin/reports', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = adminReportsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new AppError(400, 'VALIDATION_ERROR', 'Parámetros de consulta inválidos.', details));
      return;
    }

    const result = await listAdminReports(parsed.data);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// IMPORTANTE: declarar /admin/reports/export ANTES de /admin/reports/:id
router.get('/admin/reports/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = adminReportsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new AppError(400, 'VALIDATION_ERROR', 'Parámetros de consulta inválidos.', details));
      return;
    }

    const csv = await exportAdminReportsCsv(parsed.data);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="reportes-yumbo.csv"');
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/reports/:id
router.get('/admin/reports/:id', async (req: Request, res: Response, next: NextFunction) => {
  const reportId = typeof req.params.id === 'string' ? req.params.id : '';
  if (!reportId) {
    next(new AppError(400, 'INVALID_ID', 'ID de reporte inválido.'));
    return;
  }

  try {
    const report = await getAdminReportById(reportId);
    if (!report) {
      next(new AppError(404, 'NOT_FOUND', 'Reporte no encontrado.'));
      return;
    }

    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/reports/:id/status
router.patch('/admin/reports/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  const reportId = typeof req.params.id === 'string' ? req.params.id : '';
  if (!reportId) {
    next(new AppError(400, 'INVALID_ID', 'ID de reporte inválido.'));
    return;
  }

  try {
    const parsed = updateReportStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new AppError(400, 'VALIDATION_ERROR', 'Estado inválido.', details));
      return;
    }

    const existing = await getAdminReportById(reportId);
    if (!existing) {
      next(new AppError(404, 'NOT_FOUND', 'Reporte no encontrado.'));
      return;
    }

    const updated = await updateAdminReportStatus(reportId, parsed.data.estado);
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;

