import { execFileSync } from "node:child_process";

export function gitLocation() {
  const [gitDir, commonDir, root] = execFileSync(
    "git",
    ["rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir", "--show-toplevel"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n");
  return { gitDir, commonDir, root };
}
