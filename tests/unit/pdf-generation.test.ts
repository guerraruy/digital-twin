import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  readdir,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generatePdfs } from "../../scripts/generate-pdfs.ts";
import {
  launchPdfBrowser,
  preparePrintServer,
  renderPdf,
  bounded,
} from "../../scripts/lib/pdf-browser.ts";
import { inspectPdf } from "../../scripts/lib/pdf-inspection.ts";
import { artifactDigest, publishPdfs } from "../../scripts/lib/pdf-files.ts";
import {
  makePdfManifest,
  pdfFilename,
  pdfInputHash,
  pdfLocales,
  type PdfEntry,
} from "../../lib/cv/pdf.ts";
import { printTemplateVersion } from "../../lib/cv/print-template.ts";
import { profilePhotoPath } from "../../lib/cv/profile-photo.ts";

// This suite isolates orchestration and publication using synthetic approved-input
// boundaries. Real validators, parser tests and real-browser smokes remain separate.
vi.mock("../../lib/cv/translation-files.ts", () => ({
  approvedCv: async () => ({ contentHash: "a".repeat(64), projects: [] }),
  readBundle: async (locale: string) => ({
    locale,
    translationHash: "b".repeat(64),
    content: {
      meta: { name: "Synthetic", headline: "Synthetic", links: [] },
      sections: [],
      experiences: [],
      projects: [],
    },
  }),
}));
vi.mock("../../lib/cv/localize.ts", () => ({
  validateBundle: (_: unknown, input: unknown) => input,
}));
vi.mock("../../scripts/lib/pdf-inspection.ts", async (original) => ({
  ...(await original<object>()),
  inspectPdf: vi.fn(),
}));
vi.mock("../../scripts/lib/pdf-browser.ts", async (original) => ({
  ...(await original<object>()),
  launchPdfBrowser: vi.fn(),
  preparePrintServer: vi.fn(),
  renderPdf: vi.fn(),
}));

let root: string;
const bytes = Buffer.from("synthetic PDF bytes for orchestration only");
const browserClose = vi.fn();
const serverClose = vi.fn();
const renderer = {
  name: "playwright-core",
  version: "1.64.1",
  browserVersion: "156.0.8078.4",
  browserRevision: "1248",
  platform: "darwin-x64",
} as const;
let entries: PdfEntry[];
beforeEach(async () => {
  vi.resetAllMocks();
  root = await mkdtemp(join(tmpdir(), "digital-twin-pdf-workflow-"));
  vi.spyOn(process, "cwd").mockReturnValue(root);
  for (const path of [
    "app",
    "components",
    "styles",
    "i18n",
    "messages",
    "lib",
    "scripts",
    "content/generated",
    "public/images",
  ])
    await mkdir(join(root, path), { recursive: true });
  for (const path of [
    "content/cv.md",
    "content/sources.yaml",
    "package.json",
    "package-lock.json",
    "next.config.ts",
    profilePhotoPath,
  ])
    await writeFile(join(root, path), "synthetic input");
  for (const locale of pdfLocales) {
    await writeFile(
      join(root, `content/generated/cv.${locale}.json`),
      "synthetic input",
    );
    await writeFile(
      join(root, `messages/${locale}.json`),
      JSON.stringify({ Portfolio: { present: "Synthetic present" } }),
    );
  }
  entries = pdfLocales.map((locale) => {
    const input = {
      sourceHash: "a".repeat(64),
      translationHash: "b".repeat(64),
      locale,
      printTemplateVersion,
    };
    const filename = pdfFilename(input);
    return {
      ...input,
      inputHash: pdfInputHash(input),
      filename,
      url: `/cv/${filename}`,
      byteLength: bytes.length,
      artifactSha256: artifactDigest(bytes),
      pageCount: 3,
      renderer,
    };
  });
  const staged = new Map<string, string>();
  for (const entry of entries) {
    const path = join(root, entry.filename);
    await writeFile(path, bytes);
    staged.set(entry.filename, path);
  }
  await publishPdfs(root, makePdfManifest(entries), staged);
  vi.mocked(inspectPdf).mockResolvedValue({
    pageCount: 3,
    dimensions: [[595.276, 841.89]],
    fontNames: ["Synthetic"],
  });
  browserClose.mockResolvedValue(undefined);
  serverClose.mockResolvedValue(undefined);
  vi.mocked(preparePrintServer).mockResolvedValue({
    origin: "http://127.0.0.1:1234",
    close: serverClose,
    process: { pid: 1234 },
  } as never);
  vi.mocked(launchPdfBrowser).mockResolvedValue({
    browser: {},
    renderer,
    close: browserClose,
    process: { pid: 1235 },
  } as never);
  vi.mocked(renderPdf).mockResolvedValue(bytes);
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

async function publishedSnapshot() {
  return Promise.all(
    [
      "content/generated/pdf-manifest.json",
      ...entries.map((entry) => `public/cv/${entry.filename}`),
    ].map(async (path) => artifactDigest(await readFile(join(root, path)))),
  );
}
async function assertClean() {
  expect(
    (await readdir(join(root, ".cache"))).filter(
      (name) => name === "pdf-generation.lock" || name.startsWith("pdf-stage-"),
    ),
  ).toEqual([]);
}

it("reuses valid artifacts without starting browser or server", async () => {
  const before = await publishedSnapshot();
  await generatePdfs(root);
  expect(launchPdfBrowser).not.toHaveBeenCalled();
  expect(preparePrintServer).not.toHaveBeenCalled();
  expect(await publishedSnapshot()).toEqual(before);
  await assertClean();
});
it("forces actual render calls in verification mode without replacing the published set", async () => {
  const before = await publishedSnapshot();
  await generatePdfs(root, { verifyRender: true });
  expect(renderPdf).toHaveBeenCalledTimes(3);
  expect(browserClose).toHaveBeenCalledOnce();
  expect(serverClose).toHaveBeenCalledOnce();
  expect(await publishedSnapshot()).toEqual(before);
  await assertClean();
});
it.each([2, 3])(
  "preserves the previous set when locale %i fails",
  async (failure) => {
    const before = await publishedSnapshot();
    let calls = 0;
    vi.mocked(renderPdf).mockImplementation(async () => {
      if (++calls === failure)
        throw Error("Synthetic locale rendering failure");
      return bytes;
    });
    await expect(generatePdfs(root, { verifyRender: true })).rejects.toThrow(
      "Synthetic locale rendering failure",
    );
    expect(browserClose).toHaveBeenCalledOnce();
    expect(serverClose).toHaveBeenCalledOnce();
    expect(await publishedSnapshot()).toEqual(before);
    await assertClean();
  },
);
it("reaches browser/server/staging/lock cleanup after readiness timeout", async () => {
  const before = await publishedSnapshot();
  vi.mocked(renderPdf).mockImplementation(() =>
    bounded(
      new Promise(() => {}),
      5,
      "Print font or layout readiness timed out",
    ),
  );
  await expect(generatePdfs(root, { verifyRender: true })).rejects.toThrow(
    "Print font or layout readiness timed out",
  );
  expect(browserClose).toHaveBeenCalledOnce();
  expect(serverClose).toHaveBeenCalledOnce();
  expect(await publishedSnapshot()).toEqual(before);
  await assertClean();
});
it.each(["browser", "server", "launch", "validation"])(
  "preserves publication and releases staging/lock on %s failure",
  async (failure) => {
    const before = await publishedSnapshot();
    if (failure === "browser")
      browserClose.mockRejectedValue(
        Error("Synthetic browser closure failure"),
      );
    if (failure === "server")
      serverClose.mockRejectedValue(Error("Synthetic server closure failure"));
    if (failure === "launch")
      vi.mocked(launchPdfBrowser).mockRejectedValue(
        Error("Synthetic launch failure"),
      );
    if (failure === "validation")
      vi.mocked(inspectPdf).mockImplementation(async (_root, path) => {
        if (path.includes("pdf-stage-")) throw Error("Synthetic invalid PDF");
        return { pageCount: 3, dimensions: [], fontNames: [] };
      });
    await expect(generatePdfs(root, { verifyRender: true })).rejects.toThrow();
    expect(serverClose).toHaveBeenCalledOnce();
    expect(await publishedSnapshot()).toEqual(before);
    await assertClean();
  },
);
