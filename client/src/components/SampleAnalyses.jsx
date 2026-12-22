import { useI18n } from "../useI18n";
import { listSampleSummaries } from "../lib/sampleAnalyses";

/**
 * SampleAnalyses — two built-in, pre-generated reviews so visitors can see the
 * full report and visuals without using an API key or the daily free quota.
 */
export default function SampleAnalyses({ onSelect, activeSampleId = null, loadingSampleId = null }) {
  const { t, lang } = useI18n();
  const samples = listSampleSummaries(lang);

  return (
    <section aria-labelledby="samples-title" className="mt-6 pt-5 border-t border-line animate-fade-in" style={{ animationDelay: "260ms" }}>
      <div className="mb-2.5">
        <h2 id="samples-title" className="text-sm font-semibold text-ink">
          {t("samples.title")}
        </h2>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">{t("samples.desc")}</p>
      </div>

      <div className="grid gap-2.5 sm:gap-3 sm:grid-cols-2">
        {samples.map((sample) => {
          const isActive = activeSampleId === sample.id;
          const isLoading = loadingSampleId === sample.id;
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelect?.(sample.id)}
              disabled={Boolean(loadingSampleId)}
              aria-pressed={isActive}
              aria-label={t("samples.repoAria").replace("{repo}", sample.repoPath)}
              className={`group text-left rounded-xl border p-3.5 sm:p-4 transition-[transform,border-color,background-color] duration-200 ease-out cursor-pointer disabled:cursor-wait disabled:opacity-70 ${
                isActive
                  ? "bg-soft border-struct/50"
                  : "bg-surface border-line hover:border-struct/50 hover:bg-elevated hover:-translate-y-0.5"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-ink font-mono truncate">{sample.repoPath}</p>
                  <p className="text-xs text-ink-muted mt-1 leading-snug">
                    {sample.tagline}
                  </p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive ? "badge-status badge-struct" : "chip group-hover:border-struct/50 group-hover:text-struct"
                  }`}
                >
                  {isLoading ? (
                    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                  ) : null}
                  {isLoading ? t("samples.loading") : t("samples.load")}
                  {!isLoading && (
                    <svg className="w-3 h-3 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  )}
                </span>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed mt-2.5">{sample.summary}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
