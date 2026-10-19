import {
  readFile,
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { parseCv } from "../../lib/cv/parse.ts";
import { canonicalJson, normalizeCv } from "../../lib/cv/normalize.ts";
import {
  bundleTranslationHash,
  editBundle,
  generateBundle,
  localizeContent,
  sourceFields,
  translationDigest,
  validateBundle,
} from "../../lib/cv/localize.ts";
import {
  translationBundleSchema,
  translationJsonSchema,
  type TranslationBundle,
} from "../../lib/cv/translation-schema.ts";
import { translationReview } from "../../lib/cv/translation-review.ts";
import { readBundle, writeBundles } from "../../lib/cv/translation-files.ts";

const source = await readFile(
  new URL("../fixtures/cv/valid.md", import.meta.url),
  "utf8",
);
const cv = parseCv(source);
const scratch: string[] = [];
afterEach(async () => {
  await Promise.all(
    scratch.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  );
});

// Synthetic review records only, never used by real bundles or owner evidence.
function reviewed(bundle = generateBundle(cv, "pt-BR")): TranslationBundle {
  const result = structuredClone(bundle);
  for (const field of Object.values(result.fields)) {
    field.status = "reviewed";
    field.review = {
      sourceTextHash: field.sourceTextHash,
      textHash: translationDigest(field.text),
      evidence: "synthetic-test-only",
    };
  }
  result.approval = {
    reviewer: "owner",
    sourceHash: result.sourceHash,
    translationHash: result.translationHash,
    evidence: "synthetic-test-only",
  };
  return result;
}
function refresh(bundle: TranslationBundle) {
  bundle.content = localizeContent(cv, bundle.fields);
  bundle.translationHash = bundleTranslationHash(bundle);
  return bundle;
}

describe("translation generation and canonical contract", () => {
  it("deterministically copies canonical content without a translation approval claim", () => {
    const a = generateBundle(cv, "en-US");
    expect(a).toEqual(generateBundle(cv, "en-US", a));
    expect(a.sourceHash).toBe(cv.contentHash);
    expect(normalizeCv(a.content)).toEqual(cv);
    expect(a.approval).toBeNull();
    expect(a.translator.method).toBe("canonical-copy");
    expect(validateBundle(cv, a)).toEqual(a);
  });

  it("uses stable section and URL-derived keys independent of array ordering", () => {
    const reordered = structuredClone(cv);
    reordered.sections.reverse();
    reordered.meta.links.reverse();
    expect(sourceFields(reordered)).toEqual(sourceFields(cv));
    expect(Object.keys(sourceFields(cv))).toContain("experience-example.role");
    expect(Object.keys(sourceFields(cv))).toContain(
      `link-${translationDigest(cv.meta.links[0].url)}.label`,
    );
  });

  it("preserves canonical whitespace rather than trimming source fields", () => {
    const document = parseCv(source.replace("Café.", "Café.  "));
    expect(normalizeCv(generateBundle(document, "en-US").content)).toEqual(
      document,
    );
  });

  it("prepares complete untranslated seeds as drafts and never self-approves", () => {
    const bundle = generateBundle(cv, "it-IT");
    expect(Object.keys(bundle.fields)).toEqual(Object.keys(sourceFields(cv)));
    expect(
      Object.values(bundle.fields).every(
        (field) => field.status === "needs-review" && field.review === null,
      ),
    ).toBe(true);
    expect(validateBundle(cv, bundle, false)).toEqual(bundle);
    expect(() => validateBundle(cv, bundle)).toThrow("owner review");
  });

  it("synchronization retains reviewed unchanged fields and resets changed fields", () => {
    const old = reviewed();
    const changed = parseCv(source.replace("Café.", "Café revised."));
    const bundle = generateBundle(changed, "pt-BR", old);
    expect(bundle.fields["summary.body"].status).toBe("needs-review");
    expect(bundle.fields["summary.body"].review).toBeNull();
    expect(bundle.fields["summary.body"].text).toContain("revised");
    expect(bundle.fields["experience-example.role"]).toEqual(
      old.fields["experience-example.role"],
    );
    expect(bundle.approval).toBeNull();
    expect(() => validateBundle(changed, bundle)).toThrow("owner review");
  });

  it("invalidates whole-document approval even for protected metadata changes", () => {
    const old = reviewed();
    const changed = parseCv(
      source.replace("synthetic@example.test", "updated@example.test"),
    );
    const next = generateBundle(changed, "pt-BR", old);
    expect(next.fields).toEqual(old.fields);
    expect(next.approval).toBeNull();
    expect(next.content.meta.email).toBe("updated@example.test");
    expect(() => validateBundle(changed, next)).toThrow("approval evidence");
  });

  it("adds new fields as drafts, removes obsolete fields and preserves source order", () => {
    const old = reviewed();
    const changed = parseCv(
      source.replace(
        "## Education {#education}\n\nSynthetic education text.",
        "## Languages {#languages}\n\n- Synthetic proficiency.",
      ),
    );
    const next = generateBundle(changed, "pt-BR", old);
    expect(next.fields["education.body"]).toBeUndefined();
    expect(next.fields["languages.body"].status).toBe("needs-review");
    expect(next.content.sections.map((item) => item.id)).toEqual(
      changed.sections.map((item) => item.id),
    );
    expect(next.content.sections.map((item) => item.order)).toEqual(
      changed.sections.map((item) => item.order),
    );
  });

  it("preserves idempotent reviewed bundles without fabricating new evidence", () => {
    const old = reviewed();
    expect(generateBundle(cv, "pt-BR", old)).toEqual(old);
    expect(validateBundle(cv, old)).toEqual(old);
  });

  it("edits only known target fields and clears exact revision approvals", () => {
    const old = reviewed();
    const next = editBundle(cv, old, { "summary.title": "Resumo" });
    expect(next.fields["summary.title"].status).toBe("needs-review");
    expect(next.fields["summary.title"].review).toBeNull();
    expect(next.approval).toBeNull();
    expect(next.translationHash).not.toBe(old.translationHash);
    expect(next.content.sections[0].title).toBe("Resumo");
    expect(editBundle(cv, old, {})).toEqual(old);
    expect(() => editBundle(cv, old, { "unknown.title": "Bad" })).toThrow(
      "Unknown translation field",
    );
    expect(() => editBundle(cv, generateBundle(cv, "en-US"), {})).toThrow(
      "not an editable translation",
    );
  });
});

describe("translation release validation boundaries", () => {
  it.each(["missing", "extra"])("rejects %s fields", (kind) => {
    const bundle = reviewed();
    if (kind === "missing") delete bundle.fields["summary.body"];
    else bundle.fields["invented.body"] = bundle.fields["summary.body"];
    expect(() => validateBundle(cv, bundle)).toThrow("Missing or extra");
  });

  it.each(["sourceHash", "sourceTextHash"])("rejects stale %s", (kind) => {
    const bundle = reviewed();
    if (kind === "sourceHash") bundle.sourceHash = "0".repeat(64);
    else bundle.fields["summary.body"].sourceTextHash = "0".repeat(64);
    expect(() => validateBundle(cv, bundle)).toThrow(/Stale/);
  });

  it("rejects recomputed text changes with old field review stamps", () => {
    const bundle = reviewed();
    bundle.fields["summary.title"].text = "Resumo";
    refresh(bundle);
    expect(() => validateBundle(cv, bundle)).toThrow("Field review");
  });

  it("rejects text/content fingerprint tampering even in draft mode", () => {
    const bundle = generateBundle(cv, "pt-BR");
    bundle.fields["summary.title"].text = "Resumo";
    bundle.content = localizeContent(cv, bundle.fields);
    expect(() => validateBundle(cv, bundle, false)).toThrow("fingerprint");
    expect(() => generateBundle(cv, "pt-BR", bundle)).toThrow("fingerprint");
  });

  it.each(["source", "translation", "missing"])(
    "rejects %s owner approval",
    (kind) => {
      const bundle = reviewed();
      if (kind === "missing") bundle.approval = null;
      else if (kind === "source") bundle.approval!.sourceHash = "0".repeat(64);
      else bundle.approval!.translationHash = "0".repeat(64);
      expect(() => validateBundle(cv, bundle)).toThrow(/approval/);
    },
  );

  it.each(["missing", "text", "source", "blank-evidence"])(
    "rejects %s field review evidence",
    (kind) => {
      const bundle = reviewed();
      const field = bundle.fields["summary.title"];
      if (kind === "missing") field.review = null;
      else if (kind === "text") field.review!.textHash = "0".repeat(64);
      else if (kind === "source") field.review!.sourceTextHash = "0".repeat(64);
      else field.review!.evidence = " ";
      expect(() => validateBundle(cv, bundle)).toThrow();
    },
  );

  it("does not accept an approval on needs-review fields", () => {
    const bundle = reviewed();
    bundle.fields["summary.title"].status = "needs-review";
    expect(() => validateBundle(cv, bundle)).toThrow("must not claim review");
  });

  it.each(["dates", "email", "company", "identifiers", "ordering"])(
    "rejects protected %s changes even with recomputed bundle hashes",
    (kind) => {
      const bundle = generateBundle(cv, "pt-BR");
      if (kind === "dates") bundle.content.experiences[0].end = "2025-12";
      if (kind === "email") bundle.content.meta.email = "other@example.test";
      if (kind === "company")
        bundle.content.experiences[0].company = "Other Company";
      if (kind === "identifiers") bundle.content.sections[0].id = "other-id";
      if (kind === "ordering") bundle.content.sections.reverse();
      bundle.translationHash = bundleTranslationHash(bundle);
      expect(() => validateBundle(cv, bundle, false)).toThrow(
        "protected canonical facts",
      );
      expect(() => generateBundle(cv, "pt-BR", bundle)).toThrow(
        "protected canonical facts",
      );
    },
  );

  it.each([
    ["Synthetic Candidate added", "Protected name"],
    ["Added React expertise", "Protected name"],
    ["Added 100 achievements", "numeric values"],
    ["Added https://example.test/new", "contact or URL"],
    ["<script>bad()</script>", "Unsafe translated Markdown"],
    ["[unsafe](tel:+12025550100)", "numeric values"],
    ["Call +1 (202) 555-0100", "numeric values"],
    ["- Changed into a list", "Markdown structure"],
  ])("rejects unsafe/protected text without leaking it: %s", (text, error) => {
    expect(() =>
      editBundle(cv, generateBundle(cv, "pt-BR"), { "summary.title": text }),
    ).toThrow(error);
  });

  it("protects source numbers, code and Markdown destinations without locking prose", () => {
    const document = parseCv(
      source.replace(
        "Café.",
        "Café. React with 10+ years. [Profile](https://example.test/profile). `stable-code`.",
      ),
    );
    const bundle = generateBundle(document, "pt-BR");
    const original = bundle.fields["summary.body"].text;
    for (const changed of [
      original.replace("React", "Vue"),
      original.replace("10+", "11+"),
      original.replace("stable-code", "new-code"),
      original.replace("/profile)", "/new)"),
    ])
      expect(() =>
        editBundle(document, bundle, { "summary.body": changed }),
      ).toThrow();
    expect(
      editBundle(document, bundle, {
        "summary.body": original.replace("Café.", "Texto."),
      }).fields["summary.body"].text,
    ).toContain("Texto");
  });

  it("strict schemas reject additional private fields, unsupported locales and empty text", () => {
    const base = generateBundle(cv, "pt-BR");
    for (const invalid of [
      { ...base, phone: "synthetic" },
      { ...base, locale: "fr-FR" },
      {
        ...base,
        fields: {
          ...base.fields,
          "summary.title": { ...base.fields["summary.title"], text: "" },
        },
      },
    ])
      expect(translationBundleSchema.safeParse(invalid).success).toBe(false);
  });

  it("requires assistant draft prompt provenance and preserves technology order", () => {
    const bundle = generateBundle(cv, "pt-BR");
    bundle.translator = {
      method: "assistant-draft",
      version: "synthetic-test",
    };
    bundle.translationHash = bundleTranslationHash(bundle);
    expect(() => validateBundle(cv, bundle, false)).toThrow("prompt version");
    const document = parseCv(source.replace("Café.", "React, TypeScript."));
    expect(() =>
      editBundle(document, generateBundle(document, "pt-BR"), {
        "summary.body": sourceFields(document)["summary.body"].replace(
          "React, TypeScript",
          "TypeScript, React",
        ),
      }),
    ).toThrow("technology order");
  });

  it("generated JSON schema matches the versioned contract", async () => {
    expect(
      JSON.parse(
        await readFile("contracts/cv-translation.schema.json", "utf8"),
      ),
    ).toEqual(translationJsonSchema());
  });

  it("English cannot gain translated prose or pretend to have owner translation approval", () => {
    const bundle = generateBundle(cv, "en-US");
    bundle.fields["summary.title"].text = "Resumo";
    expect(() => validateBundle(cv, refresh(bundle))).toThrow(
      "exact deterministic",
    );
  });

  it("readable review copies contain contacts, structured employment, body and SEO", () => {
    const text = translationReview(generateBundle(cv, "pt-BR"));
    expect(text).toContain("DRAFT");
    expect(text).toContain(cv.meta.email);
    expect(text).toContain("2024-02 — Present");
    expect(text).toContain(cv.meta.seo.description);
    expect(text).toContain("##### Example achievements");
    expect(text).not.toContain("cv-experience");
  });
});

async function fixtureProject() {
  const root = await mkdtemp(join(tmpdir(), "digital-twin-translations-"));
  scratch.push(root);
  await mkdir(join(root, "content/generated"), { recursive: true });
  await writeFile(join(root, "content/cv.md"), source);
  await writeFile(
    join(root, "content/sources.yaml"),
    "sources:\n  - id: canonical-cv\n    source_type: cv\n    path: content/cv.md\n    visibility: public\n    status: approved\n",
  );
  return root;
}
function cli(script: string, root: string, args: string[] = []) {
  return spawnSync(
    process.execPath,
    ["--experimental-strip-types", resolve(`scripts/${script}.ts`), ...args],
    { cwd: root, encoding: "utf8", timeout: 10000 },
  );
}

describe("offline translation CLI integration", () => {
  it("denies unsupported runtime locales before reading or writing paths", async () => {
    const invalid = "../../invalid" as TranslationBundle["locale"];
    await expect(readBundle(invalid)).rejects.toThrow("Unsupported CV locale");
    await expect(
      writeBundles([{ ...generateBundle(cv, "pt-BR"), locale: invalid }]),
    ).rejects.toThrow("Unsupported CV locale");
  });

  it("refuses symlinked generated inputs without modifying the canonical source", async () => {
    const root = await fixtureProject();
    await symlink(
      join(root, "content/cv.md"),
      join(root, "content/generated/cv.en-US.json"),
    );
    expect(cli("translate-cv", root).status).toBe(1);
    expect(await readFile(join(root, "content/cv.md"), "utf8")).toBe(source);
  });

  it("generates idempotently, accepts draft structure and denies production including missing files", async () => {
    const root = await fixtureProject();
    expect(cli("validate-translations", root).status).toBe(1);
    expect(cli("translate-cv", root).status).toBe(0);
    const path = join(root, "content/generated/cv.en-US.json");
    const initial = await readFile(path, "utf8");
    expect(cli("translate-cv", root).status).toBe(0);
    expect(await readFile(path, "utf8")).toBe(initial);
    expect(cli("validate-translations", root, ["--draft"]).status).toBe(0);
    const production = cli("validate-translations", root);
    expect(production.status).toBe(1);
    expect(production.stderr).toContain("owner review");
    for (const locale of ["pt-BR", "it-IT"] as const)
      await writeFile(
        join(root, `content/generated/cv.${locale}.json`),
        JSON.stringify(reviewed(generateBundle(cv, locale))),
      );
    expect(cli("validate-translations", root).status).toBe(0);
  }, 20000);

  it("requires manifest approval; errors do not expose private data or overwrite existing bundles", async () => {
    const root = await fixtureProject();
    expect(cli("translate-cv", root).status).toBe(0);
    const path = join(root, "content/generated/cv.en-US.json");
    const before = await readFile(path, "utf8");
    const editPath = join(root, "edits.json");
    await writeFile(
      editPath,
      JSON.stringify({
        locale: "pt-BR",
        fields: { "summary.title": "Call +1 (202) 555-0100" },
      }),
    );
    const invalid = cli("translate-cv", root, ["--edits", editPath]);
    expect(invalid.status).toBe(1);
    expect(invalid.stderr).not.toContain("555");
    expect(await readFile(path, "utf8")).toBe(before);
    await writeFile(
      join(root, "content/sources.yaml"),
      (await readFile(join(root, "content/sources.yaml"), "utf8")).replace(
        "approved",
        "draft",
      ),
    );
    expect(cli("translate-cv", root).status).toBe(1);
    expect(cli("validate-translations", root, ["--draft"]).status).toBe(1);
  }, 15000);

  it("rejects filename/locale mismatches and stale bundles in production CLI", async () => {
    const root = await fixtureProject();
    expect(cli("translate-cv", root).status).toBe(0);
    await writeFile(
      join(root, "content/generated/cv.pt-BR.json"),
      JSON.stringify(reviewed(generateBundle(cv, "it-IT"))),
    );
    expect(cli("validate-translations", root, ["--draft"]).status).toBe(1);
    await writeFile(
      join(root, "content/cv.md"),
      source.replace("Café.", "Changed source."),
    );
    expect(cli("validate-translations", root, ["--draft"]).status).toBe(1);
  }, 15000);

  it("matches canonical serialization independent of object key insertion order", () => {
    expect(translationDigest({ a: "Café", b: [1, 2] })).toBe(
      translationDigest({ b: [1, 2], a: "Cafe\u0301" }),
    );
    expect(canonicalJson({ a: "x" })).toBe('{"a":"x"}');
  });
});
