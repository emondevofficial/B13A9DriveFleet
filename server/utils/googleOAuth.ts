import crypto from 'node:crypto';
import { env } from '../config/env.ts';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;

export const OAUTH_STATE_COOKIE_NAME = 'oauth_state_nonce';

export const OAUTH_STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

interface PendingOAuthState {
  nonceHash: string;
  codeVerifier: string;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __drivefleetOAuthStates?: Map<string, PendingOAuthState>;
};

const pendingStates = (globalStore.__drivefleetOAuthStates ??= new Map());

export function getAppUrl(): string {
  const raw = env.appUrl || `http://localhost:${env.port}`;
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function getGoogleRedirectUri(): string {
  return `${getAppUrl()}/auth/callback`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64Url(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function createOAuthState(): { state: string; nonce: string; codeChallenge: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) {
      pendingStates.delete(key);
    }
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier, 'ascii').digest());

  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    expiresAt: now + STATE_TTL_MS,
  });

  return { state, nonce, codeChallenge };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): { valid: true; codeVerifier: string } | { valid: false } {
  if (!incomingState || !cookieNonce) return { valid: false };

  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };

  // Single-use token: delete immediately regardless of match result
  pendingStates.delete(incomingState);

  if (entry.expiresAt <= Date.now()) {
    return { valid: false };
  }

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return { valid: false };
  }

  return { valid: true, codeVerifier: entry.codeVerifier };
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

export function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const safeError = errorMessage || 'Google authentication failed. Please try again.';
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: safeError };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const fallbackRedirect = success
    ? '/my-bookings'
    : `/login?error=${encodeURIComponent(safeError)}`;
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
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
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
