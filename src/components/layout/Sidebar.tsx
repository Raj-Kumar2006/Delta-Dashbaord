import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarDays,
  Layers,
  BarChart3,
  Receipt,
  Download,
  Settings,
  ShieldCheck,
  LogOut,
  X,
} from 'lucide-react';
import { useFilter } from '../../context/FilterContext.js';
import { useAuth } from '../../context/AuthContext.js';
import { DeltaLogo } from '../common/DeltaLogo.js';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}) => {
  const { syncStatus } = useFilter();
  const { user, logout } = useAuth();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmLogoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLogoutOpen]);

  const mainItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'daily', label: 'Daily Performance', icon: CalendarDays },
    { id: 'platforms', label: 'Platform Performance', icon: Layers },
    { id: 'monthly', label: 'Monthly Reports', icon: BarChart3 },
    { id: 'expenses', label: 'Business Expenses', icon: Receipt },
  ];

  const systemItems = [
    { id: 'reports', label: 'Reports & Export', icon: Download },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderNavButton = (item: { id: string; label: string; icon: any }) => {
    const Icon = item.icon;
    const isActive = currentPage === item.id;
    return (
      <button
        key={item.id}
        onClick={() => {
          onNavigate(item.id);
          onCloseMobile();
        }}
        className={`group relative w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 ease-out active:scale-[0.985] cursor-pointer border ${isActive
          ? 'bg-indigo-50/95 text-indigo-950 border-indigo-300/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-2px_rgba(79,70,229,0.14)] dark:bg-indigo-500/15 dark:text-white dark:border-indigo-400/35 dark:shadow-[inset_0_1px_0_rgba(129,140,248,0.16)] font-semibold'
          : 'text-slate-600 dark:text-zinc-400 border-transparent hover:bg-slate-100/90 hover:text-slate-900 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100'
          }`}
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-indicator"
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-indigo-600 dark:bg-indigo-400"
          />
        )}
        <Icon
          className={`w-4 h-4 shrink-0 transition-all duration-200 group-hover:scale-105 ${isActive
            ? 'text-indigo-600 dark:text-indigo-400'
            : 'text-slate-400 dark:text-zinc-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-300'
            }`}
        />
        <span className="truncate transition-transform duration-200 group-hover:translate-x-0.5">{item.label}</span>
      </button>
    );
  };

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-zinc-950/60 backdrop-blur-xs lg:hidden"
            onClick={onCloseMobile}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 flex flex-col bg-white dark:bg-black border-r border-slate-200/90 dark:border-white/[0.08] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        {/* Brand header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200/90 dark:border-white/[0.08]">
          <DeltaLogo subtitle="Business Intelligence" size="sm" />

          <button
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 lg:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation groups */}
        <div className="flex-1 py-5 px-3 space-y-6 overflow-y-auto">
          <div className="space-y-1">
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
              Analytics
            </div>
            {mainItems.map(renderNavButton)}
          </div>

          <div className="space-y-1">
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
              Workspace
            </div>
            {systemItems.map(renderNavButton)}
          </div>
        </div>

        {/* Bottom Footer: MASTER DB + Admin Account & Logout */}
        <div className="p-3 space-y-2.5 border-t border-slate-200/80 dark:border-white/[0.08]">
          {/* Master DB Status */}
          <div className="px-3 py-2.5 rounded-lg border border-slate-200/90 dark:border-white/[0.09] bg-slate-50/90 dark:bg-[#060608]">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 dark:text-zinc-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>MASTER DB</span>
              </div>
              <span
                className={`w-2 h-2 rounded-full ${syncStatus?.status === 'failed'
                  ? 'bg-rose-500'
                  : syncStatus?.mode === 'live'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                  }`}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              {syncStatus?.mode === 'live' ? 'Live read-only sync active.' : 'Demo dataset active.'}
            </p>
          </div>

          {/* Admin & Gmail Card */}
          <div className="px-3 py-2.5 rounded-lg border border-slate-200/90 dark:border-white/[0.09] bg-white dark:bg-[#060608] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-slate-900 dark:bg-white/[0.1] border border-transparent dark:border-white/[0.12] text-white flex items-center justify-center text-xs font-bold shrink-0">
                A
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                  Admin
                </div>
                <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                  {user?.email || 'admin@delta.local'}
                </div>
              </div>
            </div>
            <button
              onClick={() => setConfirmLogoutOpen(true)}
              title="Log out"
              aria-label="Log out"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {confirmLogoutOpen && (
              <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setConfirmLogoutOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
                />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="logout-dialog-title"
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="relative z-10 w-full max-w-sm rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 sm:p-6 shadow-2xl"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-md bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <h3
                        id="logout-dialog-title"
                        className="font-display text-sm font-bold text-slate-900 dark:text-white"
                      >
                        Confirm Logout
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                        Are you sure you want to log out? You will need to sign in again to access the dashboard.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmLogoutOpen(false)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setConfirmLogoutOpen(false);
                        await logout();
                      }}
                      className="px-4 py-2 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-500 transition-colors cursor-pointer"
                    >
                      Yes, Log Out
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
