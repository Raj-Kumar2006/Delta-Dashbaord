import React, { useEffect, useState, useRef } from 'react';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, ShieldAlert } from 'lucide-react';
import { useFilter } from '../context/FilterContext.js';
import { DailyRecord } from '../types.js';
import { formatINR, formatNumber, formatPercent, formatMultiple, formatDateDDMMYYYY } from '../lib/utils.js';
import { apiFetch } from '../lib/api.js';
import { useGsapStagger } from '../lib/animations.js';

export const DailyPerformancePage: React.FC = () => {
  const { queryString, dataVersion } = useFilter();
  const [rows, setRows] = useState<DailyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<keyof DailyRecord>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const pageRef = useRef<HTMLDivElement>(null);
  const lastQueryRef = useRef<string>(queryString);

  useGsapStagger(pageRef, [loading], { y: 8, duration: 0.35, stagger: 0.04 });

  useEffect(() => {
    const isFilterChange = lastQueryRef.current !== queryString;
    lastQueryRef.current = queryString;
    fetchDaily({ silent: !isFilterChange && rows.length > 0 });
  }, [queryString, dataVersion]);

  const fetchDaily = async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiFetch(`/api/daily?${queryString}`);
      if (!res.ok) throw new Error('Failed to load daily performance data');
      const json = await res.json();
      setRows(json.rows || []);
    } catch (err: any) {
      if (!opts.silent) {
        setError(err?.message || 'Error loading daily records');
      }
    } finally {
      if (!opts.silent) {
        setLoading(false);
      }
    }
  };

  const handleSort = (field: keyof DailyRecord) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const querySearch = search.trim();
  const filteredRows = rows.filter(
    r => formatDateDDMMYYYY(r.date).includes(querySearch) || r.date.includes(querySearch)
  );

  const sortedRows = [...filteredRows].sort((a, b) => {
    const valA = a[sortField] ?? 0;
    const valB = b[sortField] ?? 0;
    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortOrder === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
  });

  const totalPages = Math.ceil(sortedRows.length / pageSize) || 1;
  const paginatedRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const columns: { field: keyof DailyRecord; label: string; align?: 'left' | 'right' }[] = [
    { field: 'date', label: 'Date', align: 'left' },
    { field: 'leads', label: 'Leads', align: 'right' },
    { field: 'registrations', label: 'Regs', align: 'right' },
    { field: 'verifiedDepositors', label: 'Depositors', align: 'right' },
    { field: 'depositAmount', label: 'Deposit Amt', align: 'right' },
    { field: 'adSpend', label: 'Ad Spend', align: 'right' },
    { field: 'cpl', label: 'CPL', align: 'right' },
    { field: 'cpr', label: 'CPR', align: 'right' },
    { field: 'cpd', label: 'CPD', align: 'right' },
    { field: 'leadToRegPct', label: 'Lead → Reg', align: 'right' },
    { field: 'regToDepPct', label: 'Reg → Dep', align: 'right' },
    { field: 'depositROAS', label: 'ROAS', align: 'right' },
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
            Daily Performance
          </h2>
          <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
            Date-wise records synced from the Daily Summary tab.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Filter daily records by date"
            placeholder="Filter by date (DD/MM/YYYY)..."
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#111114] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchDaily()}
            className="px-3 py-1 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <div data-animate="table" className="surface-card rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-zinc-900/70 border-b border-slate-200 dark:border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <tr>
                {columns.map(col => {
                  const isSorted = sortField === col.field;
                  return (
                    <th
                      key={col.field}
                      aria-sort={isSorted ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={`px-4 py-3 whitespace-nowrap ${col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col.field)}
                        className={`inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer focus:outline-none focus-visible:underline ${col.align === 'right' ? 'flex-row-reverse' : ''
                          }`}
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-300 dark:text-zinc-600" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-14 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                      <span>Loading daily records...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-14 text-center text-slate-400">
                    No daily performance records found for the selected period.
                  </td>
                </tr>
              ) : (
                paginatedRows.map(row => (
                  <tr
                    key={row.date}
                    data-animate="row"
                    className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                      {formatDateDDMMYYYY(row.date)}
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
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatINR(row.depositAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                      {formatINR(row.adSpend)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatINR(row.cpl)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatINR(row.cpr)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-500 dark:text-zinc-400">
                      {formatINR(row.cpd)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-indigo-600 dark:text-indigo-400">
                      {formatPercent(row.leadToRegPct)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {formatPercent(row.regToDepPct)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {formatMultiple(row.depositROAS)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
          <div>
            Showing{' '}
            <span className="font-semibold text-slate-900 dark:text-zinc-200">
              {sortedRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-900 dark:text-zinc-200">
              {Math.min(currentPage * pageSize, sortedRows.length)}
            </span>{' '}
            of <span className="font-semibold text-slate-900 dark:text-zinc-200">{sortedRows.length}</span> records
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-md border border-slate-300 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 font-medium tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-md border border-slate-300 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
