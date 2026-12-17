import { WarningIcon } from './icons.tsx';

interface IssueBarProps {
  flagged: number;
  fixable: number;
  fixed: number;
  onlyIssues: boolean;
  onToggleOnlyIssues: () => void;
  /** Where "Next" landed, e.g. line 42, "3 of 7"; null before the first jump. */
  position: { line: number; label: string } | null;
  onNext: () => void;
  onFixAll: () => void;
  onUndoAll: () => void;
  autoFix: boolean;
  onToggleAutoFix: () => void;
}

const button =
  'rounded border border-amber-300 px-2 py-0.5 text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950/50';

/** Everything about the flagged lines in one row: counts, filter, jump, fix all, auto-fix. */
export function IssueBar(props: IssueBarProps) {
  const { flagged, fixable, fixed, onlyIssues, position, autoFix } = props;

  return (
    <div
      role="group"
      aria-label="Lines that need a look"
      className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/25 dark:text-amber-100"
    >
      <WarningIcon className="size-3.5 text-amber-700 dark:text-amber-400" />
      <span className="font-medium">
        {flagged === 1 ? '1 line needs a look' : `${flagged.toLocaleString()} lines need a look`}
        {fixable > 0 && `, ${fixable.toLocaleString()} fixable`}
        {fixed > 0 && ` (${fixed.toLocaleString()} fixed)`}
      </span>
      <span className="ml-auto flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={onlyIssues}
          onClick={props.onToggleOnlyIssues}
          className={`${button} ${onlyIssues ? 'bg-amber-200 dark:bg-amber-900/70' : ''}`}
        >
          Only these
        </button>
        <button
          type="button"
          onClick={props.onNext}
          aria-label="Next line that needs a look"
          title="Next line that needs a look"
          className={button}
        >
          Next ↓{position && <span className="ml-1 tabular-nums opacity-80">{position.label}</span>}
        </button>
        {/* Says where the jump landed, for screen readers (focus stays on the button). */}
        <span role="status" className="sr-only">
          {position ? `Line ${String(position.line)}, ${position.label}` : ''}
        </span>
        {fixable > 0 && (
          <>
            <button
              type="button"
              onClick={props.onFixAll}
              disabled={fixed === fixable}
              className={button}
            >
              Fix all
            </button>
            <button
              type="button"
              onClick={props.onUndoAll}
              disabled={fixed === 0}
              className={button}
            >
              Undo all
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={autoFix}
              aria-label="Auto-fix"
              onClick={props.onToggleAutoFix}
              title="Fix every new log automatically. Fixed lines stay marked and can be undone. Remembered on this device."
              className={`rounded border px-2 py-0.5 ${
                autoFix
                  ? 'border-sky-500 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200'
                  : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              Auto-fix {autoFix ? 'on' : 'off'}
            </button>
          </>
        )}
      </span>
    </div>
  );
}
