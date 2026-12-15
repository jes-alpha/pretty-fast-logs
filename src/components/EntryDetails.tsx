import { useMemo } from 'react';
import { detectHttpRequest } from '../lib/httpRequest.ts';
import type { LogEntry } from '../parsing/index.ts';
import { CopyButton } from './CopyButton.tsx';
import { FieldList } from './FieldList.tsx';
import { HttpRequestView } from './HttpRequestView.tsx';
import { StackTrace } from './StackTrace.tsx';

/** Everything below an entry's message: HTTP request, fields, stack trace. */
export function EntryBody({ entry }: { entry: LogEntry }) {
  const request = useMemo(() => detectHttpRequest(entry), [entry]);

  return (
    <>
      {request && <HttpRequestView request={request} />}
      <FieldList fields={entry.fields} />
      {entry.continuation.length > 0 && <StackTrace lines={entry.continuation} />}
    </>
  );
}

export function RawText({ entry }: { entry: LogEntry }) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
        <span>Raw · line {entry.line}</span>
        <CopyButton text={entry.raw} />
      </div>
      <pre className="overflow-x-auto rounded bg-white p-2 text-[12px] text-slate-700 dark:bg-slate-950 dark:text-slate-300">
        {entry.raw}
      </pre>
    </div>
  );
}

/** The expanded part of a compact row. */
export function EntryDetails({ entry }: { entry: LogEntry }) {
  return (
    <div className="space-y-3 border-t border-slate-200 bg-slate-50 px-3 py-3 pl-14 dark:border-slate-800 dark:bg-slate-900/60">
      <EntryBody entry={entry} />
      <RawText entry={entry} />
    </div>
  );
}
