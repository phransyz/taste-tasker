export type SessionValidity = { expiresAt: Date; revokedAt: Date | null };

export type SessionToken = { token: string; tokenHash: string };
