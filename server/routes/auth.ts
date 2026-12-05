import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config, refreshAdminFromEnv } from '../config.js';
import {
  authMiddleware,
  createTabSession,
  extractTabTokenFromRequest,
  extractTokenFromRequest,
  hasActiveTabsForBrowser,
  isTokenRevoked,
  JWT_AUDIENCE,
  JWT_ISSUER,
  revokeAllActiveTabSessions,
  revokeAllTabsForBrowser,
  revokeTabSession,
  revokeToken,
  verifyAccessToken,
} from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(200),
  password: z.string().min(1, 'Password is required.').max(200),
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many login attempts',
    message: 'Too many failed attempts. Please wait 15 minutes before trying again.',
  },
});

const sessionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many session requests. Please slow down.' },
});

// Per-account+IP temporary lockout after consecutive failures
const MAX_CONSECUTIVE_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const MAX_TRACKER_ENTRIES = 10_000;
const failedLoginTracker = new Map<
  string,
  { count: number; lockUntil: number; lastAttempt: number }
>();

const lockoutPrune = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of failedLoginTracker.entries()) {
    const expiredLock = entry.lockUntil > 0 && entry.lockUntil <= now;
    const staleFailure = entry.lockUntil === 0 && now - entry.lastAttempt > LOCKOUT_MS;
    if (expiredLock || staleFailure) {
      failedLoginTracker.delete(key);
    }
  }
}, 10 * 60 * 1000);
lockoutPrune.unref();

function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  const visible = local.slice(0, 2);
  return `${visible}***@${domain || 'unknown'}`;
}

function logSecurityEvent(event: string, req: Request, email?: string) {
  const target = email ? ` account=${maskEmail(email)}` : '';
  console.info(`[SECURITY] ${new Date().toISOString()} event=${event} ip=${req.ip || 'unknown'}${target}`);
}

function safeEmailEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

const cookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: 'strict' as const,
  path: '/',
};

// POST /api/auth/login
router.post('/login', loginLimiter, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation error',
      message: parsed.error.issues[0]?.message || 'Email and password are required.',
    });
  }

  const inputEmail = parsed.data.email.toLowerCase();
  const inputPassword = parsed.data.password;
  const attemptKey = `${req.ip || 'unknown'}:${inputEmail}`;
  const now = Date.now();

  const existingFailures = failedLoginTracker.get(attemptKey);
  if (existingFailures && existingFailures.lockUntil > now) {
    logSecurityEvent('login_locked', req, inputEmail);
    return res.status(429).json({
      error: 'Account temporarily locked',
      message: 'Too many failed attempts. Please wait 15 minutes before trying again.',
    });
  }

  // Reload .env if edited on disk so login always validates against latest .env email & password
  if (refreshAdminFromEnv()) {
    revokeAllActiveTabSessions();
  }

  // Run both checks unconditionally to avoid timing side-channels
  const emailMatches = safeEmailEquals(inputEmail, config.admin.email);
  const passwordMatches = await bcrypt.compare(inputPassword, config.admin.passwordHash);

  if (emailMatches && passwordMatches) {
    failedLoginTracker.delete(attemptKey);

    // Revoke any prior tab token presented on re-login from the same tab
    const priorTabToken = extractTabTokenFromRequest(req);
    if (priorTabToken) {
      revokeTabSession(priorTabToken);
    }

    // Reuse browserId only if this browser already has a valid, unrevoked session with active tabs;
    // otherwise rotate to a brand-new browserId and revoke any stale cookie token.
    let browserId: string | null = null;
    const priorToken = extractTokenFromRequest(req);
    if (priorToken) {
      try {
        const priorDecoded = verifyAccessToken(priorToken);
        if (
          !isTokenRevoked(priorDecoded.jti) &&
          priorDecoded.email === inputEmail &&
          hasActiveTabsForBrowser(priorDecoded.browserId)
        ) {
          browserId = priorDecoded.browserId;
        } else {
          revokeToken(priorDecoded.jti, priorDecoded.exp);
        }
      } catch {
        // Ignore stale/invalid prior cookie
      }
    }

    if (!browserId) {
      browserId = crypto.randomUUID();
      const jti = crypto.randomUUID();
      const userPayload = {
        email: inputEmail,
        role: 'admin' as const,
        jti,
        browserId,
      };

      const token = jwt.sign(userPayload, config.jwt.secret, {
        algorithm: 'HS256',
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        expiresIn: config.jwt.expiresInSeconds,
      });

      // Browser-session HttpOnly cookie (no maxAge so closing browser also clears it)
      res.cookie(config.jwt.cookieName, token, cookieOptions);
    }

    const { tabToken } = createTabSession(browserId, inputEmail);

    logSecurityEvent('login_success', req, inputEmail);

    return res.json({
      success: true,
      tabToken,
      idleTimeoutMs: config.jwt.idleTimeoutMs,
      user: {
        email: inputEmail,
        role: 'admin',
      },
    });
  }

  const prevCount =
    existingFailures && now - existingFailures.lastAttempt <= LOCKOUT_MS
      ? existingFailures.count
      : 0;
  const nextCount = prevCount + 1;
  if (failedLoginTracker.size >= MAX_TRACKER_ENTRIES && !failedLoginTracker.has(attemptKey)) {
    const oldestKey = failedLoginTracker.keys().next().value;
    if (oldestKey) failedLoginTracker.delete(oldestKey);
  }
  failedLoginTracker.set(attemptKey, {
    count: nextCount,
    lockUntil: nextCount >= MAX_CONSECUTIVE_FAILURES ? now + LOCKOUT_MS : 0,
    lastAttempt: now,
  });

  logSecurityEvent('login_failed', req, inputEmail);

  return res.status(401).json({
    error: 'Invalid credentials',
    message: 'The email or password you entered is incorrect.',
  });
});

// POST /api/auth/logout
router.post('/logout', sessionLimiter, (req: Request, res: Response) => {
  const tabToken = extractTabTokenFromRequest(req);
  const revokedTab = revokeTabSession(tabToken);
  const token = extractTokenFromRequest(req);
  const logoutAllTabs = req.body?.allTabs === true || !tabToken;

  let shouldClearCookie = true;
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (logoutAllTabs) {
        revokeAllTabsForBrowser(decoded.browserId);
        revokeToken(decoded.jti, decoded.exp);
      } else if (hasActiveTabsForBrowser(decoded.browserId)) {
        shouldClearCookie = false;
      } else {
        revokeToken(decoded.jti, decoded.exp);
      }
      logSecurityEvent('logout', req, revokedTab?.email || decoded.email);
    } catch {
      // Token already invalid/expired
    }
  } else if (revokedTab) {
    logSecurityEvent('logout', req, revokedTab.email);
  }

  if (shouldClearCookie) {
    res.clearCookie(config.jwt.cookieName, cookieOptions);
  }
  return res.json({ success: true, message: 'Logged out successfully' });
});

// POST /api/auth/heartbeat (called only on real user UI activity)
router.post('/heartbeat', sessionLimiter, authMiddleware, (_req: Request, res: Response) => {
  return res.json({
    ok: true,
    idleTimeoutMs: config.jwt.idleTimeoutMs,
  });
});

// GET /api/auth/session
router.get('/session', sessionLimiter, authMiddleware, (req: Request, res: Response) => {
  return res.json({
    authenticated: true,
    idleTimeoutMs: config.jwt.idleTimeoutMs,
    lastActivityAt: req.tabSession?.lastActivityAt,
    user: {
      email: req.user?.email,
      role: req.user?.role,
    },
  });
});

export default router;
