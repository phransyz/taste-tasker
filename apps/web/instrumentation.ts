import { parseEnv } from "./lib/env";

export function register(): void {
  try {
    parseEnv(process.env);
  } catch (error) {
    // Throwing is not enough: `next start` keeps listening and answers 500.
    console.error(error instanceof Error ? error.message : "Invalid environment");
    // The guard keeps Node-only `process.exit` out of the Edge build.
    if (process.env.NEXT_RUNTIME === "nodejs") process.exit(1);
    else throw error;
  }
}
