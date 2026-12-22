import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import pg from "pg";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { createDatabase, type DatabaseHandle, failureReason, resolveTarget } from "./client.ts";
import { loginAttempt, session, user } from "./schema.ts";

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
    const first = (await import("./client.ts")).getDb();
    vi.resetModules();
    expect((await import("./client.ts")).getDb()).toBe(first);
  });
});

function schemaTests(open: () => Promise<DatabaseHandle>) {
  let handle: DatabaseHandle;
  beforeAll(async () => {
    handle = await open();
    await handle.migrate();
  });
  afterAll(async () => handle?.close());

  const expiresAt = new Date("2030-01-01T00:00:00Z");

  test("migrating twice is a no-op", async () => {
    await expect(handle.migrate()).resolves.toBeUndefined();
  });

  test("stores a user, session and login attempt", async () => {
    const [chef] = await handle.db.insert(user).values({ passwordHash: "hash" }).returning();
    await handle.db.insert(session).values({ userId: chef!.id, tokenHash: "token", expiresAt });
    await handle.db.insert(loginAttempt).values({ ip: "203.0.113.7" });

    const [stored] = await handle.db.select().from(session).where(eq(session.userId, chef!.id));
    expect(stored).toMatchObject({ tokenHash: "token", expiresAt, revokedAt: null });
    expect(stored!.createdAt).toBeInstanceOf(Date);
    expect(stored!.lastSeenAt).toBeInstanceOf(Date);
    const [attempt] = await handle.db.select().from(loginAttempt);
    expect(attempt!.attemptedAt).toBeInstanceOf(Date);
  });

  test("rejects a duplicate token hash and an orphan session", async () => {
    const [chef] = await handle.db.insert(user).values({ passwordHash: "hash" }).returning();
    const row = { userId: chef!.id, tokenHash: "duplicate", expiresAt };
    await handle.db.insert(session).values(row);

    await expect(handle.db.insert(session).values(row)).rejects.toMatchObject({
      cause: { code: "23505" },
    });
    await expect(
      handle.db
        .insert(session)
        .values({ ...row, tokenHash: "orphan", userId: "00000000-0000-0000-0000-000000000000" }),
    ).rejects.toMatchObject({ cause: { code: "23503" } });
  });
}

describe("PGlite", () => {
  schemaTests(async () => createDatabase({ engine: "pglite" }));
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

// Each run gets its own database, so a shared server is left as it was found.
// Needs a role with CREATEDB.
describe.skipIf(!testDatabaseUrl)("PostgreSQL", () => {
  const scratchName = `feast_test_${randomBytes(8).toString("hex")}`;
  async function runOnServer(statement: string) {
    const client = new pg.Client({ connectionString: testDatabaseUrl });
    await client.connect();
    try {
      await client.query(statement);
    } finally {
      await client.end();
    }
  }
  // Registered first, so it runs after the pool inside schemaTests has closed.
  afterAll(() => runOnServer(`DROP DATABASE IF EXISTS ${scratchName} WITH (FORCE)`));

  schemaTests(async () => {
    await runOnServer(`CREATE DATABASE ${scratchName}`);
    const url = new URL(testDatabaseUrl!);
    url.pathname = `/${scratchName}`;
    return createDatabase({ engine: "postgres", url: url.href });
  });
});
