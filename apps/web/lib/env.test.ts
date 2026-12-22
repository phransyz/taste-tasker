import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const SECRET = "s3cret-password";

function errorFrom(source: Record<string, string | undefined>): Error {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error("expected parseEnv to throw an Error");
}

describe("parseEnv", () => {
  it("accepts development without a database URL", () => {
    expect(parseEnv({ NODE_ENV: "development" })).toEqual({ NODE_ENV: "development" });
  });

  it("rejects production without a database URL, naming it", () => {
    expect(() => parseEnv({ NODE_ENV: "production" })).toThrow(/DATABASE_URL/);
  });

  it("treats an empty string as unset", () => {
    expect(parseEnv({ NODE_ENV: "development", DATABASE_URL: "" }).DATABASE_URL).toBeUndefined();
    expect(() => parseEnv({ NODE_ENV: "production", DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
  });

  it.each(["postgres", "postgresql"])("accepts a %s:// URL", (scheme) => {
    const url = `${scheme}://user:${SECRET}@localhost:5432/feast`;
    expect(parseEnv({ NODE_ENV: "production", DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([`mysql://user:${SECRET}@localhost/feast`, `postgres:${SECRET}`, `postgres://`, SECRET])(
    "rejects %s without echoing it",
    (url) => {
      const error = errorFrom({ NODE_ENV: "development", DATABASE_URL: url });
      expect(error.message).toMatch(/DATABASE_URL/);
      // cause and any attached issue list must not carry the value either
      const everything = JSON.stringify(error, Object.getOwnPropertyNames(error));
      expect(everything).not.toContain(SECRET);
    },
  );
});
