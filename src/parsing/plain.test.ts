import { isContinuationLine, parsePlainLine } from './plain.ts';

describe('parsePlainLine', () => {
  it.each([
    ['2026-03-01 10:15:00 INFO Server started', '2026-03-01 10:15:00', 'info', 'Server started'],
    ['2026-03-01T10:15:00.123Z [ERROR] Boom', '2026-03-01T10:15:00.123Z', 'error', 'Boom'],
    [
      '2026-03-01 10:15:00,123 WARN  com.example.App - Low memory',
      '2026-03-01 10:15:00,123',
      'warn',
      'com.example.App - Low memory',
    ],
    ['[2026-03-01 10:15:00] debug: cache miss', '2026-03-01 10:15:00', 'debug', 'cache miss'],
    [
      '2026-03-01T10:15:00+01:00 fatal - disk gone',
      '2026-03-01T10:15:00+01:00',
      'fatal',
      'disk gone',
    ],
    [
      'Mar  1 10:15:00 web01 sshd[812]: Accepted key',
      'Mar  1 10:15:00',
      null,
      'web01 sshd[812]: Accepted key',
    ],
    ['10:15:00.512 WARNING retrying', '10:15:00.512', 'warn', 'retrying'],
  ])('parses %j', (line, timestamp, level, message) => {
    expect(parsePlainLine(line)).toEqual({ timestamp, level, message, fields: {} });
  });

  it('finds a level even without a timestamp', () => {
    expect(parsePlainLine('ERROR: could not connect')).toEqual({
      timestamp: null,
      level: 'error',
      message: 'could not connect',
      fields: {},
    });
  });

  it('keeps unrecognised lines as a plain message', () => {
    expect(parsePlainLine('hello world')).toEqual({
      timestamp: null,
      level: null,
      message: 'hello world',
      fields: {},
    });
  });

  it('does not treat ordinary words as levels', () => {
    expect(parsePlainLine('Information about the build').level).toBeNull();
    expect(parsePlainLine('error handling was refactored').level).toBeNull();
  });
});

describe('isContinuationLine', () => {
  it.each([
    '    at com.example.App.main(App.java:10)',
    '\tat Object.<anonymous> (index.js:3:9)',
    'Caused by: java.lang.NullPointerException',
    '... 12 more',
    '  File "app.py", line 3, in <module>',
    'java.lang.IllegalStateException: Cart is empty',
    'Traceback (most recent call last):',
  ])('recognises %j', (line) => {
    expect(isContinuationLine(line)).toBe(true);
  });

  it.each(['2026-03-01 10:15:00 INFO ok', 'ERROR bad', 'hello', '', 'Error: not a stack frame'])(
    'rejects %j',
    (line) => {
      expect(isContinuationLine(line)).toBe(false);
    },
  );
});
