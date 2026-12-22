import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Both stop `next dev` from writing agent instruction files into the repo.
  // `agentUpgrade: false` also disables Next's dev-time security advisory check.
  agentRules: false,
  // The portless hostnames used by `pnpm dev`, main checkout and worktrees.
  allowedDevOrigins: ["feast-planner.dev", "*.feast-planner.dev"],
  experimental: { agentUpgrade: false },
  transpilePackages: ["@feast/domain", "@feast/database"],
};

export default nextConfig;
