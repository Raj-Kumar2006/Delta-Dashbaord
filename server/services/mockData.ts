import { DailySummaryRow, PlatformPerformanceRow, BusinessExpenseRow, MonthlySummaryRow, MasterSettings } from '../types.js';

export const mockSettings: MasterSettings = {
  platforms: ['Meta Ads', 'Google Ads', 'Telegram Ads', 'Other'],
  expenseCategories: [
    'Landing Pages',
    'Graphics Designing',
    'Google Verified Ad Accounts',
    'Meta Agency Accounts',
    'Domain Purchase',
    'Software Subscription',
    'Meta Ad Account Commission',
    'Other Expenses'
  ]
};

function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate 60 days of realistic data ending today
export function generateMockDataset(): {
  dailySummary: DailySummaryRow[];
  platformPerformance: PlatformPerformanceRow[];
  businessExpenses: BusinessExpenseRow[];
  monthlySummary: MonthlySummaryRow[];
} {
  const dailySummary: DailySummaryRow[] = [];
  const platformPerformance: PlatformPerformanceRow[] = [];
  const businessExpenses: BusinessExpenseRow[] = [];
  const monthlySummaryMap = new Map<string, MonthlySummaryRow>();

  const today = new Date();
  const platforms = mockSettings.platforms;

  for (let i = 59; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const dateStr = formatLocalDate(d);
    const monthStr = dateStr.substring(0, 7);

    // Platform level breakdown
    let dayTotalLeads = 0;
    let dayTotalRegs = 0;
    let dayTotalDeps = 0;
    let dayTotalDepositAmt = 0;
    let dayTotalAdSpend = 0;

    // Platform weights
    const platWeights: Record<string, { spendBase: number; cplBase: number; regConv: number; depConv: number; avgDep: number }> = {
      'Meta Ads': { spendBase: 12000, cplBase: 80, regConv: 0.35, depConv: 0.20, avgDep: 2800 },
      'Google Ads': { spendBase: 9000, cplBase: 120, regConv: 0.45, depConv: 0.26, avgDep: 3400 },
      'Telegram Ads': { spendBase: 4000, cplBase: 40, regConv: 0.25, depConv: 0.15, avgDep: 2100 },
      'Other': { spendBase: 1500, cplBase: 65, regConv: 0.30, depConv: 0.18, avgDep: 2500 },
    };

    // Add some realistic day-of-week variation
    const dayOfWeek = d.getDay();
    const dayMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.25 : 0.95;
    const randomVariation = 0.85 + Math.random() * 0.3; // 85% - 115%

    for (const plat of platforms) {
      const cfg = platWeights[plat] || platWeights['Other'];
      const spend = Math.round(cfg.spendBase * dayMultiplier * randomVariation);
      const leads = Math.max(1, Math.round(spend / (cfg.cplBase * (0.9 + Math.random() * 0.2))));
      const regs = Math.max(0, Math.round(leads * cfg.regConv * (0.9 + Math.random() * 0.2)));
      const deps = Math.max(0, Math.round(regs * cfg.depConv * (0.85 + Math.random() * 0.3)));
      const depositAmt = Math.round(deps * cfg.avgDep * (0.9 + Math.random() * 0.2));

      platformPerformance.push({
        date: dateStr,
        platform: plat,
        adSpend: spend,
        leads,
        registrations: regs,
        verifiedDepositors: deps,
        depositAmount: depositAmt,
      });

      dayTotalAdSpend += spend;
      dayTotalLeads += leads;
      dayTotalRegs += regs;
      dayTotalDeps += deps;
      dayTotalDepositAmt += depositAmt;
    }

    dailySummary.push({
      date: dateStr,
      leads: dayTotalLeads,
      registrations: dayTotalRegs,
      verifiedDepositors: dayTotalDeps,
      depositAmount: dayTotalDepositAmt,
      adSpend: dayTotalAdSpend,
    });

    // Business expenses occasional injection
    if (i % 3 === 0 || d.getDate() === 1 || d.getDate() === 15) {
      const category = mockSettings.expenseCategories[Math.floor(Math.random() * mockSettings.expenseCategories.length)];
      const isFixed = ['Software Subscription', 'Domain Purchase', 'Meta Agency Accounts'].includes(category);
      const amount = isFixed ? 15000 + Math.round(Math.random() * 10000) : 3500 + Math.round(Math.random() * 7000);

      businessExpenses.push({
        id: `exp-${dateStr}-${i}`,
        date: dateStr,
        category,
        type: isFixed ? 'Fixed' : 'Variable',
        amount,
        description: `${category} payment for operational support`,
      });
    }

    // Accumulate monthly summary
    if (!monthlySummaryMap.has(monthStr)) {
      monthlySummaryMap.set(monthStr, {
        month: monthStr,
        leads: 0,
        registrations: 0,
        verifiedDepositors: 0,
        depositAmount: 0,
        adSpend: 0,
        businessExpenses: 0,
        totalBusinessCost: 0,
      });
    }

    const m = monthlySummaryMap.get(monthStr)!;
    m.leads += dayTotalLeads;
    m.registrations += dayTotalRegs;
    m.verifiedDepositors += dayTotalDeps;
    m.depositAmount += dayTotalDepositAmt;
    m.adSpend += dayTotalAdSpend;
  }

  // Calculate business expenses per month
  for (const exp of businessExpenses) {
    const monthStr = exp.date.substring(0, 7);
    if (monthlySummaryMap.has(monthStr)) {
      monthlySummaryMap.get(monthStr)!.businessExpenses += exp.amount;
    }
  }

  // Finalize monthly summaries
  const monthlySummary: MonthlySummaryRow[] = Array.from(monthlySummaryMap.values()).map(m => ({
    ...m,
    totalBusinessCost: m.adSpend + m.businessExpenses,
  })).sort((a, b) => b.month.localeCompare(a.month));

  return {
    dailySummary: dailySummary.sort((a, b) => b.date.localeCompare(a.date)),
    platformPerformance: platformPerformance.sort((a, b) => b.date.localeCompare(a.date)),
    businessExpenses: businessExpenses.sort((a, b) => b.date.localeCompare(a.date)),
    monthlySummary,
  };
}
