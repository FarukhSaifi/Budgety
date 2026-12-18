import { afterEach, describe, expect, it } from "vitest";

import { __resetRateLimitForTests, checkRateLimit } from "./rateLimit";

describe("checkRateLimit", () => {
  afterEach(() => {
    __resetRateLimitForTests();
  });

  it("allows hits under the limit", () => {
    const key = "test:under";
    const first = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    const second = checkRateLimit(key, { limit: 2, windowMs: 60_000 });
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
  });

  it("blocks when the limit is exceeded", () => {
    const key = "test:block";
    checkRateLimit(key, { limit: 1, windowMs: 60_000 });
    const blocked = checkRateLimit(key, { limit: 1, windowMs: 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });
});
