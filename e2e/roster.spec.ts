import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { portrait } from './footage'
import { checkScreen } from './helpers'

async function openSample(page: Page) {
  await page.goto('/club/demo/saltmarsh/team/blue')
  await page.getByRole('link', { name: 'Tag a match' }).click()
  await page.getByRole('button', { name: 'Use the animated sample match' }).click()
  await expect(page.getByText('Tap the number as the play happens')).toBeVisible()
}
async function tag(page: Page, at: string, player: RegExp, skill: string) {
  await page.getByLabel('Position in video').fill(at)
  await page.getByRole('button', { name: player }).click()
  await page.getByRole('button', { name: skill, exact: true }).click()
}

test('one pass through a match gives reels for the whole team', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/team/blue')
  await page.getByRole('link', { name: 'Tag a match' }).click()
  await expect(page.getByText(/You marked plays last time in sample-match\.mp4/)).toBeVisible()
  await checkScreen(page, 'roster-footage')
  await page.getByRole('button', { name: 'Use the animated sample match' }).click()
  await expect(page.getByText('10 plays, saved')).toBeVisible()

  await page.getByLabel('Position in video').fill('5.4')
  await page.getByRole('button', { name: /^1, Wren/ }).click()
  await expect(page.getByText('What did #1 Wren do?')).toBeVisible()
  await checkScreen(page, 'roster-armed')
  // Video and skills have to be on screen together, without scrolling.
  await page.evaluate(() => scrollTo(0, 0))
  await expect(page.getByRole('button', { name: 'Serve', exact: true })).toBeInViewport({ ratio: 1 })
  // The play belongs to the moment the number was tapped, however long the skill takes.
  await page.getByLabel('Position in video').fill('20')
  await page.getByRole('button', { name: 'Dig', exact: true }).click()
  await expect(page.getByText('#1 Wren, dig added, starting at 0:02')).toBeVisible()

  await tag(page, '16.4', /^9, Bryn/, 'Serve')
  await tag(page, '26.2', /^4, Tamsin/, 'Attack')
  await tag(page, '30', /^17, Pia/, 'Block')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('13 plays, saved')).toBeVisible()
  await page.getByLabel('Show plays for').selectOption('blue-9')
  await expect(page.getByRole('region', { name: 'Marked plays' }).getByRole('listitem')).toHaveCount(1)
  await page.getByRole('button', { name: 'See who’s covered' }).click()

  await expect(page.getByRole('row', { name: /Juno/ }).getByRole('cell').first()).toContainText('2')
  await checkScreen(page, 'roster-covered')

  const files: string[] = []
  page.on('download', (d) => files.push(d.suggestedFilename()))
  await page.getByRole('button', { name: 'Make all 6 reels' }).click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(page.getByText('6 of 6 reels saved.')).toBeVisible({ timeout: 110_000 })
  expect(files.sort()).toEqual([
    '1-Wren-Castellow-reel.mp4', '11-Saffi-Lindenby-reel.mp4', '2-Odile-Fennimarsh-reel.mp4',
    '4-Tamsin-Quillfeather-reel.mp4', '7-Juno-Marlowick-reel.mp4', '9-Bryn-Oakhollow-reel.mp4',
  ])
  await checkScreen(page, 'roster-made')

  // Leaving and coming back finds the same plays.
  await page.getByRole('link', { name: '16 Blue' }).click()
  await page.getByRole('link', { name: 'Tag a match' }).click()
  await page.getByRole('button', { name: 'Reels' }).click()
  await expect(page.getByText(/Some plays are from sample-match\.mp4/)).toBeVisible()
  await expect(page.getByRole('row', { name: /Wren/ })).toContainText('1')
})

test('one failure doesn’t stop the rest, and what’s left can be made again', async ({ page }) => {
  await page.addInitScript(() => {
    // Break the second reel only.
    const Real = VideoEncoder
    let made = 0
    window.VideoEncoder = class extends Real {
      broken = ++made === 2
      encode(...args: Parameters<VideoEncoder['encode']>) {
        if (this.broken) throw new RangeError('Array buffer allocation failed')
        super.encode(...args)
      }
    } as typeof VideoEncoder
  })
  await openSample(page)
  await page.getByRole('button', { name: 'Reels' }).click()
  await page.getByRole('button', { name: 'Make all 3 reels' }).click()
  await expect(page.getByText('2 of 3 reels saved.')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('alert')).toContainText('ran out of memory')
  await page.getByRole('button', { name: 'Make the 1 left' }).click()
  await expect(page.getByText('3 of 3 reels saved.')).toBeVisible({ timeout: 60_000 })
})

test('cancelling stops the batch and leaving asks first', async ({ page }) => {
  await openSample(page)
  await page.getByRole('button', { name: 'Reels' }).click()
  await page.getByRole('button', { name: 'Make all 3 reels' }).click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('link', { name: '16 Blue' }).click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText(/^Cancelled\. \d of 3 reels saved\.$/)).toBeVisible({ timeout: 3000 })
  await expect(page.getByRole('button', { name: /^Make (the|all)/ })).toBeVisible()
})

test('a second match adds to the same plan', async ({ page }) => {
  await openSample(page)
  await page.getByRole('button', { name: 'Footage' }).click()
  await page.getByLabel(/Choose videos/).setInputFiles(portrait())
  await expect(page.getByText(/Filmed upright/)).toBeVisible()
  await page.getByRole('button', { name: 'Mark plays' }).click()
  await page.getByLabel('Video', { exact: true }).selectOption({ label: 'portrait.mp4' })
  await tag(page, '6', /^14, Isolde/, 'Block')
  await expect(page.getByText('11 plays, saved')).toBeVisible()
})
