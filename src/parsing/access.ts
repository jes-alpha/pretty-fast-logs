import type { LogLevel, ParsedLine } from './types.ts';

// Apache/Nginx "common" format, optionally followed by the "combined" referrer and user agent:
// host ident user [time] "request" status bytes "referrer" "user-agent"
const QUOTED = '"((?:[^"\\\\]|\\\\.)*)"';
const ACCESS_LINE = new RegExp(
  `^(\\S+) (\\S+) (\\S+) \\[([^\\]]+)\\] ${QUOTED} (\\d{3}) (\\S+)(?: ${QUOTED} ${QUOTED})?`,
);

/** Parses an Apache or Nginx access log line (common or combined format). */
export function parseAccessLine(line: string): ParsedLine | null {
  const match = ACCESS_LINE.exec(line);
  if (!match) return null;

  const [, client = '', , user, time = '', request = '', status = '', bytes, referrer, userAgent] =
    match;

  const fields: Record<string, string> = { client };
  setIfPresent(fields, 'user', user);

  const parts = request.split(' ');
  const [method, path, protocol] = parts;
  if (parts.length === 3 && method && path && protocol) {
    Object.assign(fields, { method, path, protocol });
  }

  fields.status = status;
  setIfPresent(fields, 'bytes', bytes);
  setIfPresent(fields, 'referrer', referrer);
  setIfPresent(fields, 'userAgent', userAgent);

  const summary = parts.length === 3 ? `${method ?? ''} ${path ?? ''}` : request;

  return {
    timestamp: time,
    level: levelForStatus(Number(status)),
    message: `${summary} → ${status}`,
    fields,
  };
}

function levelForStatus(status: number): LogLevel {
  if (status >= 500) return 'error';
  if (status >= 400) return 'warn';
  return 'info';
}

/** Access logs write "-" for missing values; skip those. */
function setIfPresent(fields: Record<string, string>, key: string, value: string | undefined) {
  if (value !== undefined && value !== '-' && value !== '') {
    fields[key] = value;
  }
}
