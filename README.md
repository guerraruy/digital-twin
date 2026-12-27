# Digital Twin CV/Portfolio

The [public MVP](https://ruyguerra.dev) serves the professional portfolio, CV,
approved course, downloadable CV PDFs, and evidence-linked Gemini chat in US
English, Italian, and Brazilian Portuguese. The owner accepted the public
release on December 2, 2026. See the [public verification record](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)
for the original deployment, indexability checks, and unresolved privacy,
contractual and provider-audience findings. The owner accepted the updated
CV and its production publication on December 7, 2026.
[Integrated maintenance verification](docs/verification/M2-12.md)

## Local development

Use the Node version in `.nvmrc` and the npm version recorded in `package.json`.
The approved runtime is Node 22.23.3 with bundled npm 10.9.9. With the existing
fnm installation, select it for the current shell (this does not change fnm's
default for unrelated projects):

```sh
fnm use
npm ci --ignore-scripts --engine-strict
npm run dev
```

Open <http://127.0.0.1:3000>. Stop the server with Ctrl+C. The development and
production startup scripts bind to loopback only. No environment file, API key,
database, external font download, or provider account is required.

Dependency lifecycle scripts are intentionally skipped: the platform-specific
native dependencies are supplied as ordinary optional npm packages. If a different
platform cannot load one, investigate that failure before enabling install scripts
or downloading other tools.

## MVP validation

The [validation workflow](.github/workflows/validate.yml) runs one job for pull
requests and pushes to `main`. To run the same checks locally, use a fresh,
disposable Git checkout with history at the revision under test. Have Bash,
Node from `.nvmrc`, its bundled npm, and uv 0.12.3 on `PATH`. Use a shell
without application credentials and a checkout without environment files or
generated output.

```sh
bash scripts/validate-ci.sh
```

The script installs from the npm and uv locks, audits npm, and provisions the
pinned Python, tokenizer and Chromium. It validates the CV and source manifest,
runs TypeScript, lint and offline tests, and verifies all three PDFs through
the normal production build. With matching print inputs and approved PDF
artifacts, CI verifies the existing bytes. It renders PDFs when the applicable
inputs change or reusable artifacts are unavailable. Dependency and tool
preparation uses public registries. The build uses a loopback print server and
local approved content. It does not prepare a corpus, use provider services or
deploy.

The workflow retains no build artifact. The script labels the local build as
validation-only and removes its PDF delivery receipt so the supported start and
verification commands reject that output. Use a separate release preparation
checkout for deployable artifacts.

## Hosted MVP operations

The protected Actions workflow binds the hosted corpus, three verified PDFs,
and the Vercel prebuilt artifact to one revision. The [operator runbook](docs/hosted-mvp-release.md)
records the live deployment, protected chat-disabled fallback, and release
and rollback procedures.

For routine CV, course and project publishing, follow the
[routine M2-13 release procedure](docs/hosted-mvp-release.md#routine-publication-m2-13).
It pairs one exact owner-approved review and bounded workload with a ready
corpus, verified three-locale PDFs and a protected prebuilt deployment. The
[hosted release record](docs/verification/M2-13.md#accepted-employment-validator-publication)
records successful automatic promotion, public read-back and rollback eligibility.

## Maintain content with Codex

The [owner guide](docs/owner-guide.md) covers routine edits and publication,
credential renewal, provider limits and recovery.

Start a fresh Codex session at the repository root and describe the change in
English, Italian, or Brazilian Portuguese. Use `/skills` in the Codex CLI to
find the repository Skills, or include the `$skill-name` in your request to
select it explicitly. In the [real CV maintenance rehearsal](docs/verification/M2-12.md#skill-selection-from-plain-portuguese),
Codex selected `update-cv` and `publish-content` directly from ordinary
Brazilian Portuguese requests.

| Skill              | Example request                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `$update-cv`       | “Update my CV with the facts below and prepare it for review.”                                     |
| `$manage-courses`  | “Marque a semana 5 do curso [título] como concluída.” or “Aggiungi questo corso al mio portfolio.” |
| `$manage-projects` | “Prepare a curated project review from this approved repository revision.”                         |
| `$publish-content` | “I approve this revision. Publish it.”                                                             |

Review the diff, exact candidate ID, localized pages, candidate PDFs for a CV
change, store-backed corpus estimate and maximum provider workload in the
private handoff. One message grants both decisions and authorizes the displayed
bounds. Retain the review folder so the same command can resume interrupted
work. The [publishing runbook](docs/hosted-mvp-release.md#routine-publication-m2-13)
explains existing credential custody, protected automatic promotion, and
operator recovery when an actual blocker occurs.

## Post-MVP roadmap

The original M2 scope is complete. It delivers private CV and course review, localized PDF
review and reuse, and owner-operated coordinated publishing. The
[owner-accepted rehearsal](docs/verification/M2-12.md) verified the production
handoff, retention of the previous release, and publication with zero new
embedding or LLM usage.
The owner accepted [M2-13 routine automatic publication](docs/verification/M2-13.md#operational-acceptance-for-routine-publication)
on December 8, 2026. The demonstrated path binds exact approval, bounded
indexing, verified PDFs and a protected deployment through public read-back.

[M3 is complete](docs/verification/M3.md#owner-acceptance-and-m3-completion).
Project reviews use `manage-projects`. The Digital Twin project was published
and maintained with incremental embedding reuse and localized citations. The
owner accepted the focused English answer and its omission of deployment
binding. Adaptive three-chunk vector retrieval remains in use, with reranking
deferred unless future corpus growth or retrieval-quality evidence warrants
it. Privacy, contractual and provider-audience findings remain open.

[M4 is complete and V1 is technically verified in production](docs/verification/M4.md#production-publication-and-v1-technical-completion).
The [owner guide](docs/owner-guide.md) covers maintenance and recovery. The
[V1 checklist](IMPLEMENTATION_PLAN.md#7-v1-release-acceptance-checklist) keeps
the outstanding public-chat requirements open.

## Verification and production-mode preview

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run start
```

`typecheck` first generates Next.js route declarations so it works before the first
build. Lint runs separately because Next.js builds do not run ESLint. Use
`npm run format` to format owned application/configuration files; the supplied
governance documents and installed Skill files are excluded from bulk formatting.

All Next.js npm scripts set `NEXT_TELEMETRY_DISABLED=1`, including type generation.
When invoking the Next.js executable directly, set that variable explicitly.
`agentRules: false` prevents the development server from modifying root `AGENTS.md`.

Strict TypeScript, Next.js Core Web Vitals/TypeScript ESLint rules, and Prettier are
configured locally. Exact direct versions are in `package.json`; `package-lock.json`
pins the dependency graph for `npm ci`. Environment secrets, generated build output,
tool caches, and browser authentication state are excluded by `.gitignore`. Never
put personal telephone details in repository files, even ignored files.

## Historical bootstrap verification and scoped security acceptance

M1-15 verified the Next.js 16.4.6 pin, which includes the November advisory
fixes released in 16.4.5. The matching environment and SWC packages followed
the runtime pin.
See the [Next.js security release](https://github.com/vercel/next.js/releases/tag/v16.4.5)
and [16.4.6 release](https://github.com/vercel/next.js/releases/tag/v16.4.6).

During bootstrap, a locked install with strict engine validation, type checking,
linting, formatting, and the production build passed under Node 22.23.3/npm
10.9.9. Chrome 155.0.8059.80 completed a headless browser smoke using an isolated
temporary profile. The expected page was visible without a blocking page error.
The project selected its runtime independently of the owner's fnm default.

The bootstrap npm audit reported five high-severity entries from one
braces advisory propagated through the Next.js lint dependency chain. The
instrumented bootstrap lint and build did not call the affected functionality.
A positive-control lint configuration reached it, showing the effect of changing
the glob configuration. The bootstrap production-only audit reported zero findings.

The owner completed M0-01 with temporary acceptance of
`GHSA-vfj7-8cjw-p6xm` for the exact locked development-only chain and current
configuration, limited to M0-01 local development/lint tooling. The
[bootstrap security report](docs/verification/M0-01.md#scoped-owner-security-exception)
preserves the original safeguards and decision. The later
[M1-17 release validation](docs/verification/M1-17.md) recorded a full locked
npm audit with zero findings for its verified checkout.

## Scope and agent guidance

Read [AGENTS.md](AGENTS.md), [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md),
and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) before changes. Apply the
approved React Best Practices Skill for relevant work. Version-matched Next.js
documentation is installed at `node_modules/next/dist/docs/`; consult relevant
sections there without copying the documentation or replacing project policy.

## Canonical CV validation (M0-02)

```sh
npm test
npm run validate:cv -- tests/fixtures/cv/valid.md
npm run validate:cv -- tests/fixtures/cv/invalid-private.md
```

The valid synthetic fixture exits 0 and reports the section count and SHA-256;
the private-contact fixture intentionally exits 1. With no argument the command
reads `content/cv.md`, now reviewed and registered by M0-04. Missing input exits 1. Validation writes no CV, locale
bundle, publication entry or generated artifact, and calls no external service.
Diagnostics report field paths and one-based source lines without quoting source
values. A missing field points to its containing object (frontmatter start when
no more precise node exists). The tool neither grants publication approval nor
verifies whether professional claims are true.

### Source contract v1

Use a UTF-8 Markdown file with opening and closing `---` YAML frontmatter
delimiters. Required metadata: `schemaVersion: 1`, nonblank `name`, `headline`,
`sourceLocale` (`en-US`, `it-IT` or `pt-BR`), a real `updatedAt` calendar date
(`YYYY-MM-DD`), `links` (an array, which may be empty) and `seo` with nonblank
`title` and `description`. Optional fields are `slug`, `location`, professional
`email`, `siteUrl` and `availability`. Each link has exactly `label` and `url`.
Only these fields are allowed; every nested object is strict. A slug, when
provided, uses lowercase kebab case. YAML duplicate keys, aliases and unknown tags
fail validation. Dates remain strings rather than implicit YAML timestamp objects.

Top-level headings use levels 1 or 2 with an explicit `{#id}` suffix. Allowed IDs
are `summary`, `skills`, `experience`, `education`, `projects`, `certifications`,
`languages` and `contact`. Sections are optional, but at least one must exist;
content cannot precede the first identified heading. Unknown top-level IDs are
errors. Level 3/4 indexed headings also require unique lowercase kebab-case IDs
prefixed by their root section ID, such as `skills-example` or
`experience-example-impact`. Do not skip parent levels. Display titles can be
localized; IDs determine structure. A fourth-level display heading may omit its
ID and remain in the preceding indexed section's body. Levels 5/6 are unsupported.
Code-fenced heading examples do not create identifiers. Raw HTML is rejected.
The optional `projects` section is a separate CV selection. Add a level-three
heading with an ID of `projects-<slug>` for each selected, approved portfolio
project. Keep each entry's short description, technologies and optional
authorized links in the canonical CV. The site and print view render the
section after Core Skills. A project page update alone leaves these résumé
fields, translations and PDF fingerprints unchanged.

Every employment entry is a level 3 heading under `experience` and starts with
exactly one explicit data block. The following is **synthetic authoring syntax**,
not owner information:

````md
### Synthetic Company {#experience-example}

```yaml cv-experience
company: Synthetic Company
role: Synthetic Role
start: 2024-02
end: Present
```

Synthetic factual body for testing only.
````

`company`, `role`, `start` and `end` are required; `location` is optional. Months
use `YYYY-MM` with a real month and nonzero four-digit year. `end` is a month or
the exact canonical value `Present`; a closed period cannot end before it starts.
A nonempty body is required. No role/date guessing from prose is performed.
Nested display/identified headings remain part of the employment body. Duplicate,
misplaced or incomplete employment blocks fail instead of silently losing facts.

Only approved professional contact channels belong in a real source. Unknown
fields, including `phone`, `mobile`, `telephone`, `whatsapp` and private/hidden
contact overlays, fail before normalized output is returned. Structured phone
labels in Markdown/code are also rejected. Public metadata URLs must be unique
(including `siteUrl`) and use HTTPS without embedded credentials or WhatsApp phone
links. Markdown destinations allow those HTTPS URLs, local kebab-case anchors and
simple professional `mailto:` links; unsafe schemes such as `tel:` fail. Anchor
existence/publication approval is a later consumer responsibility. This is not a
universal private-number detector: editorial review must exclude numbers or other
private information embedded in prose. Never use the owner's real number in tests.

### Normalized data and hashes

`parseCv` returns `meta`, source-ordered `sections`, structured `experiences`,
`skills`, `projects` and `contentHash`. Each section contains its own body up to
the next indexed heading, plus title, level, order and derived plain text.
Unindexed display headings stay in that body. Employment metadata is extracted
into `experiences` and removed from the section body; the employment body includes
its nested headings. Skills/project groups are level 3 sections of their
respective roots. Empty arrays mean no such entries were supplied.

Hash convention v1: remove a leading BOM; normalize strings to Unicode NFC and LF;
parse YAML into typed metadata; remove boundary blank lines from section bodies;
serialize the normalized document with lexically sorted object keys and
source-ordered arrays, without `contentHash`; hash its UTF-8 bytes with SHA-256.
Markdown formatting and hard breaks within bodies remain significant. Frontmatter
and employment YAML key order, comments and quoting do not change the hash.
Changes to factual fields, section titles/IDs, body text, URLs or order do.
Future locale bundles must copy this exact `contentHash` into `sourceHash`, not
hash the translated bundle or entire corpus. No locale bundle is created here.

[contracts/cv.schema.json](contracts/cv.schema.json) is the versioned JSON Schema
for the normalized document. It is generated from the exported Zod schemas:

```sh
npm run schema:cv
```

Unit tests check that it matches the source schema. JSON Schema expresses the
structural contract; the canonical validator additionally checks real calendar
dates, chronological periods, section hierarchy, uniqueness, URL/privacy policy
and hash construction. Consumers must use those semantic checks too. Future
build/indexing paths that consume CV content must fail on invalid data; the current
bootstrap build consumes no CV. Python ingestion and cross-runtime normalization
are outside M0-02.

The CLI uses pinned Node's built-in TypeScript stripping with explicit `.ts`
imports, plus strict TypeScript checks; no additional runner is installed. The
package is explicitly ESM. Vitest runs in Node without React/DOM/browser plugins.
See [M0-02 verification](docs/verification/M0-02.md) for actual results.

## Course validation and publication contracts (M0-03)

```sh
npm run validate:courses
npm run validate:courses -- /path/to/project-root
npm run schema:sources
```

The validator reads only `content/sources.yaml` beneath the supplied project root
(default: this working directory). It validates every registered CV/course before
returning counts of eligible public sources. It never discovers files with a glob,
fetches URLs, calls AI, publishes, renders or indexes anything. Missing manifests
or registered files fail with exit 1; an explicit `sources: []` validates with zero
eligible sources. M0-04 registers exactly the canonical CV and first real course
as public/approved sources. This grants eligibility for future consumers; it does
not render, index or deploy them. See [M0-04 verification](docs/verification/M0-04.md).
Tests create isolated synthetic roots outside Git.

### Authoring and approval

1. Copy `content/courses/_template.md` to `content/courses/{slug}.md`.
2. Replace every placeholder with owner-verified, copyright-safe facts. Set a
   stable lowercase kebab-case `id` and `slug`; filename must match the slug.
   Retain IDs when changing display titles or language. Never register, publish,
   translate or index `_template.md` itself.
3. Keep the five identified sections in order: level 1 `overview`, level 2
   `syllabus`, `progress`, `exercises`, `notes`. Modules are level 3 headings under
   syllabus, each with a unique explicit `{#id}`. Display titles may vary by
   language; IDs determine structure. At least one module is required. Heading
   examples inside code fences are data, not module anchors. Raw HTML and nested
   blockquote/list headings are rejected.
4. Supply exactly one `yaml course-progress` block in Progress and one
   `yaml course-exercises` block in Exercises. These machine-readable lists avoid
   guessing progress or applied practice from prose. Keep original explanations
   in Overview, syllabus module bodies or My Notes.
5. Review syllabus, progress, exercises, professional attribution, authorized links
   and privacy separately. Register the exact source in `content/sources.yaml`.
   Only an explicit owner-approved `public/approved` entry grants eligibility.
   Re-run the validator after edits. Real page/module navigation is implemented
   and verified later in M0-08; this task validates the anchor contract only.

Illustrative registry syntax, **not approval of a real source**:

```yaml
sources:
  - id: course-example
    source_type: course
    path: content/courses/example.md
    visibility: public
    status: draft
```

The source registry supports `cv`, `course` and curated `project` entries. Entries
require unique IDs and paths, `visibility: public|private`, and publication
`status: draft|approved|revoked`.
Every registered course must match its frontmatter ID and slug-derived path.
This also guarantees unique course slugs. Paths are restricted to the canonical
CV or a slug-matched course or project filename. The loader rejects traversal,
absolute paths, encoded names and symlinked source files or directories.
Validation fails as a whole on contradictions;
no partial eligible list is returned. Draft/private/revoked entries are validated
for editorial consistency but never returned. Unregistered files are never read.

The sole canonical CV is `content/cv.md`; its existing contract has no frontmatter
source ID. Its single manifest entry supplies a stable publication ID, independent
of the optional presentation slug. Duplicate CV paths are rejected. No new CV
frontmatter field or factual source is introduced.

### Learning and evidence

Frontmatter requires `schemaVersion: 1`, `id`, `slug`, `sourceType: course`,
`provider: Udemy`, nonblank `title` and `instructor`, an HTTPS Udemy `/course/{slug}/`
URL, `sourceLocale: en-US|it-IT|pt-BR`, and `learningStatus: planned|in_progress|completed`.
Optional dates `startedAt`/`completedAt` use real `YYYY-MM-DD` values or null when
unknown; omission also means unknown. Optional `certificateUrl` is null or an
explicitly authorized public HTTPS link, allowed only for completed learning.
No network check establishes that a course, certificate or evidence is genuine;
editorial verification remains mandatory. URL query/fragment parameters on the
course source URL are rejected; store the canonical course URL.

Each progress record requires `moduleId` and
`status: not_started|in_progress|completed`, with optional dates. Every module
must have exactly one record; unknown and duplicate IDs fail. A planned course
requires all modules not_started; a completed course requires all modules
completed. All completed modules do not automatically complete a course.

Completed course/module records require **both** `completionConfirmed: true` and
a nonblank `completionEvidence` description of supplied owner confirmation or
reviewed evidence. Supply the accurate completion date if known; leave it null or
omit it otherwise. The validator never substitutes today's date. An incomplete
record cannot carry completion evidence, confirmation or a completion date;
unstarted learning cannot have a start date. Known dates cannot be in the future,
completion cannot precede start, and module dates must fit known course dates.

Example progress syntax using **synthetic evidence only**:

```yaml
- moduleId: module-example
  status: completed
  completionConfirmed: true
  completionEvidence: Synthetic owner confirmation used to demonstrate syntax
  completedAt: null
```

The exercises list is empty until actually completed practice is supplied. Each
record requires a unique stable `id`, an existing studied `moduleId`, nonblank
`description`, and `completionConfirmed: true`. Optional `completedAt` and
`evidenceUrl` preserve known dates and authorized public links. A planned course
or not_started module cannot contain completed exercises; known exercise dates
must fit the known learning period. Module completion never creates exercise
records. Exercises are learning evidence, never inferred professional work.

All nested data objects are strict. Course fields such as `approved`, `status`,
`publicationStatus`, hidden/private contact objects or structured telephone fields
are rejected. YAML duplicate keys, aliases, unsupported tags, raw HTML, unsafe
Markdown links and structured private-contact labels in body text are rejected.
Diagnostics show one-based lines and contract fields without echoing input values
or filesystem errors. Free-text factual truth, copyright, owner authorization,
contact approval and private numbers embedded in prose still need editorial review;
this is not a universal telephone detector. Use only synthetic privacy test data.

`contracts/course.schema.json` describes parsed metadata, sections, modules and
exercises; `contracts/sources.schema.json` describes the registry. They are
versioned structural JSON Schemas generated from Zod. Semantic constraints
(chronology, completion evidence, uniqueness, matching paths/IDs, approval and
Markdown safety) also require the canonical parser/resolver; JSON Schema alone
never grants publication authority. M0-10 Stage A mirrors these checks in the
offline Python adapters and tests them against the unchanged TypeScript parsers. See [M0-03 verification](docs/verification/M0-03.md).

## Locale routing

Public URLs use `en-US`, `it-IT`, or `pt-BR` prefixes. On unlocalized `/`,
`/cv`, `/cv/print`, and `/courses` paths, the server resolves a valid `NEXT_LOCALE`
cookie, weighted browser language (mapping English, Italian, and Portuguese
regional variants), then `en-US`. An explicit supported URL always wins;
unsupported locale URLs return 404. API/admin/internal/static paths bypass locale
negotiation. CV, print, and course page implementations remain separate tasks;
redirecting their unlocalized paths does not create those pages.

Language links keep the current path and, with JavaScript enabled, its fragment.
`i18n/switch-language.ts` contains the explicit query-parameter allowlist: currently
empty because no product query parameters exist. Add parameters only alongside
the feature that defines their safe use; internal/unknown parameters are dropped
when switching. Initial locale selection never uses browser-after-mount guessing.
Without JavaScript, ordinary localized links and server-rendered text still work;
fragment preservation requires the event handler because fragments are not sent
to the server.

Document navigation stores `NEXT_LOCALE` for 180 days with `Path=/`,
`SameSite=Lax`, and `Secure` in production. Preference-dependent redirects and
cookie-setting responses are private/no-store; RSC/prefetch requests do not change
the preference. Only the bootstrap text and language-control label are localized
here; these UI messages contain no professional facts or CV translations.

Run `npm test -- tests/unit/i18n.test.ts` for focused locale-policy checks.
See [M0-05 verification](docs/verification/M0-05.md) for production HTTP and
real-browser evidence.

## CV locale bundles and editorial review

`content/cv.md` remains the only factual CV source and must be public/approved in
`content/sources.yaml`. `npm run translate:cv` is an explicit **offline editorial
synchronization command**, not an AI translator: it deterministically copies the
source locale, preserves unchanged target fields and their existing review stamps,
resets source-changed/new fields to source text with `needs-review`, and removes
obsolete fields. It never calls a translation provider or grants approval.

The versioned `content/generated/cv.<locale>.json` bundles contain stable fields
and their derived `content` views. Section IDs own titles/bodies/roles; public link
URL hashes own labels. Nontranslatable identifiers, chronology, source order,
companies, contact URLs/emails and location strings stay canonical. Localized
prose/labels/titles are distinct from `messages/` UI strings. Both existing CV
representations (`sections`, `experiences`, `skills`, `projects`) are materialized
from the same translated fields, with no independent facts or runtime translation.
`contracts/cv-translation.schema.json` documents the structural contract; semantic
and editorial checks are enforced by the TypeScript validator.

`sourceHash` copies the normalized canonical CV `contentHash`. `sourceTextHash`
hashes each field with canonical JSON v1. `translationHash` hashes the locale,
source revision, generator/translator provenance, source/text field values and
materialized content; it excludes review metadata to avoid circular approval
hashes. A reviewed target field must have matching source/text review hashes and
real evidence. Whole-bundle approval must name the owner, exact source/hash pair
and actual approval evidence. Generated English is verified as an exact source
copy; its `reviewed` fields inherit the approved canonical source, while field
review and bundle translation approval records remain null. This is not a new
claim of human translation review.

For a target-language editorial edit, prepare a local JSON file with this shape:

```json
{
  "locale": "pt-BR",
  "fields": {
    "summary.title": "Resumo profissional"
  }
}
```

Run `npm run translate:cv -- --edits path/to/edits.json`. The command validates all
inputs before writing, rebuilds dependent views/hashes and clears changed-field
reviews and bundle approval. Invalid input leaves existing bundles unchanged;
individual writes use exclusive temporary files and rename. This is a local
editorial command, not an atomic production release transaction. Do not edit
hashes or derived views by hand, and do not put private data in edit files.

Use `npm run check:translation-drafts` for structural/factual draft checks;
**it is not release validation**. `npm run review:translations` exports complete
readable Markdown copies under `docs/review/`, including draft notices, revision
hashes and SEO text. Those copies are disposable derived review aids, never
canonical or manifest-approved publication sources. Edit through the field
workflow and regenerate them rather than editing the review copies.

`npm run validate:translations` requires all three current complete bundles,
unchanged protected data and explicit revision-bound reviews for translated
fields. `npm run build` runs this gate in `prebuild`; unreviewed drafts therefore
intentionally block the production build before Next.js compilation. There is no
production approval bypass flag. After explicit owner approval only, record the
actual decision reference in each approved field's `review` and the bundle's
`approval` object, without changing their approved text/source hashes; rerun the
release gate and production build. No approval command silently marks drafts
reviewed.

The lexical/Markdown/protected-data checks cannot prove translation quality or
semantic equivalence. Owner linguistic review remains mandatory, especially for
job seniority, degree terminology and language levels. Evidence records are local
editorial attestations, not cryptographic proof of reviewer identity. Stage A
initially left the Portuguese/Italian approvals null; Stage B records the explicit
owner approval of the exact verified revisions. See the
[owner review package](docs/review/M0-06-editorial-review.md) and
[Stage A verification](docs/verification/M0-06-stage-a.md) and
[final M0-06 verification](docs/verification/M0-06.md).

### Private CV revision review (M2-04)

M2-09 adds verified candidate A4 PDFs to this review workflow.

Prepare owner-requested edits in a private directory outside the checkout. Start
from a copy of `content/cv.md` and change only the requested facts. For a
translation-only revision, supply the existing locale field-edit JSON without
`--cv`. Do the same for each affected target locale with a separate `--edits`.
Use an optional `--manifest` copy of `content/sources.yaml` only for a proposed
change to the existing CV registration.

To curate completed courses, list only the requested records in CV frontmatter
`selectedCourses`, newest completion first. Copy each approved course's exact
`id`, `title`, `provider`, `completedAt` and `certificateUrl`. Include the empty
`## Professional Development {#certifications}` heading and translate
`certifications.title`. The selection requires confirmed completion and current
public approval. Adding a course never selects it. For routine removal or changes
to pinned details, remove the selection from the CV and replace its PDFs first.
Omit both the list and the heading when no courses remain. Urgent revocations
still require the withdrawal procedure for retained pages and files.

```sh
npm run cv:review -- prepare \
  --cv /private/path/cv.md \
  --edits /private/path/it-IT.json \
  --edits /private/path/pt-BR.json \
  --summary 'One line describing the owner-requested change'
```

The command prints the review directory and writes `handoff.md`, the three
editorial text exports under `reviews/`, the exact input receipt
`candidate.json`, and an empty `decision.json`. Unchanged field reviews carry
forward. For a complete candidate, the handoff also links the three actual A4
PDFs under `candidate-pdfs/files/`. It records the input fingerprint, byte
digest, page count and generation or reuse for each locale. The private
`candidate-pdfs/pdf-manifest.json` uses the existing manifest contract, and
`candidate-pdfs/receipt.json` binds it to the candidate ID. The manifest's
`/cv/` values are the contract's expected site paths. Open the private files
using the local paths in the handoff.

Preparation first checks a prior review when supplied with
`--reuse /private/path/to/prior-review`, then considers the current public
manifest and PDFs. It copies matching bytes only after checking the fingerprint,
file size, SHA-256, A4 structure, localized text and contact annotations. A
missing or invalid matching file is skipped. Preparation renders the remaining
locales with the existing Playwright print generator, shared CV document and
print styles. It uses the approved local browser and the pinned PDF verifier
environment described below. An invalid reuse manifest or receipt excludes that
PDF set from reuse.
Pass `--reuse` again when preparing a correction to recover unaffected locale
files from the preceding review. A canonical content change can change all
three fingerprints, while a translation-only change affects the edited locale.

Incomplete target text remains visible as source-language fallback,
with the affected fields listed on the page and in the handoff. Supply the
intended translation in an edit file and prepare again. An explicit identical
translation is supported for a field whose correct text is the same in both
languages. Review the rendered pages and the exported SEO text.

```sh
npm run cv:review -- open "/path/from/the/printed/handoff"
npm run cv:review -- status "/path/from/the/printed/handoff"
```

`open` starts the existing Next.js tooling against a private copy of the exact
presentation inputs. It serves only the local review on `127.0.0.1:3414`.
Follow the three locale links in the handoff. The first request compiles the
page. Each complete review prepared with the download button serves the
verified candidate PDF for the current locale. The download is bound to the
candidate ID and uses the private, non-cacheable preview server. Use
`--port 3415` if another process owns the default port. Stop with Ctrl+C.
`status` rederives the identity and shows the current review state. Both
commands check the candidate receipt, manifest and PDF bytes before displaying
the handoff. Earlier snapshots retain their original presentation and can
still be opened. Prepare a new snapshot with `--reuse` to add the button and
keep the verified PDFs when their inputs match.
The directory starts in the OS temporary area. Keep it in owner-only storage
outside the checkout if the review needs to survive temporary-file cleanup.
Copy the whole review directory with restrictive permissions intact and reopen
from its new location with the same locked dependencies. Publishing or hosting
the private directory would expose draft content.

Request a correction with the candidate ID, locale and section or field, then
prepare a new snapshot. For a complete real candidate, the owner can explicitly
approve the exact ID and separately authorize publication, including both
decisions in one message. After that message, record each actual reference in
the corresponding private `decision.json` field. Keep undecided entries null.

```json
{
  "editorialApproval": {
    "candidateId": "<exact 64-character candidate hash>",
    "evidence": "<reference to the explicit owner decision>"
  },
  "releaseAuthorization": null
}
```

The decision file attests what was reviewed. Production still requires the
existing manifest and locale bundle approvals. `--synthetic` identifies workflow
demonstrations whose decisions cannot be recorded. Never put personal telephone
information or credentials in editorial inputs or review records.

#### Retaining verified PDFs and release receipts

Keep the full private snapshot and its PDF receipt together while reviewing. For
an authorized release, keep an owner-only local archive outside the checkout
organized by exact release revision. Save the verified PDF files, their matching
manifest, and the final release receipt together. Preserve their original bytes
and filenames and retain the archives needed for release recovery beyond the
14-day Actions artifact window. A retained release set supplies PDF bytes for
M2-10, which must revalidate current production approvals, all PDF inputs and
digests, and the final artifact. If a retained release set is unavailable or
fails verification, recover or render from the exact approved inputs. Keep draft
snapshots, decision records and credentials out of release artifacts.

### Private course review (M2-08)

Prepare one owner-requested course change at a time in a private directory
outside the checkout. For an addition, copy `content/courses/_template.md`
and replace the placeholders with owner-supplied facts. For an update, copy the
registered course and preserve its ID, slug and existing module anchors.

Record only confirmed learning progress. Completion needs owner confirmation
and supplied evidence. Keep unknown dates empty. Add exercise records only
for actually completed exercises and include an evidence or certificate link
only with authorization for the intended public audience. Course text retains
its labeled source language and the app localizes navigation and status labels.

```sh
npm run course:review -- prepare <slug> \
  --course /private/path/course.md \
  --summary 'One line describing the owner-requested change'
```

By default, an addition proposes a private draft and an update keeps the
current registration. Supply `--manifest /private/path/sources.yaml` to
review the exact intended registration for the selected course. The command
checks the stable ID and path and rejects changes to other registrations.
Learning status is separate from the registration in `content/sources.yaml`.

Use `--remove` in place of `--course` to preview a course removal. It proposes
dropping the registration by default. To rehearse withdrawal with the source
file retained, pass `--remove --manifest /private/path/sources.yaml` with that
entry set to `revoked`. Both proposals remove the course card and show the
localized unavailable detail page in the private preview.

```sh
npm run course:review -- open "/path/from/the/printed/handoff"
npm run course:review -- status "/path/from/the/printed/handoff"
```

The handoff includes a readable source and manifest diff, the exact candidate
ID, and links to the listing and detail in `en-US`, `it-IT` and `pt-BR`.
`open` uses the existing local Next.js review launcher on `127.0.0.1:3418`.
Use `--port` to select another port, or set it during preparation to save that
port in the handoff. The first request compiles the page. Stop with Ctrl+C.
After a temporary directory cleanup, reopen from an owner-only archive of
the whole workspace using the same dependency lockfile.

`status` and `open` rederive the identity from the private snapshot, including
the source, proposed manifest, presentation files and assets, and baseline
used to render the localized layout. The handoff reports prospective corpus
impact and the three unchanged CV PDF input fingerprints. Course review can
run before PDF files exist locally and requires no PDF rendering.

Request a correction with the exact ID and affected course section or module.
Prepare a fresh snapshot after changing material inputs. Use the same
separate editorial approval and publication authorization references in
`decision.json` as for CV review. For a rehearsal use `--synthetic`, which
marks the preview and disables both decisions. Release execution and durable
retrieval withdrawal use the coordinated release and withdrawal procedures.

### Private project review (M3)

Use `manage-projects` for owner-selected additions and updates. Inspect only
authorized files from an existing checkout at a pinned revision. The inspection
command copies regular text blobs to an owner-only workspace and records exact
hashes. It neither runs repository code nor fetches from a remote.

```sh
npm run project:review -- inspect /private/path/to/checkout <ref> README.md path/to/mechanism
npm run project:review -- fields /private/path/to/project.md
npm run project:review -- prepare /private/path/to/project.md --summary "Describe the proposed project"
npm run project:review -- status /private/path/to/review
npm run project:review -- open /private/path/to/review
```

The project Markdown uses YAML frontmatter defined by
[`project.schema.json`](contracts/project.schema.json). Use level-two headings
with explicit IDs in this order: `overview`, `problem`, `functionality`,
`decision`, `challenge`, then one or more stable `technical-<topic>`
sections. Give each technical section a `claims` entry using `implemented`,
`documented`, `inferred` or `planned`. Use concise Markdown prose and lists.
Keep screenshot and link destinations in frontmatter. Put exact PNG, JPG or WebP
assets under `content/projects/<slug>/` relative to the private input file,
with localized alt text and exact SHA-256 digests. The ordered `architecture`
steps describe the implementation's primary flow.

The `digital-twin` case study uses the site illustration on its card and
links to the localized assistant on the homepage. Author its seven architecture
steps as three offline indexing steps, the ready corpus, and three online
retrieval and response steps. Other projects use the standard media and link
rendering.

Run `fields` with an empty `translations` mapping to print canonical field
keys, source text and hashes. For each of the two derived locales, supply these
keys with `{sourceTextHash, text}` entries under `translations`. Let the owner
review all localized pages and expandable technical content together. Keep the
pinned evidence record private and separate from the curated source.

Pass `--synthetic` for local verification. For a real owner-selected project
intended for publication, `--publication-candidate` proposes approval in the
private manifest snapshot. Use the existing M2-13 assessment and protected
publication commands for that exact candidate. A project-only release reuses
matching CV PDFs. An explicit withdrawal uses the existing owner-operated
procedure. If the CV selects the withdrawn project, review the affected CV
pages and PDFs through the separate CV correction path before serving an
eligible replacement.

## Portfolio and CV visual review (M0-07 Stage A)

The homepage and complete CV are server-rendered at `/{locale}` and
`/{locale}/cv` for `en-US`, `it-IT`, and `pt-BR`. Professional facts come only from
validated approved locale bundles; UI messages contain navigation labels.
`getPublicCv` checks manifest publication, current source revision and editorial
approval before returning presentation content. It never translates or writes.

Use the approved Node 22.23.3 runtime:

```sh
fnm exec --using=22.23.3 npm run build
fnm exec --using=22.23.3 npm run start -- --port 3000
```

Open `http://localhost:3000/en-US` or `/en-US/cv`, and use the existing language
links to review the Italian and Portuguese pages. `npm run dev` is also available
for editing; use the production commands above for final review. The localized
header theme control offers icon buttons for System, Light and Dark with
localized accessible names. System follows OS changes. Explicit overrides
persist under `digital-twin-theme`. The homepage and CV provide a localized
manifest-backed CV PDF. The separate print route uses A4 styles.

`styles/theme.css` owns palette pairs, font, spacing and print aliases. Tailwind
4's semantic utility mappings refer to those tokens; `styles/globals.css` owns
shared layouts, `styles/portfolio.css` owns the screen composition and
`styles/CvPrint.module.css` owns CV pagination. Adjust token values to rebrand,
then remeasure contrast and review both appearances, all locales, narrow screens,
and zoom/reflow. The screen uses locally hosted Inter for body text and Manrope
for headings. Their upstream licenses are in `app/fonts`.

Metadata defaults to `http://localhost:3000` for local preview. The public
build uses `SITE_URL=https://ruyguerra.dev`. Localized canonical URLs and
alternates also appear in `/sitemap.xml`, which `/robots.txt` references.

Stage A evidence and temporary screenshot links are in
[the M0-07 report](docs/verification/M0-07-stage-a.md). **M0-07 is Done following explicit owner visual approval**; see the
[final verification report](docs/verification/M0-07.md). Screenshots, raw logs and browser profiles
are temporary artifacts outside Git; they may disappear after workspace cleanup.

### M0-07 complete: final owner visual approval recorded

The owner explicitly approved the exact revised Portuguese and Italian bundles.
Independent Node/Python hash checks passed before recording actual approval;
all three locales pass the normal production translation gate and build. The
headline is “Senior Software Engineer”, localized as approved. The owner also
explicitly approved the final design, including EN/IT/PT-BR mobile labels and full
accessible/desktop language names. **M0-07 is Done.**

Open the final local gallery at
`browser-output/M0-07/index.html` from Finder or VS Code. It needs no server and
provides labelled viewport/full-page desktop/mobile screenshots for every locale
in light/dark appearance, plus ordinary-print-style captures. These browser
artifacts are ignored by Git and temporary. The production-mode local preview runs
at `http://localhost:3000/{locale}` and `/{locale}/cv`. Use the normal build/start
commands above if the local server stops.

The [final report](docs/verification/M0-07.md) records the approval, 265 passing
tests, fresh production/security verification, browser results and limitations.
The [final mobile header gallery](browser-output/M0-07/mobile-language-switcher.html)
is available in the same ignored local screenshot directory.

### Historical M0-07 Checkpoint A: pending state resolved by Checkpoint B

The following paragraph records the earlier pending state; Checkpoint B above
supersedes it for these exact revisions.

The owner-authorized headline is now “Senior Software Engineer”. The updated
Portuguese and Italian revisions are **drafts awaiting renewed owner approval**;
35 unchanged field reviews per locale remain valid, but four changed fields and
both whole-bundle approvals are pending. See the exact text/hashes in
[the editorial review](docs/review/M0-07-positioning-review.md).

The production translation gate currently fails intentionally. Do not bypass it
or use a direct Next build. The production-build instructions above apply only
after the required editorial approval is genuinely recorded and validation passes.
The previous build, if still running on port 3000, is historical and does not
represent these changes.

For the already-valid deterministic English content only, the existing development
routes can be reviewed with `npm run dev -- --port 3007` at
`http://localhost:3007/en-US` and `/en-US/cv`. The unchanged public loader rejects
unapproved target bundles; no draft route/approval bypass was introduced.
Workspace-local interim English captures are in the ignored
`browser-output/m0-07-checkpoint-a/` directory; open its `index.html` gallery
locally. Final multilingual screenshots and a production build await editorial
approval, followed by separate owner visual approval. M0-07 remains In progress.

## Shared A4 CV print view (M1-01)

The server-rendered `/en-US/cv/print`, `/it-IT/cv/print`, and `/pt-BR/cv/print`
routes use the same manifest-approved, revision-reviewed content and complete
presentation components as the ordinary CV. They are explicitly noindex and
provide a light single-column preview without ordinary website controls. No PDF
generation or download feature is included in this stage.

`styles/CvPrint.module.css` contains the shared ordinary-print rules and dedicated
print-view layout. `styles/globals.css` retains the existing A4 portrait / 15 mm
`@page` policy; preview padding is removed in print media to avoid double margins.
`styles/theme.css` owns all print colors. Shell suppression requires the local
print-view class to be mounted, including on client navigation. No theme or
language cookie selects the printed appearance.

`lib/cv/print-template.ts` defines the current print template version. Bump it
when print layout CSS, typography/fonts, structural print markup, or relevant
rendering/generation configuration changes affect output identity. Include shared
styles/tokens that affect the printed result in that review. M1-02 Stage A now
consumes the version in its deterministic input fingerprint.

After the normal production build, run the existing CSP verification and:

```sh
fnm exec --using=22.23.3 npm run start -- --port 3111
# In a separate terminal:
fnm exec --using=22.23.3 node scripts/verify-cv-print.mjs
THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-csp fnm exec --using=22.23.3 npm run verify:csp:production
```

`scripts/verify-cv-print-browser.mjs` reuses an already running isolated Chrome
CDP session, like the existing theme harness; it installs/launches nothing and
produces no PDFs. It checks 1440/390/320px previews, light/dark/system/no-JS cases,
font readiness, overflow, shell restoration through real client navigation and
print-media emulation. Optional environment inputs are `PRINT_TEST_ORIGIN`,
`PRINT_TEST_CDP`, and `PRINT_TEST_OUTPUT`; defaults use loopback ports 3111/9239
and `/private/tmp/digital-twin-M1-01-browser`. Its behavioral execution requires
browser access; syntax checks alone do not validate those assertions.

M1-01 is **Done following explicit final owner visual/technical approval**. The
owner reviewed three A4 pages in each locale, including the corrected English
Help Lightning entry on page 2. That accepted baseline used template version 4. Generated artifacts are covered separately by M1-02
below, and public downloads remain M1-03. Automated browser rechecks
remain limited by unavailable browser access; see [final verification](docs/verification/M1-01.md)
and historical [Stage A](docs/verification/M1-01-stage-a.md) / [Stage B](docs/verification/M1-01-stage-b.md) evidence.

## Offline fingerprinted CV PDFs (M1-02)

M1-02 is **Done** following explicit final owner visual/technical acceptance.
[Final acceptance](docs/verification/M1-02.md) records the three approved artifacts,
PDF-B01 resolution, verification and accepted limitations;
[Stage A](docs/verification/M1-02-stage-a.md) and
[Stage B](docs/verification/M1-02-stage-b.md) retain detailed evidence.
M1-03 implements standalone verification and manifest-backed downloads on each
ordinary CV page and is **Done following final owner approval (D52)**. See
[final acceptance](docs/verification/M1-03.md),
[Stage A](docs/verification/M1-03-stage-a.md) and
[Stage B](docs/verification/M1-03-stage-b.md) for verification and limitations.

After the approved exact npm/uv dependencies are installed, provision the approved
browser separately from generation, from the repository root:

```sh
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" ./node_modules/.bin/playwright-core install chromium --no-shell
uv sync --project services/knowledge --locked
npm run pdf:generate
```

The approved browser is Chromium 156.0.8078.4 / Playwright revision 1248, with
standard installer companion FFmpeg revision 1013. No OS dependency installation
is authorized. A new platform or changed version/dependency/privilege requirement
must pass the tooling checkpoint first. The browser cache is project-local and
Git-ignored; generation uses only that fixed executable and never installs or
downloads tooling. Node 22.23.3 and the existing Python 3.14.5 environment are required.

Generation validates current public/approved CV input and reviewed locale bundles,
reuses verified current PDFs, or invokes `build:pdf-preparation` and an owned
loopback print server. Preparation uses the separate ignored `.next-pdf/` output,
retains source/translation validation and CSP finalization, and has no download
controls or PDF immutable-cache rules. Its completion record explicitly marks it
preparation-only and not deployable. It prints the existing views at A4 portrait,
CSS 15mm margins, scale 1, backgrounds on and browser headers/footers off. It waits
for fonts and stable print layout and validates PDF structure, every page's A4
size, approved localized text blocks and contact URI annotations using development-only
pypdf. It does not change the CV layout or call AI/provider services.

With the approved environments already available, use this operator sequence:

```sh
npm run pdf:generate  # Only prepares/renders when artifacts need generation; valid files are reused.
npm run pdf:verify
npm run build
npm run start
```

`pdf:verify` is standalone and read-only. It exits nonzero for missing/stale/unsafe
manifests, invalid current approvals/translations, corrupt PDFs or failed inspection;
it never repairs or provisions anything. Local development keeps the CV readable
and omits downloads if current artifacts are unavailable. Production builds fail.

The final build verifies all PDFs before and after compilation, rejects changed
inputs, validates all three rendered links and exact cache rules, and records a
matching `.next/pdf-delivery.json`. Normal start runs existing CSP verification
and `verify:pdf:build`; preparation, incomplete or stale output cannot pass. A raw
`next build` is not the supported publication command. `build:pdf-preparation` is
for generator preparation only; always run the final `npm run build` afterwards.
No build hook generates or repairs PDFs, and no request runs Chromium or Python.

Each CV link selects its validated locale entry, with the manifest URL, download
filename and PDF MIME hint. Native links work without JavaScript. Only the three
validated literal PDF URLs receive `public, max-age=31536000, immutable`; ordinary
HTML, redirects, errors, unversioned paths and the non-public manifest do not.
Run `PDF_TEST_ORIGIN=http://127.0.0.1:3115 node --experimental-strip-types scripts/verify-pdf-delivery.mjs`
against an authorized final local server for HTTP and approved-browser checks.
Temporary evidence defaults to `/private/tmp/digital-twin-M1-03-stage-b-browser`.

Identity is canonical JSON v1/SHA-256 of exactly `sourceHash`, `locale`,
`translationHash`, and `printTemplateVersion`. Filenames use the first 16 hex digits;
the strict v1 manifest retains full input and separate PDF-byte integrity hashes.
`public/cv/ruy-guerra-cv-{locale}-{prefix}.pdf` and
`content/generated/pdf-manifest.json` are generated together and ignored by Git.
Run `npm run schema:pdf` only when intentionally updating the tracked schema.

Staging occurs in an invocation-owned `.cache/pdf-stage-*` directory. Final files
are created without overwriting existing files; the complete manifest is renamed
last, after validation and browser/server shutdown. Failure before that commit
point removes this invocation's promoted files and preserves the previous set.
Cleanup after publication only removes obsolete regular files matching the exact
owned naming policy. Corrupt existing artifacts, malformed manifests and filename
collisions fail closed for operator review. Never delete unrelated files to retry.

To verify fresh rendering after a lifecycle change while preserving a valid published
set, run `npm run pdf:generate -- --verify-render`. It requires all three current
artifacts, renders/inspects three temporary PDFs and discards them without changing
the manifest or immutable files. It is not a reuse-only smoke. The readiness check
has an explicit 15s deadline and rejects failed font faces. Timeout cleanup closes
the context and the owned browser/server; the pinned Playwright lifecycle API retains
a native process handle with bounded owned-only termination fallback. Its temporary
control endpoint binds to loopback only. No existing browser is attached to or killed.

An exclusive `.cache/pdf-generation.lock` rejects concurrent runs. After a hard
process/host termination, inspect owned processes and the manifest before manually
removing an abandoned lock or unreferenced owned files; no automatic PID-based lock
stealing or machine-crash durability guarantee is provided. Routine exceptions
clean owned resources. PDF bytes may contain varying browser metadata; stable
input URLs and validated reuse are guaranteed, not byte-identical rerendering.
System fonts can vary across operating systems; Stage B retains visual review.

## Persistent themes and production CSP (M0-09)

M0-09 is **Done following explicit owner visual approval and final verification**.
See the [final report](docs/verification/M0-09.md) and
[retained Stage A evidence](docs/verification/M0-09-stage-a.md).

To rebrand, edit the public light tokens and private `--_dark-*` palette in
`styles/theme.css`. Shared aliases apply the same dark colors to manual Dark
and the CSS fallback. Typography, spacing, radii and `--print-*` aliases
live there too. Components consume semantic tokens; do not recolor each component
or edit CV facts. Recheck rendered text, muted text, hover/focus and essential
control contrast in both palettes, all locales, narrow screens, 200% zoom/reflow
and print. Print always uses its light aliases regardless of screen selection.

The startup script validates stored preferences before paint. Missing or invalid
preferences resolve to Dark. An explicit System selection follows the OS and
resolves to Light when the media API is unavailable. Working native APIs remain
unchanged. Storage denial leaves controls usable in provider memory; client-side
navigation preserves that choice, but a full document reload cannot persist it
without storage. The disabled server-rendered selector reserves the same space
until hydration; professional content is always rendered. Native select semantics
provide keyboard operation and selected-value announcements.

`npm run build` automatically runs `postbuild` to finalize CSP. Do not ship raw
`next build` output or bypass npm lifecycle scripts. The finalizer validates the
exact pinned framework/output contract, manifest-approved course route inventory,
static/no-revalidation/no-fallback metadata and all emitted HTML. It inserts one
hash-based CSP meta element immediately after `<head>` and preserves all other
HTML bytes. It never edits RSC payloads, JS bundles or other build artifacts.
`prestart` checks finalized artifacts before local production startup. A repeat run verifies existing policies byte-for-byte; stale, missing, duplicate,
unsupported or incomplete output fails. Hashes cover exact inline script/style
text and narrowly decoded style attributes on framework error pages, plus the
pinned provider's temporary transition style. No wildcard scripts, inline event
handlers, `unsafe-inline`, `unsafe-eval`, nonces or dynamic rendering are permitted.

The HTML scanner intentionally accepts a documented subset of Next 16.4.6 output:
complete UTF-8 documents, a reviewed element allowlist, quoted or boolean attributes, ordinary comments,
script/style/title/textarea raw text, and the inert SVG/path global-error icon.
Unsupported embedding/foreign/raw-text structures fail rather than being guessed.
The current build emits 18 public documents and two framework error documents.

Useful checks against a freshly started production server on port 3109:

```sh
fnm exec --using=22.23.3 npm run verify:csp
fnm exec --using=22.23.3 npm run verify:csp:production
fnm exec --using=22.23.3 npm run test:themes:browser
```

The browser check uses an existing isolated Chrome CDP endpoint at
`http://127.0.0.1:9239`; it installs or launches nothing. `THEME_TEST_ORIGIN` and
`THEME_TEST_CDP` may select other authorized loopback ports. It opens and closes
its own tabs, seeds synthetic preferences in that local origin, and generates a
small ignored gallery under `browser-output/M0-09/`. Do not point it at a personal
browser profile. Chrome emulation includes 720px/DPR-2 reflow as a 200%-equivalent
check; it does not certify physical-device/native browser zoom or screen readers.

Revisit the scanner, static route inventory, hash extraction and effective served
responses on any Next.js/provider upgrade, new page family, new inline script/style
or source of runtime HTML. Recheck client transitions, prefetch, error responses,
first paint and policy negative controls. Hosting selection must verify that the
adapter ships these finalized HTML bytes without regenerating documents; stop if
it cannot. A future HTTP-header CSP must replace/reconcile this mechanism explicitly
rather than accidentally stacking independent policies. Meta CSP cannot provide
`frame-ancestors`, CSP reporting/Report-Only, or all header-only protections, and
cannot govern anything parsed before the meta. See the
[hosted release evidence](docs/verification/M1-19.md) for deployment checks.

Open the local visual review directly on macOS:

```sh
open "/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-09/index.html"
```

## Offline source normalization (M0-10)

M0-10 is **Done following explicit final owner technical approval**.
The corrected package and [final verification](docs/verification/M0-10.md) pass
all technical gates, including the exact CLI command without an import-path
workaround. The read-only CLI validates every registered source before emitting
only public/approved CV/course documents. It performs no indexing, provider call,
network fetching, database access or public-content writes.

Use Python **3.14.5** and uv **0.12.3**, from the repository root:

```sh
UV_PYTHON_DOWNLOADS=never uv sync --locked --project services/knowledge
env -u PYTHONPATH uv run --locked --project services/knowledge python -m knowledge.cli normalize
```

The first command installs the local `digital-twin-knowledge` package and approved
locked dependencies into `services/knowledge/.venv`. A fresh machine needs registry
access for external dependency wheels; do not download a different interpreter.
For offline operation after preparation, add `--offline` to uv commands or set
`UV_OFFLINE=1`. No manual import-path configuration is needed.

The project uses the owner-approved build-only `uv_build==0.12.3` backend with
`module-name = "knowledge"`, `module-root = "src"`. Matching uv 0.12.3 uses its
bundled backend. The lock records the local project as editable; M1-04 adds the explicitly approved tokenizer
graph while preserving every earlier external package record. Standard editable installation keeps source
under `services/knowledge/src/knowledge`; no application sys.path manipulation.
A blanket `--no-build` would prevent initial installation of the local project,
so it is not part of the current setup command. Only the local pure-Python package
is built; external dependencies use their reviewed wheels.

Output is one deterministic JSON array on stdout. Exit 0 means the entire registry
validated; exit 1 is a safe source/normalization failure with empty stdout; exit 2
is invalid CLI usage. `--root PATH` selects a repository/fixture root, whose sole
publication authority remains `content/sources.yaml`. There is no output-file flag;
normalization serializes fully before writing stdout. Callers must check exit
status before consuming output or promoting a redirected file.

Normalized-document v1 envelopes contain the manifest `source`, `sourceLocale`,
exact-byte `provenance.rawSourceHash`, `contentHash`, `canonicalJsonVersion: 1`,
`schemaVersion: 1` and structured `document`. See the unchanged
[envelope schema](contracts/normalized-document.schema.json). Nested CV/course
payloads match existing TypeScript contracts. CV hashes exclude their own hash
field; course hashes apply canonical JSON v1/SHA-256 to the complete parsed course
payload. These are distinct from translation/corpus/context/embedding hashes.

Run tests with the existing pinned Node runtime for live TypeScript comparisons:

```sh
fnm exec --using=22.23.3 env -u PYTHONPATH PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never uv run --locked --offline --project services/knowledge python -m pytest -c services/knowledge/pyproject.toml -q
```

pytest no longer inserts src into the import path. CLI subprocess tests use the
installed package, and separate smoke tests launch the exact uv command with
ambient import-path configuration removed. Isolated Python checks installed
metadata/import origin; a poison ambient package cannot supply or mask an import.
Tests cover real/synthetic files, all-or-nothing errors and publication filtering;
Python socket access is denied during normalization checks. No paid services.

Safe diagnostics omit source values/excerpts and underlying tracebacks. Private
contact fields/links fail validation; arbitrary prose still needs editorial review.
Learning progress and publication approval remain independent. Initial implementation
and artifact provenance: [Stage A report](docs/verification/M0-10-stage-a.md).

### Offline semantic chunks (M1-04)

M1-04 is **Done**, with explicit final owner approval and verified B01 closure
([verification](docs/verification/M1-04.md)). It adds an
independent offline `chunk` operation; normalized-document v1 and `normalize`
output remain unchanged. No embeddings, provider calls or database writes occur.

After the approved locked dependency setup above, explicitly provision the single
approved public tokenizer artifact once:

```sh
UV_PYTHON_DOWNLOADS=never uv run --locked --project services/knowledge python -m knowledge.provision_tokenizer
```

This explicit preparation operation fetches only `tokenizer.json` from
`MongoDB/voyage-context-4` at revision
`8ca946072a18e398cd61f2ad0243b56d0350b1db`. The official `voyageai` alias resolves
to this repository. Expected size: 7,031,645 bytes; Git blob:
`443909a61d429dff23010e5bddd28ff530edda00`; SHA-256:
`c0382117ea329cdf097041132f6d735924b697924d6f6fc3945713e96ce87539`.
It stores verified bytes under the Git-ignored project-local directory
`services/knowledge/.cache/tokenizers/voyage-context-4/<revision>/tokenizer.json`.
An existing artifact is verified without downloading again. No model weights,
account/key or remote Python code is required. Missing/corrupt artifacts fail;
normalization, chunking and tests never implicitly provision them.

Then run offline:

```sh
env -u PYTHONPATH uv run --locked --offline --project services/knowledge python -m knowledge.cli chunk
```

The output is one canonical JSON artifact and newline. All registered sources
validate first; only public/approved sources contribute evidence. The entire
artifact validates before stdout. Source, tokenizer, citation or contract failures
return exit 1 with empty stdout and redacted English stderr; invalid arguments
return exit 2. `--root PATH` selects publication inputs, not a tokenizer download
or alternative authority. There is no implicit artifact-output file. Set
`PYTHONDONTWRITEBYTECODE=1` if Python bytecode cache writes must also be disabled.
Shell redirection remains the caller's responsibility, not an atomic file API.

The exact pinned `tokenizers==0.23.3` encoder counts complete text including its
canonical factual attribution. Padding/truncation are disabled and the approved
artifact adds zero special tokens. Target 350–600 tokens; hard maximum 800.
Short semantic units remain short. Oversized bodies split without overlap, with
AST/list/paragraph/sentence/whitespace preference and conservative Unicode-safe
fallback. Fragment bodies reconstruct their semantic unit exactly; split Markdown
fragments are evidence text, not independently renderable Markdown documents.

CV employment/capability/section bodies are emitted once. Course module groups
contain distinct syllabus/progress/exercise categories; empty exercises/notes emit
no evidence. Provenance references normalized fields, not invented raw line spans.
Citations preserve evidence identity separately from validated rendered anchors.

[Chunk](contracts/chunk.schema.json), [group](contracts/context-group.schema.json)
and [artifact](contracts/chunk-artifact.schema.json) contracts are version 1.
JSON Schema checks structure; `validate_artifact` additionally binds output to the
supplied authoritative normalized sources and recomputes extraction, coverage,
counts, identities, citation destinations, ordering and hashes. It must receive
fresh manifest-resolved envelopes, never caller-asserted publication approval.
Developers can explicitly regenerate the new schemas with
`python -m knowledge.schema_chunks` inside the approved environment.

Stable keys use source/unit identity and fragment ordinal, never content hashes
or timestamps. Repartitioning can renumber later fragments within the same unit.
Revision/content/context/input hashes have separate meanings; a changed effective
group member invalidates every member's embedding-input hash. Unchanged groups
retain their effective hashes despite document-wide revision changes. Tokenizer,
preprocessing and requested-profile fingerprints are explicit. The Voyage
1024-dimensional document profile is configuration only; no account/API validation
is claimed. The 32K local group-text check is a planning constraint, not proof of
provider billing, server prompt overhead or live request acceptance (M1-05).

The universal lock retains `httpx2-jsfetch==1.0` only under
`sys_platform == 'emscripten'`. It is not a direct dependency and is not installed
on this macOS host. Its conditional-lock approval is not a full source-code audit.
See [Stage A verification](docs/verification/M1-04-stage-a.md) for dependency,
artifact, security, execution and regression evidence.

## Incremental corpus preparation

`npm run rag:index -- --mode prepare` and `npm run rag:index -- --mode dry-run`
include a credential-free, full-corpus embedding estimate. An authorized caller
can also use the read-only Python review to compare the candidate against a
ready release and see reused, recomputed and removed groups before transmitting
any input. [Indexing runbook](docs/indexing-setup.md#incremental-embedding-workload-m2-01)

For a reviewed revision, the guarded admission commands bind the exact candidate,
source snapshot, prior database authority and incremental workload to one owner
authorization. A fresh reconciliation capability resolves interrupted attempts
from persisted evidence. The ready corpus identity can then enter protected
release preparation. [Admission runbook](docs/indexing-setup.md#guarded-release-admission-m2-02)
