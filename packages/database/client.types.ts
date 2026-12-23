import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema.ts";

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

export type GlobalWithDatabase = typeof globalThis & { feastDatabase?: Database };
