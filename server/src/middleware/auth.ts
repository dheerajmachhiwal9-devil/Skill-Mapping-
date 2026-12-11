import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../types/domain.ts';

// Ephemeral in-memory fallback secret when JWT_SECRET is not provided in environment
const SESSION_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
export const SESSION_COOKIE_NAME = 'skillmap_session';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthTokenPayload;
  authViaCookie?: boolean;
}

export function signAuthToken(payload: AuthTokenPayload, rememberMe = false): string {
  return jwt.sign(payload, SESSION_SECRET, {
    expiresIn: rememberMe ? '7d' : '12h',
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, SESSION_SECRET) as AuthTokenPayload;
}

export function setSessionCookie(res: Response, token: string, rememberMe: boolean) {
  const maxAge = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const isSecure = Boolean(process.env.APP_URL?.startsWith('https://') || process.env.NODE_ENV === 'production');
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    partitioned: isSecure,
    maxAge,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  const isSecure = Boolean(process.env.APP_URL?.startsWith('https://') || process.env.NODE_ENV === 'production');
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    partitioned: isSecure,
    path: '/',
  });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  let viaCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && req.cookies[SESSION_COOKIE_NAME]) {
    token = req.cookies[SESSION_COOKIE_NAME];
    viaCookie = true;
  }

  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
    return;
  }

  // Origin check for cookie-authenticated mutating requests
  if (viaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    const expectedHost = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    if (origin && expectedHost) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== expectedHost) {
          res.status(403).json({ success: false, message: 'Cross-origin mutation blocked.' });
          return;
        }
      } catch {
        res.status(403).json({ success: false, message: 'Invalid request origin.' });
        return;
      }
    }
  }

  try {
    const decoded = verifyAuthToken(token);
    req.user = decoded;
    req.authViaCookie = viaCookie;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again shortly.' },
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Rate limit exceeded. Please slow down requests.' },
});
