import React from 'react';
import { formatINR, formatNumber, formatMultiple, formatDateDDMMYYYY } from '../../lib/utils.js';

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  valueType?: 'inr' | 'number' | 'multiple' | 'mixed';
}

export const CustomChartTooltip: React.FC<CustomChartTooltipProps> = ({
  active,
  payload,
  label,
  valueType = 'inr',
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const formatVal = (entry: any) => {
    const val = entry.value;
    const name = String(entry.name || entry.dataKey || '').toLowerCase();
    if (valueType === 'multiple' || name.includes('roas') || name.includes('multiple')) {
      return formatMultiple(val);
    }
    if (
      valueType === 'number' ||
      name.includes('lead') ||
      name.includes('reg') ||
      name.includes('depositor')
    ) {
      return formatNumber(val);
    }
    return formatINR(val);
  };

  return (
    <div className="rounded-md border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-3 py-2 shadow-lg shadow-slate-900/10 dark:shadow-black/60 min-w-[165px]">
      {label && (
        <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 pb-1.5 mb-1.5 border-b border-slate-100 dark:border-zinc-800 font-mono">
          {/^\d{4}-\d{2}-\d{2}/.test(label) ? formatDateDDMMYYYY(label) : label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: entry.color || entry.fill || '#4F46E5' }}
              />
              <span className="text-slate-600 dark:text-zinc-300 font-medium">
                {entry.name}
              </span>
            </div>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatVal(entry)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
