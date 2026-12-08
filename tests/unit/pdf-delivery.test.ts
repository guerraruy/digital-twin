import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { EventEmitter } from "node:events";
import { buildSite } from "../../scripts/build-site.ts";
import {
  assertDownloadHtml,
  deliveryRecordSchema,
  verifyDeliveryOutput,
  verifyFinalBuild,
  deliveryState,
} from "../../scripts/lib/pdf-build.ts";
import {
  getPdfDownload,
  pdfHeaders,
  pdfCacheControl,
} from "../../lib/cv/pdf-download.ts";
import {
  makePdfManifest,
  pdfFilename,
  pdfInputHash,
  pdfLocales,
} from "../../lib/cv/pdf.ts";
import { artifactDigest } from "../../lib/cv/pdf-files.ts";
import { profilePhotoPath } from "../../lib/cv/profile-photo.ts";
import * as current from "../../lib/cv/pdf-current.ts";
import * as verification from "../../scripts/verify-pdfs.ts";
import * as childProcess from "node:child_process";

vi.mock("../../lib/cv/pdf-current.ts", () => ({
  assertCurrentPdfManifest: vi.fn(async () => {}),
}));
vi.mock("../../scripts/verify-pdfs.ts", () => ({
  inputSnapshot: vi.fn(async () => "synthetic-input-snapshot"),
  verifyPdfs: vi.fn(async () => {}),
}));
vi.mock("node:child_process", () => ({ spawn: vi.fn() }));
const bytes = Buffer.from(
  "synthetic artifact bytes: structure is covered by the real verifier suite",
);
const manifest = makePdfManifest(
  pdfLocales.map((locale) => {
    const input = {
      locale,
      sourceHash: "a".repeat(64),
      translationHash: "b".repeat(64),
      printTemplateVersion: 4,
    };
    const filename = pdfFilename(input);
    return {
      ...input,
      inputHash: pdfInputHash(input),
      filename,
      url: `/cv/${filename}`,
      byteLength: bytes.length,
      artifactSha256: artifactDigest(bytes),
      pageCount: 1,
      renderer: {
        name: "playwright-core",
        version: "1.64.1",
        browserVersion: "156.0.8078.4",
        browserRevision: "1248",
        platform: "darwin-x64",
      },
    };
  }),
);
let root: string;
const label = "Synthetic download (PDF)";
const anchor = (locale = "en-US") => {
  const entry = manifest.locales[locale as keyof typeof manifest.locales];
  return `<a href="${entry.url}" download="${entry.filename}" type="application/pdf">${label}</a>`;
};
async function put(path: string, content: string | Uint8Array) {
  const full = join(root, path);
  await mkdir(full.slice(0, full.lastIndexOf("/")), { recursive: true });
  await writeFile(full, content);
}
async function outputs(preparation = false) {
  for (const locale of pdfLocales) {
    await put(
      `.next/server/app/${locale}/cv.html`,
      preparation ? "<main>CV</main>" : anchor(locale),
    );
    await put(`.next/server/app/${locale}/cv/print.html`, "<main>Print</main>");
    await put(
      `.next/server/app/${locale}.html`,
      preparation ? "<main>Home</main>" : anchor(locale),
    );
  }
  await put(
    ".next/routes-manifest.json",
    JSON.stringify({ headers: pdfHeaders(manifest) }),
  );
  await put(".next/BUILD_ID", "synthetic-build");
}
beforeEach(async () => {
  vi.resetAllMocks();
  vi.mocked(current.assertCurrentPdfManifest).mockResolvedValue();
  vi.mocked(verification.inputSnapshot).mockResolvedValue(
    "synthetic-input-snapshot",
  );
  vi.mocked(verification.verifyPdfs).mockResolvedValue(manifest);
  root = await mkdtemp(join(tmpdir(), "digital-twin-delivery-"));
  vi.spyOn(process, "cwd").mockReturnValue(root);
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("DIGITAL_TWIN_BUILD_MODE", "");
  for (const dir of ["app", "components", "styles", "i18n", "lib", "scripts"])
    await mkdir(join(root, dir));
  for (const path of ["package.json", "package-lock.json", "next.config.ts"])
    await put(path, "{}");
  await put("content/generated/pdf-manifest.json", JSON.stringify(manifest));
  await put(profilePhotoPath, "synthetic portrait");
  for (const entry of Object.values(manifest.locales))
    await put(`public/cv/${entry.filename}`, bytes);
  for (const locale of pdfLocales)
    await put(
      `messages/${locale}.json`,
      JSON.stringify({ Portfolio: { downloadPdf: label } }),
    );
  await outputs();
  vi.mocked(childProcess.spawn).mockImplementation(() => {
    const process = new EventEmitter();
    queueMicrotask(() => process.emit("exit", 0));
    return process as never;
  });
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

describe("manifest-backed downloads", () => {
  for (const locale of pdfLocales)
    it(`selects only the validated ${locale} URL and filename`, async () => {
      expect(await getPdfDownload(locale)).toEqual({
        url: manifest.locales[locale].url,
        filename: manifest.locales[locale].filename,
      });
    });
  it.each([
    "missing manifest",
    "invalid manifest",
    "missing artifact",
    "corrupt artifact",
    "stale identity",
  ])("omits development download for %s", async (kind) => {
    if (kind === "missing manifest")
      await rm(join(root, "content/generated/pdf-manifest.json"));
    if (kind === "invalid manifest")
      await put("content/generated/pdf-manifest.json", "{}");
    if (kind === "missing artifact")
      await rm(join(root, `public/cv/${manifest.locales["it-IT"].filename}`));
    if (kind === "corrupt artifact")
      await put(`public/cv/${manifest.locales["en-US"].filename}`, "corrupt");
    if (kind === "stale identity")
      vi.mocked(current.assertCurrentPdfManifest).mockRejectedValue(
        Error("stale"),
      );
    expect(await getPdfDownload("en-US")).toBeUndefined();
    vi.stubEnv("NODE_ENV", "production");
    await expect(getPdfDownload("en-US")).rejects.toThrow("unavailable");
  });
  it("renders neither downloads nor cache rules during preparation without assets", async () => {
    await rm(join(root, "content"), { recursive: true });
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DIGITAL_TWIN_BUILD_MODE", "pdf-preparation");
    expect(await getPdfDownload("en-US")).toBeUndefined();
  });
  it("rejects arbitrary locale input", async () => {
    await expect(getPdfDownload("../en-US" as never)).rejects.toThrow();
  });
  it("creates exactly three literal cache paths with no broad or unversioned match", () => {
    const rules = pdfHeaders(manifest);
    expect(rules.map((r) => r.source)).toEqual(
      pdfLocales.map((locale) => manifest.locales[locale].url),
    );
    for (const r of rules) {
      expect(r.headers).toEqual([
        { key: "Cache-Control", value: pdfCacheControl },
      ]);
      expect(r.source).not.toMatch(/[:*?]/);
    }
  });
});

describe("final output and start gate", () => {
  it("accepts current locale HTML, exact cache rules and a completed final record", async () => {
    await put(
      ".next/pdf-delivery.json",
      JSON.stringify({
        schemaVersion: 1,
        mode: "final",
        state: await deliveryState(root),
        buildId: "synthetic-build",
      }),
    );
    await expect(verifyFinalBuild()).resolves.toBeUndefined();
  });
  it.each([
    "missing record",
    "preparation record",
    "preparation directory",
    "stale state",
    "wrong build ID",
    "missing download",
    "wrong locale HTML",
    "wrong homepage locale HTML",
    "extra download",
    "print download",
    "wrong cache rules",
    "unversioned cache",
  ])("rejects %s", async (kind) => {
    const record = {
      schemaVersion: 1,
      mode: "final",
      state: await deliveryState(root),
      buildId: "synthetic-build",
    };
    if (kind === "preparation record") record.mode = "pdf-preparation";
    if (kind === "stale state") record.state = "c".repeat(64);
    if (kind === "wrong build ID") record.buildId = "other";
    if (kind !== "missing record")
      await put(".next/pdf-delivery.json", JSON.stringify(record));
    if (kind === "missing download")
      await put(".next/server/app/en-US/cv.html", "<main>Preparation</main>");
    if (kind === "wrong locale HTML")
      await put(".next/server/app/en-US/cv.html", anchor("it-IT"));
    if (kind === "wrong homepage locale HTML")
      await put(".next/server/app/en-US.html", anchor("it-IT"));
    if (kind === "extra download")
      await put(".next/server/app/en-US/cv.html", anchor() + anchor());
    if (kind === "print download")
      await put(".next/server/app/en-US/cv/print.html", anchor());
    if (kind === "wrong cache rules")
      await put(".next/routes-manifest.json", JSON.stringify({ headers: [] }));
    if (kind === "unversioned cache")
      await put(
        ".next/routes-manifest.json",
        JSON.stringify({
          headers: [
            ...pdfHeaders(manifest),
            {
              source: "/cv/current.pdf",
              headers: [{ key: "Cache-Control", value: pdfCacheControl }],
            },
          ],
        }),
      );
    await expect(
      kind === "preparation directory"
        ? verifyDeliveryOutput(root, manifest, ".next-pdf")
        : verifyFinalBuild(),
    ).rejects.toThrow();
  });
  it("validates exact accessible label, filename and MIME hint", () => {
    const entry = manifest.locales["en-US"];
    expect(() => assertDownloadHtml(anchor(), entry, label)).not.toThrow();
    for (const text of [
      anchor().replace(label, "Wrong label"),
      anchor().replace("application/pdf", "text/plain"),
      anchor().replace('download="', 'download="wrong-'),
    ])
      expect(() => assertDownloadHtml(text, entry, label)).toThrow();
    expect(() =>
      deliveryRecordSchema.parse({ schemaVersion: 1, mode: "pdf-preparation" }),
    ).toThrow();
  });
});

describe("explicit preparation and final build orchestration", () => {
  it("allows preparation without PDFs but never verifies or certifies final delivery", async () => {
    await rm(join(root, "content"), { recursive: true });
    await mkdir(join(root, ".next-pdf"));
    await buildSite(true);
    expect(verification.verifyPdfs).not.toHaveBeenCalled();
    expect(
      JSON.parse(
        await readFile(join(root, ".next-pdf/pdf-delivery.json"), "utf8"),
      ),
    ).toMatchObject({ mode: "pdf-preparation", deployable: false });
    expect(childProcess.spawn).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        env: expect.objectContaining({
          DIGITAL_TWIN_BUILD_MODE: "pdf-preparation",
        }),
      }),
    );
  });
  it("performs two full verifications and writes a final record only on success", async () => {
    vi.stubEnv("DIGITAL_TWIN_BUILD_MODE", "pdf-preparation");
    await buildSite(false);
    expect(verification.verifyPdfs).toHaveBeenCalledTimes(2);
    expect(childProcess.spawn).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        env: expect.objectContaining({ DIGITAL_TWIN_BUILD_MODE: "final" }),
      }),
    );
    await expect(verifyFinalBuild()).resolves.toBeUndefined();
  });
  it.each([
    "missing assets",
    "stale inputs",
    "failed compiler",
    "inputs changed",
    "preparation HTML",
  ])("refuses final build with %s", async (kind) => {
    if (kind === "missing assets")
      await rm(join(root, "content"), { recursive: true });
    if (kind === "stale inputs")
      vi.mocked(verification.verifyPdfs).mockRejectedValue(Error("stale"));
    if (kind === "failed compiler")
      vi.mocked(childProcess.spawn).mockImplementation(() => {
        const p = new EventEmitter();
        queueMicrotask(() => p.emit("exit", 1));
        return p as never;
      });
    if (kind === "inputs changed")
      vi.mocked(verification.inputSnapshot)
        .mockResolvedValueOnce("before")
        .mockResolvedValue("after");
    if (kind === "preparation HTML") await outputs(true);
    await expect(buildSite(false)).rejects.toThrow();
    await expect(
      readFile(join(root, ".next/pdf-delivery.json")),
    ).rejects.toThrow();
    if (["missing assets", "stale inputs"].includes(kind))
      expect(childProcess.spawn).not.toHaveBeenCalled();
  });
});
