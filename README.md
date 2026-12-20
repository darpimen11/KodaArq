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

## Powered by Gemini + OpenRouter failover

KodaArq uses Gemini as the default provider for repository analysis. The backend features **automatic model discovery and fallback** — it detects which Gemini models are available on your API key and selects a compatible model:

| Priority | Model | Use Case |
|----------|-------|----------|
| 1st | **Gemini 2.5 Flash** | Default high-quality analysis |
| 2nd | Gemini 2.5 Pro | Preferred when configured or discovered |
| 3rd | Gemini 2.0 Flash | Lightweight fallback |
| 4th | Gemini 1.5 Flash / Pro | Compatibility fallback |

If Gemini is temporarily unavailable or quota-limited, KodaArq can switch to **OpenRouter** when `OPENROUTER_API_KEY` is configured.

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
| Backend | Express 5, Google Gemini AI (default) + OpenRouter failover, GitHub REST API |
| Deploy | Vercel (serverless functions) |
| Performance | React.lazy code-splitting, shared API data, Vercel Speed Insights |
| Accessibility | WCAG landmarks, ARIA labels, keyboard-friendly charts, focus-visible, reduced motion |
| SEO | Open Graph, Twitter Cards, JSON-LD structured data |
| i18n | English, Portuguese |

## Installation

### 1. Backend setup

```bash
cd server
npm install
# Create .env with your Gemini API key
echo "GEMINI_API_KEY=your_gemini_api_key_here" > .env
# Optional: specify a preferred model
echo "GEMINI_MODEL=gemini-2.5-flash" >> .env
# Optional: enable automatic OpenRouter fallback when Gemini fails
echo "OPENROUTER_API_KEY=your_openrouter_api_key_here" >> .env
echo "OPENROUTER_MODEL=openrouter/auto" >> .env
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

Configure the required variables from `server/.env.example`, plus `KV_REST_API_URL` / `KV_REST_API_TOKEN` for share links. Then deploy from the repository root with the existing `vercel.json` configuration.

## Free usage and personal API keys

KodaArq allows 2 free analyses per day per client, with server-side request guards. After the free limit, you can add your own Gemini or OpenRouter API key. Personal keys are stored locally in the browser and sent directly to the selected AI provider, never to KodaArq servers.

## Contributing

1. Fork the repository
2. Create a branch (`git checkout -b feature/my-feature`)
3. Commit and push
4. Open a Pull Request

## License

MIT — see [LICENSE](LICENSE).

---

Made by [Dário Pimentel](https://github.com/darpimen11).
