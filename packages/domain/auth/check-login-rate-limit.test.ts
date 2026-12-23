import { describe, expect, it } from "vitest";
import { checkLoginRateLimit } from "./check-login-rate-limit.ts";

const now = new Date("2026-01-15T12:00:00.000Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

describe("checkLoginRateLimit", () => {
  it("allows up to four failures in the window", () => {
    expect(checkLoginRateLimit([], now)).toEqual({ allowed: true });
    expect(checkLoginRateLimit([1, 2, 3, 4].map(minutesAgo), now)).toEqual({ allowed: true });
  });

  it("blocks at five until the oldest counted failure leaves the window", () => {
    const failures = [3, 14, 1, 5, 2].map(minutesAgo);
    expect(checkLoginRateLimit(failures, now)).toEqual({
      allowed: false,
      retryAt: new Date(now.getTime() + 60_000),
    });
  });

  it("with more than five, waits until fewer than five remain", () => {
    const failures = [14, 13, 4, 3, 2, 1].map(minutesAgo);
    expect(checkLoginRateLimit(failures, now)).toEqual({
      allowed: false,
      retryAt: new Date(now.getTime() + 2 * 60_000),
    });
  });

  it("ignores a failure exactly 15 minutes old", () => {
    expect(checkLoginRateLimit([15, 4, 3, 2, 1].map(minutesAgo), now)).toEqual({ allowed: true });
  });
});
