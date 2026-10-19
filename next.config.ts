import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Keep the repository's owner-maintained AGENTS.md unchanged.
  agentRules: false,
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
