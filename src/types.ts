export interface DailyRecord {
  date: string;
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
  adSpend: number;
  cpl?: number | null;
  cpr?: number | null;
  cpd?: number | null;
  leadToRegPct?: number | null;
  regToDepPct?: number | null;
  depositROAS?: number | null;
}

export interface PlatformRecord {
  platform: string;
  adSpend: number;
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
  cpl: number | null;
  cpr: number | null;
  cpd: number | null;
  leadToRegPct: number | null;
  regToDepPct: number | null;
  depositROAS: number | null;
}

export interface ExpenseRecord {
  id: string;
  date: string;
  category: string;
  type: 'Fixed' | 'Variable';
  amount: number;
  description?: string;
}

export interface MonthlyRecord {
  month: string;
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
  adSpend: number;
  businessExpenses: number;
  totalBusinessCost: number;
  cpl: number | null;
  cpr: number | null;
  cpd: number | null;
  leadToRegPct: number | null;
  regToDepPct: number | null;
  depositROAS: number | null;
  allInCpl: number | null;
  allInCpr: number | null;
  allInCpd: number | null;
  depositToTotalCostMultiple: number | null;
}

export interface OverviewData {
  kpis: {
    totalLeads: number;
    totalRegistrations: number;
    verifiedDepositors: number;
    totalDepositAmount: number;
    totalAdSpend: number;
    totalBusinessExpenses: number;
    totalBusinessCost: number;
    depositROAS: number | null;
    allInCostPerLead: number | null;
    allInCostPerRegistration: number | null;
    allInCostPerDepositor: number | null;
    depositToTotalCostMultiple: number | null;
    cpl: number | null;
    cpr: number | null;
    cpd: number | null;
    leadToRegistrationPct: number | null;
    registrationToDepositorPct: number | null;
  };
  activeRange: {
    start: string;
    end: string;
  };
  charts: {
    dailyTrends: Array<{
      date: string;
      leads: number;
      registrations: number;
      verifiedDepositors: number;
      depositAmount: number;
      adSpend: number;
      roas: number | null;
    }>;
    platformShare: Array<{
      platform: string;
      adSpend: number;
      depositAmount: number;
      leads: number;
      verifiedDepositors: number;
      roas: number | null;
    }>;
    costVsDeposit: Array<{
      date: string;
      depositAmount: number;
      totalBusinessCost: number;
    }>;
  };
}

export interface SyncStatus {
  status: 'idle' | 'syncing' | 'synced' | 'failed';
  lastSyncTime: string | null;
  lastError: string | null;
  mode: 'live' | 'unconfigured';
  sheetId: string;
  dataVersion?: number;
  recordsCount: {
    dailySummary: number;
    platformPerformance: number;
    businessExpenses: number;
    monthlySummary: number;
  };
}

export type DatePreset = 
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'custom';
