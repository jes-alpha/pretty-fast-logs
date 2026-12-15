import { LOG_LEVELS, type LogEntry, type LogLevel } from '../parsing/index.ts';

/** Entries with no detectable level are filtered under this key. */
export const NO_LEVEL = 'none';

export type LevelKey = LogLevel | typeof NO_LEVEL;

export const LEVEL_KEYS: readonly LevelKey[] = [...LOG_LEVELS, NO_LEVEL];

export interface SearchOptions {
  query: string;
  regex: boolean;
  caseSensitive: boolean;
}

export type SearchPattern = { ok: true; pattern: RegExp | null } | { ok: false; error: string };

/**
 * Turns the search box into a global RegExp (for highlighting as well as matching).
 * An empty query gives `null`, meaning "match everything".
 */
export function buildSearchPattern({ query, regex, caseSensitive }: SearchOptions): SearchPattern {
  if (query === '') return { ok: true, pattern: null };

  const source = regex ? query : escapeRegExp(query);
  const flags = caseSensitive ? 'g' : 'gi';
  try {
    return { ok: true, pattern: new RegExp(source, flags) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid pattern' };
  }
}

export function levelKey(entry: LogEntry): LevelKey {
  return entry.level ?? NO_LEVEL;
}

/** Keeps entries whose level is enabled and whose raw text matches the pattern. */
export function filterEntries(
  entries: readonly LogEntry[],
  levels: ReadonlySet<LevelKey>,
  pattern: RegExp | null,
): LogEntry[] {
  return entries.filter((entry) => {
    if (!levels.has(levelKey(entry))) return false;
    if (!pattern) return true;
    // Global regexes remember where they stopped; reset so each entry is tested from the start.
    pattern.lastIndex = 0;
    return pattern.test(entry.raw);
  });
}

export function countLevels(entries: readonly LogEntry[]): Record<LevelKey, number> {
  const counts = Object.fromEntries(LEVEL_KEYS.map((key) => [key, 0])) as Record<LevelKey, number>;
  for (const entry of entries) counts[levelKey(entry)]++;
  return counts;
}

export interface TextSegment {
  text: string;
  match: boolean;
}

/** Splits text into matching and non-matching runs, for highlighting. */
export function splitByMatches(text: string, pattern: RegExp | null): TextSegment[] {
  if (!pattern || text === '') return [{ text, match: false }];

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const [matched] = match;
    if (matched === '') continue; // patterns like /a*/ can match nothing
    if (match.index > cursor)
      segments.push({ text: text.slice(cursor, match.index), match: false });
    segments.push({ text: matched, match: true });
    cursor = match.index + matched.length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
