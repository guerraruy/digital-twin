import { configuredProvider } from "./lib/ai/chat-profile.ts";
import type { NextConfig } from "next";
import { currentDownloadManifest, pdfHeaders } from "./lib/cv/pdf-download.ts";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./lib/security/headers.ts";
import { mediaPath } from "./lib/projects/media.ts";
import { resolvePublicSources } from "./lib/rag/manifest.ts";

const nextConfig: NextConfig = {
  // Keep the repository's owner-maintained AGENTS.md unchanged.
  agentRules: false,
  // Preserve the original origin for same-origin 404 rewrites on loopback too.
  skipProxyUrlNormalize: true,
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

export default async function configureNext() {
  // Compile only approved public route metadata into the proxy. No request-time
  // filesystem access, publication decision or external service lookup is added.
  const sources = await resolvePublicSources(process.cwd());
  const slugs = sources.flatMap((source) =>
    source.entry.source_type === "course" && "modules" in source.document
      ? [source.document.meta.slug]
      : [],
  );
  const projectSlugs = sources.flatMap(({ entry, document }) =>
    entry.source_type === "project" && "slug" in document.meta
      ? [document.meta.slug]
      : [],
  );
  return createNextIntlPlugin("./i18n/request.ts")({
    ...nextConfig,
    outputFileTracingIncludes: {
      // These manifest-driven file reads are invisible to the serverless tracer.
      "/api/chat": [
        "./content/sources.yaml",
        ...sources.map(({ entry }) => `./${entry.path}`),
        ...sources.flatMap(({ document }) => {
          const { meta } = document;
          return "claims" in meta
            ? meta.screenshots.map(
                ({ file }) => `./${mediaPath(meta.slug, file)}`,
              )
            : [];
        }),
      ],
    },
    env: {
      STATIC_CHAT_PROVIDER: configuredProvider(process.env),
      STATIC_PUBLIC_COURSE_SLUGS: JSON.stringify(slugs),
      STATIC_PUBLIC_PROJECT_SLUGS: JSON.stringify(projectSlugs),
    },
  });
}
