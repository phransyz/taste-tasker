import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { DatabaseHandle } from "../client.types.ts";
import { loginAttempt, session, user } from "../schema.ts";

export function describeSchema(open: () => Promise<DatabaseHandle>) {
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
