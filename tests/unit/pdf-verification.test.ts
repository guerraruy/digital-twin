import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { verifyPdfs, runPdfVerification } from "../../scripts/verify-pdfs.ts";
import * as generation from "../../scripts/generate-pdfs.ts";
import * as browser from "../../scripts/lib/pdf-browser.ts";
import * as pdfFiles from "../../scripts/lib/pdf-files.ts";
import { currentPdfInputs } from "../../scripts/lib/pdf-inputs.ts";
import * as inspection from "../../scripts/lib/pdf-inspection.ts";
import { artifactDigest } from "../../scripts/lib/pdf-files.ts";
import {
  makePdfManifest,
  pdfFilename,
  pdfInputHash,
  pdfLocales,
  type PdfEntry,
  type PdfManifest,
  type PdfLocale,
} from "../../lib/cv/pdf.ts";
import { parseCv } from "../../lib/cv/parse.ts";
import { printTemplateVersion } from "../../lib/cv/print-template.ts";
import {
  editBundle,
  generateBundle,
  translationDigest,
  validateBundle,
} from "../../lib/cv/localize.ts";

const project = process.cwd();
const manifestRelative = "content/generated/pdf-manifest.json";
let root: string;
let manifest: PdfManifest;
const output = { log: vi.fn(), error: vi.fn() };
const snapshotFiles = [
  "lib/cv/print-template.ts",
  "lib/cv/pdf.ts",
  "lib/cv/pdf-current.ts",
  "contracts/pdf-manifest.schema.json",
  "scripts/lib/pdf-inputs.ts",
  "scripts/lib/pdf-inspection.ts",
  "scripts/inspect-pdf.py",
];
async function put(path: string, value: string | Uint8Array) {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), value);
}
async function saveManifest(value: unknown = manifest) {
  await put(manifestRelative, JSON.stringify(value));
}
const artifactPath = () => `public/cv/${manifest.locales["en-US"].filename}`;

// Real synthetic PDFs, made only in the test's temporary directory with approved pypdf.
// This is a fixture writer, not an application renderer or alternate parser.
async function pdf(
  options: Record<string, unknown> = {},
  locale: PdfLocale = "en-US",
) {
  const { evidence } = (await currentPdfInputs(root)).find(
    (item) => item.input.locale === locale,
  )!;
  const path = join(root, `public/cv/${manifest.locales[locale].filename}`);
  execFileSync(
    join(project, "services/knowledge/.venv/bin/python"),
    [
      "-c",
      `
import json, sys
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, ArrayObject, FloatObject, TextStringObject, DecodedStreamObject
r=json.load(sys.stdin); w=PdfWriter(); p=w.add_blank_page(width=r.get('width',595.276),height=r.get('height',841.89))
f=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')})
p[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):w._add_object(f)})})
text=r.get('text',' '.join(r['evidence']['expectedText']))+r.get('extraText',''); text=text.replace('\\\\','\\\\\\\\').replace('(','\\\\(').replace(')','\\\\)')
s=DecodedStreamObject(); s.set_data(('BT /F1 6 Tf 20 800 Td ('+text+') Tj ET').encode('ascii')); p[NameObject('/Contents')]=w._add_object(s)
annotations=[]
for uri in r.get('uris',r['evidence']['requiredUris']):
 a=DictionaryObject({NameObject('/Subtype'):NameObject(r.get('subtype','/Link')),NameObject('/Rect'):ArrayObject([FloatObject(n) for n in [20,20,100,40]]),NameObject('/A'):DictionaryObject({NameObject('/S'):NameObject(r.get('action','/URI')),NameObject('/URI'):TextStringObject(uri)})})
 annotations.append(w._add_object(a))
p[NameObject('/Annots')]=ArrayObject(annotations)
if r.get('encrypted'): w.encrypt('synthetic-only')
w.write(r['path'])
`,
    ],
    {
      input: JSON.stringify({ path, evidence, ...options }),
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "test",
        PYTHONDONTWRITEBYTECODE: "1",
      },
    },
  );
  const bytes = await readFile(path);
  Object.assign(manifest.locales[locale], {
    artifactSha256: artifactDigest(bytes),
    byteLength: bytes.length,
  });
  await saveManifest();
  return bytes;
}

beforeEach(async () => {
  vi.clearAllMocks();
  root = await mkdtemp(join(tmpdir(), "digital-twin-pdf-verify-"));
  const source = (
    await readFile(join(project, "tests/fixtures/cv/valid.md"), "utf8")
  ).replace("Café", "Cafe");
  await put("content/cv.md", source);
  await put(
    "content/sources.yaml",
    "sources:\n  - id: cv-synthetic\n    source_type: cv\n    path: content/cv.md\n    visibility: public\n    status: approved\n",
  );
  const cv = parseCv(source);
  for (const locale of pdfLocales) {
    let bundle = generateBundle(cv, locale);
    if (locale !== "en-US") {
      bundle = editBundle(cv, bundle, {
        "summary.title":
          locale === "it-IT" ? "Italian summary" : "Portuguese summary",
      });
      for (const field of Object.values(bundle.fields)) {
        field.status = "reviewed";
        field.review = {
          sourceTextHash: field.sourceTextHash,
          textHash: translationDigest(field.text),
          evidence: "Synthetic fixture review only",
        };
      }
      bundle.approval = {
        reviewer: "owner",
        sourceHash: bundle.sourceHash,
        translationHash: bundle.translationHash,
        evidence: "Synthetic fixture approval only",
      };
    }
    validateBundle(cv, bundle);
    await put(`content/generated/cv.${locale}.json`, JSON.stringify(bundle));
    await put(
      `messages/${locale}.json`,
      JSON.stringify({
        Portfolio: {
          present:
            locale === "it-IT"
              ? "Presente"
              : locale === "pt-BR"
                ? "Atual"
                : "Present",
        },
      }),
    );
  }
  for (const path of snapshotFiles)
    await put(path, await readFile(join(project, path)));
  await mkdir(join(root, "services/knowledge"), { recursive: true });
  await symlink(
    join(project, "services/knowledge/.venv"),
    join(root, "services/knowledge/.venv"),
  );
  vi.spyOn(process, "cwd").mockReturnValue(root);
  // Seed entries, then use the real fixture writer for each locale's complete evidence.
  const inputs = await currentPdfInputs(root);
  const entries: PdfEntry[] = inputs.map(({ input }) => ({
    ...input,
    inputHash: pdfInputHash(input),
    filename: pdfFilename(input),
    url: `/cv/${pdfFilename(input)}`,
    artifactSha256: "a".repeat(64),
    byteLength: 1,
    pageCount: 1,
    renderer: {
      name: "playwright-core",
      version: "1.64.1",
      browserVersion: "156.0.8078.4",
      browserRevision: "1248",
      platform: "darwin-x64",
    },
  }));
  manifest = makePdfManifest(entries);
  await mkdir(join(root, "public/cv"), { recursive: true });
  for (const locale of pdfLocales) await pdf({}, locale);
  await saveManifest();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

async function unchangedSnapshot() {
  const paths = [
    manifestRelative,
    ...pdfLocales.map(
      (locale) => `public/cv/${manifest.locales[locale].filename}`,
    ),
  ];
  return Promise.all(
    paths.map(async (path) => {
      const stat = await lstat(join(root, path));
      return [
        path,
        artifactDigest(await readFile(join(root, path))),
        stat.mtimeMs,
        stat.size,
      ];
    }),
  );
}
async function failure(category: string, locale?: string) {
  expect(await runPdfVerification([], output)).toBe(1);
  expect(output.log).not.toHaveBeenCalled();
  expect(output.error).toHaveBeenCalledTimes(1);
  expect(output.error.mock.calls[0][0]).toContain(category);
  if (locale) expect(output.error.mock.calls[0][0]).toContain(`[${locale}]`);
}

describe("standalone read-only PDF verification", () => {
  it("verifies all three current approved synthetic PDFs and preserves files and unrelated staging", async () => {
    await put(".cache/pdf-stage-other/keep", "unowned");
    const before = await unchangedSnapshot();
    expect(await runPdfVerification([], output)).toBe(0);
    expect(output.error).not.toHaveBeenCalled();
    expect(output.log).toHaveBeenCalledTimes(4);
    expect(await unchangedSnapshot()).toEqual(before);
    expect(
      await readFile(join(root, ".cache/pdf-stage-other/keep"), "utf8"),
    ).toBe("unowned");
    expect(await readdir(join(root, ".cache"))).toEqual(["pdf-stage-other"]);
  });
  it("never invokes generation, browser/server launch or publication on success or failure", async () => {
    const forbidden = [
      vi
        .spyOn(generation, "generatePdfs")
        .mockRejectedValue(Error("Forbidden generation")),
      vi
        .spyOn(browser, "launchPdfBrowser")
        .mockRejectedValue(Error("Forbidden browser")),
      vi
        .spyOn(browser, "preparePrintServer")
        .mockRejectedValue(Error("Forbidden server")),
      vi
        .spyOn(pdfFiles, "publishPdfs")
        .mockRejectedValue(Error("Forbidden publication")),
      vi
        .spyOn(pdfFiles, "acquirePdfLock")
        .mockRejectedValue(Error("Forbidden lock")),
    ];
    expect(await runPdfVerification([], output)).toBe(0);
    await rm(join(root, manifestRelative));
    expect(await runPdfVerification([], output)).toBe(1);
    for (const operation of forbidden) expect(operation).not.toHaveBeenCalled();
    expect(await readdir(root)).not.toContain(".cache");
    expect(await readdir(root)).not.toContain(".next");
  });
  it.each([
    "missing",
    "json",
    "schema",
    "missing locale",
    "extra locale",
    "locale identity",
    "filename",
    "url",
    "traversal",
    "encoded traversal",
  ])("rejects %s manifest", async (kind) => {
    if (kind === "missing") await rm(join(root, manifestRelative));
    else if (kind === "json")
      await put(manifestRelative, "{synthetic sentinel");
    else {
      const value = structuredClone(manifest) as unknown as {
        schemaVersion: number;
        locales: Record<string, Record<string, unknown>>;
      };
      if (kind === "schema") value.schemaVersion = 2;
      if (kind === "missing locale") delete value.locales["it-IT"];
      if (kind === "extra locale")
        value.locales["fr-FR"] = value.locales["en-US"];
      if (kind === "locale identity") value.locales["en-US"].locale = "it-IT";
      if (kind === "filename")
        value.locales["en-US"].filename = manifest.locales["it-IT"].filename;
      if (kind === "url")
        value.locales["en-US"].url = "https://example.test/private-sentinel";
      if (kind === "traversal")
        value.locales["en-US"].filename = "../secret.pdf";
      if (kind === "encoded traversal")
        value.locales["en-US"].url = "/cv/%2e%2e/secret.pdf";
      await saveManifest(value);
    }
    await failure(kind === "missing" ? "manifest missing" : "invalid manifest");
    expect(output.error.mock.calls[0][0]).not.toMatch(
      /sentinel|secret\.pdf|example\.test/,
    );
  });
  it.each(["source", "translation", "template"])(
    "rejects internally consistent outdated %s identities",
    async (kind) => {
      const entry = manifest.locales["en-US"];
      if (kind === "source") entry.sourceHash = "b".repeat(64);
      if (kind === "translation") entry.translationHash = "b".repeat(64);
      if (kind === "template")
        entry.printTemplateVersion = printTemplateVersion - 1;
      const input = {
        sourceHash: entry.sourceHash,
        locale: entry.locale,
        translationHash: entry.translationHash,
        printTemplateVersion: entry.printTemplateVersion,
      };
      Object.assign(entry, {
        inputHash: pdfInputHash(input),
        filename: pdfFilename(input),
        url: `/cv/${pdfFilename(input)}`,
      });
      await saveManifest();
      await failure(
        kind === "source"
          ? "canonical source mismatch"
          : kind === "translation"
            ? "translation mismatch"
            : "print template mismatch",
        "en-US",
      );
    },
  );
  it.each([
    "source approval",
    "translation approval",
    "translation source",
    "translation digest",
    "private contact",
  ])("rejects invalid current %s", async (kind) => {
    if (kind === "source approval")
      await put(
        "content/sources.yaml",
        (await readFile(join(root, "content/sources.yaml"), "utf8")).replace(
          "approved",
          "revoked",
        ),
      );
    else if (kind === "private contact")
      await put(
        "content/cv.md",
        (await readFile(join(root, "content/cv.md"), "utf8")).replace(
          "---\n",
          '---\nphone: "+1 202 555 0149"\n',
        ),
      );
    else {
      const path = "content/generated/cv.it-IT.json";
      const bundle = JSON.parse(await readFile(join(root, path), "utf8"));
      if (kind === "translation approval") bundle.approval = null;
      if (kind === "translation source") bundle.sourceHash = "b".repeat(64);
      if (kind === "translation digest")
        bundle.translationHash = "b".repeat(64);
      await put(path, JSON.stringify(bundle));
    }
    await failure("invalid or unapproved current CV or translations");
  });
  it.each(["missing", "symlink", "directory", "size", "digest"])(
    "rejects %s artifact without repair",
    async (kind) => {
      const path = join(root, artifactPath());
      if (["missing", "symlink", "directory"].includes(kind)) await rm(path);
      if (kind === "symlink") await symlink(join(root, "content/cv.md"), path);
      if (kind === "directory") await mkdir(path);
      if (kind === "size") manifest.locales["en-US"].byteLength++;
      if (kind === "digest")
        manifest.locales["en-US"].artifactSha256 = "b".repeat(64);
      await saveManifest();
      await failure("missing, unsafe or corrupt artifact", "en-US");
      if (kind === "missing")
        expect((await readdir(join(root, "public/cv"))).length).toBe(2);
    },
  );
  it.each(["manifest", "parent"])(
    "rejects symlinked %s boundary",
    async (kind) => {
      if (kind === "manifest") {
        await copyFile(join(root, manifestRelative), join(root, "copy.json"));
        await rm(join(root, manifestRelative));
        await symlink(join(root, "copy.json"), join(root, manifestRelative));
      } else {
        await rm(join(root, "public"), { recursive: true });
        await symlink(join(root, "content"), join(root, "public"));
      }
      await failure(
        kind === "manifest"
          ? "manifest missing, unsafe"
          : "missing, unsafe or corrupt artifact",
      );
    },
  );
  it.each([
    "corrupt",
    "truncated",
    "dimensions",
    "landscape",
    "locale",
    "contacts",
    "unexpected annotation",
    "prohibited action",
    "private contact",
    "encrypted",
    "unapproved URI",
  ])(
    "rejects structurally inspected %s PDF even with matching integrity metadata",
    async (kind) => {
      let bytes: Buffer | undefined;
      if (kind === "corrupt") bytes = Buffer.from("synthetic secret sentinel");
      if (kind === "truncated")
        bytes = (await readFile(join(root, artifactPath()))).subarray(0, 100);
      if (bytes) {
        await put(artifactPath(), bytes);
        Object.assign(manifest.locales["en-US"], {
          byteLength: bytes.length,
          artifactSha256: artifactDigest(bytes),
        });
        await saveManifest();
      } else
        await pdf(
          kind === "dimensions"
            ? { width: 612, height: 792 }
            : kind === "landscape"
              ? { width: 841.89, height: 595.276 }
              : kind === "locale"
                ? { text: "Wrong language synthetic marker" }
                : kind === "contacts"
                  ? { uris: [] }
                  : kind === "unexpected annotation"
                    ? { subtype: "/Text" }
                    : kind === "prohibited action"
                      ? { action: "/JavaScript" }
                      : kind === "encrypted"
                        ? { encrypted: true }
                        : kind === "unapproved URI"
                          ? { uris: ["https://unapproved.example.test"] }
                          : { extraText: " Synthetic +1 202 555 0149" },
        );
      const before = await unchangedSnapshot();
      await failure("PDF inspection failed or unavailable", "en-US");
      expect(await unchangedSnapshot()).toEqual(before);
      expect(output.error.mock.calls[0][0]).not.toMatch(/sentinel|0149/);
    },
  );
  it("rejects a wrong page count", async () => {
    manifest.locales["en-US"].pageCount = 2;
    await saveManifest();
    await failure("page count mismatch", "en-US");
  });
  it("handles an unavailable inspection environment", async () => {
    await rm(join(root, "services/knowledge/.venv"));
    await failure("PDF inspection failed or unavailable", "en-US");
  });
  it("sanitizes arbitrary inspector exceptions", async () => {
    vi.spyOn(inspection, "inspectPdf").mockRejectedValue(
      Error("synthetic-secret /private/path"),
    );
    await failure("PDF inspection failed or unavailable", "en-US");
    expect(output.error.mock.calls[0][0]).not.toContain("synthetic-secret");
  });
  it.each([
    "source",
    "bundle",
    "messages",
    "template",
    "manifest",
    "manifest whitespace",
    "artifact",
    "edit restore",
  ])("detects concurrent %s changes", async (kind) => {
    const original = inspection.inspectPdf;
    vi.spyOn(inspection, "inspectPdf").mockImplementationOnce(
      async (...args) => {
        const result = await original(...args);
        const path =
          kind === "source"
            ? "content/cv.md"
            : kind === "bundle"
              ? "content/generated/cv.it-IT.json"
              : kind === "messages"
                ? "messages/en-US.json"
                : kind === "template"
                  ? "lib/cv/print-template.ts"
                  : kind.startsWith("manifest")
                    ? manifestRelative
                    : artifactPath();
        const bytes = await readFile(join(root, path));
        await put(path, Buffer.concat([bytes, Buffer.from(" ")]));
        if (kind === "edit restore") await put(path, bytes);
        return result;
      },
    );
    await failure("changed during verification");
  });
  it("ignores an unrelated approved course text change during verification", async () => {
    await put(
      "content/courses/synthetic-course.md",
      await readFile(join(project, "tests/fixtures/courses/valid.md")),
    );
    await put(
      "content/sources.yaml",
      (await readFile(join(root, "content/sources.yaml"), "utf8")) +
        "  - id: course-synthetic\n    source_type: course\n    path: content/courses/synthetic-course.md\n    visibility: public\n    status: approved\n",
    );
    const original = inspection.inspectPdf;
    vi.spyOn(inspection, "inspectPdf").mockImplementationOnce(
      async (...args) => {
        const result = await original(...args);
        const path = "content/courses/synthetic-course.md";
        await put(
          path,
          (await readFile(join(root, path), "utf8")).replace(
            "Synthetic course fixture",
            "Changed synthetic course fixture",
          ),
        );
        return result;
      },
    );
    await expect(verifyPdfs()).resolves.toEqual(manifest);
  });
  it("returns deterministic diagnostics and CLI exit statuses without creating outputs", async () => {
    const script = join(project, "scripts/verify-pdfs.ts");
    const success = spawnSync(
      process.execPath,
      ["--experimental-strip-types", script],
      { cwd: root, encoding: "utf8" },
    );
    expect(success.status).toBe(0);
    expect(success.stdout).toContain("all three current approved artifacts");
    await rm(join(root, manifestRelative));
    const run = () =>
      spawnSync(process.execPath, ["--experimental-strip-types", script], {
        cwd: root,
        encoding: "utf8",
      });
    const first = run();
    const second = run();
    expect(first.status).toBe(1);
    expect(first.stderr).toBe(second.stderr);
    expect(first.stdout).toBe("");
    expect(await readdir(root)).not.toContain(".next");
    expect(await readdir(root)).not.toContain(".cache");
    expect(await runPdfVerification(["--repair"], output)).toBe(1);
    expect(output.error).toHaveBeenCalledWith("Usage: npm run pdf:verify");
  });
});
