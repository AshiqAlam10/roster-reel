import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Saves a full-page screenshot to look at, in test-results/shots. */
export async function shot(page: Page, name: string) {
  const width = page.viewportSize()!.width
  await page.screenshot({ path: `test-results/shots/${name}-${width}.png`, fullPage: true })
}

/** Checks the page doesn't scroll sideways at this size, or on the narrowest phones we support. */
export async function noSideways(page: Page) {
  const was = page.viewportSize()!
  for (const width of [was.width, 320]) {
    await page.setViewportSize({ width, height: was.height })
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(over, `${page.url()} scrolls sideways at ${width}px`).toBeLessThanOrEqual(0)
  }
  await page.setViewportSize(was)
}
