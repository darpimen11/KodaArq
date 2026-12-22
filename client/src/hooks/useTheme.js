import { useCallback, useEffect, useState } from "react";
import { STORAGE } from "../brand.js";
import {
  applyTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
  THEME_DARK,
  THEME_LIGHT,
} from "../lib/theme.js";

export function useTheme() {
  const [theme, setTheme] = useState(() => readStoredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE.theme) {
        setTheme(normalizeTheme(event.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((previous) => {
      const next = previous === THEME_DARK ? THEME_LIGHT : THEME_DARK;
      persistTheme(next);
      return next;
    });
  }, []);

  return { theme, isDark: theme === THEME_DARK, toggleTheme };
}
