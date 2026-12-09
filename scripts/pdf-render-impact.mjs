import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse } = createRequire(require.resolve("@tailwindcss/postcss"))(
  "postcss",
);

const themeStyle = "styles/theme.css";
const themeProvider = "components/ThemeProvider.tsx";
// These implement the browser preference and header controls. Shared shell,
// layout, and styles still go through the renderer dependency check.
const preferenceFiles = [
  themeProvider,
  "components/ThemeSwitcher.tsx",
  "lib/theme/bootstrap.ts",
];
const printInputs = [
  "app/fonts",
  "public/images/ruy-guerra.jpg",
  "app/globals.css",
  ":(literal)app/[locale]/layout.tsx",
  ":(literal)app/[locale]/cv",
  ":(glob)components/*.tsx",
  ":(glob)components/*.css",
  "components/cv",
  "lib/content",
  "lib/cv",
  "lib/courses",
  "lib/projects/parse.ts",
  "lib/projects/schema.ts",
  "lib/projects/media.ts",
  "lib/rag/manifest.ts",
  "lib/theme",
  "i18n",
  "messages",
  "styles",
  "package.json",
  "package-lock.json",
  ".nvmrc",
  "next.config.ts",
  "postcss.config.mjs",
  "proxy.ts",
  "tsconfig.json",
  "scripts/build-site.ts",
  "scripts/generate-pdfs.ts",
  "scripts/inspect-pdf.py",
  "scripts/lib",
  "services/knowledge/.python-version",
  "services/knowledge/pyproject.toml",
  "services/knowledge/uv.lock",
  ...[themeStyle, ...preferenceFiles].map(
    (path) => `:(exclude,literal)${path}`,
  ),
];

function fileAt(revision, path) {
  return execFileSync("git", ["show", `${revision}:${path}`], {
    encoding: "utf8",
  });
}

function printableTheme(revision) {
  const root = parse(fileAt(revision, themeStyle));
  // A comma can introduce a separate media query that matches print.
  root.walkAtRules("media", (rule) => {
    if (
      /^screen(?:\s+and\s+[^,]+)?$/i.test(rule.params) &&
      rule.nodes.every(
        (node) =>
          node.type === "comment" ||
          (node.type === "rule" &&
            node.nodes.every(
              (child) => child.type === "decl" || child.type === "comment",
            )),
      )
    )
      rule.remove();
  });
  root.walkComments((comment) => comment.remove());
  return root.toString();
}

function providerMarkup(revision) {
  const component = fileAt(revision, themeProvider).split(
    "export default function ThemeProvider(",
  )[1];
  return component.replace(
    /defaultTheme=(?:"(?:system|light|dark)"|\{defaultTheme\})/,
    "defaultTheme",
  );
}

const [base, target, ...extra] = process.argv.slice(2);
let reuse = false;
if (!extra.length && [base, target].every((ref) => /^[\da-f]{40}$/.test(ref))) {
  const diff = spawnSync("git", [
    "diff",
    "--quiet",
    base,
    target,
    "--",
    ...printInputs,
  ]);
  if (diff.status === 0) {
    try {
      reuse =
        printableTheme(base) === printableTheme(target) &&
        providerMarkup(base) === providerMarkup(target);
    } catch {
      // Missing inputs and parse failures require the existing render checks.
    }
  }
}
console.log(reuse ? "reuse" : "render");
