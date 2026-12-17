import { applyFix, type LogEntry } from '../parsing/index.ts';

// Keeps the fixed version of an entry stable between renders, so memoised children don't redo work.
const fixedVersions = new WeakMap<LogEntry, LogEntry>();

function fixedVersion(entry: LogEntry): LogEntry {
  let fixed = fixedVersions.get(entry);
  if (!fixed) {
    fixed = applyFix(entry);
    fixedVersions.set(entry, fixed);
  }
  return fixed;
}

/**
 * The entries as they should be shown: an entry shows its fix when the person chose to fix it,
 * or when auto-fix is on and they didn't undo it. Nothing is fixed otherwise.
 */
export function resolveFixes(
  entries: readonly LogEntry[],
  autoFix: boolean,
  choices: ReadonlyMap<number, boolean>,
): LogEntry[] {
  return entries.map((entry) => {
    if (!entry.issue?.fix) return entry;
    return (choices.get(entry.id) ?? autoFix) ? fixedVersion(entry) : entry;
  });
}

export interface IssueCounts {
  /** Entries with any issue. */
  flagged: number;
  /** Entries whose issue has a fix. */
  fixable: number;
}

export function countIssues(entries: readonly LogEntry[]): IssueCounts {
  let flagged = 0;
  let fixable = 0;
  for (const entry of entries) {
    if (!entry.issue) continue;
    flagged++;
    if (entry.issue.fix) fixable++;
  }
  return { flagged, fixable };
}
