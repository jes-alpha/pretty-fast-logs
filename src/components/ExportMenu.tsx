import { EXPORTERS, EXPORT_FORMATS, downloadText, type ExportFormat } from '../lib/export.ts';
import type { LogEntry } from '../parsing/index.ts';

interface ExportMenuProps {
  entries: readonly LogEntry[];
}

export function ExportMenu({ entries }: ExportMenuProps) {
  function exportAs(format: ExportFormat) {
    const { serialize, extension, mimeType } = EXPORTERS[format];
    downloadText(serialize(entries), `logs.${extension}`, mimeType);
  }

  return (
    <div className="flex items-center gap-1 text-sm" role="group" aria-label="Export">
      <span className="text-slate-500">Export</span>
      {EXPORT_FORMATS.map((format) => (
        <button
          key={format}
          type="button"
          disabled={entries.length === 0}
          onClick={() => {
            exportAs(format);
          }}
          className="rounded border border-slate-300 px-2 py-0.5 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {EXPORTERS[format].label}
        </button>
      ))}
    </div>
  );
}
