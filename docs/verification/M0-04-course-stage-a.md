# M0-04 Stage A — First course draft

Date: October 19, 2026. Status: **Draft awaiting owner review**.
This report does not complete M0-04 or authorize publication.

## Scope and tooling checkpoint

Owner authorization covers drafting and validating the first completed Udemy
course, using supplied completion facts and official public curriculum research.
Read AGENTS.md, relevant specification Sections 7.2 and 16.1, the implementation
plan's Section 1 and M0-03/M0-04 task contracts, the template, course schema/parser,
shared normalization/safety helpers, manifest resolver/CLI, fixtures, existing
course/manifest tests, and M0-03 verification evidence.

Existing approved tools suffice. Reused D09–D11's provenance and dependency review;
Node 22.23.3 and installed direct versions were checked with
`fnm exec --using=22.23.3 node --version` and `npm ls --depth=0`. Zod 4.6.7,
YAML 2.9.1, mdast-util-from-markdown 2.1.0, Vitest 5.0.5 and Prettier 3.9.10 remain
available. Their existing project-local scope, licenses and permissions are
unchanged. No credentials, paid API call, new installation or configuration.
The existing two extraneous optional-platform packages remain; no audit rerun or
security-exception expansion is claimed.

Reviewed the session Skill/tool catalog. Existing web access is sufficient for
public Udemy research, without login or account access. Additional Skills, plugins,
MCP connections and dependencies are not recommended for this editorial task.
No certificate URL was opened. No PDF skill was necessary: no original certificate
PDF was available among supplied session inputs or repository files inspected.
No broader personal-directory search was performed. No new tooling decision was
made, and the implementation plan/register remains unchanged.

## Draft identity

- File: `content/courses/ai-engineer-core-track-llm-engineering.md`.
- Stable ID: `course-ai-engineer-core-track-llm-engineering`.
- Route slug: `ai-engineer-core-track-llm-engineering`.
- Official title: AI Engineer Core Track: LLM Engineering, RAG, QLoRA, Agents.
- Provider/instructors: Udemy; Ligency and Ed Donner.
- Language/source locale: English / `en-US`.
- Status: `completed`; `completionConfirmed: true`; `completedAt: 2026-10-08`.
- Unknown study start date omitted; no unsupported metadata fields added.
- Certificate URL and number omitted from the course and this report pending
  separate owner disclosure approval. No PDF was added to the repository.

## Curriculum verification

Primary source: [official public Udemy course page](https://www.udemy.com/course/llm-engineering-master-ai-and-large-language-models/),
consulted October 19, 2026. The page exposes eight weekly curriculum sections and
their public lecture descriptions. Title, creators, English language, section
order and topics were checked there. The document uses concise original headings
and summaries in that order rather than reproducing instructional descriptions.
No proprietary lessons, transcripts, quizzes or downloads were copied.

At the original syllabus review, the public page listed 33h 21m. The owner's
certificate facts specify 33.5 hours. The profile retains the certificate duration;
the comparison is retained here as verification context. That research checked
the public page, not an archived snapshot of the exact syllabus version studied
before October 8. The weekly headings are concise editorial labels; their summaries
include curriculum demonstrations and do not assert owner-built projects.

| Weekly editorial module label                  | Stable anchor                          | Recorded progress |
| ---------------------------------------------- | -------------------------------------- | ----------------- |
| Models and initial applications                | `week-1-models-applications`           | completed         |
| APIs and multimodal chatbots                   | `week-2-apis-multimodal-chatbots`      | completed         |
| Open-source models and Hugging Face            | `week-3-open-source-hugging-face`      | completed         |
| Model selection and evaluation                 | `week-4-model-selection-evaluation`    | completed         |
| Retrieval and RAG                              | `week-5-retrieval-rag`                 | completed         |
| Learning fundamentals and frontier fine-tuning | `week-6-learning-frontier-fine-tuning` | completed         |
| Open-source fine-tuning and QLoRA              | `week-7-open-source-qlora`             | completed         |
| Agents and deployment                          | `week-8-agents-deployment`             | completed         |

## Evidence and attribution

Course evidence is the owner's explicit report of completing the course and
receiving a Udemy certificate in Ruy Guerra's name, dated October 8, 2026, showing
33.5 hours. The original certificate PDF was not independently inspected in this
session. The private review URL was not fetched, stored in a file or published.

The parser requires every module to be completed when the course is completed,
and requires confirmation plus evidence text for each completed record. The
module records apply the owner's whole-course completion confirmation to its
weekly content sections. They do not invent separate per-module attestations,
certificate checks, assessments, project execution or module completion dates.
Each record now concisely identifies the owner's whole-course confirmation and
reported course-level certificate as its basis. No separate module-level assessment
evidence was supplied, and the certificate does not independently verify each
module's practical implementation. These limitations are retained here rather
than repeated in every public-profile progress record. No additional module
evidence was inferred from syllabus coverage alone.

The owner explicitly reports no practical course-project implementations, formal
tests/examinations, or separate exercise/project deliverables. The
`yaml course-exercises` list is exactly `[]`. No project repositories, screenshots,
deployment evidence, qualifications or professional production experience were
invented. No personal reflections were supplied; My Notes is now intentionally
empty, as permitted by the existing parser. The profile retains one neutral
statement distinguishing coursework completion from independently implemented
projects and completed exercises. The unknown start date remains omitted.
No schema requirements remain unresolved, but
factual/editorial approval and certificate disclosure approval remain pending.

## Actual validation

All Node/npm checks used `fnm exec --using=22.23.3`.

| Command/check                                                                                                   | Outcome                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --experimental-strip-types --input-type=module` with an inline validation script                          | Exit 0; reads only the new course, calls existing `parseCourse` and `courseDocumentSchema.parse`; 13 sections, 8 completed modules, 0 exercises.                                                                           |
| Assertions in that inline script                                                                                | Exit 0; confirmed course date, omitted start/module dates and certificate URL/number, nonempty owner-reported completion provenance, absent manifest, and identical parsing under BOM/NFD/CRLF variants.                   |
| `npm test -- tests/unit/courses.test.ts tests/unit/manifest.test.ts`                                            | Exit 0; 2 files, 80 tests passed. Existing course/progress/evidence/privacy, manifest/publication and CLI tests; no new tests added.                                                                                       |
| `node node_modules/prettier/bin/prettier.cjs --check content/courses/ai-engineer-core-track-llm-engineering.md` | Exit 0.                                                                                                                                                                                                                    |
| Focused Prettier check on this report                                                                           | Exit 0 after formatting.                                                                                                                                                                                                   |
| `git diff --check`                                                                                              | Exit 0.                                                                                                                                                                                                                    |
| Preservation checks                                                                                             | Initial/final SHA-256 values match for existing CV, prior CV Stage A report, AGENTS.md, specification and plan. Tracked application, contract, test, script and dependency files have no changes. Manifest remains absent. |

M0-03's normalization is supplied by the shared `normalizedSource` helper and
parsed-document construction; this draft adds no separate normalizer or hash
algorithm. Schema success does not independently verify claims or grant approval.

`validate:courses` was not invoked against this draft because it reads the
publication manifest, which remains absent. The standalone parser/schema check
above validates the real draft without registration. Existing CLI behavior was
exercised by the manifest tests using isolated synthetic fixtures, not real
publication entries. No TypeScript or application implementation changed, so
typecheck, build, lint and unrelated application tests were not necessary or run.

## Changes and publication boundary

Only the new course and this new Markdown verification report were created.
The report retains the required textual validation and editorial evidence. The
pre-existing untracked CV and its review report were preserved, including the
owner's CV edits. No manifest, CV, specification, plan/task status, checklist,
dependency or application change was made. No commit, push, deployment, public
registration or certificate disclosure occurred. M0-04 remains incomplete.

Next action requires a separate owner request approving final content and any
public certificate disclosure before Stage B manifest registration.

## Stage A editorial refinement — October 19, 2026

The owner confirmed the course facts, completion date, modules and statuses and
requested a more suitable professional presentation. This is refinement authority,
not Stage B or certificate-disclosure approval.

Reused the existing approved Node/parser/Zod/Vitest/Prettier tooling within its
unchanged local scope. Prior D09–D11 and Stage A tooling assessments remain
applicable. No additional tool, Skill, plugin, dependency or external connection
was needed; no new research or certificate inspection was performed. The plan and
its register remain unchanged because no new tooling decision was made.

Changes are limited to the course and this existing report:

- Overview retains the curriculum scope, owner-confirmed completion, certificate
  date/holder/duration and a single neutral coursework/project distinction.
- Course-level and all eight module evidence descriptions were shortened while
  retaining every required confirmation/evidence field and truthful provenance.
- Certificate inspection/disclosure caveats, the unknown start date explanation,
  current-versus-studied syllabus version limitation, duration comparison, and
  absent practical projects/formal examinations remain documented in this report.
- My Notes is empty; no reflections or new factual claims were authored.
- Course identity, metadata facts, completion date, module IDs/titles/order/topics,
  statuses, missing dates, and exact empty exercises list are preserved.
- Certificate URL and number remain absent; the manifest remains absent.

Refinement verification uses the existing standalone `parseCourse` and
`courseDocumentSchema.parse`, plus a comparison with the pre-edit parsed document
saved temporarily outside Git. The comparison excludes only editorial section
bodies and completion-evidence wording; all factual metadata and module bodies,
identity/order/progress fields, section headings and exercises must match.
All refinement Node commands used `fnm exec --using=22.23.3`:

| Command/check                                                                                                          | Result                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --experimental-strip-types --input-type=module` with existing parser/schema and pre-edit preservation assertions | Exit 0; 13 sections, 8 completed modules, 0 exercises; preserved factual metadata, module bodies/IDs/order/progress, headings and empty exercises; all confirmation/evidence fields retained. |
| Normalization and scope assertions in the same script                                                                  | Exit 0; BOM/NFD/CRLF invariance, empty My Notes, omitted certificate URL/number, absent manifest, and unchanged CV/instructions/specification/plan/prior CV report.                           |
| `npm test -- tests/unit/courses.test.ts tests/unit/manifest.test.ts`                                                   | Exit 0; 80 tests passed across 2 files.                                                                                                                                                       |
| Focused Prettier write/check for the course and this report                                                            | Exit 0; both files formatted.                                                                                                                                                                 |
| Final standalone parser/schema check after formatting                                                                  | Exit 0; 8 completed modules and exact empty exercises list.                                                                                                                                   |
| `git diff --check`                                                                                                     | Exit 0.                                                                                                                                                                                       |

No TypeScript changed; typecheck/build and unrelated tests were not run.
`validate:courses` was not run against real content because no publication manifest
was created. No new tests or dependencies were introduced. M0-04 remains incomplete;
the draft awaits owner review before any separate Stage B authorization.

## Certificate disclosure authorization — October 19, 2026

The owner explicitly authorized public disclosure of the certificate URL and
requested its addition to the supported `certificateUrl` frontmatter field.
This supersedes the earlier pending-disclosure/URL-omission statements above;
those statements describe prior draft revisions. It does not grant final editorial
approval or Stage B manifest-registration authority.

Added the exact owner-supplied HTTPS certificate URL. A byte-for-byte comparison
with the immediately preceding course draft confirms that removing the single
new `certificateUrl` line reproduces that draft exactly. Existing content, factual
metadata, IDs, all eight module progress records, and exercises `[]` are preserved.
Only the course and this existing evidence report changed in this adjustment.

Reused the existing approved local tools and prior tooling assessments within
unchanged scope; no installation, connection or configuration was needed. The
certificate site was not fetched and the original certificate PDF was not
independently inspected. URL validation establishes contract compatibility, not
remote availability or independent certificate authenticity.

All commands used `fnm exec --using=22.23.3`:

| Command/check                                                                                                               | Result                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --experimental-strip-types --input-type=module` with inline URL/schema, standalone parser and preservation assertions | Exit 0; `certificateUrl` accepts the exact HTTPS URL; `parseCourse` and `courseDocumentSchema.parse` pass; all other raw content and parsed facts match the previous draft. |
| `npm test -- tests/unit/courses.test.ts tests/unit/manifest.test.ts`                                                        | Exit 0; 80 tests passed across 2 files.                                                                                                                                     |
| Focused Prettier checks on the course and report                                                                            | Exit 0.                                                                                                                                                                     |
| `git diff --check`                                                                                                          | Exit 0.                                                                                                                                                                     |

The manifest remains absent and unmodified; no real-content `validate:courses`
run was attempted because that command is manifest-driven. The standalone check
validates 13 sections, 8 completed modules and 0 exercises. No code changed, so
typecheck/build were unnecessary. No commit, push, deployment or source registration
occurred. M0-04 remains incomplete, awaiting final owner editorial approval.
