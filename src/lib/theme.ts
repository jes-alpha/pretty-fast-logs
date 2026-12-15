export type Theme = 'dark' | 'light';

export const DEFAULT_THEME: Theme = 'dark';
// Keep in sync with the inline script in index.html that applies the theme before first paint.
export const THEME_STORAGE_KEY = 'pretty-fast-logs:theme';

export function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME; // storage can be blocked, e.g. in some private modes
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not being able to remember the choice is fine.
  }
}
