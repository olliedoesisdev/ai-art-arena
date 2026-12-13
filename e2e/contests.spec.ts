import { test, expect, type Page } from '@playwright/test'

// Bad or unknown ids show the not-found page and are kept out of search.
// (Status is 200 rather than 404 because the route streams behind a loading
// skeleton; the noindex tag is what matters for crawlers.)
for (const path of ['/contests/abc', '/contests/999999999', '/entries/not-a-uuid', '/entries/00000000-0000-4000-8000-000000000000', '/profile/no_such_user_xyz']) {
  test(`${path} shows not found`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    const robots = await page.locator('meta[name="robots"]').evaluateAll((els) =>
      els.map((el) => el.getAttribute('content') ?? ''),
    )
    expect(robots.length).toBeGreaterThan(0)
    for (const content of robots) expect(content).toContain('noindex')
  })
}

test('contest listing has a Voting now section', async ({ page }) => {
  await page.goto('/contests')
  await expect(page.getByRole('heading', { name: 'Voting now' })).toBeVisible()
})

// The tests below need a contest that is open for voting. They skip, rather
// than fail, when the database has none.
async function openLiveContest(page: Page): Promise<boolean> {
  await page.goto('/contests')
  const section = page.locator('section', { has: page.getByRole('heading', { name: 'Voting now' }) })
  const link = section.locator('a[href^="/contests/"]').first()
  if ((await link.count()) === 0) return false
  const href = await link.getAttribute('href')
  if (!href || !/^\/contests\/\d+$/.test(href)) return false
  // A full load, not a click: client navigation shows the loading skeleton
  // first, and the checks below do not wait for streamed content.
  await page.goto(href)
  return true
}

test('signed-out visitors are asked to sign in before voting', async ({ page }) => {
  test.skip(!(await openLiveContest(page)), 'no contest is open for voting')

  const voteButton = page.getByRole('button', { name: /^Vote for / }).first()
  test.skip((await voteButton.count()) === 0, 'live contest has no entries yet')

  await expect(voteButton).toHaveText('Sign in to vote')
  const contestPath = new URL(page.url()).pathname
  await voteButton.click()
  await expect(page).toHaveURL(/\/signin\?next=/)
  expect(new URL(page.url()).searchParams.get('next')).toBe(contestPath)
})

test('live contest page carries Event structured data', async ({ page }) => {
  test.skip(!(await openLiveContest(page)), 'no contest is open for voting')

  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(jsonLd.some((s) => s.includes('"@type":"Event"'))).toBe(true)
})
