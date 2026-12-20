import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { loginRateLimiter } from '../middleware/rateLimit';
import { AppError } from '../middleware/errorHandler';
import { loginSchema } from '../schemas/authSchema';

const router = Router();

router.post('/auth/login', loginRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new AppError(400, 'VALIDATION_ERROR', 'Revisa los datos de inicio de sesión.', details));
      return;
    }

    const { email, password } = parsed.data;
    const admin = await prisma.admin.findUnique({ where: { email } });

    if (!admin) {
      next(new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña inválidos.'));
      return;
    }

    const passwordValid = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordValid) {
      next(new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña inválidos.'));
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      next(new AppError(500, 'CONFIG_ERROR', 'JWT_SECRET no está configurado en el servidor.'));
      return;
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN || '8h') as SignOptions['expiresIn'];
    const token = jwt.sign({ email: admin.email }, secret, {
      subject: admin.id,
      expiresIn,
    });

    res.status(200).json({
      token,
      admin: {
        id: admin.id,
        email: admin.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

