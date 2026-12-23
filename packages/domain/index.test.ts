import { describe, expect, it } from "vitest";
import * as domain from "./index.ts";

describe("@feast/domain", () => {
  it("exports its public functions", () => {
    expect(Object.keys(domain).sort()).toEqual([
      "checkLoginRateLimit",
      "createSessionToken",
      "hashPassword",
      "hashSessionToken",
      "isSessionActive",
      "sessionExpiresAt",
      "verifyPassword",
    ]);
  });
});
