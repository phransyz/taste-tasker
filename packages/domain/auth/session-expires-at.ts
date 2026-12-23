const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export function sessionExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + SESSION_LIFETIME_MS);
}
