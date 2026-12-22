import { useState } from "react";
import { useI18n } from "../useI18n";
import { BRAND } from "../brand";

function getSectionMeta(key, t) {
  const META = {
    RESUMO_ARQUITETURAL: {
      label: t("section.RESUMO_ARQUITETURAL"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      accent: "text-link",
    },
    STACK: {
      label: t("section.STACK"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      accent: "text-struct",
    },
    PONTOS_FORTES: {
      label: t("section.PONTOS_FORTES"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      accent: "text-ok",
    },
    PONTOS_FRACOS: {
      label: t("section.PONTOS_FRACOS"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      ),
      accent: "text-warn",
    },
    SUGESTOES_MELHORIA: {
      label: t("section.SUGESTOES_MELHORIA"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      accent: "text-link",
    },
    TAREFAS_INICIANTES: {
      label: t("section.TAREFAS_INICIANTES"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
      accent: "text-struct",
    },
  };
  return META[key] || null;
}

function parseSections(text) {
  const EXPECTED_KEYS = [
    "RESUMO_ARQUITETURAL",
    "STACK",
    "PONTOS_FORTES",
    "PONTOS_FRACOS",
    "SUGESTOES_MELHORIA",
    "TAREFAS_INICIANTES",
  ];

  const normalize = (str) =>
    str
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");

  const fuzzyMatch = (raw) => {
    const n = normalize(raw);
    const direct = EXPECTED_KEYS.find((k) => n === k);
    if (direct) return direct;
    const contains = EXPECTED_KEYS.find((k) => n.includes(k) || k.includes(n));
    if (contains) return contains;
    const words = n.split("_").filter(Boolean);
    return EXPECTED_KEYS.find((k) => {
      const kw = k.split("_");
      return words.some((w) => kw.some((ew) => ew.startsWith(w) || w.startsWith(ew)));
    });
  };

  const headerRegex = /^(?:#{2,4}\s+|(?:\d+[.)]\s+)?(?:\*\*))(.+?)(?:\*\*)?\s*$/gm;
  const sections = [];
  let match;
  const headers = [];

  while ((match = headerRegex.exec(text)) !== null) {
    const rawTitle = match[1]
      .replace(/^\d+[.)-]\s*/, "")
      .replace(/\*\*/g, "")
      .replace(/[:：\-—]+$/, "")
      .trim();
    const key = fuzzyMatch(rawTitle) || normalize(rawTitle);
    headers.push({ key, index: match.index, endIndex: match.index + match[0].length });
  }

  if (headers.length < 3) {
    headers.length = 0;
    const simpleRegex = /^##\s+(\S+)/gm;
    while ((match = simpleRegex.exec(text)) !== null) {
      const key = fuzzyMatch(match[1]) || normalize(match[1]);
      headers.push({ key, index: match.index, endIndex: match.index + match[0].length });
    }
  }

  if (headers.length === 0) {
    return [{ key: "RESUMO_ARQUITETURAL", content: text.trim() }];
  }

  for (let i = 0; i < headers.length; i++) {
    const contentStart = headers[i].endIndex;
    const contentEnd = i + 1 < headers.length ? headers[i + 1].index : text.length;
    const content = text.slice(contentStart, contentEnd).trim();
    if (content) {
      sections.push({ key: headers[i].key, content });
    }
  }

  return sections;
}

function renderContent(content) {
  const lines = content.split("\n").filter((l) => l.trim());

  const defListLines = lines.filter((l) => /^\*\*[^*]+\*\*\s*[:：]/.test(l.trim()));
  const isDefList = defListLines.length >= 2;

  const listLines = lines.filter((l) => /^\s*[-*•]\s/.test(l));
  const isList = listLines.length > 0 && listLines.length >= lines.length * 0.4;

  if (isDefList) {
    const items = [];
    let currentItem = null;

    for (const line of lines) {
      const defMatch = line.trim().match(/^\*\*([^*]+)\*\*\s*[:：]\s*(.*)/);
      if (defMatch) {
        if (currentItem) items.push(currentItem);
        currentItem = { label: defMatch[1].trim(), value: defMatch[2].trim() };
      } else if (currentItem) {
        currentItem.value += (currentItem.value ? " " : "") + line.trim();
      } else {
        items.push({ label: null, value: line.trim() });
      }
    }
    if (currentItem) items.push(currentItem);

    return (
      <div className="space-y-3">
        {items.map((item, i) =>
          item.label ? (
            <div key={i} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 text-base">
              <span className="text-ink font-semibold whitespace-nowrap shrink-0">
                {item.label}
              </span>
              <span className="text-ink-secondary leading-relaxed min-w-0 [overflow-wrap:anywhere]">{renderInlineFormatting(item.value)}</span>
            </div>
          ) : (
            <p key={i} className="text-base text-ink-secondary leading-relaxed [overflow-wrap:anywhere]">{renderInlineFormatting(item.value)}</p>
          )
        )}
      </div>
    );
  }

  if (isList) {
    const beforeList = [];
    const listItems = [];
    let seenList = false;
    for (const line of lines) {
      if (/^\s*[-*•]\s/.test(line)) {
        seenList = true;
        listItems.push(line.replace(/^\s*[-*•]\s*/, "").trim());
      } else if (!seenList) {
        beforeList.push(line);
      } else if (listItems.length > 0) {
        listItems[listItems.length - 1] += " " + line.trim();
      }
    }

    return (
      <>
        {beforeList.length > 0 && (
          <div className="text-base text-ink-secondary leading-relaxed space-y-2 mb-3 [overflow-wrap:anywhere]">
            {beforeList.map((line, i) => (
              <p key={i}>{renderInlineFormatting(line)}</p>
            ))}
          </div>
        )}
        <ul className="space-y-3">
          {listItems.map((text, i) => (
            <li key={i} className="flex items-start gap-2.5 text-base text-ink-secondary leading-relaxed">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-ink-muted shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{renderInlineFormatting(text)}</span>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="text-base text-ink-secondary leading-relaxed space-y-2 [overflow-wrap:anywhere]">
      {lines.map((line, i) => (
        <p key={i}>{renderInlineFormatting(line)}</p>
      ))}
    </div>
  );
}

function renderInlineFormatting(text) {
  if (typeof text !== "string") return text;
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <span key={i} className="text-ink font-medium">
          {part.slice(2, -2)}
        </span>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-subtle border border-line text-link text-sm font-mono [overflow-wrap:anywhere]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function LoadingStages({ stage, t }) {
  const isUserKeyFlow = stage === "fetching" || stage === "generating";
  const steps = isUserKeyFlow
    ? [
        { id: "checking", label: t("loading.stage.checking") },
        { id: "fetching", label: t("loading.stage.fetching") },
        { id: "generating", label: t("loading.stage.generating") },
      ]
    : [
        { id: "checking", label: t("loading.stage.checking") },
        { id: "server", label: t("loading.stage.server") },
      ];

  const activeIndex = Math.max(
    0,
    steps.findIndex((step) => step.id === (stage || "checking"))
  );

  return (
    <ol className="space-y-2.5" aria-label={t("loading.stageAria")}>
      {steps.map((step, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className={`flex items-center gap-3 text-sm ${active ? "text-ink font-medium" : done ? "text-ink-secondary" : "text-ink-muted"}`}
          >
            {done ? (
              <svg className="w-4 h-4 text-ok shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : active ? (
              <svg className="w-4 h-4 text-link animate-spin shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <span className="w-4 h-4 flex items-center justify-center shrink-0" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-line-strong" />
              </span>
            )}
            <span>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="panel rounded-xl p-5 sm:p-6 space-y-3">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-7 w-1/2 max-w-xs" />
        <div className="skeleton h-3 w-2/3" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4 lg:gap-6">
        <div className="hidden lg:block space-y-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton h-8 w-full" />
          ))}
        </div>
        <div className="space-y-4">
          <div className="panel rounded-xl p-5 space-y-3">
            <div className="skeleton h-5 w-40" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-11/12" />
            <div className="skeleton h-3 w-4/5" />
          </div>
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3 pt-2">
              <div className="skeleton h-5 w-44" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-10/12" />
              <div className="skeleton h-3 w-9/12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CopyButton({ text, compact = false, label, ariaLabel }) {
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        className="btn-secondary cursor-pointer min-w-11 min-h-11 px-3 shrink-0"
        title={ariaLabel || t("analysis.copyLabel")}
        aria-label={ariaLabel || t("analysis.copyLabel")}
      >
        {copied ? (
          <svg className="w-4 h-4 text-ok" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3" />
          </svg>
        )}
        <span className="sr-only">{copied ? t("analysis.copied") : (label || t("analysis.copy"))}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="btn-secondary cursor-pointer"
      title={t("analysis.copyLabel")}
      aria-label={t("analysis.copyLabel")}
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-ok" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {t("analysis.copied")}
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3" />
          </svg>
          {t("analysis.copy")}
        </>
      )}
    </button>
  );
}

function ExportButton({ text, repoName }) {
  const { t } = useI18n();
  const handleExport = () => {
    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${BRAND.exportPrefix}-${repoName || "analysis"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button
      type="button"
      onClick={handleExport}
      className="btn-secondary cursor-pointer"
      title={t("analysis.exportTitle")}
      aria-label={t("analysis.exportLabel")}
    >
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      {t("analysis.export")}
    </button>
  );
}

function sectionIdFor(key) {
  return "report-" + key.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export default function AnalysisResult({ analysis, analysisScope, fallback = false, loading, loadingStage = "", duration, repoName, sampleDate = "" }) {
  const { t } = useI18n();

  if (loading) {
    return (
      <div
        className="max-w-5xl mx-auto pb-12"
        role="status"
        aria-live="polite"
        aria-label={t("analysis.loadingAria")}
      >
        <div className="panel rounded-xl p-5 mb-4">
          <p className="text-xs font-medium text-ink-muted mb-3">{t("loading.skeletonLabel")}</p>
          <LoadingStages stage={loadingStage} t={t} />
        </div>
        <ReportSkeleton />
      </div>
    );
  }

  if (!analysis) return null;

  const sections = parseSections(analysis);
  const summarySection = sections.find((s) => s.key === "RESUMO_ARQUITETURAL") || sections[0];
  const otherSections = sections.filter((s) => s !== summarySection);
  const navSections = summarySection ? [summarySection, ...otherSections] : otherSections;

  const hasAnalysisScope = Boolean(analysisScope && Array.isArray(analysisScope.filesRead));
  const filesRead = hasAnalysisScope ? analysisScope.filesRead : [];
  const truncatedFiles = Array.isArray(analysisScope?.truncatedFiles) ? analysisScope.truncatedFiles : [];

  const summaryMeta = summarySection
    ? getSectionMeta(summarySection.key, t) || {
        label: t("analysis.summaryTitle"),
        icon: null,
        accent: "text-link",
      }
    : null;

  return (
    <div id="analysis-results" className="max-w-6xl mx-auto pb-12 space-y-5">
      <header className="panel rounded-xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-end gap-4 justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-struct mb-1.5">
            {t("analysis.eyebrow")}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl text-ink tracking-tight break-words">
            {repoName || t("analysis.resultTitle")}
          </h2>
          <p className="mt-2 text-base text-ink font-medium">
            {filesRead.length > 0
              ? t("analysis.basedOnSample").replace("{count}", String(filesRead.length))
              : t("analysis.basedOnSampleUnknown")}
          </p>
          <p className="mt-1 text-sm text-ink-secondary max-w-2xl">
            {sampleDate
              ? t("samples.headerNote").replace("{date}", sampleDate)
              : t("analysis.headerSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="badge-status badge-struct inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-struct" aria-hidden="true" />
            {sampleDate
              ? t("samples.badge")
              : fallback
                ? t("analysis.badge.fallback")
                : hasAnalysisScope
                  ? t("analysis.badge.sampled")
                  : t("analysis.badge.noScope")}
          </span>
          {duration > 0 && (
            <span className="chip inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-ink-muted tabular-nums">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.7} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {(duration / 1000).toFixed(1)}s
            </span>
          )}
          <CopyButton text={analysis} />
          <ExportButton text={analysis} repoName={repoName} />
        </div>
      </header>

      {summarySection && (
        <section
          id={sectionIdFor(summarySection.key)}
          className="report-section panel rounded-xl p-5 sm:p-6 scroll-mt-28"
        >
          <header className="flex items-start gap-3 pb-3 mb-4 border-b border-line">
            <div className={"w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-subtle " + (summaryMeta?.accent || "text-link")} aria-hidden="true">
              {summaryMeta?.icon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                01 / {String(sections.length).padStart(2, "0")}
              </p>
              <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-ink">
                {t("analysis.summaryTitle")}
              </h3>
            </div>
            <CopyButton
              compact
              text={`## ${summaryMeta?.label || t("analysis.summaryTitle")}\n\n${summarySection.content}`}
              ariaLabel={t("analysis.copySectionAria").replace("{section}", t("analysis.summaryTitle"))}
            />
          </header>
          <div className="min-w-0">{renderContent(summarySection.content)}</div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4 lg:gap-6 items-start">
        <nav
          aria-label={t("analysis.reportIndexAria")}
          className="lg:col-start-1 lg:row-start-1 sticky top-12 lg:top-16 z-30 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 py-2 lg:py-0 bg-canvas border-b border-line lg:border-0 lg:bg-transparent"
        >
          <div className="lg:panel lg:rounded-xl lg:p-3">
            <div className="hidden lg:flex px-2 pb-2.5 items-center justify-between">
              <p className="text-xs font-semibold text-ink-muted">
                {t("analysis.reportIndex")}
              </p>
              <span className="font-mono text-xs text-ink-muted tabular-nums">{String(navSections.length).padStart(2, "0")}</span>
            </div>
            <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
              {navSections.map((section, index) => {
                const meta = getSectionMeta(section.key, t);
                const isSummary = section === summarySection;
                const label = isSummary ? t("analysis.summaryTitle") : (meta?.label || section.key.replace(/_/g, " "));
                const sectionId = sectionIdFor(section.key);
                return (
                  <a
                    key={sectionId}
                    href={"#" + sectionId}
                    className="group inline-flex shrink-0 lg:w-full min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
                  >
                    <span className="font-mono text-xs text-ink-muted group-hover:text-struct tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="whitespace-nowrap lg:whitespace-normal">{label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </nav>

        <aside className="lg:col-start-1 lg:row-start-2 min-w-0">
          <section className="panel-subtle rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-ink-secondary">
                {t("analysis.filesReadTitle")}
              </p>
              <span className="font-mono text-xs text-struct tabular-nums">{hasAnalysisScope ? filesRead.length : "—"}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {fallback
                ? t("analysis.evidence.fallback")
                : hasAnalysisScope
                  ? t("analysis.evidence.sampled")
                  : t("analysis.evidence.noScope")}
            </p>
            {hasAnalysisScope && filesRead.length > 0 && (
              <ul className="mt-3 border-t border-line pt-3 space-y-2">
                {filesRead.map((path) => (
                  <li key={path} className="flex items-start gap-2 text-xs font-mono leading-relaxed text-ink-secondary break-all">
                    <span className="mt-1.5 h-1 w-1 rounded-full bg-struct shrink-0" aria-hidden="true" />
                    <span>{path}{truncatedFiles.includes(path) ? t("analysis.truncatedSuffix") : ""}</span>
                  </li>
                ))}
              </ul>
            )}
            {hasAnalysisScope && analysisScope?.treeTruncated && (
              <p className="mt-3 text-xs text-warn">
                {t("analysis.treeTruncated")}
              </p>
            )}
          </section>
        </aside>

        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 min-w-0">
          {otherSections.length === 0 ? (
            <p className="text-sm text-ink-muted">{t("analysis.partialNotice")}</p>
          ) : (
            otherSections.map((section, index) => {
              const meta = getSectionMeta(section.key, t) || {
                label: section.key.replace(/_/g, " "),
                icon: (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ),
                accent: "text-ink-muted",
              };
              const sectionId = sectionIdFor(section.key);
              const number = sections.indexOf(section) + 1;

              return (
                <section
                  id={sectionId}
                  key={sectionId}
                  className="report-section scroll-mt-32 py-5 border-t border-line first:border-t-0 first:pt-0"
                  style={{ animationDelay: `${Math.min(index * 40, 200)}ms` }}
                >
                  <header className="flex items-start gap-3 pb-3 mb-3">
                    <div className={"w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-subtle " + meta.accent} aria-hidden="true">
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-xs text-ink-muted tabular-nums">
                        {String(number).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}
                      </p>
                      <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-ink">
                        {meta.label}
                      </h3>
                    </div>
                    <CopyButton
                      compact
                      text={`## ${meta.label}\n\n${section.content}`}
                      ariaLabel={t("analysis.copySectionAria").replace("{section}", meta.label)}
                    />
                  </header>
                  <div className="min-w-0">{renderContent(section.content)}</div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
