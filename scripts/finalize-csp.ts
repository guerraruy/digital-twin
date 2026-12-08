import { readFile, readdir, lstat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { resolvePublicSources } from "../lib/rag/manifest.ts";
import { readProjectMedia } from "../lib/projects/media.ts";
import type { CourseDocument } from "../lib/courses/schema.ts";
import { finalizeHtml, transitionStyle } from "./lib/csp.ts";

const verifyOnly = process.argv.slice(2).join(" ") === "--verify";
if (process.argv.length > (verifyOnly ? 3 : 2))
  throw new Error("Usage: finalize-csp.ts [--verify]");
const outputDirectory =
  process.env.DIGITAL_TWIN_BUILD_MODE === "pdf-preparation"
    ? ".next-pdf"
    : ".next";
const root = join(process.cwd(), outputDirectory, "server/app");
const manifest = JSON.parse(
  await readFile(join(outputDirectory, "prerender-manifest.json"), "utf8"),
);
const packageInfo = JSON.parse(
  await readFile("node_modules/next/package.json", "utf8"),
);
const themeInfo = JSON.parse(
  await readFile("node_modules/next-themes/package.json", "utf8"),
);
if (
  packageInfo.version !== "16.4.6" ||
  themeInfo.version !== "0.4.6" ||
  manifest.version !== 4
)
  throw new Error(
    "CSP: review output contracts before upgrading Next.js/next-themes",
  );
if (
  !(await readFile("node_modules/next-themes/dist/index.mjs", "utf8")).includes(
    transitionStyle,
  )
)
  throw new Error("CSP: next-themes transition style changed");
// Build-manifest discovery only. Public source discovery remains manifest-owned.
const expected = new Set<string>();
const locales = ["en-US", "it-IT", "pt-BR"];
const sources = await resolvePublicSources(process.cwd());
const projects = sources.flatMap(({ document }) =>
  "claims" in document.meta ? [document.meta] : [],
);
const media = new Map(
  projects.flatMap(({ slug, screenshots }) =>
    screenshots.map(
      (image) =>
        [`/project-media/${slug}/${image.file}`, { slug, image }] as const,
    ),
  ),
);
const seenMedia = new Set<string>();
const crawlerTypes = new Map([
  ["/robots.txt", "text/plain"],
  ["/sitemap.xml", "application/xml"],
]);
for (const [route, raw] of Object.entries(manifest.routes)) {
  const entry = raw as Record<string, unknown>;
  const asset = media.get(route as `/project-media/${string}/${string}`);
  if (asset) {
    const { bytes } = await readProjectMedia(
      process.cwd(),
      asset.slug,
      asset.image,
    );
    if (
      entry.initialRevalidateSeconds !== false ||
      !(await readFile(join(root, route.slice(1) + ".body"))).equals(bytes)
    )
      throw new Error(
        "CSP: project media must match the approved static input.",
      );
    seenMedia.add(route);
    continue;
  }
  const crawlerType = crawlerTypes.get(route);
  if (
    !crawlerType &&
    !/^\/(?:_not-found|_global-error|(?:en-US|it-IT|pt-BR)(?:\/404|\/cv(?:\/print)?|\/courses(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?|\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*)?)$/.test(
      route,
    )
  )
    throw new Error(`CSP: unreviewed route family ${route}`);
  if (
    entry.initialRevalidateSeconds !== false ||
    entry.compute !== "static" ||
    entry.response !== "complete"
  )
    throw new Error(`CSP: route must be completely static: ${route}`);
  if (crawlerType) {
    const headers = entry.initialHeaders as Record<string, unknown> | undefined;
    if (
      entry.routeType !== "route" ||
      headers?.["content-type"] !== crawlerType
    )
      throw new Error(`CSP: unexpected crawler route type: ${route}`);
    continue;
  }
  expected.add(route.slice(1) + ".html");
}
if (seenMedia.size !== media.size)
  throw new Error("CSP: missing approved project media route.");
const courses = sources
  .filter((source) => source.entry.source_type === "course")
  .map((source) => (source.document as CourseDocument).meta.slug);
const required = new Set(
  locales.flatMap((locale) =>
    [
      "",
      "/cv",
      "/cv/print",
      "/404",
      "/courses",
      ...courses.map((slug) => "/courses/" + slug),
      ...projects.map(({ slug }) => "/projects/" + slug),
    ].map((suffix) => locale + suffix + ".html"),
  ),
);
for (const file of required)
  if (!expected.has(file))
    throw new Error(`CSP: missing required public route ${file}`);
for (const file of expected)
  if (!file.startsWith("_") && !required.has(file))
    throw new Error(`CSP: unexpected public route ${file}`);
for (const error of ["_not-found.html", "_global-error.html"])
  if (!expected.has(error))
    throw new Error("CSP: missing generated error document");
for (const [route, raw] of Object.entries(manifest.dynamicRoutes)) {
  if (
    ![
      "/[locale]",
      "/[locale]/cv",
      "/[locale]/cv/print",
      "/[locale]/404",
      "/[locale]/courses",
      "/[locale]/courses/[slug]",
      "/[locale]/projects/[slug]",
      "/project-media/[slug]/[file]",
    ].includes(route) ||
    (raw as { fallback: unknown }).fallback !== false
  )
    throw new Error(
      `CSP: dynamic fallback cannot use finalized HTML: ${route}`,
    );
}
const files: string[] = [];
async function walk(path: string) {
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error("CSP: symlink in output tree");
    const child = join(path, entry.name);
    if (entry.isDirectory()) await walk(child);
    else if (entry.name.endsWith(".html")) files.push(relative(root, child));
  }
}
await walk(root);
if (files.length !== expected.size || files.some((file) => !expected.has(file)))
  throw new Error("CSP: HTML output and prerender route inventory disagree");
// Validate the entire set before the first write. Only .html documents change.
const output = await Promise.all(
  files.sort().map(async (file) => {
    const path = join(root, file);
    if (!(await lstat(path)).isFile())
      throw new Error("CSP: expected regular HTML file");
    const before = await readFile(path, "utf8");
    const { html } = finalizeHtml(before, verifyOnly);
    return { path, before, html };
  }),
);
for (const { path, before, html } of output)
  if (before !== html) await writeFile(path, html);
console.log(
  `CSP ${verifyOnly ? "verified" : "finalized"}: ${output.length} static HTML documents`,
);
