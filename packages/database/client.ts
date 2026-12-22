import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import { z } from "zod";
import * as schema from "./schema.ts";

/** The query API both engines share. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DatabaseTarget =
  | { engine: "postgres"; url: string }
  | { engine: "pglite"; directory?: string };

export type DatabaseHandle = {
  db: Database;
  migrate: () => Promise<void>;
  close: () => Promise<void>;
};

// Long enough for a suspended serverless database to wake; pg's default waits forever.
const CONNECTION_TIMEOUT_MILLISECONDS = 10_000;

// Not `new URL(..., import.meta.url)`: bundlers treat that as an asset import.
const packageDirectory = dirname(fileURLToPath(import.meta.url));
const migrationsFolder = join(packageDirectory, "migrations");
const localDataDirectory = join(packageDirectory, "../..", ".pglite");

function isPostgresUrl(value: string): boolean {
  return /^postgres(ql)?:\/\//.test(value) && URL.canParse(value);
}

const environmentSchema = z.object({
  NODE_ENV: z.string().optional(),
  // The message is ours and fixed: the rejected value may hold a password.
  DATABASE_URL: z
    .string()
    .refine(
      (value) => value === "" || isPostgresUrl(value),
      "DATABASE_URL must be a postgres:// or postgresql:// URL",
    )
    .optional(),
});

/** A loggable reason. Skips Drizzle's wrapper, which repeats the SQL and parameters. */
export function failureReason(error: unknown): string {
  const reason = error instanceof Error ? (error.cause ?? error) : error;
  if (!(reason instanceof Error)) return "unknown error";
  if (reason.message) return reason.message;
  // A host with several addresses fails as an AggregateError with no message.
  if ("code" in reason && typeof reason.code === "string") return reason.code;
  return reason instanceof AggregateError ? failureReason(reason.errors[0]) : "unknown error";
}

export function resolveTarget(source: Record<string, string | undefined>): DatabaseTarget {
  const result = environmentSchema.safeParse(source);
  if (!result.success) throw new Error(result.error.issues[0]?.message);

  const { DATABASE_URL: url, NODE_ENV } = result.data;
  if (url) return { engine: "postgres", url };
  if (NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
  return { engine: "pglite", directory: localDataDirectory };
}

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

// Kept on `globalThis` so hot reloads do not open a second pool or PGlite.
const shared = globalThis as typeof globalThis & { feastDatabase?: Database };

/** Connects on first use, so importing this package is always safe. */
export function getDb(): Database {
  shared.feastDatabase ??= createDatabase(resolveTarget(process.env)).db;
  return shared.feastDatabase;
}
