import { useMemo, useState } from 'react';
import { CopyButton } from './CopyButton.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { ChevronIcon } from './icons.tsx';

interface JsonBlockProps {
  value: object;
  /** The JSON exactly as it appeared in the log. */
  raw: string;
}

/** Collapsible, syntax-coloured JSON with a pretty/raw switch. */
export function JsonBlock({ value, raw }: JsonBlockProps) {
  const [open, setOpen] = useState(true);
  const [showRaw, setShowRaw] = useState(false);
  const { highlight } = useEntryDisplay();
  const pretty = useMemo(() => JSON.stringify(value, null, 2), [value]);
  const summary = Array.isArray(value)
    ? `JSON array (${plural(value.length, 'item')})`
    : `JSON object (${plural(Object.keys(value).length, 'key')})`;

  return (
    <div className="my-1.5 overflow-hidden rounded-md border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 bg-slate-100 px-2 py-1 text-xs dark:bg-slate-900">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="flex items-center gap-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ChevronIcon open={open} />
          {summary}
        </button>
        <div className="ml-auto flex items-center gap-1">
          <div className="flex overflow-hidden rounded border border-slate-300 dark:border-slate-700">
            {(['Pretty', 'Raw'] as const).map((mode) => {
              const active = (mode === 'Raw') === showRaw;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setShowRaw(mode === 'Raw');
                  }}
                  className={`px-1.5 leading-5 ${active ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200' : 'text-slate-500'}`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
          <CopyButton text={showRaw ? raw : pretty} label="Copy JSON" />
        </div>
      </div>
      {open && (
        <pre className="max-h-96 overflow-auto bg-white p-2 text-[12px] leading-5 dark:bg-slate-950">
          {showRaw ? (
            <Highlight text={raw} pattern={highlight} />
          ) : (
            <JsonSyntax json={pretty} highlight={highlight} />
          )}
        </pre>
      )}
    </div>
  );
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

const TOKEN =
  /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

/** Colours keys, strings, numbers and literals, and highlights search matches inside them. */
function JsonSyntax({ json, highlight }: { json: string; highlight: RegExp | null }) {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (const match of json.matchAll(TOKEN)) {
    const [whole, string, colon, literal, number] = match;
    if (match.index > cursor) {
      nodes.push(
        <Highlight key={`t${cursor}`} text={json.slice(cursor, match.index)} pattern={highlight} />,
      );
    }

    let className = '';
    if (string && colon) className = 'text-sky-700 dark:text-sky-300';
    else if (string) className = 'text-emerald-700 dark:text-emerald-300';
    else if (literal) className = 'text-fuchsia-700 dark:text-fuchsia-300';
    else if (number) className = 'text-amber-700 dark:text-amber-300';

    nodes.push(
      <span key={match.index} className={className}>
        <Highlight text={string ?? whole} pattern={highlight} />
      </span>,
    );
    if (colon) nodes.push(colon);
    cursor = match.index + whole.length;
  }
  nodes.push(<Highlight key="end" text={json.slice(cursor)} pattern={highlight} />);

  return <>{nodes}</>;
}
