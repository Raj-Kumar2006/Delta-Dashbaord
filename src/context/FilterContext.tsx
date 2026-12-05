import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { DatePreset, SyncStatus } from '../types.js';
import { apiFetch, notifyUnauthorized } from '../lib/api.js';
import { useAuth } from './AuthContext.js';

function getLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface FilterContextType {
  preset: DatePreset;
  setPreset: (preset: DatePreset) => void;
  startDate: string;
  endDate: string;
  applyCustomRange: (start: string, end: string) => void;
  syncStatus: SyncStatus | null;
  setSyncStatus: (status: SyncStatus) => void;
  refreshSyncStatus: () => Promise<void>;
  refreshing: boolean;
  refreshData: () => Promise<void>;
  dataVersion: number;
  queryString: string;
}

const defaultEnd = new Date();
const defaultStart = new Date(
  defaultEnd.getFullYear(),
  defaultEnd.getMonth(),
  defaultEnd.getDate() - 29
);

const FilterContext = createContext<FilterContextType>({
  preset: 'last_30_days',
  setPreset: () => {},
  startDate: getLocalDateStr(defaultStart),
  endDate: getLocalDateStr(defaultEnd),
  applyCustomRange: () => {},
  syncStatus: null,
  setSyncStatus: () => {},
  refreshSyncStatus: async () => {},
  refreshing: false,
  refreshData: async () => {},
  dataVersion: 0,
  queryString: '',
});

const VALID_PRESETS: ReadonlySet<DatePreset> = new Set([
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'this_week',
  'last_week',
  'this_month',
  'last_month',
  'custom',
]);

export const FilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [preset, setPresetState] = useState<DatePreset>(() => {
    const saved = localStorage.getItem('delta_default_preset') as DatePreset | null;
    return saved && VALID_PRESETS.has(saved) ? saved : 'last_30_days';
  });
  const [startDate, setStartDate] = useState<string>(() => getLocalDateStr(defaultStart));
  const [endDate, setEndDate] = useState<string>(() => getLocalDateStr(defaultEnd));
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const lastServerVersionRef = useRef<number | null>(null);

  const applySyncStatus = useCallback((next: SyncStatus | null): boolean => {
    if (!next) return false;
    setSyncStatus(next);
    const nextVersion = typeof next.dataVersion === 'number' ? next.dataVersion : null;
    let bumped = false;
    if (nextVersion !== null) {
      if (lastServerVersionRef.current !== null && nextVersion !== lastServerVersionRef.current) {
        setDataVersion(v => v + 1);
        bumped = true;
      }
      lastServerVersionRef.current = nextVersion;
    }
    return bumped;
  }, []);

  const fetchSyncStatus = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiFetch('/api/sync-status');
      if (res.ok) {
        const data: SyncStatus = await res.json();
        applySyncStatus(data);
      }
    } catch {
      // ignore transient error
    }
  }, [isAuthenticated, applySyncStatus]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSyncStatus(null);
      lastServerVersionRef.current = null;
      return;
    }

    fetchSyncStatus();

    // Real-time SSE stream via apiFetch (carries X-Tab-Token & handles 401/expired)
    const streamController = new AbortController();
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connectLiveEvents = async () => {
      if (disposed) return;
      try {
        const res = await apiFetch('/api/live-events', {
          headers: { Accept: 'text/event-stream' },
          signal: streamController.signal,
        });

        if (!res.ok || !res.body) {
          if (res.status !== 401 && !disposed) {
            reconnectTimer = window.setTimeout(connectLiveEvents, 5000);
          }
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!disposed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            let eventName = 'message';
            const dataLines: string[] = [];
            for (const line of frame.split(/\r?\n/)) {
              if (line.startsWith(':')) continue;
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }

            if (eventName === 'expired') {
              notifyUnauthorized({
                code: 'SESSION_IDLE_TIMEOUT',
                message: 'You were automatically logged out due to inactivity. Please sign in again.',
              });
              return;
            }

            if (eventName === 'sync' && dataLines.length > 0) {
              try {
                const parsed = JSON.parse(dataLines.join('\n')) as SyncStatus;
                applySyncStatus(parsed);
              } catch {
                // ignore malformed event payload
              }
            }
          }
        }

        if (!disposed) {
          reconnectTimer = window.setTimeout(connectLiveEvents, 3000);
        }
      } catch (err: any) {
        if (!disposed && err?.name !== 'AbortError') {
          reconnectTimer = window.setTimeout(connectLiveEvents, 5000);
        }
      }
    };

    void connectLiveEvents();

    // Immediate freshness check when returning to the dashboard tab + light fallback poll
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchSyncStatus();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const fallbackInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchSyncStatus();
      }
    }, 20_000);

    return () => {
      disposed = true;
      streamController.abort();
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(fallbackInterval);
    };
  }, [isAuthenticated, fetchSyncStatus, applySyncStatus]);

  const setPreset = (nextPreset: DatePreset) => {
    setPresetState(nextPreset);
  };

  const applyCustomRange = (start: string, end: string) => {
    if (!start || !end) return;
    const orderedStart = start <= end ? start : end;
    const orderedEnd = start <= end ? end : start;
    setStartDate(orderedStart);
    setEndDate(orderedEnd);
    setPresetState('custom');
  };

  const refreshData = async () => {
    if (refreshing || !isAuthenticated) return;
    setRefreshing(true);
    try {
      const res = await apiFetch('/api/sync-refresh', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        const alreadyBumped = data.syncStatus ? applySyncStatus(data.syncStatus) : false;
        if (!alreadyBumped) {
          setDataVersion(v => v + 1);
        }
      }
    } catch (err) {
      console.error('Refresh trigger error', err);
    } finally {
      setRefreshing(false);
    }
  };

  const getQueryString = () => {
    const params = new URLSearchParams();
    if (preset === 'custom') {
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      params.set('preset', 'custom');
    } else {
      params.set('preset', preset);
    }
    return params.toString();
  };

  return (
    <FilterContext.Provider
      value={{
        preset,
        setPreset,
        startDate,
        endDate,
        applyCustomRange,
        syncStatus,
        setSyncStatus,
        refreshSyncStatus: fetchSyncStatus,
        refreshing,
        refreshData,
        dataVersion,
        queryString: getQueryString(),
      }}
    >
      {children}
    </FilterContext.Provider>
  );
};

export const useFilter = () => useContext(FilterContext);
