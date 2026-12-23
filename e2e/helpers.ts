import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Saves a full-page screenshot to look at, in .shots. */
export async function shot(page: Page, name: string) {
  const width = page.viewportSize()!.width
  await page.screenshot({ path: `.shots/${name}-${width}.png`, fullPage: true })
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

/** Everything we expect of every screen: fits the width, passes axe, has thumb-sized targets. Saves a screenshot. */
export async function checkScreen(page: Page, name: string) {
  await noSideways(page)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`), `accessibility of ${name}`).toEqual([])
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, select, textarea, a, input:not(.sr-only)')]
      // Links inside a sentence are allowed to be the height of the text.
      .filter((e) => !(e.tagName === 'A' && e.closest('p')) && (e as HTMLElement).checkVisibility())
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.height < 47.5 || r.width < 47.5)
      .map(({ e, r }) => `${e.tagName} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`),
  )
  expect(small, `touch targets on ${name}`).toEqual([])
  await shot(page, name)
}

/** Goes to an address the way the app does, keeping what the demo has in memory. */
export async function visit(page: Page, path: string) {
  await page.evaluate((path) => {
    history.pushState({}, '', path)
    dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}
