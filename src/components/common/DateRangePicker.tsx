import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronDown, Check } from 'lucide-react';
import { useFilter } from '../../context/FilterContext.js';
import { DatePreset } from '../../types.js';
import { useGsapPopover } from '../../lib/animations.js';
import { formatDateDDMMYYYY } from '../../lib/utils.js';

const presets: { id: DatePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last_7_days', label: 'Last 7 Days' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_week', label: 'This Week' },
  { id: 'last_week', label: 'Last Week' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'custom', label: 'Custom Range' },
];

export const DateRangePicker: React.FC = () => {
  const { preset, setPreset, startDate, endDate, applyCustomRange } = useFilter();
  const [isOpen, setIsOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [showCustomPanel, setShowCustomPanel] = useState(preset === 'custom');
  const popoverRef = useRef<HTMLDivElement>(null);

  useGsapPopover(popoverRef, isOpen);

  useEffect(() => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
  }, [startDate, endDate, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const activeLabel =
    preset === 'custom' && startDate && endDate
      ? `${formatDateDDMMYYYY(startDate)} → ${formatDateDDMMYYYY(endDate)}`
      : presets.find(p => p.id === preset)?.label || 'Last 30 Days';

  const handleSelectPreset = (selectedId: DatePreset) => {
    if (selectedId === 'custom') {
      setShowCustomPanel(true);
    } else {
      setShowCustomPanel(false);
      setPreset(selectedId);
      setIsOpen(false);
    }
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftStart || !draftEnd) return;
    applyCustomRange(draftStart, draftEnd);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(prev => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-zinc-900 border border-slate-300/90 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 transition-all duration-200 active:scale-[0.98] shadow-2xs cursor-pointer"
      >
        <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="truncate max-w-[205px] sm:max-w-[230px] font-medium">{activeLabel}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ease-out ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Select reporting period"
            className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-[calc(100vw-2rem)] max-w-[320px] rounded-lg bg-white dark:bg-[#131317] border border-slate-200 dark:border-zinc-800 shadow-xl shadow-slate-900/10 dark:shadow-black/60 z-50 overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-zinc-500">
                Reporting Period
              </span>
              {preset === 'custom' && (
                <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                  Custom Active
                </span>
              )}
            </div>

            <div className="p-2.5 grid grid-cols-2 gap-1.5">
              {presets.map(p => {
                const isSelected = p.id === 'custom' ? showCustomPanel || preset === 'custom' : preset === p.id && !showCustomPanel;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md text-left transition-all duration-150 active:scale-[0.98] cursor-pointer ${isSelected
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/80'
                      } ${p.id === 'custom' ? 'col-span-2 mt-0.5 border border-dashed border-slate-300 dark:border-zinc-700/80' : ''}`}
                  >
                    <span>{p.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <AnimatePresence initial={false}>
              {showCustomPanel && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleApplyCustom}
                  className="overflow-hidden border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50"
                >
                  <div className="p-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                          From
                        </label>
                        <input
                          type="date"
                          required
                          value={draftStart}
                          max={draftEnd || undefined}
                          onChange={e => setDraftStart(e.target.value)}
                          className="w-full px-2 py-1.5 text-[11px] font-mono rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all duration-150"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1">
                          To
                        </label>
                        <input
                          type="date"
                          required
                          value={draftEnd}
                          min={draftStart || undefined}
                          onChange={e => setDraftEnd(e.target.value)}
                          className="w-full px-2 py-1.5 text-[11px] font-mono rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all duration-150"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="px-2.5 py-1.5 text-[11px] font-medium rounded-md text-slate-600 dark:text-zinc-400 hover:bg-slate-200/70 dark:hover:bg-zinc-800 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!draftStart || !draftEnd}
                        className="px-3 py-1.5 text-[11px] font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                      >
                        Apply Range
                      </button>
                    </div>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
};
