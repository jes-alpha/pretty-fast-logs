import { useMemo, useState } from 'react';
import { diffChars, type DiffSegment } from '../lib/charDiff.ts';
import type { LineFix, LineIssue, LogEntry } from '../parsing/index.ts';
import { CopyButton } from './CopyButton.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { WarningIcon, WrenchIcon } from './icons.tsx';

const box = 'space-y-1.5 rounded border px-2.5 py-2 font-sans text-xs';
const linkButton = 'underline underline-offset-2 hover:no-underline';

/**
 * Says what is wrong with a line and, when a safe fix exists, offers it. Once fixed, it says
 * so and lists every change, with the original one click away. Fixes are never silent.
 */
export function IssueNotice({
  entry,
  dismissible = false,
}: {
  entry: LogEntry;
  /** Cards can hide the "Fixed" note behind the header pill. */
  dismissible?: boolean;
}) {
  const { hiddenNotes } = useEntryDisplay();
  const issue = entry.issue;
  if (!issue) return null;
  if (entry.fixed && issue.fix) {
    if (dismissible && hiddenNotes.has(entry.id)) return null;
    return <FixedNotice entry={entry} issue={issue} fix={issue.fix} dismissible={dismissible} />;
  }
  return <OpenNotice entry={entry} issue={issue} />;
}

function OpenNotice({ entry, issue }: { entry: LogEntry; issue: LineIssue }) {
  const { setFixed } = useEntryDisplay();
  const fix = issue.fix;

  return (
    <div
      role="note"
      aria-label={`Problem on line ${String(entry.line)}`}
      className={`${box} border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-100`}
    >
      <p className="flex items-start gap-1.5">
        <WarningIcon className="mt-px size-3.5 text-amber-700 dark:text-amber-400" />
        <span>
          <strong className="font-semibold">{issue.title}.</strong>{' '}
          {issue.note ?? 'Shown as it is until you fix it.'}
        </span>
      </p>
      {fix ? (
        <div className="flex flex-wrap items-end justify-between gap-2 pl-5">
          <ChangeList label="Suggested fix" changes={fix.changes} />
          <button
            type="button"
            onClick={() => {
              setFixed(entry.id, true);
            }}
            className="rounded bg-amber-700 px-2 py-0.5 font-medium text-white hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          >
            Fix this line
          </button>
        </div>
      ) : (
        <p className="pl-5 text-amber-800 dark:text-amber-300/90">
          No safe fix, so nothing is changed.
        </p>
      )}
    </div>
  );
}

function FixedNotice({
  entry,
  issue,
  fix,
  dismissible,
}: {
  entry: LogEntry;
  issue: LineIssue;
  fix: LineFix;
  dismissible: boolean;
}) {
  const { setFixed, autoFix, toggleNote } = useEntryDisplay();
  const [showOriginal, setShowOriginal] = useState(false);

  return (
    <div
      role="note"
      aria-label={`Fixed line ${String(entry.line)}`}
      className={`${box} border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100`}
    >
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <p className="flex items-start gap-1.5">
          <WrenchIcon className="mt-px size-3.5 text-sky-700 dark:text-sky-400" />
          <span>
            <strong className="font-semibold">{autoFix ? 'Auto-fixed' : 'Fixed'}:</strong>{' '}
            {issue.title.charAt(0).toLowerCase() + issue.title.slice(1)}. The original text is kept.
          </span>
        </p>
        <span className="ml-auto flex gap-3">
          <button
            type="button"
            aria-expanded={showOriginal}
            onClick={() => {
              setShowOriginal((value) => !value);
            }}
            className={linkButton}
          >
            {showOriginal ? 'Hide original' : 'Compare with original'}
          </button>
          <button
            type="button"
            onClick={() => {
              setFixed(entry.id, false);
            }}
            className={linkButton}
          >
            Undo fix
          </button>
          <CopyButton text={fix.text} label="Copy fixed text" />
          {dismissible && (
            <button
              type="button"
              aria-label="Dismiss this note"
              title="Dismiss. The Fixed pill in the header brings it back."
              onClick={() => {
                toggleNote(entry.id);
              }}
              className="-my-0.5 rounded px-1 leading-none hover:bg-sky-100 dark:hover:bg-sky-900/60"
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </span>
      </div>
      <div className="pl-5">
        <ChangeList label="Changes" changes={fix.changes} />
      </div>
      {showOriginal && <Comparison original={entry.raw} fixed={fix.text} />}
    </div>
  );
}

function ChangeList({ label, changes }: { label: string; changes: readonly string[] }) {
  return (
    <div>
      <span className="font-medium">{label}:</span>
      <ul className="list-disc pl-5">
        {changes.map((change, index) => (
          <li key={index}>{change}</li>
        ))}
      </ul>
    </div>
  );
}

/** Original and fixed text, with the exact characters removed and added highlighted. */
function Comparison({ original, fixed }: { original: string; fixed: string }) {
  const diff = useMemo(() => diffChars(original, fixed), [original, fixed]);
  return (
    <div className="grid gap-1.5 pl-5">
      <Snippet label="Original" note="removed characters struck through" segments={diff.original} />
      <Snippet label="Fixed" note="added characters underlined" segments={diff.fixed} />
    </div>
  );
}

function Snippet({
  label,
  note,
  segments,
}: {
  label: string;
  note: string;
  segments: readonly DiffSegment[];
}) {
  return (
    <div>
      <div className="mb-0.5 flex items-center gap-2 text-[11px]">
        <span className="font-medium">{label}</span>
        <span className="opacity-80">({note})</span>
      </div>
      <pre className="overflow-x-auto rounded bg-white p-1.5 font-mono text-[12px] whitespace-pre-wrap text-slate-800 dark:bg-slate-950 dark:text-slate-300">
        {segments.map((segment, index) =>
          !segment.changed ? (
            segment.text
          ) : label === 'Original' ? (
            <del
              key={index}
              className="rounded-sm bg-red-200 px-px outline outline-1 outline-red-600 dark:outline-red-400 text-red-950 decoration-2 dark:bg-red-900/70 dark:text-red-50"
            >
              {segment.text}
            </del>
          ) : (
            <ins
              key={index}
              className="rounded-sm bg-green-200 px-px outline outline-1 outline-green-600 dark:outline-green-400 text-green-950 decoration-2 underline-offset-2 dark:bg-green-900/70 dark:text-green-50"
            >
              {segment.text}
            </ins>
          ),
        )}
      </pre>
    </div>
  );
}

/** Marks rows with a problem or a fix, in words as well as colour. */
export function IssueChip({ fixed }: { fixed: boolean }) {
  return fixed ? (
    <span className={`${FIXED_CHIP} shrink-0`}>
      <WrenchIcon className="size-3" />
      Fixed
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-300 px-1 font-sans text-[11px] leading-5 text-amber-800 dark:border-amber-800 dark:text-amber-300">
      <WarningIcon className="size-3" />
      Issue
    </span>
  );
}

const FIXED_CHIP =
  'inline-flex items-center gap-1 rounded border border-sky-300 px-1 font-sans text-[11px] leading-5 text-sky-800 dark:border-sky-800 dark:text-sky-300';

/** The card header's pill: for a fixed line it shows or hides the "Fixed" note. */
export function CardIssueChip({ entry }: { entry: LogEntry }) {
  const { hiddenNotes, toggleNote } = useEntryDisplay();
  if (!entry.issue) return null;
  if (!entry.fixed) return <IssueChip fixed={false} />;

  const hidden = hiddenNotes.has(entry.id);
  return (
    <button
      type="button"
      aria-expanded={!hidden}
      title={hidden ? 'Show what was fixed' : 'Hide the note about the fix'}
      onClick={() => {
        toggleNote(entry.id);
      }}
      className={`${FIXED_CHIP} hover:bg-sky-100 dark:hover:bg-sky-950`}
    >
      <WrenchIcon className="size-3" />
      Fixed
    </button>
  );
}
