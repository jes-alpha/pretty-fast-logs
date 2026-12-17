import type { LogEntry } from '../parsing/index.ts';

export const EXPORT_FORMATS = ['json', 'csv', 'text'] as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

interface ExportSpec {
  label: string;
  extension: string;
  mimeType: string;
  serialize: (entries: readonly LogEntry[]) => string;
}

export const EXPORTERS: Readonly<Record<ExportFormat, ExportSpec>> = {
  json: { label: 'JSON', extension: 'json', mimeType: 'application/json', serialize: toJson },
  csv: { label: 'CSV', extension: 'csv', mimeType: 'text/csv', serialize: toCsv },
  text: { label: 'Text', extension: 'log', mimeType: 'text/plain', serialize: toText },
};

export function toJson(entries: readonly LogEntry[]): string {
  const rows = entries.map((entry) => ({
    line: entry.line,
    timestamp: entry.timestamp,
    level: entry.level,
    message: entry.message,
    fields: entry.fields,
    ...(entry.continuation.length > 0 && { continuation: entry.continuation }),
    // Say when a line was changed, so an export is never mistaken for the original log.
    ...(entry.fixed && entry.issue?.fix && { fixed: entry.issue.fix.changes }),
  }));
  return `${JSON.stringify(rows, null, 2)}\n`;
}

const CSV_COLUMNS = ['line', 'timestamp', 'level', 'message', 'fields', 'continuation', 'fixed'];

export function toCsv(entries: readonly LogEntry[]): string {
  const rows = entries.map((entry) =>
    [
      String(entry.line),
      entry.timestamp ?? '',
      entry.level ?? '',
      entry.message,
      Object.keys(entry.fields).length > 0 ? JSON.stringify(entry.fields) : '',
      entry.continuation.join('\n'),
      fixNote(entry),
    ]
      .map(csvCell)
      .join(','),
  );
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}

/** One readable line per entry, in a consistent layout whatever the source format. */
export function toText(entries: readonly LogEntry[]): string {
  return entries
    .map((entry) => {
      const fields = Object.entries(entry.fields).map(([key, value]) => `${key}=${value}`);
      const head = [entry.timestamp, entry.level?.toUpperCase().padEnd(5), entry.message, ...fields]
        .filter((part) => part !== null && part !== undefined && part !== '')
        .join(' ');
      const fixed = fixNote(entry);
      return [fixed ? `${head} [fixed: ${fixed}]` : head, ...entry.continuation].join('\n');
    })
    .join('\n')
    .concat('\n');
}

/** The changes behind a fixed line, so an export never passes for the original log. */
function fixNote(entry: LogEntry): string {
  return entry.fixed && entry.issue?.fix ? entry.issue.fix.changes.join('; ') : '';
}

/** Quotes a CSV cell when needed, and defuses values a spreadsheet would run as a formula. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Saves text as a file using a temporary object URL; nothing is sent anywhere. */
export function downloadText(text: string, filename: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
