/**
 * Lightweight in-memory sliding-window rate limiter for serverless/Node routes.
 * Per-instance only (not shared across replicas) — enough to blunt burst abuse on AI routes.
 */

export interface RateLimitConfig {
  /** Max allowed hits in the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Unix ms when the oldest counted hit falls out of the window. */
  retryAfterMs: number;
}

type Bucket = number[];

const buckets = new Map<string, Bucket>();

function prune(hits: Bucket, windowStart: number): Bucket {
  let i = 0;
  while (i < hits.length && hits[i]! < windowStart) i += 1;
  return i === 0 ? hits : hits.slice(i);
}

/**
 * Record a hit for `key` and return whether it is within the limit.
 * Keys should include a stable identity (e.g. `suggest-category:${uid}`).
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const prev = buckets.get(key) ?? [];
  const hits = prune(prev, windowStart);

  if (hits.length >= config.limit) {
    buckets.set(key, hits);
    const oldest = hits[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, oldest + config.windowMs - now),
    };
  }

  hits.push(now);
  buckets.set(key, hits);
  return {
    allowed: true,
    remaining: Math.max(0, config.limit - hits.length),
    retryAfterMs: 0,
  };
}

/** Test helper — clear all buckets between unit tests. */
export function __resetRateLimitForTests(): void {
  buckets.clear();
}
