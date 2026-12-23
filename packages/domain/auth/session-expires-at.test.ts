import { describe, expect, it } from "vitest";
import { sessionExpiresAt } from "./session-expires-at.ts";

const now = new Date("2026-01-15T12:00:00.000Z");

describe("sessionExpiresAt", () => {
  it("expires 30 days after creation", () => {
    expect(sessionExpiresAt(now).toISOString()).toBe("2026-02-14T12:00:00.000Z");
  });
});
