import type { LogLevel } from '../parsing/index.ts';

export const LEVEL_BADGE_CLASSES: Readonly<Record<LogLevel, string>> = {
  trace: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  debug: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  info: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  warn: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  error: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  fatal: 'bg-fuchsia-600 text-white dark:bg-fuchsia-700',
};

/** A tint for whole rows, so serious entries stand out while scrolling. */
export const LEVEL_ROW_CLASSES: Readonly<Record<LogLevel, string>> = {
  trace: '',
  debug: '',
  info: '',
  warn: 'bg-amber-50/60 dark:bg-amber-950/20',
  error: 'bg-red-50/70 dark:bg-red-950/25',
  fatal: 'bg-fuchsia-50 dark:bg-fuchsia-950/30',
};
