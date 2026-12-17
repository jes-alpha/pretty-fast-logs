import { applyFix, parseLog } from '../parsing/index.ts';
import { toCsv, toJson, toText } from './export.ts';

const entries = parseLog(
  [
    '{"time":"2026-03-01T10:15:00Z","level":"error","msg":"failed, again","code":"E42"}',
    '{"time":"2026-03-01T10:15:01Z","level":"info","msg":"=SUM(A1)"}',
  ].join('\n'),
).entries;

const withStack = parseLog('2026-03-01 10:15:00 ERROR Boom\n    at x (a.js:1:1)').entries;

describe('toJson', () => {
  it('exports the parsed fields', () => {
    expect(JSON.parse(toJson(entries))).toEqual([
      {
        line: 1,
        timestamp: '2026-03-01T10:15:00Z',
        level: 'error',
        message: 'failed, again',
        fields: { code: 'E42' },
      },
      {
        line: 2,
        timestamp: '2026-03-01T10:15:01Z',
        level: 'info',
        message: '=SUM(A1)',
        fields: {},
      },
    ]);
  });

  it('includes stack traces when there are any', () => {
    expect(JSON.parse(toJson(withStack))).toMatchObject([
      { continuation: ['    at x (a.js:1:1)'] },
    ]);
  });
});

describe('toCsv', () => {
  it('writes a header and quotes cells that need it', () => {
    const lines = toCsv(entries).split('\r\n');
    expect(lines[0]).toBe('line,timestamp,level,message,fields,continuation,fixed');
    expect(lines[1]).toBe('1,2026-03-01T10:15:00Z,error,"failed, again","{""code"":""E42""}",,');
  });

  it('stops spreadsheets from running values as formulas', () => {
    expect(toCsv(entries).split('\r\n')[2]).toBe("2,2026-03-01T10:15:01Z,info,'=SUM(A1),,,");
  });
});

describe('fixed lines', () => {
  it('are marked in every export format', () => {
    const [entry] = parseLog('{"a":1}\n{"a":2}\n{"level":"info","msg":"x",}').entries.slice(2);
    if (!entry) throw new Error('no entry');
    const fixed = applyFix(entry);
    expect(toCsv([fixed])).toContain('Removed 1 trailing comma');
    expect(toText([fixed])).toContain('[fixed: Removed 1 trailing comma]');
    expect(toJson([fixed])).toContain('"fixed"');
  });
});

describe('toText', () => {
  it('writes one aligned line per entry, followed by any stack trace', () => {
    expect(toText([...entries, ...withStack])).toBe(
      [
        '2026-03-01T10:15:00Z ERROR failed, again code=E42',
        '2026-03-01T10:15:01Z INFO  =SUM(A1)',
        '2026-03-01 10:15:00 ERROR Boom',
        '    at x (a.js:1:1)',
        '',
      ].join('\n'),
    );
  });
});
