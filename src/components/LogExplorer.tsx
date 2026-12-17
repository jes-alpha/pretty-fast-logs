import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  LEVEL_KEYS,
  buildSearchPattern,
  countLevels,
  filterEntries,
  type LevelKey,
  type SearchOptions,
} from '../lib/filter.ts';
import { issueUrl } from '../lib/issueLinks.ts';
import type { ParseResult } from '../parsing/index.ts';
import { EntryDisplayContext, type EntryDisplay } from './entryDisplay.ts';
import { ExportMenu } from './ExportMenu.tsx';
import { formatLabel } from './formatLabels.ts';
import { LevelFilter } from './LevelFilter.tsx';
import { LogView, type ViewMode } from './LogView.tsx';
import { SearchBox } from './SearchBox.tsx';

const EMPTY_SEARCH: SearchOptions = { query: '', regex: false, caseSensitive: false };

// Cards are the nicer read; past this many entries we start in the denser compact view.
const COMPACT_THRESHOLD = 5_000;

/** The parsed log with its toolbar: search, level filters, view options, export. */
export function LogExplorer({ result }: { result: ParseResult }) {
  const [search, setSearch] = useState<SearchOptions>(EMPTY_SEARCH);
  const [levels, setLevels] = useState<ReadonlySet<LevelKey>>(() => new Set(LEVEL_KEYS));
  const [mode, setMode] = useState<ViewMode>(() => defaultMode(result));
  const [modeFor, setModeFor] = useState(defaultMode(result));

  // When a new log crosses the size threshold, switch to the view that suits it. Otherwise
  // keep whatever the person picked. (Adjusting state during render, as React recommends.)
  const suggested = defaultMode(result);
  if (suggested !== modeFor) {
    setModeFor(suggested);
    setMode(suggested);
  }
  const [prettyJson, setPrettyJson] = useState(true);

  // Typing stays responsive on large logs: filtering catches up a moment later.
  const deferredSearch = useDeferredValue(search);
  const searchPattern = useMemo(() => buildSearchPattern(deferredSearch), [deferredSearch]);
  const pattern = searchPattern.ok ? searchPattern.pattern : null;

  const counts = useMemo(() => countLevels(result.entries), [result.entries]);
  const visible = useMemo(
    () => filterEntries(result.entries, levels, pattern),
    [result.entries, levels, pattern],
  );
  const display = useMemo<EntryDisplay>(
    () => ({ highlight: pattern, prettyJson }),
    [pattern, prettyJson],
  );

  const toggleLevel = useCallback((level: LevelKey) => {
    setLevels((current) => {
      const next = new Set(current);
      if (!next.delete(level)) next.add(level);
      return next;
    });
  }, []);

  const total = result.entries.length;

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="Parsed entries">
      <div className="space-y-2 border-b border-slate-200 px-4 py-2 text-sm dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="rounded bg-slate-200 px-2 py-0.5 font-medium dark:bg-slate-800">
            {formatLabel(result)}
          </span>
          <span className="text-slate-600 tabular-nums dark:text-slate-400" role="status">
            {visible.length === total
              ? `${total.toLocaleString()} entries`
              : `${visible.length.toLocaleString()} of ${total.toLocaleString()} entries`}
          </span>
          <a
            href={issueUrl('format', { detectedFormat: result.format })}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-slate-500 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
          >
            Not parsed right?
          </a>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Segmented
              label="View"
              value={mode}
              options={[
                ['cards', 'Cards'],
                ['compact', 'Compact'],
              ]}
              onChange={setMode}
            />
            <button
              type="button"
              aria-pressed={prettyJson}
              onClick={() => {
                setPrettyJson((value) => !value);
              }}
              title="Format JSON found inside messages and fields"
              className={`rounded border px-2 py-0.5 font-mono text-xs ${
                prettyJson
                  ? 'border-sky-500 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200'
                  : 'border-slate-300 text-slate-500 dark:border-slate-700'
              }`}
            >
              {'{ }'} Pretty JSON
            </button>
            <ExportMenu entries={visible} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SearchBox
            options={search}
            onChange={setSearch}
            error={searchPattern.ok ? null : searchPattern.error}
          />
          <LevelFilter counts={counts} enabled={levels} onToggle={toggleLevel} />
        </div>
      </div>
      <EntryDisplayContext value={display}>
        <LogView entries={visible} mode={mode} />
      </EntryDisplayContext>
    </section>
  );
}

function defaultMode(result: ParseResult): ViewMode {
  return result.entries.length > COMPACT_THRESHOLD ? 'compact' : 'cards';
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex overflow-hidden rounded border border-slate-300 text-xs dark:border-slate-700"
    >
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => {
            onChange(option);
          }}
          className={`px-2 py-0.5 ${
            option === value
              ? 'bg-slate-200 font-medium dark:bg-slate-800'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
