import { describe, expect, it } from "vitest";
import { hashPassword } from "./hash-password.ts";

describe("hashPassword", () => {
  it("produces a salted PHC Argon2id string", async () => {
    const [first, second] = await Promise.all([hashPassword("secret"), hashPassword("secret")]);
    expect(first).toMatch(
      /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
    );
    expect(first).not.toBe(second);
  });
});
