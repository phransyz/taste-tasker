// Runs the web dev server behind portless. A linked worktree always gets its
// own subdomain, so it can never take over the main checkout's URL.
import { execFileSync, spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

const APP_NAME = "feast-planner";
const MAX_DNS_LABEL_LENGTH = 63;

export function appName({ gitDir, commonDir, root }) {
  if (gitDir === commonDir) return APP_NAME;

  const label = basename(root)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, MAX_DNS_LABEL_LENGTH)
    .replace(/-+$/, "");
  if (!label)
    throw new Error(`Rename the worktree folder "${basename(root)}": no valid subdomain.`);

  return `${label}.${APP_NAME}`;
}

function gitLocation() {
  const [gitDir, commonDir, root] = execFileSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir", "--show-toplevel"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n");
  return { gitDir, commonDir, root };
}

function run() {
  const args = [appName(gitLocation()), "next", "dev", ...process.argv.slice(2)];
  const child = spawn("portless", args, { stdio: "inherit" });

  child.on("error", (error) => {
    console.error(
      error.code === "ENOENT"
        ? "portless is not installed. Run: npm install -g portless"
        : `Could not start portless: ${error.message}`,
    );
    process.exit(1);
  });
  child.on("exit", (code) => process.exit(code ?? 1));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run();
