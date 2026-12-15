import { normalizeLevel } from './levels.ts';
import type { ParsedLine } from './types.ts';

const TIMESTAMP_KEYS = ['time', 'timestamp', 'ts', '@timestamp', 'date', 'datetime'];
const LEVEL_KEYS = ['level', 'lvl', 'severity', 'loglevel', 'log.level'];
const MESSAGE_KEYS = ['msg', 'message', '@message', 'text'];

// Anything below this is treated as epoch seconds rather than milliseconds.
const EPOCH_MS_THRESHOLD = 1e11;

/** Parses one line of JSON-lines output (pino, bunyan, winston, zap, Serilog and friends). */
export function parseJsonLine(line: string): ParsedLine | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('{')) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (!isPlainObject(parsed)) return null;

  const rest: Record<string, unknown> = { ...parsed };

  const timestamp = takeFirst(rest, TIMESTAMP_KEYS, toTimestamp);
  const level = takeFirst(rest, LEVEL_KEYS, normalizeLevel);
  const message = takeFirst(rest, MESSAGE_KEYS, (value) => stringify(value)) ?? '';

  const fields: Record<string, string> = {};
  for (const [key, value] of Object.entries(rest)) {
    fields[key] = stringify(value);
  }

  return { timestamp, level, message, fields };
}

/**
 * Finds the first key that is present and converts its value. The key is removed
 * from `source` only when the conversion succeeds, so unusual values stay visible
 * as ordinary fields.
 */
function takeFirst<T>(
  source: Record<string, unknown>,
  keys: readonly string[],
  convert: (value: unknown) => T | null,
): T | null {
  for (const key of keys) {
    if (!(key in source)) continue;
    const converted = convert(source[key]);
    if (converted !== null) {
      // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- removing a known key from a local copy
      delete source[key];
      return converted;
    }
  }
  return null;
}

function toTimestamp(value: unknown): string | null {
  if (typeof value === 'string' && value !== '') return value;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value < EPOCH_MS_THRESHOLD ? value * 1000 : value;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

function stringify(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
