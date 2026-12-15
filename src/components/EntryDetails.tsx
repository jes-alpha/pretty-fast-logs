import { useState } from 'react';
import type { LogEntry } from '../parsing/index.ts';

export function EntryDetails({ entry }: { entry: LogEntry }) {
  const fields = Object.entries(entry.fields);

  return (
    <div className="space-y-3 border-t border-slate-200 bg-slate-50 px-3 py-3 pl-18 dark:border-slate-800 dark:bg-slate-900/60">
      {fields.length > 0 && (
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5">
          {fields.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-slate-500">{key}</dt>
              <dd className="break-all whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {entry.continuation.length > 0 && (
        <pre className="overflow-x-auto text-red-700 dark:text-red-300">
          {entry.continuation.join('\n')}
        </pre>
      )}

      <div>
        <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
          <span>Raw · line {entry.line}</span>
          <CopyButton text={entry.raw} />
        </div>
        <pre className="overflow-x-auto rounded bg-white p-2 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
          {entry.raw}
        </pre>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 1500);
    });
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded border border-slate-300 px-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
