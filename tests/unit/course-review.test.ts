import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { currentPdfBundles } from "../../lib/cv/pdf-current.ts";
import { pdfInputHash } from "../../lib/cv/pdf.ts";
import { cvPrintTemplateVersion } from "../../lib/cv/print-template.ts";
import { profilePhotoPath } from "../../lib/cv/profile-photo.ts";
import { approvedCv, readAllBundles } from "../../lib/cv/translation-files.ts";
import { parseManifest } from "../../lib/rag/manifest.ts";
import {
  baselineCoursePaths,
  coursePath,
  courseReviewSettings,
  defaultCourseManifest,
  prepareCourseCandidate,
} from "../../scripts/course-review/candidate.ts";
import {
  emptyDecisions,
  validateDecisions,
} from "../../scripts/cv-review/candidate.ts";

const slug = "synthetic-course";
const path = coursePath(slug);
const originalManifest = await readFile("content/sources.yaml", "utf8");
const originalCourse = parseManifest(originalManifest).sources.find(
  (entry) => entry.source_type === "course",
)!;
const fixture = await readFile("tests/fixtures/courses/valid.md", "utf8");
const draftManifest = defaultCourseManifest(originalManifest, path, {
  id: "course-synthetic",
});
const simulatedPublicManifest = draftManifest.replace(
  "visibility: private\n    status: draft",
  "visibility: public\n    status: approved",
);
const baseline = {
  cv: await readFile("content/cv.md", "utf8"),
  beforeManifest: originalManifest,
  beforeCourses: Object.fromEntries(
    await Promise.all(
      baselineCoursePaths(originalManifest, slug).map(async (path) => [
        path,
        await readFile(path, "utf8"),
      ]),
    ),
  ),
};
const settings = courseReviewSettings.parse({
  slug,
  synthetic: true,
  summary: "Synthetic review fixture",
  remove: false,
  printTemplateVersion: cvPrintTemplateVersion(await approvedCv()),
  bundles: Object.fromEntries(
    (await readAllBundles()).map(({ locale, input }) => [locale, input]),
  ),
});
const presentation = {
  "components/courses/CoursePages.tsx": "presentation fixture",
  [profilePhotoPath]: "portrait fixture",
};
const draft = { ...baseline, manifest: draftManifest, course: fixture };

describe("private course review", () => {
  it("binds a draft addition without granting approval or changing any CV PDF fingerprint", async () => {
    const candidate = prepareCourseCandidate(settings, draft, presentation);
    const pdfs = await currentPdfBundles(process.cwd());
    expect(candidate.proposedEntry).toMatchObject({
      visibility: "private",
      status: "draft",
    });
    expect(candidate.courses.some(({ meta }) => meta.slug === slug)).toBe(true);
    expect(candidate.content.cvPdfFingerprints).toEqual(
      Object.fromEntries(
        pdfs.map(({ input }) => [input.locale, pdfInputHash(input)]),
      ),
    );
    expect(candidate.corpusImpact).toContain("Corpus inputs are unchanged");
    expect(validateDecisions(candidate, emptyDecisions)).toEqual(
      emptyDecisions,
    );
    expect(() =>
      validateDecisions(candidate, {
        ...emptyDecisions,
        editorialApproval: {
          candidateId: candidate.id,
          evidence: "synthetic fixture only",
        },
      }),
    ).toThrow("synthetic reviews");
  });

  it("updates a module status while preserving the original syllabus, identities and exercises", () => {
    const before = fixture
      .replace("learningStatus: planned", "learningStatus: in_progress")
      .replace("status: not_started", "status: in_progress");
    const course = before.replace(
      "status: in_progress",
      "status: completed\n  completionConfirmed: true\n  completionEvidence: Synthetic module completion fixture",
    );
    const inputs = {
      ...baseline,
      beforeManifest: simulatedPublicManifest,
      manifest: simulatedPublicManifest,
      beforeCourses: { ...baseline.beforeCourses, [path]: before },
      course,
    };
    const reviewed = prepareCourseCandidate(settings, inputs, presentation);
    expect(reviewed.after?.meta).toEqual(reviewed.before?.meta);
    expect(
      reviewed.after?.modules.map((module) => ({
        ...module,
        progress: undefined,
      })),
    ).toEqual(
      reviewed.before?.modules.map((module) => ({
        ...module,
        progress: undefined,
      })),
    );
    expect(reviewed.before?.modules[0].progress.status).toBe("in_progress");
    expect(reviewed.after?.modules[0].progress).toMatchObject({
      status: "completed",
      completedAt: null,
    });
    expect(reviewed.after?.exercises).toEqual(reviewed.before?.exercises);
    expect(() =>
      prepareCourseCandidate(
        settings,
        {
          ...inputs,
          course: course.replaceAll("module-example", "module-renamed"),
        },
        presentation,
      ),
    ).toThrow("existing module anchors");
  });

  it("excludes a removed or revoked course from the candidate listing", () => {
    const settingsForRemoval = {
      ...settings,
      slug: originalCourse.path.split("/").at(-1)!.slice(0, -3),
      remove: true,
    };
    const manifests = [
      defaultCourseManifest(originalManifest, originalCourse.path, null),
      JSON.stringify({
        sources: parseManifest(originalManifest).sources.map((entry) =>
          entry.id === originalCourse.id
            ? { ...entry, status: "revoked" }
            : entry,
        ),
      }),
    ];
    for (const manifest of manifests) {
      const candidate = prepareCourseCandidate(
        settingsForRemoval,
        { ...baseline, manifest, course: null },
        presentation,
      );
      expect(candidate.after).toBeUndefined();
      expect(candidate.courses.map(({ meta }) => meta.id)).not.toContain(
        originalCourse.id,
      );
      expect(candidate.corpusImpact).toContain("leave a future corpus");
    }
  });

  it("invalidates stale decisions after source, manifest or presentation changes", () => {
    // This in-memory decision fixture exercises the real decision path without
    // writing an owner decision or using it for a synthetic review workspace.
    const decisionPath = { ...settings, synthetic: false };
    const candidate = prepareCourseCandidate(decisionPath, draft, presentation);
    const decisions = {
      ...emptyDecisions,
      editorialApproval: {
        candidateId: candidate.id,
        evidence: "in-memory test fixture only",
      },
    };
    expect(validateDecisions(candidate, decisions)).toEqual(decisions);
    expect(() =>
      validateDecisions(candidate, {
        ...emptyDecisions,
        releaseAuthorization: decisions.editorialApproval,
      }),
    ).toThrow("must accompany");
    const modified = [
      prepareCourseCandidate(
        decisionPath,
        {
          ...draft,
          course: fixture.replace(
            "Authoring example only.",
            "New example wording.",
          ),
        },
        presentation,
      ),
      prepareCourseCandidate(
        decisionPath,
        { ...draft, manifest: simulatedPublicManifest },
        presentation,
      ),
      prepareCourseCandidate(decisionPath, draft, {
        "components/courses/CoursePages.tsx": "different presentation",
      }),
    ];
    for (const changed of modified)
      expect(() => validateDecisions(changed, decisions)).toThrow("stale");
  });

  it("rejects private contact details and unrelated manifest changes", () => {
    expect(() =>
      prepareCourseCandidate(
        settings,
        { ...draft, course: fixture + "\nCall +1 202 555 0148.\n" },
        presentation,
      ),
    ).toThrow("Private contact information");
    expect(() =>
      prepareCourseCandidate(
        settings,
        {
          ...draft,
          manifest: draftManifest.replace(
            "status: approved",
            "status: revoked",
          ),
        },
        presentation,
      ),
    ).toThrow("Only the selected course");
  });
});
