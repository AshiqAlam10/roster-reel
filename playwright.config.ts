import { defineConfig } from '@playwright/test'

// Exports need H.264, which Playwright's own Chromium leaves out, so tests run in installed Chrome.
// Set PW_CHANNEL=msedge to use Edge.
const channel = process.env.PW_CHANNEL ?? 'chrome'

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  timeout: 120_000,
  workers: 3,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', channel, trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } }, testIgnore: /failures/ },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
