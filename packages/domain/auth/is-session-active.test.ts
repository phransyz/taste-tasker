import { describe, expect, it } from "vitest";
import { isSessionActive } from "./is-session-active.ts";

const now = new Date("2026-01-15T12:00:00.000Z");

describe("isSessionActive", () => {
  it("is inactive when revoked, expired, or exactly at expiry", () => {
    const expiresAt = new Date("2026-02-14T12:00:00.000Z");
    const session = { expiresAt, revokedAt: null };
    expect(isSessionActive(session, new Date(expiresAt.getTime() - 1))).toBe(true);
    expect(isSessionActive(session, expiresAt)).toBe(false);
    expect(isSessionActive(session, new Date(expiresAt.getTime() + 1))).toBe(false);
    expect(isSessionActive({ expiresAt, revokedAt: now }, now)).toBe(false);
  });
});
