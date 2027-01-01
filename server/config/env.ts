import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

function normalizeUrl(raw: string | undefined): string {
  return (raw || '').trim().replace(/\/+$/, '');
}

function parseOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        return new URL(entry).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

const port = Number(process.env.PORT) || 3000;
const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const appUrl = normalizeUrl(process.env.APP_URL);
const rawClientUrl = normalizeUrl(process.env.CLIENT_URL) || appUrl || `http://localhost:${port}`;
const clientOrigins = Array.from(new Set([...parseOrigins(rawClientUrl), ...parseOrigins(appUrl)]));
const generatedJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  port,
  nodeEnv,
  isProd,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || generatedJwtFallback,
  hasCustomJwtSecret: Boolean((process.env.JWT_SECRET || '').trim()),
  clientUrl: rawClientUrl,
  clientOrigins,
  appUrl,
  googleClientId: (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  cookieName: 'drivefleet_token',
};

export function validateEnv(): void {
  const warnings: string[] = [];

  if (!env.appUrl && isProd) {
    warnings.push('APP_URL is not set; OAuth redirect URIs may fall back to localhost.');
  }
  if (!env.googleClientId) {
    warnings.push('GOOGLE_CLIENT_ID is not set; Google Sign-In is disabled.');
  }
  if (!env.googleClientSecret) {
    warnings.push('GOOGLE_CLIENT_SECRET is not set; server-side OAuth code flow is disabled.');
  }
  if (isProd && !env.hasCustomJwtSecret) {
    warnings.push('JWT_SECRET is not set; using an ephemeral in-memory signing key.');
  }
  if (!env.mongodbUri) {
    warnings.push('MONGODB_URI is not set; using local persistent JSON store.');
  }

  console.log(
    `[config] DriveFleet starting (${env.nodeEnv}) on port ${env.port} | CLIENT_URL=${env.clientUrl || '(unset)'} | Google OAuth=${env.googleClientId && env.googleClientSecret ? 'enabled' : 'incomplete'}`,
  );
  for (const warning of warnings) {
    console.warn(`[config] ${warning}`);
  }
}
