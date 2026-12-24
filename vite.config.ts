import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Shared links need the picture's full address. Netlify gives builds the site's address as URL.
const site = (process.env.SITE_URL ?? process.env.URL ?? '').replace(/\/$/, '')

export default defineConfig({
  plugins: [react(), tailwindcss(), { name: 'site-address', transformIndexHtml: (html) => html.replaceAll('%SITE%', site) }],
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30000 },
})
