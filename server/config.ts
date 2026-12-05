import dotenv from 'dotenv';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

dotenv.config();

const ENV_FILE_PATH = path.resolve(process.cwd(), '.env');

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const PLACEHOLDER_VALUES = new Set([
  'replace-with-a-random-64-char-hex-secret-in-production',
  'replace-with-random-64-char-hex-secret-in-production',
  'change-me-strong-password-123',
]);

function resolveJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (isProd) {
    if (!envSecret || envSecret.length < 32 || PLACEHOLDER_VALUES.has(envSecret)) {
      throw new Error(
        'FATAL: JWT_SECRET must be set to a unique >= 32-character secret in production.'
      );
    }
    return envSecret;
  }
  if (envSecret && envSecret.length >= 32 && !PLACEHOLDER_VALUES.has(envSecret)) {
    return envSecret;
  }
  // Never accept weak/short secrets even in dev; generate ephemeral 48-byte key instead
  if (envSecret) {
    console.warn('SECURITY WARNING: JWT_SECRET in .env is weak or <32 chars; using an ephemeral random secret in dev.');
  }
  return crypto.randomBytes(48).toString('hex');
}

function resolveAdminEmailFromSource(
  source: Record<string, string | undefined>
): string {
  const email = source.ADMIN_EMAIL?.toLowerCase().trim();
  if (!email) {
    throw new Error('FATAL: ADMIN_EMAIL must be configured in .env or environment.');
  }
  return email;
}

function resolveAdminPasswordHashFromSource(
  source: Record<string, string | undefined>
): string {
  const envHash = source.ADMIN_PASSWORD_HASH?.trim();
  if (envHash) {
    if (!/^\$2[aby]\$\d{2}\$.{53}$/.test(envHash)) {
      throw new Error('FATAL: ADMIN_PASSWORD_HASH must be a valid bcrypt hash.');
    }
    return envHash;
  }
  const rawPassword = source.ADMIN_PASSWORD?.trim();
  if (isProd) {
    if (!rawPassword || rawPassword.length < 8 || PLACEHOLDER_VALUES.has(rawPassword)) {
      throw new Error(
        'FATAL: Set ADMIN_PASSWORD_HASH (bcrypt) or a strong >= 8-char ADMIN_PASSWORD in production.'
      );
    }
  }
  if (!rawPassword) {
    throw new Error('FATAL: ADMIN_PASSWORD or ADMIN_PASSWORD_HASH must be configured.');
  }
  return bcrypt.hashSync(rawPassword, 12);
}

function resolveIdleTimeoutMsFromSource(
  source: Record<string, string | undefined>
): number {
  const raw = source.SESSION_IDLE_TIMEOUT_MINUTES?.trim();
  const parsed = raw ? Number(raw) : 15;
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 15 * 60 * 1000;
  }
  // Enforce a 15-second floor so low test values work safely without instant lockouts
  return Math.max(15_000, Math.round(parsed * 60 * 1000));
}

function readEnvMtimeMs(): number | null {
  try {
    return fs.statSync(ENV_FILE_PATH).mtimeMs;
  } catch {
    return null;
  }
}

function computeCredentialKey(source: Record<string, string | undefined>): string {
  const hash = source.ADMIN_PASSWORD_HASH?.trim() || '';
  const pass = source.ADMIN_PASSWORD?.trim() || '';
  return hash ? `hash:${hash}` : `pass:${pass}`;
}

let lastEnvMtimeMs: number | null = readEnvMtimeMs();
let lastCredentialKey = computeCredentialKey(process.env);

const allowedOriginsRaw =
  process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5000';

export const config = {
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  nodeEnv,
  isProd,
  trustProxy: process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1',
  allowedOrigins: allowedOriginsRaw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
  admin: {
    email: resolveAdminEmailFromSource(process.env),
    passwordHash: resolveAdminPasswordHashFromSource(process.env),
  },
  jwt: {
    secret: resolveJwtSecret(),
    expiresInSeconds: 12 * 60 * 60, // 12 hours
    idleTimeoutMs: resolveIdleTimeoutMsFromSource(process.env),
    cookieName: 'delta_token',
  },
  googleSheets: {
    sheetId: process.env.GOOGLE_SHEET_ID?.trim() || '',
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() || '',
    privateKey: process.env.GOOGLE_PRIVATE_KEY
      ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n').trim()
      : '',
    appsScriptUrl: process.env.GOOGLE_APPS_SCRIPT_URL?.trim() || '',
    appsScriptToken: process.env.GOOGLE_APPS_SCRIPT_TOKEN?.trim() || '',
    liveSyncIntervalSeconds: Math.max(
      5,
      parseInt(process.env.LIVE_SYNC_INTERVAL_SECONDS || '10', 10) || 10
    ),
  },
};

/**
 * Reloads ADMIN_EMAIL / ADMIN_PASSWORD / SESSION_IDLE_TIMEOUT_MINUTES if .env was modified on disk.
 * Returns true if admin credentials changed so active sessions can be invalidated immediately.
 */
export function refreshAdminFromEnv(): boolean {
  const currentMtime = readEnvMtimeMs();
  if (currentMtime === null || currentMtime === lastEnvMtimeMs) {
    return false;
  }

  lastEnvMtimeMs = currentMtime;
  try {
    const parsed = dotenv.parse(fs.readFileSync(ENV_FILE_PATH, 'utf8'));
    const nextIdleMs = resolveIdleTimeoutMsFromSource(parsed);
    config.jwt.idleTimeoutMs = nextIdleMs;

    const nextEmail = resolveAdminEmailFromSource(parsed);
    const nextCredKey = computeCredentialKey(parsed);

    if (nextEmail !== config.admin.email || nextCredKey !== lastCredentialKey) {
      const nextHash = resolveAdminPasswordHashFromSource(parsed);
      config.admin.email = nextEmail;
      config.admin.passwordHash = nextHash;
      lastCredentialKey = nextCredKey;
      return true;
    }
  } catch (err: any) {
    console.warn('Ignored invalid .env update while reloading admin credentials:', err?.message || err);
  }
  return false;
}

const DEV_LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Validates whether a request Origin is permitted (explicit allowlist, same-origin host, or local loopback in dev).
 */
export function isAllowedOrigin(origin: string | undefined, requestHost?: string): boolean {
  if (!origin) return true;
  if (config.allowedOrigins.includes(origin)) return true;

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    // Allow same-origin requests automatically (e.g., localhost:5000, 127.0.0.1:5000, or deployed host)
    if (requestHost && parsed.host.toLowerCase() === requestHost.toLowerCase()) {
      return true;
    }

    // In non-production, allow local loopback origins across dev server ports (5173, 5174, 5000, etc.)
    if (!config.isProd && parsed.protocol === 'http:' && DEV_LOOPBACK_HOSTS.has(parsed.hostname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}
