import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Menu,
  RefreshCw,
} from 'lucide-react';
import { useFilter } from '../../context/FilterContext.js';
import { DateRangePicker } from '../common/DateRangePicker.js';
import { AnimatedThemeToggler } from '../common/AnimatedThemeToggler.js';

interface HeaderProps {
  pageTitle: string;
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ pageTitle, onOpenMobileSidebar }) => {
  const { syncStatus, refreshing, refreshData } = useFilter();

  const formatLastSync = (timestamp: string | null) => {
    if (!timestamp) return 'Never';
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return timestamp;
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-black/85 backdrop-blur-2xl border-b border-slate-200/90 dark:border-white/[0.08]">
      <div className="h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        {/* Left: Hamburger & Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileSidebar}
            aria-label="Open menu"
            className="p-2 -ml-2 rounded-md text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 active:scale-95 transition-all duration-150 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <AnimatePresence mode="wait">
            <motion.h1
              key={pageTitle}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate"
            >
              {pageTitle}
            </motion.h1>
          </AnimatePresence>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="hidden sm:block">
            <DateRangePicker />
          </div>

          {/* Sync Status Pill */}
          <div className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-slate-50 dark:bg-[#070709] border border-slate-200/90 dark:border-white/[0.1] text-slate-700 dark:text-zinc-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            {refreshing ? (
              <>
                <RefreshCw className="w-3 h-3 text-slate-600 dark:text-zinc-300 animate-spin" />
                <span>Syncing...</span>
              </>
            ) : syncStatus?.status === 'failed' ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span className="text-rose-600 dark:text-rose-400">Sync Error</span>
              </>
            ) : (
              <>
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${syncStatus?.mode === 'live' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                />
                <span className="tabular-nums">
                  {syncStatus?.mode === 'live' ? 'Live' : 'Offline'} •{' '}
                  {formatLastSync(syncStatus?.lastSyncTime ?? null)}
                </span>
              </>
            )}
          </div>

          {/* Manual Refresh */}
          <button
            onClick={refreshData}
            disabled={refreshing}
            title="Sync latest data from Google Sheets"
            aria-label="Refresh data"
            className="p-1.5 rounded-md text-slate-600 dark:text-zinc-300 bg-white dark:bg-[#070709] hover:bg-slate-50 dark:hover:bg-white/[0.06] border border-slate-300/90 dark:border-white/[0.1] disabled:opacity-50 transition-all duration-200 hover:scale-[1.04] active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 transition-transform duration-300 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
          </button>

          {/* Theme Switch */}
          <AnimatedThemeToggler className="bg-white dark:bg-[#070709] hover:bg-slate-50 dark:hover:bg-white/[0.06] border border-slate-300/90 dark:border-white/[0.1] rounded-md p-1.5 transition-all duration-200 hover:scale-[1.04] active:scale-95" />
        </div>
      </div>

      {/* Mobile Sub-bar for Date Range Picker & Sync Status */}
      <div className="flex sm:hidden flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-100 dark:border-white/[0.06] bg-slate-50 dark:bg-black">
        <DateRangePicker />
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400 shrink-0">
          <span
            className={`w-1.5 h-1.5 rounded-full ${syncStatus?.mode === 'live' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
          />
          <span className="tabular-nums">
            {syncStatus?.mode === 'live' ? 'Live' : 'Offline'} • {formatLastSync(syncStatus?.lastSyncTime ?? null)}
          </span>
        </div>
      </div>
    </header>
  );
};
