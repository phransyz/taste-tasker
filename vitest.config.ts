import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Resolves the `@/` alias used by the web app.
  resolve: { tsconfigPaths: true },
  test: {
    passWithNoTests: true,
    exclude: [...configDefaults.exclude, ".worktree/**"],
  },
});
