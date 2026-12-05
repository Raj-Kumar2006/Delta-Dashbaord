import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authMiddleware, isTabSessionActive } from '../middleware/auth.js';
import { analyticsService } from '../services/analyticsService.js';
import { cacheService } from '../services/cacheService.js';
import {
  ExportColumn,
  generateSafeCsv,
  generateSafeExcelBuffer,
} from '../services/exportService.js';
import { FilterOptions } from '../types.js';

const router = Router();

const apiGeneralLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many API requests. Please slow down.' },
});

// All dashboard & reporting endpoints require valid authenticated session + rate limit
router.use(apiGeneralLimiter);
router.use(authMiddleware);

function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const filterSchema = z
  .object({
    startDate: z
      .string()
      .refine(isValidCalendarDate, 'startDate must be a valid YYYY-MM-DD date')
      .optional(),
    endDate: z
      .string()
      .refine(isValidCalendarDate, 'endDate must be a valid YYYY-MM-DD date')
      .optional(),
    preset: z
      .enum([
        'today',
        'yesterday',
        'last_7_days',
        'last_30_days',
        'this_week',
        'last_week',
        'this_month',
        'last_month',
        'custom',
      ])
      .optional(),
  })
  .refine(
    data => !data.startDate || !data.endDate || data.startDate <= data.endDate,
    { message: 'startDate cannot be after endDate' }
  );

const exportQuerySchema = z.object({
  type: z.enum(['daily', 'monthly', 'platforms', 'expenses']),
  format: z.enum(['csv', 'xlsx']).default('csv'),
});

const syncLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sync requests. Please wait a few minutes.' },
});

const exportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many export requests. Please wait a moment.' },
});

function parseAndValidateFilters(
  req: Request,
  res: Response
): FilterOptions | null {
  const parsed = filterSchema.safeParse({
    startDate: req.query.startDate ? String(req.query.startDate) : undefined,
    endDate: req.query.endDate ? String(req.query.endDate) : undefined,
    preset: req.query.preset ? String(req.query.preset) : undefined,
  });

  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid filter parameters',
      message: parsed.error.issues[0]?.message || 'Invalid date filter.',
    });
    return null;
  }

  return parsed.data;
}

// GET /api/overview
router.get('/overview', (req: Request, res: Response) => {
  const filters = parseAndValidateFilters(req, res);
  if (!filters) return;
  try {
    const data = analyticsService.getOverviewKPIs(filters);
    return res.json(data);
  } catch {
    return res.status(500).json({ error: 'Failed to compute overview KPIs' });
  }
});

// GET /api/daily
router.get('/daily', (req: Request, res: Response) => {
  const filters = parseAndValidateFilters(req, res);
  if (!filters) return;
  try {
    const rows = analyticsService.getDailyPerformance(filters);
    return res.json({ rows, total: rows.length });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch daily performance' });
  }
});

// GET /api/platforms
router.get('/platforms', (req: Request, res: Response) => {
  const filters = parseAndValidateFilters(req, res);
  if (!filters) return;
  try {
    const result = analyticsService.getPlatformPerformance(filters);
    return res.json({ platforms: result.platforms });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch platform performance' });
  }
});

// GET /api/monthly
router.get('/monthly', (_req: Request, res: Response) => {
  try {
    const rows = analyticsService.getMonthlyReports();
    return res.json({ rows, total: rows.length });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch monthly reports' });
  }
});

// GET /api/expenses
router.get('/expenses', (req: Request, res: Response) => {
  const filters = parseAndValidateFilters(req, res);
  if (!filters) return;
  try {
    const result = analyticsService.getExpensesAnalytics(filters);
    return res.json(result);
  } catch {
    return res.status(500).json({ error: 'Failed to fetch expense analytics' });
  }
});

// GET /api/live-events (Server-Sent Events for real-time live Google Sheet updates)
router.get('/live-events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-store, no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const tabSession = req.tabSession;
  let closed = false;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    unsubscribe();
    res.end();
  };

  const sendSyncEvent = (statusPayload: object) => {
    if (closed || !isTabSessionActive(tabSession)) {
      cleanup();
      return;
    }
    res.write(`event: sync\ndata: ${JSON.stringify(statusPayload)}\n\n`);
  };

  sendSyncEvent(cacheService.syncStatus);

  const unsubscribe = cacheService.subscribe(nextStatus => {
    sendSyncEvent(nextStatus);
  });

  const heartbeat = setInterval(() => {
    if (!isTabSessionActive(tabSession)) {
      res.write('event: expired\ndata: {"code":"SESSION_IDLE_TIMEOUT"}\n\n');
      cleanup();
      return;
    }
    res.write(': ping\n\n');
  }, 15_000);
  heartbeat.unref();

  req.on('close', cleanup);
});

// GET /api/sync-status
router.get('/sync-status', (_req: Request, res: Response) => {
  return res.json(cacheService.syncStatus);
});

// POST /api/sync-refresh
router.post('/sync-refresh', syncLimiter, async (_req: Request, res: Response) => {
  try {
    const updatedStatus = await cacheService.sync();
    return res.json({ success: true, syncStatus: updatedStatus });
  } catch {
    return res.status(500).json({ error: 'Synchronization failed' });
  }
});

// GET /api/reports/export
router.get('/reports/export', exportLimiter, async (req: Request, res: Response) => {
  const parsedQuery = exportQuerySchema.safeParse({
    type: req.query.type,
    format: req.query.format || 'csv',
  });

  if (!parsedQuery.success) {
    return res.status(400).json({
      error: 'Invalid export request',
      message: parsedQuery.error.issues[0]?.message || 'Unsupported report type or format.',
    });
  }

  const filters = parseAndValidateFilters(req, res);
  if (!filters) return;

  const { type, format } = parsedQuery.data;

  try {
    let rows: object[] = [];
    let columns: ExportColumn[] = [];

    if (type === 'daily') {
      rows = analyticsService.getDailyPerformance(filters);
      columns = [
        { key: 'date', header: 'Date' },
        { key: 'leads', header: 'Leads' },
        { key: 'registrations', header: 'Registrations' },
        { key: 'verifiedDepositors', header: 'Verified Depositors' },
        { key: 'depositAmount', header: 'Deposit Amount (INR)' },
        { key: 'adSpend', header: 'Ad Spend (INR)' },
        { key: 'cpl', header: 'CPL (INR)' },
        { key: 'cpr', header: 'CPR (INR)' },
        { key: 'cpd', header: 'CPD (INR)' },
        { key: 'leadToRegPct', header: 'Lead to Reg %' },
        { key: 'regToDepPct', header: 'Reg to Depositor %' },
        { key: 'depositROAS', header: 'Deposit ROAS (x)' },
      ];
    } else if (type === 'platforms') {
      rows = analyticsService.getPlatformPerformance(filters).platforms;
      columns = [
        { key: 'platform', header: 'Platform' },
        { key: 'adSpend', header: 'Ad Spend (INR)' },
        { key: 'leads', header: 'Leads' },
        { key: 'registrations', header: 'Registrations' },
        { key: 'verifiedDepositors', header: 'Verified Depositors' },
        { key: 'depositAmount', header: 'Deposit Amount (INR)' },
        { key: 'cpl', header: 'CPL (INR)' },
        { key: 'cpr', header: 'CPR (INR)' },
        { key: 'cpd', header: 'CPD (INR)' },
        { key: 'leadToRegPct', header: 'Lead to Reg %' },
        { key: 'regToDepPct', header: 'Reg to Depositor %' },
        { key: 'depositROAS', header: 'Deposit ROAS (x)' },
      ];
    } else if (type === 'monthly') {
      rows = analyticsService.getMonthlyReports();
      columns = [
        { key: 'month', header: 'Month' },
        { key: 'leads', header: 'Total Leads' },
        { key: 'registrations', header: 'Total Registrations' },
        { key: 'verifiedDepositors', header: 'Verified Depositors' },
        { key: 'depositAmount', header: 'Total Deposits (INR)' },
        { key: 'adSpend', header: 'Total Ad Spend (INR)' },
        { key: 'businessExpenses', header: 'Business Expenses (INR)' },
        { key: 'totalBusinessCost', header: 'Total Business Cost (INR)' },
        { key: 'depositROAS', header: 'Deposit ROAS (x)' },
        { key: 'allInCpl', header: 'All-in CPL (INR)' },
        { key: 'allInCpr', header: 'All-in CPR (INR)' },
        { key: 'allInCpd', header: 'All-in CPD (INR)' },
        { key: 'depositToTotalCostMultiple', header: 'Deposit to Cost Multiple (x)' },
      ];
    } else {
      rows = analyticsService.getExpensesAnalytics(filters).items;
      columns = [
        { key: 'date', header: 'Date' },
        { key: 'category', header: 'Category' },
        { key: 'type', header: 'Type' },
        { key: 'amount', header: 'Amount (INR)' },
        { key: 'description', header: 'Description' },
      ];
    }

    const filename = `delta-${type}-report.${format}`;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    if (format === 'csv') {
      const csv = generateSafeCsv(rows, columns);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      return res.send(csv);
    }

    const buffer = await generateSafeExcelBuffer(type.toUpperCase(), rows, columns);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    return res.send(buffer);
  } catch {
    return res.status(500).json({ error: 'Failed to generate report export' });
  }
});

export default router;
