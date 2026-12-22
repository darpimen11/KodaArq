/**
 * Lightweight landing-page metadata for the built-in sample analyses.
 * Kept separate from the full texts so the initial bundle stays small.
 */
export const SAMPLE_META = [
  {
    id: "express",
    repoPath: "expressjs/express",
    snapshotDate: "2026-12-22",
    tagline: {
      en: "Node.js web framework · 8 bounded example files",
      pt: "Framework web Node.js · 8 ficheiros de exemplo",
    },
    summary: {
      en: "Sampled MVC controllers, session auth and content negotiation examples from the Express repo.",
      pt: "Exemplos amostrados de controladores MVC, autenticação com sessão e negociação de conteúdo do repositório Express.",
    },
  },
  {
    id: "preact",
    repoPath: "preactjs/preact",
    snapshotDate: "2026-12-22",
    tagline: {
      en: "UI library · 8 bounded files, 1 truncated",
      pt: "Biblioteca de UI · 8 ficheiros, 1 truncado",
    },
    summary: {
      en: "Sampled hooks, React compatibility layer, JSX runtime and test utilities from Preact.",
      pt: "Amostra de hooks, camada de compatibilidade React, runtime JSX e utilitários de teste do Preact.",
    },
  },
];
