import React, { useState, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  Layers,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Download,
  Loader2,
} from 'lucide-react';
import { useFilter } from '../context/FilterContext.js';
import { apiFetch } from '../lib/api.js';
import { useGsapStagger } from '../lib/animations.js';

type ExportType = 'daily' | 'monthly' | 'platforms' | 'expenses';
type ExportFormat = 'csv' | 'xlsx';

interface ExportCardConfig {
  id: ExportType;
  title: string;
  scopeLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  hex: string;
  hoverBorder: string;
  barClass: string;
  badgeClass: string;
  iconBoxClass: string;
  lineClass: string;
  spotlightRgba: string;
  lightTint: string;
  excelBtnClass: string;
}

const EXPORT_CARDS: ExportCardConfig[] = [
  {
    id: 'daily',
    title: 'Daily Performance Report',
    scopeLabel: 'Date Filter',
    description: 'Day-by-day leads, registrations, depositors, ad spend, CPL/CPR/CPD, and ROAS.',
    icon: Calendar,
    hex: '#6366F1',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-400/50',
    barClass: 'bg-indigo-500 dark:bg-indigo-400',
    badgeClass:
      'bg-indigo-50/90 dark:bg-indigo-500/12 border-indigo-200/80 dark:border-indigo-400/25 text-indigo-700 dark:text-indigo-300',
    iconBoxClass:
      'bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/30 text-indigo-600 dark:text-indigo-300',
    lineClass: 'via-indigo-500/70 dark:via-indigo-400/85',
    spotlightRgba: 'rgba(99, 102, 241, 0.14)',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(79,70,229,0.07),transparent_68%)]',
    excelBtnClass:
      'bg-emerald-600 hover:bg-emerald-500 border-emerald-500/80 dark:border-emerald-400/40',
  },
  {
    id: 'platforms',
    title: 'Platform-wise Performance',
    scopeLabel: 'Date Filter',
    description: 'Side-by-side acquisition metrics for Meta Ads, Google Ads, Telegram Ads, and Other.',
    icon: Layers,
    hex: '#06B6D4',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-400/50',
    barClass: 'bg-cyan-500 dark:bg-cyan-400',
    badgeClass:
      'bg-cyan-50/90 dark:bg-cyan-500/12 border-cyan-200/80 dark:border-cyan-400/25 text-cyan-700 dark:text-cyan-300',
    iconBoxClass:
      'bg-cyan-50/90 dark:bg-cyan-500/15 border-cyan-200/80 dark:border-cyan-400/30 text-cyan-600 dark:text-cyan-300',
    lineClass: 'via-cyan-500/70 dark:via-cyan-400/85',
    spotlightRgba: 'rgba(6, 182, 212, 0.14)',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(8,145,178,0.07),transparent_68%)]',
    excelBtnClass:
      'bg-emerald-600 hover:bg-emerald-500 border-emerald-500/80 dark:border-emerald-400/40',
  },
  {
    id: 'monthly',
    title: 'Monthly Summary Report',
    scopeLabel: 'All Months',
    description: 'Month-over-month aggregated performance, all-in costs, and financial multiples.',
    icon: FileSpreadsheet,
    hex: '#10B981',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-400/50',
    barClass: 'bg-emerald-500 dark:bg-emerald-400',
    badgeClass:
      'bg-emerald-50/90 dark:bg-emerald-500/12 border-emerald-200/80 dark:border-emerald-400/25 text-emerald-700 dark:text-emerald-300',
    iconBoxClass:
      'bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/30 text-emerald-600 dark:text-emerald-300',
    lineClass: 'via-emerald-500/70 dark:via-emerald-400/85',
    spotlightRgba: 'rgba(16, 185, 129, 0.14)',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(5,150,105,0.07),transparent_68%)]',
    excelBtnClass:
      'bg-emerald-600 hover:bg-emerald-500 border-emerald-500/80 dark:border-emerald-400/40',
  },
  {
    id: 'expenses',
    title: 'Business Operating Expenses',
    scopeLabel: 'Date Filter',
    description: 'Fixed and variable operating expense ledger across all 8 expense categories.',
    icon: Receipt,
    hex: '#F59E0B',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-400/50',
    barClass: 'bg-amber-500 dark:bg-amber-400',
    badgeClass:
      'bg-amber-50/90 dark:bg-amber-500/12 border-amber-200/80 dark:border-amber-400/25 text-amber-700 dark:text-amber-300',
    iconBoxClass:
      'bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/30 text-amber-600 dark:text-amber-300',
    lineClass: 'via-amber-500/70 dark:via-amber-400/85',
    spotlightRgba: 'rgba(245, 158, 11, 0.14)',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(217,119,6,0.07),transparent_68%)]',
    excelBtnClass:
      'bg-emerald-600 hover:bg-emerald-500 border-emerald-500/80 dark:border-emerald-400/40',
  },
];

interface ExportCardProps {
  card: ExportCardConfig;
  downloading: string | null;
  onExport: (type: ExportType, format: ExportFormat) => void;
}

const ExportCard: React.FC<ExportCardProps> = ({ card, downloading, onExport }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const Icon = card.icon;
  const isCsvLoading = downloading === `${card.id}-csv`;
  const isXlsxLoading = downloading === `${card.id}-xlsx`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      data-animate="card"
      style={{ '--mx': '50%', '--my': '15%' } as React.CSSProperties}
      className={`group relative rounded-xl border border-slate-200/95 dark:border-white/[0.11] bg-white dark:bg-gradient-to-b dark:from-[#101420] dark:to-[#080A10] p-5 flex flex-col justify-between gap-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_20px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_-10px_rgba(15,23,42,0.13)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_10px_28px_rgba(0,0,0,0.78)] dark:hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_18px_40px_rgba(0,0,0,0.92)] ${card.hoverBorder}`}
    >
      {/* Top radial accent glow & subtle cursor spotlight */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
        <div
          className={`absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent ${card.lineClass} to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300`}
        />
        <div className={`dark:hidden absolute inset-0 ${card.lightTint} opacity-75 group-hover:opacity-100 transition-opacity duration-300`} />
        <div
          className="hidden dark:block absolute inset-0 opacity-[0.18] group-hover:opacity-[0.32] transition-opacity duration-300"
          style={{ background: `radial-gradient(ellipse at top, ${card.hex}, transparent 68%)` }}
        />
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(240px circle at var(--mx) var(--my), ${card.spotlightRgba}, transparent 70%)`,
          }}
        />
      </div>

      {/* Header */}
      <div className="relative z-10 space-y-3">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-[3px] h-3.5 rounded-full shrink-0 ${card.barClass}`} />
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
              {card.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${card.badgeClass}`}>
              {card.scopeLabel}
            </span>
            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${card.iconBoxClass}`}>
              <Icon className="w-4 h-4" />
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
          {card.description}
        </p>
      </div>

      {/* Clean Hairline Footer Actions */}
      <div className="relative z-10 pt-3.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onExport(card.id, 'csv')}
          disabled={downloading !== null}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-white/[0.12] bg-slate-50/70 dark:bg-white/[0.04] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.09] transition-all duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
        >
          {isCsvLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400" />
          )}
          <span>{isCsvLoading ? 'Exporting...' : 'Export CSV'}</span>
        </button>

        <button
          type="button"
          onClick={() => onExport(card.id, 'xlsx')}
          disabled={downloading !== null}
          className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-2xs ${card.excelBtnClass}`}
        >
          {isXlsxLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span>{isXlsxLoading ? 'Exporting...' : 'Export Excel'}</span>
        </button>
      </div>
    </div>
  );
};

export const ReportsExportPage: React.FC = () => {
  const { queryString } = useFilter();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useGsapStagger(pageRef, [], { y: 10, duration: 0.4, stagger: 0.05 });

  const handleExport = async (type: ExportType, format: ExportFormat) => {
    const key = `${type}-${format}`;
    setDownloading(key);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const params = new URLSearchParams(type === 'monthly' ? '' : queryString);
      params.set('type', type);
      params.set('format', format);

      const res = await apiFetch(`/api/reports/export?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || errJson.error || 'Failed to generate export');
      }

      const blob = await res.blob();
      const filename = `delta-${type}-report.${format}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccessMsg(`Exported ${filename} successfully.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to export report');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div ref={pageRef} className="space-y-6">
      <div className="space-y-1">
        <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
          Reports &amp; Data Export
        </h2>
        <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          Download filtered analytics datasets in CSV or Excel (.xlsx) format.
        </p>
      </div>

      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {EXPORT_CARDS.map(card => (
          <ExportCard
            key={card.id}
            card={card}
            downloading={downloading}
            onExport={handleExport}
          />
        ))}
      </div>
    </div>
  );
};
