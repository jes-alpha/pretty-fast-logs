import { detectFormat } from './detect.ts';

describe('detectFormat', () => {
  it('detects JSON lines', () => {
    expect(detectFormat(['{"msg":"a"}', '{"msg":"b"}', 'stray text'])).toBe('json');
  });

  it('detects logfmt', () => {
    expect(detectFormat(['level=info msg=a', 'level=warn msg=b'])).toBe('logfmt');
  });

  it('detects access logs', () => {
    const line = '192.0.2.1 - - [01/Mar/2026:10:15:00 +0000] "GET / HTTP/1.1" 200 5';
    expect(detectFormat([line, line])).toBe('access');
  });

  it('detects syslog', () => {
    expect(detectFormat(['<14>Mar  1 10:15:00 h app: a', 'Mar  1 10:15:01 h app: b'])).toBe(
      'syslog',
    );
  });

  it('falls back to plain text', () => {
    expect(detectFormat(['2026-03-01 10:15:00 INFO a', 'just words'])).toBe('plain');
    expect(detectFormat([])).toBe('plain');
  });

  it('needs a clear majority before picking a structured format', () => {
    expect(detectFormat(['{"msg":"a"}', 'b', 'c', 'd'])).toBe('plain');
  });

  it('ignores blank lines', () => {
    expect(detectFormat(['', '{"msg":"a"}', '   ', '{"msg":"b"}'])).toBe('json');
  });
});
