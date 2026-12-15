import { useEffect, useRef } from 'react';
import type { SearchOptions } from '../lib/filter.ts';

interface SearchBoxProps {
  options: SearchOptions;
  onChange: (options: SearchOptions) => void;
  error: string | null;
}

export function SearchBox({ options, onChange, error }: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null);

  // "/" focuses search, as in many developer tools.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const { target } = event;
      const typing =
        target instanceof Element && target.closest('input, textarea, [contenteditable="true"]');
      if (event.key === '/' && !typing) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="flex items-center gap-1">
      <input
        ref={input}
        type="search"
        aria-label="Search logs"
        aria-invalid={error !== null}
        title={error ?? undefined}
        placeholder="Search…  ( / )"
        value={options.query}
        onChange={(event) => {
          onChange({ ...options, query: event.target.value });
        }}
        className={`w-56 rounded-md border bg-white px-2 py-1 font-mono text-sm outline-none focus:ring-2 sm:w-72 dark:bg-slate-900 ${
          error
            ? 'border-red-500 focus:ring-red-500'
            : 'border-slate-300 focus:ring-sky-500 dark:border-slate-700'
        }`}
      />
      <ToggleButton
        label="Match case"
        pressed={options.caseSensitive}
        onClick={() => {
          onChange({ ...options, caseSensitive: !options.caseSensitive });
        }}
      >
        Aa
      </ToggleButton>
      <ToggleButton
        label="Use regular expression"
        pressed={options.regex}
        onClick={() => {
          onChange({ ...options, regex: !options.regex });
        }}
      >
        .*
      </ToggleButton>
    </div>
  );
}

interface ToggleButtonProps {
  label: string;
  pressed: boolean;
  onClick: () => void;
  children: string;
}

function ToggleButton({ label, pressed, onClick, children }: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded border px-1.5 py-0.5 font-mono text-xs ${
        pressed
          ? 'border-sky-500 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200'
          : 'border-slate-300 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800'
      }`}
    >
      {children}
    </button>
  );
}
