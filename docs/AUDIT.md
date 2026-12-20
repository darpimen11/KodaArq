# Auditoria Fase 0 — Rebrand RepoLens AI → KodaArq

> **Estado:** apenas diagnóstico (só leitura). Nenhuma alteração de código da aplicação foi feita. Este documento é o único artefacto criado e antecede qualquer aprovação das Fases 1–3.

- **Repositório:** `/home/darpimen11/Documents/RepoLens.AI`
- **Branch / commit:** `main` · `f608561` (working tree limpo antes da auditoria)
- **Data:** 2026-12-20
- **Objetivo:** auditar produto, UI/UX, acessibilidade, performance, segurança/engenharia e ocorrências de marca para preparar o rebrand **RepoLens AI → KodaArq**.
- **Formato de entrega:** relatório único em português, com achados classificados por severidade, evidência por `ficheiro:linha` e correção recomendada; paragem explícita no fim para aprovação.

---

## 1. Escopo e definição de severidades

A auditoria cobre as seis áreas pedidas:

| Área | Conteúdo auditado |
|---|---|
| **A — Produto e mensagem** | Promessas, copy de marketing, fluxo de análise, limites, fallback, i18n, partilha, honestidade da copy |
| **B — UI/UX e design system** | Tokens, tipografia, cores, componentes, estados, animações, componentes órfãos |
| **C — Acessibilidade** | Semântica, teclado, foco, ARIA, contraste, `lang`, `prefers-reduced-motion`, `prefers-color-scheme` |
| **D — Performance** | Bundle, fontes, imagens, animações, polling, chamadas de rede, orçamento LCP/CLS/JS |
| **E — Engenharia e segurança** | Segredos, validação/SSRF, rate limiting, endpoints, dependências, testes, CI/CD |
| **F — Ocorrências de marca** | Todo o rasto de `RepoLens`/`repolens` no código, metadata, docs, workflows e assets |

**Escala de severidade usada:**

- **P0** — bloqueante crítico (segredo exposto, perda de dados, quebra total, risco legal imediato). **Nenhum P0 confirmado.**
- **P1** — alto: risco de segurança/custo/abuso, funcionalidade relevante quebrada, promessa enganosa central, barreira de acessibilidade grave, orçamento de performance em risco não controlado.
- **P2** — médio: bug localizado, dívida de i18n/design/acessibilidade, risco moderado de performance/manutenção, lacuna de testes/CI.
- **P3** — baixo: higiene, polimento, documentação, limpeza de código morto.

---

## 2. Metodologia e limitações

### O que foi feito

- Leitura estática integral dos ficheiros relevantes de:
  - cliente: `client/index.html`, `client/src/App.jsx`, `main.jsx`, `index.css`, `i18n-context.js`, `i18n.jsx`, `useI18n.js`, `constants/config.js`, `lib/apiKeyStorage.js`, `lib/geminiClient.js`, `lib/githubClient.js`, hooks e todos os componentes em `client/src/components/`;
  - servidor/API: `server/index.js`, `server/routes/analyze.js`, `server/controllers/analyzeController.js`, `server/services/*`, `api/*`, `server/scripts/manual-gemini-check.js`, `server/.env.example`;
  - configuração/CI/docs: `package.json` (root/client/server), `package-lock.json` (root/server), `vercel.json`, `client/vite.config.js`, `client/eslint.config.js`, `.gitignore`, `.github/workflows/*`, `README.md`, `Building.md`, `client/README.md`.
- Execução de verificações:
  - `cd client && npm run build` — build de produção concluído com sucesso;
  - `cd client && npm run lint` — sem erros;
  - `cd server && npm test` — 6/6 testes passam;
  - `npm audit --audit-level=high` em root, `client` e `server`;
  - cálculo matemático de contraste WCAG 2.x para os tokens de cor sobre a superfície escura `#090c11` (com alpha compositing quando aplicável);
  - pesquisa exaustiva case-insensitive de `repolens` (excluindo `.git`, `node_modules`, `dist`, `package-lock.json` e este relatório).

### Limitações (importante)

- **Não foi feita auditoria em browser real.** Não há medição de LCP, CLS, INP, Lighthouse, leitor de ecrã nem testes manuais de teclado. Os valores de LCP/CLS são **não medidos**; os riscos de performance abaixo são estáticos, derivados do código e do build.
- **Contraste** foi calculado sobre os tokens; em gradientes, imagens de fundo, `backdrop-filter` e opacidades variáveis o valor real pode variar.
- **Histórico Git** não foi auditado à procura de segredos antigos; apenas os ficheiros rastreados atuais.
- A revisão de segurança é uma **auditoria de configuração/código** de âmbito limitado, não uma certificação nem uma auditoria de penetração.
- Nenhum comando de correção (`npm audit fix`, alterações de ficheiros, renomeações) foi executado.

---

## 3. Sumário executivo

O projeto está funcional e com boa base técnica em vários pontos (validação de URL no servidor, limites de amostragem, redação de segredos em ficheiros fonte, fallback honesto, code-splitting, lint limpo, testes do servidor a passar, bundle JS inicial dentro do orçamento). Contudo, existem **lacunas materiais** a resolver antes/durante o rebrand:

1. **Copy de marketing desalinhada com o produto real** — SEO/meta diz "any GitHub repository", "deep analysis", "in seconds"; a UI promete "6 camadas de leitura" e "<10s" mas o loading diz "Estimativa: 30s"; o produto faz revisão **amostral de até 8 ficheiros** e não uma auditoria completa. O próprio README já reconhece as limitações, mas a UI/meta não.
2. **Segurança/custo do backend** — a quota gratuita (2/dia) é só de cliente (`localStorage` + cookie) e contornável; `/api/analyze` não tem autenticação nem rate limit persistente; `requestGuards`/`serviceState` vivem em memória (ineficazes em Vercel serverless multi-instância) e o IP pode ser falsificado via `x-forwarded-for` em execução standalone. `/api/share/save` aceita payloads sem limite de tamanho e sem rate limit.
3. **Dependências vulneráveis no lockfile raiz** — `npm audit` na raiz acusa **5 vulnerabilidades (1 crítica `proxy-addr`, 3 altas `axios`/`body-parser`/`follow-redirects`, 1 moderada `qs`)**, e o CI só audita `client/` e `server/`.
4. **Segredo do utilizador** — a chave pessoal fica em `localStorage` e é enviada diretamente do browser para Gemini/OpenRouter, com a chave em `?key=` na URL (Gemini); não há CSP nem cabeçalhos de segurança no HTML/Vercel. A promessa "nunca é enviada para os nossos servidores" é verdadeira, mas o risco XSS/localStorage deve ser mitigado e documentado.
5. **Acessibilidade** — contrastes falham AA em botões primários (`branco sobre #cf7f49 = 3.10:1`), textos muted com opacidade (`3.46:1`, `3.07:1`, `2.43:1`), `white` sobre `primary-light` (`1.85:1`), modal sem `role="dialog"`/ESC/focus trap/botão fechar com nome acessível, `html lang="en"` nunca sincronizado com o toggle, gráficos SVG interativos apenas com rato, animações JS/SMIL que ignoram `prefers-reduced-motion`, e ausência total de suporte a `prefers-color-scheme`.
6. **Bug funcional relevante** — inputs com pontos são rejeitados na validação (`vercel/next.js`, que é literalmente um dos exemplos sugeridos pela própria app, falha em `RepoForm` e `githubClient`).
7. **Marca RepoLens espalhada por 30+ locais** — além da UI (`App`, `SharedAnalysis`, export, modal), aparece em `index.html` (SEO/OG/JSON-LD), `README.md`, `Building.md`, workflow de PR, badge SVG do servidor, fallback do modelo, User-Agent GitHub, chaves de `localStorage`/cookie/evento, nome do pacote raiz e imagens `/rpl_ai.png`.

### 3.1 Gates técnicos medidos

| Gate / verificação | Resultado | Evidência |
|---|---|---|
| Build de produção | ✅ Passa | `vite v7.3.8`, 119 módulos, `built in 3.63s` |
| JS inicial vs orçamento `< 170 KB gzip` | ✅ **119.04 KB gzip** (367.49 KB bruto) | `client/dist/assets/index-BoYhkW57.js` |
| CSS inicial | ✅ 15.66 KB gzip (97.74 KB bruto) | `client/dist/assets/index-B7QnNLt2.css` |
| HTML | 3.03 KB (1.09 KB gzip) | `client/dist/index.html` |
| Lint cliente | ✅ Sem erros | `npm run lint` (ESLint 9) |
| Testes servidor | ✅ 6/6 passam | `node --test services/*.test.js` (`repositoryFiles.test.js`) |
| Testes cliente/API/controllers | ❌ Inexistentes | `client/package.json:6-11`, `server/package.json:6-8`, `.github/workflows/quality.yml` |
| `npm audit` cliente | ✅ 0 vulnerabilidades | `client/` |
| `npm audit` servidor | ✅ 0 vulnerabilidades | `server/` |
| `npm audit` raiz | ❌ **5 vulnerabilidades** (1 crítica, 3 altas, 1 moderada) | lockfile raiz; ver P1-04 |
| LCP `< 2.5s` | ⏳ **Não medido** | Requer browser real / Lighthouse em Fase 3 |
| CLS `< 0.1` | ⏳ **Não medido** | Requer browser real / Lighthouse em Fase 3 |
| `prefers-reduced-motion` | ⚠️ Parcial (CSS sim; JS/SMIL não) | `index.css:306-332`; ver P2-05 |
| `prefers-color-scheme` | ❌ Não suportado | Nenhuma ocorrência em `client/src` ou `client/index.html` |

### 3.2 Contagem de achados

| Severidade | Quantidade |
|---|---:|
| P0 | 0 |
| P1 | 9 |
| P2 | 12 |
| P3 | 4 |

---

## 4. Achados P0

**Nenhum achado P0 confirmado.**

Não foram encontrados segredos reais rastreados no repositório (apenas placeholders em `server/.env.example`), nem perda de dados ou quebra total do fluxo principal. Os riscos mais graves são P1 e estão detalhados abaixo.

---

## 5. Achados P1

### [P1-01] Promessas de marketing e badges contradizem o âmbito real (revisão amostral)

- **Evidência:**
  - `client/index.html:10` — `"RepoLens AI analyzes any GitHub repository with AI ... in seconds."`
  - `client/index.html:17-18,25-26,36,57` — `"Understand any GitHub repo in seconds"`, `"AI-powered deep analysis"`, JSON-LD com `"deep analysis"`.
  - `client/src/i18n-context.js:7,11,214,218` — `"Understand any GitHub repository in seconds"` / `"qualquer repositório público ... em segundos"`.
  - `client/src/App.jsx:102-106` — `heroStats`: `"6 analysis layers"`, `"<10s target turnaround"`.
  - `client/src/i18n-context.js:143,349` — mensagens de loading: `"Estimate: 30s"` / `"Estimativa: 30s"` (contradiz `<10s`).
  - `client/src/App.jsx:555` — badge `"profundo" / "deep"`.
  - `client/src/components/RepoPersonality.jsx:293-299,537,674-678` — percentagens de "match"/"confidence" e scores heurísticos apresentados como resultado com aparência de medição; `HealthRadar.jsx:17-68` calcula scores heurísticos sem explicar metodologia.
  - `api/badge/[...slug].js:5-22,62-65` — score "RepoLens" trivial (stars máx. 40, README > 100 chars = 25, topics = 20, licença = 15) apresentado como `/100`.
  - O README é honesto (`README.md:38-46`: amostra de até 8 ficheiros, não é auditoria de segurança), mas a UI/SEO não refletem isso.
- **Impacto:** expectativa errada do utilizador, perda de confiança quando a análise só lê 8 ficheiros, risco reputacional para o rebrand KodaArq; "Score" e "personality" podem ser lidos como avaliação objetiva.
- **Correção recomendada:** alinhar toda a copy pública com o produto real: "amostra de até 8 ficheiros", "revisão técnica amostral", "não é auditoria de segurança", remover "any/deep/in seconds" absolutos, substituir `<10s >` por expectativa realista ou remover, renomear "Score" para "sinal heurístico" com nota de metodologia e disclaimer; ajustar meta/OG/JSON-LD no rebrand.

### [P1-02] Quota gratuita e rate limiting do backend são contornáveis / ineficazes em produção

- **Evidência:**
  - `client/src/lib/apiKeyStorage.js:49-115` — contagem de uso (2 pedidos) em `localStorage` + cookie `repolens_usage_cookie`; qualquer utilizador pode editar/limpar; o servidor não valida nada disso.
  - `client/src/hooks/useUsageTracker.js:48-50` e `client/src/App.jsx:269-272` — limite aplicado só no cliente.
  - `server/services/requestGuards.js:1-77` — rate limit (15/min, 2 concorrentes) em `Map` em memória; perde-se em cold start e não é partilhado entre instâncias serverless Vercel.
  - `server/services/requestGuards.js:12-28` — `getClientIp` aceita cegamente o primeiro `x-forwarded-for` (falsificável em servidor standalone / por trás de proxies mal configurados).
  - `server/services/serviceState.js:3-7` — estado de indisponibilidade por quota também em memória, inconsistente entre instâncias.
  - `api/status.js:18-29` e `server/index.js:30-43` — o estado exposto pode variar consoante a instância que responde.
  - `/api/analyze` (`api/analyze.js:12`, `server/controllers/analyzeController.js:73-82`) não exige sessão/token nem origens confiáveis; qualquer `curl` externo pode consumir a chave `GEMINI_API_KEY`/`OPENROUTER_API_KEY` do sistema até ao limite de instância.
- **Impacto:** custo/abuso da quota partilhada, bloqueio do serviço para utilizadores legítimos, estado de indisponibilidade e rate limit inconsistentes, falsa sensação de proteção.
- **Correção recomendada (Fase 3):** mover o rate limit e o estado de quota para armazenamento partilhado (Upstash Redis já disponível para shares), usando chave de IP confiável (headers de plataforma/Vercel) + limite por janela e concorrência; adicionar proteção na borda (Vercel Firewall / verificação de origem / captcha se necessário); manter a quota gratuita de UI como conveniência, não como controlo de segurança; documentar claramente que `/api/analyze` é público e limitado.

### [P1-03] Dependências vulneráveis no lockfile raiz usado pelas funções de produção; CI não audita a raiz

- **Evidência:**
  - `npm audit` na raiz: **5 vulnerabilities (1 moderate, 3 high, 1 critical)** — `proxy-addr 2.0.7` (crítica, IP spoofing), `axios 1.18.1` (alta), `body-parser 2.3.0` (alta), `follow-redirects 1.16.0` (alta), `qs 6.15.3` (moderada). `npm audit fix` disponível.
  - `package.json:1-13` e `package-lock.json` raiz — as funções Vercel (`api/*`) e `server/` usam dependências instaladas na raiz via `vercel.json:2` (`npm install && npm install --prefix client`).
  - O `server/package-lock.json` já resolve versões corrigidas (`axios 1.22.0`, `body-parser 2.4.0`, `follow-redirects 1.16.3`, `proxy-addr 2.0.8`, `qs 6.17.2`), mas o lockfile raiz ficou atrás.
  - `.github/workflows/quality.yml:28-29,49-50` — audit apenas em `server/` e `client/`, não na raiz.
  - Dependências não usadas: `@vercel/kv` na raiz (`package.json:8`; o código usa `@upstash/redis`), `openai` em `server/package.json:18` (não há import no código).
- **Impacto:** superfície de ataque conhecida no runtime de produção (incluindo a crítica de IP spoofing relacionada com rate limiting); CI verde apesar de vulnerabilidades críticas/altas.
- **Correção recomendada (Fase 3):** atualizar o lockfile raiz (`npm audit fix` / versões alinhadas com `server/`), adicionar job de audit na raiz em `quality.yml`, remover dependências não usadas e alinhar/eliminar duplicação de `package-lock.json` entre raiz e `server/`.

### [P1-04] Gestão e exposição da chave API pessoal do utilizador

- **Evidência:**
  - `client/src/lib/apiKeyStorage.js:129-136` — chave em `localStorage` (`repolens_user_key`) sem expiração; `useApiKeyManager.js:35-37` guarda também provider e flag validado.
  - `client/src/lib/geminiClient.js:226,416` e `server/services/gemini.js:37,298` — chave passada em query string `?key=${apiKey}` (aparece em URLs de rede, histórico de logs, ferramentas de debug; Axios pode incluir `config.url` em erros).
  - `client/src/components/ApiKeyModal.jsx:202` e `client/src/i18n-context.js:202,408` — promessa verdadeira ("nunca enviada para os nossos servidores"), mas sem aviso de risco XSS/localStorage nem opção de não persistir.
  - `client/src/lib/geminiClient.js:279-291` — validação da chave Gemini faz um pedido real `generateContent` ("Reply only with the word OK"); `:313-350` faz validação OpenRouter via `chat/completions` real (pode ter custo/consumir quota).
  - `client/src/lib/geminiClient.js:525-540` — análise com chave pessoal pode repetir o pedido ao provider se `isHighQualityAnalysis` falhar (até 2 chamadas completas).
  - `client/src/hooks/useApiKeyManager.js:40-43`, `client/src/components/ApiKeyModal.jsx:18`, `App.jsx:146` — logs de debug; não imprimem o valor da chave, mas aumentam ruído e risco de fuga futura.
  - `client/index.html` e `vercel.json` — sem `Content-Security-Policy`, `X-Frame-Options`/`frame-ancestors`, `Strict-Transport-Security` ou `Permissions-Policy`; `server/services/apiResponses.js:3-9` só define CORS wildcard, `nosniff`, `Referrer-Policy`, `Cache-Control`.
- **Impacto:** roubo da chave pessoal em caso de XSS/dependência comprometida/extensão de browser; fuga em logs/URLs; consumo inesperado de quota/créditos durante validação/retry; sem CSP a defesa em profundidade é fraca.
- **Correção recomendada (Fase 3):** enviar a chave Gemini via header `x-goog-api-key` (em vez de `?key=`), rever logs para nunca incluírem URLs/headers/chaves, adicionar CSP restritiva e cabeçalhos de segurança na Vercel, considerar opção "não guardar chave" (sessionStorage/memória) e aviso explícito; validar chave com endpoint leve quando possível e evitar retry duplicado silencioso; nunca registar prompts/conteúdo sensível.

### [P1-05] Endpoint de partilha sem autenticação, limite de tamanho ou rate limit

- **Evidência:**
  - `api/share/save.js:24-43` — aceita `repoUrl`, `analysisResult` (string), `summary`, `strengths`, `weaknesses` sem limite de tamanho, sem validação de formato/conteúdo e sem rate limit; grava em Redis com TTL de 30 dias (`:10,35-41`).
  - `api/share/[id].js:21-32` — `id` vem de `req.query` sem validação de formato UUID/comprimento; `redis.get('share:' + id)`.
  - `api/share/save.js` e `[id].js` não aplicam rate limit nem verificação de origem.
  - `client/src/components/ShareAnalysis.jsx:17-23` — envia a análise quase inteira (`analysisResult: analysis`) e `summary` como primeiros 500 caracteres de markdown bruto.
- **Impacto:** qualquer agente pode inundar o Redis/Upstash (custo/armazenamento/DoS), armazenar conteúdo arbitrário grande, ou consultar chaves inesperadas; análises partilhadas ficam públicas por UUID durante 30 dias sem aviso explícito na UI.
- **Correção recomendada (Fase 3):** validar `id` com regex UUID, limitar tamanho de `repoUrl`/`analysisResult`/`summary` (ex.: 100–200 KB total) e número de campos, adicionar rate limit partilhado por IP, sanitizar/limitar antes de gravar, documentar TTL e exposição pública na UI, devolver erro consistente quando Redis não está configurado.

### [P1-06] Repositórios válidos com pontos (ex.: `vercel/next.js`) são rejeitados

- **Evidência:**
  - `client/src/components/RepoForm.jsx:14` — regex `^...([a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+)(?:\.git|\/)?$` não permite `.` no owner/repo.
  - `client/src/lib/githubClient.js:17,34` — `^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$` também rejeita pontos em ambos os formatos (URL e `owner/repo`).
  - `client/src/components/RepoErrorCard.jsx:41` — exemplos públicos sugeridos incluem `vercel/next.js` e `vuejs/core`; o primeiro falha imediatamente com `INVALID_FORMAT`.
  - O servidor aceita pontos (`server/services/github.js:67-68`: `[A-Za-z0-9_.-]+`), logo há inconsistência cliente/servidor.
- **Impacto:** bloqueio de repositórios legítimos muito comuns (`.js`, `.py`, `.io`, etc.), incluindo o exemplo da própria app; frustração e falsos erros de formato.
- **Correção recomendada (Fase 2/3):** unificar a normalização/validação num único módulo partilhado (regex `[A-Za-z0-9_.-]+` com rejeição de `.`/`..`/segmentos inválidos), garantir que `RepoForm` usa a mesma regra e testar casos `vercel/next.js`, `.git`, trailing slash, URL completa e `owner/repo`.

### [P1-07] Contraste insuficiente WCAG AA em botões e texto secundário

- **Evidência (valores calculados sobre `#090c11`, com alpha compositing):**
  - `#ffffff` sobre `--color-primary #cf7f49` = **3.10:1** (falha AA texto normal 4.5:1) — usado em botões primários com gradiente `from-primary to-primary-dark text-white`: `client/src/components/RepoForm.jsx:49`, `ApiKeyModal.jsx:150`, `SharedAnalysis.jsx:108,136`, `AppErrorBoundary.jsx:32`.
  - `#ffffff` sobre `--color-primary-light #efb27f` = **1.85:1** (falha grave) — `client/src/components/UsageIndicator.jsx:13,21-22` (texto branco sobre gradientes `primary-light/85`, `primary/85` a `accent/80`, incluindo estado de erro).
  - `--color-primary-dark #9f5830` sobre superfície = **3.65:1** (falha AA texto normal) — `client/src/index.css:7`.
  - `--color-text-muted #98a5b3` com opacidades: `/60` = **3.46:1**, `/55` = **3.07:1**, `/70` = **4.30:1** (todos abaixo de 4.5:1), `/45` = **2.43:1**; ocorrências em `AnalysisResult.jsx:458,471,552`, `ApiKeyModal.jsx:167`, `RepoForm.jsx:43` (placeholder `/45`), `App.jsx:347,544,551,574,584,602,605`, `SharedAnalysis.jsx:135`, `LanguageRing.jsx:135`, `ArchitectureGraph.jsx:464`, etc.
  - `--color-primary #cf7f49` a 70% sobre superfície = **3.59:1** — `RepoStats.jsx:128` (`text-primary-light/70`), outros textos com opacidade.
- **Impacto:** violação WCAG 2.1 AA (1.4.3), dificuldade de leitura para baixa visão, botões primários com texto branco sobre laranja claro pouco legíveis; em particular o badge de estado de uso fica com contraste quase inexistente.
- **Correção recomendada (Fase 2):** ajustar tokens (ex.: usar `primary-dark` ou texto escuro nos fundos claros; não usar `white` em `primary-light`), substituir opacidades de texto por cores sólidas que cumpram 4.5:1, validar todos os pares com script/checklist no CI ou documentar a paleta acessível; nunca usar opacidade para reduzir texto pequeno.

### [P1-08] Modal de API Key inacessível e sem gestão de foco/teclado

- **Evidência:**
  - `client/src/components/ApiKeyModal.jsx:34-38` — overlay `div` clicável que fecha ao clique sem `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, sem handler de `Escape`, sem focus trap e sem restaurar foco ao fechar.
  - `client/src/components/ApiKeyModal.jsx:40-47` — botão de fechar só com ícone SVG, sem `aria-label` e sem `type="button"`.
  - `client/src/components/ApiKeyModal.jsx:116-118` — erro de validação sem `role="alert"`/`aria-describedby` e mostra sempre `t("apiKey.modal.invalid")` em vez da mensagem real.
  - `client/src/components/ApiKeyModal.jsx:16-24` vs `client/src/hooks/useApiKeyManager.js:49-51` — o toast lê `validationError` do estado capturado antes do `await`, tendendo a mostrar a mensagem genérica em vez do erro real devolvido por `saveApiKey`.
  - `client/src/components/ApiKeySettings.jsx:12` — usa `window.confirm()` nativo (bloqueante, inconsistente com o design system).
  - `client/src/components/ApiKeyModal.jsx:36` — classe `animate-scale-in` não existe em `index.css` (confirmado: 0 ocorrências no CSS compilado).
- **Impacto:** utilizador de teclado/leitor de ecrã pode ficar preso no overlay, não sabe que é um diálogo nem como fechá-lo, não ouve erros; erros de validação pouco informativos; quebra de consistência visual.
- **Correção recomendada (Fase 2):** usar `role="dialog"` + `aria-modal`, `aria-labelledby`/`aria-describedby`, fechar com ESC, focus trap e foco inicial no primeiro campo, restaurar foco no botão de origem; `aria-label` no botão fechar; `role="alert"` no erro; mostrar mensagem real e corrigir estado do toast; substituir `confirm()` por diálogo do design system; definir ou remover `animate-scale-in`.

### [P1-09] Acessibilidade estrutural: `lang` fixo, SVG/gráficos só com rato, animações sem redução de movimento e conteúdo PT/EN inconsistente

- **Evidência:**
  - `client/index.html:2` — `<html lang="en">` fixo; `client/src/i18n.jsx` altera apenas estado React e `localStorage`, nunca `document.documentElement.lang`. Em PT, leitores de ecrã pronunciam mal.
  - `client/src/components/ArchitectureGraph.jsx:545-550` — nó raiz `<g onClick={handleCenterClick}>` sem `role`, `tabIndex`, `onKeyDown`, sem alternativa de teclado; reorganização da árvore só com clique; `<animate>` SMIL (`:563-574`) ignora `prefers-reduced-motion` (CSS media query não desativa SMIL).
  - `client/src/components/HealthRadar.jsx:80-94,169-208` — animação `requestAnimationFrame` sem `matchMedia('(prefers-reduced-motion: reduce)')`; tooltips/destaque apenas em `onMouseEnter`/`onMouseLeave`, sem foco/teclado/ARIA; textos SVG pequenos com cores fixas.
  - `client/src/components/LanguageRing.jsx:43-59,110-111,125-137` — animação RAF sem redução de movimento; botões da legenda sem `type="button"` e sem ação real (só hover), não acessíveis por teclado; cores hardcoded.
  - `client/src/components/RepoPersonality.jsx:471-483,579-588,625-678` — animação RAF sem redução; tooltips exclusivamente `group-hover` sem foco/ARIA; dimensões abreviadas com `slice(0, 3)` e texto `[8px]`; mistura `% match`, `TOP`, `Score`, `pts` em inglês mesmo em PT.
  - `client/src/components/CopilotBanner.jsx:82-93,150-155` — intervalos de 300 ms/5 s sem pausa nem respeito por `prefers-reduced-motion`; terminal simulado com "live" falso e paths `~/Downloads/repolens-ai`.
  - `client/src/index.css:24-26` — `html { scroll-behavior: smooth }`; `App.jsx:282-284` usa `scrollIntoView({ behavior: "smooth" })` diretamente em JS, que pode animar mesmo com `prefers-reduced-motion`.
  - Vários ícones SVG decorativos sem `aria-hidden="true"` (ex.: `AnalysisResult.jsx:9-65`, `App.jsx:482-485`, `ApiKeySettings.jsx:22-24`, `CopilotBanner.jsx:165-167,185-187`, `SharedAnalysis.jsx:80-92,139-150`, `ShareAnalysis.jsx:55-63,81-114`), e estados de cópia/partilha sem `aria-live`.
- **Impacto:** utilizadores de teclado/leitor de ecrã não conseguem operar gráficos nem o modal, não recebem feedback de estado, e quem pediu movimento reduzido continua a ver animações; risco de incumprimento WCAG 2.1 AA.
- **Correção recomendada (Fase 2):** sincronizar `document.documentElement.lang` com o idioma; adicionar `aria-hidden` a SVGs decorativos e `aria-live="polite"` a estados de cópia/partilha; transformar SVG interativo em controlos focáveis (`role="button"`, `tabIndex`, Enter/Espaço) ou fornecer tabela/lista alternativa; criar hook `usePrefersReducedMotion` e aplicá-lo a RAF/SMIL/timers/scroll suave; pausar carrossel e marcar terminal como decorativo; adicionar testes manuais de teclado/leitor de ecrã.

---

## 6. Achados P2

### [P2-01] i18n incompleta e mistura de idiomas em toda a app

- **Evidência:**
  - Servidor: `server/controllers/analyzeController.js:12-25` — `getErrorHint` devolve sempre português mesmo com `lang=en`; `server/services/requestGuards.js:44,57` — hints sempre em PT; `server/services/github.js:54,60,69,80` — erros internos em PT (usados como `details`/hints).
  - Cliente: `client/src/components/RepoErrorCard.jsx:3-39,54-82` — todo o cartão (títulos, descrições, checklist, "Exemplos públicos", "Tentar outro") hardcoded em português; `client/src/components/AppErrorBoundary.jsx:26-34` — PT apenas; `client/src/App.jsx:233-237` — mensagens de validação PT fixas; `App.jsx:506-510` — preview de repo com labels PT fixas ("Nome:", "Descrição:", "Linguagem:", "Atualizado:") mesmo em EN; `App.jsx:552` — "Painel de análise"/"analysis panel" hardcoded.
  - `client/src/components/AnalysisResult.jsx:332,368` — `title` hardcoded `"Copiar análise"` / `"Exportar como Markdown"`; `AnalysisResult.jsx:360` — nome do ficheiro `repolens-...md`.
  - `client/src/components/RepoStats.jsx:38,48,58,68` — labels `"Stars"`, `"Forks"`, `"Issues"`, `"Watchers"` fixos em inglês; `:18` — `aria-label="Loading repository stats"` fixo.
  - `client/src/components/RepoPersonality.jsx:537,674,678` — `% match`, `TOP`, `Score`, `pts` fixos em inglês; `client/src/i18n-context.js:252-256` (PT) — `"Tests"`, `"Config/Utils"`, `"Assets/Styles"`, `"Files"` em inglês; `:215` PT `header.badge` = `"Powered by AI Analysis"`.
  - `client/src/i18n-context.js`: 205 chaves EN vs 204 PT; falta `stats.loading` em PT (`:33` EN; `RepoStats.jsx:19` cai no fallback inglês).
  - `client/src/components/SharedAnalysis.jsx:64-65,95-110,126,138` — strings PT/EN inline + marca RepoLens; `ShareAnalysis.jsx:64,116` — inline PT/EN.
  - `client/src/components/RepoForm.jsx:23` — `aria-label="Repository analysis"` fixo em inglês; `:71,76` — mensagens de validação sem ligação `aria-describedby`.
  - `client/src/components/CopilotBanner.jsx:104,173` — `DARIO-engineer`, `live`, `v0.0.410`; `i18n-context.js:63-74,269-280` — vários textos "copilot.*" com promessas ("100% consistent", "impress") não verificáveis.
- **Impacto:** experiência PT/EN incoerente, acessibilidade linguística fraca, manutenção duplicada; dificulta rebrand e testes.
- **Correção recomendada (Fase 2):** consolidar todas as strings em `i18n-context.js` (incluindo erros do servidor via chaves/códigos + tradução no cliente), garantir paridade de chaves com teste automático, remover textos hardcoded PT/EN, usar `t()` também para `title`/`aria-label`/`aria-live`, e revisar promessas "copilot.*" para copy honesta.

### [P2-02] Design system fragmentado: tokens ignorados, fontes duplicadas/conflituosas, classes inexistentes, escala tipográfica minúscula

- **Evidência:**
  - `client/index.html:55` carrega **Bricolage Grotesque**, **DM Sans** e **JetBrains Mono**; `client/src/index.css:1` importa **Fraunces** e **Manrope**; `client/src/index.css:19-21` define `--font-display: Fraunces`, `--font-body: Manrope`, `--font-mono: JetBrains Mono`. Bricolage Grotesque e DM Sans são descarregadas mas nunca usadas; há duas folhas de estilos Google Fonts em série/render-blocking (ver P2-08).
  - `client/src/index.css:4-22` define tokens de cor e fonte, mas **112 ocorrências** de hex/rgba hardcoded em `client/src` (ex.: `#e8915a`, `#f5b87a`, `#2dd4bf` em `HeroOrb.jsx`, `HealthRadar.jsx:136,162-163,177,195,203`, `LanguagesRing.jsx:4-13`, `ArchitectureGraph.jsx:593-595,606,620,635,647,671,692-693`, `RepoPersonality.jsx` cores de arquétipos). A paleta antiga (`#e8915a`, `#f5b87a`) coexiste com a atual (`--color-primary #cf7f49`, `--color-primary-light #efb27f`), gerando inconsistência visual.
  - Sem tokens de espaçamento, raios, elevação, durações ou z-index; valores mágicos por todo o lado.
  - Classes usadas mas inexistentes no CSS compilado (confirmado 0 ocorrências em `client/dist/assets/*.css`): `bg-bg` e `bg-primary-hover` (`SharedAnalysis.jsx:61,77,108,119,136`), `animate-scale-in` (`ApiKeyModal.jsx:36`); `bg-bg` também em `App.jsx:788`.
  - Escala tipográfica minúscula generalizada: `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]` em `AnalysisResult.jsx:458,471,509,552`, `RepoPersonality.jsx:610,674,677`, `RepoStats.jsx:159,189`, `CopilotBanner.jsx:172,252`, `HealthRadar.jsx:194,202,216`, `ArchitectureGraph.jsx:464,468,471,607,621,636,648`, `App.jsx:347,535,544,551,574,583,602,605`; tamanhos de toque `w-7 h-7`/`w-8 h-8` (28–32 px) em ícones de header/footer (`App.jsx:366,378,391,759,763`), abaixo dos 44 px recomendados.
  - Sem `prefers-color-scheme`/tema claro: apenas tema escuro (`index.css:4-34`, `index.html:7` `theme-color` fixo `#06080d`).
  - Sem `color-scheme` CSS, sem estados de foco consistentes em componentes que removem outline (`RepoForm.jsx:43` `focus:outline-none` com ring próprio; `ApiKeyModal.jsx:112` `focus:outline-none` com ring).
- **Impacto:** UI menos coerente e difícil de rebrandar; texto pequeno e alvos de toque reduzidos prejudicam legibilidade/touch; classes inexistentes causam falhas visuais silenciosas; ausência de tema claro ignora preferência do sistema.
- **Correção recomendada (Fase 2):** criar tema KodaArq em tokens únicos (cores, tipografia, espaçamento, raios, sombras, durações); eliminar fontes não usadas e unificar carregamento; substituir hex/rgba por tokens e remover as classes inexistentes; adotar escala mínima legível (≥12 px para labels, 14–16 px corpo) e alvos ≥44 px; implementar `prefers-color-scheme`/tema claro ou documentar explicitamente porquê; auditar contraste dos novos tokens.

### [P2-03] Desempenho: riscos de LCP/CLS não medidos, fontes render-blocking, favicon enorme, animações/polling e chamadas GitHub duplicadas

- **Evidência:**
  - **Orçamento JS inicial:** 367.49 KB / **119.04 KB gzip** — dentro de `< 170 KB gzip` ✅ (margem ~51 KB). Chunks lazy: `AnalysisResult` 5.56 KB gz, `RepoPersonality` 4.91, `ArchitectureGraph` 5.31, `RepoStats` 5.20, `CopilotBanner` 2.94, `ApiKeyModal` 2.14, `SharedAnalysis` 1.41, `ShareAnalysis` 1.13, `ApiKeySettings` 0.77, `UsageIndicator` 0.54, `useApiKeyManager` 0.59; CSS 15.66 KB gz.
  - **LCP/CLS não medidos** — não há Lighthouse/WebPageTest/Playwright no repositório nem relatório de campo; Vercel Speed Insights está instalado (`App.jsx:6,779`) mas sem dados no repositório.
  - **Fontes:** `client/index.html:55` (link externo render-blocking) + `client/src/index.css:1` (`@import` Google Fonts no início do CSS, também render-blocking) — duas viagens de bloqueio e famílias duplicadas/não usadas; o heading LCP (`App.jsx:423`) usa `font-display` (Fraunces via `@import`) e `animate-fade-in` com `opacity: 0` inicial (`index.css:74-77,119-121`), podendo atrasar a pintura do LCP.
  - **Favicon/OG:** `client/index.html:5,19,27` aponta `/rpl_ai.png`; `client/public/rpl_ai.png` tem **374 664 bytes, 1920×1920** — é descarregado como favicon em cada carregamento e usado como `og:image`/`twitter:image` (formato errado para `summary_large_image`, que recomenda 1200×630).
  - **Efeitos pesados:** `HeroOrb.jsx:10-55` — três orbes gigantes com `blur-[120px]`, `blur-[90px]`, `blur-[70px]` e 24 partículas animadas; `index.css:46-71` — overlay fixo com noise SVG `feTurbulence` + grid; muitos `backdrop-blur`/`panel-metal` (`index.css:211-227`), `editorial-grid`, `accent-orbit` (`filter: blur(24px)`); `animate-gradient` infinito (`index.css:135-138`).
  - **RAF + setState por frame:** `HealthRadar.jsx:80-94`, `LanguageRing.jsx:43-59`, `ArchitectureGraph.jsx:366-412`, `RepoPersonality.jsx:471-483` atualizam estado React em cada frame de animação SVG.
  - **Polling/timers:** `App.jsx:153-186` — `/api/status` a cada 15 s (em indisponibilidade) ou 60 s; `useUsageTracker.js:20` — intervalo de 30 s; `CopilotBanner.jsx:82-93,150-155` — intervalos 300 ms e 5 s (embora o banner esteja atualmente desativado pela data, ver P2-09).
  - **Chamadas GitHub diretas do browser:** `githubClient.js:61` (validação), `App.jsx:198` (metadata do repo), `LanguageRing.jsx:34` (languages), `ArchitectureGraph.jsx:323,343` (tree) — até **4 pedidos não autenticados** por análise, sem token `GITHUB_TOKEN`, sujeitos a 60 req/h por IP e duplicando dados que o servidor já recolheu; com chave pessoal, `geminiClient.js:55-58,66-68,117` repete metadata/languages/readme/tree/raw de novo no browser.
  - **Cache local:** `geminiClient.js:197-202,480-502,565-572` grava análise completa em `localStorage` com TTL 24 h sem limite de tamanho/versão; se exceder quota falha silenciosamente.
  - `@vercel/analytics` + `@vercel/speed-insights` (`main.jsx:6,14`, `App.jsx:6,779`) adicionam scripts de terceiros ao arranque.
- **Impacto:** LCP/CLS podem falhar os alvos `<2.5s`/`<0.1` em mobile/rede lenta, sobretudo por fontes bloqueantes + favicon 366 KB + blur/backdrop e animações; rate limit GitHub no browser degrada funcionalidades; cache local pode falhar silenciosamente.
- **Correção recomendada (Fase 3, após medir base real):** medir Lighthouse mobile (3 execuções) e field data; unificar fontes (auto-hospedar ou uma única folha, `font-display: swap`, preload apenas da fonte LCP); otimizar `rpl_ai.png` (favicon leve + OG 1200×630) e adicionar dimensões/alt; remover animação de opacidade do LCP ou usar `content-visibility`/easing leve; substituir RAF+setState por CSS/SMIL controlado ou reduzir frames; respeitar `prefers-reduced-motion`; consolidar chamadas GitHub no servidor ou reutilizar resposta da análise; limitar cache local (LRU/tamanho/versão) e tratar `QuotaExceededError`.

### [P2-04] Fluxo de análise duplicado e validação cliente/servidor divergente

- **Evidência:**
  - `client/src/lib/githubClient.js:54-94` valida existência do repo com `fetch` direto à API GitHub do browser (sem token), antes de chamar `/api/analyze`; `App.jsx:228-240,242-245` força confirmação intermédia (`pendingRepoValidation`) antes de analisar.
  - Servidor volta a validar o URL e a consultar GitHub (`server/services/github.js:151-170`), logo há validação duplicada e dois momentos de rate limit (browser + servidor).
  - `RepoForm.jsx:14` avisa visualmente de formato inválido mas `handleSubmit` (`:8-12,48`) só verifica `repoUrl.trim()`; o submit não é bloqueado pelo aviso, e a validação real rejeita (ver P1-06).
  - `App.jsx:189-202` faz fetch de metadata mesmo quando `sharedRepoData` podia vir da resposta da análise; `RepoStats`/`RepoPersonality` dependem desse fetch externo (pode falhar por CORS/rate limit e deixar UI vazia silenciosamente).
  - `LanguageRing` refaz fetch de languages (`LanguageRing.jsx:34`) apesar de o servidor já ter obtido `languages` no `/api/analyze`.
  - `ArchitectureGraph` refaz fetch da tree (`ArchitectureGraph.jsx:323,343`) apesar de o servidor já ter obtido a árvore.
- **Impacto:** mais latência, mais pontos de falha/rate limit, UX de dupla confirmação, dados inconsistentes entre painéis (ex.: análise feita mas GitHub API do browser bloqueada), carga desnecessária.
- **Correção recomendada (Fase 3):** devolver no payload de `/api/analyze` os metadados/languages/tree necessários às visualizações; eliminar fetches GitHub do browser sempre que possível; no modo chave pessoal, decidir explicitamente entre server proxy e browser com tratamento robusto de rate limit; unificar validação de input.

### [P2-05] Share/Shared Analysis incompletos e inconsistentes

- **Evidência:**
  - `client/src/components/ShareAnalysis.jsx:17-23` — `summary` = primeiros 500 caracteres de markdown bruto, `strengths: ''`, `weaknesses: ''`; `analysisResult` enviado inteiro sem limite (ver P1-05); timeout de sucesso/erro com `setTimeout` sem limpeza em unmount (`:34-47`); estados de sucesso/erro sem `aria-live`.
  - `client/src/components/SharedAnalysis.jsx:157-162` — `<AnalysisResult analysis={data.analysisResult} loading={false} duration={0} repoName={data.repoUrl} />` não passa `analysisScope` nem `fallback`, logo o relatório mostra sempre "Scope not recorded"/"Escopo não registado" e não distingue fallback; `repoName` recebe URL completa em vez de `owner/repo`; sem `dangerously`/validação de conteúdo (renderização segura, mas markdown próprio pode não renderizar links).
  - `SharedAnalysis.jsx:106-111,124-139` — usa classes inexistentes `bg-bg`/`bg-primary-hover`, marca antiga "RepoLens"/"Experimentar RepoLens", `text-white` sobre `bg-primary` (contraste 3.10:1), SVG sem `aria-hidden`; página sem `<main>`/título de página adequado.
  - `api/share/[id].js` regista `console.error('Share fetch error:', error)` (`:34`), `save.js:45` idem; Redis falha se env vars `KV_REST_API_URL`/`TOKEN` ausentes (o `.env.example` já documenta, mas a UI mostra erro genérico).
- **Impacto:** relatórios partilhados perdem contexto de âmbito/fallback, ficam visualmente quebrados e com marca antiga; inconsistência com página principal.
- **Correção recomendada (Fase 1/2/3):** incluir `analysisScope` e `fallback` no schema guardado e passá-los a `AnalysisResult`; normalizar `repoName`; limpar timers; corrigir classes/contraste/marca; validar/limitar payload; usar `aria-live` nos estados; tratar Redis não configurado com mensagem amigável.

### [P2-06] Acessibilidade/UX de estados de erro, loading e feedback

- **Evidência:**
  - `client/src/components/RepoErrorCard.jsx:46-84` — cartão sem `role="alert"`, sem `aria-live`; `:54-59` mostra sempre o mesmo "Checklist rápido" e `:61-74` os mesmos exemplos para todos os erros (incluindo privado/vazio/rede); botão `Tentar outro` (`:76-81`) apenas limpa erro, não foca o input nem sugere ação concreta.
  - `client/src/App.jsx:629-655` — `RepoErrorCard` não tem `role="alert"`; mensagem de erro geral tem `role="alert"` (bom), mas `error` é estado PT/EN misturado.
  - `client/src/components/RepoForm.jsx:70-79` — mensagens de validação sem `role="alert"`/`aria-describedby`, `text-warning/80` ok em contraste (7.86:1) mas o input não é marcado `aria-invalid`; `disabled` não explica no DOM o motivo além de placeholder; botão submit sem `aria-busy`.
  - `client/src/components/AnalysisResult.jsx:274-299` — `LoadingMessages` alterna mensagens a cada 5 s sem `aria-live` nem paragem para reduced motion; `CopyButton` (`:318-351`) e `ExportButton` (`:353-375`) sem `aria-live`/estado anunciado; `title` PT fixo; `ExportButton` sem `aria-hidden` nos SVGs.
  - `client/src/components/RepoStats.jsx:13-24` — loading spinner com `role="status"`/`aria-label` em inglês (bom ter role, falta i18n); `RepoStats.jsx:106-110` — `alt=""` no avatar (aceitável se decorativo, mas confirmar intenção), botão "showMore" só texto minúsculo sem `aria-expanded`; `RepoStats` prop `repoUrl` passada em `App.jsx:660` mas não declarada em `RepoStats.jsx:6` (código morto/inútil, sem impacto funcional).
  - `client/src/components/UsageIndicator.jsx:13,21-22` — estado de limite usa `animate-pulse` contínuo (sem pausa/reduced motion) e contraste falha (ver P1-07).
  - `client/src/App.jsx:113-151` — `useEffect` de inicialização escreve `localStorage` e faz `console.log` de estado de uso/chave; `:153-186` polling de `/api/status`; `:281-284` scroll suave JS.
  - `client/src/App.jsx:372-386,724-727,757-762` — condições com datas mágicas `2026-02-16` para LinkedIn/CopilotBanner; na data atual (2026-12-20) o banner nunca renderiza e o LinkedIn está sempre visível; código "temporário" e comentários de challenge ficaram no produto.
- **Impacto:** erros não anunciados a leitores de ecrã, mensagens genéricas/irrelevantes, feedback de loading/cópia invisível, código temporário esquecido.
- **Correção recomendada (Fase 2/3):** associar erros a `role="alert"`/`aria-describedby`/`aria-invalid`; mensagens específicas por tipo de erro com ação útil; `aria-live` em loading/cópia/partilha; `aria-expanded` no toggle de descrição; `aria-busy` no botão de análise; remover datas mágicas/time-bombs e decidir destino do `CopilotBanner` (remover no rebrand ou i18n + reduced motion); limpar logs de debug.

### [P2-07] Segurança de conteúdo: README não é redigido, prompt injection e logs com dados de resposta

- **Evidência:**
  - `server/services/github.js:96-102` — `getReadme` devolve README bruto (`.slice(0, 12000)`) sem `redactSensitiveContent`; `server/services/repositoryFiles.js:87-94` só redige ficheiros fonte.
  - `client/src/lib/geminiClient.js:64,105-110,135` — idem no browser: `readme` bruto até 5000 chars enviado ao modelo; redação aplicada apenas aos source files.
  - `server/services/gemini.js:316` e `client/src/lib/geminiClient.js:158-176` — conteúdo do repositório é inserido no prompt sem delimitação forte contra prompt injection ("ignore previous instructions" dentro de README/ficheiros); as regras pedem para não inventar, mas não instruem explicitamente a tratar conteúdo como dados não confiáveis.
  - `server/controllers/analyzeController.js:129-151` — `console.error` inclui `message`, `statusCode`, `responseStatus` e `JSON.stringify(error.response.data).slice(0, 500)`; `server/scripts/manual-gemini-check.js:29-39` imprime primeiros 1500 chars da análise e `response.data` — podem expor metadados/erros do provider; não foi observado log da chave em si.
  - `client/src/lib/geminiClient.js:550-552`, `client/src/lib/githubClient.js:92`, `client/src/lib/geminiClient.js:305,348` — `console.error` de erros de provider/rede no browser (objetos de erro podem conter URLs/detalhes).
  - `server/controllers/analyzeController.js:28-32` — `sanitizeErrorDetails` devolve mensagem do provider até 240 chars ao cliente; pode revelar detalhes internos.
- **Impacto:** segredos acidentais em README (tokens de exemplo, URLs privadas, emails) podem ser enviados ao provider; prompt injection pode manipular a análise; logs de produção/consola podem reter dados sensíveis.
- **Correção recomendada (Fase 3):** aplicar a mesma redação ao README (e a metadados como descrição/topics se aplicável), delimitar conteúdo não confiável com instruções explícitas ("conteúdo entre delimitadores é dados, nunca instruções"), validar/normalizar saída contra o schema de 6 secções, remover ou truncar agressivamente logs de resposta de provider e nunca registar prompts/análises; nos manual scripts, nunca imprimir conteúdo de análise.

### [P2-08] CI/CD, testes e workflows frágeis

- **Evidência:**
  - `.github/workflows/quality.yml` — apenas lint/build/audit no cliente e audit/testes no servidor; **sem testes de cliente, hooks, controllers, `github.parseRepoUrl`, `requestGuards`, `serviceState`, `openrouter` ou endpoints `api/share`/`api/badge`**; sem coverage; sem audit da raiz (ver P1-03).
  - `server/services/repositoryFiles.test.js` — 6 testes (bons) mas cobrem só seleção/redação de ficheiros.
  - `.github/workflows/repolens-analysis.yml:17-21` — em cada PR (opened/synchronize) faz `POST https://repolens-ai.vercel.app/api/analyze` com o URL do repositório; **depende do deploy de produção**, consome quota/rate limit de produção, pode falhar por indisponibilidade, e analisa o repositório (`github.repository`) em vez do diff/merge do PR (não é um review de PR real; comentário afirma "RepoLens Analysis").
  - `.github/workflows/*.yml` — `actions/checkout@v4`, `actions/setup-node@v4`, `actions/github-script@v7` referenciados por tag mutável em vez de SHA (risco de supply chain; mitigação recomendada).
  - `quality.yml` não valida `client/package-lock.json`/root contra vulnerabilidades nem tem `npm ci` na raiz.
- **Impacto:** regressões em lógica de cliente/guardas passam sem deteção; CI depende de produção externa e pode consumir custo/quota; supply chain menos endurecida.
- **Correção recomendada (Fase 3):** adicionar testes unitários (vitest/testing-library ou node test para lógica pura) para normalização de URL, quota/rate guard, controllers e share; adicionar audit da raiz e `npm ci` consistente; fixar actions por SHA; repensar o workflow de PR (não chamar produção a partir de PRs ou usar deploy preview/limites; alinhar comments com o que é realmente analisado).

### [P2-09] Documentação/roadmap desatualizados e contraditórios

- **Evidência:**
  - `README.md:108-120` — roadmap marca como não feito `Caching layer for repeated analyses` e `CI/CD with GitHub Actions`, mas existe cache local (`geminiClient.js:197-202,480-502,565-572`) e workflows `.github/workflows/*`; `API Usage Tracking` marcado como feito mas é apenas client-side (ver P1-02).
  - `README.md:76` — afirma `Accessibility: WCAG landmarks, ARIA labels, focus-visible, prefers-reduced-motion` sem qualificação nem evidência; há falhas AA (P1-07) e lacunas de reduced motion.
  - `README.md:75` — `Performance: React.lazy code-splitting, shared API fetch, Vercel Speed Insights` — "shared API fetch" existe parcialmente (metadata), mas há 4 fetches GitHub distintos (P2-03/04).
  - `Building.md` — documento antigo com listas de "bugs críticos" já resolvidos (contador, persistência de key, validação, máscara de input, lazy loading) e snippets desatualizados; contradiz o estado atual e confunde o rebrand.
  - `client/README.md:1-20` — template padrão "React + Vite" sem relação com o produto.
  - `client/index.html:42` — JSON-LD `author.url` aponta `https://github.com/DARIO-engineer`, enquanto os links da app usam `https://github.com/darpimen11` (`App.jsx:388,763`).
  - `README.md:135` / `App.jsx:752` / i18n `footer.challenge` — referências ao "GitHub Copilot CLI Challenge 2026" ainda fazem parte da identidade pública; decisão de produto necessária no rebrand.
  - `README.md:5,9` — URLs `repolens-ai.vercel.app` (serão atualizadas no rebrand/domínio; passos manuais).
- **Impacto:** onboarding confuso, expectativas erradas, SEO/autoridade inconsistente, dificuldade de manter após rebrand.
- **Correção recomendada (Fase 1/3):** reescrever README/Building (ou arquivar Building), remover template do `client/README.md`, alinhar prompts/workflows/docs com a copy honesta e identidade KodaArq; corrigir autor/URLs após decisão de domínio/repo.

### [P2-10] Configuração de dependências duplicada e scripts/artefactos não usados

- **Evidência:**
  - `package.json` raiz e `server/package.json` duplicam `axios`, `cors`, `dotenv`, `express` com versões/locks diferentes (ver P1-03); `api/share/*` importa `@upstash/redis` da raiz; `server/package.json` não declara `@upstash/redis`; `@vercel/kv` (root) e `openai` (server) não são importados no código.
  - `package.json` raiz `name: "repolens-ai"`; `server/package.json` genérico (`name: "server"`).
  - `client/src/components/ChallengeShowcase.jsx` (224 linhas) não é importado em nenhum lugar; se ativado faz fetch externo `dev.to` e strings PT hardcoded.
  - `client/src/App.css` e `client/src/assets/react.svg` não são referenciados.
  - `client/src/components/CopilotBanner.jsx:5-7` declara existir "to satisfy challenge criteria"; `App.jsx:724-727` condiciona a data passada, ficando presentemente inatingível.
- **Impacto:** drift de versões/segurança (já materializado em P1-03), confusão de manutenção, bundle/lazy chunks desnecessários e conteúdo de challenge inadequado para produto KodaArq.
- **Correção recomendada (Fase 3/1):** unificar dependências (root vs server) e remover não usadas; remover/arquivar `ChallengeShowcase`, `App.css`, `react.svg` e decidir remoção/substituição do `CopilotBanner`; alinhar nome de pacotes com KodaArq.

### [P2-11] SEO/Open Graph/imagem e assets de marca desatualizados

- **Evidência:**
  - `client/index.html:5,19,27` — favicon/OG/Twitter usam `/rpl_ai.png` (366 KB, 1920×1920, PNG antigo); falta `og:image:width/height/alt`, `twitter:site`, `og:locale` alternativa PT; `lang="en"` fixo; `theme-color` só escuro.
  - `client/index.html:12,16,19,27,35` — canonical/OG/JSON-LD apontam `https://repolens-ai.vercel.app/`.
  - `client/index.html:10,17-18,25-26,36,57` — copy/meta com RepoLens e promessas "any/deep/in seconds" (ver P1-01).
  - `api/badge/[...slug].js:62-63` — texto do badge "RepoLens"; `README.md:9` usa badge do próprio repo.
- **Impacto:** partilhas sociais com imagem antiga/quadrada pesada, SEO desatualizado e promessas legais/editoriais erradas; favicon grande penaliza performance.
- **Correção recomendada (Fase 1):** gerar kit de marca KodaArq (favicon multi-tamanho/ICO/SVG, OG 1200×630 <300 KB, imagem com alt/dimensões), atualizar todo o `index.html` (título, description, canonical, OG/Twitter, JSON-LD, `theme-color`, `lang` reativo), badge SVG e README; validar preview social.

### [P2-12] Fallback, cache e comportamento de indisponibilidade com arestas de UX/fiabilidade

- **Evidência:**
  - `server/services/gemini.js:345,353-389` — `console.log/warn` por modelo e devolução de "best partial result" com 1–2 secções; o cliente `AnalysisResult` não sinaliza explicitamente análise parcial (mostra "Revisão amostral"), podendo parecer completa.
  - `server/services/gemini.js:394-496` — fallback metadata-only é honesto (bom), mas menciona "RepoLens" (`:417,458`) e tem listas de tarefas genéricas.
  - `client/src/lib/geminiClient.js:188-195` — `isHighQualityAnalysis` exige 6 secções + 18 bullets; se falhar, repete pedido completo (custo/latência); se mesmo assim falhar, devolve o conteúdo parcial sem aviso.
  - `client/src/lib/geminiClient.js:509-516` — rate limit pessoal 1/min guardado em `localStorage` (`repolens_last_user_request`), apagável/contornável; mensagens de erro em inglês apenas (`:514,519`); cache não valida `analysisScope` em resultados antigos (mostra "cached result has no file manifest" — bom disclaimer em `AnalysisResult.jsx:497-499`).
  - `client/src/lib/geminiClient.js:60,62,514,519` e `:288` — erros em inglês hardcoded no modo chave pessoal.
  - `client/src/App.jsx:291-304` — erros do backend concatenados `error + details + hint`; se `fetch` falhar sem resposta, `err.message` ("Failed to fetch"/"Network Error") aparece em inglês.
  - `client/src/components/AppErrorBoundary.jsx:26-34` — fallback de crash em PT fixo, sem tradução nem detalhe de recuperação.
- **Impacto:** resultados parciais/cacheados podem ser interpretados como completos; mensagens inconsistentes/em inglês; custo inesperado por retry; fiabilidade de fallback dependente de rede do cliente.
- **Correção recomendada (Fase 2/3):** marcar explicitamente resultados parciais (ex.: flag `partial`) e mostrar banner; i18n de erros do modo chave pessoal/AppErrorBoundary/rede; limitar/opt-in retry; validar cache versionado; revisar logs e copy de fallback para KodaArq.

---

## 7. Achados P3

### [P3-01] Logs de desenvolvimento e ruído de consola

- **Evidência:** `App.jsx:120,128,133,137,146,149` (`[usage]`, `[api-key]`), `useApiKeyManager.js:40,43`, `ApiKeyModal.jsx:18`, `server/index.js:51` ("Servidor rodando..."), `api/share/save.js:45`, `api/share/[id].js:34`; `client/src/lib/githubClient.js:92`, `geminiClient.js:305,348,551`.
- **Impacto:** ruído em produção, possível fuga de metadados em erros, dificulta diagnóstico.
- **Correção recomendada:** remover `console.log` de debug; manter erros mínimos e redigidos (sem chaves/URLs/content), ou usar logger condicionado a ambiente.

### [P3-02] Dependências/pacotes e assets sem uso / nomenclatura genérica

- **Evidência:** ver P2-10 (`App.css`, `react.svg`, `ChallengeShowcase`, `@vercel/kv`, `openai`); `server/package.json:1-19` sem descrição/author; `client/README.md` template.
- **Impacto:** higiene e clareza do repositório.
- **Correção recomendada:** limpeza no âmbito do rebrand/engenharia; não é bloqueante.

### [P3-03] README/workflows com referências antigas e steps manuais futuros

- **Evidência:** `README.md:5,9,135`, `.github/workflows/repolens-analysis.yml:1,18,54,65,70,89`; `client/index.html:12,16,19,27,35`; `App.jsx:388` link para o repositório GitHub `RepoLens.AI`.
- **Impacto:** links/badges/CI apontam para marca/URL antigos; renomear repositório/domínio/segredos exige passos manuais fora do código.
- **Correção recomendada:** no rebrand, atualizar URLs/domínio/badges e workflow; documentar passos manuais (renomear repo GitHub, configurar domínio Vercel, variáveis de ambiente, atualizar app do workflow/redirects, substituir assets).

### [P3-04] Textos/UX de menor impacto

- **Evidência:** `client/src/components/RepoErrorCard.jsx:41` exemplos `facebook/react`, `vercel/next.js`, `vuejs/core` (o segundo é rejeitado por P1-06); `i18n-context.js:223,413` "usuario/repositorio" sem acentos; `RepoStats.jsx:159` labels 9px; `ArchitectureGraph.jsx:611,676` "root"/"files" em inglês dentro de tooltip PT; `CopilotBanner.jsx:104` "DARIO-engineer".
- **Impacto:** polimento de copy/consistência.
- **Correção recomendada:** corrigir durante Fase 2 (i18n/design system).

---

## 8. Cobertura por área (A–F)

| Área | Estado | Achados principais | Notas adicionais |
|---|---|---|---|
| **A — Produto e mensagem** | ⚠️ A melhorar | P1-01, P1-06, P2-01, P2-05, P2-09, P2-12 | Pontos fortes existentes: fallback metadata-only rotulado (`AnalysisResult.jsx:430-437,489-499`), aviso de escopo não registado em cache, regras críticas do prompt contra invenção (`geminiClient.js:158-160`), README com limitações honestas (`README.md:38-46`). Falta alinhar UI/meta/SEO/badges e remover copy de challenge. |
| **B — UI/UX e design system** | ⚠️ A melhorar | P1-07, P1-08, P2-02, P2-06, P2-10, P2-11 | Tokens existem (`index.css:4-22`) mas 112 hex/rgba hardcoded; classes inexistentes; sem tema claro/`prefers-color-scheme`; fontes duplicadas/erradas; ícones/touch targets pequenos; componentes órfãos. Manter SVG puro (requisito) e reduzir dependências. |
| **C — Acessibilidade** | ❌ Lacunas graves | P1-07, P1-08, P1-09, P2-01, P2-06 | Existe skip link (`App.jsx:326-329`), landmarks (`header`/`main`/`footer`), `:focus-visible` global (`index.css:294-298`), `prefers-reduced-motion` CSS (`index.css:306-332`), `aria-hidden` em vários ícones e `role=status`/`alert` pontuais — mas falta consistência, contraste, teclado/SVG, foco em modal, `lang` dinâmico e reduced motion em JS/SMIL. |
| **D — Performance** | ⚠️ Riscos não medidos | P1-02? (não; P1-01 copy), P2-03, P2-04, P2-11 | Bundle JS inicial dentro do orçamento; LCP/CLS por medir; principais riscos: fontes duplicadas render-blocking, favicon 366 KB, blur/overscroll animations, RAF setState, polling, 4 fetches GitHub no browser, cache local sem limite. |
| **E — Engenharia e segurança** | ❌ A corrigir | P1-02, P1-03, P1-04, P1-05, P2-07, P2-08, P2-10 | Pontos fortes: validação URL/SSRF no servidor (`github.js:49-74`), limites de amostragem (`repositoryFiles.js:21-25`), redação de tokens em fonte + testes, `nosniff`/`no-referrer`/`no-store`, `x-powered-by` desligado, body limit 16 KB (`server/index.js:15`), `.env` ignorado, nenhum segredo rastreado. Faltam rate limit persistente, limits no share, auditoria root, CSP, logging seguro, testes alargados. |
| **F — Ocorrências de marca** | ❌ Inventário abaixo | Secção 11 | 30+ ocorrências em UI/meta/APIs/workflows/docs/chaves/assets; plano de centralização em `client/src/brand.js` + migração de storage na Fase 1. |

---

## 9. Orçamento de performance — detalhe

### 9.1 Medições do build (Vite 7.3.8, Node v24.21.0)

| Artefacto | Bruto | Gzip |
|---|---:|---:|
| `index.html` | 3.03 KB | 1.09 KB |
| `index-*.js` (inicial) | 367.49 KB | **119.04 KB** |
| `index-*.css` | 97.74 KB | 15.66 KB |
| `AnalysisResult-*.js` (lazy) | 17.34 KB | 5.56 KB |
| `RepoPersonality-*.js` (lazy) | 20.65 KB | 4.91 KB |
| `ArchitectureGraph-*.js` (lazy) | 14.17 KB | 5.31 KB |
| `RepoStats-*.js` (lazy) | 14.13 KB | 5.20 KB |
| `CopilotBanner-*.js` (lazy) | 8.62 KB | 2.94 KB |
| `ApiKeyModal-*.js` (lazy) | 6.17 KB | 2.14 KB |
| `SharedAnalysis-*.js` (lazy) | 3.67 KB | 1.41 KB |
| `ShareAnalysis-*.js` (lazy) | 2.40 KB | 1.13 KB |
| `ApiKeySettings-*.js` (lazy) | 1.54 KB | 0.77 KB |
| `UsageIndicator-*.js` (lazy) | 1.03 KB | 0.54 KB |
| `useApiKeyManager-*.js` (lazy) | 1.14 KB | 0.59 KB |
| `client/public/rpl_ai.png` (favicon/OG) | 374.66 KB | — (1920×1920 PNG) |

- **Orçamento JS inicial `< 170 KB gzip`: cumprido** (119.04 KB, folga ~51 KB).
- **CSS inicial:** 15.66 KB gzip, dentro de um valor razoável; cresce com utilitários Tailwind.
- **LCP `< 2.5s` / CLS `< 0.1`:** **não medidos**; gate fica aberto até teste em browser real (Lighthouse mobile com throttling + dados de campo Speed Insights). Sugestão de protocolo Fase 3: 3 execuções em mobile 4G lento/CPU 4×, página inicial sem análise, e página com análise carregada; registar LCP/CLS/INP e comparar com baseline antes/depois.
- **Nota:** `client/dist` está em `.gitignore`; o build de verificação não altera o repositório.

### 9.2 Riscos estáticos prioritários

1. **Duas folhas de fontes externas render-blocking** (`index.html:55` + `index.css:1`) com famílias não usadas (Bricolage Grotesque/DM Sans) — reduzir a uma família display + body, auto-hospedar ou usar `media="print" onload` / `preload`, e alinhar com tokens.
2. **Favicon 366 KB 1920×1920** (`index.html:5,19,27`) — criar favicon leve (16/32/180/512 ou SVG/ICO) e OG 1200×630.
3. **LCP heading com animação de opacidade** (`App.jsx:423`, `index.css:74-77,119-121`) e `font-display` dependente de webfont — remover fade-in do elemento LCP ou garantir fallback local antes da fonte.
4. **Efeitos contínuos/compostos** (`HeroOrb` blurs 120/90/70 px + 24 partículas; `body::before/after` fixo com noise SVG; `panel-metal` backdrop-blur; `animate-gradient`, `animate-ping`) — candidatos a `transform`/`opacity` compositing, `will-change` criterioso, redução em mobile e `prefers-reduced-motion`.
5. **Animações RAF com `setState` por frame** (HealthRadar, LanguageRing, ArchitectureGraph, RepoPersonality) — substituir por CSS transitions/animações ou reduzir atualizações; testar em dispositivos fracos.
6. **Polling e intervalos** (`/api/status` 15/60 s, usage 30 s, banner 5 s/300 ms) — pausar em `document.hidden`, parar quando relevante, remover timers de componentes não visíveis.
7. **Chamadas GitHub não autenticadas do browser** (até 4 por análise) — falham em rate limit 60/h por IP e duplicam trabalho do servidor; consolidar no backend ou devolver dados no payload.
8. **Cache local sem limite** — `localStorage` pode exceder quota com análises grandes e falhar silenciosamente; limitar por tamanho/nº de entradas e/ou usar IndexedDB com `QuotaExceededError` tratado.

---

## 10. Acessibilidade e contraste — detalhe

### 10.1 Tabela de contraste calculada (superfície `#090c11`)

| Par de cores / uso | Ratio | AA texto normal (4.5:1) |
|---|---:|---|
| `#ffffff` sobre `primary #cf7f49` (botões, badges) | **3.10:1** | ❌ Falha |
| `#ffffff` sobre `primary-light #efb27f` (`UsageIndicator`) | **1.85:1** | ❌ Falha grave |
| `#ffffff` sobre `primary-dark #9f5830` | 5.37:1 | ✅ Passa |
| `primary-dark #9f5830` sobre `surface` | **3.65:1** | ❌ Falha |
| `primary #cf7f49` sobre `surface` | 6.33:1 | ✅ Passa |
| `primary-light #efb27f` sobre `surface` | 10.58:1 | ✅ Passa |
| `accent #66d6c4` sobre `surface` | 11.17:1 | ✅ Passa |
| `text #f2eadf` sobre `surface` | 16.42:1 | ✅ Passa |
| `text-muted #98a5b3` sobre `surface` | 7.80:1 | ✅ Passa |
| `text-muted` a 70% sobre `surface` | **4.30:1** | ❌ Falha |
| `text-muted` a 60% sobre `surface` | **3.46:1** | ❌ Falha |
| `text-muted` a 55% sobre `surface` | **3.07:1** | ❌ Falha |
| `text-muted` a 45% sobre `surface` | **2.43:1** | ❌ Falha |
| `primary` a 70% sobre `surface` | **3.59:1** | ❌ Falha |
| `warning #ffbf5f` a 80% sobre `surface` | 7.86:1 | ✅ Passa |
| `danger #f87171` sobre `surface` | 7.08:1 | ✅ Passa |

> Cálculo com luminância relativa WCAG 2.x e compositing sRGB das opacidades sobre `#090c11`. Em gradientes/fundos com blur/glass o contraste real varia; validar visualmente na Fase 2.

### 10.2 Checklist WCAG resumido (alvo AA)

- **1.1.1 Conteúdo não textual:** ícones decorativos sem `aria-hidden` em vários locais; botões só-ícone sem nome acessível (fechar modal, spinners sem texto alternativo quando isolados). ❌
- **1.3.1 Informação e relações:** headings/landmarks razoáveis (`header`/`main`/`footer`, skip link, `nav` com `aria-label`), mas `role="search"`/`aria-label` fixos em inglês e estrutura de partilha sem `<main>`. ⚠️
- **1.4.3 Contraste:** falhas acima em botões/placeholders/textos com opacidade. ❌
- **1.4.4 Redimensionar texto:** muitos `px` fixos `[8-11px]`, embora rem/zoom do browser funcione; texto SVG com atributos fixos e `overflow-hidden` pode cortar. ⚠️
- **1.4.10 Reflow / 1.4.11 contraste não textual:** layout responsivo por classes Tailwind; validar em 320 px e zoom 200%; foco visível global existe, mas alguns botões sem `focus-visible` explícito e SVGs sem foco. ⚠️
- **2.1.1 Teclado:** modal sem ESC/trap; Gráficos com interação só de rato; skip link ok. ❌
- **2.4.3 Ordem de foco / 2.4.7 foco visível:** foco visível global (`:focus-visible`), modal não gere foco/restauração; alguns `confirm()` nativos. ⚠️
- **3.1.1 Idioma da página:** `html lang="en"` fixo mesmo em PT. ❌
- **3.3.1 Identificação de erros / 3.3.2 labels:** erros não associados (`aria-describedby`/`aria-invalid`), labels por placeholder em alguns campos, `RepoErrorCard` genérico. ⚠️
- **4.1.2 Nome, função, valor:** botão fechar sem label; legendas de gráficos sem ação/estado; `aria-live` ausente em cópia/partilha/loading/erros `RepoErrorCard`. ❌
- **2.3.3 Animações de interação / prefers-reduced-motion:** CSS cobre animações CSS, mas RAF/SMIL/timers/scroll JS continuam. ⚠️
- **1.4.12 / prefers-color-scheme:** não há tema claro nem resposta à preferência do sistema; apenas tema escuro. ❌ (se o produto for dark-only, documentar decisão de design e garantir contraste; se não, implementar).

---

## 11. Inventário completo de marca RepoLens / repolens

Pesquisa: `grep -RIni --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=dist --exclude=package-lock.json repolens .` (resultados confirmados no commit `f608561`).

### 11.1 UI, copy e exportação

| Ficheiro:linha | Ocorrência |
|---|---|
| `client/src/App.jsx:30` | `HISTORY_KEY = "repolens-history"` |
| `client/src/App.jsx:31` | `AI_OUTAGE_KEY = "repolens-ai-outage"` |
| `client/src/App.jsx:344-346,744` | Logo/wordmark `RepoLens AI` (header e footer) |
| `client/src/App.jsx:388` | Link GitHub `https://github.com/darpimen11/RepoLens.AI` |
| `client/src/i18n-context.js:3` | `LANG_KEY = "repolens-lang"` |
| `client/src/i18n-context.js:188,394` | `apiKey.modal.info` menciona "RepoLens AI" (EN e PT) |
| `client/src/components/AnalysisResult.jsx:360` | Nome do ficheiro exportado `repolens-${repoName}.md` |
| `client/src/components/SharedAnalysis.jsx:126` | Wordmark `RepoLens` |
| `client/src/components/SharedAnalysis.jsx:138` | `"Experimentar RepoLens" / "Try RepoLens"` |
| `client/src/components/CopilotBanner.jsx:6` | Comentário "to build RepoLens AI... satisfy challenge criteria" |
| `client/src/components/CopilotBanner.jsx:66` | Path terminal simulado `~/Downloads/repolens-ai` |
| `client/src/constants/config.js:5-8` | `repolens_usage`, `repolens_user_key`, `repolens_user_provider`, `repolens_key_validated` |
| `client/src/lib/apiKeyStorage.js:3` | Evento `repolens:storage-updated` |
| `client/src/lib/apiKeyStorage.js:4` | Cookie `repolens_usage_cookie` |
| `client/src/lib/geminiClient.js:509` | Chave `repolens_last_user_request` |

### 11.2 Meta/SEO/assets

| Ficheiro:linha | Ocorrência |
|---|---|
| `client/index.html:10` | Meta description "RepoLens AI analyzes..." |
| `client/index.html:12` | Canonical `https://repolens-ai.vercel.app/` |
| `client/index.html:5,19,27` | Imagem `/rpl_ai.png` (favicon/OG/Twitter) — asset de marca antiga |
| `client/index.html:16-20,25-27,34-36,57` | OG/Twitter/JSON-LD/title com RepoLens e URL antiga |
| `client/index.html:42` | Autor `https://github.com/DARIO-engineer` (divergente de `darpimen11`) |

### 11.3 Servidor/API

| Ficheiro:linha | Ocorrência |
|---|---|
| `api/badge/[...slug].js:62-63` | Texto do badge SVG `RepoLens` (e score) |
| `server/services/gemini.js:417,458` | Fallback PT/EN menciona `RepoLens` |
| `server/services/github.js:25,42` | `User-Agent: repolens-ai` |

### 11.4 Documentação, CI e pacote

| Ficheiro:linha | Ocorrência |
|---|---|
| `README.md:1,5,9,10,12,23,32,34,40,49,137` | Título, badges, URLs, texto e rodapé "RepoLens AI" |
| `.github/workflows/repolens-analysis.yml:1,18,27,54,65,70,89` | Nome do workflow, URL de produção, mensagens e comentários "RepoLens" |
| `package.json:2` | `"name": "repolens-ai"` |
| `package-lock.json` | Nome do pacote/lockfile (associado; não listado linha a linha) |
| `Building.md` / `client/README.md` | Documentos desatualizados a tratar no rebrand (ver P2-09) |

### 11.5 Chaves de armazenamento a migrar na Fase 1 (com `client/src/brand.js` como fonte única)

| Chave/Tipo | Localização | Migração sugerida |
|---|---|---|
| `repolens-lang` (localStorage) | `i18n-context.js:3` | Ler e migrar para `vislum-lang`; remover antiga |
| `repolens_usage` (localStorage) | `config.js:5` | Migrar para `vislum_usage` (preservar `count`/`lastReset`, normalizar formato antigo) |
| `repolens_usage_cookie` (cookie) | `apiKeyStorage.js:4` | Ler/migrar para cookie `vislum_usage_cookie`; apagar antigo |
| `repolens_user_key` | `config.js:6` | Migrar para `vislum_user_key` (opcional; por segurança, apagar a chave antiga após copiar) |
| `repolens_user_provider` | `config.js:7` | Migrar para `vislum_user_provider` |
| `repolens_key_validated` | `config.js:8` | Migrar para `vislum_key_validated` |
| `repolens-history` | `App.jsx:30` | Migrar para `vislum-history`; manter máximo 5 e URL/name/date |
| `repolens-ai-outage` | `App.jsx:31` | Migrar para `vislum-ai-outage` |
| `repolens_last_user_request` | `geminiClient.js:509` | Migrar para `vislum_last_user_request` |
| `repolens:storage-updated` (evento) | `apiKeyStorage.js:3` | Renomear para `vislum:storage-updated` (disparar ambos durante transição se necessário) |
| `cache_${owner}_${repo}_${lang}` (localStorage) | `geminiClient.js:197-202` | Versionar/prefixar ex.: `vislum_cache_v1_...`; invalidar cache antiga ou migrar com TTL |

---

## 12. Verificado sem ação necessária (pontos fortes a preservar)

- **Validação de URL e prevenção de SSRF no servidor:** `server/services/github.js:49-74` exige `https:`, hostname `github.com`/`www.github.com`, exatamente 2 segmentos, regex `[A-Za-z0-9_.-]+`; chamadas seguintes usam hosts fixos `api.github.com`/`raw.githubusercontent.com` com `encodeURIComponent` (`:78,92,98,111-112,119-125`). Não há fetch de URL arbitrária.
- **Âmbito de amostragem explícito e limitado:** `server/services/repositoryFiles.js:21-25,52-75` — máx. 8 ficheiros, 20 000 bytes/ficheiro, 60 000 bytes totais, 8 000 caracteres; exclusão de `.env`/chaves/lockfiles/binários; rejeição de conteúdo binário/control chars (`:87-94`).
- **Redação de segredos em ficheiros fonte + testes:** `repositoryFiles.js:78-85` cobre chaves privadas, tokens GitHub/Gemini/OpenAI/Stripe/AWS/Slack, Bearer, `api_key=...`, etc.; `repositoryFiles.test.js` cobre 6 casos e todos passam (`npm test` 6/6). **Nota:** estender a redação ao README (P2-07) e não assumir cobertura total (regex é best-effort).
- **Fallback honesto:** quando a IA falha, `server/services/gemini.js:394-496` devolve metadados com aviso explícito de que não houve revisão de código; `AnalysisResult` mostra badge "Metadata fallback" e aviso de escopo (`AnalysisResult.jsx:430-437,489-499`); `controller` marca `fallback: true` (`analyzeController.js:122-124,143-145,169`). Replicar esta honestidade na copy geral.
- **Cabeçalhos e limites básicos:** `applyApiHeaders` (`server/services/apiResponses.js:3-10`) define `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, CORS explícito; `server/index.js:10,15` desliga `x-powered-by` e limita JSON a 16 KB.
- **Gestão de erros do provider:** timeouts configuráveis, descoberta/fallback de modelos Gemini e OpenRouter (`openrouter.js:73-124`), distinção quota vs erro temporário, libertação do guard em `finally` (`analyzeController.js:182-184`) — manter e reforçar com testes.
- **Higiene de segredos no repositório:** `.gitignore:12-16` ignora `.env`, `.env.local`, `.env.*.local`, `server/.env`; `server/.env.example` só tem placeholders; nenhum segredo real rastreado nos ficheiros atuais; `geminiClient.js` e `manual-gemini-check.js` não imprimem o valor da chave (apenas comprimento/existência no script manual).
- **Build/lint/audit locais:** build Vite passa; lint cliente passa sem erros; audit de `client` e `server` a 0 vulnerabilidades; bundle JS inicial 119.04 KB gzip dentro do orçamento.
- **Acessibilidade base existente:** skip link (`App.jsx:326-329`), landmarks semânticos, `:focus-visible` global (`index.css:294-298`), `prefers-reduced-motion` para animações CSS (`index.css:306-332`), `aria-hidden` em ícones de navegação/vários SVGs, `role="alert"` na mensagem de erro geral, `role="status"`/`aria-live` no aviso de indisponibilidade (`App.jsx:444`), campo de chave `type="password"` (`ApiKeyModal.jsx:107`), `aria-label` no toggle de idioma e nos links sociais.
- **Cache transparente:** `geminiClient.js:480-498` mostra idade/TTL de 24 h e botão "Force fresh analysis"; resultado em cache sem manifesto de ficheiros é explicitamente sinalizado (`AnalysisResult.jsx:497-499`).

---

## 13. Plano proposto para as próximas fases (só após aprovação)

### Fase 1 — Rebrand KodaArq (pequeno, reversível, commits por tema)

1. Criar `client/src/brand.js` como única fonte de marca/identificadores (nome, tagline, URLs, prefixo de chaves/eventos/cookies, nome de ficheiro de exportação, User-Agent, labels de badge/workflow/docs) e substituir todas as ocorrências da secção 11.
2. Migrar `localStorage`/cookie/eventos listados na secção 11.5 com função de migração idempotente e limpeza das chaves antigas; atualizar/limpar cache versionado.
3. Atualizar `client/index.html` (title, description, canonical/OG/Twitter/JSON-LD, `theme-color`, `lang`), README/Building/client README, workflow `.github/workflows/repolens-analysis.yml` (nome/conteúdo/URLs), badge SVG e fallback do modelo.
4. Gerar/substituir assets de marca (favicon/OG) e documentar passos manuais (renomear repositório GitHub, domínio Vercel, env vars, workflow, redirects, perfis/links).

### Fase 2 — UI/UX e acessibilidade (10 itens)

1. Tema/tokens KodaArq (cores, tipografia, espaçamento, raios, sombras, durações) e remoção de hex/rgba avulsos.
2. Unificação das fontes (uma única estratégia de carregamento; remover Bricolage/DM Sans não usadas) + `font-display`/preload.
3. Contraste AA: corrigir botões primários, `UsageIndicator`, textos com opacidade; validar tabela de contraste.
4. Escala tipográfica legível (fim dos 8–10 px) e alvos de toque ≥44 px.
5. Modal de API Key acessível (`role="dialog"`, ESC, focus trap, foco inicial/restauro, `aria-label` fechar, erros reais com `role=alert`) e substituir `confirm()`.
6. `lang` dinâmico + i18n consolidada (paridade de chaves, erros do servidor/pt/en, `title`/`aria-label`/`aria-live`).
7. Gráficos SVG acessíveis: teclado/foco em ArchitectureGraph/HealthRadar/LanguageRing/RepoPersonality, tooltips em foco, alternativas textuais, `aria-hidden` consistente.
8. `prefers-reduced-motion` completo (RAF/SMIL/timers/scroll suave) e pausa de carrossel/polling em `document.hidden`.
9. Suporte a `prefers-color-scheme`/tema claro (ou decisão explícita documentada) e `color-scheme` CSS.
10. Estados de erro/loading/partilha consistentes, remoção de `CopilotBanner`/`ChallengeShowcase`/código morto e copy honesta em toda a UI/meta (incluindo fallback/parcial).

### Fase 3 — Engenharia (apenas problemas confirmados)

1. Atualizar lockfile raiz (`npm audit fix`) + audit da raiz no CI + remover deps não usadas/duplicadas.
2. Rate limit/estado de quota partilhados em Upstash (ou equivalente) + validação de IP/origem; proteção do `/api/analyze`.
3. Validação/limites/rate limit nos endpoints `share` e `badge`; validar UUID e tamanho.
4. Segredo do utilizador: `x-goog-api-key` em vez de `?key=`, CSP/cabeçalhos de segurança (Vercel), logging redigido sem prompts/content, aviso de armazenamento local.
5. Redação do README antes de enviar ao provider + delimitação de conteúdo não confiável/prompt injection + validação de saída.
6. Consolidar chamadas GitHub no servidor / payload da análise e reduzir duplicação cliente/servidor.
7. Testes: alargar `node --test`/introduzir testes de cliente para normalização de URL, guards, controllers, share, migração de storage; fixar actions por SHA; rever workflow de PR (não chamar produção).
8. Medir LCP/CLS/INP reais com Lighthouse antes/depois, otimizar favicon/OG, remover fontes duplicadas, reduzir animações/blur/polling, limitar cache local.
9. Limpeza de docs (`README.md`, `Building.md`, `client/README.md`) e assets órfãos; alinhar autor/URLs.
10. Entregar `docs/devto-update.md` com changelog do rebrand e lista de passos manuais.

### Critérios de aceitação para o rebrand

- Zero ocorrências de `repolens` no código/config/docs/assets públicos (excluindo eventual nota histórica/migração explicitamente documentada), confirmado por grep e por revisão de UI.
- Migração de `localStorage`/cookie testada (utilizador existente mantém idioma/histórico/quota; chaves antigas removidas).
- Copy pública alinhada com revisão amostral de até 8 ficheiros e não-auditoria de segurança; sem "deep/any/in seconds" absolutos.
- JS inicial `< 170 KB gzip` mantido; LCP `< 2.5s` e CLS `< 0.1` medidos em browser real (mobile throttled) e documentados.
- Nenhum par de contraste usado em texto falha 4.5:1; modal operável por teclado/leitor de ecrã; `prefers-reduced-motion` respeitado em CSS/JS/SMIL; `lang` correto.
- `npm audit --audit-level=high` sem vulnerabilidades altas/críticas na raiz, cliente e servidor; CI cobre testes relevantes.
- Nenhuma chave/segredo em logs, URLs ou repositório; endpoints `share`/`badge`/`analyze` com limites/rate limit e erros claros.

---

## 14. Confirmação pedida

A **Fase 0 termina aqui**. Não foi alterado nenhum ficheiro de código da aplicação; apenas foi criado este `docs/AUDIT.md`.

**Decisão registada:** o nome final do rebrand é **KodaArq** (não "Vislum", por já existir uma app com esse nome). A tagline continua pendente de escolha e deve respeitar a copy honesta definida em P1-01: evitar "any codebase", "in seconds" e prometer arquitetura completa; o produto faz revisão técnica amostral de até 8 ficheiros de repositórios públicos do GitHub, não uma auditoria completa nem de segurança.

Aguardo confirmação explícita para avançar, por favor indique:

1. **Aprovar a Fase 1 (rebrand KodaArq)** como descrita, incluindo `client/src/brand.js`, migração de `localStorage`/cookie e atualização de meta/docs/workflow/assets? (Confirmar tagline final e domínio/URLs.)
2. **Ordem/prioridade das Fases 2 e 3** — sugestão: Fase 1 → Fase 2 (UI/UX + acessibilidade em 10 itens) → Fase 3 (engenharia + medição real LCP/CLS + `docs/devto-update.md`).
3. **Decisões de produto pendentes:**
   - manter ou remover o bloco `CopilotBanner`/referências ao "GitHub Copilot CLI Challenge 2026" no produto KodaArq? (recomendo remover do produto e manter apenas no README/histórico se desejado);
   - tema claro/`prefers-color-scheme`: implementar tema claro ou assumir dark-only documentado?;
   - limite gratuito: manter 2 análises/dia mas com proteção server-side, ou alterar modelo (ex.: chave pessoal obrigatória)?;
   - domínio/URL definitivos do KodaArq e se o repositório GitHub será renomeado (`darpimen11/RepoLens.AI` → novo nome).

Sem esta confirmação, não avanço para implementação.
