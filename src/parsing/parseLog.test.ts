import { parseLog } from './parseLog.ts';

describe('parseLog', () => {
  it('returns an empty result for empty input', () => {
    expect(parseLog('')).toEqual({ format: 'plain', entries: [], lineCount: 0 });
  });

  it('numbers entries and records their starting line', () => {
    const result = parseLog('{"msg":"a"}\n\n{"msg":"b"}\r\n');

    expect(result.format).toBe('json');
    expect(result.lineCount).toBe(3);
    expect(result.entries.map((e) => [e.id, e.line, e.message])).toEqual([
      [0, 1, 'a'],
      [1, 3, 'b'],
    ]);
  });

  it('attaches stack trace lines to the entry above them', () => {
    const text = [
      '2026-03-01 10:15:00 ERROR Unhandled exception',
      '    at handler (server.js:10:5)',
      '    at process (server.js:3:1)',
      '2026-03-01 10:15:01 INFO Recovered',
    ].join('\n');

    const [first, second] = parseLog(text).entries;

    expect(first?.continuation).toEqual([
      '    at handler (server.js:10:5)',
      '    at process (server.js:3:1)',
    ]);
    expect(first?.raw).toBe(text.split('\n').slice(0, 3).join('\n'));
    expect(second?.message).toBe('Recovered');
  });

  it('falls back to plain parsing for lines that do not match the detected format', () => {
    const text = '{"level":"info","msg":"a"}\n{"level":"info","msg":"b"}\nWARN something odd';
    const entries = parseLog(text).entries;

    expect(entries[2]).toMatchObject({ format: 'plain', level: 'warn', message: 'something odd' });
  });

  it('can be forced to a specific format', () => {
    const result = parseLog('a=1 b=2', { format: 'plain' });

    expect(result.format).toBe('plain');
    expect(result.entries[0]?.message).toBe('a=1 b=2');
  });

  it('keeps a leading indented line as its own entry', () => {
    const entries = parseLog('    at nowhere\nINFO ok').entries;

    expect(entries).toHaveLength(2);
    expect(entries[0]?.message).toBe('at nowhere');
  });
});

describe('parseLog with a Spring Boot log', () => {
  // Regression: this log was reported as "The parser stopped unexpectedly".
  it('parses every entry and keeps the stack trace with its error', async () => {
    const { default: text } = await import('../test/fixtures/spring-boot.log?raw');
    const { format, entries } = parseLog(text);

    expect(format).toBe('plain');
    expect(entries).toHaveLength(8);
    expect(entries.map((e) => e.level)).toEqual([
      'info',
      'debug',
      'info',
      'info',
      'warn',
      'error',
      'trace',
      'info',
    ]);
    expect(entries[5]?.continuation).toHaveLength(12);
    expect(entries[5]?.continuation[0]).toMatch(/^java\.lang\.IllegalStateException/);
  });
});
