import { expect, test } from '@playwright/test'
import { noSideways, shot } from './helpers'

// Netlify's free plan puts a "Powered by Netlify" badge over the bottom right corner of every page, and only a paid
// plan can turn it off. This stands in for it at the size measured on the live site.
test.beforeEach(({ page }) =>
  page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
    const badge = document.createElement('iframe')
    badge.id = 'nl-badge-frame'
    badge.title = 'Powered by Netlify'
    badge.style.cssText = 'position:fixed;right:0;bottom:0;width:197px;height:64px;border:0;z-index:2147483647;background:#0008'
    document.body.append(badge)
  })),
)

test('the host’s badge never covers the next button', async ({ page }) => {
  await page.goto('/make?sample=1')
  await expect(page.getByText('6 plays marked')).toBeVisible()
  await noSideways(page)
  await shot(page, 'badge-maker')
  await page.getByRole('button', { name: 'Build reel' }).click({ timeout: 5000 })
  await expect(page.getByRole('button', { name: 'Make my reel' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('link', { name: 'Privacy' }).click({ timeout: 5000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What we store, and what we don’t')
})

test('tagging a team still fits on the screen with the badge there', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/team/blue/tag')
  await page.getByRole('button', { name: 'Use the animated sample match' }).click()
  await page.getByRole('button', { name: /^1, Wren/ }).click()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(page.locator('video')).toBeInViewport()
  await page.getByRole('button', { name: 'Serve', exact: true }).click({ timeout: 5000, trial: true })
  await expect(page.getByRole('button', { name: 'Serve', exact: true })).toBeInViewport({ ratio: 1 })
  await shot(page, 'badge-roster')
  await page.getByRole('button', { name: 'See who’s covered' }).click({ timeout: 5000 })
})
