// Makes public/social.png and the README's pictures from the app itself: npm run pictures
// Build first. Everyone in these pictures is invented.
import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
import { preview } from 'vite'

const server = await preview({ preview: { port: 4174, strictPort: true } })
const base = 'http://localhost:4174'
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' })
try {
  const font = readFileSync(new URL('../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', import.meta.url)).toString('base64')
  const spots = [['Outside hitter', 20, 21], ['Middle blocker', 50, 21], ['Right side', 80, 21], ['Libero', 28, 70], ['Setter', 72, 70]]
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await card.setContent(`<style>
    @font-face { font-family: A; src: url(data:font/woff2;base64,${font}); font-weight: 100 900; font-stretch: 62% 125% }
    * { box-sizing: border-box; margin: 0 }
    body { width: 1200px; height: 630px; background: #0b5d55; color: #fff; font-family: A; position: relative }
    b { position: absolute; left: 64px; top: 56px; font-size: 34px; font-weight: 800 }
    h1 { position: absolute; left: 64px; top: 190px; width: 530px; font-size: 76px; line-height: 1; font-weight: 800; font-stretch: 125%; letter-spacing: -.015em }
    p { position: absolute; left: 64px; bottom: 60px; width: 500px; font-size: 32px; line-height: 1.3 }
    .court { position: absolute; right: 64px; top: 64px; width: 502px; height: 502px; background: #f2994a; border: 5px solid #fff }
    .net { position: absolute; left: -22px; right: -22px; top: -12px; height: 14px; background: #0d2321 }
    .attack { position: absolute; left: 0; right: 0; top: 38%; height: 5px; background: #fff }
    .spot { position: absolute; width: 27%; aspect-ratio: 1; border-radius: 50%; transform: translate(-50%, -50%); background: #0d2321; display: grid; place-items: center; text-align: center; font-size: 22px; line-height: 1.15; font-weight: 700; padding: 10px }
  </style><b>RosterReel</b><h1>Tap where you play</h1><p>Volleyball recruiting reels, made in your browser. Your footage never leaves your phone.</p>
  <div class="court"><div class="net"></div><div class="attack"></div>${spots.map(([name, x, y]) => `<div class="spot" style="left:${x}%;top:${y}%">${name}</div>`).join('')}</div>`)
  await card.evaluate(() => document.fonts.ready)
  await card.screenshot({ path: 'public/social.png' })

  mkdirSync('docs/images', { recursive: true })
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, baseURL: base })
  const take = async (name, page = phone) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `docs/images/${name}.png` })
  }
  await phone.goto('/')
  await take('home')
  await phone.goto('/make?sample=1')
  await phone.getByText('6 plays marked').waitFor()
  await phone.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  await take('plays')
  await phone.goto('/club/demo/family/blue-7')
  await phone.getByRole('link', { name: 'See the page' }).click()
  await phone.getByRole('heading', { level: 1 }).waitFor()
  await take('public-page')
  const laptop = await browser.newPage({ viewport: { width: 1280, height: 800 }, baseURL: base })
  await laptop.goto('/club/demo/saltmarsh/team/blue')
  await laptop.getByRole('heading', { level: 1 }).waitFor()
  await take('club', laptop)
} finally {
  await browser.close()
  await server.close()
}
