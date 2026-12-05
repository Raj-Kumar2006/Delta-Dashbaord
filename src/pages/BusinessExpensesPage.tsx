import React, { useEffect, useState, useRef } from 'react';
import { Receipt, Layers, TrendingDown, ShieldAlert } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useFilter } from '../context/FilterContext.js';
import { ExpenseRecord } from '../types.js';
import { formatINR, formatPercent, formatDateDDMMYYYY } from '../lib/utils.js';
import { apiFetch } from '../lib/api.js';
import { CustomChartTooltip } from '../components/common/CustomChartTooltip.js';
import { KpiCard } from '../components/common/KpiCard.js';
import { useGsapPage } from '../lib/animations.js';

const CATEGORY_COLORS = [
  '#4F46E5', // Indigo
  '#059669', // Emerald
  '#D97706', // Amber
  '#0891B2', // Cyan
  '#7C3AED', // Violet
  '#DB2777', // Pink
  '#EA580C', // Orange
  '#64748B', // Slate
];

export const BusinessExpensesPage: React.FC = () => {
  const { queryString, dataVersion } = useFilter();
  const [data, setData] = useState<{
    summary: {
      totalExpenses: number;
      fixedExpenses: number;
      variableExpenses: number;
      fixedPct: number;
      variablePct: number;
    };
    categoryBreakdown: Array<{ category: string; amount: number; percentage: number }>;
    items: ExpenseRecord[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useGsapPage(pageRef, [data !== null]);

  useEffect(() => {
    fetchExpenses();
  }, [queryString, dataVersion]);

  const fetchExpenses = async () => {
    setError(null);
    try {
      const res = await apiFetch(`/api/expenses?${queryString}`);
      if (!res.ok) throw new Error('Failed to load business expenses');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Error loading business expenses');
    }
  };

  return (
    <div ref={pageRef} className="space-y-6">
      <div className="space-y-1">
        <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
          Business Expenses
        </h2>
        <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          Fixed and variable operational expenditure across the 8 master expense categories.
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
            onClick={fetchExpenses}
            className="px-3 py-1 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          hero
          accent="rose"
          label="Total Business Expenses"
          value={formatINR(data?.summary.totalExpenses)}
          rawValue={data?.summary.totalExpenses}
          formatter={v => formatINR(Math.round(v))}
          subtitle="Non-advertising operational spend"
          icon={<Receipt className="w-4 h-4" />}
        />
        <KpiCard
          hero
          accent="indigo"
          label="Fixed Expenses"
          value={formatINR(data?.summary.fixedExpenses)}
          rawValue={data?.summary.fixedExpenses}
          formatter={v => formatINR(Math.round(v))}
          subtitle="Software, domains, agency retainers"
          trend={{ value: formatPercent(data?.summary.fixedPct), neutral: true }}
        />
        <KpiCard
          hero
          accent="amber"
          label="Variable Expenses"
          value={formatINR(data?.summary.variableExpenses)}
          rawValue={data?.summary.variableExpenses}
          formatter={v => formatINR(Math.round(v))}
          subtitle="Design, commissions, landing pages"
          trend={{ value: formatPercent(data?.summary.variablePct), neutral: true }}
        />
      </div>

      {/* Category Distribution Donut + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden">
          <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1">
            Expense Distribution by Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">
            Proportional allocation across operational cost centers.
          </p>

          <div className="relative h-60 sm:h-72 w-full">
            {(data?.categoryBreakdown || []).length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  No business expenses recorded in this period.
                </span>
                <span className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                  Entries synced from Business Expenses sheet tab will appear here.
                </span>
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.categoryBreakdown || []}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius="55%"
                      outerRadius="82%"
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={true}
                      animationDuration={950}
                      animationEasing="ease-out"
                    >
                      {(data?.categoryBreakdown || []).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip valueType="inr" />} />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Total
                  </span>
                  <span className="font-display text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {formatINR(data?.summary.totalExpenses, true)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Category Progress Bars */}
        <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 flex flex-col justify-between min-w-0">
          <div>
            <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1">
              Category Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mb-5">
              Share of total operating spend per category.
            </p>
            {(data?.categoryBreakdown || []).length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 dark:text-zinc-500">
                No category expenses to break down for the selected range.
              </div>
            ) : (
              <div className="space-y-3.5">
                {(data?.categoryBreakdown || []).map((cat, idx) => {
                  const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                  return (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: color }} />
                          <span className="font-medium text-slate-700 dark:text-zinc-300 truncate">
                            {cat.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 tabular-nums shrink-0">
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {formatINR(cat.amount)}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 w-10 text-right">
                            {formatPercent(cat.percentage)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          data-animate="bar"
                          className="h-full rounded"
                          style={{ width: `${cat.percentage}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="pt-4 mt-5 border-t border-slate-100 dark:border-zinc-800/80 text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Operating expenses remain separate from Ad Spend and combine only in Total Business Cost.</span>
          </div>
        </div>
      </div>

      {/* Expense Log Table */}
      <div data-animate="table" className="surface-card rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800/80 font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          <span>Expense Entries Ledger</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-zinc-900/70 border-b border-slate-200 dark:border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 tabular-nums">
              {(data?.items || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400 dark:text-zinc-500">
                    No expense entries found for the selected period.
                  </td>
                </tr>
              ) : (
                (data?.items || []).map(item => (
                  <tr key={item.id} data-animate="row" className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-zinc-200 whitespace-nowrap">
                      {formatDateDDMMYYYY(item.date)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${item.type === 'Fixed'
                          ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                      >
                        {item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(item.amount)}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-zinc-400">
                      {item.description || '—'}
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
