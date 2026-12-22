# Notas de construção — KodaArq

Este documento resume decisões de arquitetura e limites conhecidos do KodaArq. Para o âmbito do produto e instruções de instalação, ver [README.md](README.md). Para a auditoria que antecedeu o rebrand, ver [docs/AUDIT.md](docs/AUDIT.md).

## Princípios

- **Revisão amostral e honesta:** o KodaArq lê até 8 ficheiros de código/configuração de um repositório público do GitHub. Não é uma auditoria completa nem de segurança.
- **Evidência primeiro:** o relatório lista os ficheiros efetivamente inspecionados e distingue resultados amostrais, cache e fallback apenas de metadados.
- **Chaves locais:** quando o utilizador adiciona uma chave Gemini/OpenRouter, esta fica no `localStorage` do navegador e é enviada diretamente ao fornecedor escolhido.
- **Sem dependências de gráficos:** as visualizações (Language Ring, Health Radar, Architecture Graph, Repo Personality) são SVG nativo em React.
- **Acessibilidade e movimento reduzido:** foco visível, diálogos com gestão de foco, gráficos com alternativa textual e suporte a `prefers-reduced-motion`.

## Estrutura

- `client/` — aplicação React/Vite; `src/brand.js` é a fonte única de marca e chaves de persistência do cliente.
- `server/` — serviços de GitHub, Gemini e OpenRouter, guards de pedidos e testes unitários com `node --test`.
- `api/` — funções serverless da Vercel (`analyze`, `status`, `share`, `badge`).
- `docs/` — auditoria e notas de atualização.

## Engenharia (Fase 3)

- **Rate limit e estado partilhados:** `server/services/sharedStore.js` cria um cliente Upstash Redis quando `KV_REST_API_URL`/`KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_*`) existem. `requestGuards.js` e `serviceState.js` usam esse store e caem para memória local quando não está configurado. O IP é extraído de cabeçalhos de plataforma (`x-real-ip`/`x-vercel-forwarded-for`) e só confia em `x-forwarded-for` com `TRUST_PROXY=1` ou em Vercel.
- **CORS e cabeçalhos:** `apiResponses.js` aceita same-origin e origens em `ALLOWED_ORIGINS`, define `nosniff`, `X-Frame-Options: DENY`, CSP restritiva e `no-store`. `vercel.json` define CSP, HSTS, `Referrer-Policy` e `Permissions-Policy` para todas as rotas.
- **Segredos e logs:** Gemini usa `x-goog-api-key` (servidor e cliente); logs de erro guardam apenas mensagens curtas/estado, nunca corpos de resposta, prompts ou chaves. O README é redigido antes de entrar no prompt e o conteúdo não confiável é delimitado por `UNTRUSTED_*`.
- **Share e badge:** `shareValidation.js` valida UUID, URL GitHub, tamanhos e scope; `api/share/*` e `api/badge/[...slug].js` aplicam limites, rate limit e devolvem erros claros quando o Redis falta.
- **Cliente:** `client/src/lib/githubClient.js` centraliza metadados, linguagens e árvore GitHub com cache curto e deduplicação; `axios` e `react-toastify` foram removidos. Fontes são auto-hospedadas em `client/public/fonts` e o CSS de produção é inline no `index.html`. `/api/analyze` devolve `repoData` (campos permitidos), `languages` e `treePaths` limitados (`server/services/clientVisuals.js`), evitando chamadas GitHub do browser para os gráficos; os intervalos de polling pausam com o separador oculto.
- **Performance medida:** Lighthouse mobile (3 execuções em `vite preview`, Lighthouse 13.4): LCP 2,30–2,44 s, CLS 0,000–0,003, Performance 93–94, Acessibilidade 100, SEO 100; JS inicial 90,4 KB gzip (orçamento <170 KB). Best Practices local 96 por 404 dos scripts `/_vercel/*` no preview; validar no domínio final.
- **Testes e CI:** `node --test` cobre guards, estado partilhado, validação de share/badge, CORS/cabeçalhos, cache GitHub e normalização de URL; `.github/workflows/quality.yml` corre audits, testes, lint e build com actions fixadas por SHA.

## Passos manuais

A lista completa de verificação pós-deploy está em [docs/devto-update.md](docs/devto-update.md), incluindo renomear o repositório, confirmar domínio Vercel, configurar env vars/Redis, rodar Lighthouse em produção e validar o workflow manual.

## Decisões de produto

- **Tema:** dark por defeito com paridade light, via tokens semânticos em `client/src/index.css` (`:root` = light, `.dark` = dark) e alternador no header (`ThemeToggle`, persistido em `localStorage`). O tema é aplicado antes do primeiro render em `client/index.html` para evitar flash.
- **Limite gratuito:** 2 análises por dia no cliente, com proteção adicional no servidor (rate limit por IP e estado partilhado quando configurado).
- **Fallback:** se a IA falhar, o resultado é claramente rotulado como resumo de metadados, sem conclusões de qualidade de código.
- **Privacidade:** segredos comuns são redigidos antes de enviar conteúdo ao fornecedor de IA; o README também é redigido.
