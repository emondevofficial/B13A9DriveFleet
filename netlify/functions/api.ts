import serverless from 'serverless-http';
import { connectDatabase } from '../../server/config/db.ts';
import { createExpressApp } from '../../server/createApp.ts';
import { seedInitialCarsIfEmpty } from '../../server/services/dataStore.ts';

const FUNCTION_PREFIX = '/.netlify/functions/api';

const app = createExpressApp();
const serverlessHandler = serverless(app);

let initPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDatabase();
      await seedInitialCarsIfEmpty();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function normalizeEventPath(rawPath: string | undefined): string {
  let cleaned = (rawPath || '/').trim();
  if (cleaned.startsWith(FUNCTION_PREFIX)) {
    cleaned = cleaned.slice(FUNCTION_PREFIX.length);
  }
  if (!cleaned || cleaned === '/') {
    return '/api';
  }
  if (!cleaned.startsWith('/')) {
    cleaned = `/${cleaned}`;
  }
  // Keep /api, /api/*, and /auth/callback* untouched
  if (
    cleaned === '/api' ||
    cleaned.startsWith('/api/') ||
    cleaned === '/auth/callback' ||
    cleaned.startsWith('/auth/callback/')
  ) {
    return cleaned;
  }
  // Support direct function calls like /.netlify/functions/api/cars or /.netlify/functions/api/health
  return `/api${cleaned}`;
}

export interface NetlifyEvent {
  path?: string;
  rawPath?: string;
  rawUrl?: string;
  httpMethod?: string;
  headers?: Record<string, string | undefined>;
  queryStringParameters?: Record<string, string | undefined> | null;
  multiValueQueryStringParameters?: Record<string, string[] | undefined> | null;
  body?: string | null;
  isBase64Encoded?: boolean;
  [key: string]: unknown;
}

export async function handler(event: NetlifyEvent, context: Record<string, unknown>) {
  if (context && typeof context === 'object') {
    context.callbackWaitsForEmptyEventLoop = false;
  }

  await ensureInitialized();

  const normalizedPath = normalizeEventPath(event.path || event.rawPath);
  const normalizedEvent: NetlifyEvent = {
    ...event,
    path: normalizedPath,
    ...(event.rawPath ? { rawPath: normalizedPath } : {}),
  };

  return serverlessHandler(normalizedEvent as never, context as never);
}
