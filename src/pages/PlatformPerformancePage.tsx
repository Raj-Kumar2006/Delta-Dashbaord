import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Layers, ShieldAlert, ArrowUpRight } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';
import { FaMeta, FaTelegram } from 'react-icons/fa6';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useFilter } from '../context/FilterContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { PlatformRecord } from '../types.js';
import { formatINR, formatNumber, formatPercent, formatMultiple, formatAxisINR, nonZeroMinBarSize } from '../lib/utils.js';
import { apiFetch } from '../lib/api.js';
import { CustomChartTooltip } from '../components/common/CustomChartTooltip.js';
import { useGsapPage } from '../lib/animations.js';

interface PlatformTheme {
  dot: string;
  spotlightRgba: string;
  topLine: string;
  hoverBorder: string;
  iconBox: string;
  iconColorClass: string;
  barFill: string;
  funnelBg: string;
  roasBadge: string;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
}

const PLATFORM_THEMES: Record<string, PlatformTheme> = {
  'Meta Ads': {
    dot: '#6366F1',
    spotlightRgba: 'rgba(99, 102, 241, 0.16)',
    topLine: 'via-indigo-500/80 dark:via-indigo-400/90',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-400/55',
    iconBox:
      'bg-indigo-50/90 dark:bg-[#0E1528] border-indigo-200/80 dark:border-indigo-400/30 shadow-[0_4px_14px_-4px_rgba(99,102,241,0.35)]',
    iconColorClass: 'text-[#0081FB] dark:text-[#60A5FA]',
    barFill: 'bg-gradient-to-r from-indigo-500 to-indigo-400',
    funnelBg: 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07]',
    roasBadge: 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/30 text-indigo-700 dark:text-indigo-300',
    icon: FaMeta,
    tag: 'Social Acquisition',
  },
  'Google Ads': {
    dot: '#10B981',
    spotlightRgba: 'rgba(16, 185, 129, 0.16)',
    topLine: 'via-emerald-500/80 dark:via-emerald-400/90',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-400/55',
    iconBox:
      'bg-white dark:bg-[#0D1A16] border-emerald-200/80 dark:border-emerald-400/30 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.35)]',
    iconColorClass: '',
    barFill: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    funnelBg: 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07]',
    roasBadge: 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-300',
    icon: FcGoogle,
    tag: 'Search & Display',
  },
  'Telegram Ads': {
    dot: '#06B6D4',
    spotlightRgba: 'rgba(6, 182, 212, 0.16)',
    topLine: 'via-cyan-500/80 dark:via-cyan-400/90',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-400/55',
    iconBox:
      'bg-cyan-50/90 dark:bg-[#0B1922] border-cyan-200/80 dark:border-cyan-400/30 shadow-[0_4px_14px_-4px_rgba(6,182,212,0.35)]',
    iconColorClass: 'text-[#26A5E4] dark:text-[#38BDF8]',
    barFill: 'bg-gradient-to-r from-cyan-500 to-sky-400',
    funnelBg: 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07]',
    roasBadge: 'bg-cyan-50 dark:bg-cyan-500/15 border-cyan-200/80 dark:border-cyan-400/30 text-cyan-700 dark:text-cyan-300',
    icon: FaTelegram,
    tag: 'Community & Direct',
  },
  Other: {
    dot: '#94A3B8',
    spotlightRgba: 'rgba(148, 163, 184, 0.15)',
    topLine: 'via-slate-400/75 dark:via-zinc-400/75',
    hoverBorder: 'hover:border-slate-300 dark:hover:border-white/[0.28]',
    iconBox:
      'bg-slate-100 dark:bg-white/[0.07] border-slate-200/90 dark:border-white/20',
    iconColorClass: 'text-slate-600 dark:text-zinc-300',
    barFill: 'bg-gradient-to-r from-slate-500 to-slate-400',
    funnelBg: 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07]',
    roasBadge: 'bg-slate-100 dark:bg-white/[0.07] border-slate-200/80 dark:border-white/[0.12] text-slate-700 dark:text-zinc-200',
    icon: Layers,
    tag: 'Additional Sources',
  },
};

const PLATFORM_DOTS: Record<string, string> = {
  'Meta Ads': PLATFORM_THEMES['Meta Ads'].dot,
  'Google Ads': PLATFORM_THEMES['Google Ads'].dot,
  'Telegram Ads': PLATFORM_THEMES['Telegram Ads'].dot,
  Other: PLATFORM_THEMES.Other.dot,
};

const PlatformSummaryCard: React.FC<{ platform: PlatformRecord }> = ({ platform: p }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const pt = PLATFORM_THEMES[p.platform] || PLATFORM_THEMES.Other;
  const Icon = pt.icon;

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
      className={`group relative rounded-2xl bg-white dark:bg-gradient-to-b dark:from-[#111623] dark:via-[#0A0E17] dark:to-[#07090E] border border-slate-200/95 dark:border-white/[0.11] p-5 flex flex-col justify-between gap-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_20px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_16px_34px_-12px_rgba(15,23,42,0.14)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.09),0_12px_32px_rgba(0,0,0,0.8)] dark:hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16),0_20px_44px_rgba(0,0,0,0.95)] min-w-0 ${pt.hoverBorder}`}
    >
      {/* Top radial accent glow & subtle cursor spotlight */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <div
          className={`absolute inset-x-6 top-0 h-[1.5px] bg-gradient-to-r from-transparent ${pt.topLine} to-transparent opacity-85 group-hover:opacity-100 transition-opacity duration-300`}
        />
        <div
          className="hidden dark:block absolute inset-0 opacity-[0.2] group-hover:opacity-[0.34] transition-opacity duration-300"
          style={{ background: `radial-gradient(ellipse 85% 55% at 50% 0%, ${pt.dot}, transparent 70%)` }}
        />
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(240px circle at var(--mx) var(--my), ${pt.spotlightRgba}, transparent 70%)`,
          }}
        />
      </div>

      {/* Header: Official Brand Icon + Platform Name + ROAS Badge */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${pt.iconBox}`}>
            <Icon className={`w-4 h-4 ${pt.iconColorClass}`} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-[14px] text-slate-950 dark:text-white leading-tight truncate">
              {p.platform}
            </h3>
            <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400 block truncate mt-0.5">
              {pt.tag}
            </span>
          </div>
        </div>

        <span className={`inline-flex items-center gap-0.5 text-[11px] font-mono font-bold px-2 py-1 rounded-lg border tabular-nums shrink-0 ${pt.roasBadge}`}>
          <ArrowUpRight className="w-3 h-3 opacity-80" />
          <span>{formatMultiple(p.depositROAS)}</span>
        </span>
      </div>

      {/* Primary Financials: Ad Spend & Deposits */}
      <div className="relative z-10 grid grid-cols-2 divide-x divide-slate-100 dark:divide-white/[0.07] tabular-nums">
        <div className="pr-3 min-w-0">
          <span className="text-slate-400 dark:text-zinc-400 block text-[10px] uppercase font-semibold tracking-[0.09em] mb-1">
            Ad Spend
          </span>
          <span className="font-display font-extrabold text-slate-950 dark:text-white text-[19px] leading-none tracking-tight block truncate">
            {formatINR(p.adSpend)}
          </span>
        </div>
        <div className="pl-3.5 min-w-0">
          <span className="text-slate-400 dark:text-zinc-400 block text-[10px] uppercase font-semibold tracking-[0.09em] mb-1">
            Deposits
          </span>
          <span className="font-display font-extrabold text-emerald-600 dark:text-emerald-400 text-[19px] leading-none tracking-tight block truncate">
            {formatINR(p.depositAmount)}
          </span>
        </div>
      </div>

      {/* Clean 3-Column Funnel Strip (Leads | Regs | Depositors) */}
      <div className={`relative z-10 grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-white/[0.07] rounded-xl border py-2.5 text-center tabular-nums ${pt.funnelBg}`}>
        <div className="px-1.5">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            Leads
          </span>
          <span className="font-mono font-bold text-[15px] text-slate-900 dark:text-white mt-0.5 block">
            {formatNumber(p.leads)}
          </span>
          <span className="block text-[10px] font-medium text-slate-400 dark:text-zinc-500 mt-0.5">
            Top funnel
          </span>
        </div>
        <div className="px-1.5">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            Regs
          </span>
          <span className="font-mono font-bold text-[15px] text-cyan-600 dark:text-cyan-400 mt-0.5 block">
            {formatNumber(p.registrations)}
          </span>
          <span className="block text-[10px] font-mono font-semibold text-slate-500 dark:text-zinc-400 mt-0.5">
            {formatPercent(p.leadToRegPct)}
          </span>
        </div>
        <div className="px-1.5">
          <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            Depositors
          </span>
          <span className="font-mono font-bold text-[15px] text-emerald-600 dark:text-emerald-400 mt-0.5 block">
            {formatNumber(p.verifiedDepositors)}
          </span>
          <span className="block text-[10px] font-mono font-semibold text-emerald-600/90 dark:text-emerald-400/90 mt-0.5">
            {formatPercent(p.regToDepPct)}
          </span>
        </div>
      </div>

      {/* Unit Cost Footer: CPL | CPR | CPD */}
      <div className="relative z-10 grid grid-cols-3 divide-x divide-slate-100 dark:divide-white/[0.07] pt-3 border-t border-slate-100 dark:border-white/[0.07] text-center tabular-nums">
        <div className="px-1">
          <span className="block text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            CPL
          </span>
          <span className="font-mono font-semibold text-xs text-slate-800 dark:text-zinc-200 mt-0.5 block truncate">
            {formatINR(p.cpl)}
          </span>
        </div>
        <div className="px-1">
          <span className="block text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            CPR
          </span>
          <span className="font-mono font-semibold text-xs text-slate-800 dark:text-zinc-200 mt-0.5 block truncate">
            {formatINR(p.cpr)}
          </span>
        </div>
        <div className="px-1">
          <span className="block text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 dark:text-zinc-500">
            CPD
          </span>
          <span className="font-mono font-semibold text-xs text-slate-800 dark:text-zinc-200 mt-0.5 block truncate">
            {formatINR(p.cpd)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const PlatformPerformancePage: React.FC = () => {
  const { queryString, dataVersion } = useFilter();
  const { theme } = useTheme();
  const [platforms, setPlatforms] = useState<PlatformRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'financial' | 'leads'>('financial');
  const pageRef = useRef<HTMLDivElement>(null);
  const lastQueryRef = useRef<string>(queryString);

  useGsapPage(pageRef, [platforms.length, loading]);

  useEffect(() => {
    const isFilterChange = lastQueryRef.current !== queryString;
    lastQueryRef.current = queryString;
    fetchPlatforms({ silent: !isFilterChange && platforms.length > 0 });
  }, [queryString, dataVersion]);

  const fetchPlatforms = async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiFetch(`/api/platforms?${queryString}`);
      if (!res.ok) throw new Error('Failed to load platform metrics');
      const json = await res.json();
      setPlatforms(json.platforms || []);
    } catch (err: any) {
      if (!opts.silent) {
        setError(err?.message || 'Error loading platform performance');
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
    indigo: isDark ? '#818CF8' : '#4F46E5',
    cyan: isDark ? '#22D3EE' : '#0891B2',
    emerald: isDark ? '#34D399' : '#059669',
  };
  const hasPlatformSpend = platforms.some(p => p.adSpend > 0);
  const hasPlatformDeposit = platforms.some(p => p.depositAmount > 0);
  const hasPlatformLeads = platforms.some(p => p.leads > 0);
  const hasPlatformRegs = platforms.some(p => p.registrations > 0);
  const hasPlatformDeps = platforms.some(p => p.verifiedDepositors > 0);

  if (loading && platforms.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-64 rounded-lg bg-slate-200/80 dark:bg-zinc-900" />
        ))}
      </div>
    );
  }

  return (
    <div ref={pageRef} className="space-y-6">
      <div className="space-y-1">
        <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
          Platform Performance
        </h2>
        <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
          Side-by-side acquisition efficiency across Meta Ads, Google Ads, Telegram Ads, and Other.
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
            onClick={() => fetchPlatforms()}
            className="px-3 py-1 rounded-md bg-rose-600 text-white hover:bg-rose-500 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Platform Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {platforms.map(p => (
          <PlatformSummaryCard key={p.platform} platform={p} />
        ))}
      </div>

      {/* Comparison Chart */}
      <div data-animate="chart" className="surface-card rounded-lg p-4 sm:p-6 min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 data-animate="text" className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {chartMetric === 'financial'
                ? 'Platform Ad Spend vs Deposit Output'
                : 'Platform Leads & Verified Depositors'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Compare financial investment or conversion volume side-by-side.
            </p>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.1] self-start shrink-0">
            <button
              onClick={() => setChartMetric('financial')}
              className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${chartMetric === 'financial'
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
            >
              {chartMetric === 'financial' && (
                <motion.span
                  layoutId="platform-chart-toggle"
                  transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                  className="absolute inset-0 rounded-md bg-white dark:bg-indigo-600 shadow-2xs"
                />
              )}
              <span className="relative z-10">Spend vs Deposit</span>
            </button>
            <button
              onClick={() => setChartMetric('leads')}
              className={`relative px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${chartMetric === 'leads'
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
            >
              {chartMetric === 'leads' && (
                <motion.span
                  layoutId="platform-chart-toggle"
                  transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                  className="absolute inset-0 rounded-md bg-white dark:bg-indigo-600 shadow-2xs"
                />
              )}
              <span className="relative z-10">Leads Volume</span>
            </button>
          </div>
        </div>

        <div className="h-56 sm:h-72 w-full">
          {platforms.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-zinc-500">
              No platform performance data for this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartMetric === 'financial' ? (
                <BarChart key={`fin-${queryString}`} data={platforms} barGap={6} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="platform"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    dy={6}
                    tick={{ fontSize: 10, fill: axisTickColor }}
                  />
                  <YAxis
                    width={50}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: axisTickColor }}
                    tickFormatter={v => formatAxisINR(v)}
                  />
                  <Tooltip content={<CustomChartTooltip valueType="inr" />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }} />
                  {(hasPlatformSpend || !hasPlatformDeposit) && (
                    <Bar dataKey="adSpend" name="Ad Spend" fill={barColors.amber} radius={[4, 4, 0, 0]} maxBarSize={44} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={850} />
                  )}
                  {hasPlatformDeposit && (
                    <Bar dataKey="depositAmount" name="Deposit Amount" fill={barColors.indigo} radius={[4, 4, 0, 0]} maxBarSize={44} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={1000} />
                  )}
                </BarChart>
              ) : (
                <BarChart key={`leads-${queryString}`} data={platforms} barGap={6} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="platform"
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    dy={6}
                    tick={{ fontSize: 10, fill: axisTickColor }}
                  />
                  <YAxis width={36} allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: axisTickColor }} />
                  <Tooltip content={<CustomChartTooltip valueType="number" />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }} />
                  {(hasPlatformLeads || (!hasPlatformRegs && !hasPlatformDeps)) && (
                    <Bar dataKey="leads" name="Leads" fill={barColors.indigo} radius={[4, 4, 0, 0]} maxBarSize={40} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={800} />
                  )}
                  {hasPlatformRegs && (
                    <Bar dataKey="registrations" name="Registrations" fill={barColors.cyan} radius={[4, 4, 0, 0]} maxBarSize={40} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={950} />
                  )}
                  {hasPlatformDeps && (
                    <Bar dataKey="verifiedDepositors" name="Depositors" fill={barColors.emerald} radius={[4, 4, 0, 0]} maxBarSize={40} minPointSize={nonZeroMinBarSize} isAnimationActive={true} animationDuration={1100} />
                  )}
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center gap-2 sm:gap-2.5">
          {chartMetric === 'financial' ? (
            <>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Total Ad Spend</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatINR(platforms.reduce((s, p) => s + p.adSpend, 0))}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Deposit Amount</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatINR(platforms.reduce((s, p) => s + p.depositAmount, 0))}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Leads</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(platforms.reduce((s, p) => s + p.leads, 0))}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-cyan-600 dark:bg-cyan-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Registrations</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(platforms.reduce((s, p) => s + p.registrations, 0))}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-50/95 dark:bg-white/[0.035] border border-slate-200/80 dark:border-white/[0.08] text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                <span className="text-slate-600 dark:text-zinc-400 font-medium">Depositors</span>
                <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatNumber(platforms.reduce((s, p) => s + p.verifiedDepositors, 0))}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Detailed Channel Table */}
      <div data-animate="table" className="surface-card rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800/80 flex items-center gap-2 font-display font-bold text-sm text-slate-900 dark:text-white">
          <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>Channel Comparison Breakdown</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-zinc-900/70 border-b border-slate-200 dark:border-zinc-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3 text-right">Ad Spend</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Regs</th>
                <th className="px-4 py-3 text-right">Depositors</th>
                <th className="px-4 py-3 text-right">Deposit Amt</th>
                <th className="px-4 py-3 text-right">CPL</th>
                <th className="px-4 py-3 text-right">CPR</th>
                <th className="px-4 py-3 text-right">CPD</th>
                <th className="px-4 py-3 text-right">Lead → Reg</th>
                <th className="px-4 py-3 text-right">Reg → Dep</th>
                <th className="px-4 py-3 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 tabular-nums">
              {platforms.map(row => {
                const pt = PLATFORM_THEMES[row.platform] || PLATFORM_THEMES.Other;
                const RowIcon = pt.icon;
                return (
                <tr key={row.platform} data-animate="row" className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white flex items-center gap-2 whitespace-nowrap">
                    <RowIcon className={`w-4 h-4 shrink-0 ${pt.iconColorClass}`} />
                    {row.platform}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                    {formatINR(row.adSpend)}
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
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
