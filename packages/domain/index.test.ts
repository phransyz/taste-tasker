import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  checkLoginRateLimit,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  isSessionActive,
  sessionExpiresAt,
  verifyPassword,
} from "./index.ts";

const now = new Date("2026-01-15T12:00:00.000Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

describe("password hashing", () => {
  it("produces a salted PHC Argon2id string", async () => {
    const [first, second] = await Promise.all([hashPassword("secret"), hashPassword("secret")]);
    expect(first).toMatch(
      /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
    );
    expect(first).not.toBe(second);
  });

  it("verifies the right password only", async () => {
    const stored = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", stored)).toBe(true);
    expect(await verifyPassword("wrong horse", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("verifies a stored hash with non-default parameters", async () => {
    const stored =
      "$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$CTFhFdXPJO1aFaMaO6Mm5c8y7cJHAph8ArZWb2GRPPc";
    await expect(verifyPassword("password", stored)).resolves.toBe(true);
  });

  it("returns false for a malformed or out-of-bounds stored hash", async () => {
    const stored = await hashPassword("secret");
    const salt = "c29tZXNhbHQ";
    const tag = "A".repeat(43);
    const malformed = [
      "",
      "secret",
      stored.slice(0, -30),
      `${stored}$extra`,
      stored.replace("argon2id", "argon2i"),
      stored.replace("v=19", "v=16"),
      `$argon2id$v=19$m=19456,t=0,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=19456,t=2,p=0$${salt}$${tag}`,
      `$argon2id$v=19$m=7,t=2,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=4294967295,t=2,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=19456,t=4294967295,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=19456,t=2,p=1$c2FsdA$${tag}`,
      `$argon2id$v=19$m=19456,t=2,p=1$${salt}$AA`,
      `$argon2id$v=19$m=19456,t=2,p=1$${salt}$`,
      // Just over each cap.
      `$argon2id$v=19$m=262145,t=2,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=19456,t=11,p=1$${salt}$${tag}`,
      `$argon2id$v=19$m=19456,t=2,p=17$${salt}$${tag}`,
    ];
    for (const candidate of malformed) {
      await expect(verifyPassword("secret", candidate), candidate).resolves.toBe(false);
    }
  });
});

describe("session tokens", () => {
  it("creates a random 32-byte token and its SHA-256 hash", () => {
    const first = createSessionToken();
    expect(Buffer.from(first.token, "base64url")).toHaveLength(32);
    expect(first.tokenHash).toBe(createHash("sha256").update(first.token).digest("hex"));
    expect(hashSessionToken(first.token)).toBe(first.tokenHash);
    expect(createSessionToken().token).not.toBe(first.token);
  });

  it("expires 30 days after creation", () => {
    expect(sessionExpiresAt(now).toISOString()).toBe("2026-02-14T12:00:00.000Z");
  });

  it("is inactive when revoked, expired, or exactly at expiry", () => {
    const expiresAt = sessionExpiresAt(now);
    const session = { expiresAt, revokedAt: null };
    expect(isSessionActive(session, new Date(expiresAt.getTime() - 1))).toBe(true);
    expect(isSessionActive(session, expiresAt)).toBe(false);
    expect(isSessionActive(session, new Date(expiresAt.getTime() + 1))).toBe(false);
    expect(isSessionActive({ expiresAt, revokedAt: now }, now)).toBe(false);
  });
});

describe("login rate limit", () => {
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
