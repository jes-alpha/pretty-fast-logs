import { STRUCTURED_PARSERS, detectFormat } from './detect.ts';
import { findIssue } from './issues.ts';
import { isContinuationLine, parsePlainLine } from './plain.ts';
import { groupRecords } from './records.ts';
import type { LogEntry, LogFormat, ParsedLine, ParseResult } from './types.ts';

export interface ParseOptions {
  /** Skip detection and parse as this format. */
  format?: LogFormat;
}

/** Splits raw log text into entries. Pure and synchronous: the worker calls this. */
export function parseLog(text: string, options: ParseOptions = {}): ParseResult {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();

  const records = groupRecords(lines);
  const format = options.format ?? detectFormat(records.map((record) => record.text));
  const parseStructured = format === 'plain' ? null : STRUCTURED_PARSERS[format];
  const entries: LogEntry[] = [];

  records.forEach(({ text: line, index }) => {
    if (line.trim() === '') return;

    const structured = parseStructured?.(line);
    if (structured) {
      entries.push(createEntry(entries.length, index, format, line, structured));
      return;
    }

    const previous = entries.at(-1);
    if (previous && isContinuationLine(line)) {
      previous.continuation.push(line);
      previous.raw += `\n${line}`;
      return;
    }

    entries.push(createEntry(entries.length, index, 'plain', line, parsePlainLine(line)));
  });

  // After continuation lines are attached, so the checks see each entry whole.
  for (const entry of entries) entry.issue = findIssue(entry, format);

  return { format, entries, lineCount: lines.length };
}

function createEntry(
  id: number,
  index: number,
  format: LogFormat,
  raw: string,
  parsed: ParsedLine,
): LogEntry {
  return {
    id,
    line: index + 1,
    format,
    raw,
    continuation: [],
    issue: null,
    fixed: false,
    ...parsed,
  };
}
