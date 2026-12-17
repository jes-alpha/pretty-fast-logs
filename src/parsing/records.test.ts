import { applyFix } from './issues.ts';
import { parseLog } from './parseLog.ts';
import { groupRecords } from './records.ts';

describe('groupRecords', () => {
  it('keeps ordinary lines one per record', () => {
    expect(groupRecords(['a', '{"b":1}', 'c'])).toEqual([
      { text: 'a', index: 0 },
      { text: '{"b":1}', index: 1 },
      { text: 'c', index: 2 },
    ]);
  });

  it('joins a JSON object written over several lines', () => {
    const lines = ['{', '  "level": "info",', '  "tags": ["a", "b"]', '}', 'next'];
    expect(groupRecords(lines)).toEqual([
      { text: lines.slice(0, 4).join('\n'), index: 0 },
      { text: 'next', index: 4 },
    ]);
  });

  it('ignores braces inside strings', () => {
    const lines = ['{', '  "msg": "a } b",', '  "n": 1', '}'];
    expect(groupRecords(lines)).toHaveLength(1);
  });

  it('leaves an object that never closes as separate lines', () => {
    expect(groupRecords(['{', '  "a": 1'])).toHaveLength(2);
  });

  it('never swallows unindented log lines between braces', () => {
    const lines = [
      '10:00:00 INFO start',
      '{ dumping config',
      '10:00:01 INFO a',
      '10:00:02 ERROR b',
      '10:00:03 INFO end of dump }',
    ];
    expect(groupRecords(lines)).toHaveLength(5);
  });

  it('does not join indented text that is not JSON', () => {
    expect(groupRecords(['{ config', '  name = x', '}'])).toHaveLength(3);
  });

  it('stays fast on many cut-off JSON lines', () => {
    const lines = Array.from({ length: 20_000 }, (_, i) => `{"a":{"b":${String(i)}`);
    const started = performance.now();
    expect(groupRecords(lines)).toHaveLength(20_000);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it('does not join a broken single line that ends inside a string', () => {
    expect(groupRecords(['{"a":"x', '{"b":1}'])).toHaveLength(2);
  });
});

describe('pretty-printed JSON logs', () => {
  const log = [
    '{',
    '  "time": "2026-03-01T10:15:03.120Z",',
    '  "level": "info",',
    '  "msg": "Server listening",',
    '  "port": 8080',
    '}',
    '{',
    '  "time": "2026-03-01T10:15:04.002Z",',
    '  "level": "error",',
    '  "msg": "Payment declined",',
    '}',
    '{ "level": "info", "msg": "Retrying" }',
  ].join('\n');

  it('parses each object as one JSON entry with its starting line', () => {
    const result = parseLog(log);
    expect(result.format).toBe('json');
    expect(result.entries.map((e) => [e.line, e.level, e.message])).toEqual([
      [1, 'info', 'Server listening'],
      // Broken (trailing comma): shown as written until fixed.
      [7, null, expect.stringContaining('"msg": "Payment declined",')],
      [12, 'info', 'Retrying'],
    ]);
    expect(result.entries[0]?.issue).toBeNull();
  });

  it('flags and offers a fix for a broken multi-line object', () => {
    const entry = parseLog(log).entries[1];
    expect(entry?.issue?.fix?.changes).toEqual(['Removed 1 trailing comma']);
    expect(entry && applyFix(entry).message).toBe('Payment declined');
  });
});
