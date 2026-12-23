import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { checkScreen, visit } from './helpers'

const pageLink = (page: Page) => page.getByRole('link', { name: 'See the page' }).getAttribute('href')
const robots = (page: Page) => page.locator('meta[name=robots]').getAttribute('content')

test('staff watch a reel, approve it, and the page goes live', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) outside.push(r.url()) })
  await page.goto('/club/demo/saltmarsh')
  await page.getByRole('link', { name: 'Review 1 waiting' }).click()
  await expect(page.getByRole('heading', { name: 'Saffi' })).toBeVisible()
  await expect(page.getByText('A guardian allows the public page.')).toBeVisible()
  await checkScreen(page, 'review')
  await page.getByRole('button', { name: /^Play reel/ }).click()
  await expect.poll(() => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText('Approved. Saffi’s page is live.')).toBeVisible()
  await expect(page.getByText('Nothing is waiting for review.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Review', exact: true })).toBeVisible()
  await checkScreen(page, 'review-done')

  await visit(page, '/club/demo/saltmarsh/athlete/blue-11')
  await checkScreen(page, 'review-athlete-live')
  await page.getByRole('link', { name: 'See the page' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Saffi')
  expect(outside).toEqual([])
})

test('the public page shows what the family agreed to, and asks not to be listed', async ({ page }) => {
  await page.goto('/club/demo/family/blue-7')
  await expect(page.getByText('The page is live.')).toBeVisible()
  await checkScreen(page, 'family-live')
  await page.getByRole('link', { name: 'See the page' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('JunoMarlowick')
  expect(await robots(page)).toBe('noindex, nofollow')
  await expect(page.getByRole('definition')).toContainText(['Outside hitter'])
  await expect(page.getByRole('link', { name: 'Email about Juno' })).toHaveAttribute('href', /^mailto:recruiting@example\.com\?subject=Juno%20Marlowick/)
  await checkScreen(page, 'public')
  await page.getByRole('button', { name: /^Play reel/ }).click()
  await expect(page.locator('video')).toBeVisible()
  // Leaving takes the tag away again, so the pages that should be found still can be.
  await page.getByRole('link', { name: 'Back to the demo club' }).click()
  await expect(page.locator('meta[name=robots]')).toHaveCount(0)
})

test('withdrawing, taking down and renewing the link each end the page, without saying why', async ({ page }) => {
  const gone = async (path: string) => {
    await visit(page, path)
    await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
    await expect(page.getByText(/Juno|Marlowick/)).toHaveCount(0)
    expect(await robots(page)).toBe('noindex, nofollow')
  }
  await page.goto('/club/demo/family/blue-7')
  const first = (await pageLink(page))!
  await page.getByRole('button', { name: 'Withdraw permission' }).click()
  await expect(page.getByText('The page isn’t public.')).toBeVisible()
  await gone(first)
  await checkScreen(page, 'public-unavailable')

  await visit(page, '/club/demo/family/blue-7')
  await page.getByRole('button', { name: /I allow this/ }).click()
  await visit(page, '/club/demo/saltmarsh/athlete/blue-7')
  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Make a new link' }).click()
  await expect.poll(() => pageLink(page)).not.toBe(first)
  const second = (await pageLink(page))!
  await gone(first)
  await visit(page, second)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Juno')

  await visit(page, '/club/demo/saltmarsh/athlete/blue-7')
  page.once('dialog', (d) => void d.accept())
  await page.getByRole('button', { name: 'Take the reel down' }).click()
  await expect(page.getByText(/Sent back to the family/)).toBeVisible()
  await gone(second)
})

test('a newer reel can be sent back while the approved one stays up', async ({ page }) => {
  await page.goto('/club/demo/family/blue-7')
  const path = (await pageLink(page))!
  await page.getByRole('button', { name: 'Send a newer reel' }).click()
  await page.getByLabel(/YouTube link/).fill('https://youtu.be/aB3_-xyz012')
  await page.getByRole('button', { name: 'Send for review' }).click()
  await expect(page.getByText(/The reel approved before stays up until then/)).toBeVisible()
  await expect(page.getByText('The page is live.')).toBeVisible()
  await visit(page, '/club/demo/saltmarsh/review')
  await page.getByRole('listitem').filter({ hasText: 'Juno' }).getByRole('button', { name: 'Send back' }).click()
  await expect(page.getByText('Sent back. Tell Juno’s family what to change.')).toBeVisible()
  await visit(page, '/club/demo/saltmarsh/athlete/blue-7')
  await expect(page.getByText(/Sent back to the family. The one approved before is still up/)).toBeVisible()
  await visit(page, path)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Juno')
})

test('the real address gives nothing away and never asks for an account', async ({ page }) => {
  await page.goto('/a/0f8fad5b-d9cb-469f-a165-70867728950e')
  await expect(page.getByRole('heading', { name: 'This page isn’t available' })).toBeVisible()
  expect(await robots(page)).toBe('noindex, nofollow')
})
