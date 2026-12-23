import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { DatabaseTarget } from "./client.types.ts";
import { isPostgresUrl } from "./is-postgres-url.ts";

const packageDirectory = dirname(fileURLToPath(import.meta.url));
const localDataDirectory = join(packageDirectory, "../..", ".pglite");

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

export function resolveTarget(source: Record<string, string | undefined>): DatabaseTarget {
  const result = environmentSchema.safeParse(source);
  if (!result.success) throw new Error(result.error.issues[0]?.message);

  const { DATABASE_URL: url, NODE_ENV } = result.data;
  if (url) return { engine: "postgres", url };
  if (NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
  return { engine: "pglite", directory: localDataDirectory };
}
