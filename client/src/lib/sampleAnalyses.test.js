import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_IDS, listSampleSummaries, loadSampleAnalysis } from "./sampleAnalyses.js";
import { SAMPLE_ANALYSES } from "./sampleAnalysesData.js";

const REQUIRED_SECTIONS = [
  "## RESUMO_ARQUITETURAL",
  "## STACK",
  "## PONTOS_FORTES",
  "## PONTOS_FRACOS",
  "## SUGESTOES_MELHORIA",
  "## TAREFAS_INICIANTES",
];

test("exposes two sample analyses with localized summaries", () => {
  assert.equal(SAMPLE_IDS.length, 2);
  for (const lang of ["en", "pt"]) {
    const summaries = listSampleSummaries(lang);
    assert.equal(summaries.length, 2);
    for (const summary of summaries) {
      assert.ok(summary.repoPath.includes("/"));
      assert.ok(summary.tagline.trim().length > 0);
      assert.ok(summary.summary.trim().length > 0);
    }
  }
});

test("each sample has complete review sections in both languages and a bounded scope", async () => {
  for (const id of SAMPLE_IDS) {
    for (const lang of ["en", "pt"]) {
      const sample = await loadSampleAnalysis(id, lang);
      assert.ok(sample, `${id}/${lang} should load`);
      assert.equal(sample.analysisLang, lang);
      assert.ok(sample.analysisScope.filesRead.length > 0);
      assert.ok(sample.analysisScope.filesRead.length <= 8, "samples must stay within the 8-file bound");
      assert.ok(Array.isArray(sample.visuals.treePaths) && sample.visuals.treePaths.length > 0);
      assert.ok(sample.visuals.languages && Object.keys(sample.visuals.languages).length > 0);
      for (const section of REQUIRED_SECTIONS) {
        assert.ok(sample.analysis.includes(section), `${id}/${lang} missing ${section}`);
      }
    }
  }
});

test("sample texts are grounded in the listed inspected files", () => {
  for (const sample of SAMPLE_ANALYSES) {
    for (const lang of ["en", "pt"]) {
      const text = sample.analyses[lang];
      const firstFile = sample.analysisScope.filesRead[0];
      assert.ok(text.includes(firstFile), `${sample.id}/${lang} should mention ${firstFile}`);
    }
  }
});

test("unknown sample ids resolve to null", async () => {
  assert.equal(await loadSampleAnalysis("does-not-exist", "en"), null);
  assert.equal(await loadSampleAnalysis("__proto__", "pt"), null);
});
