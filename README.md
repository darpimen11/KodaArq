# KodaArq

> **KodaArq — AI-powered repository analysis and architecture overview from a bounded file sample.**

[![Live Demo](https://img.shields.io/badge/Live-kodaarq.vercel.app-000?logo=vercel)](https://kodaarq.vercel.app)
[![Gemini AI](https://img.shields.io/badge/Powered%20by-Google%20Gemini%20AI-4285f4?logo=google)](https://ai.google.dev)
[![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev)
![KodaArq Score](https://kodaarq.vercel.app/api/badge/darpimen11/KodaArq.svg)

## What is KodaArq?

KodaArq is a web application that reviews a **bounded sample of up to 8 files** from a public GitHub repository using **Google Gemini AI** (with optional OpenRouter failover). It combines GitHub metadata, the README, repository structure, and the contents of selected source files. Paste a repo URL and get:

- **Architectural Summary** — Evidence-led notes about project structure and design patterns
- **Stack Overview** — Technologies, frameworks, and confirmed dependencies
- **Strengths & Weaknesses** — What the inspected sample does well and where it is limited
- **Improvement Suggestions** — Concrete, prioritized next steps
- **Beginner Tasks** — Possible entry points for new contributors
- **Report workspace** — Navigable sections, a collapsible file-inspection manifest, and clear disclosure when a cached result lacks evidence scope

## Optional AgentRouter (DeepSeek) + Gemini/OpenRouter failover

KodaArq can use **AgentRouter** with the `deepseek-v4.1-flash` model (OpenAI-compatible chat endpoint) when `AGENTROUTER_API_KEY` is configured and the gateway is reachable from the deployment network. The server sends the bounded repository sample there first; if the gateway is unreachable, returns a challenge page, rejects the model, or errors, KodaArq automatically falls back to the next configured provider.

| Priority | Provider / Model | Use Case |
|----------|------------------|----------|
| 1st | **AgentRouter · `deepseek-v4.1-flash`** | Primary analysis when configured and reachable from the deployment |
| 2nd | Gemini 2.5 Flash / discovered models | Fallback when AgentRouter is unavailable and `GEMINI_API_KEY` is configured |
| 3rd | OpenRouter (`OPENROUTER_MODEL` / `openrouter/auto`) | Last-resort fallback when configured |

AgentRouter’s gateway only accepts allow-listed client User-Agents; the default `AGENTROUTER_USER_AGENT=opencode/1.0` matches its documented OpenCode integration and can be overridden via environment. Model and API URL can be changed with `AGENTROUTER_MODEL` and `AGENTROUTER_API_URL`. If the configured provider/model does not respond successfully, KodaArq falls back to the next configured provider or returns the clearly labeled metadata-only fallback instead of forcing a broken result.

Provider discovery and failover improve resilience, but do not guarantee availability. If AI generation is unavailable, the app labels the result as a metadata-only fallback instead of presenting it as a completed code review.

## Analysis scope and limitations

- KodaArq inspects a **sample**, not every file: up to 8 selected source/configuration files per analysis, with per-file and total-size limits.
- Generated files, dependencies, binary assets, lockfiles, and paths that look sensitive (for example, `.env`, credentials, and private keys) are excluded. Common credential patterns are redacted before source text is sent to an AI provider.
- File contents are fetched from `raw.githubusercontent.com` to keep GitHub REST API usage low. Metadata requests still count against GitHub's rate limit; set `GITHUB_TOKEN` in production to raise the limit (recommended).
- The results UI lists the exact files retrieved for that analysis. The model is instructed to cite those paths and distinguish evidence from assumptions.
- Private repositories are not supported. A repository with no retrievable source files is rejected instead of receiving a misleading report.
- **This is not a security audit, a complete codebase review, or a dependency vulnerability scan.** It does not guarantee that every reported recommendation is correct. Review findings before acting on them.
- If AI generation is unavailable, the fallback contains repository metadata only and explicitly states that no code-quality assessment was produced.

## Visualizations

KodaArq includes pure-SVG visualizations built without chart libraries:

| Feature | Description |
|---------|-------------|
| **Language Ring** | Donut chart showing language breakdown with official GitHub colors |
| **Health Radar** | Pentagon radar chart displaying five metadata-derived health dimensions |
| **Architecture Graph** | Interactive node graph of the sampled project structure |
| **Repo Personality** | Metadata-derived archetype and trait summary |

These visuals are derived from GitHub metadata and sampled tree paths; they are signals, not a full audit.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, Vite 7.3, TailwindCSS v4, pure SVG |
| Backend | Express 5, AgentRouter DeepSeek (primary) + Gemini/OpenRouter failover, GitHub REST API |
| Deploy | Vercel (serverless functions) |
| Performance | React.lazy code-splitting, shared API data with short-lived cache, self-hosted fonts, inlined CSS, Vercel Speed Insights |
| Accessibility | WCAG landmarks, ARIA labels, keyboard-friendly charts, focus-visible, reduced motion |
| SEO | Open Graph, Twitter Cards, JSON-LD structured data |
| i18n | English, Portuguese |

## Installation

### 1. Backend setup

```bash
cd server
npm install
# Primary provider: AgentRouter (DeepSeek 4.1 Flash)
echo "AGENTROUTER_API_KEY=your_agentrouter_api_key_here" > .env
echo "AGENTROUTER_MODEL=deepseek-v4.1-flash" >> .env
# Optional fallbacks
# echo "GEMINI_API_KEY=your_gemini_api_key_here" >> .env
# echo "OPENROUTER_API_KEY=your_openrouter_api_key_here" >> .env
node index.js
```

### 2. Frontend setup

```bash
cd client
npm install
# Vite proxies /api requests to the backend at http://127.0.0.1:5000
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### 3. Production environment (Vercel)

Configure the variables from `server/.env.example`. `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_*` equivalents) are required for share links and are also used to share rate-limit and AI-outage state across serverless instances. Without Redis, those counters fall back to per-instance memory.

Optional hardening variables:

| Variable | Purpose |
|----------|---------|
| `ALLOWED_ORIGINS` | Comma-separated list of additional browser origins allowed to call `/api/*` |
| `TRUST_PROXY=1` | Trust `x-forwarded-for` on a self-hosted deployment behind a trusted proxy |
| `MAX_REQUESTS_PER_MINUTE` | Per-IP request budget for `/api/analyze` (default `15`) |
| `MAX_CONCURRENT_REQUESTS_PER_IP` | Per-IP concurrent analyses (default `2`) |
| `AI_OUTAGE_WINDOW_MS` | Default AI outage backoff window in milliseconds |

Then deploy from the repository root with the existing `vercel.json` configuration. `vercel.json` also sets a Content-Security-Policy, HSTS, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` for all routes.

## Free usage, rate limits and personal API keys

KodaArq allows 2 free analyses per day per client. That counter is a UX convenience; the backend separately enforces per-IP rate limits and concurrency guards, shared through Upstash Redis when configured. The `/api/analyze` endpoint is public by design and accepts same-origin requests plus origins listed in `ALLOWED_ORIGINS`.

After the free limit, you can add your own Gemini or OpenRouter API key. Personal keys are stored locally in the browser and sent directly to the selected AI provider, never to KodaArq servers. Gemini requests send the key in the `x-goog-api-key` header rather than a URL query parameter.

## Share links and badge

- Share links are stored for 30 days and are readable by anyone who has the UUID link. Payloads are validated and size-limited (analysis text up to 200 KB, total payload up to 250 KB).
- `GET /api/share/:id` validates the UUID format, and both share endpoints apply per-IP rate limits.
- `GET /api/badge/:owner/:repo.svg` validates the repository slug and applies its own rate limit.
- When Redis is not configured, share endpoints return `503 SHARE_UNAVAILABLE` with a clear message instead of crashing.

## Performance and accessibility

Measured locally against the production build (`vite preview`) with Lighthouse 13 mobile throttling, 3 runs: LCP 2.30–2.44 s, CLS 0.000–0.003, Performance 93–94, Accessibility 100, SEO 100, initial JS 90.4 KB gzip. Best Practices scored 96 locally only because Vercel's `/_vercel/*` analytics scripts return 404 outside Vercel; re-measure on the deployed domain. Fonts are self-hosted (latin subset) and the production stylesheet is inlined to avoid a render-blocking request. `/api/analyze` also returns a bounded subset of repository metadata, languages and tree paths so the visualizations render without extra browser-side GitHub calls; polling pauses while the tab is hidden.

## Security notes

- Repository content (README, tree, source files) is redacted for common credential patterns before being sent to an AI provider and is wrapped in explicit untrusted-data delimiters so the model treats it as data, not instructions.
- Server logs record status codes and short error messages, not provider response bodies, prompts, or user keys.
- API responses include `nosniff`, `no-referrer`, frame-denial and restrictive CSP headers; CORS echoes only same-origin or allow-listed origins.

## Contributing

1. Fork the repository
2. Create a branch (`git checkout -b feature/my-feature`)
3. Commit and push
4. Open a Pull Request

## License

MIT — see [LICENSE](LICENSE).

---

Made by [Dário Pimentel](https://github.com/darpimen11).
