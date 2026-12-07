import React, { useEffect, useState, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../context/ThemeContext.js';
import { useFilter } from '../context/FilterContext.js';
import { MonthlyRecord } from '../types.js';
import { formatINR, formatUnitCostINR, formatNumber, formatMultiple, formatAxisINR, nonZeroMinBarSize } from '../lib/utils.js';
import { apiFetch } from '../lib/api.js';
import { CustomChartTooltip } from '../components/common/CustomChartTooltip.js';
import { useGsapPage } from '../lib/animations.js';

export const MonthlyReportsPage: React.FC = () => {
  const { theme } = useTheme();
  const { dataVersion } = useFilter();
  const [rows, setRows] = useState<MonthlyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useGsapPage(pageRef, [loading]);

  useEffect(() => {
    fetchMonthly({ silent: rows.length > 0 });
  }, [dataVersion]);

  const fetchMonthly = async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiFetch('/api/monthly');
      if (!res.ok) throw new Error('Failed to load monthly reports');
      const json = await res.json();
      setRows(json.rows || []);
    } catch (err: any) {
      if (!opts.silent) {
        setError(err?.message || 'Error loading monthly reports');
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
  const barColors = {
    amber: isDark ? '#FBBF24' : '#D97706',
    violet: isDark ? '#A78BFA' : '#7C3AED',
    indigo: isDark ? '#818CF8' : '#4F46E5',
  };
  const chartData = [...rows].reverse();
  const hasMonthlyAdSpend = chartData.some(r => r.adSpend > 0);
  const hasMonthlyExpenses = chartData.some(r => r.businessExpenses > 0);
  const hasMonthlyDeposit = chartData.some(r => r.depositAmount > 0);

  return (
    <div ref={pageRef} className="space-y-6">
      <div className="space-y-1">
        <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
          Monthly Reports
        </h2>
        <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          Month-over-month revenue, advertising spend vs business expenses, and all-in cost efficiency.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchMonthly()}
            className="px-3 py-1 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Month-to-month chart */}
      <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden">
        <div className="mb-4 sm:mb-5">
          <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Monthly Revenue vs Cost Structure
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
            Ad spend and operating expenses kept distinct alongside gross deposits.
          </p>
        </div>

        <div className="h-56 sm:h-72 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
              No monthly summary records available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={6} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} dy={6} tick={{ fontSize: 10, fill: axisTickColor }} />
                <YAxis
                  width={50}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: axisTickColor }}
                  tickFormatter={v => formatAxisINR(v)}
                />
                <Tooltip content={<CustomChartTooltip valueType="inr" />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }} />
                {(hasMonthlyAdSpend || (!hasMonthlyExpenses && !hasMonthlyDeposit)) && (
                  <Bar dataKey="adSpend" name="Ad Spend" fill={barColors.amber} radius={[4, 4, 0, 0]} maxBarSize={42} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={850} />
                )}
                {hasMonthlyExpenses && (
                  <Bar dataKey="businessExpenses" name="Business Expenses" fill={barColors.violet} radius={[4, 4, 0, 0]} maxBarSize={42} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={1000} />
                )}
                {hasMonthlyDeposit && (
                  <Bar dataKey="depositAmount" name="Deposit Amount" fill={barColors.indigo} radius={[4, 4, 0, 0]} maxBarSize={42} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={1150} />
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
              {formatINR(rows.reduce((s, r) => s + r.adSpend, 0))}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
            <span className="w-2 h-2 rounded-full bg-violet-600 dark:bg-violet-400 shrink-0" />
            <span className="text-slate-600 dark:text-zinc-400 font-medium">Expenses</span>
            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              {formatINR(rows.reduce((s, r) => s + r.businessExpenses, 0))}
            </span>
          </div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
            <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
            <span className="text-slate-600 dark:text-zinc-400 font-medium">Deposit Amount</span>
            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
              {formatINR(rows.reduce((s, r) => s + r.depositAmount, 0))}
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Summary Table */}
      <div data-animate="table" className="surface-card rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800/80 font-display font-bold text-sm text-slate-900 dark:text-white">
          Monthly Performance &amp; All-In Cost Breakdown
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-zinc-900/70 border-b border-slate-200 dark:border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Regs</th>
                <th className="px-4 py-3 text-right">Depositors</th>
                <th className="px-4 py-3 text-right">Deposit Amt</th>
                <th className="px-4 py-3 text-right">Ad Spend</th>
                <th className="px-4 py-3 text-right">Expenses</th>
                <th className="px-4 py-3 text-right">Total Cost</th>
                <th className="px-4 py-3 text-right">ROAS</th>
                <th className="px-4 py-3 text-right">All-in CPL</th>
                <th className="px-4 py-3 text-right">All-in CPR</th>
                <th className="px-4 py-3 text-right">All-in CPD</th>
                <th className="px-4 py-3 text-right">Cost Multiple</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-12 text-center text-slate-400">
                    Loading monthly records...
                  </td>
                </tr>
              ) : (
                rows.map(row => (
                  <tr key={row.month} data-animate="row" className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.month}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-zinc-300">
                      {formatNumber(row.leads)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-zinc-300">
                      {formatNumber(row.registrations)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatNumber(row.verifiedDepositors)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(row.depositAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                      {formatINR(row.adSpend)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-violet-600 dark:text-violet-400 whitespace-nowrap">
                      {formatINR(row.businessExpenses)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(row.totalBusinessCost)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {formatMultiple(row.depositROAS)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatUnitCostINR(row.allInCpl)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatUnitCostINR(row.allInCpr)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatUnitCostINR(row.allInCpd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatMultiple(row.depositToTotalCostMultiple)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
