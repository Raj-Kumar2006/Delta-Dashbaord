import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config, isAllowedOrigin, refreshAdminFromEnv } from '../config.js';

export const JWT_ISSUER = 'delta-dashboard';
export const JWT_AUDIENCE = 'delta-dashboard-web';

export interface AuthenticatedUser {
  email: string;
  role: 'admin';
  jti: string;
  browserId: string;
  exp?: number;
}

export interface ActiveTabSession {
  tabId: string;
  tokenHash: string;
  browserId: string;
  email: string;
  role: 'admin';
  createdAt: number;
  lastActivityAt: number;
  expiresAt: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      tabSession?: ActiveTabSession;
    }
  }
}

// In-memory revoked token store (jti -> expiry timestamp ms)
const MAX_REVOKED_TOKENS = 50_000;
const revokedTokens = new Map<string, number>();

// Per-tab active session store (sha256(tabToken) -> ActiveTabSession)
const MAX_ACTIVE_SESSIONS = 10_000;
const activeTabSessions = new Map<string, ActiveTabSession>();

// Endpoints that run automatically in background and must NOT extend idle timeout
const PASSIVE_API_PATHS = new Set([
  '/api/auth/session',
  '/api/sync-status',
  '/api/live-events',
]);

function hashTabToken(tabToken: string): string {
  return crypto.createHash('sha256').update(tabToken).digest('hex');
}

export function isSessionIdle(session: ActiveTabSession, now = Date.now()): boolean {
  return now - session.lastActivityAt >= config.jwt.idleTimeoutMs;
}

export function isSessionExpired(session: ActiveTabSession, now = Date.now()): boolean {
  return now >= session.expiresAt;
}

export function isTabSessionActive(session: ActiveTabSession | undefined, now = Date.now()): boolean {
  if (!session) return false;
  const current = activeTabSessions.get(session.tokenHash);
  if (!current || current.tabId !== session.tabId) return false;
  if (isSessionExpired(current, now) || isSessionIdle(current, now)) {
    activeTabSessions.delete(current.tokenHash);
    return false;
  }
  return true;
}

function pruneExpiredSessions(now = Date.now()) {
  for (const [tokenHash, session] of activeTabSessions.entries()) {
    if (isSessionExpired(session, now) || isSessionIdle(session, now)) {
      activeTabSessions.delete(tokenHash);
    }
  }
}

export function createTabSession(
  browserId: string,
  email: string
): { tabToken: string; session: ActiveTabSession } {
  const now = Date.now();
  if (activeTabSessions.size >= MAX_ACTIVE_SESSIONS) {
    pruneExpiredSessions(now);
    if (activeTabSessions.size >= MAX_ACTIVE_SESSIONS) {
      const oldestKey = activeTabSessions.keys().next().value;
      if (oldestKey) activeTabSessions.delete(oldestKey);
    }
  }

  const tabToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashTabToken(tabToken);
  const session: ActiveTabSession = {
    tabId: crypto.randomUUID(),
    tokenHash,
    browserId,
    email,
    role: 'admin',
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + config.jwt.expiresInSeconds * 1000,
  };

  activeTabSessions.set(tokenHash, session);
  return { tabToken, session };
}

export function revokeTabSession(tabToken: string | undefined): ActiveTabSession | undefined {
  if (!tabToken) return undefined;
  const tokenHash = hashTabToken(tabToken);
  const existing = activeTabSessions.get(tokenHash);
  if (existing) {
    activeTabSessions.delete(tokenHash);
  }
  return existing;
}

export function revokeAllTabsForBrowser(browserId: string) {
  for (const [tokenHash, session] of activeTabSessions.entries()) {
    if (session.browserId === browserId) {
      activeTabSessions.delete(tokenHash);
    }
  }
}

export function revokeAllActiveTabSessions() {
  activeTabSessions.clear();
}

export function hasActiveTabsForBrowser(browserId: string): boolean {
  const now = Date.now();
  for (const [tokenHash, session] of activeTabSessions.entries()) {
    if (isSessionExpired(session, now) || isSessionIdle(session, now)) {
      activeTabSessions.delete(tokenHash);
      continue;
    }
    if (session.browserId === browserId) {
      return true;
    }
  }
  return false;
}

export function revokeToken(jti: string | undefined, expSeconds?: number) {
  if (!jti) return;
  const expMs = expSeconds ? expSeconds * 1000 : Date.now() + config.jwt.expiresInSeconds * 1000;
  if (revokedTokens.size >= MAX_REVOKED_TOKENS) {
    const oldestKey = revokedTokens.keys().next().value;
    if (oldestKey) revokedTokens.delete(oldestKey);
  }
  revokedTokens.set(jti, expMs);
}

export function isTokenRevoked(jti: string | undefined): boolean {
  return Boolean(jti && revokedTokens.has(jti));
}

// Prune expired entries periodically
const pruneInterval = setInterval(() => {
  const now = Date.now();
  for (const [jti, expMs] of revokedTokens.entries()) {
    if (expMs <= now) {
      revokedTokens.delete(jti);
    }
  }
  pruneExpiredSessions(now);
}, 60 * 1000);
pruneInterval.unref();

export function extractTokenFromRequest(req: Request): string | undefined {
  // Strictly read session JWT from the signed HttpOnly cookie only
  const cookieToken = req.cookies?.[config.jwt.cookieName];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }
  return undefined;
}

export function extractTabTokenFromRequest(req: Request): string | undefined {
  const header = req.headers['x-tab-token'];
  if (typeof header === 'string') {
    const trimmed = header.trim();
    if (/^[a-f0-9]{64}$/i.test(trimmed)) {
      return trimmed;
    }
  }
  return undefined;
}

export function verifyAccessToken(token: string): AuthenticatedUser {
  const decoded = jwt.verify(token, config.jwt.secret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  }) as AuthenticatedUser;

  if (
    !decoded ||
    typeof decoded !== 'object' ||
    !decoded.jti ||
    !decoded.browserId ||
    decoded.role !== 'admin' ||
    decoded.email !== config.admin.email
  ) {
    throw new Error('Invalid token claims');
  }

  return decoded;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'OPTIONS') {
    return next();
  }

  if (refreshAdminFromEnv()) {
    revokeAllActiveTabSessions();
  }

  const token = extractTokenFromRequest(req);

  if (!token) {
    return res.status(401).json({
      error: 'Unauthorized',
      code: 'AUTH_REQUIRED',
      message: 'Authentication required to access this dashboard resource.',
    });
  }

  let decoded: AuthenticatedUser;
  try {
    decoded = verifyAccessToken(token);

    if (revokedTokens.has(decoded.jti)) {
      return res.status(401).json({
        error: 'Session revoked',
        code: 'SESSION_REVOKED',
        message: 'Your session has been logged out. Please sign in again.',
      });
    }
  } catch {
    return res.status(401).json({
      error: 'Invalid or expired session',
      code: 'SESSION_INVALID',
      message: 'Please log in again.',
    });
  }

  const tabToken = extractTabTokenFromRequest(req);
  if (!tabToken) {
    return res.status(401).json({
      error: 'Unauthorized',
      code: 'TAB_AUTH_REQUIRED',
      message: 'Login required for this tab. Please sign in.',
    });
  }

  const tabSession = activeTabSessions.get(hashTabToken(tabToken));
  if (
    !tabSession ||
    tabSession.browserId !== decoded.browserId ||
    tabSession.email !== decoded.email
  ) {
    return res.status(401).json({
      error: 'Session invalid or expired',
      code: 'SESSION_INVALID',
      message: 'Your tab session is no longer active. Please sign in again.',
    });
  }

  const now = Date.now();
  if (isSessionExpired(tabSession, now)) {
    activeTabSessions.delete(tabSession.tokenHash);
    return res.status(401).json({
      error: 'Session expired',
      code: 'SESSION_EXPIRED',
      message: 'Your session has expired. Please sign in again.',
    });
  }

  if (isSessionIdle(tabSession, now)) {
    activeTabSessions.delete(tabSession.tokenHash);
    return res.status(401).json({
      error: 'Session expired',
      code: 'SESSION_IDLE_TIMEOUT',
      message: 'You were logged out due to inactivity. Please sign in again.',
    });
  }

  // Only refresh idle timer on user-initiated / active endpoints, never background polls
  const fullPath = `${req.baseUrl}${req.path}`;
  if (!PASSIVE_API_PATHS.has(fullPath)) {
    tabSession.lastActivityAt = now;
  }

  req.user = decoded;
  req.tabSession = tabSession;
  return next();
}

/**
 * Prevents browsers and shared proxies from caching authenticated API data or exports.
 */
export function noStoreCacheHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
}

/**
 * Verifies Origin / Referer and custom header on state-changing API requests against CSRF.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) {
    return next();
  }

  const secFetchSite = req.headers['sec-fetch-site'];
  if (secFetchSite === 'cross-site') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Cross-site request rejected.',
    });
  }

  const origin = req.headers.origin;
  if (origin) {
    if (!isAllowedOrigin(origin, req.headers.host)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Cross-origin request rejected.',
      });
    }
  } else if (req.headers.referer) {
    try {
      const refOrigin = new URL(req.headers.referer).origin;
      if (!isAllowedOrigin(refOrigin, req.headers.host)) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Cross-origin referer rejected.',
        });
      }
    } catch {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Invalid referer header.',
      });
    }
  }

  const xRequestedWith = req.headers['x-requested-with'];
  if (xRequestedWith !== 'XMLHttpRequest') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Missing required CSRF verification header.',
    });
  }

  return next();
}
