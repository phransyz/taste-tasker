import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Resolves the `@/` alias used by the web app.
  resolve: { tsconfigPaths: true },
  test: {
    passWithNoTests: true,
    exclude: [...configDefaults.exclude, ".worktree/**"],
    // Unit tests are mandatory in the domain package: untested code fails the run.
    coverage: {
      include: ["packages/domain/**/*.ts"],
      exclude: ["**/*.test.ts", "**/*.types.ts"],
      thresholds: { 100: true },
    },
  },
});
