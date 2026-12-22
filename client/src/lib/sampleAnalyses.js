import { SAMPLE_META } from "./sampleAnalysesMeta.js";

export { SAMPLE_META };

export const SAMPLE_IDS = SAMPLE_META.map((sample) => sample.id);

function normalizeLang(lang) {
  return lang === "pt" ? "pt" : "en";
}

/**
 * Sync metadata for rendering the sample cards on the landing page.
 * Does not load the full analysis texts.
 */
export function listSampleSummaries(lang = "en") {
  const normalizedLang = normalizeLang(lang);
  return SAMPLE_META.map((sample) => ({
    id: sample.id,
    repoPath: sample.repoPath,
    snapshotDate: sample.snapshotDate,
    tagline: sample.tagline[normalizedLang],
    summary: sample.summary[normalizedLang],
    excerpt: sample.excerpt?.[normalizedLang] || [],
  }));
}

/**
 * Lazily loads a full built-in sample analysis. The heavy text + GitHub
 * snapshot live in a separate chunk so they never enter the initial bundle.
 */
export async function loadSampleAnalysis(sampleId, lang = "en") {
  const meta = SAMPLE_META.find((item) => item.id === sampleId);
  if (!meta) return null;

  const { SAMPLE_ANALYSES } = await import("./sampleAnalysesData.js");
  const sample = SAMPLE_ANALYSES.find((item) => item.id === sampleId);
  if (!sample) return null;

  const normalizedLang = normalizeLang(lang);
  return {
    id: sample.id,
    repoUrl: sample.repoUrl,
    repoPath: sample.repoPath,
    snapshotDate: sample.snapshotDate,
    analysis: sample.analyses[normalizedLang],
    analysisLang: normalizedLang,
    analysisScope: {
      filesRead: [...sample.analysisScope.filesRead],
      truncatedFiles: [...sample.analysisScope.truncatedFiles],
      treeTruncated: Boolean(sample.analysisScope.treeTruncated),
    },
    visuals: {
      repoData: {
        ...sample.visuals.repoData,
        owner: sample.visuals.repoData.owner ? { ...sample.visuals.repoData.owner } : undefined,
        license: sample.visuals.repoData.license ? { ...sample.visuals.repoData.license } : null,
        topics: [...sample.visuals.repoData.topics],
      },
      languages: { ...sample.visuals.languages },
      treePaths: [...sample.visuals.treePaths],
    },
  };
}
