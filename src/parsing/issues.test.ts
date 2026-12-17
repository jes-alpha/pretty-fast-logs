import { applyFix } from './issues.ts';
import { parseLog } from './parseLog.ts';
import type { LogEntry } from './types.ts';

function entryAt(text: string, index = 0): LogEntry {
  const entry = parseLog(text).entries[index];
  if (!entry) throw new Error(`no entry ${String(index)}`);
  return entry;
}

const GOOD_JSON = '{"level":"info","msg":"ok"}';
const BROKEN_JSON =
  '{"time":"2026-03-01T10:15:04.002Z","level":"info","msg":"GET /api/orders",status":200,"durationMs":18,"requestId":"req_7f3a"}';

describe('findIssue', () => {
  it('leaves good lines alone', () => {
    const entries = parseLog([GOOD_JSON, GOOD_JSON].join('\n')).entries;
    expect(entries.map((entry) => entry.issue)).toEqual([null, null]);
  });

  describe('broken JSON lines', () => {
    const text = [GOOD_JSON, BROKEN_JSON, GOOD_JSON].join('\n');

    it('flags the line and keeps the original parse (no silent fix)', () => {
      const entry = entryAt(text, 1);
      expect(entry.format).toBe('plain');
      expect(entry.fixed).toBe(false);
      expect(entry.message).toBe(BROKEN_JSON);
      expect(entry.issue?.title).toBe('Broken JSON');
      expect(entry.issue?.fix?.changes).toEqual([
        'Added the missing opening quote of key "status"',
      ]);
    });

    it('applies the fix only when asked', () => {
      const fixed = applyFix(entryAt(text, 1));
      expect(fixed).toMatchObject({
        format: 'json',
        fixed: true,
        level: 'info',
        message: 'GET /api/orders',
        timestamp: '2026-03-01T10:15:04.002Z',
        fields: { status: '200', durationMs: '18', requestId: 'req_7f3a' },
        raw: BROKEN_JSON,
      });
    });

    it('flags lines it cannot repair, without a fix', () => {
      const entry = entryAt([GOOD_JSON, '{"a" 1}', GOOD_JSON].join('\n'), 1);
      expect(entry.issue).toMatchObject({ title: 'Broken JSON', fix: null });
      expect(entry.issue?.note).toMatch(/too damaged/i);
    });

    it('does not flag ordinary text lines in a JSON log', () => {
      const entry = entryAt([GOOD_JSON, 'Server started', GOOD_JSON].join('\n'), 1);
      expect(entry.issue).toBeNull();
    });
  });

  it('offers to close an unclosed quote in logfmt', () => {
    const good = 'level=info msg="ok" user=1';
    const entry = entryAt([good, good, 'level=warn msg="disk almost full user=2'].join('\n'), 2);
    expect(entry.issue?.title).toBe('Unclosed quote');
    expect(applyFix(entry)).toMatchObject({
      format: 'logfmt',
      level: 'warn',
      message: 'disk almost full user=2',
    });
  });

  describe('access logs', () => {
    const good =
      '203.0.113.7 - - [01/Mar/2026:10:15:04 +0000] "GET /a HTTP/1.1" 200 512 "-" "curl/8.0"';

    it('offers to close a cut-off user agent', () => {
      const cut =
        '203.0.113.7 - - [01/Mar/2026:10:15:05 +0000] "GET /b HTTP/1.1" 200 64 "-" "Mozilla/5.0 (X11';
      const entry = entryAt([good, good, cut].join('\n'), 2);
      expect(entry.format).toBe('access');
      expect(entry.fields.userAgent).toBeUndefined();
      expect(entry.issue?.title).toBe('Cut-off user agent');
      expect(applyFix(entry).fields.userAgent).toBe('Mozilla/5.0 (X11');
    });

    it('flags a line cut off before the status code', () => {
      const cut = '203.0.113.7 - - [01/Mar/2026:10:15:05 +0000] "GET /b HTT';
      const entry = entryAt([good, good, cut].join('\n'), 2);
      expect(entry.issue).toMatchObject({ title: 'Incomplete access log line', fix: null });
    });
  });

  it('explains syslog lines with an out-of-range priority', () => {
    const good = '<34>1 2026-03-01T10:15:04Z host app 42 ID1 - started';
    const entry = entryAt(
      [good, good, '<999>1 2026-03-01T10:15:05Z host app 42 ID1 - x'].join('\n'),
      2,
    );
    expect(entry.issue?.title).toBe('Not valid syslog');
    expect(entry.issue?.note).toContain('<999>');
  });

  it('offers to repair broken JSON inside a message', () => {
    const entry = entryAt(
      '2026-03-01 10:15:04 INFO Saved order {"id": 7, "total": 12.5,} for user',
    );
    expect(entry.issue?.title).toBe('Broken JSON in the message');
    expect(entry.issue?.fix?.changes).toEqual([
      'Removed 1 trailing comma',
      'Rewrote the repaired JSON in compact form',
    ]);
    expect(applyFix(entry).message).toBe('Saved order {"id":7,"total":12.5} for user');
    expect(entry.issue?.fix?.text).toBe(
      '2026-03-01 10:15:04 INFO Saved order {"id":7,"total":12.5} for user',
    );
  });

  it('lists each kind of change once, even for several broken objects', () => {
    const entry = entryAt('INFO got {"a": 1,} and {"b": 2,}');
    expect(entry.issue?.fix?.changes).toEqual([
      'Removed 1 trailing comma',
      'Rewrote the repaired JSON in compact form',
    ]);
  });

  it('does not flag Node, Python or Go object output in messages', () => {
    expect(entryAt("INFO user { id: 7, name: 'bob' }").issue).toBeNull();
    expect(entryAt("INFO user {'id': 7}").issue).toBeNull();
    expect(entryAt('INFO user {ID:7 Name:bob}').issue).toBeNull();
  });

  it('does not flag an empty object line in a JSON log', () => {
    expect(entryAt([GOOD_JSON, '{}', GOOD_JSON].join('\n'), 1).issue).toBeNull();
  });

  it('never throws on cut-off or hostile input', () => {
    expect(() => parseLog(`${GOOD_JSON}\n{"path":"C:\\`)).not.toThrow();
    expect(() => parseLog(`${GOOD_JSON}\n${'{"a":'.repeat(30_000)}`)).not.toThrow();
    expect(() => parseLog(`INFO x {"path":"C:\\`)).not.toThrow();
  });

  it('ignores valid JSON and non-JSON braces in messages', () => {
    expect(entryAt('INFO Loaded {"id": 7} and {userId=7} and {}').issue).toBeNull();
  });

  it('offers to strip terminal colour codes and re-reads the level', () => {
    const entry = entryAt('2026-03-01 10:15:04 \u001b[32mINFO\u001b[0m Started');
    expect(entry.level).toBeNull();
    expect(entry.issue?.title).toBe('Terminal colour codes');
    expect(applyFix(entry)).toMatchObject({ level: 'info', message: 'Started' });
  });

  it('explains a Spring Boot header that is cut off', () => {
    const entry = entryAt('2026-03-01 10:15:04.002  INFO 18420 --- [main] com.example.App');
    expect(entry.issue?.title).toBe('Incomplete Spring Boot line');
    expect(entry.issue?.fix).toBeNull();
  });

  it('explains a stack trace at the very start of the log', () => {
    const entry = entryAt(
      '    at com.example.App.run(App.java:10)\n    at com.example.App.main(App.java:5)',
    );
    expect(entry.issue?.title).toBe('Stack trace without its log line');
  });
});
