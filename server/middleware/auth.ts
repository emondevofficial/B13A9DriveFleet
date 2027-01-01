import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.ts';
import { findUserById, type SafeUser } from '../services/dataStore.ts';
import { getTrustedOriginHost, verifyToken } from '../utils/security.ts';

export interface AuthRequest extends Request {
  user?: SafeUser;
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.cookieName];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return decodeURIComponent(cookieToken);
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please log in again.' });
    return;
  }

  req.user = user;
  next();
}

function isOriginAllowed(origin: string, req: Request): boolean {
  try {
    const parsedOrigin = new URL(origin);
    const originValue = parsedOrigin.origin.toLowerCase();
    const originHost = parsedOrigin.host.toLowerCase();

    if (env.appUrl) {
      try {
        if (originValue === new URL(env.appUrl).origin.toLowerCase()) return true;
      } catch {
        // Ignore malformed APP_URL
      }
    }
    if (env.clientUrl) {
      try {
        if (originValue === new URL(env.clientUrl).origin.toLowerCase()) return true;
      } catch {
        // Ignore malformed CLIENT_URL
      }
    }

    const trustedHost = getTrustedOriginHost(req);
    return Boolean(trustedHost && originHost === trustedHost);
  } catch {
    return false;
  }
}

export function verifyCsrfForMutations(req: Request, res: Response, next: NextFunction): void {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.trim()) {
    if (isOriginAllowed(origin.trim(), req)) {
      next();
      return;
    }
    res.status(403).json({ error: 'Cross-origin request blocked.' });
    return;
  }

  // Fallback for non-browser API clients without Origin header: require custom header
  if (req.headers['x-requested-with'] === 'DriveFleet') {
    next();
    return;
  }

  res.status(403).json({ error: 'Missing trusted request origin.' });
}
