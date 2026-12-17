import { parseLog } from '../parsing/index.ts';
import { detectHttpRequest, parseHeaders } from './httpRequest.ts';

const first = (text: string) => {
  const entry = parseLog(text).entries[0];
  if (!entry) throw new Error('no entry');
  return entry;
};

describe('detectHttpRequest', () => {
  it('reads a request line, redirect path and headers from a message', () => {
    const entry = first(
      'INFO POST https://api.example.com/v1/users, redirect path: /v1/users/7, headers: [host:"api.example.com", content-type:"application/json", accept:"*/*"]',
    );

    expect(detectHttpRequest(entry)).toEqual({
      method: 'POST',
      url: 'https://api.example.com/v1/users',
      status: null,
      redirectPath: '/v1/users/7',
      headers: [
        ['host', 'api.example.com'],
        ['content-type', 'application/json'],
        ['accept', '*/*'],
      ],
      source: 'message',
    });
  });

  it('reads headers from a JSON-escaped message', () => {
    const entry = first(
      String.raw`{"level":"info","message":"GET https://shop.example.com/cart headers: [host:\"shop.example.com\", user-agent:\"Mozilla/5.0 (X11)\"]"}`,
    );

    expect(detectHttpRequest(entry)?.headers).toEqual([
      ['host', 'shop.example.com'],
      ['user-agent', 'Mozilla/5.0 (X11)'],
    ]);
  });

  it('uses access log fields', () => {
    const entry = first(
      '203.0.113.9 - - [01/Mar/2026:10:15:00 +0000] "GET /cart HTTP/1.1" 404 12 "-" "curl/8.5.0"',
    );

    expect(detectHttpRequest(entry)).toEqual({
      method: 'GET',
      url: '/cart',
      status: '404',
      redirectPath: null,
      headers: [['user-agent', 'curl/8.5.0']],
      source: 'fields',
    });
  });

  it('uses structured method and url fields', () => {
    const entry = first('{"msg":"request","method":"delete","url":"/items/3","statusCode":204}');

    expect(detectHttpRequest(entry)).toMatchObject({
      method: 'DELETE',
      url: '/items/3',
      status: '204',
    });
  });

  it('ignores messages without a request', () => {
    expect(detectHttpRequest(first('INFO Server started'))).toBeNull();
    expect(detectHttpRequest(first('INFO we GET along fine'))).toBeNull();
    expect(detectHttpRequest(first('INFO Job will DELETE /var/log/archive/old.log'))).toBeNull();
  });
});

describe('parseHeaders', () => {
  it('reads bare values and stops at the closing bracket', () => {
    expect(parseHeaders('headers: [content-length:105, x-id:abc] trailing: text')).toEqual([
      ['content-length', '105'],
      ['x-id', 'abc'],
    ]);
  });

  it('returns nothing without a headers list', () => {
    expect(parseHeaders('no headers here')).toEqual([]);
  });
});
