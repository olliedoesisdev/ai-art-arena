import { test, expect } from '@playwright/test'

// Signed-out visitors are sent to /signin with a `next` param so they land
// back where they started. These redirects are UX only: the real enforcement
// is RLS in Postgres plus server-side checks, covered by the database tests.

for (const path of ['/admin', '/admin/contests/new', '/account']) {
  test(`${path} redirects signed-out visitors to sign in`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/signin\?next=/)
    expect(new URL(page.url()).searchParams.get('next')).toBe(path)
  })
}

for (const path of ['/profile/me', '/contests/1/submit']) {
  test(`${path} sends signed-out visitors to sign in`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/signin/)
  })
}

test.describe('Sign-in page', () => {
  test('offers GitHub and email sign-in', async ({ page }) => {
    await page.goto('/signin')
    await expect(page.getByRole('button', { name: /github/i })).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })

  test('signup tab shows the create-account form', async ({ page }) => {
    await page.goto('/signin?tab=signup')
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible()
  })

  test('magic-link mode swaps the submit button', async ({ page }) => {
    await page.goto('/signin')
    await page.getByRole('button', { name: 'Email me a sign-in link instead' }).click()
    await expect(page.getByRole('button', { name: 'Email me a sign-in link', exact: true })).toBeVisible()
  })

  test('an external next param is not followed', async ({ page }) => {
    await page.goto('/signin?next=https://evil.example.com')
    const hidden = page.locator('input[name="next"]').first()
    if (await hidden.count()) {
      await expect(hidden).not.toHaveValue(/evil\.example\.com/)
    }
  })
})
