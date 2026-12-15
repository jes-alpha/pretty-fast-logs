import { extractJavaSource } from './javaSource.ts';
import { normalizeLevel } from './levels.ts';
import type { ParsedLine } from './types.ts';

const ISO_LIKE = String.raw`\d{4}[-/]\d{2}[-/]\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?`;
const SYSLOG_DATE = String.raw`[A-Z][a-z]{2} [ \d]\d \d{2}:\d{2}:\d{2}`;
const TIME_ONLY = String.raw`\d{2}:\d{2}:\d{2}(?:[.,]\d+)?`;

const LEADING_TIMESTAMP = new RegExp(
  String.raw`^\[?(${ISO_LIKE}|${SYSLOG_DATE}|${TIME_ONLY})\]?\s*`,
);

// A level word, optionally wrapped in [] or (), followed by ":", " - ", whitespace or the end.
const LEADING_WORD = /^(?:\[([A-Za-z]+)\]|\(([A-Za-z]+)\)|([A-Za-z]+))(:\s*|\s+-\s+|\s+|$)/;

const CONTINUATION = new RegExp(
  [
    String.raw`^\s+\S`, // indented: stack frames, wrapped output
    String.raw`^Caused by:`,
    String.raw`^\.\.\. \d+ (?:more|common frames omitted)`,
    String.raw`^Traceback \(most recent call last\)`,
    // A qualified exception name such as java.lang.IllegalStateException: ...
    String.raw`^(?:[a-z_$][\w$]*\.)+[A-Z][\w$]*(?:Exception|Error|Throwable)\b`,
  ].join('|'),
);

/**
 * Parses free-form text logs: an optional leading timestamp, an optional level, then the message.
 * Always succeeds, so it doubles as the fallback for lines no other parser understands.
 */
export function parsePlainLine(line: string): ParsedLine {
  let rest = line.trim();

  let timestamp: string | null = null;
  const timestampMatch = LEADING_TIMESTAMP.exec(rest);
  if (timestampMatch?.[1]) {
    timestamp = timestampMatch[1];
    rest = rest.slice(timestampMatch[0].length);
  }

  let level: ParsedLine['level'] = null;
  const wordMatch = LEADING_WORD.exec(rest);
  if (wordMatch) {
    const [whole, bracketed, parenthesised, bareWord, separator = ''] = wordMatch;
    const word = bracketed ?? parenthesised ?? bareWord ?? '';
    const candidate = normalizeLevel(word);

    // Without strong signals, "Error handling was refactored" is prose, not a level.
    const looksLikeLevel =
      bareWord === undefined ||
      separator.startsWith(':') ||
      word === word.toUpperCase() ||
      timestamp !== null;

    if (candidate && looksLikeLevel) {
      level = candidate;
      rest = rest.slice(whole.length);
    }
  }

  const source = extractJavaSource(rest.trim());
  if (source) {
    return {
      timestamp,
      level: level ?? source.level,
      message: source.message.trim(),
      fields: source.fields,
    };
  }

  return { timestamp, level, message: rest.trim(), fields: {} };
}

/** Lines such as stack frames that belong to the entry above them. */
export function isContinuationLine(line: string): boolean {
  return CONTINUATION.test(line);
}
