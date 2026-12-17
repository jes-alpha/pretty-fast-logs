import { repairJson } from './repairJson.ts';

/** One logical record: usually one line, or a JSON object written over several lines. */
export interface LogRecord {
  text: string;
  /** 0-based index of the record's first line. */
  index: number;
}

// Past these, an unclosed "{" is a stray brace, not a pretty-printed object.
const MAX_RECORD_LINES = 1_000;
const MAX_RECORD_LENGTH = 1_000_000;
// Lines inside a pretty-printed object are indented, or close it.
const INSIDE_OBJECT = /^(?:\s|[}\]])/;

/**
 * Groups lines into records. A line that opens a JSON object without closing it (outside any
 * string) is joined with the lines that follow, up to the line where the braces balance again:
 * that is how pretty-printed JSON logs look. Every following line must look like the inside of
 * pretty-printed JSON (indented, or a closing brace), and the result must be JSON or repairable
 * JSON, so real log lines are never swallowed. Everything else stays one record per line.
 */
export function groupRecords(lines: readonly string[]): LogRecord[] {
  const records: LogRecord[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const end = line.trimStart().startsWith('{') ? findObjectEnd(lines, index) : -1;
    const text = end === -1 ? '' : lines.slice(index, end + 1).join('\n');
    if (end === -1 || !looksLikeJson(text)) {
      records.push({ text: line, index });
      index++;
    } else {
      records.push({ text, index });
      index = end + 1;
    }
  }
  return records;
}

/** Index of the line where the object opened on `start` closes, or -1 if it isn't multi-line. */
function findObjectEnd(lines: readonly string[], start: number): number {
  const scanner = new BraceScanner();
  scanner.scan(lines[start] ?? '');
  // Balanced on its own line, or ends inside a string (a broken line): not a multi-line object.
  if (scanner.depth <= 0 || scanner.inString) return -1;

  let length = 0;
  const last = Math.min(lines.length - 1, start + MAX_RECORD_LINES);
  for (let i = start + 1; i <= last; i++) {
    const line = lines[i] ?? '';
    // Stop at the first line that isn't part of an object body: linear time, nothing swallowed.
    if (!INSIDE_OBJECT.test(line)) return -1;
    length += line.length;
    if (length > MAX_RECORD_LENGTH) return -1;
    scanner.scan(line);
    if (scanner.depth < 0) return -1;
    if (scanner.depth === 0) return i;
  }
  return -1;
}

function looksLikeJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return repairJson(text) !== null;
  }
}

class BraceScanner {
  depth = 0;
  inString = false;

  scan(line: string) {
    // A JSON string can't span lines: each line starts outside one.
    this.inString = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (this.inString) {
        if (char === '\\') i++;
        else if (char === '"') this.inString = false;
      } else if (char === '"') {
        this.inString = true;
      } else if (char === '{' || char === '[') {
        this.depth++;
      } else if (char === '}' || char === ']') {
        this.depth--;
      }
    }
  }
}
