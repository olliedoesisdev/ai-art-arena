import { test, expect } from '@playwright/test'

// Every public page should render, have exactly one h1, and never show a
// server error. These run signed out against whatever data the database has.
const PUBLIC_PAGES = ['/', '/contests', '/archive', '/leaderboard', '/privacy', '/terms', '/signin']

for (const path of PUBLIC_PAGES) {
  test(`${path} renders with one h1`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('body')).not.toContainText('Internal Server Error')
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })
}

test('robots.txt keeps crawlers out of admin and api', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text()
  expect(body).toContain('Disallow: /admin/')
  expect(body).toContain('Disallow: /api/')
  expect(body).toContain('/sitemap.xml')
})

test('sitemap lists the main sections', async ({ request }) => {
  const body = await (await request.get('/sitemap.xml')).text()
  for (const path of ['/contests', '/archive', '/leaderboard']) {
    expect(body).toContain(`${path}</loc>`)
  }
})

test('default share image is a PNG', async ({ request }) => {
  const response = await request.get('/opengraph-image')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('image/png')
})
