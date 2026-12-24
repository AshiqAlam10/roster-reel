import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { checkScreen, noSideways } from './helpers'

const robots = (page: Page) => page.locator('meta[name=robots]')

test('home explains the club side and leads to the demo club', async ({ page }) => {
  await page.goto('/')
  await checkScreen(page, 'home')
  await page.getByRole('link', { name: 'Open the demo club' }).click()
  await expect(page.getByText('Everyone here is invented')).toBeVisible()
  await page.goBack()
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What we store, and what we don’t')
  await expect(robots(page)).toHaveCount(0)
  await checkScreen(page, 'privacy')
})

test('every step of the maker passes the same checks', async ({ page }) => {
  await page.goto('/make')
  await expect(page.getByRole('button', { name: 'Add footage' })).toBeVisible()
  await checkScreen(page, 'maker-athlete')
  await page.goto('/make?sample=1')
  await expect(page.getByText('6 plays marked')).toBeVisible()
  await checkScreen(page, 'maker-plays-checked')
  await page.getByRole('button', { name: 'Footage', exact: true }).click()
  await checkScreen(page, 'maker-footage')
  await page.getByRole('button', { name: 'Reel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Make my reel' })).toBeVisible()
  await checkScreen(page, 'maker-reel')
})

test('a wrong address says so and leads somewhere useful', async ({ page }) => {
  await page.goto('/reels/juno')
  await expect(page.getByRole('heading', { name: 'There’s no page here' })).toBeVisible()
  await expect(robots(page)).toHaveAttribute('content', /noindex/)
  await checkScreen(page, 'not-found')
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  await expect(page.getByRole('heading', { name: 'Tap where you play' })).toBeVisible()
  await expect(robots(page)).toHaveCount(0)
})

test('a part of the app that doesn’t load gets a message and a way out', async ({ page }) => {
  await page.route(/assets\/ClubApp/, (r) => r.abort())
  await page.goto('/club/demo')
  await expect(page.getByRole('heading', { name: 'Part of the app didn’t load' })).toBeVisible()
  await checkScreen(page, 'error-loading')
  await page.unroute(/assets\/ClubApp/)
  await page.getByRole('button', { name: 'Reload the page' }).click()
  await expect(page.getByText('Everyone here is invented')).toBeVisible()
})

test('a crash gets a message, and the rest of the app still works', async ({ page }) => {
  await page.route(/assets\/ClubApp/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'export default () => { throw new Error("boom") }' }))
  await page.goto('/club/demo')
  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
  await expect(page.getByText('boom')).toHaveCount(0)
  await noSideways(page)
  await page.getByRole('link', { name: 'Go to the home page' }).click()
  await expect(page.getByRole('heading', { name: 'Tap where you play' })).toBeVisible()
})

test('a shared link has a picture', async ({ page, request }) => {
  await page.goto('/')
  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  const res = await request.get(image!)
  expect(res.headers()['content-type']).toBe('image/png')
  const png = await res.body()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  expect(png.length).toBeLessThan(300_000)
  expect(await (await request.get('/robots.txt')).text()).toMatch(/^User-agent: \*/m)
})
