import type { Language } from '../types';
import { localizeDigits } from '../i18n/translations';

export function getCurrentYear(date = new Date()): number {
  return date.getFullYear();
}

export function getNextYear(date = new Date()): number {
  return date.getFullYear() + 1;
}

export function getFinancialYearLabel(date = new Date()): string {
  const y = date.getFullYear();
  const m = date.getMonth(); // 0-indexed: Jan=0 .. Mar=2, Apr=3 .. Dec=11
  const fyStart = m >= 3 ? y : y - 1;
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, '0');
  return `FY ${fyStart}-${fyEndShort}`;
}

export function getNextFinancialYearLabel(date = new Date()): string {
  const y = date.getFullYear() + 1;
  const m = date.getMonth();
  const fyStart = m >= 3 ? y : y - 1;
  const fyEndShort = String((fyStart + 1) % 100).padStart(2, '0');
  return `FY ${fyStart}-${fyEndShort}`;
}

export function getHorizonRange(yearsAhead: number, date = new Date()): string {
  const start = date.getFullYear();
  return `${start}–${start + yearsAhead}`;
}

export function formatIstDateTime(lang: Language, date = new Date()): string {
  try {
    const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    return new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return localizeDigits(date.toLocaleString('en-IN'), lang);
  }
}

export function formatIstDateShort(lang: Language, date = new Date()): string {
  try {
    const locale = lang === 'bn' ? 'bn-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    return new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return localizeDigits(date.toDateString(), lang);
  }
}

export function formatSyncCountdown(sec: number, lang: Language): string {
  const safeSec = Math.max(0, Math.round(sec));
  if (safeSec >= 60) {
    const mins = Math.ceil(safeSec / 60);
    const label = lang === 'bn' ? `${mins} মি.` : lang === 'hi' ? `${mins} मि.` : `${mins}m`;
    return localizeDigits(label, lang);
  }
  const label = lang === 'bn' ? `${safeSec} সে.` : lang === 'hi' ? `${safeSec} से.` : `${safeSec}s`;
  return localizeDigits(label, lang);
}

