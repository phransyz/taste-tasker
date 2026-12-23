import type { SessionValidity } from "./session.types.ts";

export function isSessionActive(session: SessionValidity, now: Date): boolean {
  return session.revokedAt === null && now.getTime() < session.expiresAt.getTime();
}
