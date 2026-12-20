import { Router } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// Liveness simple sin tocar la BD (para UptimeRobot)
router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness con BD (uso manual para despertar Neon)
router.get('/health/db', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', db: 'connected' });
  } catch {
    res.status(503).json({
      error: {
        code: 'DB_UNAVAILABLE',
        message: 'La base de datos no está disponible en este momento.',
      },
    });
  }
});

export default router;

