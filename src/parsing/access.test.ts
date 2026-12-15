import { parseAccessLine } from './access.ts';

describe('parseAccessLine', () => {
  it('parses the combined log format', () => {
    const line =
      '203.0.113.9 - - [01/Mar/2026:10:15:00 +0000] "GET /api/orders?page=2 HTTP/1.1" 200 1534 "https://example.com/" "Mozilla/5.0"';

    expect(parseAccessLine(line)).toEqual({
      timestamp: '01/Mar/2026:10:15:00 +0000',
      level: 'info',
      message: 'GET /api/orders?page=2 → 200',
      fields: {
        client: '203.0.113.9',
        method: 'GET',
        path: '/api/orders?page=2',
        protocol: 'HTTP/1.1',
        status: '200',
        bytes: '1534',
        referrer: 'https://example.com/',
        userAgent: 'Mozilla/5.0',
      },
    });
  });

  it('parses the common log format and keeps the remote user', () => {
    const line = '198.51.100.4 - alice [01/Mar/2026:10:15:00 +0000] "POST /login HTTP/1.1" 302 -';

    expect(parseAccessLine(line)).toEqual({
      timestamp: '01/Mar/2026:10:15:00 +0000',
      level: 'info',
      message: 'POST /login → 302',
      fields: {
        client: '198.51.100.4',
        user: 'alice',
        method: 'POST',
        path: '/login',
        protocol: 'HTTP/1.1',
        status: '302',
      },
    });
  });

  it('derives the level from the status code', () => {
    const at = (status: number) =>
      parseAccessLine(`192.0.2.1 - - [01/Mar/2026:10:15:00 +0000] "GET / HTTP/1.1" ${status} 0`)
        ?.level;

    expect(at(204)).toBe('info');
    expect(at(404)).toBe('warn');
    expect(at(503)).toBe('error');
  });

  it('copes with malformed request lines', () => {
    const line = '192.0.2.1 - - [01/Mar/2026:10:15:00 +0000] "-" 400 0';

    expect(parseAccessLine(line)).toMatchObject({ message: '- → 400', level: 'warn' });
  });

  it('rejects other lines', () => {
    expect(parseAccessLine('2026-03-01 10:15:00 INFO started')).toBeNull();
    expect(parseAccessLine('')).toBeNull();
  });
});
