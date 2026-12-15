import { applyTheme, readStoredTheme, THEME_STORAGE_KEY } from './theme.ts';

describe('theme', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('defaults to dark', () => {
    expect(readStoredTheme()).toBe('dark');
  });

  it('ignores unexpected stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    expect(readStoredTheme()).toBe('dark');
  });

  it('applies and remembers the chosen theme', () => {
    applyTheme('light');
    expect(document.documentElement).not.toHaveClass('dark');
    expect(readStoredTheme()).toBe('light');

    applyTheme('dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(readStoredTheme()).toBe('dark');
  });
});
