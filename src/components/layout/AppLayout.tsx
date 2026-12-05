import React, { useState } from 'react';
import { AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { Sidebar } from './Sidebar.js';
import { Header } from './Header.js';
import { useFilter } from '../../context/FilterContext.js';
import { useAuth } from '../../context/AuthContext.js';
import { formatDateTimeDDMMYYYY } from '../../lib/utils.js';

interface AppLayoutProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentPage,
  onNavigate,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { syncStatus, refreshing, refreshData } = useFilter();
  const { idleWarningSeconds, staySignedIn, logout } = useAuth();

  const getPageTitle = (page: string) => {
    switch (page) {
      case 'overview':
        return 'Overview';
      case 'daily':
        return 'Daily Performance';
      case 'platforms':
        return 'Platform Performance';
      case 'monthly':
        return 'Monthly Reports';
      case 'expenses':
        return 'Business Expenses';
      case 'reports':
        return 'Reports & Export';
      case 'settings':
        return 'Settings';
      default:
        return 'DELTA Dashboard';
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF2F7] dark:bg-black text-slate-900 dark:text-zinc-100 flex overflow-x-clip">
      <Sidebar
        currentPage={currentPage}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Header
          pageTitle={getPageTitle(currentPage)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 max-w-[1440px] w-full mx-auto space-y-5">
          {idleWarningSeconds !== null && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Inactive session — logging out automatically in{' '}
                  <strong className="font-mono tabular-nums">{idleWarningSeconds}s</strong>.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={staySignedIn}
                  className="px-3 py-1 rounded-md bg-amber-600 text-white hover:bg-amber-500 text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  Stay Signed In
                </button>
                <button
                  type="button"
                  onClick={() => void logout('manual')}
                  className="px-3 py-1 rounded-md border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  Log Out
                </button>
              </div>
            </div>
          )}
          {syncStatus?.status === 'failed' && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  {syncStatus.lastError || 'Latest Google Sheets sync failed.'}
                  {syncStatus.lastSyncTime &&
                    ` Showing last verified data from ${formatDateTimeDDMMYYYY(syncStatus.lastSyncTime)}.`}
                </span>
              </div>
              <button
                type="button"
                onClick={refreshData}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-600 text-white hover:bg-amber-500 text-[11px] font-semibold shrink-0 self-start sm:self-auto cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Retry Sync</span>
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
