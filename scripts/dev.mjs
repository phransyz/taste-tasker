// Runs the web dev server behind portless. A linked worktree always gets its
// own subdomain, so it can never take over the main checkout's URL.
import { spawn } from "node:child_process";
import { appName } from "./dev/app-name.mjs";
import { gitLocation } from "./dev/git-location.mjs";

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
