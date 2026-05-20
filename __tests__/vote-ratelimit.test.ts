import { describe, it, expect, beforeAll } from 'vitest'
import { buildVoteRateLimitKey, hashEmail } from '@/lib/ratelimit'

// Real env required — ratelimit.ts throws if VOTE_HASH_SALT is missing.
// Set a test value before the module is imported via env stub in vitest.config.ts,
// or set it here (process.env mutations are visible in the same module scope).
beforeAll(() => {
  if (!process.env.VOTE_HASH_SALT) {
    process.env.VOTE_HASH_SALT = 'test-salt-32-chars-padded-here!!'
  }
})

const CONTEST_ID   = '00000000-0000-0000-0000-000000000001'
const CONTEST_ID_2 = '00000000-0000-0000-0000-000000000002'
const IP_HASH      = 'abcdef1234567890abcdef1234567890'

describe('buildVoteRateLimitKey', () => {
  it('returns email-based key scoped to contest when email is provided', () => {
    const key = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    expect(key).toContain(CONTEST_ID)
    expect(key).not.toContain('user@example.com') // must be hashed
    expect(key).not.toContain(IP_HASH)            // email path skips IP
    expect(key.startsWith('email:')).toBe(true)
  })

  it('returns ip-prefixed key when email is null', () => {
    const key = buildVoteRateLimitKey(null, IP_HASH, CONTEST_ID)
    expect(key).toBe(`ip:${IP_HASH}:${CONTEST_ID}`)
  })

  it('returns ip-prefixed key when email is undefined', () => {
    const key = buildVoteRateLimitKey(undefined, IP_HASH, CONTEST_ID)
    expect(key).toBe(`ip:${IP_HASH}:${CONTEST_ID}`)
  })

  it('normalises email case before hashing', () => {
    const key1 = buildVoteRateLimitKey('User@Example.COM', IP_HASH, CONTEST_ID)
    const key2 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    expect(key1).toBe(key2)
  })

  it('normalises email whitespace before hashing', () => {
    const key1 = buildVoteRateLimitKey('  user@example.com  ', IP_HASH, CONTEST_ID)
    const key2 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    expect(key1).toBe(key2)
  })

  it('produces different keys for different emails', () => {
    const key1 = buildVoteRateLimitKey('alice@example.com', IP_HASH, CONTEST_ID)
    const key2 = buildVoteRateLimitKey('bob@example.com', IP_HASH, CONTEST_ID)
    expect(key1).not.toBe(key2)
  })

  it('produces different keys for different contests', () => {
    const key1 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    const key2 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID_2)
    expect(key1).not.toBe(key2)
  })

  it('email key is deterministic across calls', () => {
    const key1 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    const key2 = buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)
    expect(key1).toBe(key2)
  })

  it('throws if VOTE_HASH_SALT is missing', () => {
    const saved = process.env.VOTE_HASH_SALT
    delete process.env.VOTE_HASH_SALT
    expect(() => buildVoteRateLimitKey('user@example.com', IP_HASH, CONTEST_ID)).toThrow('VOTE_HASH_SALT')
    process.env.VOTE_HASH_SALT = saved
  })
})

describe('hashEmail', () => {
  it('returns a 32-char hex string', () => {
    const hash = hashEmail('user@example.com')
    expect(hash).toMatch(/^[a-f0-9]{32}$/)
  })

  it('is deterministic for the same input', () => {
    expect(hashEmail('user@example.com')).toBe(hashEmail('user@example.com'))
  })

  it('normalises case', () => {
    expect(hashEmail('User@Example.COM')).toBe(hashEmail('user@example.com'))
  })

  it('normalises whitespace', () => {
    expect(hashEmail('  user@example.com  ')).toBe(hashEmail('user@example.com'))
  })

  it('produces different hashes for different emails', () => {
    expect(hashEmail('alice@example.com')).not.toBe(hashEmail('bob@example.com'))
  })

  it('throws if VOTE_HASH_SALT is missing', () => {
    const saved = process.env.VOTE_HASH_SALT
    delete process.env.VOTE_HASH_SALT
    expect(() => hashEmail('user@example.com')).toThrow('VOTE_HASH_SALT')
    process.env.VOTE_HASH_SALT = saved
  })
})
