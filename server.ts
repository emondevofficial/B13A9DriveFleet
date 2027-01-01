import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { connectDatabase } from './server/config/db.ts';
import { env } from './server/config/env.ts';
import { googleCallback } from './server/controllers/authController.ts';
import { verifyCsrfForMutations } from './server/middleware/auth.ts';
import { errorHandler } from './server/middleware/errorHandler.ts';
import { authRouter } from './server/routes/authRoutes.ts';
import { bookingRouter } from './server/routes/bookingRoutes.ts';
import { carRouter } from './server/routes/carRoutes.ts';
import { userRouter } from './server/routes/userRoutes.ts';
import { seedInitialCarsIfEmpty } from './server/services/dataStore.ts';
import { asyncHandler } from './server/utils/asyncHandler.ts';

function buildAllowedOrigins(): string[] {
  const list = [
    env.clientUrl,
    env.appUrl,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter(Boolean);
  return Array.from(new Set(list));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = buildAllowedOrigins();
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        // Allow same-host proxy/preview origins without wildcarding arbitrary sites
        try {
          const parsed = new URL(origin);
          if (parsed.hostname.endsWith('.run.app') || parsed.hostname === 'localhost') {
            callback(null, true);
            return;
          }
        } catch {
          // Reject malformed origins
        }
        const corsError = new Error('Origin not allowed by CORS') as Error & { status?: number };
        corsError.status = 403;
        callback(corsError);
      },
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', verifyCsrfForMutations);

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

  // Unknown API endpoints return JSON 404
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(errorHandler);

  // Database initialization & initial fleet seed
  await connectDatabase();
  await seedInitialCarsIfEmpty();

  // Serve frontend: Vite middleware in development, static dist/ in production
  if (!env.isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`DriveFleet server listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DriveFleet server:', err);
  process.exit(1);
});
