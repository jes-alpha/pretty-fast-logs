import { APP_NAME, REPO_URL } from '../config.ts';
import type { Theme } from '../lib/theme.ts';
import { ThemeToggle } from './ThemeToggle.tsx';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <img src="./favicon.svg" alt="" className="size-7" />
        <h1 className="text-lg font-semibold tracking-tight">{APP_NAME}</h1>
      </div>
      <nav className="flex items-center gap-1 text-sm">
        <a
          href={REPO_URL}
          className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          GitHub
        </a>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </nav>
    </header>
  );
}
