import { useMemo } from 'react';
import { hasEmbeddedJson } from '../lib/embeddedJson.ts';
import { detectHttpRequest, type HttpRequestInfo } from '../lib/httpRequest.ts';
import type { LogEntry } from '../parsing/index.ts';
import { CopyButton } from './CopyButton.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { FieldList } from './FieldList.tsx';
import { HttpRequestView } from './HttpRequestView.tsx';
import { IssueNotice } from './IssueNotice.tsx';
import { MessageText } from './MessageText.tsx';
import { StackTrace } from './StackTrace.tsx';

/** Everything below an entry's message: HTTP request, fields, stack trace. */
export function EntryBody({
  entry,
  request,
}: {
  entry: LogEntry;
  request: HttpRequestInfo | null;
}) {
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
  const { prettyJson } = useEntryDisplay();
  const request = useMemo(() => detectHttpRequest(entry), [entry]);
  // The one-line row can't show formatted JSON, so repeat the message here when it has some.
  const showMessage = prettyJson && hasEmbeddedJson(entry.message);

  return (
    <div className="space-y-3 border-t border-slate-200 bg-slate-50 px-3 py-3 pl-14 dark:border-slate-800 dark:bg-slate-900/60">
      <IssueNotice entry={entry} />
      {showMessage && (
        <div className="break-words whitespace-pre-wrap">
          <MessageText text={entry.message} />
        </div>
      )}
      <EntryBody entry={entry} request={request} />
      <RawText entry={entry} />
    </div>
  );
}
