import { expect, test } from '@playwright/test'
import { statSync } from 'node:fs'
import { noSideways, shot } from './helpers'

test('the sample match becomes a reel, and nothing is sent anywhere', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => {
    const local = r.url().startsWith('http://localhost:4173') || /^(blob|data):/.test(r.url())
    if (r.method() !== 'GET' || !local) sent.push(`${r.method()} ${r.url()}`)
  })
  await page.goto('/')
  await noSideways(page)
  await shot(page, 'home')
  await page.getByRole('link', { name: 'Try it with a sample match' }).locator('visible=true').click()
  await expect(page.getByText('6 plays marked')).toBeVisible()
  await noSideways(page)
  await shot(page, 'maker-plays')
  await page.getByRole('button', { name: 'Build reel' }).click()
  await noSideways(page)
  await page.getByRole('button', { name: 'Make my reel' }).click()
  await expect(page.getByRole('heading', { name: 'Your reel is ready' })).toBeVisible({ timeout: 90_000 })
  await shot(page, 'maker-done')
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download reel' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Sample-Athlete-reel.mp4')
  expect(statSync((await file.path())!).size).toBeGreaterThan(1_000_000)
  expect(sent).toEqual([])
})
