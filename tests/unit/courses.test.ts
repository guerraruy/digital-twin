import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCourse } from "../../lib/courses/parse.ts";
import { ContentValidationError } from "../../lib/content/validation.ts";
import {
  courseDocumentSchema,
  courseJsonSchema,
} from "../../lib/courses/schema.ts";

const valid = readFileSync("tests/fixtures/courses/valid.md", "utf8");
const parse = (source: string) => parseCourse(source, "2026-10-19");
const completed = valid
  .replace(
    "learningStatus: planned",
    "learningStatus: completed\ncompletionConfirmed: true\ncompletionEvidence: Synthetic owner confirmation of completion",
  )
  .replace(
    "status: not_started",
    "status: completed\n  completionConfirmed: true\n  completionEvidence: Synthetic module completion confirmation",
  );

function rejects(source: string) {
  expect(() => parse(source)).toThrow(ContentValidationError);
}

describe("course source contract", () => {
  it("extracts distinct syllabus, progress and exercise evidence without inferred completion", () => {
    const course = parse(valid);
    expect(courseDocumentSchema.safeParse(course).success).toBe(true);
    expect(course.meta.learningStatus).toBe("planned");
    expect(course.sections.map((section) => section.id)).toEqual([
      "overview",
      "syllabus",
      "module-example",
      "progress",
      "exercises",
      "notes",
    ]);
    expect(course.modules[0].progress).toEqual({
      moduleId: "module-example",
      status: "not_started",
      startedAt: null,
      completedAt: null,
    });
    expect(course.exercises).toEqual([]);
  });
  it("provides a copyable English template without publication authority", () => {
    const template = parse(
      readFileSync("content/courses/_template.md", "utf8"),
    );
    expect(template.meta.learningStatus).toBe("planned");
    expect(template.meta).not.toHaveProperty("approved");
    expect(template.exercises).toEqual([]);
  });
  it("preserves unknown dates on confirmed completion without inventing dates or certificates", () => {
    const course = parse(completed);
    expect(course.meta.completedAt).toBeNull();
    expect(course.modules[0].progress.completedAt).toBeNull();
    expect(course.meta.certificateUrl).toBeNull();
    expect(
      parse(completed.replaceAll("completedAt: null\n", "")).meta.completedAt,
    ).toBeUndefined();
  });
  it("accepts coherent supplied completion dates and an authorized certificate link", () => {
    const course = parse(
      completed
        .replaceAll("startedAt: null", "startedAt: 2024-02-28")
        .replaceAll("completedAt: null", "completedAt: 2024-02-29")
        .replace(
          "certificateUrl: null",
          "certificateUrl: https://example.test/certificate",
        ),
    );
    expect(course.meta.completedAt).toBe("2024-02-29");
  });
  it.each([
    ["schemaVersion: 1", "schemaVersion: 2"],
    ["sourceType: course", "sourceType: github"],
    ["slug: synthetic-course", "slug: ../private"],
    ["id: course-synthetic", "id: Course-Synthetic"],
    ["provider: Udemy", "provider: Another"],
    ["sourceLocale: en-US", "sourceLocale: en-GB"],
    ["learningStatus: planned", "learningStatus: approved"],
    ["status: not_started", "status: approved"],
    ["startedAt: null", "startedAt: 2026-02-30"],
    ["startedAt: null", "startedAt: 0000-01-01"],
    ["startedAt: null", "startedAt: 2027-01-01"],
    ["title: Synthetic course fixture", "title: ''"],
    ["instructor: Synthetic instructor\n", ""],
    ["title: Synthetic course fixture", "title: One\ntitle: Two"],
    ["title: Synthetic course fixture", "title: !unknown Example"],
    [
      "title: Synthetic course fixture",
      "title: &example Example\ninstructor: *example",
    ],
    ["{#module-example}", "{#Module-Example}"],
    ["{#module-example}", ""],
    ["{#notes}", "{#overview}"],
    ["### Replace", "#### Replace"],
    ["# Overview", "## Overview"],
    ["{#syllabus}", "{#unknown}"],
    ["moduleId: module-example", "moduleId: missing-module"],
    ["status: not_started", "status: completed"],
    ["learningStatus: planned", "learningStatus: completed"],
    [
      "certificateUrl: null",
      "certificateUrl: https://example.test/certificate",
    ],
  ])("rejects invalid metadata, hierarchy or progress (%s)", (before, after) =>
    rejects(valid.replace(before, after)),
  );

  it.each([
    "approved: true",
    "status: approved",
    "publicationStatus: approved",
    "phone: '+1-202-555-0100'",
    "privateContact: {mobile: '+1-202-555-0100'}",
  ])("rejects redundant approval/private metadata: %s", (field) => {
    const source = valid.replace(
      "schemaVersion: 1",
      `schemaVersion: 1\n${field}`,
    );
    rejects(source);
    try {
      parse(source);
    } catch (error) {
      expect(
        JSON.stringify((error as ContentValidationError).issues),
      ).not.toContain("+1-202-555-0100");
    }
  });
  it.each([
    "javascript:alert(1)",
    "tel:+1-202-555-0100",
    "https://wa.me/12025550100",
    "https://user:secret@www.udemy.com/course/example/",
    "https://udemy.com.evil.test/course/example/",
    "https://www.udemy.com/",
    "not-a-url",
  ])("rejects invalid course URL %s with controlled validation errors", (url) =>
    rejects(
      valid.replace("https://www.udemy.com/course/synthetic-fixture/", url),
    ),
  );
  it.each([
    "<span hidden>Example</span>",
    "**Mobile:** +1-202-555-0100",
    "[Contact](tel:+1-202-555-0100)",
    "[Unsafe](javascript:alert)",
  ])("rejects unsafe body content", (body) => rejects(`${valid}\n${body}`));
  it("accepts explicit stable module IDs and ignores fenced heading examples", () => {
    const course = parse(
      valid
        .replaceAll("module-example", "foundations")
        .replace(
          "- Replace with short factual",
          "```text\n### Fake {#fake}\n```\n\n- Replace with short factual",
        ),
    );
    expect(course.modules.map((module) => module.id)).toEqual(["foundations"]);
  });
  it("requires exact progress coverage without duplicate/unknown modules or hidden anchors", () => {
    rejects(
      valid.replace(
        "  status: not_started",
        "  status: not_started\n- moduleId: module-example\n  status: not_started",
      ),
    );
    rejects(
      valid.replace(
        "## Progress",
        "### Second {#module-second}\n\nSecond synthetic syllabus.\n\n## Progress",
      ),
    );
    rejects(`${valid}\n> ### Hidden {#hidden}`);
    rejects(valid.replace("```yaml course-progress", "```yaml"));
  });
  it("rejects unconfirmed, unsupported, contradictory and impossible completion", () => {
    rejects(
      completed.replaceAll(
        "completionConfirmed: true",
        "completionConfirmed: false",
      ),
    );
    rejects(
      completed.replace(
        "completionEvidence: Synthetic owner confirmation of completion",
        "",
      ),
    );
    rejects(completed.replace("status: completed", "status: in_progress"));
    rejects(
      completed
        .replaceAll("startedAt: null", "startedAt: 2026-10-10")
        .replaceAll("completedAt: null", "completedAt: 2026-10-09"),
    );
    rejects(
      completed.replaceAll("completedAt: null", "completedAt: 2026-10-20"),
    );
    rejects(valid.replace("  status: not_started", "  status: in_progress"));
  });
  it("keeps completed exercises separate from module completion and validates their references", () => {
    const exercise =
      "- id: exercise-synthetic\n  moduleId: module-example\n  description: Actually completed synthetic exercise\n  completionConfirmed: true\n  completedAt: null\n  evidenceUrl: https://example.test/evidence";
    const source = completed.replace("[]", exercise);
    const course = parse(source);
    expect(course.exercises[0].moduleId).toBe(course.modules[0].id);
    rejects(
      source.replace(
        "completionConfirmed: true\n  completedAt",
        "completionConfirmed: false\n  completedAt",
      ),
    );
    rejects(
      source.replace(
        "description: Actually completed",
        "phone: '+1-202-555-0100'\n  description: Actually completed",
      ),
    );
    rejects(
      source.replace(
        "evidenceUrl: https://example.test/evidence",
        "evidenceUrl: tel:+1-202-555-0100",
      ),
    );
    rejects(
      source.replace(
        "id: exercise-synthetic\n  moduleId: module-example",
        "id: exercise-synthetic\n  moduleId: nonexistent",
      ),
    );
    rejects(
      source
        .replace("[]", exercise)
        .replace(
          "  completedAt: null\n  evidenceUrl",
          "  completedAt: 2027-01-01\n  evidenceUrl",
        ),
    );
    rejects(valid.replace("[]", exercise));
    rejects(source.replace(exercise, `${exercise}\n${exercise}`));
  });
  it("preserves multiple module order and accepts localized titles without changing identity", () => {
    const source = valid
      .replace(
        "## Progress",
        "### Second synthetic module {#module-second}\n\nSynthetic topics.\n\n## Progress",
      )
      .replace(
        "  status: not_started",
        "  status: not_started\n- moduleId: module-second\n  status: not_started",
      )
      .replace("# Overview", "# Visão geral");
    expect(parse(source).modules.map((item) => item.id)).toEqual([
      "module-example",
      "module-second",
    ]);
  });
  it("rejects module dates outside the known course interval", () => {
    const source = completed
      .replace("startedAt: null", "startedAt: 2026-10-01")
      .replace("completedAt: null", "completedAt: 2026-10-10");
    rejects(source.replace("  startedAt: null", "  startedAt: 2026-09-30"));
    rejects(source.replace("  completedAt: null", "  completedAt: 2026-10-11"));
  });
  it("normalizes BOM, Unicode and line endings and preserves source ordering", () => {
    expect(
      parse(`\uFEFF${valid.normalize("NFD").replaceAll("\n", "\r\n")}`),
    ).toEqual(parse(valid));
  });
  it("reports one-based field lines without quoting rejected input", () => {
    const source = valid.replace(
      "learningStatus: planned",
      "learningStatus: unknown-secret",
    );
    try {
      parse(source);
      throw new Error("Expected rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(ContentValidationError);
      expect((error as ContentValidationError).issues[0].line).toBe(
        source.split("\n").indexOf("learningStatus: unknown-secret") + 1,
      );
      expect(
        JSON.stringify((error as ContentValidationError).issues),
      ).not.toContain("unknown-secret");
    }
  });
  it("keeps generated JSON Schema current", () => {
    expect(
      JSON.parse(readFileSync("contracts/course.schema.json", "utf8")),
    ).toEqual(courseJsonSchema());
  });
});
