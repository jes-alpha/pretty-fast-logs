import type { LogLevel, ParsedLine } from './types.ts';

// RFC 5424: <PRI>1 TIMESTAMP HOST APP PROCID MSGID [STRUCTURED-DATA] MSG
const RFC5424 = /^<(\d{1,3})>1 (\S+) (\S+) (\S+) (\S+) (\S+) (-|(?:\[[^\]]*\])+)(?: (.*))?$/;

// RFC 3164 / classic BSD syslog: [<PRI>]Mmm dd hh:mm:ss HOST APP[PID]: MSG
const RFC3164 =
  /^(?:<(\d{1,3})>)?([A-Z][a-z]{2} [ \d]\d \d{2}:\d{2}:\d{2}) (\S+) ([^\s:[]+)(?:\[(\d+)\])?: ?(.*)$/;

const FACILITIES = [
  'kern', 'user', 'mail', 'daemon', 'auth', 'syslog', 'lpr', 'news',
  'uucp', 'cron', 'authpriv', 'ftp', 'ntp', 'security', 'console', 'clock',
  'local0', 'local1', 'local2', 'local3', 'local4', 'local5', 'local6', 'local7',
]; // prettier-ignore

// Index is the syslog severity: emergency, alert, critical, error, warning, notice, info, debug.
const SEVERITY_LEVELS: readonly LogLevel[] = [
  'fatal', 'fatal', 'fatal', 'error', 'warn', 'info', 'info', 'debug',
]; // prettier-ignore

const MAX_PRIORITY = 191;
const NIL = '-';

/** Parses an RFC 5424 or RFC 3164 (BSD) syslog line. */
export function parseSyslogLine(line: string): ParsedLine | null {
  return parseRfc5424(line) ?? parseRfc3164(line);
}

function parseRfc5424(line: string): ParsedLine | null {
  const match = RFC5424.exec(line);
  if (!match) return null;

  const [, pri = '', timestamp = '', host, app, pid, msgid, , message = ''] = match;
  const priority = decodePriority(pri);
  if (!priority) return null;

  const fields: Record<string, string> = {};
  setIfPresent(fields, 'host', host);
  setIfPresent(fields, 'app', app);
  setIfPresent(fields, 'pid', pid);
  setIfPresent(fields, 'msgid', msgid);
  fields.facility = priority.facility;

  return {
    timestamp: timestamp === NIL ? null : timestamp,
    level: priority.level,
    message: message.replace(/^\uFEFF/, ''),
    fields,
  };
}

function parseRfc3164(line: string): ParsedLine | null {
  const match = RFC3164.exec(line);
  if (!match) return null;

  const [, pri, timestamp = '', host, app, pid, message = ''] = match;
  const priority = pri === undefined ? null : decodePriority(pri);
  if (pri !== undefined && !priority) return null;

  const fields: Record<string, string> = {};
  setIfPresent(fields, 'host', host);
  setIfPresent(fields, 'app', app);
  setIfPresent(fields, 'pid', pid);
  if (priority) fields.facility = priority.facility;

  return { timestamp, level: priority?.level ?? null, message, fields };
}

/** PRI = facility * 8 + severity. */
function decodePriority(pri: string): { facility: string; level: LogLevel } | null {
  const value = Number(pri);
  if (!Number.isInteger(value) || value > MAX_PRIORITY) return null;

  const facility = FACILITIES[value >> 3];
  const level = SEVERITY_LEVELS[value & 7];
  return facility && level ? { facility, level } : null;
}

function setIfPresent(fields: Record<string, string>, key: string, value: string | undefined) {
  if (value !== undefined && value !== NIL) {
    fields[key] = value;
  }
}
