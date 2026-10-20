import { afterEach, describe, expect, it, vi } from "vitest";
import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  rm,
  symlink,
  readdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import type { Browser, Page } from "playwright-core";
import type { BrowserServer } from "playwright-core";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import {
  pdfInputHash,
  pdfFilename,
  pdfLocales,
  makePdfManifest,
  parsePdfManifest,
  pdfManifestJsonSchema,
  type PdfInput,
  type PdfEntry,
} from "../../lib/cv/pdf.ts";
import {
  acquirePdfLock,
  artifactDigest,
  checkArtifactBytes,
  publishPdfs,
  readPdfManifest,
  safePdfPath,
} from "../../scripts/lib/pdf-files.ts";
import {
  bounded,
  launchPdfBrowser,
  renderPdf,
  assertPrintPage,
  closeOwnedBrowser,
} from "../../scripts/lib/pdf-browser.ts";
import { pdfEvidence, inspectPdf } from "../../scripts/lib/pdf-inspection.ts";
import { parseCv } from "../../lib/cv/parse.ts";
import { approvedCv } from "../../lib/cv/translation-files.ts";

const sourceHash =
  "b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f";
const translations = {
  "en-US": [
    "b94dadc344f3ac06172ae77decb7c9dfccf68c47b27d9ae3c2d75a66fe90e59c",
    "eb1e625768e77792492fa5bb0c1ea29d0971d2fb43e45111402209b7d2b2be7a",
  ],
  "it-IT": [
    "6ffaf6402bca31fb31b506a5eeb8989cec258cb690f8a1af7287e9b8afe161f7",
    "67e46d17abc0946680399b7316f92f3ebb4ceafe4d77bd9523592a4c3c3b6f25",
  ],
  "pt-BR": [
    "71aef7267706d7ec893a34f21e0090bdcd9a2ad977caad3e964fa3f7b905e93d",
    "5c6d005c5bad4501de2ad69803eb4d1f64f100e83534cbb5ec037e4fef81467a",
  ],
};
const bytes = Buffer.from("synthetic artifact bytes; never a real CV fixture");
function input(locale: (typeof pdfLocales)[number]): PdfInput {
  return {
    sourceHash,
    locale,
    translationHash: translations[locale][0],
    printTemplateVersion: 4,
  };
}
function entries(): PdfEntry[] {
  return pdfLocales.map((locale) => ({
    ...input(locale),
    inputHash: pdfInputHash(input(locale)),
    filename: pdfFilename(input(locale)),
    url: `/cv/${pdfFilename(input(locale))}`,
    artifactSha256: artifactDigest(bytes),
    byteLength: bytes.length,
    pageCount: 3,
    renderer: {
      name: "playwright-core",
      version: "1.64.1",
      browserVersion: "156.0.8078.4",
      browserRevision: "1248",
      platform: "darwin-x64",
    },
  }));
}
const temporary: string[] = [];
async function root() {
  const path = await mkdtemp(join(tmpdir(), "digital-twin-pdf-test-"));
  temporary.push(path);
  return path;
}
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(
    temporary
      .splice(0)
      .map((path) => rm(path, { recursive: true, force: true })),
  );
});

describe("PDF input identity", () => {
  for (const locale of pdfLocales)
    it(`matches approved template-4 ${locale} known answer`, () => {
      expect(pdfInputHash(input(locale))).toBe(translations[locale][1]);
      expect(pdfFilename(input(locale))).toBe(
        `ruy-guerra-cv-${locale}-${translations[locale][1].slice(0, 16)}.pdf`,
      );
    });
  it("preserves canonical key ordering, NFC, LF and ordered arrays", () => {
    expect(canonicalJson({ z: "e\u0301\r\na", a: [2, 1] })).toBe(
      '{"a":[2,1],"z":"é\\na"}',
    );
    const value = input("en-US");
    expect(
      pdfInputHash({
        printTemplateVersion: 4,
        translationHash: value.translationHash,
        locale: value.locale,
        sourceHash,
      }),
    ).toBe(pdfInputHash(value));
  });
  it("invalidates every locale for canonical CV or template changes", () => {
    for (const locale of pdfLocales)
      for (const change of [
        { sourceHash: "a".repeat(64) },
        { printTemplateVersion: 5 },
      ])
        expect(pdfInputHash({ ...input(locale), ...change })).not.toBe(
          pdfInputHash(input(locale)),
        );
  });
  it("limits translation invalidation to the changed locale", () => {
    const before = pdfLocales.map((locale) => pdfInputHash(input(locale)));
    const after = pdfLocales.map((locale) =>
      pdfInputHash({
        ...input(locale),
        ...(locale === "it-IT" ? { translationHash: "a".repeat(64) } : {}),
      }),
    );
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
    expect(after[2]).toBe(before[2]);
  });
  it("does not include courses, corpus releases, output bytes or timestamps", () => {
    const sources = { cv: input("en-US"), course: "before" };
    const before = pdfInputHash(sources.cv);
    sources.course = "after";
    expect(pdfInputHash(sources.cv)).toBe(before);
    expect(() =>
      pdfInputHash({ ...sources.cv, course: sources.course } as PdfInput),
    ).toThrow();
  });
  it("preserves every PDF identity after a real manifest-approved synthetic course edit", async () => {
    const path = await root();
    await mkdir(join(path, "content/courses"), { recursive: true });
    await writeFile(
      join(path, "content/cv.md"),
      await readFile("tests/fixtures/cv/valid.md"),
    );
    const course = await readFile("tests/fixtures/courses/valid.md", "utf8");
    await writeFile(join(path, "content/courses/synthetic-course.md"), course);
    await writeFile(
      join(path, "content/sources.yaml"),
      "sources:\n  - id: cv-synthetic\n    source_type: cv\n    path: content/cv.md\n    visibility: public\n    status: approved\n  - id: course-synthetic\n    source_type: course\n    path: content/courses/synthetic-course.md\n    visibility: public\n    status: approved\n",
    );
    const before = (await approvedCv(path)).contentHash;
    await writeFile(
      join(path, "content/courses/synthetic-course.md"),
      course.replace(
        "Synthetic course fixture",
        "Changed synthetic course fixture",
      ),
    );
    const after = (await approvedCv(path)).contentHash;
    expect(after).toBe(before);
    for (const locale of pdfLocales)
      expect(pdfInputHash({ ...input(locale), sourceHash: after })).toBe(
        pdfInputHash({ ...input(locale), sourceHash: before }),
      );
  });
  it.each(["en-us", "fr-FR", "../en-US", "en-US%2f..", "https://example.test"])(
    "rejects unsupported locale %s",
    (locale) => {
      expect(() =>
        pdfInputHash({ ...input("en-US"), locale } as PdfInput),
      ).toThrow();
    },
  );
});

describe("PDF manifest", () => {
  it("round trips exactly three locales and exports a versioned schema", () => {
    const manifest = makePdfManifest(entries());
    expect(parsePdfManifest(JSON.parse(JSON.stringify(manifest)))).toEqual(
      manifest,
    );
    expect(Object.keys(manifest.locales)).toEqual(pdfLocales);
    expect(pdfManifestJsonSchema().$id).toBe("urn:digital-twin:pdf-manifest:1");
  });
  it("rejects missing, extra and duplicate locales", () => {
    expect(() => makePdfManifest(entries().slice(1))).toThrow();
    expect(() =>
      makePdfManifest([entries()[0], entries()[0], entries()[2]]),
    ).toThrow();
    const value = makePdfManifest(entries());
    expect(() =>
      parsePdfManifest({
        ...value,
        locales: { ...value.locales, "fr-FR": value.locales["en-US"] },
      }),
    ).toThrow();
  });
  it.each([
    "../secret.pdf",
    "/private/cv.pdf",
    "https://example.test/a.pdf",
    "ruy-guerra-cv-en-US-0123456789abcdef.pdf/../x",
    "ruy-guerra-cv-en-US-0123456789abcdef.pdf?x",
    "ruy-guerra-cv-en-US-0123456789abcdef.pdf%2f..",
  ])("rejects unsafe filename %s", (filename) => {
    const value = makePdfManifest(entries());
    value.locales["en-US"].filename = filename;
    expect(() => parsePdfManifest(value)).toThrow();
  });
  it("rejects unknown fields, invalid hashes, wrong locale, stale identity, foreign URL and renderer", () => {
    for (const change of [
      { privatePath: "/private/x" },
      { inputHash: "a".repeat(64) },
      { sourceHash: "A".repeat(64) },
      { locale: "it-IT" },
      { url: "https://example.test/x" },
      { printTemplateVersion: 5 },
      { renderer: { ...entries()[0].renderer, browserVersion: "155" } },
    ]) {
      const value = makePdfManifest(entries());
      Object.assign(value.locales["en-US"], change);
      expect(() => parsePdfManifest(value)).toThrow();
    }
  });
});

describe("PDF files and manifest-last publication", () => {
  async function staging(path: string) {
    const staged = new Map<string, string>();
    for (const entry of entries()) {
      const file = join(path, entry.filename);
      await writeFile(file, bytes);
      staged.set(entry.filename, file);
    }
    return staged;
  }
  it("publishes a complete manifest and verifies reusable bytes", async () => {
    const path = await root();
    const staged = await staging(path);
    const manifest = makePdfManifest(entries());
    await publishPdfs(path, manifest, staged);
    expect(await readPdfManifest(path)).toEqual(manifest);
    for (const entry of entries())
      await expect(checkArtifactBytes(path, entry)).resolves.toBe(
        join(path, "public/cv", entry.filename),
      );
    await publishPdfs(path, manifest, new Map());
    expect(await readPdfManifest(path)).toEqual(manifest);
  });
  it("preserves the old manifest and files when one locale fails", async () => {
    const path = await root();
    await mkdir(join(path, "content/generated"), { recursive: true });
    await writeFile(
      join(path, "content/generated/pdf-manifest.json"),
      "previous manifest bytes",
    );
    const staged = await staging(path);
    await writeFile(staged.get(entries()[1].filename)!, "corrupt");
    await expect(
      publishPdfs(path, makePdfManifest(entries()), staged),
    ).rejects.toThrow();
    expect(
      await readFile(join(path, "content/generated/pdf-manifest.json"), "utf8"),
    ).toBe("previous manifest bytes");
    expect(await readdir(join(path, "public/cv"))).toEqual([]);
  });
  it("rolls back promoted outputs on a precommit failure", async () => {
    const path = await root();
    await expect(
      publishPdfs(
        path,
        makePdfManifest(entries()),
        await staging(path),
        async () => {
          throw Error("synthetic interruption");
        },
      ),
    ).rejects.toThrow();
    expect(await readPdfManifest(path)).toBeUndefined();
    expect(await readdir(join(path, "public/cv"))).toEqual([]);
  });
  it("preserves a previously valid set when publication of a new revision fails", async () => {
    const path = await root();
    const previous = makePdfManifest(entries());
    await publishPdfs(path, previous, await staging(path));
    const oldManifest = await readFile(
      join(path, "content/generated/pdf-manifest.json"),
    );
    const changed = entries().map((entry) => {
      const nextInput = { ...input(entry.locale), sourceHash: "a".repeat(64) };
      const filename = pdfFilename(nextInput);
      return {
        ...entry,
        ...nextInput,
        inputHash: pdfInputHash(nextInput),
        filename,
        url: `/cv/${filename}`,
      };
    });
    const staged = new Map<string, string>();
    for (const entry of changed) {
      const file = join(path, entry.filename);
      await writeFile(file, bytes);
      staged.set(entry.filename, file);
    }
    await expect(
      publishPdfs(path, makePdfManifest(changed), staged, async () => {
        throw Error("synthetic precommit failure");
      }),
    ).rejects.toThrow();
    expect(
      await readFile(join(path, "content/generated/pdf-manifest.json")),
    ).toEqual(oldManifest);
    for (const entry of entries())
      await expect(checkArtifactBytes(path, entry)).resolves.toBeDefined();
    expect((await readdir(join(path, "public/cv"))).sort()).toEqual(
      entries()
        .map((entry) => entry.filename)
        .sort(),
    );
  });
  it("rejects missing/corrupt artifacts and does not overwrite existing files", async () => {
    const path = await root();
    await expect(checkArtifactBytes(path, entries()[0])).rejects.toThrow();
    await publishPdfs(path, makePdfManifest(entries()), await staging(path));
    await writeFile(
      join(path, "public/cv", entries()[0].filename),
      Buffer.alloc(bytes.length),
    );
    await expect(checkArtifactBytes(path, entries()[0])).rejects.toThrow(
      "Corrupt",
    );
    await expect(
      publishPdfs(path, makePdfManifest(entries()), await staging(path)),
    ).rejects.toThrow();
  });
  it("cleans only owned regular files and preserves unrelated files/directories/symlinks", async () => {
    const path = await root();
    await mkdir(join(path, "public/cv"), { recursive: true });
    const old = "ruy-guerra-cv-en-US-0000000000000000.pdf";
    await writeFile(join(path, "public/cv", old), "old");
    await writeFile(join(path, "public/cv/unrelated.pdf"), "keep");
    await mkdir(
      join(path, "public/cv/ruy-guerra-cv-it-IT-0000000000000000.pdf"),
    );
    const outside = join(path, "private.txt");
    await writeFile(outside, "keep");
    await symlink(
      outside,
      join(path, "public/cv/ruy-guerra-cv-pt-BR-0000000000000000.pdf"),
    );
    await publishPdfs(path, makePdfManifest(entries()), await staging(path));
    const names = await readdir(join(path, "public/cv"));
    expect(names).not.toContain(old);
    expect(names).toContain("unrelated.pdf");
    expect(await readFile(outside, "utf8")).toBe("keep");
  });
  it("rejects symlinked output and manifest boundaries", async () => {
    const path = await root();
    const outside = await root();
    await symlink(outside, join(path, "public"));
    await expect(
      publishPdfs(path, makePdfManifest(entries()), await staging(path)),
    ).rejects.toThrow("Symlink");
    await expect(safePdfPath(path, "../private")).rejects.toThrow("Unsafe");
  });
  it("excludes concurrent generation", async () => {
    const path = await root();
    const release = await acquirePdfLock(path);
    await expect(acquirePdfLock(path)).rejects.toThrow();
    await release();
    const again = await acquirePdfLock(path);
    await again();
  });
});

describe("browser failure boundaries", () => {
  const readyState = {
    locale: "en-US",
    fontStatus: "loaded",
    fontErrors: 0,
    background: "rgb(255, 255, 255)",
    padding: "0px",
    text: "Synthetic",
    uris: [],
  };
  const evidence = {
    expectedText: ["Synthetic"],
    allowedUris: [],
    requiredUris: [],
  };
  function readyPage(
    evaluation: () => Promise<unknown> = async () => readyState,
  ) {
    return {
      waitForSelector: vi.fn(async () => {}),
      evaluate: vi.fn(evaluation),
      waitForFunction: vi.fn(async () => {}),
    } as unknown as Page;
  }
  it("accepts immediate readiness and still checks stable layout", async () => {
    const page = readyPage();
    await assertPrintPage(page, input("en-US"), evidence);
    expect(page.evaluate).toHaveBeenCalledOnce();
    expect(page.waitForFunction).toHaveBeenCalledOnce();
  });
  it("waits for delayed successful readiness without skipping checks", async () => {
    let complete!: (value: typeof readyState) => void;
    const pending = new Promise<typeof readyState>((resolve) => {
      complete = resolve;
    });
    const page = readyPage(() => pending);
    const work = assertPrintPage(page, input("en-US"), evidence);
    await Promise.resolve();
    expect(page.waitForFunction).not.toHaveBeenCalled();
    complete(readyState);
    await work;
    expect(page.waitForFunction).toHaveBeenCalledOnce();
  });
  it("rejects a never-settling readiness evaluation at the configured deadline", async () => {
    vi.useFakeTimers();
    try {
      const work = assertPrintPage(
        readyPage(() => new Promise(() => {})),
        input("en-US"),
        evidence,
      );
      const assertion = expect(work).rejects.toThrow(
        "Print font or layout readiness timed out",
      );
      await vi.advanceTimersByTimeAsync(15001);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });
  it("bounds pending layout work after fonts have resolved", async () => {
    vi.useFakeTimers();
    try {
      const page = readyPage();
      vi.mocked(page.waitForFunction).mockImplementation(
        () => new Promise(() => {}),
      );
      const work = assertPrintPage(page, input("en-US"), evidence);
      const assertion = expect(work).rejects.toThrow(
        "Print font or layout readiness timed out",
      );
      await vi.advanceTimersByTimeAsync(15001);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });
  it("rejects failed font faces even when FontFaceSet status is loaded", async () => {
    await expect(
      assertPrintPage(
        readyPage(async () => ({ ...readyState, fontErrors: 1 })),
        input("en-US"),
        evidence,
      ),
    ).rejects.toThrow("Print font loading failed");
  });
  it("propagates page closure during evaluation to cleanup", async () => {
    await expect(
      assertPrintPage(
        readyPage(async () => {
          throw Error("Synthetic page closed");
        }),
        input("en-US"),
        evidence,
      ),
    ).rejects.toThrow("closed");
  });
  it.each(["reject", "hang"])(
    "force-stops only the owned browser when graceful close %s",
    async (mode) => {
      const owned = {
        close: vi.fn(() =>
          mode === "reject"
            ? Promise.reject(Error("Synthetic close failure"))
            : new Promise<void>(() => {}),
        ),
        kill: vi.fn(async () => {}),
        process: vi.fn(),
      };
      const unowned = { kill: vi.fn() };
      await expect(
        closeOwnedBrowser(
          owned as unknown as Pick<BrowserServer, "close" | "kill" | "process">,
          10,
        ),
      ).rejects.toThrow("owned browser stopped");
      expect(owned.kill).toHaveBeenCalledOnce();
      expect(unowned.kill).not.toHaveBeenCalled();
    },
  );
  it("checks the owned native process has exited after graceful shutdown", async () => {
    const owned = {
      close: vi.fn(async () => {}),
      kill: vi.fn(async () => {}),
      process: () => ({ exitCode: 0, signalCode: null }),
    };
    await closeOwnedBrowser(
      owned as unknown as Pick<BrowserServer, "close" | "kill" | "process">,
    );
    expect(owned.kill).not.toHaveBeenCalled();
  });
  it("bounds hung operations", async () => {
    await expect(
      bounded(new Promise(() => {}), 10, "synthetic timeout"),
    ).rejects.toThrow("synthetic timeout");
  });
  it("rejects an unavailable project-local browser", async () => {
    const path = await root();
    await expect(launchPdfBrowser(path)).rejects.toThrow();
  });
  it.each(["navigation", "timeout", "close"])(
    "cleans an isolated context after %s failure",
    async (failure) => {
      const close = vi.fn(async () => {
        if (failure === "close") throw Error("shutdown");
      });
      const page = {
        setDefaultTimeout: vi.fn(),
        on: vi.fn(),
        emulateMedia: vi.fn(),
        goto: vi.fn(async () => {
          if (failure === "timeout") throw Error("timeout");
          return { status: () => 404 };
        }),
      };
      const browser = {
        newContext: async () => ({
          route: vi.fn(),
          newPage: async () => page,
          close,
        }),
      } as unknown as Browser;
      await expect(
        renderPdf(browser, "http://127.0.0.1:1234", input("en-US"), {
          expectedText: [],
          allowedUris: [],
          requiredUris: [],
        }),
      ).rejects.toThrow();
      expect(close).toHaveBeenCalledOnce();
    },
  );
  it("rejects a wrong-locale production view", async () => {
    const page = {
      waitForSelector: async () => {},
      evaluate: async () => ({
        locale: "it-IT",
        fontStatus: "loaded",
        background: "rgb(255, 255, 255)",
        padding: "0px",
      }),
    } as unknown as Page;
    await expect(
      assertPrintPage(page, input("en-US"), {
        expectedText: [],
        allowedUris: [],
        requiredUris: [],
      }),
    ).rejects.toThrow("mismatch");
  });
});

describe("PDF inspection and public evidence", () => {
  async function syntheticPdf(
    options: {
      width?: number;
      height?: number;
      text?: string;
      uri?: string;
    } = {},
  ) {
    const directory = await root();
    const path = join(directory, "synthetic.pdf");
    const program = `
import json, sys
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, ArrayObject, FloatObject, TextStringObject, DecodedStreamObject
r=json.load(sys.stdin)
w=PdfWriter(); p=w.add_blank_page(width=r.get('width',595.276),height=r.get('height',841.89))
font=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')})
p[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):w._add_object(font)})})
s=DecodedStreamObject();s.set_data(('BT /F1 12 Tf 50 750 Td ('+r.get('text','Synthetic portfolio')+') Tj ET').encode('ascii'))
p[NameObject('/Contents')]=w._add_object(s)
if r.get('uri'):
 a=DictionaryObject({NameObject('/Subtype'):NameObject('/Link'),NameObject('/Rect'):ArrayObject([FloatObject(n) for n in [50,700,200,720]]),NameObject('/A'):DictionaryObject({NameObject('/Type'):NameObject('/Action'),NameObject('/S'):NameObject('/URI'),NameObject('/URI'):TextStringObject(r['uri'])})})
 p[NameObject('/Annots')]=ArrayObject([w._add_object(a)])
w.write(r['path'])
`;
    execFileSync("services/knowledge/.venv/bin/python", ["-c", program], {
      input: JSON.stringify({ ...options, path }),
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "test",
        PYTHONDONTWRITEBYTECODE: "1",
      },
    });
    return path;
  }
  it("parses a synthetic A4 PDF and approved link action", async () => {
    const uri = "mailto:public@example.test";
    const result = await inspectPdf(
      process.cwd(),
      await syntheticPdf({ uri }),
      {
        expectedText: ["Synthetic portfolio"],
        allowedUris: [uri],
        requiredUris: [uri],
      },
    );
    expect(result.pageCount).toBe(1);
    expect(result.dimensions[0][0]).toBeCloseTo(595.276, 2);
  });
  it.each([
    { width: 612, height: 792 },
    { width: 841.89, height: 595.276 },
    { uri: "https://unapproved.example.test" },
    { text: "Synthetic portfolio +1 202 555 0149" },
  ])(
    "rejects synthetic dimensions, unapproved links or private contacts: %j",
    async (options) => {
      await expect(
        inspectPdf(process.cwd(), await syntheticPdf(options), {
          expectedText: ["Synthetic portfolio"],
          allowedUris: [],
          requiredUris: [],
        }),
      ).rejects.toThrow("PDF inspection failed");
    },
  );
  it("rejects missing locale content and contact annotations", async () => {
    const path = await syntheticPdf();
    await expect(
      inspectPdf(process.cwd(), path, {
        expectedText: ["Synthetic Italian marker"],
        allowedUris: [],
        requiredUris: [],
      }),
    ).rejects.toThrow();
    await expect(
      inspectPdf(process.cwd(), path, {
        expectedText: [],
        allowedUris: ["mailto:public@example.test"],
        requiredUris: ["mailto:public@example.test"],
      }),
    ).rejects.toThrow();
  });
  it("derives expected public text and contact allowlist from validated input", async () => {
    const cv = parseCv(await readFile("tests/fixtures/cv/valid.md", "utf8"));
    const evidence = pdfEvidence(cv);
    expect(evidence.expectedText).toContain(cv.meta.name);
    expect(evidence.requiredUris).toContain(`mailto:${cv.meta.email}`);
    expect(evidence.allowedUris.some((uri) => uri.startsWith("tel:"))).toBe(
      false,
    );
  });
  it("rejects synthetic private contact input before PDF rendering", async () => {
    const valid = await readFile("tests/fixtures/cv/valid.md", "utf8");
    expect(() => parseCv(valid)).not.toThrow();
    expect(() =>
      parseCv(valid.replace("---\n", '---\nphone: "+1 202 555 0149"\n')),
    ).toThrow();
  });
  it("rejects corrupt PDFs without dumping input text", async () => {
    const path = await root();
    const file = join(path, "corrupt.pdf");
    await writeFile(file, "synthetic secret sentinel");
    await expect(
      inspectPdf(process.cwd(), file, {
        expectedText: [],
        allowedUris: [],
        requiredUris: [],
      }),
    ).rejects.toThrow("PDF inspection failed");
  });
});
