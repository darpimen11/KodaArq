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

## Decisões de produto

- **Tema:** dark-only, com a decisão documentada e `color-scheme: dark`.
- **Limite gratuito:** 2 análises por dia no cliente, com proteção adicional no servidor (rate limit por IP e estado partilhado quando configurado).
- **Fallback:** se a IA falhar, o resultado é claramente rotulado como resumo de metadados, sem conclusões de qualidade de código.
- **Privacidade:** segredos comuns são redigidos antes de enviar conteúdo ao fornecedor de IA; o README também é redigido.
