export interface ThemeInfo {
  id: string;
  label: string;
  description: string;
  dark: boolean;
  /** Background and accent colours for the picker's preview dot. */
  swatch: readonly [background: string, accent: string];
}

// The colours behind each id live in src/index.css.
export const THEMES = [
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Deep slate with sky-blue accents',
    dark: true,
    swatch: ['#020617', '#38bdf8'],
  },
  {
    id: 'zinc',
    label: 'Zinc',
    description: 'Neutral greys, minimal',
    dark: true,
    swatch: ['#09090b', '#34d399'],
  },
  {
    id: 'dracula',
    label: 'Dracula',
    description: 'Purple and pink on dark violet',
    dark: true,
    swatch: ['#282a36', '#bd93f9'],
  },
  {
    id: 'nord',
    label: 'Nord',
    description: 'Arctic blue-greys',
    dark: true,
    swatch: ['#2e3440', '#88c0d0'],
  },
  {
    id: 'monokai',
    label: 'Monokai',
    description: 'Classic editor colours, warm',
    dark: true,
    swatch: ['#272822', '#a6e22e'],
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Crisp and high-contrast',
    dark: false,
    swatch: ['#ffffff', '#0284c7'],
  },
] as const satisfies readonly ThemeInfo[];

export type ThemeId = (typeof THEMES)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'midnight';
// Keep in sync with the inline script in index.html that applies the theme before first paint.
export const THEME_STORAGE_KEY = 'pretty-fast-logs:theme';

// Values saved by 1.0, which only had a dark/light toggle.
const LEGACY_THEMES: Readonly<Record<string, ThemeId>> = { dark: 'midnight' };

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function themeInfo(id: ThemeId): ThemeInfo {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

export function readStoredTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) ?? '';
    return isThemeId(stored) ? stored : (LEGACY_THEMES[stored] ?? DEFAULT_THEME);
  } catch {
    return DEFAULT_THEME; // storage can be blocked, e.g. in some private modes
  }
}

export function applyTheme(id: ThemeId): void {
  const root = document.documentElement;
  root.classList.toggle('dark', themeInfo(id).dark);
  root.dataset.theme = id;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    // Not being able to remember the choice is fine.
  }
}
