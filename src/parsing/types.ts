export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export const LOG_FORMATS = ['json', 'logfmt', 'access', 'syslog', 'plain'] as const;

export type LogFormat = (typeof LOG_FORMATS)[number];

/** What a single-line parser extracts from one line of text. */
export interface ParsedLine {
  timestamp: string | null;
  level: LogLevel | null;
  message: string;
  fields: Record<string, string>;
}

/** A suggested repair for a line. Never applied silently: the UI shows it and lets people choose. */
export interface LineFix {
  /** What the fix changes, in plain words, one item per change. */
  changes: string[];
  /** The text after the fix, for showing next to the original. */
  text: string;
  format: LogFormat;
  parsed: ParsedLine;
  continuation: string[];
}

export type LineIssueKind =
  'json' | 'embedded-json' | 'quote' | 'ansi' | 'syslog' | 'access' | 'spring' | 'orphan';

/** Something wrong with a line that people should know about, and the fix if one is safe. */
export interface LineIssue {
  kind: LineIssueKind;
  /** Short summary, e.g. "Broken JSON". */
  title: string;
  /** Why there is no fix, or extra context. */
  note: string | null;
  fix: LineFix | null;
}

/** One log entry: a parsed line plus any continuation lines (stack traces and the like). */
export interface LogEntry extends ParsedLine {
  id: number;
  /** 1-based line number where the entry starts. */
  line: number;
  format: LogFormat;
  continuation: string[];
  /** The original text, always untouched, even when a fix is shown. */
  raw: string;
  issue: LineIssue | null;
  /** True when this entry shows `issue.fix` rather than the original parse. */
  fixed: boolean;
}

export interface ParseResult {
  format: LogFormat;
  entries: LogEntry[];
  lineCount: number;
}
