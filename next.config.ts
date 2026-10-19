import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository's owner-maintained AGENTS.md unchanged.
  agentRules: false,
};

export default nextConfig;
