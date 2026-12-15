import type { LogLevel } from '../parsing/index.ts';
import { LEVEL_BADGE_CLASSES } from './levelStyles.ts';

export function LevelBadge({ level }: { level: LogLevel | null }) {
  if (!level) {
    return <span className="inline-block w-12" aria-hidden="true" />;
  }
  return (
    <span
      className={`inline-block w-12 rounded px-1 text-center text-[11px] font-semibold uppercase leading-5 ${LEVEL_BADGE_CLASSES[level]}`}
    >
      {level}
    </span>
  );
}
