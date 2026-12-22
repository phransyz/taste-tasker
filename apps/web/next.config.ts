import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Both stop `next dev` from writing agent instruction files into the repo.
  // `agentUpgrade: false` also disables Next's dev-time security advisory check.
  agentRules: false,
  experimental: { agentUpgrade: false },
  transpilePackages: ["@feast/domain", "@feast/database"],
};

export default nextConfig;
