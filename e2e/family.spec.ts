import { expect, test } from '@playwright/test'
import { checkScreen, visit } from './helpers'

test('a parent joins from a link, reads what becomes public, allows it, and withdraws in one tap', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/athlete/blue-4')
  await expect(page.getByText('No guardian has allowed the public page yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Invite parent or guardian' }).click()
  const link = await page.getByLabel('Invite link').inputValue()
  expect(link).toMatch(/\/club\/demo\/join\/[0-9a-f]{64}$/)
  await expect(page.getByText(/^Parent or guardian link, works until/)).toBeVisible()
  await checkScreen(page, 'family-invite')

  await visit(page, new URL(link).pathname)
  await expect(page.getByRole('heading', { name: 'Accept your invite' })).toBeVisible()
  // The secret is out of the address bar straight away, and out of the history.
  expect(page.url()).toMatch(/\/club\/demo\/join$/)
  await checkScreen(page, 'family-join')
  await page.getByRole('button', { name: 'Accept invite' }).click()

  await expect(page.getByRole('heading', { name: 'Tamsin Quillfeather' })).toBeVisible()
  await expect(page.getByText('Not yet')).toHaveCount(3)
  const list = page.getByRole('definition')
  await expect(list).toContainText(['Tamsin Quillfeather', '4', 'Outside hitter', '2029', '5′10″', 'recruiting@example.com', 'Saltmarsh Demo VBC, with its logo and color', 'The YouTube video the club approves, and its season'])
  await checkScreen(page, 'family-consent')
  await page.getByRole('button', { name: 'I’m Tamsin’s parent or guardian, and I allow this' }).click()
  await expect(page.getByText(/You allowed Tamsin’s public page on/)).toBeVisible()
  await checkScreen(page, 'family-allowed')
  await page.getByRole('button', { name: 'Withdraw permission' }).click()
  await expect(page.getByRole('button', { name: /I allow this/ })).toBeVisible()

  // The link only works once.
  await visit(page, new URL(link).pathname)
  await page.getByRole('button', { name: 'Accept invite' }).click()
  await expect(page.getByRole('alert')).toContainText('expired or was already used')
  await page.getByRole('link', { name: 'Your athletes' }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3)
  await checkScreen(page, 'family-home')
})

test('a family sends a YouTube link for review, and a bad link is explained', async ({ page }) => {
  await page.goto('/club/demo/family/blue-17')
  const box = page.getByLabel(/YouTube link/)
  await box.fill('https://vimeo.com/12345')
  await page.getByRole('button', { name: 'Send for review' }).click()
  await expect(page.getByRole('alert')).toContainText('isn’t a link to a YouTube video')
  await checkScreen(page, 'family-bad-link')
  await box.fill('https://www.youtube.com/watch?v=aB3_-xyz012&feature=share')
  await page.getByRole('button', { name: 'Send for review' }).click()
  await expect(page.getByText('The club has it and will check it')).toBeVisible()
  await page.getByRole('button', { name: 'Change the link' }).click()
  await expect(box).toHaveValue('https://youtu.be/aB3_-xyz012')
  await page.getByRole('button', { name: 'Never mind' }).click()
  await visit(page, '/club/demo/saltmarsh/athlete/blue-17')
  await expect(page.getByText(/Waiting for review/)).toBeVisible()
})

test('the club can remove a guardian, which ends their permission', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/athlete/blue-11')
  await expect(page.getByText(/A guardian has allowed/)).toBeVisible()
  page.once('dialog', (d) => {
    expect(d.message()).toContain('This also ends permission')
    void d.accept()
  })
  await page.getByRole('listitem').filter({ hasText: 'another.parent@example.com' }).getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('another.parent@example.com')).toHaveCount(0)
  await page.reload()
})

test('an athlete’s own account can’t give permission', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/athlete/blue-9')
  await page.getByRole('button', { name: 'Invite athlete' }).click()
  await visit(page, new URL(await page.getByLabel('Invite link').inputValue()).pathname)
  await page.getByRole('button', { name: 'Accept invite' }).click()
  await expect(page.getByText('Only a parent or guardian can allow your public page.')).toBeVisible()
  await expect(page.getByRole('button', { name: /I allow this/ })).toHaveCount(0)
})

test('a director invites, cancels and removes staff', async ({ page }) => {
  await page.goto('/club/demo/saltmarsh/staff')
  await expect(page.getByText('Director, you')).toBeVisible()
  await page.getByRole('button', { name: 'Invite coach' }).click()
  await expect(page.getByText('Coach link ready')).toBeVisible()
  await checkScreen(page, 'club-staff')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('heading', { name: 'Waiting to be accepted' })).toHaveCount(0)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('coach@example.com')).toHaveCount(0)
})

test('opening the join page without a link explains what to do', async ({ page }) => {
  await page.goto('/club/demo/join')
  await expect(page.getByRole('heading', { name: 'Open your invite link again' })).toBeVisible()
  // The real one hides its secret too, even before there's a database.
  await page.goto(`/join/${'a'.repeat(64)}`)
  await expect(page.getByRole('heading', { name: 'The club workspace isn’t set up yet' })).toBeVisible()
  expect(page.url()).toMatch(/\/join$/)
})
