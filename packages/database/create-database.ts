import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import type { DatabaseHandle, DatabaseTarget } from "./client.types.ts";
import * as schema from "./schema.ts";

// Long enough for a suspended serverless database to wake; pg's default waits forever.
const CONNECTION_TIMEOUT_MILLISECONDS = 10_000;

// Not `new URL(..., import.meta.url)`: bundlers treat that as an asset import.
const packageDirectory = dirname(fileURLToPath(import.meta.url));
const migrationsFolder = join(packageDirectory, "migrations");

/** A PGlite target without a directory is in-memory. */
export function createDatabase(target: DatabaseTarget): DatabaseHandle {
  if (target.engine === "pglite") {
    const client = new PGlite(target.directory);
    const db = drizzlePglite(client, { schema });
    return {
      db,
      migrate: () => migratePglite(db, { migrationsFolder }),
      close: () => client.close(),
    };
  }

  const pool = new pg.Pool({
    connectionString: target.url,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MILLISECONDS,
  });
  // Without a listener a dropped idle connection crashes the process.
  pool.on("error", () => console.error("Idle PostgreSQL connection failed"));
  const db = drizzlePostgres(pool, { schema });
  return {
    db,
    migrate: () => migratePostgres(db, { migrationsFolder }),
    close: () => pool.end(),
  };
}
