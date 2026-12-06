import { cacheService } from './cacheService.js';
import { OverviewKPIs, FilterOptions } from '../types.js';

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function toLocalDateStr(d: Date): string {
  return istDateFormatter.format(d);
}

function getIstNowDateParts(): { year: number; month: number; day: number; dayOfWeek: number; todayStr: string } {
  const todayStr = toLocalDateStr(new Date());
  const [year, month, day] = todayStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return {
    year,
    month: month - 1,
    day,
    dayOfWeek: utcDate.getUTCDay(),
    todayStr,
  };
}

export class AnalyticsService {
  /**
   * Filter rows by date string YYYY-MM-DD
   */
  public filterByDate<T extends { date: string }>(rows: T[], filters: FilterOptions): T[] {
    let result = [...rows];
    const { startDate, endDate, preset } = filters;

    const { year, month, day, dayOfWeek, todayStr } = getIstNowDateParts();
    const dateFromOffset = (offsetDays: number) => {
      const shifted = new Date(Date.UTC(year, month, day + offsetDays));
      const sy = shifted.getUTCFullYear();
      const sm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
      const sd = String(shifted.getUTCDate()).padStart(2, '0');
      return `${sy}-${sm}-${sd}`;
    };

    let start = startDate;
    let end = endDate;

    if (preset && preset !== 'custom') {
      switch (preset) {
        case 'today':
          start = todayStr;
          end = todayStr;
          break;
        case 'yesterday': {
          start = dateFromOffset(-1);
          end = start;
          break;
        }
        case 'last_7_days': {
          start = dateFromOffset(-6);
          end = todayStr;
          break;
        }
        case 'last_30_days': {
          start = dateFromOffset(-29);
          end = todayStr;
          break;
        }
        case 'this_week': {
          const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
          start = dateFromOffset(diffToMonday);
          end = todayStr;
          break;
        }
        case 'last_week': {
          const diffToThisMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
          start = dateFromOffset(diffToThisMonday - 7);
          end = dateFromOffset(diffToThisMonday - 1);
          break;
        }
        case 'this_month': {
          start = `${todayStr.substring(0, 7)}-01`;
          end = todayStr;
          break;
        }
        case 'last_month': {
          const prevMonthStart = new Date(Date.UTC(year, month - 1, 1));
          const prevMonthEnd = new Date(Date.UTC(year, month, 0));
          start = `${prevMonthStart.getUTCFullYear()}-${String(prevMonthStart.getUTCMonth() + 1).padStart(2, '0')}-01`;
          end = `${prevMonthEnd.getUTCFullYear()}-${String(prevMonthEnd.getUTCMonth() + 1).padStart(2, '0')}-${String(prevMonthEnd.getUTCDate()).padStart(2, '0')}`;
          break;
        }
        default:
          break;
      }
    }

    if (start) {
      result = result.filter(r => r.date >= start!);
    }
    if (end) {
      result = result.filter(r => r.date <= end!);
    }

    return result;
  }

  public getOverviewKPIs(filters: FilterOptions): {
    kpis: OverviewKPIs;
    activeRange: { start: string; end: string };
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
  } {
    const dailyFiltered = this.filterByDate(cacheService.dailySummary, filters);
    const platformFiltered = this.filterByDate(cacheService.platformPerformance, filters);
    const expensesFiltered = this.filterByDate(cacheService.businessExpenses, filters);

    // Sum daily performance
    let totalLeads = 0;
    let totalRegistrations = 0;
    let verifiedDepositors = 0;
    let totalDepositAmount = 0;
    let totalAdSpend = 0;

    for (const d of dailyFiltered) {
      totalLeads += d.leads;
      totalRegistrations += d.registrations;
      verifiedDepositors += d.verifiedDepositors;
      totalDepositAmount += d.depositAmount;
      totalAdSpend += d.adSpend;
    }

    // Sum business expenses
    let totalBusinessExpenses = 0;
    for (const e of expensesFiltered) {
      totalBusinessExpenses += e.amount;
    }

    // Specific business calculation rules from 01-product-overview.md & 04-technical-overview.md
    // Total Business Cost = Total Ad Spend + Total Business Expenses
    const totalBusinessCost = totalAdSpend + totalBusinessExpenses;

    // Deposit ROAS = Total Deposit Amount ÷ Total Ad Spend (advertising expenditure only!)
    const depositROAS = totalAdSpend > 0 ? Number((totalDepositAmount / totalAdSpend).toFixed(2)) : null;

    // All-in Cost Per Lead = Total Business Cost ÷ Total Leads
    const allInCostPerLead = totalLeads > 0 ? Math.round(totalBusinessCost / totalLeads) : null;

    // All-in Cost Per Registration = Total Business Cost ÷ Total Registrations
    const allInCostPerRegistration = totalRegistrations > 0 ? Math.round(totalBusinessCost / totalRegistrations) : null;

    // All-in Cost Per Depositor = Total Business Cost ÷ Verified Depositors
    const allInCostPerDepositor = verifiedDepositors > 0 ? Math.round(totalBusinessCost / verifiedDepositors) : null;

    // Deposit to Total Cost Multiple = Deposit Amount ÷ Total Business Cost
    const depositToTotalCostMultiple = totalBusinessCost > 0 ? Number((totalDepositAmount / totalBusinessCost).toFixed(2)) : null;

    // Direct Ad metrics
    const cpl = totalLeads > 0 ? Math.round(totalAdSpend / totalLeads) : null;
    const cpr = totalRegistrations > 0 ? Math.round(totalAdSpend / totalRegistrations) : null;
    const cpd = verifiedDepositors > 0 ? Math.round(totalAdSpend / verifiedDepositors) : null;
    const leadToRegistrationPct = totalLeads > 0 ? Number(((totalRegistrations / totalLeads) * 100).toFixed(1)) : null;
    const registrationToDepositorPct = totalRegistrations > 0 ? Number(((verifiedDepositors / totalRegistrations) * 100).toFixed(1)) : null;

    // Daily Trends chart data (sorted ascending chronologically for chart)
    const sortedDaily = [...dailyFiltered].sort((a, b) => a.date.localeCompare(b.date));
    const dailyExpenseMap = new Map<string, number>();
    for (const exp of expensesFiltered) {
      dailyExpenseMap.set(exp.date, (dailyExpenseMap.get(exp.date) || 0) + exp.amount);
    }

    const dailyTrends = sortedDaily.map(d => ({
      date: d.date,
      leads: d.leads,
      registrations: d.registrations,
      verifiedDepositors: d.verifiedDepositors,
      depositAmount: d.depositAmount,
      adSpend: d.adSpend,
      roas: d.adSpend > 0 ? Number((d.depositAmount / d.adSpend).toFixed(2)) : 0,
    }));

    const dailyByDate = new Map<string, (typeof sortedDaily)[number]>();
    for (const d of sortedDaily) {
      dailyByDate.set(d.date, d);
    }
    const costDates = Array.from(new Set([...dailyByDate.keys(), ...dailyExpenseMap.keys()])).sort((a, b) =>
      a.localeCompare(b)
    );

    const costVsDeposit = costDates.map(date => {
      const day = dailyByDate.get(date);
      const dayExpense = dailyExpenseMap.get(date) || 0;
      return {
        date,
        depositAmount: day?.depositAmount || 0,
        totalBusinessCost: (day?.adSpend || 0) + dayExpense,
      };
    });

    // Platform share aggregation (merging Ad Account Spend when Platform Performance omits spend)
    const platMap = this.aggregateByPlatform(filters);

    const platformShare = Array.from(platMap.entries()).map(([platform, vals]) => ({
      platform,
      adSpend: vals.adSpend,
      depositAmount: vals.depositAmount,
      leads: vals.leads,
      verifiedDepositors: vals.verifiedDepositors,
      roas: vals.adSpend > 0 ? Number((vals.depositAmount / vals.adSpend).toFixed(2)) : null,
    }));

    const start = dailyFiltered.length > 0 ? sortedDaily[0].date : '';
    const end = dailyFiltered.length > 0 ? sortedDaily[sortedDaily.length - 1].date : '';

    return {
      kpis: {
        totalLeads,
        totalRegistrations,
        verifiedDepositors,
        totalDepositAmount,
        totalAdSpend,
        totalBusinessExpenses,
        totalBusinessCost,
        depositROAS,
        allInCostPerLead,
        allInCostPerRegistration,
        allInCostPerDepositor,
        depositToTotalCostMultiple,
        cpl,
        cpr,
        cpd,
        leadToRegistrationPct,
        registrationToDepositorPct,
      },
      activeRange: { start, end },
      charts: {
        dailyTrends,
        platformShare,
        costVsDeposit,
      },
    };
  }

  public getDailyPerformance(filters: FilterOptions) {
    const rows = this.filterByDate(cacheService.dailySummary, filters);

    return rows.map(r => {
      const cpl = r.leads > 0 ? Math.round(r.adSpend / r.leads) : null;
      const cpr = r.registrations > 0 ? Math.round(r.adSpend / r.registrations) : null;
      const cpd = r.verifiedDepositors > 0 ? Math.round(r.adSpend / r.verifiedDepositors) : null;
      const leadToRegPct = r.leads > 0 ? Number(((r.registrations / r.leads) * 100).toFixed(1)) : null;
      const regToDepPct = r.registrations > 0 ? Number(((r.verifiedDepositors / r.registrations) * 100).toFixed(1)) : null;
      const roas = r.adSpend > 0 ? Number((r.depositAmount / r.adSpend).toFixed(2)) : null;

      return {
        date: r.date,
        leads: r.leads,
        registrations: r.registrations,
        verifiedDepositors: r.verifiedDepositors,
        depositAmount: r.depositAmount,
        adSpend: r.adSpend,
        cpl,
        cpr,
        cpd,
        leadToRegPct,
        regToDepPct,
        depositROAS: roas,
      };
    });
  }

  private normalizePlatformName(raw: string): string {
    const trimmed = raw.trim() || 'Other';
    const match = cacheService.settings.platforms.find(
      p => p.trim().toLowerCase() === trimmed.toLowerCase()
    );
    return match || trimmed;
  }

  private aggregateByPlatform(filters: FilterOptions) {
    const platRows = this.filterByDate(cacheService.platformPerformance, filters);
    const spendRows = this.filterByDate(cacheService.adAccountSpend, filters);
    const platformsWithInlineSpend = new Set<string>();

    const map = new Map<
      string,
      {
        adSpend: number;
        leads: number;
        registrations: number;
        verifiedDepositors: number;
        depositAmount: number;
      }
    >();

    const ensureEntry = (platform: string) => {
      if (!map.has(platform)) {
        map.set(platform, {
          adSpend: 0,
          leads: 0,
          registrations: 0,
          verifiedDepositors: 0,
          depositAmount: 0,
        });
      }
      return map.get(platform)!;
    };

    for (const r of platRows) {
      const platform = this.normalizePlatformName(r.platform);
      const agg = ensureEntry(platform);
      if (r.adSpend > 0) {
        platformsWithInlineSpend.add(platform);
      }
      agg.adSpend += r.adSpend;
      agg.leads += r.leads;
      agg.registrations += r.registrations;
      agg.verifiedDepositors += r.verifiedDepositors;
      agg.depositAmount += r.depositAmount;
    }

    for (const s of spendRows) {
      const platform = this.normalizePlatformName(s.platform);
      if (!platformsWithInlineSpend.has(platform)) {
        const agg = ensureEntry(platform);
        agg.adSpend += s.adSpend;
      }
    }

    return map;
  }

  public getPlatformPerformance(filters: FilterOptions) {
    const map = this.aggregateByPlatform(filters);

    const platformsSummary = Array.from(map.entries()).map(([platform, data]) => {
      const cpl = data.leads > 0 ? Math.round(data.adSpend / data.leads) : null;
      const cpr = data.registrations > 0 ? Math.round(data.adSpend / data.registrations) : null;
      const cpd = data.verifiedDepositors > 0 ? Math.round(data.adSpend / data.verifiedDepositors) : null;
      const leadToRegPct = data.leads > 0 ? Number(((data.registrations / data.leads) * 100).toFixed(1)) : null;
      const regToDepPct = data.registrations > 0 ? Number(((data.verifiedDepositors / data.registrations) * 100).toFixed(1)) : null;
      const depositROAS = data.adSpend > 0 ? Number((data.depositAmount / data.adSpend).toFixed(2)) : null;

      return {
        platform,
        ...data,
        cpl,
        cpr,
        cpd,
        leadToRegPct,
        regToDepPct,
        depositROAS,
      };
    });

    return {
      platforms: platformsSummary,
    };
  }

  private parseMonthSortKey(label: string): number {
    const parsed = Date.parse(`01 ${label} UTC`);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  public getMonthlyReports() {
    const sortedMonthly = [...cacheService.monthlySummary].sort(
      (a, b) => this.parseMonthSortKey(b.month) - this.parseMonthSortKey(a.month)
    );
    return sortedMonthly.map(m => {
      const cpl = m.leads > 0 ? Math.round(m.adSpend / m.leads) : null;
      const cpr = m.registrations > 0 ? Math.round(m.adSpend / m.registrations) : null;
      const cpd = m.verifiedDepositors > 0 ? Math.round(m.adSpend / m.verifiedDepositors) : null;
      const leadToRegPct = m.leads > 0 ? Number(((m.registrations / m.leads) * 100).toFixed(1)) : null;
      const regToDepPct = m.registrations > 0 ? Number(((m.verifiedDepositors / m.registrations) * 100).toFixed(1)) : null;
      const depositROAS = m.adSpend > 0 ? Number((m.depositAmount / m.adSpend).toFixed(2)) : null;

      // All-in acquisition costs use Total Business Cost
      const allInCpl = m.leads > 0 ? Math.round(m.totalBusinessCost / m.leads) : null;
      const allInCpr = m.registrations > 0 ? Math.round(m.totalBusinessCost / m.registrations) : null;
      const allInCpd = m.verifiedDepositors > 0 ? Math.round(m.totalBusinessCost / m.verifiedDepositors) : null;
      const depositToTotalCostMultiple = m.totalBusinessCost > 0 ? Number((m.depositAmount / m.totalBusinessCost).toFixed(2)) : null;

      return {
        month: m.month,
        leads: m.leads,
        registrations: m.registrations,
        verifiedDepositors: m.verifiedDepositors,
        depositAmount: m.depositAmount,
        adSpend: m.adSpend,
        businessExpenses: m.businessExpenses,
        totalBusinessCost: m.totalBusinessCost,
        cpl,
        cpr,
        cpd,
        leadToRegPct,
        regToDepPct,
        depositROAS,
        allInCpl,
        allInCpr,
        allInCpd,
        depositToTotalCostMultiple,
      };
    });
  }

  public getExpensesAnalytics(filters: FilterOptions) {
    const rows = this.filterByDate(cacheService.businessExpenses, filters);

    let totalExpenses = 0;
    let fixedExpenses = 0;
    let variableExpenses = 0;

    const categoryMap = new Map<string, number>();

    for (const r of rows) {
      totalExpenses += r.amount;
      if (r.type === 'Fixed') {
        fixedExpenses += r.amount;
      } else {
        variableExpenses += r.amount;
      }
      categoryMap.set(r.category, (categoryMap.get(r.category) || 0) + r.amount);
    }

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? Number(((amount / totalExpenses) * 100).toFixed(1)) : 0,
    })).sort((a, b) => b.amount - a.amount);

    return {
      summary: {
        totalExpenses,
        fixedExpenses,
        variableExpenses,
        fixedPct: totalExpenses > 0 ? Number(((fixedExpenses / totalExpenses) * 100).toFixed(1)) : 0,
        variablePct: totalExpenses > 0 ? Number(((variableExpenses / totalExpenses) * 100).toFixed(1)) : 0,
      },
      categoryBreakdown,
      items: rows,
    };
  }
}

export const analyticsService = new AnalyticsService();
