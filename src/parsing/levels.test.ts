import { normalizeLevel } from './levels.ts';

describe('normalizeLevel', () => {
  it.each([
    ['INFO', 'info'],
    ['info', 'info'],
    ['Information', 'info'],
    ['notice', 'info'],
    ['WARN', 'warn'],
    ['warning', 'warn'],
    ['ERR', 'error'],
    ['Error', 'error'],
    ['severe', 'error'],
    ['FATAL', 'fatal'],
    ['critical', 'fatal'],
    ['crit', 'fatal'],
    ['panic', 'fatal'],
    ['DEBUG', 'debug'],
    ['dbg', 'debug'],
    ['trace', 'trace'],
    ['verbose', 'trace'],
  ])('maps %s to %s', (input, expected) => {
    expect(normalizeLevel(input)).toBe(expected);
  });

  it('maps pino-style numeric levels', () => {
    expect(normalizeLevel(10)).toBe('trace');
    expect(normalizeLevel(20)).toBe('debug');
    expect(normalizeLevel(30)).toBe('info');
    expect(normalizeLevel(40)).toBe('warn');
    expect(normalizeLevel(50)).toBe('error');
    expect(normalizeLevel(60)).toBe('fatal');
  });

  it('returns null for anything it does not recognise', () => {
    expect(normalizeLevel('banana')).toBeNull();
    expect(normalizeLevel('')).toBeNull();
    expect(normalizeLevel(7)).toBeNull();
    expect(normalizeLevel(undefined)).toBeNull();
  });
});
