import type { LogLevel } from './types.ts';

const LEVEL_ALIASES: Readonly<Record<string, LogLevel>> = {
  trace: 'trace',
  verbose: 'trace',
  debug: 'debug',
  dbg: 'debug',
  info: 'info',
  information: 'info',
  informational: 'info',
  notice: 'info',
  warn: 'warn',
  warning: 'warn',
  error: 'error',
  err: 'error',
  severe: 'error',
  fatal: 'fatal',
  critical: 'fatal',
  crit: 'fatal',
  alert: 'fatal',
  emerg: 'fatal',
  emergency: 'fatal',
  panic: 'fatal',
};

// Numeric levels as used by pino and bunyan.
const NUMERIC_LEVELS: Readonly<Record<number, LogLevel>> = {
  10: 'trace',
  20: 'debug',
  30: 'info',
  40: 'warn',
  50: 'error',
  60: 'fatal',
};

/** Turns the many ways loggers spell a level into one of our six levels. */
export function normalizeLevel(value: unknown): LogLevel | null {
  if (typeof value === 'number') {
    return NUMERIC_LEVELS[value] ?? null;
  }
  if (typeof value === 'string') {
    return LEVEL_ALIASES[value.trim().toLowerCase()] ?? null;
  }
  return null;
}
