# M0-06 Stage A verification — CV locale bundles and draft translations

Historical Stage A record. The later explicit owner approval and final validation
are recorded in [M0-06 Stage B verification](M0-06.md); the pending-approval states
and expected failures below describe Stage A, not the current bundle status.

Date: October 19, 2026. Task status: **In progress — awaiting explicit owner
editorial approval**. Stage A implements infrastructure and prepares drafts only;
no final approval or M0-06 completion is recorded.

## Source, scope and prerequisites

Read AGENTS.md, specification V1.10's Section 7.1 translation/routing contracts,
privacy/testing requirements, implementation-plan tooling checkpoint and M0-06
requirements. Inspected M0-02 parser/schema/hash/CLI/tests, M0-04's approved source
manifest/content/evidence, and M0-05's request/routing implementation and evidence.
M0-02, M0-04 and M0-05 are Done. The initial working tree was clean.

The exact approved sources remain unchanged:

| File                                                        | Raw SHA-256 before and after Stage A                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| `content/cv.md`                                             | `fcb651fd8d3dc52870416f7c0d31207efb1e7f2a352e0329fc578f7606d7d038` |
| `content/sources.yaml`                                      | `33e59ad09efb662f73c2a4fb35c69e2aa7928e2288ec2543791d5de7f7cbedca` |
| `content/courses/ai-engineer-core-track-llm-engineering.md` | `411e60e0d3c36ec34cc7db6ea0fa002e17a672920619af31c36c5f59c70fe317` |

The canonical CV matches M0-04's revision, including Chegg ending December 2025,
the approved email/LinkedIn, broad location Turin, Italy, Portuguese Native,
English Professional and Italian Intermediate proficiency. Its normalized
`contentHash`, copied unchanged into every bundle's `sourceHash`, is
`82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`.

No factual correction, additional experience, course claim, achievement, degree,
CEFR level or skill was inferred. No private number was requested or used;
negative privacy tests use synthetic data only. The complete draft text was
reviewed against the source for omissions, claim inflation, preserved contacts,
technology names, chronology and language levels; this agent check is not owner
linguistic approval.

## Tooling checkpoint (D15)

Existing approved tools suffice. Reused D09–D14's still-valid assessments and
approvals without new installation, connection or external configuration.
Inspected current session Skill/plugin/callable tool availability and actual local
versions with `fnm exec --using=22.23.3 npm ls --depth=0`. No additional tool had a
concrete benefit warranting installation for this local contract/editorial task.

| Tools / maintainer / official source                                                                                                                                                                                                                    | Stage A mapping and recommendation                                                                                                                                           | Scope, permissions, trust, compatibility and costs                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Installed Zod 4.6.7 / [Zod maintainers](https://github.com/colinhacks/zod), mdast-util-from-markdown 2.1.0 / [syntax-tree](https://github.com/syntax-tree/mdast-util-from-markdown), existing YAML 2.9.1 / [Eemeli Aro](https://github.com/eemeli/yaml) | **Strongly recommended reuse** for strict bundle schemas, Markdown structure and existing source/manifest contracts; M0-06.                                                  | Existing project-local MIT/ISC dependencies. Local file/data parsing only, no secrets/accounts/network translation; prior license/maintenance review retained.                                                                 |
| Existing Node 22.23.3/npm 10.9.9, built-in crypto/fs/child processes; Vitest 5.0.5/Vite 8.3.4, TypeScript 5.9.3, ESLint 9.39.5, Prettier 3.9.10                                                                                                         | **Strongly recommended reuse**, T07/T08: deterministic hashes, explicit local CLI and focused unit/integration checks.                                                       | Existing pinned runtime and project tooling; no new package or install scripts. Local compute only; D08 remains unchanged.                                                                                                     |
| Installed Next 16.4.2 bundled testing documentation / Vercel, [official guidance](https://nextjs.org/docs/app/guides/ai-agents)                                                                                                                         | **Reused T15**: read `node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`; pure logic/CLI tests fit this task, no async RSC test or browser installation needed. | Read-only local docs; no copy/download or new documentation Skill. T14 remains available/approved but is not applicable: no React/Next rendering/data-flow code was changed.                                                   |
| Translation services, AI/provider SDKs, new Skills/MCP connections, UI/browser test packages                                                                                                                                                            | **Not recommended for Stage A setup**; existing tools suffice.                                                                                                               | No external account, paid API, provider key, publication permission or new dependency proposed. Deferred tools remain inactive. Drafts were prepared in this authorized assistant session, not through a new external service. |

No dependency or lockfile change occurred. `npm ls` retains the same two optional
extraneous platform entries (`@emnapi/runtime`, `@img/sharp-wasm32`) recorded in
previous tasks. No audit was rerun: D14's clean production and failing full audits
are historical evidence, not fresh Stage A audit results. D08's exact lint chain,
local-only scope, no-bypass restrictions and **November 19, 2026 or M1-17,
whichever comes first** deadline remain intact; no lint rootDir configuration,
untrusted glob input, advisory waiver or new exception was introduced.

## Architecture and approval boundaries

- Added strict versioned bundle schema/JSON Schema plus canonical-field extraction,
  materialization, hashing, synchronization, edit and validation functions. The
  canonical document is selected through the existing manifest-only resolver;
  unapproved sources cannot generate/validate publication bundles.
- There are 39 translatable fields. Stable section IDs identify titles/bodies and
  employment roles; a full URL SHA-256 identifies each link label independently of
  link ordering. Blank section bodies are not fabricated as translation fields.
  Nontranslatable metadata, identifiers, company names, locations, contact values,
  dates and ordering remain canonical. All duplicated views (`sections`,
  `experiences`, `skills`, `projects`) derive from the same fields.
- Hashes use canonical JSON v1 (sorted object keys, ordered arrays, NFC/LF text).
  `sourceHash` equals M0-02's normalized content hash; each field has a
  `sourceTextHash`. `translationHash` binds schema/generator version, locale,
  source revision, translator/prompt provenance, field texts/source hashes and
  localized content. Review metadata is excluded to avoid circular hashes.
- Canonical English is a deterministic exact copy, not an AI translation.
  Its fields inherit canonical source approval as `reviewed`, with null field
  review and bundle translation approval records; no new owner translation review
  is claimed. Translated fields need actual review evidence binding their exact
  source-text and translated-text digests. Root approval must identify the owner,
  exact source/translation hashes and actual decision evidence. Evidence is an
  editorial attestation in the repository, not cryptographic identity proof.
- New/source-changed fields reset to source text and `needs-review`; unchanged
  fields retain text and valid review stamps. Obsolete fields are removed. Any
  changed source document invalidates whole-bundle approval, even when all
  translatable text is unchanged. Editorial edits clear changed-field reviews and
  bundle approval. Synchronization refuses corrupted fingerprints/current
  protected data rather than silently blessing edits.
- Validation requires exact field coverage/current hashes, strict schemas, safe
  Markdown with preserved node/format/list/link/code structure, preserved numbers
  and selected protected name/technology occurrence/order, and exact derived
  content. It cannot mechanically prove semantic equivalence, seniority or
  linguistic fluency; those remain owner review responsibilities. The lexical
  guard is deliberately bounded, not a general named-entity or fact-checking AI.
- `translate:cv` is an explicit local synchronization/edit command; it has no
  translation-provider path and never grants approval. Inputs are preflighted
  before writes; artifact paths allow only three locales and reject symlinks.
  Per-file writes use exclusive temporary creation and rename. This does not
  claim an atomic multi-file production-release transaction.
- `check:translation-drafts` is explicitly separate from release validation.
  `validate:translations` requires reviewed target fields and exact owner approval.
  `prebuild` runs that release gate, so ordinary `npm run build` is blocked while
  these drafts await approval. No direct Next compilation was run to bypass it.
- `review:translations` exports complete readable Markdown CVs and SEO text. These
  are derived editorial aids, explicitly marked draft where appropriate, never
  registered or consumed by public routes. Existing bootstrap pages/UI messages
  were not changed. No M0-07 consumer/page, provider adapter, PDF or CI deployment
  was implemented.

## Actual verification

All npm commands used `fnm exec --using=22.23.3`; no install command was run.

| Command/check                      | Actual result                                                                                                                                                                |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run schema:translations`      | Exit 0; writes `contracts/cv-translation.schema.json`; test checks exact schema export equivalence.                                                                          |
| `npm run translate:cv`             | Exit 0; generates/synchronizes all three real bundles without changing the source or granting approval. Repeated generation retains draft text and fingerprints.             |
| `npm run check:translation-drafts` | Exit 0; all three real bundles pass schema/current-source/coverage/protected-data checks without release approval.                                                           |
| `npm run review:translations`      | Exit 0; exports complete en-US, pt-BR and it-IT readable Markdown copies.                                                                                                    |
| `npm test`                         | Exit 0; 250 tests across five files, including 48 new translation/generation/schema/CLI cases and all 202 pre-existing tests.                                                |
| `npm run typecheck`                | Exit 0; generated route types and strict TypeScript pass.                                                                                                                    |
| `npm run lint`                     | Exit 0; no warnings.                                                                                                                                                         |
| `npm run format:check`             | Exit 0; full repository including generated bundles, contract and documentation.                                                                                             |
| `git diff --check`                 | Exit 0.                                                                                                                                                                      |
| Source/task preservation checks    | Exact CV/course/manifest hashes match M0-04; specification, AGENTS.md, dependencies/lockfile, existing locale code and all other task statuses/release checklists preserved. |

**Expected pending-approval failures, not passing checks:**

| Command                         | Actual result and cause                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:translations` | Exit 1: en-US passes; pt-BR and it-IT each report `Translated fields still need owner review`.                                                                            |
| `npm run build`                 | Exit 1 in `prebuild` for the same two intentionally unreviewed drafts. Next production compilation is not reached; a successful production build remains pending Stage B. |

Tests exercise deterministic source copying and whitespace, stable identifiers,
source/translation changes, preserved unchanged reviews, field addition/removal,
missing/extra fields, source/field/content fingerprints, exact root approval,
field review evidence, canonical chronology/company/contact/ID/order integrity,
Markdown destinations/structure/code, technology/numeric guard failures,
synthetic private-contact rejection with safe errors, schema rejection, assistant
prompt provenance, review exports, runtime locale safety and symlink refusal.
CLI tests use isolated temporary projects, demonstrate real draft rejection and
synthetic fully reviewed success, enforce manifest approval, retain prior files on
invalid input, and reject filename/locale mismatches and stale sources. Synthetic
review metadata exists only inside tests; it is never applied to owner bundles.

Initial typecheck caught nullable Markdown image alt typing and nested-discriminant
narrowing in the manifest result; both were corrected. One full-suite CLI test
exceeded Vitest's default five-second limit while spawning several real Node
processes (other assertions passed). Only those CLI cases now have bounded
15/20-second allowances and individual child processes have ten-second limits;
no production timeout, assertions or validator rule was weakened. The final
suite passes. No external AI, paid evaluation, browser matrix or coverage quota
was used.

## Current bundle status and owner deliverables

All three root `approval` records are null. Portuguese and Italian each have
**39 needs-review fields and zero reviewed target fields**. No signatures,
review timestamps or approval IDs were fabricated. Canonical English passes
release validation by exact approved-source derivation; this does not approve
translated locales or a release.

The complete translations, exact revision hashes, potentially ambiguous wording
and the precise pending owner decision are in the
[editorial review package](../review/M0-06-editorial-review.md):

- [Complete Brazilian Portuguese CV](../review/cv.pt-BR.md)
- [Complete Italian CV](../review/cv.it-IT.md)
- [English source-language review copy](../review/cv.en-US.md)

Italian degree types retain Master/Bachelor of Science instead of asserting an
Italian qualification equivalence. Geographic/Remote strings stay canonical as
protected metadata, product/feature/technology names retain their source spelling,
and proficiency is not converted to fluency or CEFR claims. The owner should
review these choices with all substantive text and SEO. If any wording changes,
regenerate the review copies and approve the new exact hashes instead.

Created: four `lib/cv` translation modules, four CLI scripts, one JSON Schema,
three locale bundles, three complete review copies, the editorial review index,
48 tests in one new test file, and this report. Modified: package scripts, README
workflow and the implementation plan's D15/M0-06 Stage A evidence. No source,
manifest, course, UI message, existing rendering code, dependency, lockfile,
previous verification report or unrelated task was modified.

M0-06 stays **In progress**. Stage A stops here. Finishing requires explicit owner
approval of the linked pt-BR and it-IT revisions for the recorded sourceHash,
recording actual revision-bound evidence, then passing release validation and the
gated production build. M0-07 remains unauthorized and not started. No commit,
push, deployment or release checklist completion occurred.

## File inventory

Created:

- `lib/cv/localize.ts`
- `lib/cv/translation-schema.ts`
- `lib/cv/translation-files.ts`
- `lib/cv/translation-review.ts`
- `scripts/translate-cv.ts`
- `scripts/validate-translations.ts`
- `scripts/review-translations.ts`
- `scripts/generate-translation-schema.ts`
- `contracts/cv-translation.schema.json`
- `content/generated/cv.en-US.json`
- `content/generated/cv.pt-BR.json`
- `content/generated/cv.it-IT.json`
- `tests/unit/translations.test.ts`
- `docs/review/cv.en-US.md`
- `docs/review/cv.pt-BR.md`
- `docs/review/cv.it-IT.md`
- `docs/review/M0-06-editorial-review.md`
- `docs/verification/M0-06-stage-a.md`

Modified: `package.json` (scripts only), `README.md`, `IMPLEMENTATION_PLAN.md`.

## Final Stage A editorial refinements — October 19, 2026

The owner reviewed the initial drafts and requested targeted wording changes;
this is not final translation approval. Re-read applicable project instructions,
translation contracts, D15 and the existing field-edit CLI. Existing approved
local tools and the D15 assessment remain sufficient within unchanged scope;
no additional package/Skill/MCP/service/setup is needed. This is a data/document
edit with no React work; T14 is not applicable. The initial Stage A implementation
and all pre-existing working-tree changes were preserved.

Applied to actual bundle fields with the existing pipeline, not directly to the
Markdown review copies:

- `it-IT:summary.body`: replaced the distributed-team sentence with
  “Ho lavorato in team distribuiti e multidisciplinari, collaborando con product
  manager, designer e ingegneri backend per realizzare soluzioni frontend
  affidabili e facili da mantenere.” The matching qualification mention now uses
  the canonical `Master of Science in Physics` name for consistency with Education.
- `it-IT:experience-rsp-technology-do-brasil.body`: replaced the last bullet with
  “Ho realizzato e consegnato sistemi software adottati da clienti aziendali.”
- `it-IT:education-master-physics.title` and
  `it-IT:education-bachelor-physics.title`: now exactly `Master of Science in Physics`
  and `Bachelor of Science in Physics`. No Italian qualification equivalence is
  claimed.
- `pt-BR:experience-chegg.body`: replaced only the introduction with
  “Contribuí para o desenvolvimento frontend de uma plataforma educacional de
  grande porte utilizada por estudantes em todo o mundo.”

Updated draft translation hashes:

| Locale | Initial Stage A hash                                               | Refined Stage A hash                                               |
| ------ | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| pt-BR  | `2419127527f222c759db9de19e7d45b5ed55035b560a220351cbe5cd2db2659e` | `aea13fb89afb5a7f44c696416fe726c01f91cab073a1d750d9109ca0597be700` |
| it-IT  | `ec7dd2080e8a0b84359791bd3b1d70464ebcd557aee99266844b25e23c8e6132` | `c2f721d9d2f8836e5e3c361a5794cf95300b887a796d789d41a579bbf64d57a1` |

SourceHash stays
`82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`.
English bundle and review-copy bytes are unchanged. Both target locales retain
39 needs-review fields, null field-review records and null bundle approval.
Protected metadata, dates, employers, locations, technologies, contacts/URLs,
source-text fingerprints, stable keys and key ordering are unchanged.

Actual refinement commands (all npm commands prefixed
`fnm exec --using=22.23.3`):

| Command/check                                                                      | Result                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run translate:cv -- --edits /private/tmp/digital-twin-M0-06-edits-it-IT.json` | Exit 0; four exact Italian source fields updated and dependent views/hashes rebuilt.                                                                                                                                                                                                        |
| `npm run translate:cv -- --edits /private/tmp/digital-twin-M0-06-edits-pt-BR.json` | Exit 0; one exact Portuguese source field updated and dependent views/hashes rebuilt.                                                                                                                                                                                                       |
| `npm run review:translations`                                                      | Exit 0; readable copies regenerated from bundles; only pt-BR/it-IT copies changed.                                                                                                                                                                                                          |
| `npm test -- tests/unit/translations.test.ts`                                      | Exit 0; 48 focused generation/schema/validation/CLI tests passed. No new tests needed for these editorial substitutions.                                                                                                                                                                    |
| `npm run check:translation-drafts`                                                 | Exit 0; all three bundles pass schema/current-source/protected-fact checks.                                                                                                                                                                                                                 |
| `npm run validate:translations`                                                    | Expected exit 1; English passes, both target locales still require owner review. Gate and implementation unchanged.                                                                                                                                                                         |
| `npm run format:check` and `git diff --check`                                      | Exit 0.                                                                                                                                                                                                                                                                                     |
| Before/after assertions                                                            | Only the five authorized target fields changed; original field order, sourceTextHash values and sourceHash preserved. Only the two target bundles, two regenerated target review copies, review index, this report and related D15/M0-06 plan evidence changed from the starting workspace. |

No code, schema, dependency, source, manifest, course or approval logic changed.
No production build was rerun for this data-only refinement; it remains gated by
the demonstrated expected approval failure. M0-06 stays In progress and all other
task statuses/checklists are preserved. No commit, push, deployment, paid API or
external service operation occurred. The revised hashes in the editorial review
package are the exact drafts awaiting final owner approval.
