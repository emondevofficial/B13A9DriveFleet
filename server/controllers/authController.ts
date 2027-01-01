import type { Request, Response } from 'express';
import { isUsingMongo } from '../config/db.ts';
import { env } from '../config/env.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import {
  createUser,
  findUserByEmail,
  findUserByEmailWithPassword,
  updateUserProfile,
  type SafeUser,
} from '../services/dataStore.ts';
import {
  consumeOAuthState,
  createOAuthState,
  getGoogleRedirectUri,
  mapGoogleErrorMessage,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_COOKIE_OPTIONS,
  renderOAuthCallbackHtml,
  verifyGoogleIdToken,
  type VerifiedGoogleProfile,
} from '../utils/googleOAuth.ts';
import {
  clearAuthCookie,
  hashPassword,
  isValidEmail,
  sanitizeImageUrl,
  setAuthCookie,
  signToken,
  validatePasswordStrength,
  verifyPassword,
} from '../utils/security.ts';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

async function findOrCreateGoogleUser(profile: VerifiedGoogleProfile): Promise<SafeUser> {
  const safePhoto = sanitizeImageUrl(profile.picture);
  const existing = await findUserByEmail(profile.email);
  if (existing) {
    // Prevent duplicate accounts: sign into the existing verified email record
    // and backfill avatar if the existing account does not have one yet.
    if (!existing.photoURL && safePhoto) {
      const updated = await updateUserProfile(existing.id, { photoURL: safePhoto });
      if (updated) return updated;
    }
    return existing;
  }

  return createUser({
    name: profile.name,
    email: profile.email,
    photoURL: safePhoto,
    authProvider: 'google',
  });
}

export async function getAuthConfig(req: Request, res: Response): Promise<void> {
  const hasClientId = Boolean(env.googleClientId);
  const hasClientSecret = Boolean(env.googleClientSecret);
  res.json({
    googleEnabled: hasClientId,
    googleOAuthFlowEnabled: hasClientId && hasClientSecret,
    googleClientId: env.googleClientId || '',
    redirectUri: getGoogleRedirectUri(req),
    storageMode: isUsingMongo() ? 'mongodb' : 'local',
  });
}

export async function getGoogleAuthUrl(req: Request, res: Response): Promise<void> {
  if (!env.googleClientId || !env.googleClientSecret) {
    res.status(503).json({
      error:
        'Google Sign-In requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to be configured in server environment variables.',
    });
    return;
  }

  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const redirectUri = getGoogleRedirectUri(req);
  const { state, nonce, codeChallenge } = createOAuthState(originHeader, redirectUri, req);
  res.cookie(OAUTH_STATE_COOKIE_NAME, nonce, {
    ...OAUTH_STATE_COOKIE_OPTIONS,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    access_type: 'online',
    prompt: 'select_account',
  });

  res.json({ url: `${GOOGLE_AUTHORIZE_URL}?${params.toString()}` });
}

export async function googleCallback(req: Request, res: Response): Promise<void> {
  const errorCode = typeof req.query.error === 'string' ? req.query.error : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const stateNonce =
    typeof req.cookies?.[OAUTH_STATE_COOKIE_NAME] === 'string'
      ? req.cookies[OAUTH_STATE_COOKIE_NAME]
      : undefined;

  res.clearCookie(OAUTH_STATE_COOKIE_NAME, OAUTH_STATE_COOKIE_OPTIONS);

  if (errorCode) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, mapGoogleErrorMessage(errorCode)));
    return;
  }

  if (!env.googleClientId || !env.googleClientSecret) {
    res
      .status(500)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          'Google OAuth credentials are not configured on the server.',
        ),
      );
    return;
  }

  const stateCheck = consumeOAuthState(state, stateNonce);
  if (!code || !stateCheck.valid) {
    res
      .status(400)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          'Security verification expired or failed. Please try signing in with Google again.',
        ),
      );
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let tokenResp: globalThis.Response;
    try {
      tokenResp = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: env.googleClientId,
          client_secret: env.googleClientSecret,
          code,
          code_verifier: stateCheck.codeVerifier,
          redirect_uri: stateCheck.redirectUri,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const tokenData = (await tokenResp.json().catch(() => ({}))) as {
      id_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenResp.ok || !tokenData.id_token) {
      if (tokenData.error === 'redirect_uri_mismatch') {
        console.warn(`[oauth] redirect_uri_mismatch for redirect_uri=${stateCheck.redirectUri}`);
      }
      const msg = tokenData.error
        ? mapGoogleErrorMessage(tokenData.error)
        : 'Could not exchange Google authorization code.';
      res.status(400).type('html').send(renderOAuthCallbackHtml(false, msg, stateCheck.returnOrigin));
      return;
    }

    const profile = await verifyGoogleIdToken(tokenData.id_token, env.googleClientId);
    if (!isValidEmail(profile.email)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Google account returned an invalid email address.', stateCheck.returnOrigin));
      return;
    }
    const user = await findOrCreateGoogleUser(profile);

    const token = signToken({ sub: user.id, email: user.email, name: user.name });
    setAuthCookie(res, token);

    res.status(200).type('html').send(renderOAuthCallbackHtml(true, undefined, stateCheck.returnOrigin));
  } catch (err) {
    console.error('Google OAuth callback error:', err instanceof Error ? err.message : err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Google sign-in failed. Please try again.';
    // Never return 502/503/504 from /auth/callback (Nginx intercepts them with warmup.html)
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, message, stateCheck.returnOrigin));
  }
}

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, photoURL, password } = req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.', field: 'name' });
    return;
  }
  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.', field: 'email' });
    return;
  }
  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    res.status(400).json({ error: passwordError, field: 'password' });
    return;
  }

  let cleanPhoto = '';
  if (typeof photoURL === 'string' && photoURL.trim()) {
    cleanPhoto = sanitizeImageUrl(photoURL);
    if (!cleanPhoto) {
      res.status(400).json({ error: 'Photo URL must be a valid http(s) URL.', field: 'photoURL' });
      return;
    }
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.', field: 'email' });
    return;
  }

  const passwordHash = await hashPassword(password);
  const user = await createUser({
    name: name.trim(),
    email: normalizedEmail,
    photoURL: cleanPhoto,
    passwordHash,
    authProvider: 'password',
  });

  res.status(201).json({
    message: 'Account created successfully. Please log in to continue.',
    user,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.', field: 'email' });
    return;
  }
  if (typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Please enter your password.', field: 'password' });
    return;
  }

  const user = await findUserByEmailWithPassword(email.trim().toLowerCase());
  if (!user || !user.passwordHash) {
    if (user && user.authProvider === 'google') {
      res.status(401).json({
        error: 'This account uses Google Sign-In. Click "Continue with Google" to log in.',
      });
      return;
    }
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ sub: user.id, email: user.email, name: user.name });
  setAuthCookie(res, token);

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      photoURL: user.photoURL,
      authProvider: user.authProvider,
      createdAt: user.createdAt,
    },
  });
}

export async function googleLogin(req: Request, res: Response): Promise<void> {
  if (!env.googleClientId) {
    res.status(503).json({
      error:
        'Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID in server environment variables or sign in with email and password.',
    });
    return;
  }

  const { credential } = req.body ?? {};
  if (typeof credential !== 'string' || !credential.trim()) {
    res.status(400).json({ error: 'Missing Google credential token.' });
    return;
  }

  try {
    const profile = await verifyGoogleIdToken(credential, env.googleClientId);
    const user = await findOrCreateGoogleUser(profile);
    const token = signToken({ sub: user.id, email: user.email, name: user.name });
    setAuthCookie(res, token);
    res.json({ user });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Google token verification failed.';
    res.status(401).json({ error: message });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully.' });
}

export async function getMe(req: AuthRequest, res: Response): Promise<void> {
  res.json({ user: req.user });
}
