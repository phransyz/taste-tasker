import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSessionToken } from "./create-session-token.ts";

describe("createSessionToken", () => {
  it("creates a random 32-byte token and its SHA-256 hash", () => {
    const first = createSessionToken();
    expect(Buffer.from(first.token, "base64url")).toHaveLength(32);
    expect(first.tokenHash).toBe(createHash("sha256").update(first.token).digest("hex"));
    expect(createSessionToken().token).not.toBe(first.token);
  });
});
