import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserCheck,
  IndianRupee,
  TrendingUp,
  Receipt,
  Wallet,
  Target,
  Percent,
  Layers,
  ArrowUpRight,
  ShieldAlert,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useFilter } from '../context/FilterContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { OverviewData } from '../types.js';
import { formatINR, formatUnitCostINR, formatNumber, formatPercent, formatMultiple, formatDateDDMMYYYY, formatAxisINR, nonZeroMinBarSize } from '../lib/utils.js';
import { apiFetch } from '../lib/api.js';
import { KpiCard } from '../components/common/KpiCard.js';
import { SectionHeader } from '../components/common/SectionHeader.js';
import { CustomChartTooltip } from '../components/common/CustomChartTooltip.js';
import { useGsapPage } from '../lib/animations.js';

export const OverviewPage: React.FC = () => {
  const { queryString, dataVersion } = useFilter();
  const { theme } = useTheme();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [financeChartMode, setFinanceChartMode] = useState<'revenue_cost' | 'roas'>('revenue_cost');
  const containerRef = useRef<HTMLDivElement>(null);
  const lastQueryRef = useRef<string>(queryString);

  useGsapPage(containerRef, [loading, queryString]);

  useEffect(() => {
    const isFilterChange = lastQueryRef.current !== queryString;
    lastQueryRef.current = queryString;
    fetchOverview({ silent: !isFilterChange && data !== null });
  }, [queryString, dataVersion]);

  const fetchOverview = async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiFetch(`/api/overview?${queryString}`);
      if (!res.ok) throw new Error('Failed to load overview data');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      if (!opts.silent) {
        setError(err.message || 'Error connecting to API');
      }
    } finally {
      if (!opts.silent) {
        setLoading(false);
      }
    }
  };

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
  const axisTickColor = isDark ? '#A1A1AA' : '#64748B';
  const chartColors = {
    indigo: isDark ? '#818CF8' : '#4F46E5',
    emerald: isDark ? '#34D399' : '#059669',
    rose: isDark ? '#FB7185' : '#E11D48',
    cyan: isDark ? '#22D3EE' : '#0891B2',
    amber: isDark ? '#FBBF24' : '#D97706',
  };

  if (loading && !data) {
    return (
      <div className="space-y-7 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 rounded-lg bg-slate-200/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800/60" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="h-80 rounded-lg bg-slate-200/80 dark:bg-zinc-900" />
          <div className="h-80 rounded-lg bg-slate-200/80 dark:bg-zinc-900" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 flex items-start gap-4">
        <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-sm">Failed to load overview data</h3>
          <p className="text-xs mt-1">{error || 'Unknown error'}</p>
          <button
            onClick={() => fetchOverview()}
            className="mt-3 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-500 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { kpis, charts } = data;
  const chartAnimKey = `${data.activeRange.start}-${data.activeRange.end}-${financeChartMode}`;
  const hasChannelAdSpend = charts.platformShare.some(p => p.adSpend > 0);
  const hasChannelDeposit = charts.platformShare.some(p => p.depositAmount > 0);

  return (
    <div ref={containerRef} className="space-y-7">
      {/* Executive Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
            Executive Summary
          </h2>
          <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
            Consolidated acquisition, deposit revenue, and all-in cost efficiency.
          </p>
        </div>

        {data.activeRange.start ? (
          <div data-animate="text" className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-md text-xs font-mono bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-semibold">
            <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              {formatDateDDMMYYYY(data.activeRange.start)} → {formatDateDDMMYYYY(data.activeRange.end)}
            </span>
          </div>
        ) : (
          <div data-animate="text" className="surface-card inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-md text-xs font-mono text-amber-600 dark:text-amber-400">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>No records in selected range</span>
          </div>
        )}
      </div>

      {/* Section 1: Acquisition Volume & Ad Spend (Row 1) */}
      <section className="space-y-3.5">
        <SectionHeader title="Acquisition Funnel & Ad Spend" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            accent="indigo"
            label="Total Leads"
            value={formatNumber(kpis.totalLeads)}
            rawValue={kpis.totalLeads}
            formatter={v => formatNumber(Math.round(v))}
            subtitle={`Direct CPL: ${formatUnitCostINR(kpis.cpl)}`}
            icon={<Users className="w-4 h-4" />}
          />
          <KpiCard
            accent="cyan"
            label="Total Registrations"
            value={formatNumber(kpis.totalRegistrations)}
            rawValue={kpis.totalRegistrations}
            formatter={v => formatNumber(Math.round(v))}
            subtitle={`Lead → Reg: ${formatPercent(kpis.leadToRegistrationPct)}`}
            icon={<UserCheck className="w-4 h-4" />}
          />
          <KpiCard
            accent="emerald"
            label="Verified Depositors"
            value={formatNumber(kpis.verifiedDepositors)}
            rawValue={kpis.verifiedDepositors}
            formatter={v => formatNumber(Math.round(v))}
            subtitle={`Reg → Dep: ${formatPercent(kpis.registrationToDepositorPct)}`}
            icon={<Target className="w-4 h-4" />}
          />
          <KpiCard
            accent="amber"
            label="Total Ad Spend"
            value={formatINR(kpis.totalAdSpend)}
            rawValue={kpis.totalAdSpend}
            formatter={v => formatINR(Math.round(v))}
            subtitle="Paid media across all channels"
            icon={<TrendingUp className="w-4 h-4" />}
          />
        </div>
      </section>

      {/* Section 2: Hero Financial & Return Metrics (Row 2) */}
      <section className="space-y-3.5">
        <SectionHeader title="Revenue & Efficiency Overview" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            hero
            accent="emerald"
            label="Total Deposit Amount"
            value={formatINR(kpis.totalDepositAmount)}
            rawValue={kpis.totalDepositAmount}
            formatter={v => formatINR(Math.round(v))}
            subtitle="Gross verified customer deposits"
            icon={<IndianRupee className="w-4 h-4" />}
          />
          <KpiCard
            hero
            accent="indigo"
            label="Deposit ROAS"
            value={formatMultiple(kpis.depositROAS)}
            rawValue={kpis.depositROAS}
            formatter={v => formatMultiple(v)}
            subtitle="Deposit Amount ÷ Ad Spend"
            tooltip="Deposit ROAS uses paid advertising expenditure only (Deposit Amount ÷ Total Ad Spend)."
            icon={<ArrowUpRight className="w-4 h-4" />}
          />
          <KpiCard
            hero
            accent="rose"
            label="Total Business Cost"
            value={formatINR(kpis.totalBusinessCost)}
            rawValue={kpis.totalBusinessCost}
            formatter={v => formatINR(Math.round(v))}
            subtitle="Ad Spend + Operating Expenses"
            tooltip="Total Business Cost = Total Ad Spend + Total Business Expenses."
            icon={<Wallet className="w-4 h-4" />}
          />
          <KpiCard
            hero
            accent="cyan"
            label="Deposit to Cost Multiple"
            value={formatMultiple(kpis.depositToTotalCostMultiple)}
            rawValue={kpis.depositToTotalCostMultiple}
            formatter={v => formatMultiple(v)}
            subtitle="Deposit ÷ Total Business Cost"
            tooltip="Net business efficiency multiple: Deposit Amount ÷ Total Business Cost."
            icon={<Layers className="w-4 h-4" />}
          />
        </div>
      </section>

      {/* Section 3: Operating Expenses & All-In Unit Costs (Row 3) */}
      <section className="space-y-3.5">
        <SectionHeader title="Business Expenses & All-In Unit Costs" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            accent="violet"
            label="Total Business Expenses"
            value={formatINR(kpis.totalBusinessExpenses)}
            rawValue={kpis.totalBusinessExpenses}
            formatter={v => formatINR(Math.round(v))}
            subtitle="Fixed & variable operations"
            icon={<Receipt className="w-4 h-4" />}
          />
          <KpiCard
            accent="indigo"
            label="All-in Cost Per Lead"
            value={formatUnitCostINR(kpis.allInCostPerLead)}
            rawValue={kpis.allInCostPerLead}
            formatter={v => formatUnitCostINR(v)}
            subtitle="Total Cost ÷ Total Leads"
            tooltip="All-in Cost Per Lead = Total Business Cost ÷ Total Leads"
            icon={<Percent className="w-4 h-4" />}
          />
          <KpiCard
            accent="cyan"
            label="All-in Cost Per Reg"
            value={formatUnitCostINR(kpis.allInCostPerRegistration)}
            rawValue={kpis.allInCostPerRegistration}
            formatter={v => formatUnitCostINR(v)}
            subtitle="Total Cost ÷ Registrations"
            tooltip="All-in Cost Per Registration = Total Business Cost ÷ Total Registrations"
            icon={<Percent className="w-4 h-4" />}
          />
          <KpiCard
            accent="rose"
            label="All-in Cost Per Depositor"
            value={formatUnitCostINR(kpis.allInCostPerDepositor)}
            rawValue={kpis.allInCostPerDepositor}
            formatter={v => formatUnitCostINR(v)}
            subtitle="Total Cost ÷ Depositors"
            tooltip="All-in Cost Per Depositor = Total Business Cost ÷ Verified Depositors"
            icon={<Percent className="w-4 h-4" />}
          />
        </div>
      </section>

      {/* Direct Ad Metrics Strip */}
      <div data-animate="strip" className="surface-card rounded-lg px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Direct Paid Media Benchmarks
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-2.5 text-xs">
          <div className="flex items-center justify-between sm:justify-start gap-1.5">
            <span className="text-slate-500 dark:text-zinc-400">Ad CPL</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatUnitCostINR(kpis.cpl)}
            </span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-1.5">
            <span className="text-slate-500 dark:text-zinc-400">Ad CPR</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatUnitCostINR(kpis.cpr)}
            </span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-1.5">
            <span className="text-slate-500 dark:text-zinc-400">Ad CPD</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatUnitCostINR(kpis.cpd)}
            </span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-1.5">
            <span className="text-slate-500 dark:text-zinc-400">Lead → Reg</span>
            <span className="font-mono font-semibold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 border border-slate-200/80 dark:border-white/[0.08]">
              {formatPercent(kpis.leadToRegistrationPct)}
            </span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-1.5 col-span-2 sm:col-span-1">
            <span className="text-slate-500 dark:text-zinc-400">Reg → Dep</span>
            <span className="font-mono font-semibold tabular-nums px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] text-slate-900 dark:text-zinc-100 border border-slate-200/80 dark:border-white/[0.08]">
              {formatPercent(kpis.registrationToDepositorPct)}
            </span>
          </div>
        </div>
      </div>

      {/* Section 3: Performance Charts */}
      <section className="space-y-4">
        <SectionHeader title="Performance Trends & Channel Comparison" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Chart 1: Revenue vs Cost / ROAS */}
          <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4 sm:mb-5">
                <div className="min-w-0">
                  <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {financeChartMode === 'revenue_cost'
                      ? 'Deposit Revenue vs Total Cost'
                      : 'Daily Deposit ROAS Trend'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    {financeChartMode === 'revenue_cost'
                      ? 'Gross deposits vs combined ad & operating cost'
                      : 'Daily return on paid ad spend (Deposit ÷ Ad Spend)'}
                  </p>
                </div>

                <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] self-start shrink-0">
                  <button
                    onClick={() => setFinanceChartMode('revenue_cost')}
                    className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${financeChartMode === 'revenue_cost'
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                      }`}
                  >
                    {financeChartMode === 'revenue_cost' && (
                      <motion.span
                        layoutId="overview-chart-toggle"
                        transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                        className="absolute inset-0 rounded-md bg-white dark:bg-indigo-600 shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">Rev vs Cost</span>
                  </button>
                  <button
                    onClick={() => setFinanceChartMode('roas')}
                    className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${financeChartMode === 'roas'
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                      }`}
                  >
                    {financeChartMode === 'roas' && (
                      <motion.span
                        layoutId="overview-chart-toggle"
                        transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                        className="absolute inset-0 rounded-md bg-white dark:bg-indigo-600 shadow-2xs"
                      />
                    )}
                    <span className="relative z-10">ROAS</span>
                  </button>
                </div>
              </div>

              <div className="h-56 sm:h-72 w-full">
                {charts.costVsDeposit.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                    No trend data available for this reporting period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    {financeChartMode === 'revenue_cost' ? (
                      <AreaChart key={chartAnimKey} data={charts.costVsDeposit} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                        <defs>
                          <linearGradient id="gradDeposit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={chartColors.indigo} stopOpacity={isDark ? 0.36 : 0.22} />
                            <stop offset="100%" stopColor={chartColors.indigo} stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="gradCost" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={chartColors.rose} stopOpacity={isDark ? 0.28 : 0.14} />
                            <stop offset="100%" stopColor={chartColors.rose} stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          dy={6}
                          padding={{ left: 16, right: 16 }}
                          tick={{ fontSize: 10, fill: axisTickColor }}
                          tickFormatter={v => formatDateDDMMYYYY(v)}
                          interval="preserveStartEnd"
                          minTickGap={38}
                        />
                        <YAxis
                          width={50}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: axisTickColor }}
                          tickFormatter={v => formatAxisINR(v)}
                        />
                        <Tooltip content={<CustomChartTooltip valueType="inr" />} />
                        <Area
                          type="monotone"
                          dataKey="depositAmount"
                          name="Deposit Amount"
                          stroke={chartColors.indigo}
                          strokeWidth={2.25}
                          fill="url(#gradDeposit)"
                          dot={charts.costVsDeposit.length <= 10 ? { r: 3, strokeWidth: 0, fill: chartColors.indigo } : false}
                          isAnimationActive={true}
                          animationDuration={950}
                          animationEasing="ease-out"
                          activeDot={{ r: 4.5, strokeWidth: 0, fill: chartColors.indigo }}
                        />
                        <Area
                          type="monotone"
                          dataKey="totalBusinessCost"
                          name="Total Cost"
                          stroke={chartColors.rose}
                          strokeWidth={1.85}
                          strokeDasharray="4 2"
                          fill="url(#gradCost)"
                          dot={charts.costVsDeposit.length <= 10 ? { r: 3, strokeWidth: 0, fill: chartColors.rose } : false}
                          isAnimationActive={true}
                          animationDuration={1100}
                          animationEasing="ease-out"
                          activeDot={{ r: 4.5, strokeWidth: 0, fill: chartColors.rose }}
                        />
                      </AreaChart>
                    ) : (
                      <AreaChart key={chartAnimKey} data={charts.dailyTrends} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                        <defs>
                          <linearGradient id="gradRoas" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={chartColors.emerald} stopOpacity={isDark ? 0.36 : 0.2} />
                            <stop offset="100%" stopColor={chartColors.emerald} stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          dy={6}
                          padding={{ left: 16, right: 16 }}
                          tick={{ fontSize: 10, fill: axisTickColor }}
                          tickFormatter={v => formatDateDDMMYYYY(v)}
                          interval="preserveStartEnd"
                          minTickGap={38}
                        />
                        <YAxis
                          width={40}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: axisTickColor }}
                          tickFormatter={v => `${v}x`}
                        />
                        <Tooltip content={<CustomChartTooltip valueType="multiple" />} />
                        <Area
                          type="monotone"
                          dataKey="roas"
                          name="Deposit ROAS"
                          stroke={chartColors.emerald}
                          strokeWidth={2.25}
                          fill="url(#gradRoas)"
                          dot={charts.dailyTrends.length <= 10 ? { r: 3, strokeWidth: 0, fill: chartColors.emerald } : false}
                          isAnimationActive={true}
                          animationDuration={950}
                          animationEasing="ease-out"
                          activeDot={{ r: 4.5, strokeWidth: 0, fill: chartColors.emerald }}
                        />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center gap-2 sm:gap-2.5">
              {financeChartMode === 'revenue_cost' ? (
                <>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                    <span className="text-slate-600 dark:text-zinc-400 font-medium">Deposit Amount</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatINR(kpis.totalDepositAmount)}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-400 shrink-0" />
                    <span className="text-slate-600 dark:text-zinc-400 font-medium">Total Business Cost</span>
                    <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatINR(kpis.totalBusinessCost)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">Period Deposit ROAS</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatMultiple(kpis.depositROAS)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Chart 2: Daily Acquisition Funnel Trends */}
          <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="mb-4 sm:mb-5">
                <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Acquisition Funnel Velocity
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  Daily progression from inbound leads to verified depositors
                </p>
              </div>

              <div className="h-56 sm:h-72 w-full">
                {charts.dailyTrends.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                    No funnel activity recorded in this period.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart key={`funnel-${data.activeRange.start}-${data.activeRange.end}`} data={charts.dailyTrends} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        dy={6}
                        padding={{ left: 16, right: 16 }}
                        tick={{ fontSize: 10, fill: axisTickColor }}
                        tickFormatter={v => formatDateDDMMYYYY(v)}
                        interval="preserveStartEnd"
                        minTickGap={38}
                      />
                      <YAxis width={36} allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: axisTickColor }} />
                      <Tooltip content={<CustomChartTooltip valueType="number" />} />
                      <Line
                        type="monotone"
                        dataKey="leads"
                        name="Leads"
                        stroke={chartColors.indigo}
                        strokeWidth={2.2}
                        dot={charts.dailyTrends.length <= 10 ? { r: 3, strokeWidth: 0, fill: chartColors.indigo } : false}
                        isAnimationActive={true}
                        animationDuration={900}
                        animationEasing="ease-out"
                        activeDot={{ r: 4.5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="registrations"
                        name="Registrations"
                        stroke={chartColors.cyan}
                        strokeWidth={2}
                        strokeDasharray="4 2"
                        dot={charts.dailyTrends.length <= 10 ? { r: 3.5, strokeWidth: 0, fill: chartColors.cyan } : false}
                        isAnimationActive={true}
                        animationDuration={1050}
                        animationEasing="ease-out"
                        activeDot={{ r: 4.5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="verifiedDepositors"
                        name="Depositors"
                        stroke={chartColors.emerald}
                        strokeWidth={2.25}
                        dot={charts.dailyTrends.length <= 10 ? { r: 2.5, strokeWidth: 0, fill: chartColors.emerald } : false}
                        isAnimationActive={true}
                        animationDuration={1200}
                        animationEasing="ease-out"
                        activeDot={{ r: 4.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center gap-2 sm:gap-2.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Leads</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(kpis.totalLeads)}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-cyan-600 dark:bg-cyan-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Registrations</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(kpis.totalRegistrations)}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Depositors</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(kpis.verifiedDepositors)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 3: Platform Output Bar Chart */}
        <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden">
          <div className="mb-4 sm:mb-5">
            <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Channel Efficiency: Ad Spend vs Deposit Revenue
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
              Comparing investment and gross deposit returns across acquisition platforms
            </p>
          </div>

          <div className="h-56 sm:h-72 w-full">
            {charts.platformShare.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
                No channel activity recorded in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart key={`plat-${data.activeRange.start}-${data.activeRange.end}`} data={charts.platformShare} barGap={6} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="platform"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    dy={6}
                    tick={{ fontSize: 10, fill: axisTickColor, fontWeight: 500 }}
                  />
                  <YAxis
                    width={50}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: axisTickColor }}
                    tickFormatter={v => formatAxisINR(v)}
                  />
                  <Tooltip
                    content={<CustomChartTooltip valueType="inr" />}
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                  />
                  {(hasChannelAdSpend || !hasChannelDeposit) && (
                    <Bar
                      dataKey="adSpend"
                      name="Ad Spend"
                      fill={chartColors.amber}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                      minPointSize={nonZeroMinBarSize}
                      isAnimationActive={true}
                      animationDuration={850}
                      animationEasing="ease-out"
                    />
                  )}
                  {hasChannelDeposit && (
                    <Bar
                      dataKey="depositAmount"
                      name="Deposit Amount"
                      fill={chartColors.indigo}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                      minPointSize={nonZeroMinBarSize}
                      isAnimationActive={true}
                      animationDuration={1000}
                      animationEasing="ease-out"
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
              <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
              <span className="text-slate-600 dark:text-zinc-400 font-medium">Ad Spend</span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {formatINR(kpis.totalAdSpend)}
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
              <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
              <span className="text-slate-600 dark:text-zinc-400 font-medium">Deposit Output</span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {formatINR(kpis.totalDepositAmount)}
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
              <span className="text-slate-600 dark:text-zinc-400 font-medium">Channel ROAS</span>
              <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMultiple(kpis.depositROAS)}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
