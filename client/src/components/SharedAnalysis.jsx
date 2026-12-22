import { useState, useEffect, lazy, Suspense } from 'react';
import { useI18n } from '../useI18n';
import { BRAND } from '../brand';

const AnalysisResult = lazy(() => import('./AnalysisResult'));

function SkeletonCards() {
  return (
    <div className="space-y-4 animate-fade-in">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-xl panel p-5 animate-fade-in"
        >
          <div className="h-4 w-1/3 skeleton mb-3" />
          <div className="space-y-2">
            <div className="h-3 w-full skeleton" />
            <div className="h-3 w-5/6 skeleton" />
            <div className="h-3 w-2/3 skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SharedAnalysis({ shareId }) {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchAnalysis = async () => {
      try {
        const res = await fetch(`/api/share/${encodeURIComponent(shareId)}`);
        if (!res.ok) throw new Error('Share not found');
        const data = await res.json();
        if (!cancelled) {
          setData(data);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      }
    };

    fetchAnalysis();

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  // ---------- Loading ----------
  if (loading) {
    return (
      <main className="min-h-screen bg-canvas text-ink" role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">{t('shared.loading')}</span>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          {/* Header skeleton */}
          <div className="mb-8">
            <div className="h-6 w-40 skeleton mb-2" />
            <div className="h-4 w-64 skeleton" />
          </div>
          <SkeletonCards />
        </div>
      </main>
    );
  }

  // ---------- Error / 404 ----------
  if (error || !data) {
    return (
      <main className="min-h-screen bg-canvas text-ink flex items-center justify-center px-4">
        <div
          role="alert"
          className="rounded-xl modal-panel p-8 max-w-md w-full text-center space-y-4 animate-fade-in"
        >
          {/* Warning icon */}
          <svg
            className="mx-auto w-10 h-10 text-ink-muted"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>

          <h1 className="text-lg font-semibold text-ink">
            {t('shared.notFoundTitle')}
          </h1>

          <p className="text-sm text-ink-muted">
            {t('shared.notFoundDesc')}
          </p>

          <a
            href="/"
            className="btn-primary mt-2"
          >
            {t('shared.backHome')}
          </a>
        </div>
      </main>
    );
  }

  // ---------- Success ----------
  const repoName = String(data.repoUrl || "")
    .replace(/^https?:\/\/(?:www\.)?github\.com\//i, "")
    .replace(/\/+$/, "");

  return (
    <main className="min-h-screen bg-canvas text-ink">
      {/* Header */}
      <header className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <a href="/" className="inline-flex items-center gap-2 min-h-11 mb-1" aria-label={BRAND.name}>
              <picture>
                <source srcSet="/logo-k.webp" type="image/webp" />
                <img src="/logo-k.png" alt="" width="28" height="28" className="h-7 w-7 object-contain" />
              </picture>
              <span className="text-xl font-bold font-display tracking-tight">
                <span className="text-ink">{BRAND.name.slice(0, 4)}</span><span className="text-link">{BRAND.name.slice(4)}</span>
              </span>
            </a>
            <p className="text-sm text-ink-muted truncate max-w-md" title={data.repoUrl}>
              {data.repoUrl}
            </p>
          </div>

          <a
            href="/"
            className="btn-primary whitespace-nowrap"
          >
            {t('shared.tryApp')}
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </a>
        </div>

        {/* Shared analysis content */}
        <Suspense fallback={<SkeletonCards />}>
          <AnalysisResult
            analysis={data.analysisResult}
            analysisScope={data.analysisScope || null}
            fallback={Boolean(data.fallback)}
            loading={false}
            duration={0}
            repoName={repoName}
          />
        </Suspense>
      </header>
    </main>
  );
}

export default SharedAnalysis;
