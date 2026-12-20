import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from './routes/health';
import reportsRouter from './routes/reports';
import authRouter from './routes/auth';
import adminRouter from './routes/admin';
import { errorHandler, AppError } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  // Render está detrás de un proxy inverso
  app.set('trust proxy', 1);

  app.use(helmet());

  const rawFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const normalizedFrontendUrl = rawFrontendUrl.replace(/\/+$/, '');

  app.use(
    cors({
      origin: normalizedFrontendUrl,
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Rechazar content-types no JSON en peticiones con cuerpo
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json')) {
      next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'El Content-Type debe ser application/json.'));
      return;
    }
    next();
  });

  app.use(express.json({ limit: '10kb' }));

  app.use('/api', healthRouter);
  app.use('/api', reportsRouter);
  app.use('/api', authRouter);
  app.use('/api', adminRouter);

  app.use(errorHandler);

  return app;
}

