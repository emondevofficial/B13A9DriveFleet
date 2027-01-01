import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env.ts';
import { googleCallback } from './controllers/authController.ts';
import { verifyCsrfForMutations } from './middleware/auth.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { authRouter } from './routes/authRoutes.ts';
import { bookingRouter } from './routes/bookingRoutes.ts';
import { carRouter } from './routes/carRoutes.ts';
import { userRouter } from './routes/userRoutes.ts';
import { asyncHandler } from './utils/asyncHandler.ts';
import { getTrustedOriginHost } from './utils/security.ts';

function buildAllowedOrigins(): Set<string> {
  const list = [...env.clientOrigins];
  if (!env.isProd) {
    list.push(`http://localhost:${env.port}`, `http://127.0.0.1:${env.port}`);
  }
  return new Set(list.map((item) => item.toLowerCase()));
}

export function createExpressApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = buildAllowedOrigins();
  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin) {
        callback(null, { origin: true, credentials: true });
        return;
      }

      try {
        const parsed = new URL(origin);
        const normalizedOrigin = parsed.origin.toLowerCase();
        const originHost = parsed.host.toLowerCase();
        const trustedHost = getTrustedOriginHost(req);

        if (allowedOrigins.has(normalizedOrigin) || (trustedHost && originHost === trustedHost)) {
          callback(null, {
            origin: true,
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
          });
          return;
        }
      } catch {
        // Reject malformed origins
      }

      const corsError = new Error('Origin not allowed by CORS') as Error & { status?: number };
      corsError.status = 403;
      callback(corsError, { origin: false });
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', verifyCsrfForMutations);

  // API root info (prevents GET /api from returning 404)
  app.get('/api', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'DriveFleet API',
      endpoints: [
        '/api/health',
        '/api/auth/config',
        '/api/auth/url',
        '/api/auth/register',
        '/api/auth/login',
        '/api/auth/google',
        '/api/auth/logout',
        '/api/auth/me',
        '/api/cars',
        '/api/cars/my-cars',
        '/api/cars/:id',
        '/api/bookings/my-bookings',
        '/api/bookings',
        '/api/bookings/:id',
        '/api/users/me',
      ],
    });
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'DriveFleet API' });
  });

  // OAuth 2.0 callback routes (with and without trailing slash)
  app.get(['/auth/callback', '/auth/callback/'], asyncHandler(googleCallback));

  // REST API routes
  app.use('/api/auth', authRouter);
  app.use('/api/cars', carRouter);
  app.use('/api/bookings', bookingRouter);
  app.use('/api/users', userRouter);

  // Unknown API endpoints return JSON 404 (never HTML SPA fallback)
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
      method: req.method,
      path: req.originalUrl,
    });
  });

  app.use(errorHandler);

  return app;
}
