# KodaArq client

React 19 + Vite 7 + Tailwind CSS v4 frontend for KodaArq.

## Development

```bash
npm install
npm run dev
```

The Vite dev server proxies `/api` requests to the Express backend at `http://127.0.0.1:5000`.

## Scripts

- `npm run dev` — start the Vite development server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run ESLint
- `npm test` — run unit tests with `node --test`

## Structure

- `src/brand.js` — single source of truth for KodaArq brand strings and storage keys
- `src/index.css` — semantic design tokens (`:root` light / `.dark` dark), primitives and self-hosted fonts
- `src/lib/theme.js` / `src/hooks/useTheme.js` / `src/components/ThemeToggle.jsx` — dark-default theme with light parity, persisted in `localStorage`
- `public/logo-k.png` / `public/logo-k.webp` / `public/favicon.svg` / `public/favicon.png` / `public/apple-touch-icon.png` — KodaArq logo and icons
- `src/components/` — UI components
- `src/lib/` — client-side API, GitHub cache, and storage helpers
- `src/hooks/` — React hooks
- `src/i18n-context.js` / `src/i18n.jsx` — English and Portuguese translations
- `public/fonts/` — self-hosted latin-subset variable fonts
- `public/robots.txt` / `public/sitemap.xml` — crawler metadata

## Environment

No client-side secrets are required. Optional personal API keys are stored in browser `localStorage` and sent directly to the chosen AI provider.
