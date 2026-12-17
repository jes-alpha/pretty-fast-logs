import { useVirtualizer } from '@tanstack/react-virtual';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LogEntry } from '../parsing/index.ts';
import { LogCard } from './LogCard.tsx';
import { LogRow } from './LogRow.tsx';

export type ViewMode = 'cards' | 'compact';

/** Ask the list to scroll an entry (by id) into view; `seq` makes repeated requests distinct. */
export interface ScrollRequest {
  id: number;
  seq: number;
}

const ESTIMATED_HEIGHT: Readonly<Record<ViewMode, number>> = { cards: 96, compact: 25 };
const MAX_TIMESTAMP_WIDTH = 32;

interface LogViewProps {
  entries: readonly LogEntry[];
  mode: ViewMode;
  /** The parse these entries come from: expanded rows reset when it changes. */
  source: object;
  scrollRequest?: ScrollRequest | null;
}

/** A virtualized list, so 100k entries scroll as smoothly as 10. */
export function LogView({ entries, mode, source, scrollRequest = null }: LogViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Keyed by id, so a row stays open when its fix is applied (which swaps the entry object).
  // Ids restart on every parse, so the set resets with the source.
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(() => new Set());
  const [expandedFor, setExpandedFor] = useState(source);
  if (expandedFor !== source) {
    setExpandedFor(source);
    setExpanded(new Set());
  }

  const timestampWidth = useMemo(() => {
    let widest = 0;
    for (const entry of entries) {
      if (entry.timestamp && entry.timestamp.length > widest) widest = entry.timestamp.length;
    }
    return Math.min(widest, MAX_TIMESTAMP_WIDTH);
  }, [entries]);

  const lineNumberWidth = String(entries.at(-1)?.line ?? 1).length;

  // eslint-disable-next-line react-hooks/incompatible-library -- the virtualizer is used as documented
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ESTIMATED_HEIGHT[mode],
    getItemKey: (index) => `${mode}-${String(entries[index]?.id ?? index)}`,
    overscan: mode === 'cards' ? 6 : 20,
    // Lets the first rows render before the container has been measured.
    initialRect: { width: 1024, height: 800 },
  });

  useEffect(() => {
    if (!scrollRequest) return;
    const index = entries.findIndex((entry) => entry.id === scrollRequest.id);
    if (index !== -1) virtualizer.scrollToIndex(index, { align: 'start' });
    // Only on a new request: filtering afterwards must not yank the list back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollRequest, virtualizer]);

  const toggle = useCallback((entry: LogEntry) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(entry.id)) next.add(entry.id);
      return next;
    });
  }, []);

  if (entries.length === 0) {
    return (
      <p className="p-8 text-center text-slate-500" role="status">
        No entries match the current search and filters.
      </p>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-auto font-mono text-[13px]"
      role="list"
      aria-label="Log entries"
    >
      <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((item) => {
          const entry = entries[item.index];
          if (!entry) return null;
          return (
            <div
              key={item.key}
              role="listitem"
              data-index={item.index}
              ref={virtualizer.measureElement}
              className={`absolute top-0 left-0 w-full ${
                // Marks where "Next" landed, so the eye finds it after the jump.
                entry.id === scrollRequest?.id
                  ? 'rounded-lg outline-2 -outline-offset-2 outline-amber-500'
                  : ''
              }`}
              style={{ transform: `translateY(${item.start}px)` }}
            >
              {mode === 'cards' ? (
                <LogCard entry={entry} />
              ) : (
                <LogRow
                  entry={entry}
                  expanded={expanded.has(entry.id)}
                  onToggle={toggle}
                  timestampWidth={timestampWidth}
                  lineNumberWidth={lineNumberWidth}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
