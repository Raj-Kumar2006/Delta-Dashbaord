import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { HelpCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { prefersReducedMotion } from '../../lib/animations.js';

export type CardAccent =
  | 'default'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'cyan'
  | 'rose';

interface KpiCardProps {
  label: string;
  value: string;
  rawValue?: number | null;
  formatter?: (val: number) => string;
  subtitle?: string;
  tooltip?: string;
  trend?: {
    value: number | string;
    isPositive?: boolean;
    neutral?: boolean;
  };
  accent?: CardAccent;
  icon?: React.ReactNode;
  hero?: boolean;
}

const CARD_ACCENTS: Record<
  CardAccent,
  {
    hex: string;
    hoverBorder: string;
    barClass: string;
    topLine: string;
    lightTint: string;
    spotlightRgba: string;
    iconBox: string;
  }
> = {
  default: {
    hex: '#6366F1',
    hoverBorder: 'hover:border-slate-300 dark:hover:border-indigo-400/45',
    barClass: 'bg-indigo-500 dark:bg-indigo-400',
    topLine: 'via-indigo-500/55 dark:via-indigo-400/75',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.06),transparent_68%)]',
    spotlightRgba: 'rgba(99, 102, 241, 0.12)',
    iconBox:
      'bg-slate-50 dark:bg-indigo-500/12 border-slate-200/90 dark:border-indigo-400/25 text-slate-700 dark:text-indigo-300',
  },
  indigo: {
    hex: '#6366F1',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-400/50',
    barClass: 'bg-indigo-500 dark:bg-indigo-400',
    topLine: 'via-indigo-500/70 dark:via-indigo-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(79,70,229,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(99, 102, 241, 0.14)',
    iconBox:
      'bg-indigo-50/90 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-400/30 text-indigo-600 dark:text-indigo-300',
  },
  emerald: {
    hex: '#10B981',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-400/50',
    barClass: 'bg-emerald-500 dark:bg-emerald-400',
    topLine: 'via-emerald-500/70 dark:via-emerald-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(5,150,105,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(16, 185, 129, 0.14)',
    iconBox:
      'bg-emerald-50/90 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-400/30 text-emerald-600 dark:text-emerald-300',
  },
  amber: {
    hex: '#F59E0B',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-400/50',
    barClass: 'bg-amber-500 dark:bg-amber-400',
    topLine: 'via-amber-500/70 dark:via-amber-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(217,119,6,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(245, 158, 11, 0.14)',
    iconBox:
      'bg-amber-50/90 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-400/30 text-amber-600 dark:text-amber-300',
  },
  violet: {
    hex: '#8B5CF6',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-400/50',
    barClass: 'bg-violet-500 dark:bg-violet-400',
    topLine: 'via-violet-500/70 dark:via-violet-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(139, 92, 246, 0.14)',
    iconBox:
      'bg-violet-50/90 dark:bg-violet-500/15 border-violet-200/80 dark:border-violet-400/30 text-violet-600 dark:text-violet-300',
  },
  cyan: {
    hex: '#06B6D4',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-400/50',
    barClass: 'bg-cyan-500 dark:bg-cyan-400',
    topLine: 'via-cyan-500/70 dark:via-cyan-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(8,145,178,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(6, 182, 212, 0.14)',
    iconBox:
      'bg-cyan-50/90 dark:bg-cyan-500/15 border-cyan-200/80 dark:border-cyan-400/30 text-cyan-600 dark:text-cyan-300',
  },
  rose: {
    hex: '#F43F5E',
    hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-400/50',
    barClass: 'bg-rose-500 dark:bg-rose-400',
    topLine: 'via-rose-500/70 dark:via-rose-400/85',
    lightTint: 'bg-[radial-gradient(ellipse_at_top,rgba(225,29,72,0.07),transparent_68%)]',
    spotlightRgba: 'rgba(244, 63, 94, 0.14)',
    iconBox:
      'bg-rose-50/90 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-400/30 text-rose-600 dark:text-rose-300',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  rawValue,
  formatter,
  subtitle,
  tooltip,
  trend,
  accent = 'default',
  icon,
  hero = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLDivElement>(null);
  const tipTriggerRef = useRef<HTMLButtonElement>(null);
  const prevRawRef = useRef<number>(0);
  const [tipOpen, setTipOpen] = useState(false);
  const [tipPos, setTipPos] = useState<{ top: number; left: number; placeBelow: boolean }>({
    top: 0,
    left: 0,
    placeBelow: false,
  });

  useEffect(() => {
    const el = valueRef.current;
    if (!el || rawValue === undefined || rawValue === null || !formatter || prefersReducedMotion()) {
      return;
    }

    const startVal = prevRawRef.current;
    const targetVal = rawValue;
    prevRawRef.current = targetVal;

    const counter = { val: startVal };
    const tween = gsap.to(counter, {
      val: targetVal,
      duration: 0.85,
      ease: 'power2.out',
      onUpdate: () => {
        if (valueRef.current) {
          valueRef.current.textContent = formatter(counter.val);
        }
      },
      onComplete: () => {
        if (valueRef.current) {
          valueRef.current.textContent = value;
        }
      },
    });

    return () => {
      tween.kill();
    };
  }, [rawValue, value, formatter]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const openTooltip = () => {
    if (!tipTriggerRef.current) return;
    const rect = tipTriggerRef.current.getBoundingClientRect();
    const tooltipHalfWidth = 112; // ~w-56 / 2
    const clampedLeft = Math.min(
      Math.max(rect.left + rect.width / 2, tooltipHalfWidth + 12),
      window.innerWidth - tooltipHalfWidth - 12
    );
    const placeBelow = rect.top < 95;
    setTipPos({
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      left: clampedLeft,
      placeBelow,
    });
    setTipOpen(true);
  };

  const closeTooltip = () => setTipOpen(false);

  useEffect(() => {
    if (!tipOpen) return;
    const onScroll = () => setTipOpen(false);
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [tipOpen]);

  const themeAccent = CARD_ACCENTS[accent] || CARD_ACCENTS.default;
  const surfaceClass = hero
    ? 'bg-white dark:bg-gradient-to-b dark:from-[#121726] dark:to-[#080A10] border-slate-200/95 dark:border-white/[0.12]'
    : 'bg-white dark:bg-gradient-to-b dark:from-[#101420] dark:to-[#080A10] border-slate-200/95 dark:border-white/[0.1]';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      data-animate="card"
      style={{ '--mx': '50%', '--my': '15%' } as React.CSSProperties}
      className={`group relative rounded-xl border p-4 sm:p-5 h-full flex flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:z-20 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_20px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_14px_30px_-10px_rgba(15,23,42,0.13)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_10px_28px_rgba(0,0,0,0.78)] dark:hover:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_18px_40px_rgba(0,0,0,0.92)] min-w-0 ${surfaceClass} ${themeAccent.hoverBorder}`}
    >
      {/* Top radial accent glow & subtle cursor spotlight */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
        <div
          className={`absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent ${themeAccent.topLine} to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300`}
        />
        <div className={`dark:hidden absolute inset-0 ${themeAccent.lightTint} opacity-75 group-hover:opacity-100 transition-opacity duration-300`} />
        <div
          className={`hidden dark:block absolute inset-0 transition-opacity duration-300 ${
            hero ? 'opacity-[0.22] group-hover:opacity-[0.36]' : 'opacity-[0.17] group-hover:opacity-[0.30]'
          }`}
          style={{
            background: `radial-gradient(ellipse at top, ${themeAccent.hex}, transparent 68%)`,
          }}
        />
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(220px circle at var(--mx) var(--my), ${themeAccent.spotlightRgba}, transparent 70%)`,
          }}
        />
      </div>

      {/* Top row: Accent Bar + Label + Icon */}
      <div className="relative z-10 flex items-start justify-between gap-2.5 mb-3.5 sm:mb-4">
        <div className="flex items-center gap-2 min-w-0 pt-0.5">
          <span className={`w-[3px] h-3.5 rounded-full shrink-0 ${themeAccent.barClass}`} />
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] leading-snug text-slate-500 dark:text-zinc-300">
            {label}
          </span>
          {tooltip && (
            <button
              ref={tipTriggerRef}
              type="button"
              aria-label={`Info about ${label}`}
              onMouseEnter={openTooltip}
              onMouseLeave={closeTooltip}
              onFocus={openTooltip}
              onBlur={closeTooltip}
              onClick={() => (tipOpen ? closeTooltip() : openTooltip())}
              className="shrink-0 p-1 -m-1 rounded-full text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 transition-colors cursor-help focus:outline-none"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {icon && (
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-all duration-300 ease-out group-hover:scale-105 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${themeAccent.iconBox}`}>
            {icon}
          </div>
        )}
      </div>

      {/* Portal Tooltip (outer div handles exact centering; inner motion.div handles animation) */}
      {tooltip &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {tipOpen && (
              <div
                style={{
                  position: 'fixed',
                  top: tipPos.top,
                  left: tipPos.left,
                  transform: tipPos.placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                  zIndex: 9999,
                }}
                className="pointer-events-none"
              >
                <motion.div
                  role="tooltip"
                  initial={{ opacity: 0, y: tipPos.placeBelow ? -4 : 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: tipPos.placeBelow ? -3 : 3, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="w-56 rounded-lg bg-white dark:bg-[#10121A] text-slate-700 dark:text-zinc-100 px-3 py-2 text-[11px] leading-relaxed shadow-[0_12px_30px_-6px_rgba(15,23,42,0.2)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.9)] border border-slate-200/95 dark:border-indigo-400/30"
                >
                  {tooltip}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Main Value */}
      <div
        ref={valueRef}
        className={`relative z-10 font-display font-bold tracking-[-0.025em] leading-[1.1] tabular-nums break-words text-slate-950 dark:text-white ${
          hero ? 'text-[24px] sm:text-[29px]' : 'text-[21px] sm:text-[25px]'
        }`}
      >
        {value}
      </div>

      {/* Clean Hairline Footer */}
      {(subtitle || trend) && (
        <div className="relative z-10 mt-3.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[11px]">
          {subtitle && (
            <span className="text-slate-500 dark:text-zinc-400 leading-snug truncate">
              {subtitle}
            </span>
          )}
          {trend && (
            <div
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${trend.neutral
                ? 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                : trend.isPositive
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400'
                }`}
            >
              {trend.neutral ? (
                <Minus className="w-3 h-3" />
              ) : trend.isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              <span>{trend.value}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
