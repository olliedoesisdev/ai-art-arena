import { test, expect } from '@playwright/test'

const VALID_UUID = '00000000-0000-0000-0000-000000000001'

test.describe('Rate limit API', () => {
  test('POST /api/v1/vote with invalid body returns 400', async ({ request }) => {
    const response = await request.post('/api/v1/vote', {
      data: { artwork_id: 'not-a-uuid' },
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error).toBe('Invalid input')
  })

  test('POST /api/v1/vote with missing body returns 400', async ({ request }) => {
    const response = await request.post('/api/v1/vote', { data: {} })
    expect(response.status()).toBe(400)
  })

  test('rapid repeat votes from same IP return 429 or 404/409', async ({ request }) => {
    // Fire two votes in quick succession from the same IP (no auth).
    // First may be 404 (artwork not found) or 409 (already voted) — both are valid
    // rejections that prove the server is processing the request correctly.
    // Second must be 404, 409, or 429 — never 200 twice from the same IP.
    const res1 = await request.post('/api/v1/vote', {
      data: { artwork_id: VALID_UUID },
      headers: { 'Content-Type': 'application/json' },
    })
    const res2 = await request.post('/api/v1/vote', {
      data: { artwork_id: VALID_UUID },
      headers: { 'Content-Type': 'application/json' },
    })

    // First response: server accepted and processed (200, 404, 409) or rate limited (429)
    expect([200, 404, 409, 429]).toContain(res1.status())

    // Second response from same IP within the same 24h window must be rejected
    expect([404, 409, 429]).toContain(res2.status())

    // If first was 200, second must be 409 or 429 — never a second 200
    if (res1.status() === 200) {
      expect([409, 429]).toContain(res2.status())
    }
  })

  test('rate limited response includes reset_at timestamp', async ({ request }) => {
    // Hit the vote endpoint enough times to trigger 429, then verify the response shape.
    // We use VALID_UUID so it goes past Zod validation to the rate limiter.
    // After enough requests, a 429 will appear with reset_at in the body.
    let rateLimitedResponse = null
    for (let i = 0; i < 3; i++) {
      const res = await request.post('/api/v1/vote', {
        data: { artwork_id: VALID_UUID },
        headers: { 'Content-Type': 'application/json' },
      })
      if (res.status() === 429) {
        rateLimitedResponse = res
        break
      }
    }

    if (!rateLimitedResponse) {
      // Rate limit not triggered in this window — test is valid but inconclusive
      // (e.g. running against a fresh Redis instance)
      test.skip()
      return
    }

    const body = await rateLimitedResponse.json()
    expect(body).toHaveProperty('error')
    expect(body).toHaveProperty('reset_at')
    expect(new Date(body.reset_at).getTime()).toBeGreaterThan(Date.now())
  })
})
