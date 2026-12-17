import { parseAccessLine } from './access.ts';
import { STRUCTURED_PARSERS } from './detect.ts';
import { parseJsonLine } from './json.ts';
import { parseLogfmtLine } from './logfmt.ts';
import { isContinuationLine, parsePlainLine } from './plain.ts';
import { repairJson, repairJsonPrefix } from './repairJson.ts';
import type { LineFix, LineIssue, LogEntry, LogFormat, ParsedLine } from './types.ts';

// eslint-disable-next-line no-control-regex -- matching terminal escape codes is the point
const ANSI_CODE = /\u001b\[[\d;?]*[A-Za-z]/g;
// "{" followed by a double-quoted key: something that meant to be JSON. Node's util.inspect,
// Python dicts and Go structs ({ id: 7 }, {'id': 7}, {ID:7}) are normal output, not broken JSON.
const JSON_START = /\{\s*"/g;
// Re-reading from every "{" could get slow on pathological messages.
const MAX_JSON_ATTEMPTS = 20;
const ACCESS_START = /^\S+ \S+ \S+ \[[^\]]+\] "/;
const SYSLOG_PRIORITY = /^<(\d+)>/;
const SPRING_HEADER_START = /^\d+\s+---\s+\[/;
// Very long messages (minified dumps) aren't worth scanning.
const MAX_MESSAGE_SCAN = 100_000;

const CLOSE_QUOTE = 'Closed the quote left open at the end of the line';

/**
 * Looks for problems in an entry: text that tried to be one format and failed, broken JSON in
 * the message, terminal colour codes. Returns the issue, with a fix only when the fix is safe
 * to describe exactly. The fix is a suggestion; nothing here changes the entry.
 */
export function findIssue(entry: LogEntry, detected: LogFormat): LineIssue | null {
  const line = recordText(entry);
  return (
    ansiIssue(entry, line, detected) ??
    formatIssue(entry, line, detected) ??
    unclosedAccessQuote(entry, line) ??
    embeddedJsonIssue(entry) ??
    springHeaderIssue(entry) ??
    orphanIssue(entry, line)
  );
}

/** The entry as it reads with its fix applied. */
export function applyFix(entry: LogEntry): LogEntry {
  const fix = entry.issue?.fix;
  if (!fix) return entry;
  return {
    ...entry,
    ...fix.parsed,
    format: fix.format,
    continuation: fix.continuation,
    fixed: true,
  };
}

function ansiIssue(entry: LogEntry, line: string, detected: LogFormat): LineIssue | null {
  if (!entry.raw.includes('\u001b')) return null;

  const count = entry.raw.match(ANSI_CODE)?.length ?? 0;
  if (count === 0) return null;

  const clean = line.replace(ANSI_CODE, '');
  const { format, parsed } = parseAs(clean, detected);
  const continuation = entry.continuation.map((text) => text.replace(ANSI_CODE, ''));
  return {
    kind: 'ansi',
    title: 'Terminal colour codes',
    note: 'The log was saved with colour codes, which hide the level and clutter the text.',
    fix: {
      changes: [`Removed ${count} colour code${count === 1 ? '' : 's'}`],
      text: [clean, ...continuation].join('\n'),
      format,
      parsed,
      continuation,
    },
  };
}

/** Lines that fell back to plain text in a structured log, but clearly tried to be that format. */
function formatIssue(entry: LogEntry, line: string, detected: LogFormat): LineIssue | null {
  if (entry.format !== 'plain' || detected === 'plain') return null;

  switch (detected) {
    case 'json':
      return brokenJsonLine(entry, line);
    case 'logfmt':
      return unclosedLogfmtQuote(entry, line);
    case 'access':
      return ACCESS_START.test(line)
        ? {
            kind: 'access',
            title: 'Incomplete access log line',
            note: 'The line stops before the status code and size, so there is nothing safe to fill in. It is shown as plain text.',
            fix: null,
          }
        : null;
    case 'syslog':
      return syslogIssue(line);
  }
}

function brokenJsonLine(entry: LogEntry, line: string): LineIssue | null {
  if (!line.trim().startsWith('{') || isValidJson(line)) return null;

  const repair = repairJson(line);
  const parsed = repair && parseJsonLine(repair.text);
  if (!repair || !parsed) {
    return {
      kind: 'json',
      title: 'Broken JSON',
      note: 'Too damaged to repair safely, so it is shown as plain text.',
      fix: null,
    };
  }
  return {
    kind: 'json',
    title: 'Broken JSON',
    note: null,
    fix: fixFrom(repair.changes, repair.text, 'json', parsed, entry),
  };
}

function unclosedLogfmtQuote(entry: LogEntry, line: string): LineIssue | null {
  if (!hasUnclosedQuote(line)) return null;
  const parsed = parseLogfmtLine(`${line}"`);
  if (!parsed) return null;
  return {
    kind: 'quote',
    title: 'Unclosed quote',
    note: 'A quoted value never closes, so it runs to the end of the line.',
    fix: fixFrom([CLOSE_QUOTE], `${line}"`, 'logfmt', parsed, entry),
  };
}

/** The access log pattern stops matching at a cut-off user agent, quietly dropping it. */
function unclosedAccessQuote(entry: LogEntry, line: string): LineIssue | null {
  if (entry.format !== 'access' || !hasUnclosedQuote(line)) return null;
  const parsed = parseAccessLine(`${line}"`);
  if (!parsed) return null;
  return {
    kind: 'quote',
    title: 'Cut-off user agent',
    note: 'The last quoted value never closes, so it was left out.',
    fix: fixFrom([CLOSE_QUOTE], `${line}"`, 'access', parsed, entry),
  };
}

function syslogIssue(line: string): LineIssue | null {
  const priority = SYSLOG_PRIORITY.exec(line)?.[1];
  if (priority === undefined) return null;
  const outOfRange = Number(priority) > 191;
  return {
    kind: 'syslog',
    title: 'Not valid syslog',
    note: outOfRange
      ? `Priority <${priority}> is out of range (0 to 191), so the facility and severity can't be read.`
      : "It starts like syslog but doesn't follow RFC 5424 or RFC 3164, so it is shown as plain text.",
    fix: null,
  };
}

/** JSON objects inside a message that aren't valid JSON, e.g. `Payload: {'id': 7,}`. */
function embeddedJsonIssue(entry: LogEntry): LineIssue | null {
  const message = entry.message;
  if (!message.includes('{') || message.length > MAX_MESSAGE_SCAN) return null;

  const changes = new Set<string>();
  const replacements: [original: string, repaired: string][] = [];
  let fixed = '';
  let copiedUpTo = 0;
  let attempts = 0;

  JSON_START.lastIndex = 0;
  for (let match = JSON_START.exec(message); match; match = JSON_START.exec(message)) {
    if (++attempts > MAX_JSON_ATTEMPTS) break;
    const start = match.index;
    const result = repairJsonPrefix(message.slice(start));
    if (!result) continue;

    const end = start + result.length;
    if (result.repair.changes.length > 0) {
      fixed += message.slice(copiedUpTo, start) + result.repair.text;
      replacements.push([message.slice(start, end), result.repair.text]);
      copiedUpTo = end;
      for (const change of result.repair.changes) changes.add(change);
    }
    JSON_START.lastIndex = end;
  }
  if (changes.size === 0) return null;
  changes.add('Rewrote the repaired JSON in compact form');

  fixed += message.slice(copiedUpTo);
  // The whole line with the same replacements, so "Compare with original" lines up.
  let fixedLine = recordText(entry);
  for (const [original, repaired] of replacements) {
    fixedLine = fixedLine.replace(original, () => repaired);
  }
  // In a JSON line the message is escaped inside the raw text; fall back to the message itself.
  if (fixedLine === recordText(entry)) fixedLine = fixed;
  const parsed: ParsedLine = {
    timestamp: entry.timestamp,
    level: entry.level,
    message: fixed,
    fields: entry.fields,
  };
  return {
    kind: 'embedded-json',
    title: 'Broken JSON in the message',
    note: null,
    fix: fixFrom([...changes], fixedLine, entry.format, parsed, entry),
  };
}

function springHeaderIssue(entry: LogEntry): LineIssue | null {
  if (entry.format !== 'plain' || 'pid' in entry.fields) return null;
  if (!SPRING_HEADER_START.test(entry.message)) return null;
  return {
    kind: 'spring',
    title: 'Incomplete Spring Boot line',
    note: 'The header is cut off or changed (no " : " before the message), so the thread and logger can\'t be split out safely.',
    fix: null,
  };
}

/** A stack trace at the very start: the log begins part-way through an error. */
function orphanIssue(entry: LogEntry, line: string): LineIssue | null {
  if (entry.id !== 0 || !isContinuationLine(line)) return null;
  return {
    kind: 'orphan',
    title: 'Stack trace without its log line',
    note: 'The log seems to start part-way through an error, so these lines have no entry to belong to. Nothing to fix.',
    fix: null,
  };
}

function fixFrom(
  changes: string[],
  text: string,
  format: LogFormat,
  parsed: ParsedLine,
  entry: LogEntry,
): LineFix {
  const fullText = [text, ...entry.continuation].join('\n');
  return { changes, text: fullText, format, parsed, continuation: entry.continuation };
}

function isValidJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

function parseAs(line: string, detected: LogFormat): { format: LogFormat; parsed: ParsedLine } {
  const structured = detected === 'plain' ? null : STRUCTURED_PARSERS[detected](line);
  return structured
    ? { format: detected, parsed: structured }
    : { format: 'plain', parsed: parsePlainLine(line) };
}

/** An odd number of unescaped double quotes. */
function hasUnclosedQuote(line: string): boolean {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\') i++;
    else if (line[i] === '"') count++;
  }
  return count % 2 === 1;
}

/** The entry's own text, without continuation lines (it can span lines for multi-line JSON). */
function recordText(entry: LogEntry): string {
  if (entry.continuation.length === 0) return entry.raw;
  const tail = entry.continuation.join('\n').length + 1;
  return entry.raw.slice(0, entry.raw.length - tail);
}
