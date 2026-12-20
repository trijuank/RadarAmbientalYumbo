import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler';

export interface AuthAdmin {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthAdmin;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Se requiere autenticación para acceder a este recurso.'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Token de autenticación vacío o inválido.'));
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    next(new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET no está configurado en el servidor.'));
    return;
  }

  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload;
    if (!payload.sub || typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
      next(new AppError(401, 'UNAUTHORIZED', 'Token de autenticación inválido.'));
      return;
    }

    req.admin = { id: payload.sub, email: payload.email };
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Token inválido o expirado.'));
  }
}

