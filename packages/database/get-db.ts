import type { Database, GlobalWithDatabase } from "./client.types.ts";
import { createDatabase } from "./create-database.ts";
import { resolveTarget } from "./resolve-target.ts";

// Kept on `globalThis` so hot reloads do not open a second pool or PGlite.
const shared = globalThis as GlobalWithDatabase;

/** Connects on first use, so importing this package is always safe. */
export function getDb(): Database {
  shared.feastDatabase ??= createDatabase(resolveTarget(process.env)).db;
  return shared.feastDatabase;
}
