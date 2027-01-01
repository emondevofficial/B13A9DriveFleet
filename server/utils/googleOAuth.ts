import crypto from 'node:crypto';
import type { Request } from 'express';
import { env } from '../config/env.ts';
import { getTrustedOriginHost } from './security.ts';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CONSUMED_STATES = 2000;

export const OAUTH_STATE_COOKIE_NAME = 'oauth_state_nonce';

export const OAUTH_STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

interface SignedOAuthCookiePayload {
  sh: string; // sha256(state)
  v: string;  // PKCE code_verifier
  r: string;  // validated returnOrigin
  u: string;  // exact redirect_uri sent to Google
  exp: number;
}

const globalStore = globalThis as typeof globalThis & {
  __drivefleetConsumedOAuthStates?: Map<string, number>;
};

const consumedStates = (globalStore.__drivefleetConsumedOAuthStates ??= new Map());

function isLocalhost(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

function getAllowlistedRequestOrigin(req?: Request): string {
  if (!req) return '';
  const host = getTrustedOriginHost(req);
  if (!host) return '';
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    (typeof protoHeader === 'string' && protoHeader.split(',')[0].trim().toLowerCase()) ||
    req.protocol ||
    'https';
  if (proto !== 'https' && proto !== 'http') return '';
  try {
    const candidate = new URL(`${proto}://${host}`).origin.toLowerCase();
    const match = env.clientOrigins.find((allowed) => allowed.toLowerCase() === candidate);
    return match || '';
  } catch {
    return '';
  }
}

export function getAppUrl(req?: Request): string {
  if (env.appUrl) {
    return env.appUrl.replace(/\/+$/, '');
  }
  const reqOrigin = getAllowlistedRequestOrigin(req);
  if (reqOrigin) {
    return reqOrigin.replace(/\/+$/, '');
  }
  if (env.isProd || env.isNetlify) {
    const candidate = env.clientUrl && !isLocalhost(env.clientUrl)
      ? env.clientUrl
      : env.productionOrigin;
    return candidate.replace(/\/+$/, '');
  }
  return `http://localhost:${env.port}`;
}

export function getExpectedOrigin(req?: Request): string {
  return new URL(getAppUrl(req)).origin;
}

export function getGoogleRedirectUri(req?: Request): string {
  return `${getAppUrl(req)}/auth/callback`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function getOAuthSigningKey(): Buffer {
  return crypto.createHash('sha256').update(`drivefleet-oauth-state:${env.jwtSecret}`, 'utf8').digest();
}

function signStatePayload(encodedPayload: string): string {
  return base64Url(crypto.createHmac('sha256', getOAuthSigningKey()).update(encodedPayload, 'utf8').digest());
}

function base64Url(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function resolveAllowedReturnOrigin(candidateOrigin: string | undefined, req?: Request): string {
  const fallback = getExpectedOrigin(req);
  if (!candidateOrigin) return fallback;
  try {
    const normalized = new URL(candidateOrigin).origin.toLowerCase();
    const match = env.clientOrigins.find((allowed) => allowed.toLowerCase() === normalized);
    if (match) return match;
    if (!env.isProd && !env.isNetlify && (normalized === `http://localhost:${env.port}` || normalized === `http://127.0.0.1:${env.port}`)) {
      return normalized;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function createOAuthState(
  returnOrigin?: string,
  redirectUri?: string,
  req?: Request,
): { state: string; nonce: string; codeChallenge: string; redirectUri: string } {
  const state = crypto.randomBytes(32).toString('hex');
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier, 'ascii').digest());
  const exactRedirectUri = (redirectUri || getGoogleRedirectUri(req)).replace(/\/+$/, '');

  const payload: SignedOAuthCookiePayload = {
    sh: sha256Hex(state),
    v: codeVerifier,
    r: resolveAllowedReturnOrigin(returnOrigin, req),
    u: exactRedirectUri,
    exp: Date.now() + STATE_TTL_MS,
  };

  const encoded = base64Url(Buffer.from(JSON.stringify(payload), 'utf8'));
  const signature = signStatePayload(encoded);
  const nonce = `${encoded}.${signature}`;

  return { state, nonce, codeChallenge, redirectUri: exactRedirectUri };
}

function pruneConsumedStates(now: number): void {
  for (const [key, expiresAt] of consumedStates.entries()) {
    if (expiresAt <= now) {
      consumedStates.delete(key);
    }
  }
  while (consumedStates.size >= MAX_CONSUMED_STATES) {
    const oldestKey = consumedStates.keys().next().value;
    if (!oldestKey) break;
    consumedStates.delete(oldestKey);
  }
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieToken: string | undefined,
): { valid: true; codeVerifier: string; returnOrigin: string; redirectUri: string } | { valid: false } {
  if (!incomingState || !cookieToken) return { valid: false };

  const dotIndex = cookieToken.indexOf('.');
  if (dotIndex <= 0 || dotIndex !== cookieToken.lastIndexOf('.')) {
    return { valid: false };
  }

  const encoded = cookieToken.slice(0, dotIndex);
  const signature = cookieToken.slice(dotIndex + 1);
  const expectedSig = signStatePayload(encoded);

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedSigBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedSigBuf.length || !crypto.timingSafeEqual(sigBuf, expectedSigBuf)) {
    return { valid: false };
  }

  let payload: SignedOAuthCookiePayload;
  try {
    payload = JSON.parse(base64UrlDecode(encoded)) as SignedOAuthCookiePayload;
  } catch {
    return { valid: false };
  }

  const now = Date.now();
  if (
    !payload ||
    typeof payload.sh !== 'string' ||
    typeof payload.v !== 'string' ||
    typeof payload.r !== 'string' ||
    typeof payload.u !== 'string' ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= now
  ) {
    return { valid: false };
  }

  const incomingHash = sha256Hex(incomingState);
  const actualBuf = Buffer.from(incomingHash, 'utf8');
  const expectedHashBuf = Buffer.from(payload.sh, 'utf8');
  if (actualBuf.length !== expectedHashBuf.length || !crypto.timingSafeEqual(actualBuf, expectedHashBuf)) {
    return { valid: false };
  }

  pruneConsumedStates(now);
  if (consumedStates.has(incomingHash)) {
    return { valid: false };
  }
  consumedStates.set(incomingHash, payload.exp);

  return {
    valid: true,
    codeVerifier: payload.v,
    returnOrigin: resolveAllowedReturnOrigin(payload.r),
    redirectUri: payload.u,
  };
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedClientId: string,
): Promise<VerifiedGoogleProfile> {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Missing Google ID token.');
  }

  const verifyUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken.trim())}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  let response: Response;
  try {
    response = await fetch(verifyUrl, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error('Google rejected the provided ID token.');
  }

  const payload = (await response.json()) as {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: string | number;
    email?: string;
    email_verified?: string | boolean;
    name?: string;
    picture?: string;
  };

  const validIssuer =
    payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
  const expSeconds = Number(payload.exp);
  const notExpired = Number.isFinite(expSeconds) && expSeconds > Math.floor(Date.now() / 1000);

  if (!validIssuer || payload.aud !== expectedClientId || !notExpired) {
    throw new Error('Google ID token validation failed.');
  }
  if (!emailVerified || !payload.email || !payload.sub) {
    throw new Error('Your Google account email must be verified to sign in.');
  }

  const normalizedEmail = payload.email.toLowerCase().trim();
  return {
    sub: payload.sub,
    email: normalizedEmail,
    name: (payload.name || normalizedEmail.split('@')[0]).trim().slice(0, 80),
    picture: typeof payload.picture === 'string' ? payload.picture.trim() : '',
  };
}

export function mapGoogleErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'access_denied':
      return 'Google sign-in was cancelled.';
    case 'invalid_client':
    case 'unauthorized_client':
      return 'Google OAuth client credentials are not properly configured.';
    case 'redirect_uri_mismatch':
      return 'OAuth redirect URI mismatch. Verify authorized redirect URIs in Google Cloud Console.';
    default:
      return errorCode.replace(/_/g, ' ').slice(0, 140) || 'Google authentication failed.';
  }
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  returnOrigin?: string,
): string {
  const safeError = errorMessage || 'Google authentication failed. Please try again.';
  const targetOrigin = resolveAllowedReturnOrigin(returnOrigin);
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: safeError };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeOriginJson = JSON.stringify(targetOrigin).replace(/</g, '\\u003c');
  const fallbackRedirect = success
    ? `${targetOrigin}/my-bookings`
    : `${targetOrigin}/login?error=${encodeURIComponent(safeError)}`;
  const statusText = success
    ? 'Authentication successful. This window will close automatically.'
    : 'Authentication could not be completed. You may close this window and try again.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DriveFleet — Google Sign-In</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: system-ui, -apple-system, sans-serif;
        background: #070b14;
        color: #e2e8f0;
        padding: 24px;
        text-align: center;
      }
      p { max-width: 360px; line-height: 1.5; font-size: 14px; }
    </style>
  </head>
  <body>
    <script>
      (function () {
        var msg = ${safeJson};
        var targetOrigin = ${safeOriginJson};
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, targetOrigin);
          window.close();
        } else {
          window.location.href = ${JSON.stringify(fallbackRedirect).replace(/</g, '\\u003c')};
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
