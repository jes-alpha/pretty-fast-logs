import { useEntryDisplay } from './entryDisplay.ts';
import { Highlight } from './Highlight.tsx';
import { ClassIcon, ThreadIcon } from './icons.tsx';
import { abbreviateLogger } from './sourceFields.ts';

const chip =
  'inline-flex max-w-full items-center gap-1 rounded border border-slate-200 px-1.5 leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-400';

export function SourceChips({ fields }: { fields: Readonly<Record<string, string>> }) {
  const { highlight } = useEntryDisplay();
  const { app, host, thread, pid, logger } = fields;

  return (
    <>
      {app && <span className={chip}>{app}</span>}
      {host && <span className={chip}>{host}</span>}
      {thread && (
        <span className={chip} title="Thread">
          <ThreadIcon />
          <Highlight text={thread} pattern={highlight} />
        </span>
      )}
      {pid && <span className={`${chip} border-transparent`}>PID {pid}</span>}
      {logger && (
        <span className={chip} title={logger}>
          <ClassIcon />
          <span className="truncate">
            <Highlight text={abbreviateLogger(logger)} pattern={highlight} />
          </span>
        </span>
      )}
    </>
  );
}
