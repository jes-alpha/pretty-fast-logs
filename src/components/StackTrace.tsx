import { useState } from 'react';
import { CopyButton } from './CopyButton.tsx';
import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { ChevronIcon } from './icons.tsx';

export function StackTrace({ lines }: { lines: readonly string[] }) {
  const [open, setOpen] = useState(true);
  const { highlight } = useEntryDisplay();
  const text = lines.join('\n');

  return (
    <div className="mt-2 overflow-hidden rounded-md border border-red-200 dark:border-red-900/60">
      <div className="flex items-center gap-2 bg-red-50 px-2 py-1 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-300">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setOpen((value) => !value);
          }}
          className="flex items-center gap-1 uppercase tracking-wide"
        >
          <ChevronIcon open={open} />
          Stack trace ({lines.length} lines)
        </button>
        <span className="ml-auto">
          <CopyButton text={text} />
        </span>
      </div>
      {open && (
        <pre className="max-h-80 overflow-auto bg-white p-2 text-[12px] leading-5 text-red-800 dark:bg-slate-950 dark:text-red-300">
          <Highlight text={text} pattern={highlight} />
        </pre>
      )}
    </div>
  );
}
