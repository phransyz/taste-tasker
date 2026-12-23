export type LoginRateLimit = { allowed: true } | { allowed: false; retryAt: Date };
