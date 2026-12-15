import type { ParseResult } from '../parsing/index.ts';
import { FORMAT_LABELS } from './formatLabels.ts';

interface ResultSummaryProps {
  result: ParseResult;
  onReset: () => void;
}

export function ResultSummary({ result, onReset }: ResultSummaryProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-2 text-sm dark:border-slate-800">
      <span className="rounded bg-slate-200 px-2 py-0.5 font-medium dark:bg-slate-800">
        {FORMAT_LABELS[result.format]}
      </span>
      <span className="text-slate-600 dark:text-slate-400">
        {result.entries.length.toLocaleString()} entries from {result.lineCount.toLocaleString()}{' '}
        lines
      </span>
      <button
        type="button"
        onClick={onReset}
        className="ml-auto rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
      >
        New log
      </button>
    </div>
  );
}
