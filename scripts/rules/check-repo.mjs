// `pnpm check:rules`. Checks every source file git does not ignore.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkFile } from "./check-file.mjs";

const root = process.argv[2] ?? process.cwd();
const violations = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\n")
  .filter((path) => /\.(tsx?|mjs|jsx?)$/.test(path) && !path.endsWith(".d.ts"))
  .filter((path) => existsSync(join(root, path)))
  .flatMap((path) => checkFile(path, readFileSync(join(root, path), "utf8")));

for (const violation of violations) console.error(violation);
process.exitCode = violations.length > 0 ? 1 : 0;
