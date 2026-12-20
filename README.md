# RepoLens AI

> **Understand a GitHub repository with evidence-led analysis** — sampled source-code review powered by Gemini, with interactive visualizations

[![Live Demo](https://img.shields.io/badge/Live-repolens--ai.vercel.app-000?logo=vercel)](https://repolens-ai.vercel.app)
[![Built with Copilot CLI](https://img.shields.io/badge/Built%20with-GitHub%20Copilot%20CLI-8957e5?logo=github)](https://github.com/features/copilot)
[![Gemini AI](https://img.shields.io/badge/Powered%20by-Google%20Gemini%20AI-4285f4?logo=google)](https://ai.google.dev)
[![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev)
![RepoLens Score](https://repolens-ai.vercel.app/api/badge/darpimen11/RepoLens.AI.svg)
## What is RepoLens AI?

RepoLens AI is a web application that reviews a bounded sample of a public GitHub repository using **Google Gemini AI** (with optional OpenRouter failover). It combines GitHub metadata, the README, repository structure, and the contents of selected source files. Paste a repo URL and get:

- **Architectural Summary** — Project structure and design patterns
- **Stack Analysis** — Technologies, frameworks, and dependencies
- **Strengths & Weaknesses** — What the project does well and areas for improvement
- **Suggestions** — Actionable improvement ideas
- **Beginner Tasks** — Good first issues for new contributors
- **Report workspace** — Navigable sections, a collapsible file-inspection manifest, and clear disclosure when cached results lack evidence scope

## Powered by Gemini + OpenRouter Failover

RepoLens AI uses Gemini as the default provider for repository analysis. The backend features **automatic model discovery and fallback** — it detects which Gemini models are available on your API key and selects the best one:

| Priority | Model | Use Case |
|----------|-------|----------|
| 1st | **Gemini 2.0 Flash** | Fast, high-quality analysis (default) |
| 2nd | Gemini 2.0 Flash Lite | Lightweight fallback |
| 3rd | Gemini 1.5 Flash | Stable alternative |
| 4th | Gemini 1.5 Pro | Deep analysis fallback |

If Gemini is temporarily unavailable or quota-limited, RepoLens can automatically switch to **OpenRouter** (when `OPENROUTER_API_KEY` is configured) to keep analyses running.

> **Gemini 2.5 Pro compatible** — If you set `GEMINI_MODEL=gemini-2.5-pro` in your `.env`, RepoLens AI will use it as the preferred model. The auto-discovery system also detects Gemini 2.5 models automatically when available on your API key.

Provider discovery and failover improve resilience, but do not guarantee availability. If AI generation is unavailable, the app labels the result as a metadata-only fallback instead of presenting it as a completed code review.

## Analysis scope and limitations

- RepoLens inspects a **sample**, not every file: up to 8 selected source/configuration files per analysis, with per-file and total-size limits.
- Generated files, dependencies, binary assets, lockfiles, and paths that look sensitive (for example, .env, credentials, and private keys) are excluded. Common credential patterns are redacted before source text is sent to an AI provider.
- File contents are fetched from `raw.githubusercontent.com` to keep GitHub REST API usage low. Metadata requests still count against GitHub's rate limit; set `GITHUB_TOKEN` in production to raise the limit (recommended).
- The results UI lists the exact files retrieved for that analysis. The model is instructed to cite those paths and distinguish evidence from assumptions.
- Private repositories are not supported. A repository with no retrievable source files is rejected instead of receiving a misleading deep-analysis report.
- This is not a security audit, complete codebase review, dependency vulnerability scan, or guarantee that every reported recommendation is correct. Review findings before acting on them.
- If AI generation is unavailable, the fallback contains repository metadata only and explicitly states that no code-quality assessment was produced.
## Unique Visualizations

What sets RepoLens AI apart from other analysis tools:

| Feature | Description |
|---------|-------------|
| **Language Ring** | Animated donut chart showing language breakdown with official GitHub colors |
| **Health Radar** | Pentagon radar chart displaying 5 health dimensions |
| **Architecture Graph** | Interactive node graph of project structure with collapse/expand |
| **Repo Personality** | Myers-Briggs style personality analysis with archetypes and traits |

## Built with GitHub Copilot CLI

This project was built entirely with `gh copilot` in the terminal:

```bash
$ gh copilot suggest "refactor express server into modular architecture with services and routes"
$ gh copilot explain "why is API_KEY undefined when using ES modules with dotenv"
$ gh copilot suggest "create an SVG pentagon radar chart in React without any chart library"
```

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, Vite 7.3, TailwindCSS v4, Pure SVG |
| Backend | Express 5, Google Gemini AI (default) + OpenRouter failover, GitHub REST API |
| Deploy | Vercel (serverless functions) |
| Performance | React.lazy code-splitting, shared API fetch, Vercel Speed Insights |
| Accessibility | WCAG landmarks, ARIA labels, focus-visible, prefers-reduced-motion |
| SEO | Open Graph, Twitter Cards, JSON-LD structured data |
| i18n | English, Português Brasileiro |

## Installation

### 1. Backend Setup
```bash
cd server
npm install
# Create .env file with your Gemini API key
echo "GEMINI_API_KEY=your_gemini_api_key_here" > .env
# Optional: Specify a preferred model
echo "GEMINI_MODEL=gemini-2.0-flash" >> .env
# Optional: enable automatic OpenRouter fallback when Gemini fails
echo "OPENROUTER_API_KEY=your_openrouter_api_key_here" >> .env
echo "OPENROUTER_MODEL=openrouter/auto" >> .env
node index.js
```

### 2. Frontend Setup
```bash
cd client
npm install
# The Vite development server proxies /api requests to the backend at http://127.0.0.1:5000
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Roadmap

- [x] Gemini 2.0 Flash as default model
- [x] API Usage Tracking (2 free daily requests)
- [x] Personal API Key support (unlimited analyses)
- [x] Backend Rate Limiting & Request Guarding
- [x] Clean and Modular project structure
- [ ] Gemini 2.5 Pro as default model when generally available
- [ ] Caching layer for repeated analyses
- [ ] GitHub OAuth for saved reports
- [ ] Alternative AI models (open-source LLMs)
- [ ] PWA support with offline mode
- [ ] CI/CD with GitHub Actions (GitHub Actions)

## Contributing

1. Fork the repo
2. Create a branch (`git checkout -b feature/my-feature`)
3. Commit and push
4. Open a Pull Request

## License

MIT — see [LICENSE](LICENSE)

---

**darpimen11** · Built with GitHub Copilot CLI for the [DEV.to Copilot CLI Challenge 2026](https://dev.to/challenges/github)

*RepoLens AI is compatible with Google Gemini 2.0, Gemini 2.5 Pro, and future Gemini models via automatic model discovery.*
