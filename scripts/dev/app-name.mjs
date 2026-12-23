import { basename } from "node:path";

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
