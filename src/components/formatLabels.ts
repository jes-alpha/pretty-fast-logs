import type { LogFormat, ParseResult } from '../parsing/index.ts';

export const FORMAT_LABELS: Readonly<Record<LogFormat, string>> = {
  json: 'JSON lines',
  logfmt: 'logfmt',
  access: 'Access log',
  syslog: 'Syslog',
  plain: 'Plain text',
};

/** The detected format, named more specifically where we can (plain text from Java loggers). */
export function formatLabel({ format, entries }: ParseResult): string {
  if (format === 'plain' && entries.length > 0) {
    const withLogger = entries.filter((entry) => entry.fields.logger !== undefined).length;
    if (withLogger / entries.length >= 0.5) return 'Java / Spring';
  }
  return FORMAT_LABELS[format];
}
