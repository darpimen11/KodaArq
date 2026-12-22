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
    // Verbatim lines from the pre-generated Express sample review (RESUMO_ARQUITETURAL).
    excerpt: {
      en: [
        "Inspected sample (8 files, bounded): `package.json`, four MVC example controllers (`examples/mvc/controllers/main/index.js`, `examples/mvc/controllers/pet/index.js`, `examples/mvc/controllers/user-pet/index.js`, `examples/mvc/controllers/user/index.js`), `examples/auth/index.js`, `examples/content-negotiation/index.js` and `examples/cookie-sessions/index.js`.",
        "The sampled files show Express used as the host application in examples: `var express = require('../..')`, `app.use(express.urlencoded())`, `app.set('view engine', 'ejs')`, and handlers delegating to `res.render`, `res.redirect` and `res.format`.",
      ],
      pt: [
        "Amostra inspecionada (8 ficheiros, limitada): `package.json`, quatro controladores de exemplo MVC (`examples/mvc/controllers/main/index.js`, `examples/mvc/controllers/pet/index.js`, `examples/mvc/controllers/user-pet/index.js`, `examples/mvc/controllers/user/index.js`), `examples/auth/index.js`, `examples/content-negotiation/index.js` e `examples/cookie-sessions/index.js`.",
        "Os ficheiros amostrados mostram o Express usado como aplicação anfitriã nos exemplos: `var express = require('../..')`, `app.use(express.urlencoded())`, `app.set('view engine', 'ejs')` e handlers que delegam em `res.render`, `res.redirect` e `res.format`.",
      ],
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
