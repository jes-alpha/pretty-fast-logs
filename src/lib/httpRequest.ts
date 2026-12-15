import type { LogEntry } from '../parsing/index.ts';

export interface HttpRequestInfo {
  method: string;
  url: string;
  status: string | null;
  redirectPath: string | null;
  headers: [name: string, value: string][];
  /** Whether it was read from the message text or from structured fields. */
  source: 'message' | 'fields';
}

const METHODS = 'GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT';
const REQUEST_LINE = new RegExp(`\\b(${METHODS})\\s+(https?://[^\\s,"\\\\]+|/[^\\s,"\\\\]*)`);
const HEADERS_START = /\bheaders\s*[:=]\s*\[/i;
const REDIRECT_PATH = /\bredirect(?:ed)?[ _-]?(?:path|to)\s*[:=]\s*([^\s,"\\]+)/i;
const HEADER_NAME = /^\s*([A-Za-z0-9][A-Za-z0-9_-]*)\s*:\s*/;

/**
 * Recognises an HTTP request in an entry: from access log fields, structured fields such as
 * `method` and `url`, or a message like `POST https://… headers: [host:"…", accept:"…"]`.
 */
export function detectHttpRequest(entry: LogEntry): HttpRequestInfo | null {
  return fromFields(entry) ?? fromMessage(entry.message);
}

function fromFields({ fields }: LogEntry): HttpRequestInfo | null {
  const method = fields.method ?? fields.httpMethod;
  const url = fields.url ?? fields.path ?? fields.uri;
  if (!method || !url || !new RegExp(`^(${METHODS})$`, 'i').test(method)) return null;

  const headers: [string, string][] = [];
  if (fields.userAgent) headers.push(['user-agent', fields.userAgent]);
  if (fields.referrer) headers.push(['referer', fields.referrer]);

  return {
    method: method.toUpperCase(),
    url,
    status: fields.status ?? fields.statusCode ?? null,
    redirectPath: null,
    headers,
    source: 'fields',
  };
}

function fromMessage(message: string): HttpRequestInfo | null {
  const request = REQUEST_LINE.exec(message);
  if (!request) return null;
  const [, method = '', url = ''] = request;

  // "Job will DELETE /var/log/old.log" isn't a request: a bare path needs a headers list too.
  const headers = parseHeaders(message);
  if (!url.startsWith('http') && headers.length === 0) return null;

  return {
    method,
    url,
    status: null,
    redirectPath: REDIRECT_PATH.exec(message)?.[1] ?? null,
    headers,
    source: 'message',
  };
}

/** Reads `headers: [name:"value", name:\"value\", name:value]`. */
export function parseHeaders(message: string): [string, string][] {
  const start = HEADERS_START.exec(message);
  if (!start) return [];

  const headers: [string, string][] = [];
  let rest = message.slice(start.index + start[0].length);

  for (;;) {
    const name = HEADER_NAME.exec(rest);
    if (!name?.[1]) break;
    rest = rest.slice(name[0].length);

    const [value, remaining] = readHeaderValue(rest);
    headers.push([name[1].toLowerCase(), value]);
    rest = remaining.replace(/^\s*,/, '');
    if (/^\s*\]/.test(remaining)) break;
  }
  return headers;
}

/** Reads one value: `"…"`, `\"…\"` (from a JSON-escaped message) or bare text up to `,` or `]`. */
function readHeaderValue(text: string): [value: string, rest: string] {
  if (text.startsWith('\\"')) {
    const end = text.indexOf('\\"', 2);
    if (end !== -1) return [unescape(text.slice(2, end)), text.slice(end + 2)];
  }
  if (text.startsWith('"')) {
    let i = 1;
    while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
    return [unescape(text.slice(1, i)), text.slice(i + 1)];
  }
  const end = text.search(/,\s*[A-Za-z0-9-]+\s*:|\]/);
  return end === -1 ? [text.trim(), ''] : [text.slice(0, end).trim(), text.slice(end)];
}

function unescape(value: string): string {
  return value.replace(/\\(.)/g, '$1');
}
