import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { getDb } from './database.ts';

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'swm_session';
const revokedTokens = new Set<string>();

export interface AuthTokenPayload {
  userId: number;
  email: string;
  username: string;
  jti: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    full_name: string;
    email: string;
    username: string;
    theme_preference: 'light' | 'dark';
    notifications_enabled: boolean;
    created_at: string;
  };
  tokenJti?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSessionToken(
  user: { id: number; email: string; username: string },
  rememberMe: boolean
): { token: string; jti: string; maxAgeMs: number } {
  const jti = crypto.randomUUID();
  const expiresIn = rememberMe ? '7d' : '24h';
  const maxAgeMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      username: user.username,
      jti,
    } satisfies AuthTokenPayload,
    JWT_SECRET,
    { expiresIn }
  );
  return { token, jti, maxAgeMs };
}

export function revokeSessionToken(jti?: string): void {
  if (jti) {
    revokedTokens.add(jti);
  }
}

export function setSessionCookie(res: Response, token: string, maxAgeMs: number): void {
  const maxAgeSec = Math.floor(maxAgeMs / 1000);
  const cookieHeader = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.setHeader('Set-Cookie', cookieHeader);
}

export function clearSessionCookie(res: Response): void {
  const cookieHeader = `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
  res.setHeader('Set-Cookie', cookieHeader);
}

function extractCookieToken(req: Request): string | null {
  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;
  const parts = rawCookie.split(';');
  for (const part of parts) {
    const [k, ...v] = part.trim().split('=');
    if (k === SESSION_COOKIE_NAME && v.length > 0) {
      try {
        return decodeURIComponent(v.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token: string | null = null;
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    token = extractCookieToken(req);
    usedCookie = Boolean(token);
  }

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  // CSRF check for mutating requests authenticated via cookie
  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    const requestedWith = req.headers['x-requested-with'];
    if (requestedWith !== 'SmartWasteClient') {
      res.status(403).json({ error: 'Missing required client request header.' });
      return;
    }
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
    if (!decoded.jti || revokedTokens.has(decoded.jti)) {
      res.status(401).json({ error: 'Session has been logged out. Please sign in again.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, full_name, email, username, theme_preference, notifications_enabled, created_at
         FROM Users WHERE id = ?`
      )
      .get(decoded.userId) as
      | {
          id: number;
          full_name: string;
          email: string;
          username: string;
          theme_preference: string;
          notifications_enabled: number;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    req.user = {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      username: row.username,
      theme_preference: row.theme_preference === 'dark' ? 'dark' : 'light',
      notifications_enabled: Boolean(row.notifications_enabled),
      created_at: row.created_at,
    };
    req.tokenJti = decoded.jti;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
