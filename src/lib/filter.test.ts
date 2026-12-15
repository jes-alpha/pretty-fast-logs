import { parseLog } from '../parsing/index.ts';
import {
  LEVEL_KEYS,
  buildSearchPattern,
  countLevels,
  filterEntries,
  splitByMatches,
  type LevelKey,
} from './filter.ts';

const entries = parseLog(
  [
    '2026-03-01 10:15:00 INFO Server started on port 8080',
    '2026-03-01 10:15:01 WARN Slow query (1450 ms)',
    '2026-03-01 10:15:02 ERROR Payment failed',
    '    at charge (payments.js:12:3)',
    'no level here',
  ].join('\n'),
).entries;

const ALL_LEVELS = new Set<LevelKey>(LEVEL_KEYS);

function pattern(query: string, regex = false, caseSensitive = false) {
  const result = buildSearchPattern({ query, regex, caseSensitive });
  if (!result.ok) throw new Error(result.error);
  return result.pattern;
}

describe('buildSearchPattern', () => {
  it('returns no pattern for an empty query', () => {
    expect(pattern('')).toBeNull();
  });

  it('treats plain text literally', () => {
    expect(pattern('(1450 ms)')?.test('Slow query (1450 ms)')).toBe(true);
  });

  it('supports regular expressions', () => {
    expect(pattern('port \\d+', true)?.test('port 8080')).toBe(true);
  });

  it('reports invalid regular expressions', () => {
    expect(buildSearchPattern({ query: '(', regex: true, caseSensitive: false }).ok).toBe(false);
  });
});

describe('filterEntries', () => {
  it('keeps everything with no query and all levels', () => {
    expect(filterEntries(entries, ALL_LEVELS, null)).toHaveLength(4);
  });

  it('filters by level, including entries without one', () => {
    const result = filterEntries(entries, new Set<LevelKey>(['error', 'none']), null);
    expect(result.map((e) => e.message)).toEqual(['Payment failed', 'no level here']);
  });

  it('searches the whole entry, including stack traces', () => {
    expect(filterEntries(entries, ALL_LEVELS, pattern('payments.js'))).toHaveLength(1);
  });

  it('is case-insensitive unless asked otherwise', () => {
    expect(filterEntries(entries, ALL_LEVELS, pattern('payment'))).toHaveLength(1);
    expect(filterEntries(entries, ALL_LEVELS, pattern('PAYMENT', false, true))).toHaveLength(0);
  });

  it('gives the same answer when a global pattern is reused', () => {
    const p = pattern('e');
    expect(filterEntries(entries, ALL_LEVELS, p)).toHaveLength(4);
    expect(filterEntries(entries, ALL_LEVELS, p)).toHaveLength(4);
  });
});

describe('countLevels', () => {
  it('counts entries per level', () => {
    expect(countLevels(entries)).toEqual({
      trace: 0,
      debug: 0,
      info: 1,
      warn: 1,
      error: 1,
      fatal: 0,
      none: 1,
    });
  });
});

describe('splitByMatches', () => {
  it('splits text around matches', () => {
    expect(splitByMatches('one two one', pattern('one'))).toEqual([
      { text: 'one', match: true },
      { text: ' two ', match: false },
      { text: 'one', match: true },
    ]);
  });

  it('returns the text untouched without a pattern', () => {
    expect(splitByMatches('abc', null)).toEqual([{ text: 'abc', match: false }]);
  });

  it('ignores empty matches', () => {
    expect(splitByMatches('abc', pattern('x*', true))).toEqual([{ text: 'abc', match: false }]);
  });
});
