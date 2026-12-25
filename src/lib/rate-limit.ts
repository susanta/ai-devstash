import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitAction =
  | "signIn"
  | "register"
  | "forgotPassword"
  | "resetPassword"
  | "resendVerification"
  | "upload"
  | "checkout"
  | "ai";

const RATE_LIMITS: Record<RateLimitAction, { requests: number; window: Duration }> = {
  signIn: { requests: 5, window: "15 m" },
  register: { requests: 3, window: "1 h" },
  forgotPassword: { requests: 3, window: "1 h" },
  resetPassword: { requests: 5, window: "15 m" },
  resendVerification: { requests: 3, window: "15 m" },
  upload: { requests: 30, window: "1 h" },
  // Starting Stripe Checkout, keyed by user id (used from Phase 2 of the Stripe integration).
  checkout: { requests: 10, window: "1 h" },
  // AI features (tag suggestions first), keyed by user id; all AI features share this budget.
  ai: { requests: 20, window: "1 h" },
};

/** After this, Upstash lets the request through instead of making the user wait. */
const UPSTASH_TIMEOUT_MS = 3000;

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  /** Unix time in ms when the window frees up again. */
  reset: number;
}

const ALLOWED: RateLimitResult = { success: true, remaining: Number.POSITIVE_INFINITY, reset: 0 };

let redis: Redis | null | undefined;
const limiters = new Map<RateLimitAction, Ratelimit>();

function getRedis(): Redis | null {
  if (redis !== undefined) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.error(
      "Rate limiting is off: UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is not set",
    );
    redis = null;
  } else {
    redis = new Redis({ url, token });
  }
  return redis;
}

function getLimiter(action: RateLimitAction): Ratelimit | null {
  const client = getRedis();
  if (!client) return null;

  let limiter = limiters.get(action);
  if (!limiter) {
    const { requests, window } = RATE_LIMITS[action];
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(requests, window),
      prefix: `devstash:ratelimit:${action}`,
      timeout: UPSTASH_TIMEOUT_MS,
    });
    limiters.set(action, limiter);
  }
  return limiter;
}

/**
 * Counts one attempt for `key` and says whether it's allowed. Fails open: when
 * Upstash isn't configured or can't be reached, every request is allowed.
 */
export async function checkRateLimit(
  action: RateLimitAction,
  key: string,
): Promise<RateLimitResult> {
  const limiter = getLimiter(action);
  if (!limiter) return ALLOWED;

  try {
    const { success, remaining, reset } = await limiter.limit(key);
    return { success, remaining, reset };
  } catch (error) {
    console.error(`Rate limit check failed for ${action}; allowing the request`, error);
    return ALLOWED;
  }
}

/** When the window for `key` frees up, without counting an attempt. */
export async function getRateLimitReset(action: RateLimitAction, key: string): Promise<number> {
  const limiter = getLimiter(action);
  if (!limiter) return 0;

  try {
    return (await limiter.getRemaining(key)).reset;
  } catch (error) {
    console.error(`Rate limit lookup failed for ${action}`, error);
    return 0;
  }
}

/**
 * The client's IP: first entry of x-forwarded-for (set by Vercel), then x-real-ip.
 * Outside a proxy that overwrites these headers, clients can fake them.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || headers.get("x-real-ip")?.trim() || "unknown";
}

/** Seconds until `reset`, at least 1 (for the Retry-After header). */
export function getRetryAfterSeconds(reset: number): number {
  return Math.max(1, Math.ceil((reset - Date.now()) / 1000));
}

export function getRateLimitMessage(reset: number): string {
  const minutes = Math.max(1, Math.ceil((reset - Date.now()) / 60_000));
  return `Too many attempts. Please try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}
