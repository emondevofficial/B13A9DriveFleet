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

const PRODUCTION_FRONTEND_ORIGIN = 'https://b13a9drivefleet.netlify.app';
const port = Number(process.env.PORT) || 3000;
const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const isNetlify = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const isLocalhostUrl = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);

const explicitAppUrl = normalizeUrl(process.env.APP_URL);
const netlifyUrl = normalizeUrl(process.env.URL) || normalizeUrl(process.env.SITE_URL);
const resolvedAppUrl =
  (explicitAppUrl && !((isProd || isNetlify) && isLocalhostUrl(explicitAppUrl)) ? explicitAppUrl : '') ||
  (netlifyUrl && !((isProd || isNetlify) && isLocalhostUrl(netlifyUrl)) ? netlifyUrl : '');

const rawClientUrl =
  normalizeUrl(process.env.CLIENT_URL) ||
  (isProd || isNetlify ? PRODUCTION_FRONTEND_ORIGIN : resolvedAppUrl || `http://localhost:${port}`);
const clientOrigins = Array.from(
  new Set([
    ...parseOrigins(rawClientUrl),
    ...parseOrigins(resolvedAppUrl),
    PRODUCTION_FRONTEND_ORIGIN,
  ]),
);
const generatedJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  port,
  nodeEnv,
  isProd,
  isNetlify,
  productionOrigin: PRODUCTION_FRONTEND_ORIGIN,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || generatedJwtFallback,
  hasCustomJwtSecret: Boolean((process.env.JWT_SECRET || '').trim()),
  clientUrl: rawClientUrl,
  clientOrigins,
  appUrl: resolvedAppUrl,
  googleClientId: (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  cookieName: 'drivefleet_token',
};

export function validateEnv(): void {
  const warnings: string[] = [];

  if (!env.appUrl && isProd && !isNetlify) {
    warnings.push('APP_URL is not set; OAuth redirect URI will fall back to CLIENT_URL or production origin.');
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
