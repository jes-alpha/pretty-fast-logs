import { parseSyslogLine } from './syslog.ts';

describe('parseSyslogLine', () => {
  it('parses RFC 5424 messages', () => {
    const line =
      '<165>1 2026-03-01T10:15:00.003Z web01 billing 4123 ID47 - Invoice created for order 42';

    expect(parseSyslogLine(line)).toEqual({
      timestamp: '2026-03-01T10:15:00.003Z',
      level: 'info',
      message: 'Invoice created for order 42',
      fields: { host: 'web01', app: 'billing', pid: '4123', msgid: 'ID47', facility: 'local4' },
    });
  });

  it('parses RFC 3164 messages with a priority', () => {
    expect(parseSyslogLine('<11>Mar  1 10:15:00 web01 cron[77]: job failed')).toEqual({
      timestamp: 'Mar  1 10:15:00',
      level: 'error',
      message: 'job failed',
      fields: { host: 'web01', app: 'cron', pid: '77', facility: 'user' },
    });
  });

  it('parses classic /var/log/syslog lines without a priority', () => {
    expect(parseSyslogLine('Mar 12 08:01:59 db02 kernel: Out of memory')).toEqual({
      timestamp: 'Mar 12 08:01:59',
      level: null,
      message: 'Out of memory',
      fields: { host: 'db02', app: 'kernel' },
    });
  });

  it('maps severities to levels', () => {
    const at = (pri: number) => parseSyslogLine(`<${pri}>Mar  1 10:15:00 h app: x`)?.level;

    expect(at(8)).toBe('fatal'); // emergency
    expect(at(10)).toBe('fatal'); // critical
    expect(at(11)).toBe('error');
    expect(at(12)).toBe('warn');
    expect(at(13)).toBe('info'); // notice
    expect(at(14)).toBe('info');
    expect(at(15)).toBe('debug');
  });

  it('omits nil values in RFC 5424', () => {
    expect(parseSyslogLine('<14>1 2026-03-01T10:15:00Z - - - - - hello')).toEqual({
      timestamp: '2026-03-01T10:15:00Z',
      level: 'info',
      message: 'hello',
      fields: { facility: 'user' },
    });
  });

  it('rejects other lines', () => {
    expect(parseSyslogLine('2026-03-01 10:15:00 INFO started')).toBeNull();
    expect(parseSyslogLine('hello')).toBeNull();
  });
});
