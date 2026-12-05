import React, { useId } from 'react';

interface DeltaLogoProps {
  subtitle?: string;
  size?: 'sm' | 'md';
}

export const DeltaLogo: React.FC<DeltaLogoProps> = ({
  subtitle = 'Business Intelligence',
  size = 'sm',
}) => {
  const isMd = size === 'md';
  const uid = useId();
  const leftId = `delta-left-${uid}`;
  const rightId = `delta-right-${uid}`;

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${
          isMd ? 'w-10 h-10 rounded-[11px]' : 'w-8.5 h-8.5 rounded-[9px]'
        } relative overflow-hidden bg-gradient-to-b from-slate-800 to-slate-950 dark:from-[#181820] dark:to-[#07070A] border border-slate-700/80 dark:border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_8px_rgba(15,23,42,0.22)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_14px_rgba(0,0,0,0.65)] flex items-center justify-center shrink-0`}
      >
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={isMd ? 'w-5 h-5' : 'w-[18px] h-[18px]'}
        >
          <defs>
            <linearGradient id={leftId} x1="14" y1="4" x2="6" y2="23" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id={rightId} x1="14" y1="4" x2="23" y2="23" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A5B4FC" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          {/* Left faceted prism wing */}
          <path
            d="M14 4.2L5.2 22.2H10.6L14 14.3V4.2Z"
            fill={`url(#${leftId})`}
          />
          {/* Right faceted accent wing */}
          <path
            d="M14 4.2V14.3L17.4 22.2H22.8L14 4.2Z"
            fill={`url(#${rightId})`}
          />
          {/* Precision base cross-bar */}
          <path
            d="M11.6 18.8H16.4L17.6 22.2H10.4L11.6 18.8Z"
            fill="#FFFFFF"
            fillOpacity="0.92"
          />
        </svg>
      </div>

      <div className="min-w-0">
        <div
          className={`font-display font-extrabold tracking-[0.08em] text-slate-900 dark:text-white leading-none flex items-center gap-1.5 ${
            isMd ? 'text-[15.5px]' : 'text-[13.5px]'
          }`}
        >
          <span>DELTA</span>
        </div>
        {subtitle && (
          <div
            className={`text-slate-500 dark:text-zinc-400 font-medium leading-none mt-1.5 truncate ${
              isMd ? 'text-[11px]' : 'text-[10.5px]'
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
