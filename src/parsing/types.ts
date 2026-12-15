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

/** One log entry: a parsed line plus any continuation lines (stack traces and the like). */
export interface LogEntry extends ParsedLine {
  id: number;
  /** 1-based line number where the entry starts. */
  line: number;
  format: LogFormat;
  continuation: string[];
  raw: string;
}

export interface ParseResult {
  format: LogFormat;
  entries: LogEntry[];
  lineCount: number;
}
