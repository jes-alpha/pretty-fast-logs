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
import { ExportMenu } from './ExportMenu.tsx';
import { FORMAT_LABELS } from './formatLabels.ts';
import { LevelFilter } from './LevelFilter.tsx';
import { LogView } from './LogView.tsx';
import { SearchBox } from './SearchBox.tsx';

interface LogExplorerProps {
  result: ParseResult;
  onReset: () => void;
}

const EMPTY_SEARCH: SearchOptions = { query: '', regex: false, caseSensitive: false };

/** The formatted log with its toolbar: search, level filters, export. */
export function LogExplorer({ result, onReset }: LogExplorerProps) {
  const [search, setSearch] = useState<SearchOptions>(EMPTY_SEARCH);
  const [levels, setLevels] = useState<ReadonlySet<LevelKey>>(() => new Set(LEVEL_KEYS));

  // Typing stays responsive on large logs: filtering catches up a moment later.
  const deferredSearch = useDeferredValue(search);
  const searchPattern = useMemo(() => buildSearchPattern(deferredSearch), [deferredSearch]);
  const pattern = searchPattern.ok ? searchPattern.pattern : null;

  const counts = useMemo(() => countLevels(result.entries), [result.entries]);
  const visible = useMemo(
    () => filterEntries(result.entries, levels, pattern),
    [result.entries, levels, pattern],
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
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-4 py-2 text-sm dark:border-slate-800">
        <span className="rounded bg-slate-200 px-2 py-0.5 font-medium dark:bg-slate-800">
          {FORMAT_LABELS[result.format]}
        </span>
        <SearchBox
          options={search}
          onChange={setSearch}
          error={searchPattern.ok ? null : searchPattern.error}
        />
        <LevelFilter counts={counts} enabled={levels} onToggle={toggleLevel} />
        <span className="text-slate-600 tabular-nums dark:text-slate-400" role="status">
          {visible.length === total
            ? `${total.toLocaleString()} entries`
            : `${visible.length.toLocaleString()} of ${total.toLocaleString()} entries`}
        </span>
        <div className="ml-auto flex items-center gap-3">
          <a
            href={issueUrl('format', { detectedFormat: result.format })}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-slate-500 hover:text-slate-900 hover:underline dark:hover:text-slate-200"
          >
            Not parsed right?
          </a>
          <ExportMenu entries={visible} />
          <button
            type="button"
            onClick={onReset}
            className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            New log
          </button>
        </div>
      </div>
      <LogView entries={visible} highlight={pattern} />
    </>
  );
}
