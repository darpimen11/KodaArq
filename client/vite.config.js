import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

/**
 * Inlines the single production stylesheet into index.html so the first paint
 * does not wait on an extra render-blocking request. The CSP allows inline
 * styles (`style-src 'self' 'unsafe-inline'`).
 */
function inlineCss() {
  return {
    name: 'kodaarq-inline-css',
    apply: 'build',
    enforce: 'post',
    closeBundle() {
      const outDir = path.join(rootDir, 'dist')
      const htmlPath = path.join(outDir, 'index.html')
      if (!fs.existsSync(htmlPath)) return

      let html = fs.readFileSync(htmlPath, 'utf8')
      const links = html.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || []
      let changed = false

      for (const tag of links) {
        const href = tag.match(/href="(\/assets\/[^"]+\.css)"/)?.[1]
        if (!href) continue
        const cssPath = path.join(outDir, href.slice(1))
        if (!fs.existsSync(cssPath)) continue
        const css = fs.readFileSync(cssPath, 'utf8')
        html = html.replace(tag, `<style>${css}</style>`)
        fs.unlinkSync(cssPath)
        changed = true
      }

      if (changed) fs.writeFileSync(htmlPath, html)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), inlineCss()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
})
