import type { LogEntry } from '../parsing/index.ts';
import { EntryDetails } from './EntryDetails.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { LevelBadge } from './LevelBadge.tsx';
import { IssueChip } from './IssueNotice.tsx';
import { LEVEL_ROW_CLASSES } from './levelStyles.ts';

interface LogRowProps {
  entry: LogEntry;
  expanded: boolean;
  onToggle: (entry: LogEntry) => void;
  /** Width of the timestamp column in characters, or 0 to hide it. */
  timestampWidth: number;
  /** Width of the line number column in characters. */
  lineNumberWidth: number;
}

export function LogRow({
  entry,
  expanded,
  onToggle,
  timestampWidth,
  lineNumberWidth,
}: LogRowProps) {
  const { highlight } = useEntryDisplay();
  const fieldPreview = Object.entries(entry.fields)
    .map(([key, value]) => `${key}=${value}`)
    .join(' ');

  return (
    <div
      className={`border-b border-slate-100 dark:border-slate-900 ${entry.level ? LEVEL_ROW_CLASSES[entry.level] : ''}`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          onToggle(entry);
        }}
        className="flex w-full items-start gap-3 px-3 py-0.5 text-left leading-6 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none dark:hover:bg-slate-900 dark:focus-visible:bg-slate-900"
      >
        <span
          className="shrink-0 text-right text-slate-500 tabular-nums select-none"
          style={{ width: `${Math.max(lineNumberWidth, 3)}ch` }}
        >
          {entry.line}
        </span>
        {timestampWidth > 0 && (
          <span
            className="shrink-0 truncate text-slate-500"
            style={{ width: `${timestampWidth}ch` }}
          >
            {entry.timestamp}
          </span>
        )}
        <span className="shrink-0 pt-0.5">
          <LevelBadge level={entry.level} />
        </span>
        {entry.issue && <IssueChip fixed={entry.fixed} />}
        <span
          className={`min-w-0 flex-1 ${expanded ? 'break-words whitespace-pre-wrap' : 'truncate'}`}
        >
          {entry.message ? (
            <Highlight text={entry.message} pattern={highlight} />
          ) : (
            <span className="text-slate-500 italic">(no message)</span>
          )}
          {fieldPreview && (
            <span className="ml-3 text-slate-500">
              <Highlight text={fieldPreview} pattern={highlight} />
            </span>
          )}
        </span>
        {entry.continuation.length > 0 && (
          <span className="shrink-0 rounded bg-slate-200 px-1.5 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            +{entry.continuation.length} lines
          </span>
        )}
      </button>
      {expanded && <EntryDetails entry={entry} />}
    </div>
  );
}
