import { APP_NAME, REPO_URL } from '../config.ts';
import type { ThemeId } from '../lib/theme.ts';
import { ShieldIcon } from './icons.tsx';
import { ThemePicker } from './ThemePicker.tsx';

interface HeaderProps {
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}

export function Header({ theme, onThemeChange }: HeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <img src="./favicon.svg" alt="" className="size-8" />
        <div>
          <h1 className="text-lg leading-tight font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="text-xs text-slate-500">Paste messy logs, get clean, readable output.</p>
        </div>
      </div>
      <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-800 md:inline-flex dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
        <ShieldIcon />
        Processed in your browser. Logs are never uploaded.
      </span>
      <nav className="ml-auto flex items-center gap-2 text-sm">
        <a
          href={REPO_URL}
          className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          GitHub
        </a>
        <ThemePicker theme={theme} onChange={onThemeChange} />
      </nav>
    </header>
  );
}
