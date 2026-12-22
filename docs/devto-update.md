# KodaArq — atualização do rebrand (rascunho para dev.to)

> **KodaArq — AI-powered repository analysis and architecture overview from a bounded file sample.**

O RepoLens AI passou a chamar-se **KodaArq**. Mais do que uma mudança de nome, esta fase corrigiu copy enganadora, acessibilidade, segurança e performance. O produto continua a ser uma **revisão amostral de até 8 ficheiros** de um repositório público do GitHub — não uma auditoria completa nem de segurança.

## O que mudou

### Marca e honestidade do produto

- Nova identidade KodaArq, tagline honesta e metadados (title, description, Open Graph, Twitter Card, JSON-LD, favicon SVG, OG 1200×630).
- Migração idempotente de `localStorage`/cookie/eventos antigos para as chaves KodaArq, sem perder idioma, histórico ou quota.
- Remoção de referências ao desafio Copilot e de promessas absolutas como “any repository”, “deep analysis” ou “in seconds”.
- Design system KodaArq com tokens semânticos (slate, azul de marca contido, teal para análise/estrutura) e **dark por defeito com paridade light**, sem flash no carregamento e com alternador no header.
- Novo logo: ícone `K` em gradiente (PNG/WebP + favicon SVG/PNG + apple-touch-icon) e wordmark `KodaArq` a duas cores.

### Acessibilidade e UI

- Tokens de cor WCAG AA e foco visível consistente.
- Modal de API Key acessível (`role="dialog"`, focus trap, Escape, restauro de foco, erros com `role="alert"`).
- Paridade EN/PT validada por testes; `lang` dinâmico; `aria-label`/`aria-live`/`aria-hidden` corrigidos.
- Gráficos SVG nativos com alternativa textual e suporte a `prefers-reduced-motion`.
- Toasts substituídos por mensagens inline acessíveis; removida a dependência `react-toastify`.

### Segurança e engenharia

- Chave Gemini enviada no cabeçalho `x-goog-api-key`, nunca em `?key=`; logs de resposta do provider removidos/truncados.
- Rate limit e estado de indisponibilidade da IA partilhados via Upstash Redis/KV quando configurado, com fallback em memória e extração de IP não controlável pelo cliente.
- CORS restrito a same-origin e origens em `ALLOWED_ORIGINS`; cabeçalhos CSP, HSTS, `X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy` em `vercel.json`.
- Endpoints `share` e `badge` com validação de UUID/slug, limites de tamanho, rate limit e erro `503 SHARE_UNAVAILABLE` quando o Redis não está configurado.
- README redigido antes de ser enviado ao provider e conteúdo do repositório delimitado com marcadores `UNTRUSTED_*` contra prompt injection.
- Dependências alinhadas: removidos `@vercel/kv`, `openai` (servidor), `cors`, `axios` e `react-toastify` (cliente); axios/express/body-parser/qs/follow-redirects/proxy-addr atualizados nos lockfiles.
- Workflow de qualidade com `npm audit --audit-level=high`, testes do cliente e actions fixadas por SHA.

### Performance

- Fontes auto-hospedadas (subset latino, variável): Fraunces, Manrope e JetBrains Mono; removidas dependências de fontes externas.
- CSS de produção inline no `index.html` para eliminar um pedido render-blocking.
- `HeroOrb` sem blurs de 120 px e com menos partículas; elementos LCP sem animação de opacidade.
- Chamadas GitHub do cliente consolidadas num helper com cache curto e deduplicação de pedidos em voo; `/api/analyze` devolve metadados/linguagens/árvore limitados para os gráficos e o polling pausa com o separador oculto.
- Cache local de análises limitado por tamanho e número de entradas, com tratamento de `QuotaExceededError`.
- Bundle inicial reduzido de **122,6 KB** para **90,4 KB gzip** (orçamento: <170 KB).

## Medição (Lighthouse mobile, produção local)

3 execuções em `vite preview` com throttling mobile padrão do Lighthouse 13.4:

| Métrica | Resultado |
|---|---|
| Performance | 93–94 |
| LCP | 2,30–2,44 s |
| CLS | 0,000–0,003 |
| TBT | 213–245 ms |
| Acessibilidade | 100 |
| SEO | 100 |
| Best Practices | 96 (local; ver nota) |
| JS inicial | 90,4 KB gzip |

**Nota:** o Best Practices local fica em 96 porque os scripts `/_vercel/*` devolvem 404 no preview local; em produção devem carregar. A medição deve ser repetida no domínio final e complementada com dados de campo do Vercel Speed Insights. O `npm audit` não estava disponível no ambiente de desenvolvimento durante esta fase; os lockfiles foram atualizados para versões corrigidas e o audit corre em CI.

## Limitações conhecidas

- A análise continua limitada a uma amostra de até 8 ficheiros; o relatório não substitui revisão humana.
- O limite gratuito de 2 análises/dia no cliente é uma conveniência de UX; a proteção real é o rate limit/concorrência por IP no servidor.
- Sem Redis/KV configurado, os contadores ficam por instância e os share links ficam indisponíveis.
- No modo com chave pessoal, os dados do GitHub continuam a ser obtidos no cliente (com cache e deduplicação); no modo servidor, `/api/analyze` devolve os dados limitados necessários aos gráficos, mas a pré-validação do repositório no formulário ainda consulta a API pública do GitHub no browser.

## Passos manuais pendentes

- [ ] Renomear o repositório GitHub `darpimen11/RepoLens.AI` para `darpimen11/KodaArq` e atualizar o remote local.
- [ ] Confirmar/ligar o domínio `https://kodaarq.vercel.app` no projeto Vercel (ou atualizar canonical/OG/JSON-LD, `robots.txt`, `sitemap.xml`, README e `KODAARQ_URL` do workflow se o domínio mudar).
- [ ] Configurar variáveis na Vercel: `GEMINI_API_KEY`, opcional `OPENROUTER_API_KEY`, `GITHUB_TOKEN`, `KV_REST_API_URL`/`KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_*`), opcional `ALLOWED_ORIGINS`, `TRUST_PROXY`, `MAX_REQUESTS_PER_MINUTE`, `MAX_CONCURRENT_REQUESTS_PER_IP`, `AI_OUTAGE_WINDOW_MS`.
- [ ] Ligar um store Upstash Redis/Vercel KV e validar `POST /api/share/save`, `GET /api/share/:id` e `GET /api/badge/owner/repo.svg`.
- [ ] Confirmar que Vercel Analytics e Speed Insights estão ativos no projeto.
- [ ] Rodar `npm audit --audit-level=high` na raiz, `server/` e `client/` com acesso ao registry e confirmar o job de CI.
- [ ] Rodar Lighthouse mobile contra o domínio de produção (3 execuções) e comparar com os valores locais.
- [ ] Rodar o workflow manual `KodaArq Analysis` após o deploy.
- [ ] Decidir o destino do asset local `new_Logo.png` (não foi apagado nem incluído automaticamente nos assets do site).
- [ ] Se alguma chave Gemini/OpenRouter foi usada antes da mudança para cabeçalho, considerar rodá-la por precaução e rever a retenção de logs.
- [ ] Publicar este texto (adaptado) no dev.to com links para o repositório e a aplicação.
