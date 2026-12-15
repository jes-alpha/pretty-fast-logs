import { parseJsonLine } from './json.ts';

describe('parseJsonLine', () => {
  it('extracts the common fields from a structured log line', () => {
    const line =
      '{"time":"2026-03-01T10:15:00Z","level":"error","msg":"payment failed","orderId":42}';

    expect(parseJsonLine(line)).toEqual({
      timestamp: '2026-03-01T10:15:00Z',
      level: 'error',
      message: 'payment failed',
      fields: { orderId: '42' },
    });
  });

  it('understands alternative key names', () => {
    const line = '{"@timestamp":"2026-03-01T10:15:00Z","severity":"WARNING","message":"slow"}';

    expect(parseJsonLine(line)).toMatchObject({
      timestamp: '2026-03-01T10:15:00Z',
      level: 'warn',
      message: 'slow',
    });
  });

  it('converts numeric pino levels and epoch-millisecond timestamps', () => {
    const line = '{"level":30,"time":1772360100000,"msg":"server started","port":8080}';

    expect(parseJsonLine(line)).toEqual({
      timestamp: '2026-03-01T10:15:00.000Z',
      level: 'info',
      message: 'server started',
      fields: { port: '8080' },
    });
  });

  it('treats small numeric timestamps as epoch seconds', () => {
    expect(parseJsonLine('{"ts":1772360100,"msg":"tick"}')?.timestamp).toBe(
      '2026-03-01T10:15:00.000Z',
    );
  });

  it('stringifies nested values so they can be displayed', () => {
    const line = '{"msg":"request","user":{"id":7,"role":"admin"},"tags":["a","b"],"ok":true}';

    expect(parseJsonLine(line)?.fields).toEqual({
      user: '{"id":7,"role":"admin"}',
      tags: '["a","b"]',
      ok: 'true',
    });
  });

  it('keeps a log with no message key readable', () => {
    expect(parseJsonLine('{"event":"login"}')).toEqual({
      timestamp: null,
      level: null,
      message: '',
      fields: { event: 'login' },
    });
  });

  it('rejects lines that are not JSON objects', () => {
    expect(parseJsonLine('plain text')).toBeNull();
    expect(parseJsonLine('{"broken": ')).toBeNull();
    expect(parseJsonLine('[1, 2, 3]')).toBeNull();
    expect(parseJsonLine('"just a string"')).toBeNull();
  });

  it('ignores surrounding whitespace', () => {
    expect(parseJsonLine('   {"msg":"hi"}  ')?.message).toBe('hi');
  });
});
