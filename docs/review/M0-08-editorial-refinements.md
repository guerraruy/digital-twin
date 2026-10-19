# M0-08 approved editorial refinements

Status: **Exact canonical revision explicitly approved/applied; M0-08 Done.**
The owner's final visual/editorial approval resolves the final-confirmation
checkpoint. Fresh Italian Learning progress checks and all completion checks pass.
[Final verification](../verification/M0-08.md) records the actual closure evidence.
Historical proposal and queued-work sections below are preserved and superseded
by this final approval. No additional editorial revision was made at completion.

## Content ownership and specification interpretation

| Affected output                                                          | Actual authority                                                                                               | Proposed treatment                                                                                                                                      |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Completion sentence including “as confirmed by the owner” and 33.5 hours | Canonical `content/courses/ai-engineer-core-track-llm-engineering.md`, Overview paragraph 2                    | Apply the exact source revision below only after owner approval; no render-time substitution.                                                           |
| “Coursework completion is recorded separately…”                          | Same canonical Overview, paragraph 3                                                                           | Propose removing this paragraph in the same reviewed revision, retaining one concise UI clarification in Learning progress. No component filtering.     |
| Course date, provider, instructors, certificate URL                      | Canonical frontmatter, validated by `parseCourse` into `meta`; `CourseFacts` and external links consume it     | Preserve all metadata and existing hero behavior. Certificate hours remain editorial prose, not a duplicated React fact.                                |
| Course/module statuses and module totals                                 | Canonical frontmatter/progress YAML, parsed into `meta.learningStatus` and `modules[].progress.status`         | Count completed entries and total modules from validated structured data; never infer practice or proficiency.                                          |
| Verbose Learning progress explanation                                    | `Courses.progressNote` in the three `messages/*.json` files, rendered by `CourseDetail`                        | Replace with a short localized UI clarification after the source checkpoint.                                                                            |
| Learning progress heading and status display                             | UI message `Courses.progress`; component currently repeats `meta.learningStatus`                               | Keep heading, display localized count, preserve appropriate course state for planned/in-progress courses.                                               |
| Empty Exercises and evidence heading/message                             | React `CourseDetail` always renders the section; `Courses.exercises` / `Courses.emptyExercises` supply UI text | Render section only for a non-empty validated exercise array from a manifest-approved source. Remove absent `exercises` from rendered-anchor allowlist. |
| `exercises: []`                                                          | Parsed canonical fenced `course-exercises` YAML                                                                | Preserve the canonical block and validation. No project data model or exercise-level publication flag exists or is added.                               |
| Generated/derived content                                                | Parsed in memory by existing parser/resolver; no separate generated course bundle                              | Change canonical prose once, then let parsing/rendering reflect it. Do not edit generated output or create overrides.                                   |

Specification Section 7.2 requires distinct syllabus, actual progress, exercises
and professional work, and says detail pages show “selected exercises.” It does
not require a visible empty heading or message. Omitting an empty presentation
section is compatible; the parser still requires its canonical data section.
Only actually rendered anchors may be exposed. Non-empty evidence inherits the
course's manifest approval and must pass existing exercise/URL validation; there
is no separate evidence publication authority. Unregistered/draft/private/revoked
sources remain denied by the existing resolver. Course assignments or syllabus
demonstrations must never be converted into independently completed work.

## Exact approved and applied canonical diff

File-byte SHA-256 of the source before the approved revision:
`411e60e0d3c36ec34cc7db6ea0fa002e17a672920619af31c36c5f59c70fe317`.
This is a review baseline, not a new contract/hash convention.

```diff
--- a/content/courses/ai-engineer-core-track-llm-engineering.md
+++ b/content/courses/ai-engineer-core-track-llm-engineering.md
@@ -26,5 +26 @@
-Completed by Ruy Guerra on October 8, 2026, with a Udemy completion certificate
-showing 33.5 hours, as confirmed by the owner.
-
-Coursework completion is recorded separately from independently implemented
-projects and completed exercises.
+Completed on October 8, 2026. Udemy completion certificate: 33.5 hours.
```

The first overview paragraph, every other section, source ID/slug, completion
date, provider, instructors, URLs, module IDs/content, empty exercise list and
internal `completionConfirmed`/`completionEvidence` fields remain unchanged.
Internal confirmation metadata is valid provenance and is not public overview
prose. No syllabus translation is proposed.

The deletion of Overview paragraph 3 avoids repeating the same distinction in
two public sections. After approval, one localized UI sentence in Learning
progress will retain that distinction without implying independently completed
work or professional proficiency.

## Historical presentation proposal before approval

These objectives are already owner-approved; the precise canonical diff above is
not. No application or UI-message change was made during this checkpoint.

- Omit the complete exercises section when the validated list is empty; preserve
  non-empty rendering, source publication boundaries and all real module anchors.
- Use ICU next-intl message values from `completed = modules.filter(item =>
item.progress.status === "completed").length` and `total = modules.length`.
  English: `{completed} of {total} modules completed`; Italian:
  `{completed} moduli completati su {total}`; Portuguese:
  `{completed} de {total} módulos concluídos`. The real source yields 8 of 8;
  synthetic incomplete cases must yield their actual counts and course state.
- Use one UI clarification: English, “Module completion refers to the course
  curriculum, not independent project work.” Italian, “Il completamento dei
  moduli si riferisce al programma del corso, non a progetti svolti in autonomia.”
  Portuguese, “A conclusão dos módulos se refere ao programa do curso, não a
  projetos independentes.” These are UI messages, not course translations.
- Keep the approved layout, metadata, links, themes, navigation and syllabus.

## Historical editorial checkpoint before approval

This checkpoint changes documentation only. Verify the proposed diff against the
current source, document formatting, whitespace, and preservation of source/app/
dependency bytes. Application validators, tests, production build and browser
screenshots are deferred until the approved source revision and related UI
changes can be applied together. Prior Stage A results remain historical, not
fresh verification of these pending refinements.

Existing D23-approved local tools suffice. No new tool/dependency, Skill use,
installation, connection, paid API or permission change is needed for this
inspection/review artifact. D08 is unchanged, including its November 19, 2026 or
M1-17 implementation review deadline, whichever comes first (sooner on a
compatible fix/exposure change).

**Required next decision:** approve or revise the exact canonical diff above,
including removal of Overview paragraph 3. After approval, implement the queued
presentation changes, perform the requested full verification, and capture a
small targeted screenshot gallery. M0-08 must still await final confirmation
before Done. No commit, push, deployment or later task is authorized here.

## Applied revision and current approval evidence (D25)

The owner's explicit instruction approves exactly the canonical diff above.
Applied only that replacement/removal; no other course facts or syllabus changes.
Current course file-byte SHA-256:
`2744690b718f8d1cf1f064f6ef222ad0f9aa2ee507a0cb4f038b050ba66d4918`.

Before/after parsing confirms identical metadata, eight module records and IDs,
module progress/evidence, exercises, and all sections except the authorized
Overview prose. Existing internal confirmation metadata remains intact. These
file-byte hashes are review evidence, not a new schema fingerprint convention.
The course contract/resolver stores no separate persisted approval hash or
materialized course bundle to regenerate. This revision-bound approval is recorded
here and in the plan/report; the publication manifest is unchanged and remains
the only publication authority. No CV hash or translation approval is invalidated.

Implemented conditional omission of an empty exercises section and removal of
its ID from the rendered-anchor allowlist. Non-empty validated exercises from an
approved source still render. No projects/model/approval fields were added.
CourseDetail derives completed/total counts from module progress and next-intl
formats localized UI text. The single short clarification appears only in
Learning progress. The canonical source replacement renders directly with no
substring filtering/override. No design/style/navigation dependency changes.

Fresh results: all three validators pass; focused course suite **31 tests** and
full suite **296 tests** pass; typecheck, ESLint, full Prettier, normal production
build and whitespace checks pass. **34 HTTP/build cases** and **14 real Chrome
verification groups** pass. The browser checks all 24 module-fragment destinations
(8 × 3 locales), localized counts, exact revised prose/date/certificate, missing
empty section/links, responsive layouts, locale switching, no-JS reading and nine
existing homepage/CV/listing routes. Twelve targeted screenshots were captured and
the Mac-local gallery decoded every image. Agent visual inspection confirmed the
concise overview and localized page ends; this is not final owner confirmation.

Current [Stage A verification and exact screenshot list](../verification/M0-08-stage-a.md#approved-editorial-refinements-applied-d25)
records commands, changed files, approval state, review instructions and limitations.
Original screenshots remain historical; targeted gallery:
`/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/refinements.html`.

No new installation, connection, paid API, commit, push, deployment, later task or
expanded D08 exception. **The only outstanding owner decision is final confirmation
of these results before M0-08 may be marked Done.**

## Final approval (D26)

The owner explicitly approves the implemented editorial refinements and final
visual result; no further design/editorial changes requested. Fresh verification
confirms correct Italian Learning progress and responsive rendering. **M0-08 is
Done**; prior pending-final-confirmation statements are historical. Exact approved
canonical revision/hash remains unchanged. [Final verification](../verification/M0-08.md).
