import type { NextConfig } from "next";
import { currentDownloadManifest, pdfHeaders } from "./lib/cv/pdf-download.ts";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./lib/security/headers.ts";

const nextConfig: NextConfig = {
  // Keep the repository's owner-maintained AGENTS.md unchanged.
  agentRules: false,
  distDir:
    process.env.DIGITAL_TWIN_BUILD_MODE === "pdf-preparation"
      ? ".next-pdf"
      : ".next",
  async headers() {
    const baseline = securityHeaders(process.env.NODE_ENV === "production");
    if (process.env.DIGITAL_TWIN_BUILD_MODE !== "final") return baseline;
    return [...baseline, ...pdfHeaders(await currentDownloadManifest())];
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
