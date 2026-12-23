import type { LoginRateLimit } from "./login-rate-limit.types.ts";

const MAX_LOGIN_FAILURES = 5;
const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;

/** failureTimes: failed attempts from a single IP, in any order. */
export function checkLoginRateLimit(failureTimes: readonly Date[], now: Date): LoginRateLimit {
  const counted = failureTimes
    .map((failureTime) => failureTime.getTime())
    .filter((failureTime) => now.getTime() - failureTime < LOGIN_FAILURE_WINDOW_MS)
    .sort((first, second) => first - second);
  if (counted.length < MAX_LOGIN_FAILURES) return { allowed: true };

  const blockingFailure = counted[counted.length - MAX_LOGIN_FAILURES];
  return { allowed: false, retryAt: new Date(blockingFailure + LOGIN_FAILURE_WINDOW_MS) };
}
