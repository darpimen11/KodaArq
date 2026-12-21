import React, { useCallback, useEffect, useRef, useState } from "react";
import { useApiKeyManager } from "../hooks/useApiKeyManager";
import { useI18n } from "../useI18n";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function ApiKeyModal({ isOpen, onClose, onSuccess }) {
  const [keyInput, setKeyInput] = useState("");
  const { saveApiKey, provider: storedProvider, isValidating, validationError } = useApiKeyManager();
  const [provider, setProvider] = useState(storedProvider || "gemini");
  const [submitError, setSubmitError] = useState("");
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const previouslyFocusedRef = useRef(null);

  const handleClose = useCallback(() => {
    if (isValidating) return;
    onClose?.();
  }, [isValidating, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    previouslyFocusedRef.current = document.activeElement;
    const raf = requestAnimationFrame(() => inputRef.current?.focus());

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = dialogRef.current?.querySelectorAll(FOCUSABLE_SELECTOR);
      if (!nodes || nodes.length === 0) return;
      const list = Array.from(nodes);
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKeyDown);
      const target = previouslyFocusedRef.current;
      if (target && typeof target.focus === "function") {
        requestAnimationFrame(() => target.focus());
      }
    };
  }, [isOpen, handleClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!keyInput.trim() || isValidating) return;

    const result = await saveApiKey(keyInput.trim(), provider);
    if (result.success) {
      setSubmitError("");
      setKeyInput("");
      onSuccess?.();
      onClose?.();
    } else {
      setSubmitError(result.error || validationError || t("apiKey.modal.error"));
    }
  };

  if (!isOpen) return null;

  const helpUrl = provider === "openrouter"
    ? "https://openrouter.ai/settings/keys"
    : "https://aistudio.google.com/app/apikey";

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-3 sm:p-4 animate-fade-in"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="api-key-modal-title"
        aria-describedby="api-key-modal-desc"
        className="bg-surface border border-white/[0.08] rounded-[2rem] max-w-lg w-full max-h-[calc(100vh-1.5rem)] overflow-y-auto shadow-2xl animate-scale-in"
      >
        <div className="relative p-4 sm:p-8">
          <button
            type="button"
            aria-label={t("apiKey.modal.close")}
            className="absolute top-3 right-3 sm:top-5 sm:right-5 w-11 h-11 inline-flex items-center justify-center rounded-xl text-text-muted hover:text-text hover:bg-white/[0.05] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
            onClick={handleClose}
            disabled={isValidating}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="text-center mb-6 sm:mb-8">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3 sm:mb-4 border border-primary/20">
              <svg className="w-8 h-8 text-primary-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h2 id="api-key-modal-title" className="text-xl sm:text-2xl font-display font-bold text-text mb-2">{t("apiKey.modal.title")}</h2>
            <p id="api-key-modal-desc" className="text-text-muted text-xs sm:text-sm">
              {t("apiKey.modal.subtitle")}
            </p>
          </div>

          <div className="bg-primary/[0.04] border border-primary/10 rounded-2xl p-3 sm:p-4 mb-6 sm:mb-8">
            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              {t("apiKey.modal.info")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            <fieldset className="space-y-2">
              <legend className="block text-sm font-medium text-text-muted">
                {t("apiKey.modal.providerLabel")}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={provider === "gemini"}
                  onClick={() => setProvider("gemini")}
                  disabled={isValidating}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                    provider === "gemini"
                      ? "bg-primary/15 border-primary/40 text-primary-light"
                      : "bg-white/[0.02] border-white/[0.08] text-text-muted hover:text-text"
                  }`}
                >
                  {t("apiKey.modal.providerGemini")}
                </button>
                <button
                  type="button"
                  aria-pressed={provider === "openrouter"}
                  onClick={() => setProvider("openrouter")}
                  disabled={isValidating}
                  className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                    provider === "openrouter"
                      ? "bg-primary/15 border-primary/40 text-primary-light"
                      : "bg-white/[0.02] border-white/[0.08] text-text-muted hover:text-text"
                  }`}
                >
                  {t("apiKey.modal.providerOpenRouter")}
                </button>
              </div>
            </fieldset>

            <div className="space-y-2">
              <label htmlFor="api-key" className="block text-sm font-medium text-text-muted">
                {t("apiKey.modal.label")}
              </label>
              <input
                ref={inputRef}
                id="api-key"
                type="password"
                autoComplete="off"
                placeholder={t("apiKey.modal.placeholder")}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                disabled={isValidating}
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? "api-key-error" : undefined}
                className={`w-full min-h-[48px] bg-black/20 border-2 rounded-xl px-4 py-3 text-text font-mono text-base sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-light/40 placeholder:text-text-muted ${
                  validationError ? "border-danger/60" : "border-white/10 focus:border-primary-light/60"
                }`}
              />
              {validationError && (
                <p id="api-key-error" role="alert" className="text-danger text-xs mt-1 animate-fade-in">
                  {validationError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center">
              <a
                href={helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] text-primary-light hover:text-text underline-offset-4 hover:underline transition-colors text-sm font-medium"
              >
                <span aria-hidden="true">📚</span>
                <span>
                  {provider === "openrouter"
                    ? t("apiKey.modal.helpOpenRouter")
                    : t("apiKey.modal.helpGemini")}
                </span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>

            {submitError && (
              <p role="alert" className="text-danger text-xs text-center">
                {submitError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-text-muted font-semibold hover:bg-white/[0.08] hover:text-text transition-all cursor-pointer"
                disabled={isValidating}
              >
                {t("apiKey.modal.cancel")}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-primary-dark to-primary text-white font-semibold shadow-lg shadow-primary/20 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isValidating || !keyInput.trim()}
              >
                {isValidating ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>{t("apiKey.modal.validating")}</span>
                  </span>
                ) : t("apiKey.modal.save")}
              </button>
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-white/[0.06] text-center">
            <p className="text-xs text-text-muted leading-relaxed">
              <span aria-hidden="true">🔒 </span>
              {t("apiKey.modal.security")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
