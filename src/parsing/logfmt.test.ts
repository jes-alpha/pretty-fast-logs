import { parseLogfmtLine, tokenizeLogfmt } from './logfmt.ts';

describe('tokenizeLogfmt', () => {
  it('splits plain and quoted pairs', () => {
    expect(tokenizeLogfmt('a=1 b="two words" c=')).toEqual([
      ['a', '1'],
      ['b', 'two words'],
      ['c', ''],
    ]);
  });

  it('handles escaped quotes inside quoted values', () => {
    expect(tokenizeLogfmt('msg="say \\"hi\\"" x=1')).toEqual([
      ['msg', 'say "hi"'],
      ['x', '1'],
    ]);
  });

  it('treats a bare key as a boolean flag', () => {
    expect(tokenizeLogfmt('debug a=1')).toEqual([
      ['debug', 'true'],
      ['a', '1'],
    ]);
  });
});

describe('parseLogfmtLine', () => {
  it('extracts timestamp, level and message', () => {
    const line =
      'time=2026-03-01T10:15:00Z level=warn msg="disk almost full" disk=/dev/sda1 used=91%';

    expect(parseLogfmtLine(line)).toEqual({
      timestamp: '2026-03-01T10:15:00Z',
      level: 'warn',
      message: 'disk almost full',
      fields: { disk: '/dev/sda1', used: '91%' },
    });
  });

  it('accepts short key names', () => {
    expect(parseLogfmtLine('ts=2026-03-01T10:15:00Z lvl=ERROR message=boom')).toMatchObject({
      timestamp: '2026-03-01T10:15:00Z',
      level: 'error',
      message: 'boom',
    });
  });

  it('rejects text that only happens to contain an equals sign', () => {
    expect(parseLogfmtLine('Setting x=1 because the cache was cold')).toBeNull();
    expect(parseLogfmtLine('plain text')).toBeNull();
    expect(parseLogfmtLine('')).toBeNull();
  });

  it('needs at least two pairs', () => {
    expect(parseLogfmtLine('a=1')).toBeNull();
    expect(parseLogfmtLine('a=1 b=2')).not.toBeNull();
  });

  it('refuses a line whose quote never closes, instead of guessing where it ends', () => {
    expect(parseLogfmtLine('level=warn msg="disk almost full user=2')).toBeNull();
  });
});
