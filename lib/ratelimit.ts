import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import crypto from "crypto";

// 1 vote per IP per contest per 24 hours.
// Authenticated users are keyed by email hash; anonymous by ip hash.
// Both are scoped per-contest so the window resets for each new contest.
export const voteRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(1, "24 h"),
  analytics: true,
  prefix: "vote",
});

// Build a rate limit key for a vote attempt.
// Authenticated: keyed by email hash + contestId
// Anonymous:     keyed by ipHash + contestId
// Raw PII never stored in Redis — always hashed with VOTE_HASH_SALT.
export function buildVoteRateLimitKey(
  email: string | null | undefined,
  ipHash: string,
  contestId?: string | null,
): string {
  const salt = process.env.VOTE_HASH_SALT;
  if (!salt) throw new Error("VOTE_HASH_SALT env var is required");

  if (email) {
    const emailHash = crypto
      .createHash("sha256")
      .update("email:" + email.toLowerCase().trim() + salt)
      .digest("hex")
      .slice(0, 32);
    return contestId ? `email:${emailHash}:${contestId}` : `email:${emailHash}`;
  }

  return contestId ? `ip:${ipHash}:${contestId}` : `ip:${ipHash}`;
}

// Hash an email address for storage in the votes table.
export function hashEmail(email: string): string {
  const salt = process.env.VOTE_HASH_SALT;
  if (!salt) throw new Error("VOTE_HASH_SALT env var is required");
  return crypto
    .createHash("sha256")
    .update(email.toLowerCase().trim() + salt)
    .digest("hex")
    .slice(0, 32);
}

// 100 admin requests per minute
export const adminRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 m"),
  analytics: true,
  prefix: "admin",
});

// 10 admin uploads per hour
export const adminUploadRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "1 h"),
  analytics: true,
  prefix: "admin_upload",
});

// 5 auth actions (signup, magic-link) per IP per 15 minutes
export const authRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  analytics: true,
  prefix: "auth",
});

// 3 password reset requests per IP per hour
export const resetRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(3, "1 h"),
  analytics: true,
  prefix: "reset",
});

// 50 prompt-votes per IP per 24 hours (one per artwork, separate from main votes)
export const promptVoteRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(50, "24 h"),
  analytics: true,
  prefix: "prompt_vote",
});

// 5 photo submissions per user per hour
export const submissionRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  analytics: true,
  prefix: "submission",
});
