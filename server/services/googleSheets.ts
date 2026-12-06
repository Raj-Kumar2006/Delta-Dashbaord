import { google } from 'googleapis';
import { config } from '../config.js';
import {
  DailySummaryRow,
  AdAccountSpendRow,
  PlatformPerformanceRow,
  BusinessExpenseRow,
  MonthlySummaryRow,
  MasterSettings,
} from '../types.js';

const MAX_SHEET_ROWS = 50_000;
const MAX_CELL_TEXT_LEN = 500;

export function extractSheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const candidate = match ? match[1] : trimmed;
  return /^[a-zA-Z0-9_-]{20,80}$/.test(candidate) ? candidate : '';
}

export function isValidAppsScriptUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/')
    );
  } catch {
    return false;
  }
}

function isTrustedGoogleHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' || parsed.hostname.endsWith('.googleusercontent.com'))
    );
  } catch {
    return false;
  }
}

const SHEET_TIME_ZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHEET_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function formatIstDate(date: Date): string {
  return istDateFormatter.format(date);
}
function cleanCellText(val: unknown, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  // eslint-disable-next-line no-control-regex
  const cleaned = String(val).replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.length > MAX_CELL_TEXT_LEN ? cleaned.slice(0, MAX_CELL_TEXT_LEN) : cleaned;
}

export class GoogleSheetsService {
  private sheetsApi: ReturnType<typeof google.sheets> | null = null;
  private sheetId: string = '';
  private appsScriptUrl: string = '';

  constructor() {
    this.initAuth();
  }

  private initAuth() {
    this.sheetId = extractSheetId(config.googleSheets.sheetId);
    const email = config.googleSheets.serviceAccountEmail;
    const key = config.googleSheets.privateKey;
    const scriptUrl = config.googleSheets.appsScriptUrl;

    this.appsScriptUrl = isValidAppsScriptUrl(scriptUrl) ? scriptUrl : '';
    if (scriptUrl && !this.appsScriptUrl) {
      console.error('Invalid GOOGLE_APPS_SCRIPT_URL: must be an https://script.google.com/macros/... URL.');
    }

    if (this.sheetId && email && key) {
      try {
        const auth = new google.auth.JWT({
          email,
          key,
          scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
        });
        this.sheetsApi = google.sheets({ version: 'v4', auth });
      } catch {
        console.error('Failed to initialize Google Sheets service account auth.');
        this.sheetsApi = null;
      }
    } else {
      this.sheetsApi = null;
    }
  }

  public isConfigured(): boolean {
    const hasServiceAccount = Boolean(
      this.sheetId &&
      config.googleSheets.serviceAccountEmail &&
      config.googleSheets.privateKey &&
      this.sheetsApi
    );
    return Boolean(this.appsScriptUrl || hasServiceAccount);
  }

  public async fetchAllTabs(): Promise<{
    dailySummary: DailySummaryRow[];
    adAccountSpend: AdAccountSpendRow[];
    platformPerformance: PlatformPerformanceRow[];
    businessExpenses: BusinessExpenseRow[];
    monthlySummary: MonthlySummaryRow[];
    settings: MasterSettings;
  }> {
    if (this.appsScriptUrl) {
      return this.fetchViaAppsScript();
    }

    if (!this.isConfigured() || !this.sheetsApi) {
      throw new Error('Google Sheets credentials are not configured on the server.');
    }

    const ranges = [
      'Daily Summary!A:Z',
      'Ad Account Spend!A:Z',
      'Platform Performance!A:Z',
      'Business Expenses!A:Z',
      'Monthly Summary!A:Z',
      'Settings!A:Z',
    ];

    const response = await this.sheetsApi.spreadsheets.values.batchGet({
      spreadsheetId: this.sheetId,
      ranges,
      valueRenderOption: 'UNFORMATTED_VALUE',
    });

    const valueRanges = response.data.valueRanges || [];

    const dailySummaryRows = this.parseDailySummary(valueRanges[0]?.values || []);
    const adAccountSpendRows = this.parseAdAccountSpend(valueRanges[1]?.values || []);
    const platformPerformanceRows = this.parsePlatformPerformance(valueRanges[2]?.values || []);
    const businessExpenseRows = this.parseBusinessExpenses(valueRanges[3]?.values || []);
    const monthlySummaryRows = this.parseMonthlySummary(valueRanges[4]?.values || []);
    const settings = this.parseSettings(valueRanges[5]?.values || []);

    return {
      dailySummary: dailySummaryRows,
      adAccountSpend: adAccountSpendRows,
      platformPerformance: platformPerformanceRows,
      businessExpenses: businessExpenseRows,
      monthlySummary: monthlySummaryRows,
      settings,
    };
  }

  private async fetchViaAppsScript(): Promise<{
    dailySummary: DailySummaryRow[];
    adAccountSpend: AdAccountSpendRow[];
    platformPerformance: PlatformPerformanceRow[];
    businessExpenses: BusinessExpenseRow[];
    monthlySummary: MonthlySummaryRow[];
    settings: MasterSettings;
  }> {
    const url = new URL(this.appsScriptUrl);
    if (config.googleSheets.appsScriptToken) {
      url.searchParams.set('token', config.googleSheets.appsScriptToken);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`Apps Script endpoint returned HTTP ${response.status}.`);
    }

    if (response.url && !isTrustedGoogleHost(response.url)) {
      throw new Error('Apps Script endpoint redirected to an untrusted host.');
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      throw new Error('Apps Script endpoint returned non-JSON content.');
    }

    const payload = (await response.json()) as Record<string, unknown>;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || 'error' in payload) {
      throw new Error('Apps Script endpoint returned an error response.');
    }

    const asGrid = (val: unknown): unknown[][] =>
      Array.isArray(val) ? (val.slice(0, MAX_SHEET_ROWS) as unknown[][]) : [];

    return {
      dailySummary: this.parseDailySummary(asGrid(payload.dailySummary)),
      adAccountSpend: this.parseAdAccountSpend(asGrid(payload.adAccountSpend)),
      platformPerformance: this.parsePlatformPerformance(asGrid(payload.platformPerformance)),
      businessExpenses: this.parseBusinessExpenses(asGrid(payload.businessExpenses)),
      monthlySummary: this.parseMonthlySummary(asGrid(payload.monthlySummary)),
      settings: this.parseSettings(asGrid(payload.settings)),
    };
  }

  private cleanNumber(val: unknown): number {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (val === null || val === undefined || val === '') return 0;
    const str = String(val).replace(/[₹,$\s]/g, '').trim();
    const num = parseFloat(str);
    return Number.isFinite(num) ? num : 0;
  }

  private cleanDate(val: unknown): string {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'number' && Number.isFinite(val)) {
      // Convert Excel/Sheets serial date using UTC calendar components to avoid local timezone drift
      const utcMs = Math.round((val - 25569) * 86400 * 1000);
      const date = new Date(utcMs);
      const y = date.getUTCFullYear();
      const m = String(date.getUTCMonth() + 1).padStart(2, '0');
      const d = String(date.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    const str = String(val).trim();
    // Apps Script serializes Sheet local dates (Asia/Kolkata midnight) as UTC ISO timestamps (e.g. T18:30:00.000Z)
    if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
      const parsed = new Date(str);
      if (!Number.isNaN(parsed.getTime())) {
        return formatIstDate(parsed);
      }
    }
    const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const parts = str.split(/[-/.]/);
    if (parts.length === 3) {
      if (parts[0].length === 4 && /^\d+$/.test(parts[1]) && /^\d+$/.test(parts[2])) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      }
      if (parts[2].length === 4 && /^\d+$/.test(parts[0]) && /^\d+$/.test(parts[1])) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    const textDate = new Date(`${str} UTC`);
    if (!Number.isNaN(textDate.getTime())) {
      const y = textDate.getUTCFullYear();
      const m = String(textDate.getUTCMonth() + 1).padStart(2, '0');
      const d = String(textDate.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return '';
  }

  private isDerivedMetricHeader(header: string): boolean {
    return /\bcost\b|\bper\b|\bto\b|%|\broas\b|\bmultiple\b|\ball-in\b|\bcpl\b|\bcpr\b|\bcpd\b/.test(header);
  }

  private findCountColumnIdx(headers: string[], matcher: (h: string) => boolean): number {
    return headers.findIndex(h => !this.isDerivedMetricHeader(h) && matcher(h));
  }

  private findDepositAmountIdx(headers: string[]): number {
    const isDepositAmountCandidate = (h: string) =>
      h.includes('deposit') &&
      !h.includes('depositor') &&
      !h.includes('verified') &&
      !this.isDerivedMetricHeader(h);

    const exactIdx = headers.findIndex(
      h =>
        isDepositAmountCandidate(h) &&
        (h.includes('amount') ||
          h.includes('total') ||
          /\brs\.?\b/.test(h) ||
          h.includes('₹') ||
          h.includes('inr') ||
          /\bdeposits\b/.test(h))
    );
    if (exactIdx >= 0) return exactIdx;

    return headers.findIndex(isDepositAmountCandidate);
  }

  private parseDailySummary(values: unknown[][]): DailySummaryRow[] {
    if (values.length < 2) return [];
    const headers = values[0].map(h => String(h).trim().toLowerCase());

    const dateIdx = headers.findIndex(h => h.includes('date'));
    const leadsIdx = this.findCountColumnIdx(headers, h => h.includes('lead'));
    const regIdx = this.findCountColumnIdx(headers, h => h.includes('reg'));
    const depIdx = this.findCountColumnIdx(headers, h => h.includes('depositor') || h.includes('verified'));
    const depAmtIdx = this.findDepositAmountIdx(headers);
    const spendIdx = headers.findIndex(h => h.includes('ad spend') || h.includes('ad_spend') || h.includes('spend'));

    if (dateIdx < 0) return [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    const rows: DailySummaryRow[] = [];
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row || row.length === 0) continue;
      const date = this.cleanDate(row[dateIdx]);
      if (!date) continue;

      rows.push({
        date,
        leads: leadsIdx >= 0 ? this.cleanNumber(row[leadsIdx]) : 0,
        registrations: regIdx >= 0 ? this.cleanNumber(row[regIdx]) : 0,
        verifiedDepositors: depIdx >= 0 ? this.cleanNumber(row[depIdx]) : 0,
        depositAmount: depAmtIdx >= 0 ? this.cleanNumber(row[depAmtIdx]) : 0,
        adSpend: spendIdx >= 0 ? this.cleanNumber(row[spendIdx]) : 0,
      });
    }
    return rows;
  }

  private parseAdAccountSpend(values: unknown[][]): AdAccountSpendRow[] {
    if (values.length < 2) return [];
    const headers = values[0].map(h => String(h).trim().toLowerCase());
    const dateIdx = headers.findIndex(h => h.includes('date'));
    const platIdx = headers.findIndex(h => h.includes('platform'));
    const spendIdx = headers.findIndex(h => h.includes('spend') || h.includes('amount'));
    const acctIdx = headers.findIndex(h => h.includes('account'));

    if (dateIdx < 0) return [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    const rows: AdAccountSpendRow[] = [];
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row) continue;
      const date = this.cleanDate(row[dateIdx]);
      if (!date) continue;
      rows.push({
        date,
        platform: platIdx >= 0 ? cleanCellText(row[platIdx], 'Other') : 'Other',
        adSpend: spendIdx >= 0 ? this.cleanNumber(row[spendIdx]) : 0,
        adAccountName: acctIdx >= 0 ? cleanCellText(row[acctIdx]) : undefined,
      });
    }
    return rows;
  }

  private parsePlatformPerformance(values: unknown[][]): PlatformPerformanceRow[] {
    if (values.length < 2) return [];
    const headers = values[0].map(h => String(h).trim().toLowerCase());
    const dateIdx = headers.findIndex(h => h.includes('date'));
    const platIdx = headers.findIndex(h => h.includes('platform'));
    const spendIdx = headers.findIndex(h => h.includes('ad spend') || h.includes('ad_spend') || h.includes('spend'));
    const leadsIdx = this.findCountColumnIdx(headers, h => h.includes('lead'));
    const regIdx = this.findCountColumnIdx(headers, h => h.includes('reg'));
    const depIdx = this.findCountColumnIdx(headers, h => h.includes('depositor') || h.includes('verified'));
    const depAmtIdx = this.findDepositAmountIdx(headers);

    if (dateIdx < 0) return [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    const rows: PlatformPerformanceRow[] = [];
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row) continue;
      const date = this.cleanDate(row[dateIdx]);
      if (!date) continue;
      rows.push({
        date,
        platform: platIdx >= 0 ? cleanCellText(row[platIdx], 'Other') : 'Other',
        adSpend: spendIdx >= 0 ? this.cleanNumber(row[spendIdx]) : 0,
        leads: leadsIdx >= 0 ? this.cleanNumber(row[leadsIdx]) : 0,
        registrations: regIdx >= 0 ? this.cleanNumber(row[regIdx]) : 0,
        verifiedDepositors: depIdx >= 0 ? this.cleanNumber(row[depIdx]) : 0,
        depositAmount: depAmtIdx >= 0 ? this.cleanNumber(row[depAmtIdx]) : 0,
      });
    }
    return rows;
  }

  private parseBusinessExpenses(values: unknown[][]): BusinessExpenseRow[] {
    if (values.length < 2) return [];
    const headers = values[0].map(h => String(h).trim().toLowerCase());
    const dateIdx = headers.findIndex(h => h.includes('date'));
    const catIdx = headers.findIndex(h => h.includes('category'));
    const typeIdx = headers.findIndex(h => h.includes('type'));
    const amtIdx = headers.findIndex(h => h.includes('amount') || h.includes('cost'));
    const descIdx = headers.findIndex(h => h.includes('description') || h.includes('note'));
    const remarksIdx = headers.findIndex(h => h.includes('remark'));

    if (dateIdx < 0) return [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    const rows: BusinessExpenseRow[] = [];
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row) continue;
      const date = this.cleanDate(row[dateIdx]);
      if (!date) continue;
      const rawType = typeIdx >= 0 ? cleanCellText(row[typeIdx], 'Variable') : 'Variable';
      const type: 'Fixed' | 'Variable' = /fixed/i.test(rawType) ? 'Fixed' : 'Variable';
      const desc = descIdx >= 0 ? cleanCellText(row[descIdx]) : '';
      const remarks = remarksIdx >= 0 ? cleanCellText(row[remarksIdx]) : '';

      rows.push({
        id: `exp-${i}-${date}`,
        date,
        category: catIdx >= 0 ? cleanCellText(row[catIdx], 'Other Expenses') : 'Other Expenses',
        type,
        amount: amtIdx >= 0 ? this.cleanNumber(row[amtIdx]) : 0,
        description: desc || remarks,
      });
    }
    return rows;
  }

  private formatMonthLabel(rawVal: unknown): string {
    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
      const utcMs = Math.round((rawVal - 25569) * 86400 * 1000);
      const parsed = new Date(utcMs);
      if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(parsed);
      }
    }
    const raw = cleanCellText(rawVal);
    if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
      const parsed = new Date(raw);
      if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: SHEET_TIME_ZONE,
        }).format(parsed);
      }
    }
    return raw;
  }

  private parseMonthlySummary(values: unknown[][]): MonthlySummaryRow[] {
    if (values.length < 2) return [];
    const headers = values[0].map(h => String(h).trim().toLowerCase());
    const monthIdx = headers.findIndex(h => h.includes('month'));
    const leadsIdx = this.findCountColumnIdx(headers, h => h.includes('lead'));
    const regIdx = this.findCountColumnIdx(headers, h => h.includes('reg'));
    const depIdx = this.findCountColumnIdx(headers, h => h.includes('depositor') || h.includes('verified'));
    const depAmtIdx = this.findDepositAmountIdx(headers);
    const adSpendIdx = headers.findIndex(h => h.includes('ad spend') || h.includes('ad_spend') || h.includes('spend'));
    const expIdx = headers.findIndex(h => h.includes('expense'));

    if (monthIdx < 0) return [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    const rows: MonthlySummaryRow[] = [];
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row) continue;
      const rawMonthCell = row[monthIdx];
      const monthRaw = cleanCellText(rawMonthCell);
      if (!monthRaw) continue;

      const leads = leadsIdx >= 0 ? this.cleanNumber(row[leadsIdx]) : 0;
      const registrations = regIdx >= 0 ? this.cleanNumber(row[regIdx]) : 0;
      const verifiedDepositors = depIdx >= 0 ? this.cleanNumber(row[depIdx]) : 0;
      const depositAmount = depAmtIdx >= 0 ? this.cleanNumber(row[depAmtIdx]) : 0;
      const adSpend = adSpendIdx >= 0 ? this.cleanNumber(row[adSpendIdx]) : 0;
      const businessExpenses = expIdx >= 0 ? this.cleanNumber(row[expIdx]) : 0;

      // Skip pre-filled zero template rows with no recorded activity
      if (
        leads === 0 &&
        registrations === 0 &&
        verifiedDepositors === 0 &&
        depositAmount === 0 &&
        adSpend === 0 &&
        businessExpenses === 0
      ) {
        continue;
      }

      rows.push({
        month: this.formatMonthLabel(rawMonthCell),
        leads,
        registrations,
        verifiedDepositors,
        depositAmount,
        adSpend,
        businessExpenses,
        totalBusinessCost: adSpend + businessExpenses,
      });
    }
    return rows;
  }

  private parseSettings(values: unknown[][]): MasterSettings {
    if (values.length < 2) {
      return { platforms: [], expenseCategories: [] };
    }

    const headers = values[0].map(h => String(h).trim().toLowerCase());
    const platIdx = headers.findIndex(h => h.includes('platform'));
    const catIdx = headers.findIndex(h => h.includes('categor') || h.includes('expense'));

    const platforms: string[] = [];
    const expenseCategories: string[] = [];

    const rowLimit = Math.min(values.length, MAX_SHEET_ROWS);
    for (let i = 1; i < rowLimit; i++) {
      const row = values[i];
      if (!row) continue;
      if (platIdx >= 0 && row[platIdx]) {
        const p = cleanCellText(row[platIdx]);
        if (p && !platforms.includes(p)) platforms.push(p);
      }
      if (catIdx >= 0 && row[catIdx]) {
        const c = cleanCellText(row[catIdx]);
        if (c && !expenseCategories.includes(c)) expenseCategories.push(c);
      }
    }

    return {
      platforms,
      expenseCategories,
    };
  }
}
