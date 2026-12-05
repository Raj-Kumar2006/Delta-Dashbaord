import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from './context/AuthContext.js';
import { LoginPage } from './pages/LoginPage.js';
import { AppLayout } from './components/layout/AppLayout.js';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage.js').then(m => ({ default: m.OverviewPage }))
);
const DailyPerformancePage = lazy(() =>
  import('./pages/DailyPerformancePage.js').then(m => ({ default: m.DailyPerformancePage }))
);
const PlatformPerformancePage = lazy(() =>
  import('./pages/PlatformPerformancePage.js').then(m => ({ default: m.PlatformPerformancePage }))
);
const MonthlyReportsPage = lazy(() =>
  import('./pages/MonthlyReportsPage.js').then(m => ({ default: m.MonthlyReportsPage }))
);
const BusinessExpensesPage = lazy(() =>
  import('./pages/BusinessExpensesPage.js').then(m => ({ default: m.BusinessExpensesPage }))
);
const ReportsExportPage = lazy(() =>
  import('./pages/ReportsExportPage.js').then(m => ({ default: m.ReportsExportPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage.js').then(m => ({ default: m.SettingsPage }))
);

const VALID_PAGES = new Set([
  'overview',
  'daily',
  'platforms',
  'monthly',
  'expenses',
  'reports',
  'settings',
]);

function getDefaultProtectedPage(): string {
  const saved = localStorage.getItem('delta_default_page');
  return saved && VALID_PAGES.has(saved) ? saved : 'overview';
}

function resolvePageFromPath(): string {
  const pathSegment = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (VALID_PAGES.has(pathSegment)) return pathSegment;
  return getDefaultProtectedPage();
}

export const App: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>(() => resolvePageFromPath());
  // Remember requested protected page in-memory only (prevents open redirects via URL params)
  const intendedPageRef = useRef<string | null>(
    (() => {
      const seg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
      return VALID_PAGES.has(seg) ? seg : null;
    })()
  );

  // Enforce strict client route & URL guard on auth transitions
  useEffect(() => {
    if (loading) return;

    const currentPath = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

    if (!isAuthenticated) {
      if (
        window.location.pathname !== '/login' ||
        window.location.search !== '' ||
        window.location.hash !== ''
      ) {
        window.history.replaceState({ page: 'login' }, '', '/login');
      }
      return;
    }

    // Authenticated: redirect /login or unknown direct paths onto a valid protected route
    const targetPage =
      intendedPageRef.current && VALID_PAGES.has(intendedPageRef.current)
        ? intendedPageRef.current
        : VALID_PAGES.has(currentPath)
        ? currentPath
        : getDefaultProtectedPage();

    intendedPageRef.current = null;
    setCurrentPage(targetPage);

    const expectedPath = `/${targetPage}`;
    if (window.location.pathname !== expectedPath) {
      window.history.replaceState({ page: targetPage }, '', expectedPath);
    }
  }, [isAuthenticated, loading]);

  // Enforce route guard on browser Back / Forward / Hash navigation
  useEffect(() => {
    const enforceRouteGuard = () => {
      const seg = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();

      if (!isAuthenticated) {
        if (VALID_PAGES.has(seg)) {
          intendedPageRef.current = seg;
        }
        if (
          window.location.pathname !== '/login' ||
          window.location.search !== '' ||
          window.location.hash !== ''
        ) {
          window.history.replaceState({ page: 'login' }, '', '/login');
        }
        return;
      }

      const target = VALID_PAGES.has(seg) ? seg : getDefaultProtectedPage();
      setCurrentPage(target);
      if (window.location.pathname !== `/${target}`) {
        window.history.replaceState({ page: target }, '', `/${target}`);
      }
    };

    window.addEventListener('popstate', enforceRouteGuard);
    window.addEventListener('hashchange', enforceRouteGuard);
    return () => {
      window.removeEventListener('popstate', enforceRouteGuard);
      window.removeEventListener('hashchange', enforceRouteGuard);
    };
  }, [isAuthenticated]);

  const handleNavigate = (page: string) => {
    if (!isAuthenticated) return;
    const target = VALID_PAGES.has(page) ? page : 'overview';
    setCurrentPage(target);
    const nextPath = `/${target}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ page: target }, '', nextPath);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'overview':
        return <OverviewPage />;
      case 'daily':
        return <DailyPerformancePage />;
      case 'platforms':
        return <PlatformPerformancePage />;
      case 'monthly':
        return <MonthlyReportsPage />;
      case 'expenses':
        return <BusinessExpensesPage />;
      case 'reports':
        return <ReportsExportPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      {loading ? (
        <motion.div
          key="auth-loading"
          role="status"
          aria-label="Loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="min-h-screen bg-[#EEF2F7] dark:bg-black flex items-center justify-center"
        >
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-slate-300/70 dark:border-white/[0.09] border-t-slate-900 dark:border-t-white animate-spin" />
            <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 dark:from-[#181820] dark:to-[#07070A] border border-slate-700/80 dark:border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_14px_rgba(0,0,0,0.25)] flex items-center justify-center">
              <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="w-5 h-5">
                <path d="M14 4.2L5.2 22.2H10.6L14 14.3V4.2Z" fill="#FFFFFF" />
                <path d="M14 4.2V14.3L17.4 22.2H22.8L14 4.2Z" fill="#818CF8" />
                <path d="M11.6 18.8H16.4L17.6 22.2H10.4L11.6 18.8Z" fill="#FFFFFF" fillOpacity="0.92" />
              </svg>
            </div>
          </div>
        </motion.div>
      ) : !isAuthenticated ? (
        <motion.div
          key="login-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <LoginPage />
        </motion.div>
      ) : (
        <motion.div
          key="app-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <AppLayout currentPage={currentPage} onNavigate={handleNavigate}>
            <Suspense
              fallback={
                <div role="status" aria-label="Loading page" className="flex h-64 items-center justify-center">
                  <div className="w-7 h-7 border-2 border-slate-300 dark:border-white/15 border-t-slate-900 dark:border-t-white rounded-full animate-spin" />
                </div>
              }
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  {renderPage()}
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </AppLayout>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
