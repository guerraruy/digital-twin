import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CvValidationError, parseCv } from "../../lib/cv/parse.ts";
import { canonicalJson } from "../../lib/cv/normalize.ts";
import { cvDocumentSchema, cvJsonSchema } from "../../lib/cv/schema.ts";

const valid = readFileSync("tests/fixtures/cv/valid.md", "utf8");
function issues(source: string) {
  try {
    parseCv(source);
  } catch (error) {
    expect(error).toBeInstanceOf(CvValidationError);
    return (error as CvValidationError).issues;
  }
  throw new Error("Expected invalid CV to be rejected");
}

describe("canonical CV contract", () => {
  it("extracts metadata, stable sections, skills and complete employment without adding facts", () => {
    const cv = parseCv(valid);
    expect(cvDocumentSchema.safeParse(cv).success).toBe(true);
    expect(cv.sections.map((section) => section.id)).toEqual([
      "summary",
      "skills",
      "skills-example",
      "experience",
      "experience-example",
      "education",
    ]);
    expect(cv.skills[0]).toMatchObject({
      id: "skills-example",
      plainText: "Synthetic skill A, synthetic skill B.",
    });
    expect(cv.experiences[0]).toMatchObject({
      id: "experience-example",
      company: "Synthetic Company",
      role: "Synthetic Role",
      start: "2024-02",
      end: "Present",
      location: "Synthetic location",
    });
    expect(cv.experiences[0].markdown).toContain("#### Example achievements");
    expect(cv.experiences[0].markdown).not.toContain("cv-experience");
    expect(cv.sections[4].markdown).not.toContain("cv-experience");
    expect(cv.experiences[0].plainText).toContain(
      "Synthetic example, not a real achievement.",
    );
    expect(cv.projects).toEqual([]);
  });

  it.each([
    "schemaVersion",
    "name",
    "headline",
    "sourceLocale",
    "updatedAt",
    "links",
    "seo",
  ])("requires metadata %s", (field) => {
    const lines = valid.split("\n");
    const index = lines.findIndex((line) => line.startsWith(`${field}:`));
    let end = index + 1;
    while (/^\s/.test(lines[end] ?? "")) end++;
    lines.splice(index, end - index);
    expect(
      issues(lines.join("\n")).some((issue) => issue.field === `meta.${field}`),
    ).toBe(true);
  });

  it.each([
    ["schemaVersion: 1", "schemaVersion: 2"],
    ["sourceLocale: en-US", "sourceLocale: en-GB"],
    ["updatedAt: 2026-10-19", "updatedAt: 2026-02-30"],
    ["updatedAt: 2026-10-19", "updatedAt: 0000-01-01"],
    ["start: 2024-02", "start: 2024-13"],
    ["end: Present", "end: 2023-12"],
    ["end: Present", "end: present"],
    ["start: 2024-02", "start: February 2024"],
    ["role: Synthetic Role", "role: ''"],
    ["name: Synthetic Candidate", "name: '   '"],
    ["slug: synthetic-candidate", "slug: ../invalid"],
  ])("rejects invalid fields (%s)", (before, after) => {
    const errors = issues(valid.replace(before, after));
    expect(errors[0].line).toBeGreaterThan(1);
    expect(errors[0].field).toMatch(/^(meta|experience)/);
  });

  it("accepts leap-day metadata and closed month periods", () => {
    const cv = parseCv(
      valid
        .replace("2026-10-19", "2024-02-29")
        .replace("end: Present", "end: 2024-02"),
    );
    expect(cv.experiences[0].end).toBe("2024-02");
  });

  it.each([
    ["{#summary}", ""],
    ["{#education}", "{#summary}"],
    ["{#summary}", "{#unknown}"],
    ["{#skills-example}", "{#other-example}"],
    ["{#skills-example}", "{#Skills-Example}"],
    ["### Example group", "##### Example group"],
    ["## Skills", "### Skills"],
  ])(
    "rejects missing, duplicate or structurally invalid identifiers (%s)",
    (before, after) => {
      expect(issues(valid.replace(before, after))[0].field).toMatch(/^heading/);
    },
  );

  it("uses identifiers rather than English display titles", () => {
    expect(parseCv(valid.replace("# Summary", "# Resumo")).sections[0].id).toBe(
      "summary",
    );
  });

  it("preserves optional section prose and extracts project groups without inventing fields", () => {
    const cv = parseCv(
      `${valid}\n## Projects {#projects}\n\n### Synthetic example {#projects-example}\n\nSynthetic project text.\n\n## Certifications {#certifications}\n\nSynthetic certificate text.\n\n## Languages {#languages}\n\nSynthetic language text.\n\n## Contact {#contact}\n\n[Email](mailto:synthetic@example.test)\n`,
    );
    expect(cv.projects[0]).toMatchObject({
      id: "projects-example",
      plainText: "Synthetic project text.",
    });
    expect(cv.sections.at(-1)?.plainText).toBe("Email");
  });

  it("does not interpret code fences as headings", () => {
    const cv = parseCv(`${valid}\n\`\`\`text\n# Fake {#summary}\n\`\`\`\n`);
    expect(cv.sections).toHaveLength(6);
    expect(cv.sections.at(-1)?.markdown).toContain("# Fake {#summary}");
  });

  it.each([
    ["---\nschemaVersion", "schemaVersion"],
    ["schemaVersion: 1", "schemaVersion: ["],
    ["name: Synthetic Candidate", "name: Synthetic Candidate\nname: Duplicate"],
    ["name: Synthetic Candidate", "name: !unknown Synthetic"],
    [
      "name: Synthetic Candidate",
      "name: &identity Synthetic\nheadline: *identity",
    ],
    [
      "# Summary {#summary}",
      "Preamble before sections\n\n# Summary {#summary}",
    ],
  ])(
    "rejects broken/ambiguous frontmatter and unassigned content (%s)",
    (before, after) => {
      expect(issues(valid.replace(before, after))).not.toHaveLength(0);
    },
  );

  it("reports exact employment field lines even with extra blank lines", () => {
    const source = valid
      .replace("```yaml cv-experience", "\n\n```yaml cv-experience")
      .replace("start: 2024-02", "start: 2024-99");
    const error = issues(source).find(
      (issue) => issue.field === "experience.start",
    );
    expect(error?.line).toBe(source.split("\n").indexOf("start: 2024-99") + 1);
  });

  it.each([
    ["```yaml cv-experience", "```yaml"],
    ["role: Synthetic Role\n", ""],
    [
      "Synthetic employment description for testing only.\n\n#### Example achievements\n\n- Synthetic example, not a real achievement.",
      "",
    ],
    [
      "```yaml cv-experience",
      "Prose before employment block.\n\n```yaml cv-experience",
    ],
  ])("rejects incomplete employment entries (%s)", (before, after) => {
    expect(issues(valid.replace(before, after))[0].field).toMatch(
      /^experience/,
    );
  });

  it("rejects multiple blocks and misplaced blocks rather than discarding metadata", () => {
    const block = /```yaml cv-experience[\s\S]*?```/.exec(valid)![0];
    expect(issues(valid.replace(block, `${block}\n\n${block}`))[0].field).toBe(
      "experience",
    );
    expect(issues(`${valid}\n${block}`)[0].field).toBe("experience");
  });

  it("preserves nested sections and separates successive employment entries", () => {
    const source = valid.replace(
      "## Education {#education}",
      "#### Details {#experience-example-details}\n\nSynthetic details.\n\n### Second company {#experience-second}\n\n```yaml cv-experience\ncompany: Second Synthetic Company\nrole: Second Synthetic Role\nstart: 2020-01\nend: 2023-12\n```\n\nSecond synthetic body.\n\n## Education {#education}",
    );
    const cv = parseCv(source);
    expect(cv.experiences.map((entry) => entry.id)).toEqual([
      "experience-example",
      "experience-second",
    ]);
    expect(cv.experiences[0].markdown).toContain("Synthetic details.");
    expect(cv.experiences[0].markdown).not.toContain("Second synthetic body.");
    expect(cv.experiences[1].markdown).toBe("Second synthetic body.");
    expect(
      cv.sections.find((section) => section.id === "experience-example-details")
        ?.plainText,
    ).toBe("Synthetic details.");
  });

  it.each([
    "tel:+1-202-555-0100",
    "javascript:alert(1)",
    "https://wa.me/12025550100",
    "https://user:password@example.test",
    "http://example.test",
    "//example.test",
  ])("rejects unsafe URL %s without echoing it", (url) => {
    const errors = issues(`${valid}\n[Contact](${url})\n`);
    expect(errors[0].field).toBe("markdown.url");
    expect(JSON.stringify(errors)).not.toContain(url);
    expect(
      issues(valid.replace("https://example.test/profile", url))[0].field,
    ).toMatch(/^meta.links/);
  });

  it("rejects duplicate metadata URLs after URL canonicalization", () => {
    const source = valid.replace(
      "links:",
      "siteUrl: https://example.test/profile\nlinks:",
    );
    expect(issues(source)[0].field).toBe("meta.links");
  });

  it.each([
    "phone",
    "mobile",
    "telephone",
    "whatsapp",
    "privateContact",
    "hidden",
  ])(
    "rejects unsupported private metadata %s before normalization",
    (field) => {
      const errors = issues(
        valid.replace("links:", `${field}: '+1-202-555-0100'\nlinks:`),
      );
      expect(JSON.stringify(errors)).not.toContain("+1-202-555-0100");
      expect(errors[0].message).toContain("prohibited");
    },
  );

  it("rejects nested private fields in public objects and employment blocks", () => {
    expect(
      issues(valid.replace("seo:\n", "seo:\n  phone: '+1-202-555-0100'\n"))[0]
        .field,
    ).toBe("meta.seo");
    expect(
      issues(
        valid.replace(
          "company: Synthetic Company",
          "company: Synthetic Company\nphone: '+1-202-555-0100'",
        ),
      )[0].message,
    ).toContain("private-contact");
  });

  it.each([
    "**Mobile:** +1-202-555-0100",
    '```json\n{"phone": "+1-202-555-0100"}\n```',
    "<span hidden>Private information</span>",
  ])("rejects structured private fields and hidden HTML in body", (body) => {
    const errors = issues(`${valid}\n${body}\n`);
    expect(errors[0].field).toBe("markdown");
    expect(JSON.stringify(errors)).not.toContain("+1-202-555-0100");
  });
});

describe("normalization and shared contract", () => {
  it("uses SHA-256 of canonical normalized JSON excluding contentHash, shared with bundle sourceHash", () => {
    const cv = parseCv(valid);
    const { contentHash, ...content } = cv;
    const knownHash = JSON.parse(
      readFileSync("tests/fixtures/cv/hash.json", "utf8"),
    ).contentHash;
    expect(contentHash).toBe(knownHash);
    const sourceHash = createHash("sha256")
      .update(canonicalJson(content), "utf8")
      .digest("hex");
    expect(contentHash).toBe(sourceHash);
    expect(
      JSON.parse(readFileSync("contracts/cv.schema.json", "utf8")),
    ).toEqual(cvJsonSchema());
  });

  it("is stable across YAML key order/comments/quoting, line endings, BOM and Unicode composition", () => {
    const equivalent = valid
      .replace(
        "name: Synthetic Candidate\nheadline: Synthetic testing profile",
        "headline: 'Synthetic testing profile'\n# Synthetic comment\nname: Synthetic Candidate",
      )
      .replace(
        "company: Synthetic Company\nrole: Synthetic Role",
        "role: 'Synthetic Role'\n# Synthetic employment comment\ncompany: Synthetic Company",
      )
      .normalize("NFD")
      .replace(/\n/g, "\r\n");
    expect(parseCv(`\uFEFF${equivalent}`)).toEqual(parseCv(valid));
  });

  it.each([
    ["Synthetic Role", "Different Synthetic Role"],
    ["2024-02", "2024-03"],
    ["Café", "Different synthetic summary"],
    ["skills-example", "skills-another"],
    ["https://example.test/profile", "https://example.test/another"],
    ["education", "certifications"],
  ])(
    "changes hash when canonical facts, IDs or content change (%s)",
    (before, after) => {
      expect(parseCv(valid.replaceAll(before, after)).contentHash).not.toBe(
        parseCv(valid).contentHash,
      );
    },
  );

  it("keeps Markdown hard breaks, formatting and numbered factual text", () => {
    const cv = parseCv(
      valid.replace("Café.", "Café.  \nSecond line with 2024 and 1024."),
    );
    expect(cv.sections[0].markdown).toContain(
      "  \nSecond line with 2024 and 1024.",
    );
  });
});

describe("validation CLI", () => {
  function run(path: string) {
    return spawnSync(
      process.execPath,
      ["--experimental-strip-types", "scripts/validate-cv.ts", path],
      { encoding: "utf8" },
    );
  }
  it("validates synthetic input without creating generation artifacts", () => {
    const result = run("tests/fixtures/cv/valid.md");
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(
      /CV valid: 6 sections; contentHash=[a-f0-9]{64}/,
    );
  });
  it("fails private-input validation without leaking the synthetic value", () => {
    const result = run("tests/fixtures/cv/invalid-private.md");
    expect(result.status).toBe(1);
    const source = readFileSync("tests/fixtures/cv/invalid-private.md", "utf8");
    const line =
      source.split("\n").findIndex((line) => line.startsWith("phone:")) + 1;
    expect(result.stderr).toContain(`CV invalid at line ${line} [meta]`);
    expect(result.stderr).not.toContain("+1-202-555-0100");
    expect(result.stdout).not.toContain("contentHash");
  });
  it("fails missing input without dumping filesystem errors", () => {
    const result = run("tests/fixtures/cv/nonexistent.md");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("unable to read source");
    expect(result.stderr).not.toContain("ENOENT");
  });
});
