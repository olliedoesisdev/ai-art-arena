import { test, expect } from '@playwright/test'

test.describe('Archive flow', () => {
  test('archive page loads and shows h1', async ({ page }) => {
    await page.goto('/archive')
    await expect(page).not.toHaveURL(/error/)
    await expect(page.locator('h1')).toBeVisible({ timeout: 8000 })
    await expect(page.locator('body')).not.toContainText('500')
  })

  test('archive page shows contest cards or empty state — not a blank page', async ({ page }) => {
    await page.goto('/archive')
    await page.waitForLoadState('networkidle')

    const cards = page.locator('a[href*="/contests/ai-art/"], a[href*="/contests/photo/"]')
    const emptyState = page.locator('text=/No archived contests|Check back after/i')

    const cardCount = await cards.count()
    const hasEmpty = await emptyState.isVisible({ timeout: 3000 }).catch(() => false)

    expect(cardCount + (hasEmpty ? 1 : 0)).toBeGreaterThan(0)
  })

  test('archive h1 contains "Archive" or "Hall of fame"', async ({ page }) => {
    await page.goto('/archive')
    await page.waitForLoadState('networkidle')
    const h1 = page.locator('h1').first()
    await expect(h1).toBeVisible({ timeout: 8000 })
    const text = await h1.textContent()
    expect(text?.toLowerCase()).toMatch(/archive|hall of fame/)
  })

  test('archive contest cards link to correct contest URL pattern', async ({ page }) => {
    await page.goto('/archive')
    await page.waitForLoadState('networkidle')

    const card = page.locator('a[href*="/contests/"]').first()
    const hasCard = await card.isVisible({ timeout: 5000 }).catch(() => false)
    if (!hasCard) {
      test.skip()
      return
    }

    const href = await card.getAttribute('href')
    expect(href).toMatch(/\/contests\/(ai-art|photo)\//)
  })
})
