import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";
import type { LocalizedProject } from "../../lib/projects/parse.ts";
import type { CourseDocument } from "../../lib/courses/schema.ts";
import type { PdfEntry, PdfLocale } from "../../lib/cv/pdf.ts";
import { profilePhotoPath } from "../../lib/cv/profile-photo.ts";
import { stopOwnedProcess } from "../lib/pdf-browser.ts";
import { byteHash, type Candidate } from "./candidate.ts";

const sharedDirectories = [
  "app/fonts",
  "components/cv",
  "i18n",
  "lib/content",
  "lib/cv",
  "lib/theme",
  "styles",
];
const sharedFiles = [
  "components/HeaderDisclosure.tsx",
  "components/Icon.tsx",
  "components/LanguageSwitcher.module.css",
  "components/LanguageSwitcher.tsx",
  "components/LocaleShell.tsx",
  "components/SiteNavigation.tsx",
  "components/ThemeProvider.tsx",
  "components/ThemeSwitcher.module.css",
  "components/ThemeSwitcher.tsx",
  "messages/en-US.json",
  "messages/it-IT.json",
  "messages/pt-BR.json",
  "package.json",
  "package-lock.json",
  "postcss.config.mjs",
  "public/favicon.ico",
  "scripts/cv-review/local-proxy.ts",
  "scripts/cv-review/view.ts",
  "tsconfig.json",
];
const printRoute = "scripts/cv-review/preview/print/page.tsx";
const downloadRoute =
  "scripts/cv-review/preview/download/[candidateId]/route.ts";
const stagedRoutes = {
  "scripts/cv-review/preview-layout.tsx": "app/[locale]/layout.tsx",
  "scripts/cv-review/preview/page.tsx": "app/[locale]/cv/page.tsx",
  "scripts/cv-review/local-next.config.mjs": "next.config.mjs",
  [printRoute]: "app/[locale]/cv/print/page.tsx",
  [downloadRoute]: "app/[locale]/cv/download/[candidateId]/route.ts",
};
const courseRoutes = {
  "scripts/course-review/preview/page.tsx": "app/[locale]/courses/page.tsx",
  "scripts/course-review/preview/[slug]/page.tsx":
    "app/[locale]/courses/[slug]/page.tsx",
};
const projectRoutes = {
  "scripts/project-review/home.tsx": "app/[locale]/page.tsx",
  "scripts/project-review/preview/[slug]/page.tsx":
    "app/[locale]/projects/[slug]/page.tsx",
};
const projectReleaseInputs = [
  "app/[locale]/page.tsx",
  "app/[locale]/projects/[slug]/page.tsx",
  "app/project-media/[slug]/[file]/route.ts",
  "lib/rag/answer-policy.ts",
  "lib/rag/answers.ts",
  "lib/security/chat-boundary.ts",
  "lib/security/privacy.ts",
  "lib/security/production.ts",
  "lib/security/rate-limit.ts",
];
const courseReleaseInputs = [
  "app/[locale]/courses/page.tsx",
  "app/[locale]/courses/[slug]/page.tsx",
];
const releaseInputs = [
  "app/[locale]/layout.tsx",
  "app/[locale]/cv/page.tsx",
  "app/[locale]/cv/print/page.tsx",
  "lib/rag/manifest.ts",
  "next.config.ts",
  "proxy.ts",
  "scripts/build-site.ts",
  "scripts/generate-pdfs.ts",
  "scripts/lib/pdf-browser.ts",
  "scripts/lib/pdf-inputs.ts",
];

export function isOutside(root: string, path: string) {
  const local = relative(root, path);
  return local === ".." || local.startsWith("../") || isAbsolute(local);
}

export async function makeWorkspace(root: string, section = "cv") {
  const parent = await realpath(tmpdir());
  if (!isOutside(root, parent))
    throw new Error(
      "The operating system temporary directory must be outside the checkout.",
    );
  return mkdtemp(join(parent, `digital-twin-${section}-review-`));
}

export async function openWorkspace(root: string, path: string) {
  const workspace = await realpath(path);
  const info = await lstat(workspace);
  if (
    !isOutside(root, workspace) ||
    !info.isDirectory() ||
    (info.mode & 0o077) !== 0 ||
    info.uid !== process.getuid?.()
  )
    throw new Error(
      "Select an owner-only review directory outside the checkout.",
    );
  return workspace;
}

export async function readRegular(root: string, path: string) {
  const absolute = join(root, path);
  const metadata = await lstat(absolute);
  if (!metadata.isFile() || (await realpath(absolute)) !== absolute)
    throw new Error("Review inputs must use regular, non-symlinked files.");
  return readFile(absolute);
}

export async function readPrivate(workspace: string, file: string) {
  const metadata = await lstat(join(workspace, file));
  if ((metadata.mode & 0o077) !== 0 || metadata.uid !== process.getuid?.())
    throw new Error("Review records must be owner-only files.");
  return readRegular(workspace, file);
}

export async function readPrivateJson(
  workspace: string,
  file: string,
): Promise<unknown> {
  return JSON.parse((await readPrivate(workspace, file)).toString("utf8"));
}

export async function editorInput(root: string, file: string) {
  const path = resolve(file);
  const parent = await realpath(dirname(path));
  const metadata = await lstat(path);
  if (
    !isOutside(root, parent) ||
    !metadata.isFile() ||
    metadata.size > 2 * 1024 * 1024
  )
    throw new Error(
      "Provide regular input files outside the checkout, at most 2 MiB each.",
    );
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    await readRegular(parent, basename(path)),
  );
}

export async function writePrivate(
  root: string,
  file: string,
  content: string | Buffer,
) {
  const path = join(root, file);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, content, { mode: 0o600, flag: "wx" });
}

async function sourceTree(root: string, directory: string): Promise<string[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const result = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.name.startsWith(".")) return [];
      if (entry.isDirectory()) return sourceTree(root, path);
      return /\.(?:[cm]?ts|tsx|css|woff2|txt)$/.test(entry.name) ? [path] : [];
    }),
  );
  return result.flat();
}

export async function presentationFiles(
  root: string,
  mode: boolean | "courses" | "projects" = true,
  includeDownload = mode === true,
) {
  const courses = mode === "courses";
  const projects = mode === "projects";
  const directoryFiles = (
    await Promise.all(
      [
        ...sharedDirectories,
        ...(courses ? ["components/courses"] : []),
        ...(projects
          ? [
              "components/projects",
              "components/portfolio",
              "components/chat",
              "lib/projects",
              "lib/chat",
            ]
          : []),
      ].map((directory) => sourceTree(root, directory)),
    )
  ).flat();
  const files = [
    ...sharedFiles,
    ...(directoryFiles.includes("components/cv/ProfilePhoto.tsx")
      ? [profilePhotoPath]
      : []),
    ...(directoryFiles.includes("components/cv/ProfilePhotoZoom.tsx")
      ? ["components/ImageZoom.tsx", "components/ImageZoom.module.css"]
      : []),
    ...Object.keys(stagedRoutes).filter((file) =>
      courses
        ? !file.startsWith("scripts/cv-review/preview/")
        : (mode || file !== printRoute) &&
          (includeDownload || file !== downloadRoute),
    ),
    ...(courses
      ? [
          ...Object.keys(courseRoutes),
          "lib/courses/labels.ts",
          "lib/courses/schema.ts",
          ...courseReleaseInputs,
          "app/[locale]/not-found.tsx",
          "app/[locale]/404/page.tsx",
        ]
      : []),
    ...(projects
      ? [
          ...Object.keys(projectRoutes),
          ...projectReleaseInputs,
          "lib/ai/chat-profile.ts",
          "lib/courses/schema.ts",
          "lib/courses/parse.ts",
          "lib/rag/answer-schema.ts",
          "lib/rag/citation-schema.ts",
          "lib/rag/types.ts",
          "app/[locale]/not-found.tsx",
          "contracts/chunk.schema.json",
          "contracts/context-group.schema.json",
        ]
      : []),
    ...releaseInputs,
    ...directoryFiles,
  ];
  return new Map(
    await Promise.all(
      files
        .sort()
        .map(async (path) => [path, await readRegular(root, path)] as const),
    ),
  );
}

export type Presentation = Awaited<ReturnType<typeof presentationFiles>>;

export function presentationIdentity(files: Presentation) {
  return Object.fromEntries(
    [...files].map(([path, bytes]) => [path, byteHash(bytes)]),
  );
}

export function textDiff(workspace: string, oldName: string, newName: string) {
  const result = spawnSync(
    "git",
    [
      "--no-pager",
      "diff",
      "--no-index",
      "--no-ext-diff",
      "--no-textconv",
      "--no-color",
      "--",
      oldName,
      newName,
    ],
    {
      cwd: workspace,
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "development",
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_CONFIG_NOSYSTEM: "1",
      },
    },
  );
  if (result.status !== 0 && result.status !== 1)
    throw new Error("Unable to create the local before/after diff.");
  return result.stdout.trimEnd();
}

export async function servePreview(
  root: string,
  workspace: string,
  files: Presentation,
  candidate: Candidate,
  port: number,
  options?: {
    render?: (origin: string) => Promise<void>;
    pdfs?: ReadonlyMap<PdfLocale, { entry: PdfEntry; bytes: Buffer }>;
  },
) {
  const runtimeFiles = new Map(files);
  const pdfs = files.has(downloadRoute) ? options?.pdfs : undefined;
  for (const { entry, bytes } of pdfs?.values() ?? []) {
    runtimeFiles.set(`scripts/cv-review/downloads/${entry.filename}`, bytes);
  }
  return serveEditorialPreview(
    root,
    workspace,
    runtimeFiles,
    port,
    {
      identity: candidate.id,
      synthetic: candidate.content.synthetic,
      complete: candidate.complete,
      locales: Object.fromEntries(
        candidate.locales.map(({ locale, bundle, fallback }) => [
          locale,
          { cv: bundle.content, fallback, pdf: pdfs?.get(locale)?.entry },
        ]),
      ),
    },
    options?.render,
  );
}

export async function serveEditorialPreview(
  root: string,
  workspace: string,
  files: Presentation,
  port: number,
  input: {
    identity: string;
    synthetic: boolean;
    complete?: boolean;
    locales: object;
    courses?: CourseDocument[];
    projects?: Record<PdfLocale, LocalizedProject[]>;
    projectCourses?: CourseDocument[];
  },
  render?: (origin: string) => Promise<void>,
) {
  // A fresh run directory prevents an existing Next.js cache or running server
  // from being reused for a different candidate. Only this invocation removes it.
  const runtime = await mkdtemp(join(workspace, "preview-"));
  try {
    if (
      !(await readRegular(root, "package-lock.json")).equals(
        files.get("package-lock.json")!,
      )
    )
      throw new Error(
        "Reopen from a checkout with the same locked dependencies.",
      );
    for (const [file, content] of files) {
      if (
        !releaseInputs.includes(file) &&
        !courseReleaseInputs.includes(file) &&
        !projectReleaseInputs.includes(file)
      )
        await writePrivate(
          runtime,
          projectRoutes[file as keyof typeof projectRoutes] ??
            courseRoutes[file as keyof typeof courseRoutes] ??
            stagedRoutes[file as keyof typeof stagedRoutes] ??
            file,
          content,
        );
    }
    await writePrivate(
      runtime,
      "proxy.ts",
      input.projects
        ? 'import { reviewProxy } from "./scripts/cv-review/local-proxy";\nexport const proxy = reviewProxy("projects");\n'
        : files.has("scripts/course-review/preview/page.tsx")
          ? 'import { reviewProxy } from "./scripts/cv-review/local-proxy";\nexport const proxy = reviewProxy("courses");\n'
          : 'export { proxy } from "./scripts/cv-review/local-proxy";\n',
    );
    await writePrivate(
      runtime,
      "scripts/cv-review/render-input.json",
      JSON.stringify(input),
    );
    await symlink(
      resolve(root, "node_modules"),
      join(runtime, "node_modules"),
      "dir",
    );
    const child = spawn(
      process.execPath,
      [
        resolve(root, "node_modules/next/dist/bin/next"),
        "dev",
        "--webpack",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        cwd: runtime,
        stdio: "inherit",
        env: {
          PATH: process.env.PATH,
          NODE_ENV: "development",
          HOME: runtime,
          PORT: String(port),
          COURSE_REVIEW_SLUGS: JSON.stringify(
            input.courses?.map(({ meta }) => meta.slug) ?? [],
          ),
          NEXT_TELEMETRY_DISABLED: "1",
          WATCHPACK_POLLING: "1000",
        },
      },
    );
    const exited = once(child, "exit");
    const stop = () => child.kill("SIGTERM");
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    try {
      if (render) {
        const origin = `http://127.0.0.1:${port}`;
        await Promise.race([
          waitForPreview(origin, child),
          exited.then(() => {
            throw new Error("The private print preview failed to start.");
          }),
        ]);
        await render(origin);
        return;
      }
      const [code, signal] = await exited;
      if (code !== 0 && signal !== "SIGTERM" && signal !== "SIGINT")
        throw new Error(
          "The local editorial review server stopped with an error.",
        );
    } finally {
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
      if (child.pid) await stopOwnedProcess(child);
    }
  } finally {
    await rm(runtime, { recursive: true, force: true });
  }
}

async function waitForPreview(origin: string, child: ChildProcess) {
  const deadline = Date.now() + 30000;
  while (
    child.exitCode === null &&
    child.signalCode === null &&
    Date.now() < deadline
  ) {
    try {
      const response = await fetch(origin, {
        redirect: "manual",
        signal: AbortSignal.timeout(1000),
      });
      await response.body?.cancel();
      return;
    } catch {
      await new Promise((accept) => setTimeout(accept, 100));
    }
  }
  throw new Error("The private print preview failed to start.");
}
