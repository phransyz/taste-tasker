import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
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
