# M1-01 Stage A — shared A4 print view

**Current task status: Done (D45).** Explicit final owner acceptance and fresh
checks are recorded in [final verification](M1-01.md). This Stage A report is
historical; its In progress/pending statements describe the earlier checkpoint.

Date: October 20, 2026. **M1-01 In progress; not Done.** The owner explicitly
authorized Stage A implementation after the read-only assessment (D40). Stage B
visual verification and explicit final owner approval remain mandatory. This
report does not establish MVP/V1 readiness.

## Governance and tooling checkpoint

Read AGENTS.md, the M1-01 task and Section 1 tooling records, specification
Sections 13 and 14, relevant M0-07/M0-09 final and Stage A evidence, current
CV content contracts/renderers, theme infrastructure and CSP scripts. The
approved assessment remains applicable; no material tooling need changed.

| Approved tool                                                                      | Availability, scope and recommendation                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js 16.4.2 / React 19.3.1                                                      | Installed project dependencies; Vercel/React, MIT. Strongly recommended reuse for static server-rendered routes. No new credentials, access or cost.                                                                                                       |
| Tailwind 4.3.3 / built-in CSS Modules                                              | Installed; Tailwind Labs/Vercel, MIT. Strongly recommended reuse; no new styling engine.                                                                                                                                                                   |
| T14 React Best Practices                                                           | Installed project-local Vercel MIT skill, metadata 1.0.0, pinned provenance in Section 1.6/D02. Applied shared server rendering, per-request caching, narrow tracing and serialization guidance.                                                           |
| T15 Next.js bundled guidance                                                       | Read task-relevant CSS/fonts/metadata guidance under `node_modules/next/dist/docs/`; no documentation installation/download.                                                                                                                               |
| Existing Node 22.23.3/npm 10.9.9, validators, Vitest, TypeScript, ESLint, Prettier | Reused project tools; strongly recommended, no added package or permission.                                                                                                                                                                                |
| Existing Chrome / Node browser harness approach                                    | Chrome 155.0.8059.85 is installed, but no active session was reachable at the checked CDP endpoints. Browser inventory previously exposed no connected surface. Reuse remains recommended when available; no browser was launched, installed or connected. |

Official sources and candidate evaluations remain in the approved assessment
and plan: [Next.js](https://github.com/vercel/next.js),
[React](https://github.com/facebook/react),
[Tailwind](https://github.com/tailwindlabs/tailwindcss),
[T14](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices).
Existing approved tools suffice. Inter assets remain optional/deferred;
Playwright installation/PDF generation belong to a later separately authorized
task. Deferred MCP/plugins remain inactive. No paid service, account, external
font access, dependency installation or new tool activation occurred.

## Implemented architecture and file inventory

- `app/[locale]/cv/print/page.tsx`: one shared server route, locale allowlist,
  existing `getPublicCv` and localized labels, localized title and explicit
  `noindex, follow` metadata. Existing locale layout supplies `html lang`.
- `components/cv/CvDocument.tsx`: explicit `screen`/`print` variant, defaulting
  to existing screen behavior. Print omits its sidebar and exposes template
  version 1 on the main landmark. The full Experience/EmploymentDates, Skills,
  Education, Markdown and Contacts renderers are reused; compact mode is unused.
- `components/cv/Contacts.tsx`: opt-in visible approved HTTPS URL text. Existing
  email destination and secure external-link attributes remain intact.
- `styles/CvPrint.module.css`: relocated existing ordinary print rules plus
  dedicated print-view styles. The old component-local stylesheet is removed;
  there is no second conflicting CV print module.
- `styles/theme.css`: adds only the semantic print-divider token.
- `lib/cv/print-template.ts`: initial version 1 and version-bump policy.
- `scripts/finalize-csp.ts`: narrowly admits/requires the three static print
  documents and their existing locale-pattern form without fallback.
- `scripts/verify-csp-production.mjs`: adds unsupported/nested print-route
  denial checks and an optional output directory to preserve historical evidence.
- `scripts/verify-cv-print.mjs`: production route/content/contact/metadata,
  preference-independence and compiled A4 CSS checks.
- `scripts/verify-cv-print-browser.mjs`: dependency-free smoke harness for an
  existing isolated Chrome session; no launch, installation or PDF operation.
- `tests/unit/portfolio.test.ts`: full print content/metadata and rejection tests.
- `tests/unit/csp-inventory.test.ts`: synthetic isolated inventory integration
  fixtures exercising the actual finalizer command without mutating real output.
- README and implementation plan: operator instructions, version policy,
  authorization and In progress evidence. This report records Stage A outcomes.

The canonical CV, publication manifest, approved translations/reviews, contracts,
localization messages, dependencies/lockfiles, specification, AGENTS.md and
Python/RAG components are unchanged. No print route was added to a sitemap;
there is no current sitemap implementation to extend.

## CSS, template and content policy

The existing global `@page` rule remains A4 portrait (210 × 297 mm) with 15 mm
margins, leaving 180 × 267 mm for content. Dedicated screen preview width is at
most 210 mm with 15 mm padding; padding is reduced at narrow screen widths and
removed in print media to avoid double margins. No fixed document height,
one-page compression, hidden overflow, text truncation or fixed page wrappers
are introduced.

Dedicated typography uses the approved system stack, 10.5pt body text with 1.45
line height, 24pt name, 13pt headline, 14pt section headings and compact metadata.
Experience, skills and education use single-column flow. Break avoidance is a
soft preference for employment entries, skills and education; oversized entries
can still fragment naturally. Headings/role metadata prefer to remain with the
following content; paragraphs/list items use widows/orphans protections.

Colors come from theme.css print aliases. `body:has(.printView)` selectors use
the locally scoped mounted class to hide header/footer/skip link and set the
page background; the print root overrides inherited dark text tokens. HTML
color-scheme is forced light only while that class is present. No pathname
client component or preference read is added. Website controls remain in the
inherited layout DOM but are hidden from layout, focus and accessibility while
the dedicated view is mounted; the CV sidebar is omitted from print markup.

The manifest-backed loader and exact bundle approval checks are unchanged.
All four jobs and complete descriptions, six skills groups, two qualifications,
language statements and approved contacts survive rendering. Safe Markdown and
URL validation remain unchanged; no review records are passed to the renderer.

`printTemplateVersion = 1` must be bumped for output-affecting print CSS,
typography/fonts, structural markup or rendering/generation configuration,
including shared styles/tokens affecting print. Initial Stage A adjustments are
part of establishing version 1; no generated artifacts have been published.
M1-02 will consume the version; no fingerprint or PDF pipeline is implemented.

## Actual automated verification

All Node/npm commands below use `fnm exec --using=22.23.3`.

| Command/check                                                                                                               | Actual result                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                                       | Pass; 17 sections, unchanged approved canonical revision.                                                                       |
| `npm run validate:courses`                                                                                                  | Pass; two eligible public/approved sources, one course.                                                                         |
| `npm run validate:translations`                                                                                             | Pass; all three locales pass normal release approval validation.                                                                |
| `npm test -- --reporter=dot`                                                                                                | Pass; 334 tests across 11 files. Includes four print tests and seven CSP inventory cases.                                       |
| `npm run typecheck`                                                                                                         | Pass; generated route types and strict TypeScript.                                                                              |
| `npm run lint`                                                                                                              | Pass; zero warnings.                                                                                                            |
| `npm run format:check`                                                                                                      | Pass; final repository-wide formatting check.                                                                                   |
| `npm run build`                                                                                                             | Pass, including the final CSS adjustment rebuild: all three print routes static; postbuild finalizes exactly 17 HTML documents. |
| `npm run verify:csp` / automatic prestart                                                                                   | Pass; exactly 17 documents verified.                                                                                            |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-csp npm run verify:csp:production` | Pass; 144 HTTP checks, 15 public documents exactly match finalized HTML; RSC, denial and cache behavior preserved.              |
| `node scripts/verify-cv-print.mjs`                                                                                          | Pass; 21 production checks across all three locales.                                                                            |
| `node --check scripts/verify-cv-print-browser.mjs`                                                                          | Pass; syntax only, not browser behavioral validation.                                                                           |
| `node scripts/verify-cv-print-browser.mjs`                                                                                  | Blocked before creating output: `ECONNREFUSED 127.0.0.1:9239`; no active existing browser session.                              |
| Protected-file diff inspection                                                                                              | Pass; no changes in content/contracts/dependencies/specification/AGENTS/messages/i18n/Python/RAG.                               |
| `git diff --check`                                                                                                          | Pass; no whitespace errors.                                                                                                     |

The initial new CSP inventory fixture failed because it omitted the framework
hydration script required by the existing scanner. The fixture was corrected;
the security requirement was preserved. The initial production contact assertion
misread React text-separator comments as spaces; the test's text normalization
was corrected. Both checks subsequently passed without weakening application
content or CSP protections.

The inventory fixture intentionally has no course detail, so its expected count
is 14; the real approved course adds three documents, giving 17 in production.
Negative fixtures reject missing print routes/files, unreviewed nested/unsupported
routes, revalidation and dynamic fallback. Existing CSP hashing/directive tests
remain unchanged. Synthetic private-field, stale-source and missing-approval
print tests fail closed, including metadata generation.

## Three-locale results and browser limits

| Route             | Production result                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `/en-US/cv/print` | 200, correct document language/title/noindex; complete approved content/dates/contact links. |
| `/it-IT/cv/print` | 200, correct document language/title/noindex; complete reviewed content/dates/contact links. |
| `/pt-BR/cv/print` | 200, correct document language/title/noindex; complete reviewed content/dates/contact links. |

Explicit-locale HTML remains byte-identical under conflicting/invalid locale
cookies, theme cookies and browser-language headers. Ordinary CV pages retain
their sidebar and normal metadata. Compiled styles include A4/15mm rules,
mounted-view selectors and white print colors. These HTTP/CSS checks do not
establish computed browser appearance, actual overflow or pagination.

No preliminary screenshots or native print-preview results were produced.
Checked existing CDP endpoints 9239/9237/9222 were unavailable. The smoke script
provides 1440/390/320px, light/dark/system/no-JS, font-ready, overflow/clipping,
client-navigation shell restoration and emulated-print assertions for later use.
Those browser assertions have not executed and must not be called passing.

Expected pagination remains approximately two to three pages, with locale/font
variation; actual counts are unknown. Browser shaping, accented glyph appearance,
employment fragmentation, link wrapping, final-page whitespace and page boundaries
require visual review. System fonts vary by OS; no deterministic cross-OS font
appearance or ATS compatibility certification is claimed.

## Stage B owner-operated review instructions

After separate Stage B authorization, start the verified production server with
`fnm exec --using=22.23.3 npm run start -- --port 3111` if needed. Open each route
above at `http://127.0.0.1:3111` in desktop Chrome.

1. Inspect desktop at approximately 1440px, then narrow previews at 390px and
   320px. Check all four jobs, six skill groups, both qualifications, languages,
   readable approved email/profile text, accents and no horizontal clipping.
2. Repeat representative screen checks under Light/Dark/System and disabled
   JavaScript; the dedicated view must remain white with dark text. Navigate
   back to ordinary pages and confirm the header/footer and controls return.
   Run the existing-session smoke harness when an isolated session is available;
   inspect its behavior and resulting captures rather than assuming syntax success.
3. Open Chrome Print with Command-P. Use A4 portrait, scale 100%, browser
   headers/footers disabled and CSS/default margins (not additional custom
   margins). Confirm the effective 15mm whitespace. Inspect every preview page,
   including its top/bottom and each employment continuation; do not save final PDFs.
4. Check heading association, responsibilities and final bullets, link visibility,
   accented characters, employment/education breaks, excess blank areas, and the
   absence of website controls, overlap, missing text and clipping.
5. Record browser/OS/settings and actual page count per locale. Capture one
   desktop first-screen/full-document view, a narrow view, print settings/page
   count and every A4 preview page. Keep captures/raw output outside Git; use
   concise Markdown results for retained evidence.
6. Complete any justified layout adjustments and affected checks, then obtain
   explicit final owner visual approval before marking M1-01 Done.

Native print preview cannot currently be driven through the available automation
surface. Owner-operated review is the available path unless existing browser
access becomes available. Print-media emulation alone cannot close this criterion.

## Security, retention and stop boundary

D08 remains unchanged: its five existing development dependency findings,
accepted chain/configuration/restrictions and November 19, 2026 or M1-17 deadline
are preserved. No new audit was run or new security acceptance granted here.
No CSP directive/hash algorithm changed; no unsafe-inline/eval allowance was
introduced. Historical meta-CSP limitations from M0-09 still apply.

Temporary production policy output is under `/private/tmp/digital-twin-M1-01-csp`.
Synthetic inventory fixtures are created under the OS temporary directory and
removed after each test. No binary evidence is retained in Git; no private contact
value was requested, used or retained. No final PDF was generated.

Branch: `main`. Stage A changes remain unstaged and uncommitted. M1-01 remains
In progress; Stage B, final approval and all later tasks are pending. No dependency
installation, content/translation change, staging, commit, push or deployment.
