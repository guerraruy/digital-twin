# M1-01 Stage B — visual review and targeted refinements

October 20, 2026. **M1-01 Done (D45).** The owner explicitly approves the final
visual design and pagination after manual inspection of all three A4 exports,
including the latest English correction. Italian, Portuguese and English each
have three pages; English Help Lightning occupies page 2 completely. Fresh
final verification passes. Final print-template version: **4**.

**Current result:** [final acceptance and verification](M1-01.md). All sections
below retain historical D41–D44 checkpoint evidence. Their pending-approval and
In progress statements describe earlier checkpoints and are superseded by D45.
No layout change or new PDF generation occurred during finalization.

## Actual capabilities and environment

Read AGENTS.md, specification print/UI requirements, the current implementation
plan, Stage A report, print route/shared components/CSS and CSP/route checks.
Reuse the approved Stage A tooling assessment: existing tools suffice for
deterministic regression; no new installation, connection or activation is
proposed. No implementation or layout correction was made without visual evidence.

- Host: macOS 26.6.2, zsh; project commands use Node 22.23.3 via fnm and npm 10.9.9.
- Application: Next.js 16.4.2 / React 19.3.1, fresh production build, loopback
  preview at `http://127.0.0.1:3111` using the documented start command.
- Installed Chrome: 155.0.8059.85, verified from its application metadata only.
  This is not evidence of a running or reviewed browser.
- Fresh browser/UI inventory: `apps: []`, `browsers: []`.
- Existing CDP endpoints at loopback ports 9239, 9237 and 9222: connection refused.
- Fresh `node scripts/verify-cv-print-browser.mjs`: exit 1 with
  `ECONNREFUSED 127.0.0.1:9239`, before screenshots/results output is created.
- No browser was installed, launched, connected or reconfigured. Native print
  preview cannot be operated through the currently available automation surface.

The existing preview returned 200 before verification. It was stopped for a fresh
production build and restarted afterward to avoid testing a server during output
replacement. No deployment or external service was involved.

## Locale results and limits

| Locale | Automated HTML/content result                                 | Desktop/narrow visual result       | Native page count |
| ------ | ------------------------------------------------------------- | ---------------------------------- | ----------------- |
| en-US  | Pass; 200, complete approved facts/dates/contacts and noindex | Not performed; browser unavailable | Unknown           |
| it-IT  | Pass; 200, complete approved facts/dates/contacts and noindex | Not performed; browser unavailable | Unknown           |
| pt-BR  | Pass; 200, complete approved facts/dates/contacts and noindex | Not performed; browser unavailable | Unknown           |

The production checker verifies full approved Markdown text, all four employment
entries and localized dates, six skills groups, education/language sections,
allowlisted public contact destinations and visible URL text, noindex/title/lang,
cookie-independent explicit-locale HTML, ordinary CV markup and compiled A4 rules.
Publication/translation validators and negative tests cover stale/unapproved
content and synthetic private-contact rejection. HTML completeness does not prove
that every character is visible after layout.

No actual desktop (1440 × 1000), 390px or 320px browser presentation was inspected.
Computed single-column flow, horizontal overflow, clipping, glyph appearance,
font readiness, theme/no-JS appearance and shell restoration through client
navigation remain unverified. Those assertions already exist in the reusable
browser smoke script but did not execute. Its print-media emulation, when
available, still cannot establish native pagination correctness.

No native A4 preview, screenshots, page counts or page-boundary observations
exist for this Stage B checkpoint. The Stage A two-to-three-page estimate remains
an unverified estimate. Employment splitting, heading placement, blank regions,
contact-row readability and final-page completeness need owner review.

## Corrections and rendering identity

No CSS, markup, font, contact, content, translation or rendering-configuration
change was made in Stage B. `printTemplateVersion` remains **1**; no version bump
is warranted for documentation-only verification records. Any later correction
affecting printable rendering must apply the documented bump policy and rerun
affected verification. Stage A's single-column design, 15mm margins and full
approved facts are preserved.

## Fresh regression results

Commands use `fnm exec --using=22.23.3`; these are fresh runs, not Stage A counts
assumed to pass. No paid-provider evaluation or new security audit was run.

| Command/check                                                                                                                       | Result                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                                               | Pass; 17 sections, unchanged canonical revision.                                                            |
| `npm run validate:courses`                                                                                                          | Pass; two eligible public/approved sources and one course.                                                  |
| `npm run validate:translations`                                                                                                     | Pass; all three normal release approval checks.                                                             |
| `npm run test -- --reporter=dot`                                                                                                    | Pass; 334 tests across 11 files.                                                                            |
| `npm run typecheck`                                                                                                                 | Pass; generated routes and strict TypeScript.                                                               |
| `npm run lint`                                                                                                                      | Pass; zero warnings.                                                                                        |
| `npm run build`                                                                                                                     | Pass; three print routes statically generated and 17 HTML documents finalized.                              |
| `npm run verify:csp` / prestart                                                                                                     | Pass; exactly 17 finalized HTML documents.                                                                  |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-stage-b-csp npm run verify:csp:production` | Pass; 144 HTTP checks across 15 public documents; finalized HTML, RSC, denial and cache behavior preserved. |
| `node scripts/verify-cv-print.mjs`                                                                                                  | Pass; 21 print-route/content/CSS checks across all three locales.                                           |
| `npm run format:check`                                                                                                              | Pass; repository-wide check after report formatting.                                                        |
| `git diff --check`                                                                                                                  | Pass; no whitespace errors.                                                                                 |
| Implementation/protected-file SHA-256 comparison with Stage B entry                                                                 | Pass; 62 implementation/protected files compared, zero changes.                                             |
| Browser smoke                                                                                                                       | Blocked by unavailable existing CDP session; no behavioral results.                                         |

## Owner-operated review checklist

The local production preview remains available. If it needs restarting:

```sh
fnm exec --using=22.23.3 npm run start -- --port 3111
```

Review these exact URLs in desktop Chrome:

- [English](http://127.0.0.1:3111/en-US/cv/print)
- [Italian](http://127.0.0.1:3111/it-IT/cv/print)
- [Portuguese](http://127.0.0.1:3111/pt-BR/cv/print)

For **each locale**:

1. Inspect at 1440 × 1000, then 390px wide; at 320px confirm there is no
   horizontal scrolling, clipping, overlap, truncation or hidden text. Check
   all four jobs, six skills groups, both qualifications and language statements.
   Check localized dates/labels, accents and readable email/LinkedIn links.
2. Set Light, Dark and System on the ordinary CV page, then reopen the matching
   print URL. It must stay light. Repeat with JavaScript disabled using Chrome
   DevTools' Disable JavaScript command and reload. Re-enable JavaScript afterward.
   Use Back or open the ordinary CV/homepage and verify shell/navigation/controls
   return. Client-navigation behavior additionally needs the existing-session
   smoke assertions when browser access is available.
3. Press Command-P. Select **A4, portrait, scale 100%, headers and footers off**.
   Use **Default margins** so the CSS `@page` 15mm margins apply; do not choose
   None/Minimum or add custom margins. Confirm the effective page whitespace.
   Do not save final PDFs.
4. Inspect **every page**, including each top/bottom: heading association,
   employment continuations, paragraph/bullet splits, excessive blank space,
   font size, dates/location alignment, long links/descriptions, complete final
   bullets and final education/language content. Confirm website controls are absent.
5. Send the browser/OS, settings and actual page count for EN/IT/PT-BR, plus any
   concerns. If helpful, share screenshots of desktop/narrow views, print settings
   and every preview page, especially problematic boundaries. Keep the captures
   limited to public CV/preview content.

Review results or screenshots are needed next. This checkpoint does **not** ask
for final acceptance before the native-preview findings are available.

## Evidence, security and working tree

No screenshots or CV dumps were generated. Temporary policy evidence is directed
to `/private/tmp/digital-twin-M1-01-stage-b-csp`; the entry hash baseline is
`/private/tmp/digital-twin-M1-01-stage-b-baseline.json`. No binary evidence is
committed. Implementation/test/approved-content files are checked against the
entry baseline; Stage B changes are limited to this report and the plan's D41
authorization/evidence entry.

D08 remains unchanged: five accepted development findings, exact prior
chain/configuration/restrictions and November 19, 2026 or M1-17 review deadline.
No CSP exception, dependency, font, private contact information or editorial
claim was added. No final PDFs, M1-02/M1-03 work, staging, commit, push or deployment.

Branch: `main`; Stage A changes remain unstaged/uncommitted, with this Stage B
report and plan checkpoint added. M1-01 remains In progress, awaiting owner
review results/screenshots and eventual explicit final visual/technical approval.

## Owner-requested refinement: template 2 (D42)

The owner reports reviewing an actual **three-page Italian A4 Chrome export**.
That initial layout was acceptable as a starting point, with requested dark-blue
accents, better use of page-one space after Chegg and removal of the isolated
page-three divider. The agent did not receive/inspect that PDF directly; the
three-page count is owner-reported evidence for the prior template, not a fresh
count for the revised output.

### Bounded implementation

- Added `--print-heading: #1f4e79` in `styles/theme.css`, the existing palette
  authority. The dedicated view uses it for name, section headings and employer
  names. Body/contact text remains black on white. Calculated WCAG contrast for
  this solid heading color on white is **8.66:1**; this is a color calculation,
  not a new rendered browser measurement.
- Replaced employment-wide `break-inside: avoid-page` with `auto`. Previously,
  a whole job could move to the next page even when its beginning would fit,
  consistent with the owner's reported gap after Chegg. Entries now flow and
  may continue naturally across pages. Existing metadata/heading/role
  `break-after: avoid`, heading `break-inside: avoid` and paragraph/list
  widow/orphan controls keep opening content together where the print engine
  permits. No hard page breaks or fixed document heights were introduced.
- Removed the inherited decorative section and between-job top borders only
  inside `.printView`, eliminating the source of isolated horizontal dividers
  at page boundaries. Existing spacing and heading hierarchy separate entries.
- Kept body/metadata sizes, line heights, full approved text, all three locales,
  single-column flow, A4 portrait, 15 mm margins and theme/shell isolation.
  Ordinary homepage/CV screen/print behavior is outside these selectors.
- Bumped `printTemplateVersion` **1 → 2** for the changed printable contract.
  Updated route/unit/browser assertions and README accordingly. The HTTP checker
  now also confirms the approved heading token is present in delivered CSS.
  There is no PDF fingerprinting or generation implementation.

Reused the existing approved tooling assessment and T14/T15 guidance. No tool,
font, dependency or connection was added. D42 records the owner authorization and
scope in the plan; M1-01 remains In progress, with final approval pending.

### Current verification environment and results

Same project runtime: Node 22.23.3 via fnm, npm 10.9.9, Next 16.4.2/React 19.3.1,
macOS, production preview on loopback port 3111. Fresh browser inventory still
returns no apps/browsers; existing CDP ports 9239/9237/9222 are unavailable.
No native preview or new browser screenshots were produced. No revised page
counts, screen-layout measurements or cross-locale pagination results are claimed.

| Fresh command/check after refinement                                                                                                   | Result                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                                                  | Pass; 17 sections, unchanged approved source revision.                           |
| `npm run validate:courses`                                                                                                             | Pass; two eligible public/approved sources, one course.                          |
| `npm run validate:translations`                                                                                                        | Pass; all three normal release approval checks.                                  |
| `npm run test -- --reporter=dot`                                                                                                       | Pass; 334 tests across 11 files, including template-2 route checks.              |
| `npm run typecheck`                                                                                                                    | Pass; strict TypeScript and generated route types.                               |
| `npm run lint`                                                                                                                         | Pass; zero warnings.                                                             |
| `npm run build`                                                                                                                        | Pass; three static print routes and exactly 17 finalized HTML documents.         |
| `npm run verify:csp` / prestart                                                                                                        | Pass; exactly 17 documents verified.                                             |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-template-2-csp npm run verify:csp:production` | Pass; 144 HTTP checks, finalized HTML/RSC/cache/denial behavior preserved.       |
| `node scripts/verify-cv-print.mjs`                                                                                                     | Pass; 21 checks across all locales, including current version and heading token. |
| `npm run format:check` / `git diff --check`                                                                                            | Pass; repository-wide formatting and whitespace checks.                          |
| Protected content/contracts/dependencies/specification/locale/Python diff                                                              | Pass; no changes.                                                                |

### Updated manual review

Reload these URLs to review **template 2**, rather than a cached earlier tab:

- [English](http://127.0.0.1:3111/en-US/cv/print)
- [Italian](http://127.0.0.1:3111/it-IT/cv/print)
- [Portuguese](http://127.0.0.1:3111/pt-BR/cv/print)

Confirm the name, section headings and employer names are dark blue, body text
remains black on white and the original typography remains readable. Inspect
1440 × 1000, 390px and 320px previews for complete text and no overflow.

For each locale, use Chrome Print with **A4 portrait, 100% scale, Default/CSS
15 mm margins and browser headers/footers disabled**. Close any earlier preview
and reopen after reloading. Inspect every page: especially the transition after
Chegg, employer/role headings with their initial content, employment continuations,
paragraph/list splits, absence of a detached divider, final-page completeness,
accented text and email/profile wrapping. Report the actual revised page counts
and any remaining excessive blank space or awkward split. Two pages is not a
target or acceptance requirement; retain readable full content even at three pages.
Do not save production PDF artifacts for this task.

Also repeat theme/no-JS and ordinary-shell restoration checks from the checklist
above. The revised preview is available locally after the production checks;
native review remains owner-operated because automation has no browser access.
No final visual approval, Done transition or next task is implied by automated
success. Wait for the owner's final visual approval or further correction request.

D08's five accepted development findings and November 19, 2026 / M1-17 deadline,
CSP directives/hashing and source-publication/privacy gates remain unchanged.
No new security audit is claimed. No staging, commit, push, deployment, dependency
installation, M1-02 work or final PDF generation occurred.

Temporary current policy evidence: `/private/tmp/digital-twin-M1-01-template-2-csp`.
Comparison against the 62-file Stage B entry baseline confirms only the six
intended print CSS/token/version/check files changed within that inventory;
approved content/contracts and all other protected inputs remain unchanged.
The additional refinement documentation is limited to this report, README and
D42 in the implementation plan. Branch remains `main`; all work is unstaged and
uncommitted. The local production server remains on port 3111 for owner review.

## Final pagination refinements: template 3 (D43)

The owner reviewed the actual Italian template-2 Chrome A4 export and approved
the visual direction in principle. Remaining reported issues were Help Lightning's
opening at the bottom of page one followed by its responsibility heading/list on
page two, and a skills section split across pages two and three. These are
owner-reported observations; the agent did not directly inspect an attached PDF.

### Precise CSS changes

All new rules are scoped to the existing dedicated `.printView` class:

- `.employment .prose > p:first-child` receives `break-inside: avoid` and
  `break-after: avoid`. The introductory paragraph should stay intact and connect
  to the following responsibility heading, rather than terminating the opening
  fragment immediately before that heading.
- The first `li` of the first direct `ul` or `ol` in employment prose receives
  `break-before: avoid` and `break-inside: avoid`. Together with the existing
  employer/role/metadata and `h4` keep-with-next rules, this prefers an opening
  fragment containing the job introduction, responsibility heading and one
  complete responsibility. Remaining bullets can split normally; the employment
  article still has `break-inside: auto`, so the full entry is not kept together.
- The stable `#skills` section receives `break-inside: avoid-page`. This prefers
  keeping its heading and all six groups together, allowing the section to move
  to the next available page when needed. It does not force page three, refer to
  a locale, or prevent an oversized future section from fragmenting.

No markup was added or rearranged. These structural selectors match the current
approved English, Italian and Portuguese markup without inspecting translated
text. CSS fragmentation avoidance remains a browser preference, not an absolute
promise when the requested opening group or section exceeds available page space.
A relocated opening may leave additional whitespace; complete readable content
and coherent employment openings take precedence over a forced page-count target.

Typography, #1F4E79 accents, white background/dark body text, divider-free design,
single-column layout, 15mm A4 margins and existing theme/shell isolation are
unchanged. Ordinary CV/portfolio rendering is outside the added selectors.
`printTemplateVersion` advances **2 → 3**; current unit/route/browser version
assertions and README follow version 3. No facts, translations, dependencies,
CSP directives or source-publication/privacy boundaries changed.

### Verification after the template-3 change

Existing approved tools and T14/T15 guidance suffice; no new setup, connection or
activation. Fresh browser inventory remains empty and CDP ports 9239/9237/9222
are unavailable. No native print preview or screenshots were produced, so the
revised Help Lightning/skills placement and actual page counts remain unverified.

Commands use Node 22.23.3 through `fnm exec --using=22.23.3`:

| Fresh command/check                                                                                                                    | Result                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                                                  | Pass; 17 sections, unchanged approved source revision.                                      |
| `npm run validate:courses`                                                                                                             | Pass; two eligible public/approved sources, one course.                                     |
| `npm run validate:translations`                                                                                                        | Pass; all three normal release approval checks.                                             |
| `npm run test -- --reporter=dot`                                                                                                       | Pass; 334 tests across 11 files, including template-3 routes.                               |
| `npm run typecheck`                                                                                                                    | Pass; strict TypeScript and generated routes.                                               |
| `npm run lint`                                                                                                                         | Pass; zero warnings.                                                                        |
| `npm run build`                                                                                                                        | Pass; three static print routes and exactly 17 finalized HTML documents.                    |
| `npm run verify:csp` / prestart                                                                                                        | Pass; exactly 17 finalized HTML documents verified.                                         |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-template-3-csp npm run verify:csp:production` | Pass; 144 HTTP checks across 15 public documents, HTML/RSC/cache/denial behavior preserved. |
| `node scripts/verify-cv-print.mjs`                                                                                                     | Pass; 21 checks across all three template-3 routes.                                         |
| `npm run format:check` / `git diff --check`                                                                                            | Pass; repository-wide formatting and whitespace checks.                                     |
| Protected content/dependencies/specification/contracts/locale/Python diff                                                              | Pass; protected content, translations, dependencies and other scoped inputs unchanged.      |

### Current owner-operated review

Reload and reopen Chrome Print for the updated URLs:

- [English template 3](http://127.0.0.1:3111/en-US/cv/print)
- [Italian template 3](http://127.0.0.1:3111/it-IT/cv/print)
- [Portuguese template 3](http://127.0.0.1:3111/pt-BR/cv/print)

Use **A4 portrait, 100% scale, Default/CSS 15mm margins, headers/footers off**.
Inspect every page. Specifically confirm Help Lightning's heading, role and
introduction remain with a meaningful first responsibility when feasible, later
responsibilities can continue naturally, and the full skills section is kept
together when it fits a page. Confirm this behavior in every locale; no precise
page number is required. Check final content, accents, links and absence of
clipping. Repeat desktop/narrow/theme/no-JS checks from the main checklist as
needed; none is claimed newly passing without browser access.

No final PDFs were generated. M1-01 remains **In progress** pending explicit
final owner approval. No staging, commit, push, deployment or M1-02 work. D08's
five accepted development findings, restrictions and November 19, 2026 / M1-17
deadline remain unchanged. D43 records this authorization in the implementation
plan. Historical evidence is retained above; no new security audit is claimed.

## Final English adjustment: template 4 (D44)

The owner manually reviewed all three template-3 A4 exports, visually approved
Italian and Portuguese, and accepted English overall apart from Help Lightning
starting late on page one and continuing on page two despite available page-two
space. These approvals/observations are owner-reported; the agent did not directly
inspect the exported PDFs. M1-01 remains In progress until revised English receives
explicit final visual approval.

### Exact change and locale impact

In `styles/CvPrint.module.css`, the dedicated view's existing employment selector
changes from `break-inside: auto` to:

```css
.printView :global(.employment) {
  padding-block: 3mm;
  break-inside: avoid-page;
}
```

This is a soft pagination preference for each semantic employment article. A job
that fits on one full page should move together to the next page if the current
page has insufficient space. An oversized entry may still fragment naturally:
there is no fixed height, clipping, overflow suppression, forced page number or
company/locale selector. Template-3 introduction/first-responsibility safeguards
remain as fallback when an entry fragments; skills keep-together is unchanged.

Only this break preference changes layout. No facts, translations, colors,
typography, margins, dividers or markup changed. The selector is limited to the
dedicated print view, so normal website rendering/theme behavior is unaffected.
`printTemplateVersion` advances **3 → 4**, with matching assertions and README.

Expected effect: English Help Lightning should start together on page two when
its full entry fits, as reported by the owner. Italian/Portuguese entries already
fully placed on a page should retain their breaks; any entry still split across
pages may move as a whole. This shared CSS cannot guarantee byte-identical or
unchanged native pagination in other locales without preview. No revised page
count or new visual approval is claimed. The existing three-page result is not
replaced with a forced page-count target. Prior Italian/Portuguese visual approval
is retained as evidence for the reviewed template.

### Fresh verification

Reused the approved existing tooling assessment and T14/T15 guidance; no installation,
connection or activation. Fresh UI inventory remains empty; CDP ports 9239/9237/9222
remain unavailable. No native preview, screenshots or PDFs were produced.

All commands use `fnm exec --using=22.23.3`:

| Command/check                                                                                                                          | Current result                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                                                  | Pass; 17 sections, unchanged approved revision.                                                                              |
| `npm run validate:courses`                                                                                                             | Pass; two eligible public/approved sources, one course.                                                                      |
| `npm run validate:translations`                                                                                                        | Pass; all three normal release approval checks.                                                                              |
| `npm run test -- --reporter=dot`                                                                                                       | Pass; 334 tests across 11 files.                                                                                             |
| `npm run typecheck`                                                                                                                    | Pass; strict TypeScript and generated routes.                                                                                |
| `npm run lint`                                                                                                                         | Pass; zero warnings.                                                                                                         |
| `npm run build`                                                                                                                        | Pass; three static print routes and exactly 17 finalized HTML documents.                                                     |
| `npm run verify:csp` / prestart                                                                                                        | Pass; exactly 17 finalized HTML documents verified.                                                                          |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3111 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-01-template-4-csp npm run verify:csp:production` | Pass; 144 HTTP checks across 15 public documents; finalized HTML/RSC/cache/denial behavior preserved.                        |
| `node scripts/verify-cv-print.mjs`                                                                                                     | Pass; 21 checks across all three template-4 routes.                                                                          |
| `npm run format:check` / `git diff --check`                                                                                            | Pass; repository-wide formatting and whitespace checks.                                                                      |
| Protected-input diff                                                                                                                   | Pass; no diff in approved content/translations, contracts, dependencies, specification, locale infrastructure or Python/RAG. |

### Local review

Reload [English template 4](http://127.0.0.1:3111/en-US/cv/print), close the old
print dialog and reopen Chrome Print with **A4 portrait, 100% scale, Default/CSS
15mm margins, headers/footers off**. Confirm Help Lightning moves together when
it fits a page, with all responsibilities present and no overflow. Check every
page, skills grouping and the final content. Very long entries must remain able
to continue on another page without lost text.

For any shared-rule pagination regression, the other current URLs are
[Italian](http://127.0.0.1:3111/it-IT/cv/print) and
[Portuguese](http://127.0.0.1:3111/pt-BR/cv/print). Their prior approval is recorded;
any new movement is an expected possible effect of a shared keep-together rule,
not a verified change. There is no locale-specific override.

D44 records the authorization. D08's five accepted development findings,
restrictions and November 19, 2026 / M1-17 deadline remain unchanged, as do CSP,
source-publication/privacy gates and dependencies. No M1-02, installation, final
PDF generation, staging, commit, push or deployment. Branch remains `main` with
unstaged/uncommitted changes. Wait for the revised English final visual approval;
do not mark M1-01 Done automatically.
