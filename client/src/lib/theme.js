import { STORAGE } from "../brand.js";

export const THEME_DARK = "dark";
export const THEME_LIGHT = "light";
export const DEFAULT_THEME = THEME_DARK;

export function normalizeTheme(value) {
  return value === THEME_LIGHT ? THEME_LIGHT : THEME_DARK;
}

export function readStoredTheme(storage) {
  const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  try {
    return normalizeTheme(target?.getItem(STORAGE.theme));
  } catch {
    return DEFAULT_THEME;
  }
}

export function persistTheme(theme, storage) {
  const normalized = normalizeTheme(theme);
  const target = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  try {
    target?.setItem(STORAGE.theme, normalized);
  } catch {
    // Theme still applies for this session if storage is unavailable.
  }
  return normalized;
}

export function applyTheme(theme, doc) {
  const normalized = normalizeTheme(theme);
  const targetDoc = doc ?? (typeof document !== "undefined" ? document : null);
  if (!targetDoc?.documentElement) return normalized;

  targetDoc.documentElement.classList.toggle("dark", normalized === THEME_DARK);
  targetDoc.documentElement.style.colorScheme = normalized;

  const meta = targetDoc.querySelector?.('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", normalized === THEME_DARK ? "#0b1120" : "#f8fafc");
  }

  return normalized;
}
