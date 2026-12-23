// `pnpm db:migrate`. Next's env loading does not apply here, so read
// apps/web/.env.local ourselves. Variables already set take precedence.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./create-database.ts";
import { failureReason } from "./failure-reason.ts";
import { resolveTarget } from "./resolve-target.ts";

const envFile = join(dirname(fileURLToPath(import.meta.url)), "../../apps/web/.env.local");

try {
  if (existsSync(envFile)) loadEnvFile(envFile);
  const target = resolveTarget(process.env);
  const database = createDatabase(target);
  try {
    await database.migrate();
    console.log(
      target.engine === "postgres"
        ? "Migrations applied to PostgreSQL (DATABASE_URL)."
        : "Migrations applied to local PGlite (.pglite), not PostgreSQL.",
    );
  } finally {
    await database.close();
  }
} catch (error) {
  console.error(`Migration failed: ${failureReason(error)}`);
  process.exitCode = 1;
}
