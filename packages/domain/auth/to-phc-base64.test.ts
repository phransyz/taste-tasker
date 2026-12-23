import { describe, expect, it } from "vitest";
import { toPhcBase64 } from "./to-phc-base64.ts";

describe("toPhcBase64", () => {
  it("encodes without padding", () => {
    expect(toPhcBase64(Buffer.from("a"))).toBe("YQ");
    expect(toPhcBase64(Buffer.from("abc"))).toBe("YWJj");
  });
});
