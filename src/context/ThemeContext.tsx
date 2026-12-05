import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ThemeTransitionOrigin =
  | React.MouseEvent
  | {
      clientX: number;
      clientY: number;
      duration?: number;
      easing?: string;
    };

interface ThemeContextType {
  theme: 'light' | 'dark';
  mode: ThemeMode;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
  setTheme: (mode: ThemeMode, origin?: ThemeTransitionOrigin) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  mode: 'dark',
  toggleTheme: () => {},
  setTheme: () => {},
});

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode;
}

function applyDomTheme(target: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(target);
  root.style.colorScheme = target;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('delta_theme') as ThemeMode;
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'dark';
  });

  const [resolved, setResolved] = useState<'light' | 'dark'>(() => resolveTheme(mode));
  const resolvedRef = useRef(resolved);
  resolvedRef.current = resolved;

  useEffect(() => {
    const target = resolveTheme(mode);
    setResolved(target);
    applyDomTheme(target);
    localStorage.setItem('delta_theme', mode);

    if (mode !== 'system') return;

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      const next = resolveTheme('system');
      setResolved(next);
      applyDomTheme(next);
    };
    mql.addEventListener('change', listener);
    return () => mql.removeEventListener('change', listener);
  }, [mode]);

  const transitionToMode = useCallback((nextMode: ThemeMode, origin?: ThemeTransitionOrigin) => {
    const nextResolved = resolveTheme(nextMode);
    if (nextResolved === resolvedRef.current) {
      setMode(nextMode);
      return;
    }

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
    };

    const commitTheme = () => {
      setMode(nextMode);
      setResolved(nextResolved);
      applyDomTheme(nextResolved);
      localStorage.setItem('delta_theme', nextMode);
    };

    if (!doc.startViewTransition) {
      commitTheme();
      return;
    }

    // Origin coordinates from the clicked button/pointer or top-right fallback
    const x = origin && origin.clientX > 0 ? origin.clientX : window.innerWidth - 48;
    const y = origin && origin.clientY > 0 ? origin.clientY : 32;
    const duration = origin && 'duration' in origin && origin.duration ? origin.duration : 550;
    const easing =
      origin && 'easing' in origin && origin.easing ? origin.easing : 'cubic-bezier(0.22, 1, 0.36, 1)';

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      flushSync(commitTheme);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration,
            easing,
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Ignore ViewTransition aborts on rapid toggles; DOM theme is already committed
      });
  }, []);

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const nextMode: ThemeMode = resolvedRef.current === 'dark' ? 'light' : 'dark';
      transitionToMode(nextMode, origin);
    },
    [transitionToMode]
  );

  const setTheme = useCallback(
    (next: ThemeMode, origin?: ThemeTransitionOrigin) => {
      transitionToMode(next, origin);
    },
    [transitionToMode]
  );

  const value = useMemo(
    () => ({ theme: resolved, mode, toggleTheme, setTheme }),
    [resolved, mode, toggleTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
