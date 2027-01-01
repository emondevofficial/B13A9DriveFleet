import path from 'path';
import express from 'express';
import { connectDatabase } from './server/config/db.ts';
import { env, validateEnv } from './server/config/env.ts';
import { createExpressApp } from './server/createApp.ts';
import { seedInitialCarsIfEmpty } from './server/services/dataStore.ts';

async function startServer() {
  validateEnv();

  const app = createExpressApp();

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
