import { test, expect } from '@playwright/test'

test('pages are served with the security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers()

  expect(headers['x-frame-options']).toBe('DENY')
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['strict-transport-security']).toContain('max-age=63072000')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['permissions-policy']).toContain('camera=()')

  const csp = headers['content-security-policy']
  expect(csp).toMatch(/script-src [^;]*'nonce-[A-Za-z0-9+/=]+'/)
  expect(csp).toContain("frame-ancestors 'none'")
  expect(csp).toContain("object-src 'none'")
  expect(csp).toContain("base-uri 'self'")
})

test('each request gets a fresh CSP nonce', async ({ request }) => {
  const nonce = async () =>
    (await request.get('/')).headers()['content-security-policy'].match(/'nonce-([^']+)'/)?.[1]
  const [a, b] = [await nonce(), await nonce()]
  expect(a).toBeTruthy()
  expect(a).not.toBe(b)
})
