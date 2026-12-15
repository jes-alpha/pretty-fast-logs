import { splitByMatches } from '../lib/filter.ts';

export function Highlight({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern) return text;
  return splitByMatches(text, pattern).map((segment, index) =>
    segment.match ? (
      <mark key={index} className="rounded-sm bg-yellow-300 text-slate-900 dark:bg-yellow-500/80">
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  );
}
