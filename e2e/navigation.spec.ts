import { test, expect } from '@playwright/test'

test.describe('Navigation', () => {
  test('wordmark links home', async ({ page }) => {
    await page.goto('/leaderboard')
    await page.locator('header a', { hasText: 'Vote Gogh' }).first().click()
    await expect(page).toHaveURL(/\/$/)
  })

  for (const [label, path] of [
    ['Contests', '/contests'],
    ['Archive', '/archive'],
    ['Leaderboard', '/leaderboard'],
  ] as const) {
    test(`main nav "${label}" goes to ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto('/')
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label }).click()
      await expect(page).toHaveURL(new RegExp(`${path}$`))
    })
  }

  test('signed-out header offers Sign in', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('header').getByRole('link', { name: 'Sign in' }).first()).toBeVisible()
  })

  test('footer links to the legal pages', async ({ page }) => {
    await page.goto('/')
    const footer = page.locator('footer')
    await expect(footer.getByRole('link', { name: /privacy/i })).toHaveAttribute('href', '/privacy')
    await expect(footer.getByRole('link', { name: /terms/i })).toHaveAttribute('href', '/terms')
  })
})
