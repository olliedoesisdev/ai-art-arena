import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { logger } from "@/lib/logger";

/*
 * Abuse throttling. This is NOT what enforces the contest rules: one vote per
 * user per contest, entry caps and verified-email checks all live in the
 * database (constraints + RLS). Rate limits only slow down scripted abuse and
 * protect the free-tier quotas.
 *
 * When UPSTASH_REDIS_REST_URL / _TOKEN are not set (local dev, or before the
 * keys exist), limiting is skipped and a warning is logged once. That keeps the
 * database guarantees intact while the throttle is offline.
 */

type LimiterName = "vote" | "submission" | "upload" | "admin";

const WINDOWS: Record<LimiterName, { tokens: number; window: `${number} ${"s" | "m" | "h"}` }> = {
  vote: { tokens: 20, window: "1 m" },
  submission: { tokens: 5, window: "1 h" },
  upload: { tokens: 10, window: "1 h" },
  admin: { tokens: 120, window: "1 m" },
};

const configured = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
let warned = false;
const limiters = new Map<LimiterName, Ratelimit>();

function limiter(name: LimiterName): Ratelimit | null {
  if (!configured) {
    if (!warned) {
      logger.warn("Upstash is not configured: rate limiting is disabled");
      warned = true;
    }
    return null;
  }
  let instance = limiters.get(name);
  if (!instance) {
    const { tokens, window } = WINDOWS[name];
    instance = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(tokens, window),
      prefix: `rl:${name}`,
    });
    limiters.set(name, instance);
  }
  return instance;
}

export interface RateLimitResult {
  ok: boolean;
  /** Epoch milliseconds when the window resets. */
  resetAt: number | null;
}

/**
 * Consume one token for `key` (a user id, never an email or raw IP).
 * If Redis is unreachable the request is allowed and the failure logged:
 * the database rules still hold, so failing open only loses throttling.
 */
export async function rateLimit(name: LimiterName, key: string): Promise<RateLimitResult> {
  const instance = limiter(name);
  if (!instance) return { ok: true, resetAt: null };
  try {
    const result = await instance.limit(key);
    return { ok: result.success, resetAt: result.reset };
  } catch (error) {
    logger.error({ err: error, limiter: name }, "rate limit check failed; allowing request");
    return { ok: true, resetAt: null };
  }
}
