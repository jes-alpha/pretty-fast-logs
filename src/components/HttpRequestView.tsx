import { useState } from 'react';
import type { HttpRequestInfo } from '../lib/httpRequest.ts';
import { CopyButton } from './CopyButton.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { ChevronIcon, GlobeIcon } from './icons.tsx';

const METHOD_CLASSES: Readonly<Record<string, string>> = {
  GET: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  POST: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  PUT: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  PATCH: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  DELETE: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};
const DEFAULT_METHOD_CLASS = 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

export function HttpRequestView({ request }: { request: HttpRequestInfo }) {
  const [headersOpen, setHeadersOpen] = useState(true);
  const [filter, setFilter] = useState('');
  const { highlight } = useEntryDisplay();

  const needle = filter.trim().toLowerCase();
  const headers = needle
    ? request.headers.filter(
        ([name, value]) => name.includes(needle) || value.toLowerCase().includes(needle),
      )
    : request.headers;

  return (
    <div className="my-2 overflow-hidden rounded-md border border-slate-200 text-[12px] dark:border-slate-800">
      <div className="space-y-1.5 p-2">
        <div className="flex items-start gap-2">
          <span
            className={`rounded px-1.5 font-semibold leading-5 ${METHOD_CLASSES[request.method] ?? DEFAULT_METHOD_CLASS}`}
          >
            {request.method}
          </span>
          <span className="min-w-0 flex-1 break-all leading-5">
            <Highlight text={request.url} pattern={highlight} />
          </span>
          {request.status && (
            <span className="rounded bg-slate-200 px-1.5 leading-5 dark:bg-slate-800">
              {request.status}
            </span>
          )}
          <CopyButton text={request.url} label="Copy URL" />
        </div>
        {request.redirectPath && (
          <div className="flex gap-2 text-slate-500">
            <span>↪ Redirect path</span>
            <span className="break-all text-slate-700 dark:text-slate-300">
              {request.redirectPath}
            </span>
          </div>
        )}
      </div>

      {request.headers.length > 0 && (
        <div className="border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 bg-slate-100 px-2 py-1 dark:bg-slate-900">
            <button
              type="button"
              aria-expanded={headersOpen}
              onClick={() => {
                setHeadersOpen((value) => !value);
              }}
              className="flex items-center gap-1 text-slate-600 dark:text-slate-400"
            >
              <ChevronIcon open={headersOpen} />
              <GlobeIcon />
              Headers ({request.headers.length})
            </button>
            {headersOpen && (
              <>
                <input
                  type="search"
                  aria-label="Filter headers"
                  placeholder="Filter headers…"
                  value={filter}
                  onChange={(event) => {
                    setFilter(event.target.value);
                  }}
                  className="ml-auto w-40 rounded border border-slate-300 bg-white px-1.5 leading-5 outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950"
                />
                <CopyButton
                  text={request.headers.map(([name, value]) => `${name}: ${value}`).join('\n')}
                  label="Copy headers"
                />
              </>
            )}
          </div>
          {headersOpen && (
            <dl className="grid max-h-80 grid-cols-[minmax(8rem,max-content)_1fr] overflow-auto">
              {headers.map(([name, value], index) => (
                <div
                  key={`${name}-${index}`}
                  className="contents [&>*]:border-t [&>*]:border-slate-100 [&>*]:px-2 [&>*]:py-0.5 dark:[&>*]:border-slate-900"
                >
                  <dt className="text-sky-700 dark:text-sky-300">
                    <Highlight text={name} pattern={highlight} />
                  </dt>
                  <dd className="break-all">
                    <Highlight text={value} pattern={highlight} />
                  </dd>
                </div>
              ))}
              {headers.length === 0 && (
                <p className="col-span-2 px-2 py-1 text-slate-500">No headers match.</p>
              )}
            </dl>
          )}
        </div>
      )}
    </div>
  );
}
