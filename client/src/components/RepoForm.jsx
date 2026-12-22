import { useRef, useState } from "react";
import { useI18n } from "../useI18n";
import { normalizeRepoInput } from "../lib/repoUrl";

const EXAMPLE_REPOS = ["facebook/react", "vercel/next.js", "vuejs/core"];

export default function RepoForm({
  value = "",
  onChange,
  onAnalyze,
  loading,
  disabled = false,
  disabledPlaceholder = "",
  disabledReason = "",
}) {
  const [attempted, setAttempted] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const inputRef = useRef(null);
  const { t } = useI18n();

  const trimmed = value.trim();
  const normalized = normalizeRepoInput(trimmed);
  const isEmpty = !trimmed;
  const isInvalid = !isEmpty && !normalized.valid;
  const showEmpty = attempted && isEmpty && !disabled;
  const showInvalid = !disabled && (attempted || blurred) && isInvalid;
  const showValidation = showEmpty || showInvalid;
  const validationMessage = showEmpty ? t("form.validationEmpty") : t("form.validation");

  const setValue = (next) => {
    onChange?.(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (disabled || loading) return;
    setAttempted(true);
    if (isEmpty || isInvalid) {
      inputRef.current?.focus();
      return;
    }
    onAnalyze?.(trimmed);
  };

  const handleExample = (repo) => {
    setValue(repo);
    setAttempted(false);
    setBlurred(false);
    inputRef.current?.focus();
  };

  const displayValue = value;

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full animate-fade-in"
      role="search"
      aria-label={t("form.searchLabel")}
      style={{ animationDelay: "180ms" }}
      noValidate
    >
      <div
        className={`field-control flex flex-col sm:flex-row gap-2 p-2 rounded-2xl border bg-surface shadow-[var(--panel-shadow)] ${
          showValidation ? "border-danger" : "border-line-strong"
        }`}
      >
        <div className="relative flex-1 min-w-0">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-ink-muted" aria-hidden="true">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <input
            ref={inputRef}
            id="repo-url"
            type="text"
            inputMode="url"
            placeholder={disabled ? disabledPlaceholder : t("form.placeholder")}
            value={displayValue}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => setBlurred(true)}
            disabled={loading || disabled}
            aria-label={disabled ? disabledPlaceholder : t("form.label")}
            aria-invalid={showValidation}
            aria-describedby={showValidation || (disabled && disabledReason) ? "repo-url-help" : undefined}
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full min-h-[56px] pl-12 pr-4 py-3 rounded-xl bg-transparent text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-50 text-base font-medium"
          />
        </div>
        <button
          type="submit"
          disabled={loading || disabled}
          aria-busy={loading}
          className="btn-primary w-full sm:w-auto min-h-[56px] px-7 py-3 rounded-xl text-base sm:min-w-[140px] shrink-0"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {t("form.loading")}
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {disabled ? t("form.unavailable") : t("form.button")}
            </span>
          )}
        </button>
      </div>

      {disabled && disabledReason && (
        <p id="repo-url-help" className="text-warn text-sm mt-2 ml-1" role="status">
          {disabledReason}
        </p>
      )}
      {showValidation && (
        <p id="repo-url-help" role="alert" className="animate-fade-in text-danger text-sm mt-2 ml-1 flex items-start gap-1.5">
          <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M4.93 19h14.14c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.198 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <span>{validationMessage}</span>
        </p>
      )}

      {!disabled && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-muted">{t("form.examplesLabel")}</span>
          {EXAMPLE_REPOS.map((repo) => (
            <button
              key={repo}
              type="button"
              onClick={() => handleExample(repo)}
              aria-label={t("form.exampleAria").replace("{repo}", repo)}
              className="chip min-h-9 rounded-lg px-3 py-1.5 text-xs font-mono text-ink-secondary hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
            >
              {repo}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
