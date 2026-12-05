export interface DailySummaryRow {
  date: string; // YYYY-MM-DD
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
  adSpend: number;
  notes?: string;
}

export interface AdAccountSpendRow {
  date: string;
  platform: 'Meta Ads' | 'Google Ads' | 'Telegram Ads' | 'Other' | string;
  adSpend: number;
  adAccountName?: string;
}

export interface PlatformPerformanceRow {
  date: string;
  platform: 'Meta Ads' | 'Google Ads' | 'Telegram Ads' | 'Other' | string;
  adSpend: number;
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
}

export interface BusinessExpenseRow {
  id: string;
  date: string;
  category: 
    | 'Landing Pages'
    | 'Graphics Designing'
    | 'Google Verified Ad Accounts'
    | 'Meta Agency Accounts'
    | 'Domain Purchase'
    | 'Software Subscription'
    | 'Meta Ad Account Commission'
    | 'Other Expenses'
    | string;
  type: 'Fixed' | 'Variable';
  amount: number;
  description?: string;
}

export interface MonthlySummaryRow {
  month: string; // YYYY-MM
  leads: number;
  registrations: number;
  verifiedDepositors: number;
  depositAmount: number;
  adSpend: number;
  businessExpenses: number;
  totalBusinessCost: number;
}

export interface MasterSettings {
  platforms: string[];
  expenseCategories: string[];
}

export interface SyncStatus {
  status: 'idle' | 'syncing' | 'synced' | 'failed';
  lastSyncTime: string | null;
  lastError: string | null;
  mode: 'live' | 'mock';
  sheetId: string;
  dataVersion?: number;
  recordsCount: {
    dailySummary: number;
    platformPerformance: number;
    businessExpenses: number;
    monthlySummary: number;
  };
}

export interface FilterOptions {
  startDate?: string;
  endDate?: string;
  preset?: string;
}

export interface OverviewKPIs {
  totalLeads: number;
  totalRegistrations: number;
  verifiedDepositors: number;
  totalDepositAmount: number;
  totalAdSpend: number;
  totalBusinessExpenses: number;
  totalBusinessCost: number;
  depositROAS: number | null; // Total Deposit / Total Ad Spend
  allInCostPerLead: number | null; // Total Business Cost / Leads
  allInCostPerRegistration: number | null; // Total Business Cost / Registrations
  allInCostPerDepositor: number | null; // Total Business Cost / Depositors
  depositToTotalCostMultiple: number | null; // Total Deposit / Total Business Cost
  
  // Platform Metrics summary
  cpl: number | null; // Ad Spend / Leads
  cpr: number | null; // Ad Spend / Registrations
  cpd: number | null; // Ad Spend / Depositors
  leadToRegistrationPct: number | null;
  registrationToDepositorPct: number | null;

  // Prior period comparisons (% delta)
  comparison?: {
    depositAmountDelta: number | null;
    adSpendDelta: number | null;
    roasDelta: number | null;
    totalCostDelta: number | null;
    leadsDelta: number | null;
    depositorsDelta: number | null;
  };
}
