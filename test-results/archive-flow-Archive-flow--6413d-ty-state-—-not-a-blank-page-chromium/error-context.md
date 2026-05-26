# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: archive-flow.spec.ts >> Archive flow >> archive page shows contest cards or empty state — not a blank page
- Location: e2e\archive-flow.spec.ts:11:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/archive", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - generic [ref=e3]:
      - link "Directed Output" [ref=e4] [cursor=pointer]:
        - /url: /
        - generic [ref=e5]: Directed Output
      - navigation [ref=e6]:
        - link "Home" [ref=e7] [cursor=pointer]:
          - /url: /
        - link "About" [ref=e8] [cursor=pointer]:
          - /url: /about
        - link "Contests" [ref=e9] [cursor=pointer]:
          - /url: /contests
        - link "Archive" [ref=e10] [cursor=pointer]:
          - /url: /archive
        - link "Leaderboard" [ref=e11] [cursor=pointer]:
          - /url: /leaderboard
        - link "Blog" [ref=e12] [cursor=pointer]:
          - /url: /blog
      - generic [ref=e13]:
        - link "Sign in" [ref=e15] [cursor=pointer]:
          - /url: /signin
        - link "Vote now →" [ref=e16] [cursor=pointer]:
          - /url: /contests
        - button "Open menu" [ref=e17] [cursor=pointer]
  - main [ref=e22]:
    - generic [ref=e24]:
      - paragraph [ref=e25]: Hall of fame
      - heading "Contest Archive" [level=1] [ref=e26]
      - paragraph [ref=e27]: Every past contest, final votes, and winner on record.
      - generic [ref=e28]:
        - link [ref=e29] [cursor=pointer]:
          - /url: /contests/photo/30a12070-ec63-467d-b832-6748a4be90f2
          - article [ref=e30]:
            - generic [ref=e31]:
              - img "Boumtje, half way outta the box" [ref=e32]
              - generic [ref=e33]: ★ Winner
            - generic [ref=e34]:
              - generic [ref=e35]:
                - 'heading "Contest #2" [level=3] [ref=e36]'
                - generic [ref=e37]: May 2026
              - paragraph [ref=e38]: Boumtje, half way outta the box
              - paragraph [ref=e39]: 20 votes
        - link [ref=e40] [cursor=pointer]:
          - /url: /contests/ai-art/8fe38470-1e25-4d25-8a95-6b8bc1c4fd67
          - article [ref=e41]:
            - generic [ref=e42]:
              - 'img "Title: \"The Observer" [ref=e43]'
              - generic [ref=e44]: ★ Winner
            - generic [ref=e45]:
              - generic [ref=e46]:
                - 'heading "Contest #1" [level=3] [ref=e47]'
                - generic [ref=e48]: May 2026
              - paragraph [ref=e49]: "Title: \"The Observer"
              - paragraph [ref=e50]: 5 votes
  - contentinfo [ref=e51]:
    - generic [ref=e52]:
      - paragraph [ref=e53]: © 2026 Directed Output
      - navigation [ref=e54]:
        - link "Home" [ref=e55] [cursor=pointer]:
          - /url: /
        - link "About" [ref=e56] [cursor=pointer]:
          - /url: /about
        - link "Archive" [ref=e57] [cursor=pointer]:
          - /url: /archive
        - link "Leaderboard" [ref=e58] [cursor=pointer]:
          - /url: /leaderboard
        - link "Privacy" [ref=e59] [cursor=pointer]:
          - /url: /privacy
        - link "Terms" [ref=e60] [cursor=pointer]:
          - /url: /terms
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test.describe('Archive flow', () => {
  4  |   test('archive page loads and shows h1', async ({ page }) => {
  5  |     await page.goto('/archive')
  6  |     await expect(page).not.toHaveURL(/error/)
  7  |     await expect(page.locator('h1')).toBeVisible({ timeout: 8000 })
  8  |     await expect(page.locator('body')).not.toContainText('500')
  9  |   })
  10 | 
  11 |   test('archive page shows contest cards or empty state — not a blank page', async ({ page }) => {
> 12 |     await page.goto('/archive')
     |                ^ Error: page.goto: Test timeout of 30000ms exceeded.
  13 |     await page.waitForLoadState('networkidle')
  14 | 
  15 |     const cards = page.locator('a[href*="/contests/ai-art/"], a[href*="/contests/photo/"]')
  16 |     const emptyState = page.locator('text=/No archived contests|Check back after/i')
  17 | 
  18 |     const cardCount = await cards.count()
  19 |     const hasEmpty = await emptyState.isVisible({ timeout: 3000 }).catch(() => false)
  20 | 
  21 |     expect(cardCount + (hasEmpty ? 1 : 0)).toBeGreaterThan(0)
  22 |   })
  23 | 
  24 |   test('archive h1 contains "Archive" or "Hall of fame"', async ({ page }) => {
  25 |     await page.goto('/archive')
  26 |     await page.waitForLoadState('networkidle')
  27 |     const h1 = page.locator('h1').first()
  28 |     await expect(h1).toBeVisible({ timeout: 8000 })
  29 |     const text = await h1.textContent()
  30 |     expect(text?.toLowerCase()).toMatch(/archive|hall of fame/)
  31 |   })
  32 | 
  33 |   test('archive contest cards link to correct contest URL pattern', async ({ page }) => {
  34 |     await page.goto('/archive')
  35 |     await page.waitForLoadState('networkidle')
  36 | 
  37 |     const card = page.locator('a[href*="/contests/"]').first()
  38 |     const hasCard = await card.isVisible({ timeout: 5000 }).catch(() => false)
  39 |     if (!hasCard) {
  40 |       test.skip()
  41 |       return
  42 |     }
  43 | 
  44 |     const href = await card.getAttribute('href')
  45 |     expect(href).toMatch(/\/contests\/(ai-art|photo)\//)
  46 |   })
  47 | })
  48 | 
```