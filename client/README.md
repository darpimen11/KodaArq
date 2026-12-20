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
- `src/components/` — UI components
- `src/lib/` — client-side API and storage helpers
- `src/hooks/` — React hooks
- `src/i18n-context.js` / `src/i18n.jsx` — English and Portuguese translations

## Environment

No client-side secrets are required. Optional personal API keys are stored in browser `localStorage` and sent directly to the chosen AI provider.
