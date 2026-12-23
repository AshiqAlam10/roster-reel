import { chromium, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { cutOff, empty, oldCodec, portrait, soundOnly, turned, twoHours } from './footage'
import { noSideways, shot } from './helpers'

async function start(page: Page) {
  await page.goto('/make')
  await page.getByLabel('First name').fill('Sample')
  await page.getByLabel('Last name').fill('Athlete')
  await page.getByRole('button', { name: 'Add footage' }).click()
}
const add = (page: Page, ...files: string[]) => page.getByLabel(/Choose videos/).setInputFiles(files)
const alert = (page: Page) => page.getByRole('alert')

async function openSampleReel(page: Page) {
  await page.goto('/make?sample=1')
  await expect(page.getByText('6 plays marked')).toBeVisible()
  await page.getByRole('button', { name: 'Build reel' }).click()
}
const make = (page: Page) => page.getByRole('button', { name: 'Make my reel' }).click()

test('says what is wrong with files it cannot use, and keeps the ones it can', async ({ page }) => {
  await start(page)
  await add(page, oldCodec(), soundOnly(), empty(), portrait())
  await expect(page.getByText(/Filmed upright/)).toBeVisible()
  await expect(alert(page)).toContainText('can’t play old-codec.mp4')
  await expect(alert(page)).toContainText('no picture in sound-only.mp4')
  await expect(alert(page)).toContainText('empty.mp4 is empty')
  await expect(page.getByRole('button', { name: 'Remove' })).toHaveCount(1)
  await noSideways(page)
  await shot(page, 'maker-bad-files')
})

test('finds out before tagging that a video plays here but cannot be exported', async ({ page }) => {
  await page.addInitScript(() => {
    VideoDecoder.isConfigSupported = async (config) => ({ supported: false, config })
  })
  await start(page)
  await add(page, portrait())
  await expect(alert(page)).toContainText('can’t make a reel from it')
  await expect(page.getByRole('button', { name: 'Mark plays' })).toBeDisabled()
})

test('a browser with no H.264 encoder says so', async ({ baseURL }) => {
  const browser = await chromium.launch() // Playwright's own Chromium has none.
  const page = await browser.newPage({ baseURL })
  await page.addInitScript(() => Object.defineProperty(window, 'VideoEncoder', { value: undefined }))
  await start(page)
  await add(page, portrait())
  await expect(alert(page)).toContainText(/up-to-date Chrome/)
  await browser.close()
})

for (const [name, file] of [['upright', portrait], ['turned', turned]] as const) {
  test(`${name} phone video exports the right way up, with the circle on the athlete`, async ({ page }) => {
    await start(page)
    await add(page, file())
    await page.getByRole('button', { name: 'Mark plays' }).click()
    await page.getByLabel('Position in video').fill('8')
    await page.getByRole('button', { name: 'Attack', exact: true }).click()
    await page.getByRole('button', { name: /^Attack 0:04/ }).click()
    await page.getByRole('button', { name: 'Circle the athlete' }).click()
    await page.getByRole('button', { name: 'Tap the athlete in the video' }).click()
    await expect(page.getByText('Good, circled')).toBeVisible()
    await noSideways(page)
    await shot(page, `maker-${name}`)
    await page.getByRole('button', { name: 'Build reel' }).click()
    await make(page)
    await expect(page.getByRole('heading', { name: 'Your reel is ready' })).toBeVisible({ timeout: 60_000 })
    await page.locator('video').evaluate(async (v: HTMLVideoElement) => {
      v.currentTime = 4
      await new Promise((r) => v.addEventListener('seeked', r, { once: true }))
    })
    await shot(page, `maker-${name}-reel`)
  })
}

test('a two-hour match opens and exports a play from near the end', async ({ page }) => {
  const file = twoHours()
  await start(page)
  await add(page, file)
  await expect(page.getByText('2:00:20')).toBeVisible()
  await page.getByRole('button', { name: 'Mark plays' }).click()
  await page.getByLabel('Position in video').fill('7100')
  await page.getByRole('button', { name: 'Dig', exact: true }).click()
  await noSideways(page)
  await page.getByRole('button', { name: 'Build reel' }).click()
  await make(page)
  await expect(page.getByRole('heading', { name: 'Your reel is ready' })).toBeVisible({ timeout: 60_000 })
})

test('cancelling stops at once and keeps the plays', async ({ page }) => {
  await openSampleReel(page)
  await make(page)
  await expect(page.getByText(/Making your reel: [1-9]/)).toBeVisible()
  await shot(page, 'maker-working')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText('Cancelled. Your plays are still here.')).toBeVisible({ timeout: 2000 })
  await make(page)
  await expect(page.getByText(/Making your reel: [1-9]/)).toBeVisible()
})

test('asks before leaving the reel step during an export', async ({ page }) => {
  await openSampleReel(page)
  await make(page)
  await expect(page.getByText(/Making your reel/)).toBeVisible()
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('button', { name: 'Plays' }).click()
  await expect(page.getByText(/Making your reel/)).toBeVisible()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Plays' }).click()
  await expect(page.getByText('6 plays marked')).toBeVisible()
})

/** Breaks the encoder after a second or so of video. */
const breakEncoder = (page: Page, how: 'memory' | 'reclaimed' | 'stuck') =>
  page.addInitScript((how) => {
    const encode = VideoEncoder.prototype.encode
    if (how === 'stuck') Object.defineProperty(VideoEncoder.prototype, 'encodeQueueSize', { get: () => (n < 40 ? 0 : 99) })
    let n = 0
    VideoEncoder.prototype.encode = function (...args) {
      if (++n < 40) return encode.apply(this, args)
      if (how === 'memory') throw new RangeError('Array buffer allocation failed')
      if (how === 'reclaimed') throw new DOMException('Codec reclaimed due to inactivity.', 'InvalidStateError')
    }
  }, how)

test('running out of memory says what to close', async ({ page }) => {
  await breakEncoder(page, 'memory')
  await openSampleReel(page)
  await make(page)
  await expect(alert(page)).toContainText('ran out of memory')
  await noSideways(page)
  await shot(page, 'maker-failed')
})

test('losing the encoder while hidden says to keep the page open', async ({ page }) => {
  await breakEncoder(page, 'reclaimed')
  await openSampleReel(page)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { get: () => true })
    setTimeout(() => document.dispatchEvent(new Event('visibilitychange')), 50)
  })
  await make(page)
  await expect(alert(page)).toContainText('you left this page or the screen turned off')
})

test('an encoder that never answers is given up on', async ({ page }) => {
  await breakEncoder(page, 'stuck')
  await openSampleReel(page)
  await make(page)
  await expect(alert(page)).toContainText('got stuck', { timeout: 60_000 })
})

test('a video that was only half copied gives a message, not a broken reel', async ({ page }) => {
  await start(page)
  await add(page, cutOff())
  await expect(page.getByRole('button', { name: 'Remove' }).or(alert(page))).toBeVisible()
  if (await alert(page).isVisible()) return
  await page.getByRole('button', { name: 'Mark plays' }).click()
  await page.getByLabel('Position in video').fill('35')
  await page.getByRole('button', { name: 'Attack', exact: true }).click()
  await page.getByRole('button', { name: 'Build reel' }).click()
  await make(page)
  await expect(alert(page)).toContainText(/play 1 \(Attack/, { timeout: 60_000 })
})
