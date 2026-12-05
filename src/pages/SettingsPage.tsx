import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sun,
  Moon,
  Monitor,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import { useFilter } from '../context/FilterContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { useGsapPage } from '../lib/animations.js';
import { DatePreset } from '../types.js';

export const SettingsPage: React.FC = () => {
  const { setPreset } = useFilter();
  const { mode, setTheme } = useTheme();
  const pageRef = useRef<HTMLDivElement>(null);

  const [defaultPage, setDefaultPage] = useState(
    () => localStorage.getItem('delta_default_page') || 'overview'
  );
  const [defaultPreset, setDefaultPreset] = useState<DatePreset>(
    () => (localStorage.getItem('delta_default_preset') as DatePreset) || 'last_30_days'
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useGsapPage(pageRef, []);

  const notifySaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleDefaultPageChange = (val: string) => {
    setDefaultPage(val);
    localStorage.setItem('delta_default_page', val);
    notifySaved('Default landing view updated.');
  };

  const handleDefaultPresetChange = (val: DatePreset) => {
    setDefaultPreset(val);
    localStorage.setItem('delta_default_preset', val);
    setPreset(val);
    notifySaved('Default reporting period saved and applied.');
  };

  return (
    <div ref={pageRef} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 data-animate="text" className="font-display text-xl sm:text-2xl font-extrabold heading-gradient tracking-tight">
            Settings
          </h2>
          <p data-animate="text" className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400">
            Customize your dashboard interface theme and startup defaults.
          </p>
        </div>

        <AnimatePresence>
          {savedNotice && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Interface Theme + Startup Defaults */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div
          data-animate="card"
          className="group relative rounded-lg border border-slate-200/95 dark:border-white/[0.11] hover:border-indigo-300 dark:hover:border-indigo-400/40 bg-white dark:bg-gradient-to-b dark:from-[#101420] dark:to-[#080A10] p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_20px_-8px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_10px_28px_rgba(0,0,0,0.75)] flex flex-col justify-between space-y-5 transition-all duration-300"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 dark:via-indigo-400/70 to-transparent opacity-75" />
          </div>
          <div className="relative z-10">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-1">
              Interface Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Choose Light, Dark, or follow your operating system preference.
            </p>
          </div>

          <div className="relative z-10 inline-flex flex-wrap gap-2">
            <button
              onClick={e => setTheme('light', e)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${mode === 'light'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600 shadow-xs'
                : 'bg-slate-50 dark:bg-black text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              onClick={e => setTheme('dark', e)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${mode === 'dark'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600 shadow-xs'
                : 'bg-slate-50 dark:bg-black text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
            <button
              onClick={e => setTheme('system', e)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${mode === 'system'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600 shadow-xs'
                : 'bg-slate-50 dark:bg-black text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-white/[0.1] hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>System</span>
            </button>
          </div>
        </div>

        <div
          data-animate="card"
          className="group relative rounded-lg border border-slate-200/95 dark:border-white/[0.11] hover:border-cyan-300 dark:hover:border-cyan-400/40 bg-white dark:bg-gradient-to-b dark:from-[#101420] dark:to-[#080A10] p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_20px_-8px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_10px_28px_rgba(0,0,0,0.75)] space-y-5 transition-all duration-300"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
            <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 dark:via-cyan-400/70 to-transparent opacity-75" />
          </div>
          <div className="relative z-10 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Startup Defaults
            </h3>
          </div>

          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Default Landing Page
              </label>
              <select
                value={defaultPage}
                onChange={e => handleDefaultPageChange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-500"
              >
                <option value="overview">Overview</option>
                <option value="daily">Daily Performance</option>
                <option value="platforms">Platform Performance</option>
                <option value="monthly">Monthly Reports</option>
                <option value="expenses">Business Expenses</option>
                <option value="reports">Reports &amp; Export</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Default Date Window
              </label>
              <select
                value={defaultPreset}
                onChange={e => handleDefaultPresetChange(e.target.value as DatePreset)}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-500"
              >
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="this_week">This Week</option>
                <option value="last_week">Last Week</option>
                <option value="this_month">This Month</option>
                <option value="last_month">Last Month</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
