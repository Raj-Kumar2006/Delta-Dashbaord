import crypto from 'crypto';
import { GoogleSheetsService } from './googleSheets.js';
import { generateMockDataset, mockSettings } from './mockData.js';
import { config } from '../config.js';
import {
  DailySummaryRow,
  AdAccountSpendRow,
  PlatformPerformanceRow,
  BusinessExpenseRow,
  MonthlySummaryRow,
  MasterSettings,
  SyncStatus,
} from '../types.js';

class CacheService {
  private googleSheetsService: GoogleSheetsService;

  public dailySummary: DailySummaryRow[] = [];
  public adAccountSpend: AdAccountSpendRow[] = [];
  public platformPerformance: PlatformPerformanceRow[] = [];
  public businessExpenses: BusinessExpenseRow[] = [];
  public monthlySummary: MonthlySummaryRow[] = [];
  public settings: MasterSettings = mockSettings;

  public syncStatus: SyncStatus = {
    status: 'idle',
    lastSyncTime: null,
    lastError: null,
    mode: 'mock',
    sheetId: 'Demo Mode',
    dataVersion: 1,
    recordsCount: {
      dailySummary: 0,
      platformPerformance: 0,
      businessExpenses: 0,
      monthlySummary: 0,
    },
  };

  private dataVersion = 1;
  private lastSnapshotHash = '';
  private listeners = new Set<(status: SyncStatus) => void>();
  private syncIntervalHandle: NodeJS.Timeout | null = null;
  private inFlightSync: Promise<SyncStatus> | null = null;

  constructor() {
    this.googleSheetsService = new GoogleSheetsService();
    this.initDefaultData();
    this.startScheduledSync();
  }

  private initDefaultData() {
    const mock = generateMockDataset();
    this.dailySummary = mock.dailySummary;
    this.adAccountSpend = [];
    this.platformPerformance = mock.platformPerformance;
    this.businessExpenses = mock.businessExpenses;
    this.monthlySummary = mock.monthlySummary;
    this.settings = mockSettings;

    this.lastSnapshotHash = this.computeSnapshotHash();
    this.syncStatus = {
      status: 'synced',
      lastSyncTime: new Date().toISOString(),
      lastError: null,
      mode: 'mock',
      sheetId:
        config.googleSheets.sheetId || config.googleSheets.appsScriptUrl
          ? 'Configured (Pending Sync)'
          : 'Demo Mode',
      dataVersion: this.dataVersion,
      recordsCount: {
        dailySummary: this.dailySummary.length,
        platformPerformance: this.platformPerformance.length,
        businessExpenses: this.businessExpenses.length,
        monthlySummary: this.monthlySummary.length,
      },
    };
  }

  private computeSnapshotHash(): string {
    return crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          dailySummary: this.dailySummary,
          adAccountSpend: this.adAccountSpend,
          platformPerformance: this.platformPerformance,
          businessExpenses: this.businessExpenses,
          monthlySummary: this.monthlySummary,
          settings: this.settings,
        })
      )
      .digest('hex');
  }

  public subscribe(listener: (status: SyncStatus) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitStatus() {
    const snapshot = { ...this.syncStatus };
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch {
        // Ignore broken listener
      }
    }
  }

  public sync(options: { silent?: boolean } = {}): Promise<SyncStatus> {
    if (this.inFlightSync) {
      return this.inFlightSync;
    }

    this.inFlightSync = this.executeSync(options.silent === true).finally(() => {
      this.inFlightSync = null;
    });
    return this.inFlightSync;
  }

  private async executeSync(silent: boolean): Promise<SyncStatus> {
    const prevMode = this.syncStatus.mode;
    const prevStatus = this.syncStatus.status;

    if (!silent) {
      this.syncStatus.status = 'syncing';
      this.syncStatus.lastError = null;
    }

    try {
      if (this.googleSheetsService.isConfigured()) {
        const data = await this.googleSheetsService.fetchAllTabs();
        this.dailySummary = data.dailySummary;
        this.adAccountSpend = data.adAccountSpend;
        this.platformPerformance = data.platformPerformance;
        this.businessExpenses = data.businessExpenses;
        this.monthlySummary = data.monthlySummary;
        this.settings = data.settings;

        const nextHash = this.computeSnapshotHash();
        const dataChanged = nextHash !== this.lastSnapshotHash || prevMode !== 'live';
        if (dataChanged) {
          this.lastSnapshotHash = nextHash;
          this.dataVersion += 1;
        }

        this.syncStatus = {
          status: 'synced',
          lastSyncTime: new Date().toISOString(),
          lastError: null,
          mode: 'live',
          sheetId: 'Connected Workbook',
          dataVersion: this.dataVersion,
          recordsCount: {
            dailySummary: this.dailySummary.length,
            platformPerformance: this.platformPerformance.length,
            businessExpenses: this.businessExpenses.length,
            monthlySummary: this.monthlySummary.length,
          },
        };

        if (dataChanged || prevStatus !== 'synced' || !silent) {
          this.emitStatus();
        }
      } else {
        const mock = generateMockDataset();
        this.dailySummary = mock.dailySummary;
        this.platformPerformance = mock.platformPerformance;
        this.businessExpenses = mock.businessExpenses;
        this.monthlySummary = mock.monthlySummary;

        const nextHash = this.computeSnapshotHash();
        if (nextHash !== this.lastSnapshotHash) {
          this.lastSnapshotHash = nextHash;
          this.dataVersion += 1;
        }

        this.syncStatus = {
          status: 'synced',
          lastSyncTime: new Date().toISOString(),
          lastError: null,
          mode: 'mock',
          sheetId: 'Demo Mode',
          dataVersion: this.dataVersion,
          recordsCount: {
            dailySummary: this.dailySummary.length,
            platformPerformance: this.platformPerformance.length,
            businessExpenses: this.businessExpenses.length,
            monthlySummary: this.monthlySummary.length,
          },
        };
        if (!silent) {
          this.emitStatus();
        }
      }
    } catch {
      if (prevStatus !== 'failed') {
        console.error('Google Sheets sync failed.');
      }
      this.syncStatus.status = 'failed';
      this.syncStatus.lastError =
        'Unable to synchronize with Google Sheets. Retaining last verified dataset.';
      this.emitStatus();
    }

    return this.syncStatus;
  }

  private startScheduledSync() {
    if (this.googleSheetsService.isConfigured()) {
      this.sync({ silent: true }).catch(() => {
        console.error('Initial scheduled Google Sheets sync failed.');
      });

      const intervalMs = config.googleSheets.liveSyncIntervalSeconds * 1000;
      this.syncIntervalHandle = setInterval(() => {
        this.sync({ silent: true }).catch(() => {
          // Handled inside executeSync
        });
      }, intervalMs);
      this.syncIntervalHandle.unref();
    }
  }

  public stopScheduledSync() {
    if (this.syncIntervalHandle) {
      clearInterval(this.syncIntervalHandle);
      this.syncIntervalHandle = null;
    }
  }
}

export const cacheService = new CacheService();
