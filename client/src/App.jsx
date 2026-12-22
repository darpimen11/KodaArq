import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import RepoForm from "./components/RepoForm";
import HeroOrb from "./components/HeroOrb";
import RepoErrorCard from "./components/RepoErrorCard";
import SampleAnalyses from "./components/SampleAnalyses";
import { ThemeToggle } from "./components/ThemeToggle";
import { useI18n } from "./useI18n";
import { SpeedInsights } from "@vercel/speed-insights/react";

// API Key Management
import { useUsageTracker } from "./hooks/useUsageTracker";
import { analyzeRepository } from "./lib/geminiClient";
import { getRepoMetadata, validateRepoBeforeAnalysis } from "./lib/githubClient";
import { StorageSync } from "./lib/apiKeyStorage";
import { API_CONFIG } from "./constants/config";
import { BRAND, STORAGE } from "./brand";
import { loadSampleAnalysis, listSampleSummaries } from "./lib/sampleAnalyses";
import { normalizeRepoInput } from "./lib/repoUrl";
import { usePrefersReducedMotion } from "./hooks/usePrefersReducedMotion";
import { useTheme } from "./hooks/useTheme";

// Lazy-loaded heavy components
const ArchitectureGraph = lazy(() => import("./components/ArchitectureGraph"));
const RepoPersonality = lazy(() => import("./components/RepoPersonality"));
const AnalysisResult = lazy(() => import("./components/AnalysisResult"));
const RepoStats = lazy(() => import("./components/RepoStats"));
const ApiKeyModal = lazy(() => import("./components/ApiKeyModal").then(m => ({ default: m.ApiKeyModal })));
const UsageIndicator = lazy(() => import("./components/UsageIndicator").then(m => ({ default: m.UsageIndicator })));
const ApiKeySettings = lazy(() => import("./components/ApiKeySettings").then(m => ({ default: m.ApiKeySettings })));
const ShareAnalysis = lazy(() => import("./components/ShareAnalysis"));
const SharedAnalysis = lazy(() => import("./components/SharedAnalysis"));

const HISTORY_KEY = STORAGE.history;
const AI_OUTAGE_KEY = STORAGE.outage;
const MAX_HISTORY = 5;

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch { return []; }
}

function saveToHistory(entry) {
  try {
    const history = loadHistory().filter((h) => h.url !== entry.url);
    history.unshift(entry);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
  } catch {
    // Keep app stable if storage is unavailable
  }
}

function loadServiceUnavailable() {
  try {
    const stored = JSON.parse(localStorage.getItem(AI_OUTAGE_KEY) || "null");
    if (!stored?.until) return null;
    if (stored.until <= Date.now()) {
      localStorage.removeItem(AI_OUTAGE_KEY);
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

function persistServiceUnavailable(state) {
  try {
    if (state?.until && state.until > Date.now()) {
      localStorage.setItem(AI_OUTAGE_KEY, JSON.stringify(state));
      return;
    }

    localStorage.removeItem(AI_OUTAGE_KEY);
  } catch {
    // Keep app stable if storage is unavailable
  }
}

function renderExcerptInline(text) {
  if (typeof text !== "string") return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="px-1 py-0.5 rounded bg-subtle border border-line text-link text-xs font-mono break-words">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function QuotaLine({ onOpenKey }) {
  const { hasUserKey, remainingRequests, hasReachedLimit } = useUsageTracker();
  const { t } = useI18n();

  if (hasUserKey) {
    return (
      <p className="mt-3 text-sm text-ink-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-ok" aria-hidden="true" />
          {t("form.quota.usingKey")}
        </span>
        <span className="text-ink-muted" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onOpenKey}
          className="text-link font-medium hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {t("form.quota.manageKey")}
        </button>
      </p>
    );
  }

  if (hasReachedLimit) {
    return (
      <div className="mt-3">
        <p className="text-sm font-medium text-warn">{t("form.quota.exhausted")}</p>
        <p className="mt-1 text-xs text-ink-muted leading-relaxed">{t("form.quota.storageNote")}</p>
        <button
          type="button"
          onClick={onOpenKey}
          className="mt-2 text-sm font-medium text-link hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {t("form.quota.addKey")} →
        </button>
      </div>
    );
  }

  return (
    <p className="mt-3 text-xs sm:text-sm text-ink-secondary">
      {remainingRequests === 1
        ? t("form.quota.freeOne")
        : t("form.quota.free").replace("{count}", String(remainingRequests))}
      <span className="text-ink-muted" aria-hidden="true"> · </span>
      <button
        type="button"
        onClick={onOpenKey}
        className="text-link font-medium hover:underline underline-offset-4 transition-colors cursor-pointer"
      >
        {t("form.quota.useKey")}
      </button>
    </p>
  );
}

function ExampleReportCard({ onOpen }) {
  const { t, lang } = useI18n();
  const example = listSampleSummaries(lang)[0];
  if (!example) return null;

  return (
    <div className="panel rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="badge-status badge-struct rounded-lg px-2.5 py-1 text-xs font-semibold">
          {t("hero.example.label")}
        </span>
        <span className="font-mono text-xs text-ink-muted truncate">{example.repoPath}</span>
      </div>
      <p className="text-xs font-medium text-ink-muted mb-2.5">{t("hero.example.title")}</p>
      <div className="space-y-2.5 border-l-2 border-struct/40 pl-3">
        {example.excerpt.map((line, index) => (
          <p key={index} className="text-xs sm:text-sm text-ink-secondary leading-relaxed line-clamp-4">
            {renderExcerptInline(line)}
          </p>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink-muted">{t("hero.example.files")}</span>
        <button
          type="button"
          onClick={onOpen}
          className="text-xs sm:text-sm font-medium text-link hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {t("hero.example.open")} →
        </button>
      </div>
    </div>
  );
}

function AppMain() {
  const [analysis, setAnalysis] = useState("");
  const [analysisScope, setAnalysisScope] = useState(null);
  const [analysisFallback, setAnalysisFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState("");
  const [errorKind, setErrorKind] = useState(null);
  const [repoErrorType, setRepoErrorType] = useState(null);
  const [currentRepoUrl, setCurrentRepoUrl] = useState("");
  const [repoInput, setRepoInput] = useState("");
  const [duration, setDuration] = useState(0);
  const [history, setHistory] = useState(loadHistory);
  const [analysisLang, setAnalysisLang] = useState("");
  const [lastFromCache, setLastFromCache] = useState(false);
  const [cacheAgeHours, setCacheAgeHours] = useState(null);
  const [sharedRepoData, setSharedRepoData] = useState(null);
  const [analysisVisuals, setAnalysisVisuals] = useState(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(loadServiceUnavailable);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [pendingRepoValidation, setPendingRepoValidation] = useState(null);
  const [activeSampleId, setActiveSampleId] = useState(null);
  const [loadingSampleId, setLoadingSampleId] = useState(null);
  const [sampleDate, setSampleDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const fetchedRepoRef = useRef("");
  const sampleRequestRef = useRef(0);
  const mobileNavRef = useRef(null);
  const { t, lang, toggleLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { canMakeRequest, incrementUsage, hasUserKey, setHasUserKey } = useUsageTracker();
  const prefersReducedMotion = usePrefersReducedMotion();

  const langMismatch = analysis && analysisLang && lang !== analysisLang && !activeSampleId;
  const serviceDisabled = Boolean(serviceUnavailable?.until && serviceUnavailable.until > Date.now());

  const repoName = currentRepoUrl.match(/github\.com\/([^/]+\/[^/]+)/)?.[1] || "";
  const repoParts = currentRepoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  const ownerName = repoParts?.[1] || "";
  const repoShortName = repoParts?.[2]?.replace(/\.git$/i, "") || "";
  const defaultBranch = sharedRepoData?.default_branch || analysisVisuals?.repoData?.default_branch || "";

  useEffect(() => {
    try {
      const rawUsage = localStorage.getItem(API_CONFIG.STORAGE_KEYS.USAGE);

      if (!rawUsage) {
        const initial = { count: API_CONFIG.MAX_FREE_REQUESTS, lastReset: Date.now() };
        localStorage.setItem(API_CONFIG.STORAGE_KEYS.USAGE, JSON.stringify(initial));
        window.dispatchEvent(new CustomEvent(StorageSync.EVENT_NAME));
        return;
      }

      const usage = JSON.parse(rawUsage);
      const lastReset = Number(usage?.lastReset || usage?.lastResetAt || 0);
      const hoursSinceReset = lastReset ? (Date.now() - lastReset) / 3600000 : Infinity;

      if (hoursSinceReset >= 24) {
        const resetData = { count: API_CONFIG.MAX_FREE_REQUESTS, lastReset: Date.now() };
        localStorage.setItem(API_CONFIG.STORAGE_KEYS.USAGE, JSON.stringify(resetData));
        window.dispatchEvent(new CustomEvent(StorageSync.EVENT_NAME));
      }
    } catch {
      // Keep app stable if storage is unavailable
    }
  }, []);

  useEffect(() => {
    try {
      const key = localStorage.getItem(API_CONFIG.STORAGE_KEYS.USER_API_KEY);
      if (key) {
        setHasUserKey(true);
      }
    } catch {
      // Keep app stable if storage is unavailable
    }
  }, [setHasUserKey]);

  useEffect(() => {
    let active = true;

    const syncServiceStatus = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/status?lang=${encodeURIComponent(lang)}`);
        let data = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }

        if (!active) return;

        const outage = data?.serviceUnavailable || null;
        if (res.status === 503 && outage) {
          setServiceUnavailable(outage);
          persistServiceUnavailable(outage);
          return;
        }

        setServiceUnavailable(null);
        persistServiceUnavailable(null);
      } catch {
        // Keep last known state if status check fails.
      }
    };

    syncServiceStatus();
    const interval = window.setInterval(syncServiceStatus, serviceDisabled ? 15000 : 60000);
    const handleVisibility = () => {
      if (!document.hidden) syncServiceStatus();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [lang, serviceDisabled]);

  // Shared GitHub API fetch — feeds both RepoStats and RepoPersonality
  useEffect(() => {
    if (!currentRepoUrl) return;
    if (fetchedRepoRef.current === currentRepoUrl) return;
    fetchedRepoRef.current = currentRepoUrl;
    setSharedRepoData(null);

    getRepoMetadata(currentRepoUrl)
      .then((result) => { if (result?.ok && result.data) setSharedRepoData(result.data); })
      .catch(() => {});
  }, [currentRepoUrl]);

  const handleSelectSample = async (sampleId) => {
    const requestId = sampleRequestRef.current + 1;
    sampleRequestRef.current = requestId;
    setLoadingSampleId(sampleId);
    setError("");
    setErrorKind(null);
    setRepoErrorType(null);
    setPendingRepoValidation(null);
    try {
      const sample = await loadSampleAnalysis(sampleId, lang);
      if (!sample || requestId !== sampleRequestRef.current) return;
      setActiveSampleId(sample.id);
      setLoadingSampleId(null);
      setLoading(false);
      setLoadingStage("");
      setDuration(0);
      setLastFromCache(false);
      setCacheAgeHours(null);
      setAnalysisFallback(false);
      setAnalysisLang(sample.analysisLang);
      setAnalysis(sample.analysis);
      setAnalysisScope(sample.analysisScope);
      setAnalysisVisuals(sample.visuals);
      setSharedRepoData(sample.visuals.repoData);
      setCurrentRepoUrl(sample.repoUrl);
      setSampleDate(sample.snapshotDate);
      fetchedRepoRef.current = sample.repoUrl;
      setTimeout(() => {
        document.getElementById("analysis-results")?.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }, 300);
    } catch {
      if (requestId === sampleRequestRef.current) setLoadingSampleId(null);
    }
  };

  // Keep the active sample in the current language when the user toggles EN/PT.
  useEffect(() => {
    if (!activeSampleId) return undefined;
    let cancelled = false;
    loadSampleAnalysis(activeSampleId, lang)
      .then((sample) => {
        if (cancelled || !sample) return;
        setAnalysis(sample.analysis);
        setAnalysisLang(sample.analysisLang);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [activeSampleId, lang]);

  const handleAnalyze = async (repoUrl, options = {}) => {
    if (serviceDisabled) return;

    // Check if user can make request (free limit or has personal key)
    if (!canMakeRequest) {
      setShowApiKeyModal(true);
      return;
    }

    setAnalysis("");
    setAnalysisScope(null);
    setAnalysisFallback(false);
    setAnalysisVisuals(null);
    sampleRequestRef.current += 1;
    setActiveSampleId(null);
    setLoadingSampleId(null);
    setSampleDate("");
    fetchedRepoRef.current = "";
    setError("");
    setErrorKind(null);
    setRepoErrorType(null);
    setDuration(0);
    setLastFromCache(false);
    setCacheAgeHours(null);
    if (!options.keepPending) {
      setPendingRepoValidation(null);
    }

    const start = Date.now();
    setLoading(true);
    setLoadingStage("checking");

    try {
      const validation = options.prevalidated || await validateRepoBeforeAnalysis(repoUrl);
      if (!validation.canProceed) {
        setRepoErrorType(validation.error || "API_ERROR");
        return;
      }

      if (!options.confirmed) {
        setPendingRepoValidation(validation);
        return;
      }

      const normalizedRepoUrl = validation.repoUrl;
      setCurrentRepoUrl(normalizedRepoUrl);
      setPendingRepoValidation(null);

      const result = await analyzeRepository(normalizedRepoUrl, lang, {
        ...options,
        onStage: (stage) => setLoadingStage(stage),
      });
      const elapsed = Date.now() - start;
      setDuration(elapsed);
      setAnalysis(result.analysis);
      setAnalysisScope(result.analysisScope || null);
      setAnalysisFallback(Boolean(result.fallback));
      setAnalysisLang(lang);
      if (result.visuals) {
        setAnalysisVisuals(result.visuals);
        if (result.visuals.repoData) setSharedRepoData(result.visuals.repoData);
      }
      setServiceUnavailable(null);
      persistServiceUnavailable(null);

      // Cache indication is rendered by the cache banner in the results area.
      setLastFromCache(Boolean(result.fromCache));
      setCacheAgeHours(Number.isFinite(result.cachedHours) ? result.cachedHours : null);

      // Increment usage ONLY if NOT using a personal key
      if (!result.isUserKey && !result.fromCache) {
        incrementUsage();
      }

      saveToHistory({
        url: normalizedRepoUrl,
        name: validation.repoPath,
        date: new Date().toISOString()
      });
      setHistory(loadHistory());

      // Scroll to results after a brief delay
      setTimeout(() => {
        document.getElementById("analysis-results")?.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }, 300);
    } catch (err) {
      setDuration(Date.now() - start);

      // Handle Axios vs Fetch errors
      const backendError = err.response?.data || (err.message && { error: err.message });
      const status = err.response?.status || err.status;

      if (backendError?.code === "AI_TEMPORARILY_UNAVAILABLE") {
        const outage = backendError?.serviceUnavailable || null;
        setServiceUnavailable(outage);
        persistServiceUnavailable(outage);
        setErrorKind("apiLimit");
        setError([backendError.error, backendError.message, backendError.hint].filter(Boolean).join("\n"));
        return;
      }

      let message = backendError?.error || err.message || t("error.generic");
      if (typeof message === "object") message = JSON.stringify(message);
      let details = backendError?.details || "";
      if (typeof details === "object") details = JSON.stringify(details);
      const hint = backendError?.hint ? `\n${backendError.hint}` : "";
      const fullMessage = `${message}${details ? "\n" + details : ""}${hint}`;
      const lower = fullMessage.toLowerCase();

      let kind = "generic";
      if (
        status === 429 || status === 503 ||
        lower.includes("quota") || lower.includes("rate limit") ||
        lower.includes("limit reached") || backendError?.code === "RATE_LIMITED"
      ) {
        kind = "apiLimit";
      } else if (
        err instanceof TypeError ||
        lower.includes("failed to fetch") || lower.includes("network") || lower.includes("fetch failed")
      ) {
        kind = "network";
      } else if (backendError?.code === "INVALID_REPOSITORY_URL") {
        kind = "invalid";
      }

      setErrorKind(kind);
      setError(fullMessage);
    } finally {
      setLoading(false);
      setLoadingStage("");
    }
  };

  const handleHistoryClick = (url) => {
    if (serviceDisabled) return;
    setRepoInput(url);
    handleAnalyze(url);
  };

  const clearHistory = () => {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Keep app stable if storage is unavailable
    }
    setHistory([]);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onPointerDown = (event) => {
      if (mobileNavRef.current && !mobileNavRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  const errorMeta = errorKind === "apiLimit"
    ? { title: t("error.apiLimit.title"), desc: t("error.apiLimit.desc") }
    : errorKind === "network"
      ? { title: t("error.network.title"), desc: t("error.network.desc") }
      : errorKind === "invalid"
        ? { title: t("error.invalid.title"), desc: t("error.invalid.desc") }
        : { title: t("error.title"), desc: "" };

  return (
    <div className="min-h-screen bg-canvas">
      {loading && <div className="brand-progress" aria-hidden="true" />}

      {/* Skip to content */}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-3 focus:min-h-11 focus:rounded-lg focus:bg-brand focus:text-white">
        {t("skip.link")}
      </a>

      {/* Topbar */}
      <header className="safe-top border-b border-line bg-surface sticky top-0 z-50" role="banner">
        <div className="safe-x max-w-6xl mx-auto h-12 flex items-center gap-1.5">
          {/* Logo */}
          <a href="/" className="flex items-center gap-1.5 shrink-0 min-h-11" aria-label={BRAND.name}>
            <picture>
              <source srcSet="/logo-k.webp" type="image/webp" />
              <img src="/logo-k.png" alt="" width="30" height="30" className="h-[30px] w-[30px] object-contain" />
            </picture>
            <h1 className="text-base font-bold tracking-tight font-display leading-none" title={t("header.subtitle")}>
              <span className="text-ink">{BRAND.name.slice(0, 4)}</span><span className="text-link">{BRAND.name.slice(4)}</span>
            </h1>
          </a>

          {ownerName && repoShortName && (
            <div className="hidden md:flex items-center gap-1.5 min-w-0 text-xs border-l border-line pl-3" aria-label="Repository">
              <span className="text-ink-muted truncate max-w-[120px]">{ownerName}</span>
              <span className="text-line-strong" aria-hidden="true">/</span>
              <span className="text-ink font-semibold truncate max-w-[160px]">{repoShortName}</span>
              {defaultBranch && (
                <span className="ml-2 chip rounded-md px-2 py-0.5 font-mono text-xs text-ink-muted">{defaultBranch}</span>
              )}
            </div>
          )}

          {/* Desktop navigation */}
          <nav className="ml-auto hidden md:flex items-center gap-1.5" aria-label={t("nav.label")}>
            <Suspense fallback={<div className="w-20 h-6 bg-elevated rounded-full animate-pulse" />}>
              <UsageIndicator />
            </Suspense>
            <button
              type="button"
              onClick={toggleLang}
              className="icon-button cursor-pointer"
              title={lang === "en" ? t("lang.switchToPt") : t("lang.switchToEn")}
              aria-label={lang === "en" ? `EN — ${t("lang.ariaSwitchToPt")}` : `PT — ${t("lang.ariaSwitchToEn")}`}
            >
              <span className="text-xs font-bold" aria-hidden="true">{lang === "en" ? "EN" : "PT"}</span>
            </button>
            <ThemeToggle />
            <a
              href={BRAND.author.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-button hover:text-link"
              title="LinkedIn"
              aria-label={t("social.linkedin")}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
            <a
              href={BRAND.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-button hover:text-ink hover:border-line-strong"
              title="GitHub"
              aria-label={t("social.githubRepo")}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
            </a>
          </nav>

          {/* Mobile navigation: quota badge + menu */}
          <div ref={mobileNavRef} className="ml-auto md:hidden flex items-center gap-1 relative">
            <Suspense fallback={<div className="w-20 h-6 bg-elevated rounded-full animate-pulse" />}>
              <UsageIndicator />
            </Suspense>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="icon-button cursor-pointer"
              aria-label={menuOpen ? t("menu.close") : t("menu.open")}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? (
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>

            {menuOpen && (
              <div
                id="mobile-menu"
                role="menu"
                aria-label={t("menu.label")}
                className="absolute right-0 top-full mt-1 w-60 max-w-[calc(100vw-2rem)] panel rounded-xl p-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { toggleLang(); setMenuOpen(false); }}
                  className="w-full min-h-11 px-3 rounded-lg flex items-center justify-between gap-2 text-sm text-ink-secondary hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <span>{t("menu.language")}</span>
                  <span className="text-xs font-mono text-ink-muted">{lang === "en" ? "EN" : "PT"}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { toggleTheme(); setMenuOpen(false); }}
                  className="w-full min-h-11 px-3 rounded-lg flex items-center justify-between gap-2 text-sm text-ink-secondary hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <span>{t("menu.theme")}</span>
                  <span className="text-xs text-ink-muted">{theme === "dark" ? t("menu.themeDark") : t("menu.themeLight")}</span>
                </button>
                <div className="my-1 h-px bg-line" aria-hidden="true" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); setShowApiKeyModal(true); }}
                  className="w-full min-h-11 px-3 rounded-lg flex items-center gap-2 text-sm text-ink-secondary hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span>{t("menu.useKey")}</span>
                </button>
                <div className="my-1 h-px bg-line" aria-hidden="true" />
                <a
                  role="menuitem"
                  href={BRAND.author.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="w-full min-h-11 px-3 rounded-lg flex items-center gap-2 text-sm text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                  <span>{t("menu.linkedin")}</span>
                </a>
                <a
                  role="menuitem"
                  href={BRAND.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="w-full min-h-11 px-3 rounded-lg flex items-center gap-2 text-sm text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                  </svg>
                  <span>{t("menu.github")}</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="main-content" className="safe-x max-w-6xl mx-auto relative" role="main">
        <section className="pt-5 sm:pt-7 pb-6 relative">
          <HeroOrb />
          <div className="hero-glow absolute inset-0 pointer-events-none -mx-4 sm:-mx-6" aria-hidden="true" />

          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-10 items-start relative z-10">
            <div className="min-w-0">
              <div className="animate-fade-in inline-flex items-center gap-2 px-3 py-1 rounded-full badge-status badge-struct text-xs font-medium mb-3">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-struct opacity-60"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-struct"></span>
                </span>
                {t("header.badge")}
              </div>

              <h2
                className="animate-fade-in font-display font-semibold text-ink leading-[1.08] tracking-[-0.02em] mb-3 text-balance"
                style={{ fontSize: "clamp(1.9375rem, 8vw, 3.5rem)", animationDelay: "60ms" }}
              >
                {t("hero.title1")}{" "}
                <span className="text-link">
                  {t("hero.title2")}
                </span>
              </h2>
              <p className="animate-fade-in text-ink-secondary max-w-xl mb-4 text-base leading-relaxed" style={{ animationDelay: "120ms" }}>
                {t("hero.desc")}
              </p>

              {serviceDisabled && (
                <div role="status" aria-live="polite" className="animate-fade-in max-w-xl mb-4 p-3.5 rounded-xl bg-subtle border border-warn/25 text-left">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 shrink-0 mt-0.5 text-warn" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4m0 4h.01M4.93 19h14.14c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.198 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <div>
                      <p className="text-sm font-semibold text-ink">{t("service.title")}</p>
                      <p className="text-sm text-ink-secondary mt-0.5">
                        {t("service.description")}
                      </p>
                      <p className="text-xs text-ink-muted mt-1">
                        {serviceUnavailable?.placeholder || t("service.placeholder")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <RepoForm
                value={repoInput}
                onChange={setRepoInput}
                onAnalyze={handleAnalyze}
                loading={loading}
                disabled={serviceDisabled}
                disabledPlaceholder={serviceUnavailable?.placeholder || t("service.placeholder")}
                disabledReason={t("service.description")}
              />

              <QuotaLine onOpenKey={() => setShowApiKeyModal(true)} />

              <Suspense fallback={null}>
                <ApiKeySettings />
              </Suspense>

              <SampleAnalyses
                onSelect={handleSelectSample}
                activeSampleId={activeSampleId}
                loadingSampleId={loadingSampleId}
              />

              {pendingRepoValidation?.repoData && (
                <div className="animate-fade-in mt-4 p-4 rounded-xl panel-subtle">
                  <p className="text-xs font-semibold text-ink-muted mb-2">
                    {t("preview.title")}
                  </p>
                  <dl className="space-y-1 text-sm text-ink-secondary">
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="text-ink font-semibold">{t("preview.name")}</dt>
                      <dd>{pendingRepoValidation.repoData.full_name}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="text-ink font-semibold">{t("preview.description")}</dt>
                      <dd>{pendingRepoValidation.repoData.description || "—"}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="text-ink font-semibold">{t("preview.language")}</dt>
                      <dd>{pendingRepoValidation.repoData.language || "—"}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="text-ink font-semibold">{t("preview.stats")}</dt>
                      <dd>{pendingRepoValidation.repoData.stargazers_count || 0} / {pendingRepoValidation.repoData.forks_count || 0}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="text-ink font-semibold">{t("preview.updated")}</dt>
                      <dd>{new Date(pendingRepoValidation.repoData.updated_at).toLocaleString(lang === "pt" ? "pt-BR" : "en")}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleAnalyze(pendingRepoValidation.repoPath, { confirmed: true, prevalidated: pendingRepoValidation, keepPending: true })}
                      className="btn-primary text-xs"
                    >
                      {t("preview.confirm")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingRepoValidation(null)}
                      className="btn-secondary"
                    >
                      {t("preview.cancel")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <aside className="animate-fade-in min-w-0" style={{ animationDelay: "240ms" }}>
              <ExampleReportCard onOpen={() => handleSelectSample(listSampleSummaries(lang)[0]?.id)} />
            </aside>
          </div>

          {/* Recent History */}
          {history.length > 0 && !loading && !analysis && (
            <div className="animate-fade-in mt-6 max-w-4xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-ink-muted font-medium">{t("history.title")}</span>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="min-h-11 px-2 text-xs text-ink-muted hover:text-danger transition-colors cursor-pointer"
                >
                  {t("history.clear")}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.slice(0, 5).map((item) => (
                  <button
                    type="button"
                    key={item.url}
                    onClick={() => handleHistoryClick(item.url)}
                    className="chip min-h-11 rounded-lg px-3 py-2 text-xs text-ink-secondary hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 text-ink-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-medium">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Error */}
        {repoErrorType && (
          <RepoErrorCard
            type={repoErrorType}
            onRetry={() => {
              setRepoErrorType(null);
              setError("");
              setErrorKind(null);
            }}
            onUseExample={(repo) => {
              setRepoErrorType(null);
              setError("");
              setErrorKind(null);
              setRepoInput(repo);
              handleAnalyze(repo);
            }}
          />
        )}

        {error && !repoErrorType && (
          <div role="alert" aria-live="assertive" className="animate-fade-in max-w-3xl mx-auto mb-8 p-4 rounded-xl bg-subtle border border-danger/30 text-sm">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 shrink-0 mt-0.5 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-danger">{errorMeta.title}</p>
                {errorMeta.desc && <p className="text-ink-secondary mt-1 text-sm">{errorMeta.desc}</p>}
                <p className="whitespace-pre-wrap text-ink-secondary mt-2 text-sm">{error}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {errorKind === "apiLimit" && !hasUserKey && (
                    <button
                      type="button"
                      onClick={() => setShowApiKeyModal(true)}
                      className="btn-primary text-xs"
                    >
                      {t("error.useKey")}
                    </button>
                  )}
                  {(errorKind === "network" || errorKind === "invalid" || errorKind === "generic") && normalizeRepoInput(repoInput).valid && (
                    <button
                      type="button"
                      onClick={() => handleAnalyze(repoInput)}
                      className="btn-secondary"
                    >
                      {t("error.retry")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Repo Stats */}
        <Suspense fallback={<div className="skeleton h-32 max-w-3xl mx-auto mb-8 rounded-2xl" />}>
          <RepoStats
            repoUrl={currentRepoUrl}
            visible={!!(analysis || loading)}
            repoData={sharedRepoData}
            languages={analysisVisuals?.languages || null}
            analysisReady={Boolean(analysis)}
          />
        </Suspense>

        {/* Architecture Graph */}
        <Suspense fallback={<div className="skeleton h-64 max-w-3xl mx-auto mb-8 rounded-2xl" />}>
          <ArchitectureGraph
            repoUrl={currentRepoUrl}
            visible={!!analysis}
            treePaths={analysisVisuals?.treePaths || null}
          />
        </Suspense>

        {/* Repo Personality */}
        <Suspense fallback={<div className="skeleton h-48 max-w-3xl mx-auto mb-8 rounded-2xl" />}>
          <RepoPersonality repoUrl={currentRepoUrl} visible={!!analysis} repoData={sharedRepoData} />
        </Suspense>

        {/* Sample analysis banner */}
        {analysis && activeSampleId && !loading && (
          <div className="max-w-4xl lg:max-w-5xl mx-auto mb-4 animate-fade-in">
            <div role="status" className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl bg-subtle border border-line text-sm">
              <span className="badge-status badge-struct inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold">
                {t("samples.badge")}
              </span>
              <span className="text-ink-secondary text-xs flex-1 min-w-[200px]">
                {t("samples.notice")
                  .replace("{repo}", repoName)
                  .replace("{date}", sampleDate || "—")}
              </span>
              <a
                href={currentRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary shrink-0"
              >
                {t("samples.viewRepo")}
              </a>
              <button
                type="button"
                onClick={() => handleAnalyze(currentRepoUrl, { forceRefresh: true })}
                disabled={serviceDisabled}
                className="btn-secondary shrink-0"
              >
                {t("samples.runLive")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSampleId(null);
                  setAnalysis("");
                  setAnalysisScope(null);
                  setAnalysisVisuals(null);
                  setAnalysisLang("");
                  setSharedRepoData(null);
                  setCurrentRepoUrl("");
                  setSampleDate("");
                  fetchedRepoRef.current = "";
                }}
                className="btn-secondary shrink-0"
              >
                {t("samples.clear")}
              </button>
            </div>
          </div>
        )}

        {/* Language mismatch banner */}
        {langMismatch && (
          <div className="max-w-4xl lg:max-w-5xl mx-auto mb-4 animate-fade-in">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-subtle border border-warn/25 text-sm">
              <svg className="w-4.5 h-4.5 text-warn shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-ink-secondary text-xs flex-1">
                {t("analysis.langMismatch")}
              </span>
              <button
                type="button"
                onClick={() => handleAnalyze(currentRepoUrl, { forceRefresh: true })}
                className="btn-secondary shrink-0"
              >
                {t("analysis.reAnalyze")}
              </button>
            </div>
          </div>
        )}

        {analysis && lastFromCache && (
          <div className="max-w-4xl lg:max-w-5xl mx-auto mb-4 animate-fade-in">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-subtle border border-line text-sm">
              <span className="text-xs text-struct">{t("analysis.cache.badge")}</span>
              <span className="text-ink-muted text-xs flex-1">
                {cacheAgeHours !== null
                  ? `${t("analysis.cache.desc")} ${t("analysis.cache.hoursAgo").replace("{hours}", String(Math.max(0, Math.floor(cacheAgeHours))))}`
                  : t("analysis.cache.desc")}
              </span>
              <button
                type="button"
                onClick={() => handleAnalyze(currentRepoUrl, { forceRefresh: true })}
                className="btn-secondary shrink-0"
              >
                {t("analysis.cache.refresh")}
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        {analysis && !loading && (
          <div className="max-w-3xl md:max-w-5xl mx-auto flex justify-end mb-2">
            <Suspense fallback={null}>
              <ShareAnalysis
                analysis={analysis}
                repoUrl={currentRepoUrl}
                analysisScope={analysisScope}
                fallback={analysisFallback}
              />
            </Suspense>
          </div>
        )}
        <Suspense fallback={<div className="max-w-3xl mx-auto space-y-4"><div className="skeleton h-48 rounded-2xl" /><div className="skeleton h-48 rounded-2xl" /></div>}>
          <AnalysisResult
            analysis={analysis}
            analysisScope={analysisScope}
            fallback={analysisFallback}
            loading={loading}
            loadingStage={loadingStage}
            duration={duration}
            repoName={repoName}
            sampleDate={activeSampleId ? sampleDate : ""}
          />
        </Suspense>

      </main>

      {/* Footer */}
      <footer className="border-t border-line mt-8" role="contentinfo">
        <div className="safe-x max-w-6xl mx-auto pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col md:flex-row items-center justify-between gap-2 md:gap-4 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <picture>
              <source srcSet="/logo-k.webp" type="image/webp" />
              <img src="/logo-k.png" alt="" width="20" height="20" className="h-5 w-5 object-contain" />
            </picture>
            <span className="font-display font-bold text-sm">
              <span className="text-ink">{BRAND.name.slice(0, 4)}</span><span className="text-link">{BRAND.name.slice(4)}</span>
            </span>
          </div>

          <p className="text-ink-muted text-center">
            {t("footer.builtWith")} · {t("footer.author")}
          </p>

          <div className="flex items-center gap-1">
            <a href={BRAND.author.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg text-ink-muted hover:text-link transition-colors" title="LinkedIn" aria-label={t("social.linkedin")}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
            </a>
            <a href={BRAND.author.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg text-ink-muted hover:text-ink transition-colors" title="GitHub" aria-label={t("social.githubProfile")}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
            </a>
          </div>
        </div>
      </footer>

      <Suspense fallback={null}>
        <ApiKeyModal
          isOpen={showApiKeyModal}
          onClose={() => setShowApiKeyModal(false)}
          onSuccess={() => setHasUserKey(true)}
        />
      </Suspense>
      <SpeedInsights />
    </div>
  );
}

function App() {
  const shareMatch = window.location.pathname.match(/^\/share\/([^/?#]+)/);
  if (shareMatch) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
        <SharedAnalysis shareId={shareMatch[1]} />
      </Suspense>
    );
  }
  return <AppMain />;
}

export default App
