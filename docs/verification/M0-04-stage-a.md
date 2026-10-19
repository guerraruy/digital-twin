# M0-04 Stage A — Canonical CV draft review

Date: October 19, 2026. Status: **Draft awaiting owner review**.
M0-04 is not complete; its plan status and release checklists remain unchanged.

## Authorization and source

The owner authorized preparation and validation of `content/cv.md` only, using
`/Users/ruyguerra/Documents/Ruy_Guerra_CV.pdf`, with the explicit correction that
Chegg employment ran from September 2023 through December 2025. The source PDF
exists, is readable, is 145,491 bytes, and has three extractable pages. All three
pages were read locally. The PDF and photograph were not copied into the project.
No external service received the PDF or its contents.

The draft is a transcription of the supplied professional claims, subject to the
owner's editorial review, not independent verification of employment, degrees,
skills, or outcomes. Specification examples were not used as personal evidence.

## Tooling checkpoint

Reviewed AGENTS.md, relevant specification Sections 7–7.2 and 16.1, plan Section 1
and M0-02–M0-04, the implemented CV/course schemas, parsers, fixtures, validators,
CV tests, and existing M0-02/M0-03 reports. Current session capabilities were
reviewed; no account connector or remote research was needed. Reused the prior
D09–D11 dependency assessments. No new owner tooling decision was requested or
inferred, and the plan register was preserved as explicitly requested.

- Existing approved Node 22.23.3 and project dependency versions were verified
  with `fnm exec --using=22.23.3 node --version` and `npm ls --depth=0`.
  Zod 4.6.7, YAML 2.9.1, mdast-util-from-markdown 2.1.0, Vitest 5.0.5, and
  Prettier 3.9.10 remain available. Existing approved tools suffice for validation.
- Applied the available PDF skill for source reading. Poppler and Python
  `pypdf`/`pdfplumber` were unavailable in the checked runtime. Existing Apple
  PDFKit with installed native compiler/runtime extracted the text locally,
  filtering numeric contact patterns in memory before tool output. Swift's first
  module initialization was slow; an Objective-C helper using the same PDFKit
  API completed extraction, and the Swift extraction subsequently completed too.
  Temporary helpers/cache stayed under `/private/tmp/digital-twin-cv-review`;
  no raw extracted text file or page image was retained in the repository.
- Strongly recommended reuse: existing project parsers/CLI/tests and local PDF
  reading. No new package, dependency, Skill, plugin, MCP connection, configuration,
  installation, or paid service was proposed or used. React guidance is not
  applicable to this content-only change. Deferred integrations remain inactive.
- The previously recorded two extraneous optional-platform packages remain.
  No audit was rerun and no security acceptance was broadened.

## Draft contents and edits

The draft has English metadata, `sourceLocale: en-US`, editorial
`updatedAt: 2026-10-19`, a presentation slug, required SEO text, and 17 stable
identified sections. Six skill groups and four employment entries are parsed.

The summary, professional claims, six skill categories, employment descriptions,
two UNICAMP Physics degrees, and Portuguese/English proficiency descriptions come
from the PDF. The personal brand statement is retained within Summary.

Changes from the PDF:

1. Chegg `Present` becomes `2025-12`, as explicitly confirmed by the owner;
   the September 2023 start remains `2023-09`.
2. Chegg's introductory `Contribute` becomes `Contributed`. Its achievement
   bullets were already in past tense and remain so.
3. Employment months are serialized as `YYYY-MM` in explicit
   `yaml cv-experience` blocks; all other employment dates, company names, and
   job titles are preserved.
4. PDF wrapping, bullet glyphs, apostrophes, and dash typography are adapted to
   Markdown. The extracted `high-traﬃc` ligature becomes `high-traffic`; no
   substantive claim is changed. Stable IDs and grouping are editorial structure.
5. Required SEO title/description are derived from the source headline/summary;
   they introduce no additional factual claims. The update date is this draft's
   editorial date, not an employment or qualification date.
6. Personal location and contact details are withheld. `links: []` is explicit;
   optional email, site URL, location, and availability are absent. The candidate
   email, LinkedIn profile, and broad location are listed in the owner-facing
   review response for approval, not embedded in canonical content.

No course, personal learning project, certification, AI Engineer qualification,
or new metric was added. The source-supported Chegg claim about AI-powered
assessment interfaces remains a professional frontend contribution; it does not
assert AI model development or a broader AI engineering qualification.

## Employment confirmation table

| Employer                 | Source job title                     | Draft period                               |
| ------------------------ | ------------------------------------ | ------------------------------------------ |
| Chegg                    | Senior Software Engineer (React)     | 2023-09 to 2025-12; end corrected by owner |
| Help Lightning           | Senior Software Engineer (React)     | 2020-09 to 2023-08                         |
| Avatria                  | Software Engineer (React)            | 2019-04 to 2020-09                         |
| RSP Technology do Brasil | Senior Software Engineer / Architect | 2003-01 to 2019-04                         |

RSP's `S2 System — Lead Architect & Developer` is preserved as a description of
work within that employment, not a separately invented employment period.

## Editorial review still required

- Confirm the employment table, including same-month transitions in April 2019
  and September 2020; month precision cannot establish exact overlap or handover.
- The `10+ years`, `Expert`, millions-of-users reach, technical-debt reduction,
  performance/load-time improvements, customer satisfaction, mentoring outcomes,
  customer engagement/conversion potential, and corporate adoption statements
  are preserved source claims. The PDF supplies no supporting measurements or
  independent corroboration. Owner review should confirm wording or authorize
  changes; no numerical results were inferred.
- Confirm whether the source's `largest independent tire retailer in the US`
  description and other superlatives remain appropriate. No external fact check
  was authorized or performed; this statement remains source-attributed draft
  content awaiting review.
- RSP's 2003–2019 period covers multiple technologies, but the PDF gives no
  technology-specific dates. The draft does not claim that React/Node.js were
  used for that entire period. Additional chronology would require owner facts.
- Education has no award dates; none were invented. Language levels remain the
  PDF's wording, without CEFR levels or assessment claims. No Italian proficiency
  was inferred from location.
- Current employment, activity after December 2025, and availability are not
  supplied. No unemployment or availability statement was inferred.
- The personal brand statement repeats parts of Summary. Shortening it, changing
  headline/skill positioning, adding education dates, or adding impact evidence
  are editorial suggestions only; they have not changed the source claims.
- Approve or reject each candidate contact channel and the optional broad
  location separately. No website/GitHub profile URL was supplied by the PDF;
  none was inferred from tool names or repository ownership.

## Verification

All Node/npm checks used `fnm exec --using=22.23.3`.

| Actual command/check                                                | Result                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                               | Exit 0; 17 sections; hash below.                                                                                                                                                                                                       |
| `npm test -- tests/unit/cv.test.ts`                                 | Exit 0; 1 test file, 72 tests passed. Covers schemas, parsing, semantic constraints, normalization, and CLI privacy regressions with synthetic data.                                                                                   |
| `node node_modules/prettier/bin/prettier.cjs --check content/cv.md` | Exit 0; formatting passes.                                                                                                                                                                                                             |
| Read-only draft parse/assertions                                    | Exit 0; parsing BOM/NFD/CRLF variants yields identical normalized data/hash; optional contact/location/availability fields absent, links empty, and no email or URL in canonical source. Four employment entries and six skill groups. |
| `git diff --check`                                                  | Exit 0.                                                                                                                                                                                                                                |
| Preservation review                                                 | Manifest remains absent; instructions, specification, plan/checklists, dependencies, application code, parsers, and tests unchanged.                                                                                                   |

Validated canonical content hash:

```text
2d812ae6456dd4ea5b9be2ab0c4a5bc1dc7b1f1728c2ae6e94cc6e5ebe928c53
```

Manual source-to-draft review covered all three PDF pages and privacy exclusions.
The focused privacy assertions do not claim universal detection of sensitive text;
the canonical source was also reviewed manually. No real private number was used
in tests. No new tests, binary evidence, original photograph, or PDF were added.

`validate:courses`, full application tests/build, downstream page/PDF/RAG checks,
and audits were not run: no manifest, course, application, or dependency changes
were made. Existing CV tests provide the requested focused verification.

## Publication boundary

The CV is unregistered and awaits explicit owner editorial approval. No manifest
was created or modified, no source was marked public/approved, M0-04 was not marked
Done, and no commit, push, deployment, source publication, or external account
operation occurred. A later separate authorization is required to register the
approved content. The first real course and remaining M0-04 acceptance criteria
are outside this Stage A CV draft.
