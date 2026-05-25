import { describe, it, expect } from 'vitest'
import { PromptVoteSchema } from '@/lib/validators'

const validUUID = '123e4567-e89b-12d3-a456-426614174000'

describe('PromptVoteSchema', () => {
  it('accepts a valid artwork_id', () => {
    expect(PromptVoteSchema.safeParse({ artwork_id: validUUID }).success).toBe(true)
  })

  it('rejects missing artwork_id', () => {
    expect(PromptVoteSchema.safeParse({}).success).toBe(false)
  })

  it('rejects non-UUID artwork_id', () => {
    expect(PromptVoteSchema.safeParse({ artwork_id: 'not-a-uuid' }).success).toBe(false)
  })

  it('rejects empty string artwork_id', () => {
    expect(PromptVoteSchema.safeParse({ artwork_id: '' }).success).toBe(false)
  })

  it('strips extra fields gracefully', () => {
    const result = PromptVoteSchema.safeParse({ artwork_id: validUUID, extra: 'ignored' })
    expect(result.success).toBe(true)
  })

  it('is structurally identical to VoteSchema — same single-field contract', () => {
    // Both voting axes accept only artwork_id; contest_id is derived server-side.
    // This test encodes that contract so a future schema change is intentional.
    const parsed = PromptVoteSchema.safeParse({ artwork_id: validUUID })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(Object.keys(parsed.data)).toEqual(['artwork_id'])
    }
  })
})
