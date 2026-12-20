import rateLimit from 'express-rate-limit';

export const reportRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Has enviado demasiados reportes. Por favor intenta de nuevo en una hora.',
      },
    });
  },
});

