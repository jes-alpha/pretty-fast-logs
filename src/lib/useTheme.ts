import { useEffect, useState } from 'react';
import { applyTheme, readStoredTheme, type ThemeId } from './theme.ts';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return { theme, setTheme };
}
