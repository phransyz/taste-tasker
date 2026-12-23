import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { createDatabase } from "./create-database.ts";
import { failureReason } from "./failure-reason.ts";
import { resolveTarget } from "./resolve-target.ts";
import { describeSchema } from "./testing/describe-schema.ts";
import { runOnServer } from "./testing/run-on-server.ts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

describe("resolveTarget", () => {
  test.each(["postgres://u:p@localhost:5432/feast", "postgresql://u:p@host/db?sslmode=require"])(
    "uses PostgreSQL for %s",
    (url) => {
      expect(resolveTarget({ DATABASE_URL: url, NODE_ENV: "production" })).toEqual({
        engine: "postgres",
        url,
      });
    },
  );

  test.each([undefined, ""])("uses repo-root PGlite outside production (URL %j)", (url) => {
    expect(resolveTarget({ DATABASE_URL: url, NODE_ENV: "development" })).toEqual({
      engine: "pglite",
      directory: join(repoRoot, ".pglite"),
    });
  });

  test("throws in production without DATABASE_URL", () => {
    expect(() => resolveTarget({ NODE_ENV: "production" })).toThrow("DATABASE_URL is required");
  });

  test.each(["mysql://u:hunter2@host/db", "postgres://u:hunter2@[bad/db", "hunter2"])(
    "rejects %s without echoing it",
    (url) => {
      let message = "";
      try {
        resolveTarget({ DATABASE_URL: url });
      } catch (error) {
        message = String(error);
      }
      expect(message).toContain("DATABASE_URL must be");
      expect(message).not.toContain("hunter2");
    },
  );
});

describe("failureReason", () => {
  const refused = Object.assign(new Error("connect ECONNREFUSED ::1:5432"), {
    code: "ECONNREFUSED",
  });

  test.each([
    ["a plain error", refused, "connect ECONNREFUSED ::1:5432"],
    ["Drizzle's wrapper", new Error("Failed query", { cause: refused }), refused.message],
    [
      "an AggregateError with a code",
      Object.assign(new AggregateError([refused]), { code: "ECONNREFUSED" }),
      "ECONNREFUSED",
    ],
    ["an AggregateError without one", new AggregateError([refused]), refused.message],
    ["a non-error", "postgres://u:hunter2@host/db", "unknown error"],
  ])("describes %s", (_name, error, expected) => {
    expect(failureReason(error)).toBe(expected);
  });
});

describe("getDb", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("is safe to import in production, fails on use, never leaks", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "");
    const { getDb } = await import("./index.ts");
    expect(() => getDb()).toThrow("DATABASE_URL is required");
  });

  test("reuses one instance, including across module reloads", async () => {
    // Nothing listens here; a pool does not connect until the first query.
    vi.stubEnv("DATABASE_URL", "postgres://u:p@127.0.0.1:1/feast");
    const first = (await import("./get-db.ts")).getDb();
    vi.resetModules();
    expect((await import("./get-db.ts")).getDb()).toBe(first);
  });
});

describe("PGlite", () => {
  describeSchema(async () => createDatabase({ engine: "pglite" }));
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

// Each run gets its own database, so a shared server is left as it was found.
// Needs a role with CREATEDB.
describe.skipIf(!testDatabaseUrl)("PostgreSQL", () => {
  const scratchName = `feast_test_${randomBytes(8).toString("hex")}`;
  // Registered first, so it runs after the pool inside schemaTests has closed.
  afterAll(() =>
    runOnServer(testDatabaseUrl, `DROP DATABASE IF EXISTS ${scratchName} WITH (FORCE)`),
  );

  describeSchema(async () => {
    await runOnServer(testDatabaseUrl, `CREATE DATABASE ${scratchName}`);
    const url = new URL(testDatabaseUrl!);
    url.pathname = `/${scratchName}`;
    return createDatabase({ engine: "postgres", url: url.href });
  });
});
