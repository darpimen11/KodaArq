import { useState, useEffect } from "react";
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
      border: "border-line",
      iconBg: "bg-soft text-link",
    },
    STACK: {
      label: t("section.STACK"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      border: "border-line",
      iconBg: "bg-soft text-struct",
    },
    PONTOS_FORTES: {
      label: t("section.PONTOS_FORTES"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      border: "border-ok/25",
      iconBg: "bg-ok/10 text-ok",
    },
    PONTOS_FRACOS: {
      label: t("section.PONTOS_FRACOS"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
      ),
      border: "border-warn/25",
      iconBg: "bg-warn/10 text-warn",
    },
    SUGESTOES_MELHORIA: {
      label: t("section.SUGESTOES_MELHORIA"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      border: "border-line",
      iconBg: "bg-soft text-link",
    },
    TAREFAS_INICIANTES: {
      label: t("section.TAREFAS_INICIANTES"),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
      border: "border-line",
      iconBg: "bg-soft text-struct",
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
    // Direct match
    const direct = EXPECTED_KEYS.find((k) => n === k);
    if (direct) return direct;
    // Contains match
    const contains = EXPECTED_KEYS.find((k) => n.includes(k) || k.includes(n));
    if (contains) return contains;
    // Word overlap match
    const words = n.split("_").filter(Boolean);
    return EXPECTED_KEYS.find((k) => {
      const kw = k.split("_");
      return words.some((w) => kw.some((ew) => ew.startsWith(w) || w.startsWith(ew)));
    });
  };

  // Split on any ## header (the server normalizes to this format)
  // Also handle ### and #### just in case, and bold **Section** headers
  const headerRegex = /^(?:#{2,4}\s+|(?:\d+[.)]\s+)?(?:\*\*))(.+?)(?:\*\*)?\s*$/gm;
  const sections = [];
  let match;

  // Collect all header positions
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

  // Also try splitting by clean "## KEY" if headerRegex didn't find enough
  if (headers.length < 3) {
    headers.length = 0; // reset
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

  // Detect definition-list style: lines like "**Label**: Description" or "**Label**\nDescription"
  const defListLines = lines.filter((l) => /^\*\*[^*]+\*\*\s*[:：]/.test(l.trim()));
  const isDefList = defListLines.length >= 2;

  // Detect if majority of non-empty lines are list items
  const listLines = lines.filter((l) => /^\s*[-*•]\s/.test(l));
  const isList = listLines.length > 0 && listLines.length >= lines.length * 0.4;

  if (isDefList) {
    // Render as definition list (Stack section style)
    const items = [];
    let currentItem = null;

    for (const line of lines) {
      const defMatch = line.trim().match(/^\*\*([^*]+)\*\*\s*[:：]\s*(.*)/);
      if (defMatch) {
        if (currentItem) items.push(currentItem);
        currentItem = { label: defMatch[1].trim(), value: defMatch[2].trim() };
      } else if (currentItem) {
        // Continuation line
        currentItem.value += (currentItem.value ? " " : "") + line.trim();
      } else {
        items.push({ label: null, value: line.trim() });
      }
    }
    if (currentItem) items.push(currentItem);

    return (
      <div className="space-y-2.5">
        {items.map((item, i) =>
          item.label ? (
            <div key={i} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 text-sm">
              <span className="text-ink font-semibold whitespace-nowrap shrink-0">
                {item.label}
              </span>
              <span className="text-ink-muted leading-relaxed">{renderInlineFormatting(item.value)}</span>
            </div>
          ) : (
            <p key={i} className="text-sm text-ink-muted leading-relaxed">{renderInlineFormatting(item.value)}</p>
          )
        )}
      </div>
    );
  }

  if (isList) {
    // Render mixed content: paragraphs above the list + the list
    const beforeList = [];
    const listItems = [];
    let seenList = false;
    for (const line of lines) {
      if (/^\s*[-*•]\s/.test(line)) {
        seenList = true;
        listItems.push(line.replace(/^\s*[-*•]\s*/, "").trim());
      } else if (!seenList) {
        beforeList.push(line);
      } else {
        // text after a list item — append to last item
        if (listItems.length > 0) {
          listItems[listItems.length - 1] += " " + line.trim();
        }
      }
    }

    return (
      <>
        {beforeList.length > 0 && (
          <div className="text-sm text-ink-muted leading-relaxed space-y-2 mb-3">
            {beforeList.map((line, i) => (
              <p key={i}>{renderInlineFormatting(line)}</p>
            ))}
          </div>
        )}
        <ul className="space-y-2.5">
          {listItems.map((text, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-ink-muted leading-relaxed group">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0 opacity-40 group-hover:opacity-70 transition-opacity" />
              <span>{renderInlineFormatting(text)}</span>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="text-sm text-ink-muted leading-relaxed space-y-2">
      {lines.map((line, i) => (
        <p key={i}>{renderInlineFormatting(line)}</p>
      ))}
    </div>
  );
}

function renderInlineFormatting(text) {
  if (typeof text !== "string") return text;
  // Handle **bold** and `code` inline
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
        <code key={i} className="px-1.5 py-0.5 rounded bg-subtle border border-line text-link text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function LoadingMessages() {
  const [msgIndex, setMsgIndex] = useState(0);
  const { t } = useI18n();

  const messages = [
    t("analysis.loading1"), t("analysis.loading2"),
    t("analysis.loading3"), t("analysis.loading4"),
    t("analysis.loading5"), t("analysis.loading6"),
    t("analysis.loading7"), t("analysis.loading8"),
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [messages.length]);

  return (
    <div className="h-5 overflow-hidden" aria-live="polite">
      <p className="text-sm animate-fade-in" key={msgIndex}>
        {messages[msgIndex]}
      </p>
    </div>
  );
}

function SkeletonCard({ delay = 0 }) {
  return (
    <div className="rounded-xl panel p-5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-8 h-8 rounded-lg" />
        <div className="skeleton h-4 w-36" />
      </div>
      <div className="space-y-2.5">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-11/12" />
        <div className="skeleton h-3 w-4/5" />
        <div className="skeleton h-3 w-9/12" />
      </div>
    </div>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };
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
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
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

export default function AnalysisResult({ analysis, analysisScope, fallback = false, loading, duration, repoName, sampleDate = "" }) {
  const { t } = useI18n();
  if (loading) {
    return (
      <div
        className="max-w-5xl mx-auto pb-12 space-y-4"
        role="status"
        aria-live="polite"
        aria-label={t("analysis.loadingAria")}
      >
        <div className="flex flex-col items-center justify-center gap-4 mb-8 text-ink-muted">
          <div className="relative w-20 h-20" aria-hidden="true">
            <div className="absolute inset-0 rounded-full border border-line" />
            <div className="absolute inset-2 rounded-full border border-line border-t-link animate-spin" style={{ animationDuration: "1.6s" }} />
            <div className="absolute inset-5 rounded-full border border-line border-b-struct animate-spin" style={{ animationDuration: "2.4s", animationDirection: "reverse" }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="h-2.5 w-2.5 rounded-full bg-struct" />
            </div>
          </div>
          <LoadingMessages />
          <p className="text-[11px] uppercase tracking-[0.22em] text-ink-muted">
            {t("analysis.collectingEvidence")}
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} delay={i * 70} />)}
        </div>
      </div>
    );
  }

  if (!analysis) return null;

  const sections = parseSections(analysis);
  const hasAnalysisScope = Boolean(analysisScope && Array.isArray(analysisScope.filesRead));
  const filesRead = hasAnalysisScope ? analysisScope.filesRead : [];
  const truncatedFiles = Array.isArray(analysisScope?.truncatedFiles) ? analysisScope.truncatedFiles : [];

  return (
    <div id="analysis-results" className="max-w-6xl mx-auto pb-16 space-y-5">
      <header className="panel rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-end gap-5 justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-struct mb-2">
            {t("analysis.eyebrow")}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl text-ink tracking-tight break-words">
            {repoName || t("analysis.resultTitle")}
          </h2>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl">
            {t("analysis.subtitle")}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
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

      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4 lg:gap-5 items-start">
        <aside className="lg:sticky lg:top-24 space-y-3 min-w-0">
          <nav aria-label={t("analysis.reportIndexAria")} className="panel rounded-2xl p-3">
            <div className="px-2 pb-2.5 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                {t("analysis.reportIndex")}
              </p>
              <span className="font-mono text-[10px] text-ink-muted">{String(sections.length).padStart(2, "0")}</span>
            </div>
            <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {sections.map((section, index) => {
                const meta = getSectionMeta(section.key, t);
                const label = meta?.label || section.key.replace(/_/g, " ");
                const sectionId = "report-" + section.key.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                return (
                  <a
                    key={sectionId}
                    href={"#" + sectionId}
                    className="group inline-flex shrink-0 lg:w-full min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                  >
                    <span className="font-mono text-[10px] text-ink-muted group-hover:text-struct tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="whitespace-nowrap lg:whitespace-normal">{label}</span>
                  </a>
                );
              })}
            </div>
          </nav>

          <section className="panel-subtle rounded-2xl p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                {t("analysis.evidenceWindow")}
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
              <details className="mt-3 border-t border-line pt-3 group">
                <summary className="cursor-pointer list-none flex min-h-11 items-center justify-between gap-2 text-xs font-medium text-ink hover:text-link">
                  <span>{t("analysis.inspectedFiles")}</span>
                  <span className="text-ink-muted group-open:rotate-180 transition-transform" aria-hidden="true">⌄</span>
                </summary>
                <ul className="mt-2 space-y-1.5">
                  {filesRead.map((path) => (
                    <li key={path} className="flex items-start gap-2 text-[10px] font-mono leading-relaxed text-ink-muted break-all">
                      <span className="mt-1 h-1 w-1 rounded-full bg-struct/70 shrink-0" aria-hidden="true" />
                      <span>{path}{truncatedFiles.includes(path) ? t("analysis.truncatedSuffix") : ""}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {hasAnalysisScope && analysisScope?.treeTruncated && (
              <p className="mt-3 text-[10px] text-warn">
                {t("analysis.treeTruncated")}
              </p>
            )}
          </section>
        </aside>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 min-w-0">
          {sections.map((section, index) => {
            const meta = getSectionMeta(section.key, t) || {
              label: section.key.replace(/_/g, " "),
              icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ),
              border: "border-line",
              iconBg: "bg-subtle text-ink-muted",
            };
            const isPaired = section.key === "PONTOS_FORTES" || section.key === "PONTOS_FRACOS";
            const sectionId = "report-" + section.key.toLowerCase().replace(/[^a-z0-9]+/g, "-");

            return (
              <section
                id={sectionId}
                key={sectionId}
                className={"scroll-mt-28 min-w-0 rounded-2xl border " + meta.border + " panel p-4 sm:p-5 " + (isPaired ? "" : "md:col-span-2")}
              >
                <header className="flex items-start gap-3 pb-4 mb-4 border-b border-line">
                  <div className={"w-9 h-9 rounded-xl " + meta.iconBg + " flex items-center justify-center shrink-0"} aria-hidden="true">
                    {meta.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] tracking-[0.16em] text-ink-muted tabular-nums">
                      {String(index + 1).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 text-base sm:text-lg font-semibold tracking-tight text-ink">
                      {meta.label}
                    </h3>
                  </div>
                </header>
                <div className="min-w-0">{renderContent(section.content)}</div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
