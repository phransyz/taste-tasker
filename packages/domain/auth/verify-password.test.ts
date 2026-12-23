import { describe, expect, it } from "vitest";
import { hashPassword } from "./hash-password.ts";
import { verifyPassword } from "./verify-password.ts";

describe("verifyPassword", () => {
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
