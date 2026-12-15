import { LEVEL_KEYS, NO_LEVEL, type LevelKey } from '../lib/filter.ts';
import { LEVEL_BADGE_CLASSES } from './levelStyles.ts';

interface LevelFilterProps {
  counts: Readonly<Record<LevelKey, number>>;
  enabled: ReadonlySet<LevelKey>;
  onToggle: (level: LevelKey) => void;
}

/** One chip per level that actually appears in the log. */
export function LevelFilter({ counts, enabled, onToggle }: LevelFilterProps) {
  const present = LEVEL_KEYS.filter((level) => counts[level] > 0);

  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by level">
      {present.map((level) => {
        const on = enabled.has(level);
        const colors =
          level === NO_LEVEL
            ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            : LEVEL_BADGE_CLASSES[level];
        return (
          <button
            key={level}
            type="button"
            aria-pressed={on}
            onClick={() => {
              onToggle(level);
            }}
            className={`rounded px-2 py-0.5 text-xs font-semibold uppercase transition-opacity ${colors} ${
              on ? '' : 'opacity-35 line-through'
            }`}
          >
            {level === NO_LEVEL ? 'no level' : level}{' '}
            <span className="font-normal tabular-nums">{counts[level].toLocaleString()}</span>
          </button>
        );
      })}
    </div>
  );
}
