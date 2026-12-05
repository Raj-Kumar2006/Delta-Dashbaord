import React from 'react';

interface SectionHeaderProps {
  title: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title }) => {
  return (
    <div data-animate="text" className="flex items-center gap-3 min-w-0">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] leading-snug text-slate-700 dark:text-zinc-300">
        {title}
      </span>
      <div className="flex-1 min-w-[24px] h-px bg-gradient-to-r from-slate-300/90 dark:from-white/[0.12] via-slate-200/50 dark:via-white/[0.04] to-transparent" />
    </div>
  );
};

