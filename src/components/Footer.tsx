import { APP_VERSION, REPO_URL } from '../config.ts';
import { issueUrl } from '../lib/issueLinks.ts';

const linkClass = 'hover:text-slate-900 hover:underline dark:hover:text-slate-200';

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 px-4 py-2 text-xs text-slate-500 dark:border-slate-800">
      <span>Runs entirely in your browser. Your logs are never uploaded.</span>
      <nav className="ml-auto flex flex-wrap gap-x-4" aria-label="Feedback">
        <a className={linkClass} href={issueUrl('bug')} target="_blank" rel="noreferrer">
          Report a bug
        </a>
        <a className={linkClass} href={issueUrl('feature')} target="_blank" rel="noreferrer">
          Suggest a feature
        </a>
        <a className={linkClass} href={issueUrl('format')} target="_blank" rel="noreferrer">
          Request a log format
        </a>
        <a className={linkClass} href={`${REPO_URL}/releases`} target="_blank" rel="noreferrer">
          v{APP_VERSION}
        </a>
      </nav>
    </footer>
  );
}
