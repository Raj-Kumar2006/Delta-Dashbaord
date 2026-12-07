import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format Indian Rupee currency
export function formatINR(amount: number | null | undefined, compact = false, decimals?: number): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '—';
  }

  if (compact && Math.abs(amount) >= 100000) {
    if (Math.abs(amount) >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amount / 100000).toFixed(2)} L`;
  }

  const fractionDigits =
    decimals !== undefined ? decimals : Math.abs(amount % 1) > 1e-6 ? 2 : 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

// Format per-unit acquisition costs (CPL, CPR, CPD) with exact 2 decimals matching Google Sheets
export function formatUnitCostINR(amount: number | null | undefined): string {
  return formatINR(amount, false, 2);
}

// Format standard number
export function formatNumber(val: number | null | undefined): string {
  if (val === null || val === undefined || isNaN(val)) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN').format(val);
}

// Format percentage
export function formatPercent(val: number | null | undefined): string {
  if (val === null || val === undefined || isNaN(val)) {
    return '—';
  }
  return `${val.toFixed(1)}%`;
}

// Format ratio / multiple
export function formatMultiple(val: number | null | undefined): string {
  if (val === null || val === undefined || isNaN(val)) {
    return '—';
  }
  return `${val.toFixed(2)}x`;
}

// Format YYYY-MM-DD or ISO timestamp to DD/MM/YYYY
export function formatDateDDMMYYYY(value: string | null | undefined): string {
  if (!value) return '—';
  const trimmed = String(value).trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return trimmed;
}

// Format ISO timestamp to DD/MM/YYYY, HH:MM AM/PM (IST)
export function formatDateTimeDDMMYYYY(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(parsed);
}

// Clean INR axis ticks across ₹0, ₹500, ₹5.5k, ₹1.5L, ₹2Cr
export function formatAxisINR(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '₹0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10_000_000) {
    return `${sign}₹${Number((abs / 10_000_000).toFixed(1))}Cr`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${Number((abs / 100_000).toFixed(1))}L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${Number((abs / 1_000).toFixed(1))}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

// Keep small non-zero bars (e.g. ₹7 vs ₹24,000) visible so grouped bar pairs stay centered over their tick
export function nonZeroMinBarSize(value: number | undefined | null): number {
  return typeof value === 'number' && value > 0 ? 6 : 0;
}
