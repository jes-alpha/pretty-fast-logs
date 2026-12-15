import { THEMES, THEME_STORAGE_KEY, applyTheme, readStoredTheme } from './theme.ts';

describe('theme', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('defaults to the midnight dark theme', () => {
    expect(readStoredTheme()).toBe('midnight');
  });

  it('ignores unexpected stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    expect(readStoredTheme()).toBe('midnight');
  });

  it('understands the values saved by version 1.0', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(readStoredTheme()).toBe('midnight');
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(readStoredTheme()).toBe('light');
  });

  it.each(THEMES.map((theme) => [theme.id, theme.dark] as const))(
    'applies and remembers %s',
    (id, dark) => {
      applyTheme(id);
      expect(document.documentElement.dataset.theme).toBe(id);
      expect(document.documentElement.classList.contains('dark')).toBe(dark);
      expect(readStoredTheme()).toBe(id);
    },
  );
});
