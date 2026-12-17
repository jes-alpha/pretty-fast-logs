import { useMemo, useState } from 'react';
import { detectHttpRequest } from '../lib/httpRequest.ts';
import type { LogEntry } from '../parsing/index.ts';
import { EntryBody, RawText } from './EntryDetails.tsx';
import { ClockIcon } from './icons.tsx';
import { IssueChip, IssueNotice } from './IssueNotice.tsx';
import { LevelBadge } from './LevelBadge.tsx';
import { MessageText } from './MessageText.tsx';
import { SourceChips } from './SourceChips.tsx';

const CARD_BORDERS: Readonly<Record<string, string>> = {
  warn: 'border-amber-300 dark:border-amber-800/70',
  error: 'border-red-300 dark:border-red-800/70',
  fatal: 'border-fuchsia-400 dark:border-fuchsia-700',
};
const CARD_BACKGROUNDS: Readonly<Record<string, string>> = {
  warn: 'bg-amber-50/50 dark:bg-amber-950/15',
  error: 'bg-red-50/50 dark:bg-red-950/20',
  fatal: 'bg-fuchsia-50/60 dark:bg-fuchsia-950/25',
};

/** One entry as a card: metadata chips, the full message, then fields and stack trace. */
export function LogCard({ entry }: { entry: LogEntry }) {
  const [showRaw, setShowRaw] = useState(false);
  const level = entry.level ?? '';
  const request = useMemo(() => detectHttpRequest(entry), [entry]);
  // The request panel already shows the URL and headers: keep the message to one line.
  const condensed = request?.source === 'message';

  return (
    <article
      aria-label={`Line ${entry.line}`}
      className={`mx-3 my-1.5 overflow-hidden rounded-lg border ${
        CARD_BORDERS[level] ?? 'border-slate-200 dark:border-slate-800'
      } ${CARD_BACKGROUNDS[level] ?? 'bg-white dark:bg-slate-900/40'}`}
    >
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-inherit px-3 py-1.5 text-[11px]">
        <LevelBadge level={entry.level} />
        {entry.timestamp && (
          <span className="inline-flex items-center gap-1 text-slate-500">
            <ClockIcon />
            {entry.timestamp}
          </span>
        )}
        {entry.issue && <IssueChip fixed={entry.fixed} />}
        <SourceChips fields={entry.fields} />
        <span className="ml-auto flex items-center gap-2 text-slate-500">
          <button
            type="button"
            aria-pressed={showRaw}
            onClick={() => {
              setShowRaw((value) => !value);
            }}
            className="hover:text-slate-700 dark:hover:text-slate-300"
          >
            Raw
          </button>
          <span className="tabular-nums">#{entry.line}</span>
        </span>
      </header>
      <div className="space-y-2 px-3 py-2">
        <IssueNotice entry={entry} />
        <div
          className={condensed ? 'truncate' : 'break-words whitespace-pre-wrap'}
          title={condensed ? entry.message : undefined}
        >
          <MessageText text={entry.message} />
        </div>
        <EntryBody entry={entry} request={request} />
        {showRaw && <RawText entry={entry} />}
      </div>
    </article>
  );
}
