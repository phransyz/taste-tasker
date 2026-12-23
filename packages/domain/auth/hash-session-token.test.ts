import { describe, expect, it } from "vitest";
import { hashSessionToken } from "./hash-session-token.ts";

describe("hashSessionToken", () => {
  it("returns the hex SHA-256 of the token", () => {
    expect(hashSessionToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
