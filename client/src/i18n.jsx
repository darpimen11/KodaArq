import { useState, useCallback, useEffect } from "react";
import { I18nContext, LANG_KEY, translations } from "./i18n-context";

function safeSetLocalStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return undefined;
  }
  return value;
}

function readStoredLang() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    return stored === "pt" || stored === "en" ? stored : "en";
  } catch {
    return "en";
  }
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.documentElement.dir = "ltr";
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next = prev === "en" ? "pt" : "en";
      safeSetLocalStorage(LANG_KEY, next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((nextLang) => {
    const normalized = nextLang === "pt" ? "pt" : "en";
    setLang(normalized);
    safeSetLocalStorage(LANG_KEY, normalized);
  }, []);

  const t = useCallback(
    (key, fallback) => translations[lang]?.[key] ?? translations.en?.[key] ?? fallback ?? key,
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, t, toggleLang, setLanguage }}>
      {children}
    </I18nContext.Provider>
  );
}
