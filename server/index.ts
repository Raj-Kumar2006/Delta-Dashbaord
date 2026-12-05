import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, isAllowedOrigin } from './config.js';
import { authMiddleware, csrfProtection, noStoreCacheHeaders } from './middleware/auth.js';
import { cacheService } from './services/cacheService.js';
import authRouter from './routes/auth.js';
import apiRouter from './routes/api.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');

if (config.trustProxy) {
  app.set('trust proxy', 1);
}

// Security headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        formAction: ["'self'"],
        baseUri: ["'self'"],
        ...(config.isProd ? {} : { upgradeInsecureRequests: null }),
      },
    },
    referrerPolicy: { policy: 'same-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Strict CORS allowlist (permits explicit ALLOWED_ORIGINS, same-origin host, and dev loopback)
app.use((req: Request, res: Response, next: NextFunction) => {
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin, req.headers.host)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Tab-Token'],
  })(req, res, next);
});

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Health endpoint (no business data exposed)
app.get('/api/health', noStoreCacheHeaders, (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Prevent caching & enforce CSRF protection across all /api routes
app.use('/api', noStoreCacheHeaders, csrfProtection);

// Minimal non-sensitive request logging in development
app.use((req: Request, _res: Response, next: NextFunction) => {
  if (!config.isProd && !req.path.startsWith('/assets')) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  }
  next();
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api', apiRouter);

// Require authentication before returning 404 on unknown /api paths (prevents route enumeration)
app.use('/api', authMiddleware, (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve frontend in production build (deny dotfiles such as .env)
const clientDistPath = path.resolve(__dirname, '../dist');
app.use(express.static(clientDistPath, { dotfiles: 'deny', index: false }));

// SPA fallback (no-store so stale auth state or cached HTML is never served across sessions)
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  noStoreCacheHeaders(req, res, () => {
    res.sendFile(path.join(clientDistPath, 'index.html'), err => {
      if (err) {
        res.status(503).json({
          error: 'Frontend build unavailable',
          message: 'Run npm run build before starting the production server.',
        });
      }
    });
  });
});

// Global error handler (prevents leaking stack traces or malformed JSON internals)
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.parse.failed' || err.status === 400) {
    return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON request payload.' });
  }
  if (err.message?.includes('CORS')) {
    return res.status(403).json({ error: 'Forbidden', message: err.message });
  }
  console.error('Unhandled server error:', err.message);
  return res.status(500).json({ error: 'Internal Server Error' });
});

const server = app.listen(config.port, () => {
  console.log(`DELTA Dashboard Server running at http://localhost:${config.port}`);
  console.log(`Mode: ${config.nodeEnv}`);
});

function shutdown() {
  cacheService.stopScheduledSync();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
