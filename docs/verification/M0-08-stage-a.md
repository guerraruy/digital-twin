# M0-08 Stage A — Approved course pages and real anchors

Date: October 19, 2026. **Current status: M0-08 Done**, after explicit final
owner visual/editorial approval and fresh completion checks, including Italian
Learning progress. [Final verification](M0-08.md) supersedes pending-status
statements below; Stage A and editorial checkpoint history remains preserved.
No M0-09 or milestone/release completion is implied.

## Scope and tooling checkpoint (D23)

Read repository AGENTS.md, specification V1.10's course/publication, routing,
localization, UI and security requirements (Sections 7.2, 12, 14, 16), plan/task,
M0-03/M0-04/M0-05/M0-07 verification, actual approved course/manifest, parsers,
schemas, resolver, locale navigation, components, themes and tests. Initial Git
status was clean. Existing approvals and capabilities suffice; nothing installed,
connected or activated. No dependencies, lockfile, configuration, paid calls,
account connections or external content fetches were added to application paths.

| Capability / status                        | Official source / maintainer / license                                                                                                                                                | Task benefit and recommendation                                                                                                                        | Scope, permissions, security, compatibility, maintenance and cost                                                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T14 installed and approved                 | [Vercel agent-skills](https://github.com/vercel-labs/agent-skills), Vercel, MIT; project-pinned revision retained in Section 1.6                                                      | **Strongly recommended: reuse.** Read installed Skill and `server-cache-react.md`; Server Components and per-request file-read deduplication           | Project guidance only; no executable install, credentials, external access or added cost. Project governance overrides upstream guidance.                                                                           |
| T15 installed/version-matched docs         | [Next.js](https://github.com/vercel/next.js), Vercel, MIT, **16.4.2**                                                                                                                 | **Strongly recommended: reuse.** Read bundled `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/{generate-static-params,not-found}.md` | Local documentation, no separate Skill/download. API behavior verified by actual build and HTTP checks.                                                                                                             |
| Existing approved parsing/rendering        | [mdast-util-from-markdown](https://github.com/syntax-tree/mdast-util-from-markdown) **2.1.0**, syntax-tree, MIT; YAML **2.9.1**, Zod **4.6.7** under D10                              | **Strongly recommended: reuse.** Validated data-only AST and explicit React rendering meet this task's security needs                                  | Project dependencies already installed; no credentials, fetch or added charge. Parser alone is not a sanitizer; validation and rendering defenses are both required. Existing locked maintenance baseline retained. |
| Existing UI/localization                   | [next-intl](https://github.com/amannn/next-intl) **4.14.9**, amannn, MIT; [Tailwind](https://github.com/tailwindlabs/tailwindcss) and PostCSS plugin **4.3.3**, Tailwind Labs, MIT    | **Strongly recommended: reuse.** UI messages, routing, approved M0-07 design tokens/components                                                         | Existing project-only build/render tools; no permissions or cost changes. No theme control installation or M0-09 work.                                                                                              |
| Existing verification                      | [Vitest](https://github.com/vitest-dev/vitest) **5.0.5**, Vitest team, MIT; Node **22.23.3** built-in WebSocket; installed Chrome **155.0.8059.80**, Google, existing browser license | **Strongly recommended: reuse.** Unit/route integration, production HTTP and real Chrome/CDP                                                           | Local fixtures/server/profile only; browser runtime permission granted after sandbox launch failed. No browser driver/download/account or new service. Screenshots ignored; profile/raw logs temporary.             |
| Additional renderer evaluated, uninstalled | [react-markdown](https://github.com/remarkjs/react-markdown), remark, MIT                                                                                                             | **Not recommended for installation in this task.** Official source reviewed; duplicates required existing AST-to-React capability                      | No version proposed because no installation is recommended. No dependency/permission/cost changes. No raw-HTML plugin or HTML-string path needed.                                                                   |
| T17 and external plugins/MCP/services      | Existing deferred assessment retained                                                                                                                                                 | **Not recommended for activation here.** No concrete unmet need                                                                                        | Available catalog entries are not approvals; none activated. No new installation candidate or approval request.                                                                                                     |

## Exact file inventory

Created:

- `app/[locale]/courses/page.tsx`
- `app/[locale]/courses/[slug]/page.tsx`
- `components/courses/CoursePages.tsx`
- `lib/courses/public.ts`
- `lib/courses/labels.ts`
- `lib/courses/metadata.ts`
- `tests/unit/course-pages.test.ts`
- `docs/verification/M0-08-stage-a.md`

Modified:

- `app/[locale]/layout.tsx` — functional localized Courses navigation.
- `components/cv/Markdown.tsx` — reuse the safe renderer for course bodies; add
  code blocks, thematic breaks, reference links, validated fragments and optional
  accessible new-tab announcements; existing CV defaults retained.
- `messages/en-US.json`, `messages/it-IT.json`, `messages/pt-BR.json` — UI-only
  course labels, statuses, source-language notice and truthful empty state.
- `styles/globals.css` — scoped course typography/layout using existing tokens.
- `IMPLEMENTATION_PLAN.md` — D23 and M0-08 In progress/Stage A evidence only.

No changes to canonical CV, approved CV translations/review records, approved
course, source manifest, specification, parsers/contracts, packages or lockfile.
No new courses, PDFs, database, chat, ingestion, publication or deployment.

## Routes, publication and security

All page presentation remains React Server Components. The existing client
language switcher is reused. `readPublicCourses` delegates discovery and all
eligibility checks to `resolvePublicSources`; `getPublicCourses` uses React's
per-request cache. No file glob, duplicated approval field or hardcoded public
course list exists. Route lookup validates slug syntax and searches resolved
approved documents; URL input is never interpolated into a filesystem path.

The existing resolver validates the entire registry before returning anything:
public **and** approved, matching source ID/path/slug, existing valid documents,
unique identities, no template, traversal or file/directory symlinks. Invalid
registry/file inputs fail closed rather than returning partial public output.
Detail lookup returns Next `notFound()` for absent/unauthorized/invalid slugs.
`generateStaticParams` uses the same approved list; `dynamicParams = false`
prevents unknown runtime route generation. Production build-manifest inspection
finds exactly six course paths: one listing and one approved detail per locale.
The parent layout still validates the approved CV as established in M0-07.

Markdown defense has two layers: existing source validation rejects raw HTML,
unsafe destinations and prohibited structured private-contact fields; the shared
renderer maps AST nodes to known React elements and escaped text. It never uses
`dangerouslySetInnerHTML`, copies source HTML attributes or executes source code.
Links use the existing public URL policy (rejecting credentials, executable/data/
telephone URLs), or an exact existing local anchor allowlist. Reference links
receive the same URL checks. Unknown/unsafe links become text. Raw HTML is escaped;
images become alt text and trigger no image fetch. Fenced code remains escaped.
No HTML-string sanitizer dependency is necessary for this element allowlist path.
Supported source formatting includes paragraphs, emphasis, lists, quotes, code,
links and thematic breaks. Explicit headings are rendered from parsed sections.

Synthetic negative fixtures test publication denial, static params and route
output without registering real extra courses. Existing manifest/course tests
continue covering missing files, identity mismatches, symlinks, unsafe paths,
HTML/link rejection and synthetic private-contact prevention. Editorial review
remains necessary for private facts embedded in otherwise ordinary prose; no
universal phone-number regex or real private number is introduced.

## Source content, anchors and localization

The listing shows the official title, provider, instructors, recorded status,
localized date, first overview paragraph and the eight source module topics as
links. It uses a simple editorial layout, with no ratings, percentages or LMS.
Detail renders the full approved overview, syllabus introduction and eight modules
in source order, per-module recorded status, learning attribution and truthful
empty exercises text. Empty notes are omitted. Completion is October 8, 2026;
no unknown module dates, applied projects, proficiency or employment claims are
invented. Certificate/official links use source metadata, `_blank`,
`noopener noreferrer` and localized screen-reader new-tab announcements. The
certificate PDF is never downloaded or stored.

`en-US`, `it-IT` and `pt-BR` pages localize navigation, headings, dates, statuses,
link labels and interface messages through next-intl. Source editorial content
remains unchanged English with a visible original-language notice and `lang="en-US"`
on content blocks. No course translation or editorial approval is fabricated.
HTML document language follows the selected validated UI locale. Metadata includes
page titles, descriptions and locale canonical/alternate paths; deployment origin
uses the established `SITE_URL`/localhost preview convention.

Every module heading is an actual `h3` with its parsed canonical ID; the title is
`h1` and major sections are `h2`. Existing overview/syllabus/progress/exercises
section anchors also remain real. Only rendered notes receive a notes anchor.
Module navigation uses native fragments; listing module links include the approved
slug and ID. Example verified:
`/en-US/courses/ai-engineer-core-track-llm-engineering#week-5-retrieval-rag`.
No translated-label slugs or Udemy module deep links are generated. Locale
switching preserves the current path and fragment through the existing behavior;
fragments work with JavaScript disabled. As in M0-05, preserving the current
fragment while changing locale requires JS because servers never receive it.

## Accessibility and visual decisions

Reuse M0-07 typography, blue/teal semantic tokens, borders, spacing, focus rules,
system light/dark appearance and native navigation. No fixed/sticky header covers
anchors; existing scroll margins keep headings comfortably visible. Main/aside/
nav/section landmarks, one h1, h2/h3 hierarchy, skip link, time elements and dl facts
provide semantic structure. Main controls/links have at least 44px height in actual
browser checks. Lists/reading widths collapse to one column on mobile, with no
horizontal document overflow. No animations or motion behavior is introduced.
Persistent theme controls remain M0-09; system appearance works in both palettes.

Visually inspected actual desktop English detail, mobile English listing, Italian
desktop listing and Portuguese mobile dark detail screenshots: readable titles,
source language labels, navigation and module hierarchy without clipping. This
agent review does not substitute for the owner's mandatory visual approval.

## Actual verification

All npm/Node commands used `fnm exec --using=22.23.3`; no dependency installs.

| Check                                              | Result                                                                                                                                                                                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                              | Exit 0; 17 sections, unchanged approved normalized hash `b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f`.                                                                                                                  |
| `npm run validate:courses`                         | Exit 0; two eligible public/approved sources, one course.                                                                                                                                                                                    |
| `npm run validate:translations`                    | Exit 0; all three existing reviewed CV bundles pass release validation.                                                                                                                                                                      |
| `npm test`                                         | Exit 0; **290 tests across eight files**, including 25 new course route/render/security tests and all 265 existing tests.                                                                                                                    |
| `npm run typecheck`                                | Exit 0; Next types and strict TypeScript.                                                                                                                                                                                                    |
| `npm run lint`                                     | Exit 0; zero warnings after renaming a test loop variable reserved by Next lint.                                                                                                                                                             |
| `npm run format:check`                             | Exit 0, full repository including final report/plan.                                                                                                                                                                                         |
| `npm run build`                                    | Exit 0 through normal translation prebuild gate; all twelve localized home/CV/course pages statically generated, no AI/network ingestion/database operation.                                                                                 |
| `node /private/tmp/digital-twin-M0-08-http.mjs`    | Exit 0; **34 production HTTP/build cases**, all twelve public routes, localized 404s, invalid/encoded slugs, template/unregistered/fixture denial, `/courses` redirect, no forbidden output and exactly six approved course prerender paths. |
| `node /private/tmp/digital-twin-M0-08-browser.mjs` | Exit 0; **35 Chrome groups**, details below.                                                                                                                                                                                                 |
| `git diff --check`                                 | Exit 0.                                                                                                                                                                                                                                      |
| Protected-file/Git diff review                     | Canonical content, approved translations, source manifest, specification and dependency/configuration files unchanged; only enumerated files changed.                                                                                        |

Initial checks caught an optional AST alt type needing nullable support and a
Next-reserved test variable name; both corrected. One new security assertion
initially mistook escaped `onerror=` text for an executable HTML attribute; the
assertion was narrowed to actual tag attributes, retaining all malicious cases.
No validation rule, security boundary, existing test or lint setting was weakened.

Production preview used `npm run start -- --port 3108` on loopback. Installed Chrome
ran headless using an isolated temporary profile and CDP port 9238, Node built-in
WebSocket/assertions, no extra testing dependency. macOS display-link diagnostics
appeared during headless launch; browser checks and screenshots succeeded.

Actual Chrome groups cover:

- All six course routes at **1440×1000** and **390×844**, light and dark: document
  languages, headings, ordered module anchors, source facts, empty states, no
  horizontal overflow, 44px targets and 24 full-page screenshots.
- Direct Week 5 landing, Italian locale switching with preserved nested path and
  fragment, and persisted locale cookie.
- Keyboard Tab, 3px visible focus and Enter activation of Week 5 module link.
- Actual certificate gesture creates a separate tab at the exact authorized URL;
  the original route remains open. Destination content/certificate authenticity
  was not independently re-audited; approved source/owner evidence is authoritative.
- Portuguese detail reflows at 320px, 375px and 720px (200% desktop equivalent).
- Every course route remains readable with scripts disabled; real native fragment
  landing is verified. Existing six home/CV pages and Courses navigation work.
- Browser accessibility tree includes main/navigation landmarks; no uncaught page
  runtime exceptions occurred.
- Rendered foreground, muted text, primary, hover, accent and focus against actual
  background: minimum **5.23:1 light**, **10.38:1 dark**, above normal-text AA.
- Direct `file://` opening of the Mac-local gallery decoded all 24 relative PNGs.

Focused browser verification is Chrome desktop/mobile emulation, not physical
hardware, Safari/Firefox, real screen-reader or full WCAG certification. Zoom
verification uses equivalent reflow width. No axe/Lighthouse score is claimed.

## Security audit and remaining limitations

No dependency graph or lint configuration changed. Fresh audits used
`npm audit --json --ignore-scripts --cache /private/tmp/digital-twin-npm-cache`
and the same command with `--omit=dev`. Production audit exits 0 with zero
vulnerabilities. Full audit exits 1 with the **same five high development-only
entries** for D08's `GHSA-vfj7-8cjw-p6xm` chain: eslint-config-next →
@next/eslint-plugin-next → fast-glob → micromatch → braces. No new exception,
suppression or expansion of accepted scope. Existing review deadline remains
November 19, 2026 or M1-17 implementation, whichever comes first, sooner on a
compatible fix/exposure change. Raw audit files are outside Git under
`/private/tmp/digital-twin-M0-08-{production,full}-audit.json`.

Static publication reflects the build's local approved manifest. A changed or
revoked source requires a validated rebuild to remove static website output;
future live RAG revocation/release behavior is outside Stage A. Existing global
CSP/security-header deployment hardening remains later scoped work; this task
adds no raw HTML execution path and does not claim full V1 security completion.

## Visual review gallery and outstanding owner decision

Actual PNGs, contrast measurements and browser results are temporary, Git-ignored
artifacts under `browser-output/M0-08/`; no screenshot, trace or profile is committed.
The gallery uses relative images and needs no server. Verified direct file access
and all 24 images decoded in installed Chrome; readable from Finder or VS Code.

Exact gallery path:

```text
/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/index.html
```

Open on macOS:

```sh
open "/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/index.html"
```

[Open local visual-review gallery](../../browser-output/M0-08/index.html).
It includes listing/detail, desktop/mobile, light/dark, all three UI locales.
Local running preview: <http://localhost:3108/en-US/courses> and
<http://localhost:3108/en-US/courses/ai-engineer-core-track-llm-engineering#week-5-retrieval-rag>.
Restart when needed with `fnm exec --using=22.23.3 npm run start -- --port 3108`
after the existing verified production build.

**Outstanding: explicit owner approval of the visual result.** No task completion,
Stage B, later milestone, commit, push, deployment or public release proceeds from
technical success alone. M0-08 remains **In progress** and all MVP/V1 acceptance
checklists remain pending.

## Follow-up: owner visual decision and canonical editorial checkpoint

The owner explicitly approves the overall en-US/it-IT/pt-BR desktop/mobile,
light/dark design and requests no general redesign. The three approved objectives
are to hide empty exercises, remove internal editorial wording, and simplify
Learning progress. This approval does not authorize an unreviewed canonical
Markdown revision or marking M0-08 Done.

Inspection traced both the completion sentence and the separate coursework/
independent-work paragraph to canonical Overview prose. The long progress note
is a localized UI message. Empty-section rendering is a React decision, not a
source requirement; Section 7.2 does not require a visible empty panel. Completion
and module statuses are validated structured data; certificate hours occur in
canonical prose, not a separate normalized metadata field. There is no generated
course bundle to revise. Exercise evidence inherits manifest-approved course
publication and existing validation; no project/individual-evidence approval model
is added.

[Exact ownership analysis and proposed before/after source diff](../review/M0-08-editorial-refinements.md).
The proposal replaces the completion sentence with “Completed on October 8, 2026.
Udemy completion certificate: 33.5 hours.” and removes the separate repeated
coursework/independent-work paragraph, retaining that distinction once in concise
localized Learning progress UI. **No source revision has been applied or approved.**
No component substring substitution or selective hiding of canonical prose is used.

Per the owner's explicit instruction to stop at this checkpoint, application,
message, test and source changes are queued together after the editorial decision.
Only this report, the implementation plan and the new review document change in
this follow-up. The plan records design approval separately from pending exact
source approval and final task confirmation. D23 tooling is sufficient; no setup,
dependency, external connection, paid service or new Skill is needed for this
documentation-only inspection. D08 and its deadline remain unchanged.

Checks performed for this checkpoint: exact proposal matches the current source;
only the two proposed Overview paragraphs differ in the in-memory candidate;
source/application/dependency bytes preserved; focused document Prettier and
`git diff --check` pass. No application test suite/build/browser rerun is claimed:
there is no changed application to verify yet. The previous 290 tests, production
build and browser evidence above remain historical baseline results.

No updated application screenshots exist yet. The existing gallery remains at
`/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/index.html`:

```sh
open "/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/index.html"
```

After exact canonical approval: apply that revision and approved presentation
changes, add focused empty/non-empty/incomplete/localization/publication tests,
run all requested validators/tests/types/lint/format/build/whitespace checks,
verify all three locales in the browser and retain a small targeted overview/
progress/page-end gallery under the same ignored directory. Report the actual
new screenshot paths and results, then obtain final owner confirmation before
Done. No further general design approval is being requested now.

## Approved editorial refinements applied (D25)

The owner explicitly approved the exact canonical diff in the review document,
including deletion of the repeated coursework/independent-work paragraph.
**Source editorial approval is resolved; final owner confirmation is outstanding.**
The prior checkpoint and original Stage A results above remain historical.

### Implementation and approval state

- Applied exactly: “Completed on October 8, 2026. Udemy completion certificate:
  33.5 hours.” Canonical overview renders directly; no React overrides or silent
  translation. Other overview content and the complete syllabus remain intact.
- Removed the entire exercises section when the validated array is empty, including
  its heading, empty-state message and rendered-anchor permission. Non-empty
  approved, validated evidence still renders through the existing publication
  resolver and safe external-link handling. The canonical `[]` block is unchanged.
- Count completed modules with `status === "completed"` and use `modules.length`
  for the total. next-intl ICU formatting produces “8 of 8 modules completed”,
  “8 moduli completati su 8”, and “8 de 8 módulos concluídos”. Planned/in-progress
  synthetic courses display actual 0/2 or 1/2 counts and their truthful hero status.
  There is no hardcoded production count, percentage, proficiency or project claim.
- Retain one concise localized clarification in Learning progress. Remove the
  unused empty-exercises UI message. No duplicated disclaimer remains in Overview.
- Preserve all existing typography, spacing, styles, layout, module anchors,
  metadata, certificate/official links, themes and language navigation. No CSS
  adjustment was necessary.

[Exact approved diff and owner approval record](../review/M0-08-editorial-refinements.md#exact-approved-and-applied-canonical-diff).
The approved file-byte SHA-256 changes from
`411e60e0d3c36ec34cc7db6ea0fa002e17a672920619af31c36c5f59c70fe317` to
`2744690b718f8d1cf1f064f6ef222ad0f9aa2ee507a0cb4f038b050ba66d4918`.
These identify the exact editorial revision. No separate course approval-hash
file or generated course bundle exists in the implemented contract. Approval is
recorded in the existing review documentation/plan, not a new publication field.
The source manifest remains unchanged. Normalization/release hashing for future
pipeline tasks is not implemented or fabricated here. CV source hash and reviewed
translation records are unchanged and their normal validation passes.

### Tooling and changed files for this follow-up

Read current guidance, applicable specification, plan, review proposal, Stage A
report and implementation/tests before editing. T14's installed Skill was applied;
T15's Next 16.4.2 bundled Vitest guidance was consulted. Reuse D23's assessment of
installed next-intl 4.14.9, mdast/YAML/Zod contracts, Vitest 5.0.5 and Chrome/CDP
without installation or scope/permission changes. No new Skill, tool, MCP/plugin,
account, paid API or dependency is needed. No separate implementation framework
or test library was introduced. The previously approved Chrome session was reused.

Files modified in this refinement turn:

1. `content/courses/ai-engineer-core-track-llm-engineering.md` — exact approved
   Overview revision only.
2. `components/courses/CoursePages.tsx` — dynamic counts and conditional exercise
   output/anchor allowlist.
3. `lib/courses/labels.ts` — server-side next-intl count formatter.
4. `messages/en-US.json`, `messages/it-IT.json`, `messages/pt-BR.json` — localized
   count/short clarification and removal of unused empty message.
5. `tests/unit/course-pages.test.ts` — revised expected output, real ICU formatting,
   synthetic non-empty approved/denied evidence and localized incomplete counts.
6. `docs/review/M0-08-editorial-refinements.md` — explicit exact-revision approval,
   before/after hashes and current outcome; historical proposal retained.
7. `docs/verification/M0-08-stage-a.md` — this evidence update.
8. `IMPLEMENTATION_PLAN.md` — D25, accurate status and current evidence.

No new tracked file was created during this refinement turn. Earlier M0-08
untracked implementation files remain in the working tree; no commit/staging.
Protected-file byte checks confirm no change to AGENTS/specification, canonical CV,
CV bundles/review records, source manifest, packages/lockfile, theme/global styles,
shared Markdown renderer or shell navigation. Exact source comparison and parsed
metadata/module/exercise/other-section comparisons confirm only the authorized
canonical prose changed. No other task status or release checkbox was advanced.

### Fresh verification of the final refinements

All npm/Node commands use `fnm exec --using=22.23.3`.

| Actual command/check                                                                       | Result                                                                                                                  |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                      | Exit 0; unchanged approved hash and 17 sections.                                                                        |
| `npm run validate:courses`                                                                 | Exit 0; two eligible approved public sources, one course.                                                               |
| `npm run validate:translations`                                                            | Exit 0; all three reviewed CV bundles pass release validation.                                                          |
| `npm exec --no -- vitest run tests/unit/course-pages.test.ts`                              | Exit 0; **31 focused tests**.                                                                                           |
| `npm test`                                                                                 | Exit 0; **296 tests across eight files**.                                                                               |
| `npm run typecheck`                                                                        | Exit 0; generated route types and strict TypeScript.                                                                    |
| `npm run lint`                                                                             | Exit 0; zero warnings.                                                                                                  |
| `npm run format:check`                                                                     | Exit 0; all matched files, including final documentation.                                                               |
| `npm run build`                                                                            | Exit 0 through normal prebuild translation validation; all twelve localized home/CV/course routes statically generated. |
| `node /private/tmp/digital-twin-M0-08-http.mjs`                                            | Exit 0; **34 production HTTP/build-manifest cases** rerun against the rebuilt/restarted server.                         |
| `node /private/tmp/digital-twin-M0-08-refinements-browser.mjs`                             | Exit 0; **14 browser groups** on installed Chrome 155.0.8059.80, described below.                                       |
| `node --experimental-strip-types /private/tmp/digital-twin-M0-08-refinement-integrity.mjs` | Exit 0; exact approved replacement, parsed content preservation and protected-file hashes verified.                     |
| Plan/checklist review and `git diff --check`                                               | Pass; M0-08 remains In progress, later tasks and release checklists unchanged; no whitespace errors.                    |

Focused tests exercise actual next-intl ICU formatting. Synthetic fixtures place
realistic non-empty exercise evidence in approved/public, draft, private and
revoked course sources: only approved/public detail output is exposed, with others
excluded from routes/static params/output. An empty list renders neither section
nor links to its missing anchor. Six locale/state cases parse valid planned and
partially completed course data, proving dynamic totals/statuses and ensuring
incomplete courses are not labeled fully completed. All previous publication,
security, locale and homepage/CV regressions remain green. No validation rule or
existing security assertion was bypassed or weakened.

Production Chrome checks cover six representative detail views: English desktop
light/mobile dark, Italian desktop/mobile light, Portuguese desktop dark/mobile
light. Each checks exact canonical prose, completion date, certificate URL,
localized count, single clarification, absent exercise section/links, correct
language, no horizontal overflow and 44px links. All eight anchors are navigated
directly in all three locales. Switching English → Italian preserves the nested
course path, Week 5 fragment and cookie. Scripts-disabled checks retain final
prose/progress/anchor behavior in all locales. Nine homepage/CV/listing routes
remain functional with course navigation. No uncaught page exception occurred.

Twelve final viewport screenshots show overview and page end. The initial capture
helper selected full document bounds; it was corrected to clip the actual viewport
at the current scroll offset, then the targeted run replaced those temporary
captures. The final files are twelve distinct targeted viewport captures. Local
`file://` gallery loading successfully decoded all twelve relative images. Agent
inspection checked English desktop overview, English mobile dark page end and
Italian mobile page end: readable concise text and footer following Learning
progress without an empty exercise panel. Final owner confirmation is not inferred.

Security: dependencies/lint configuration are unchanged; no new audit run was
necessary for these source/UI-only changes. Earlier Stage A production audit clean
and full audit's five D08 development-only findings remain historical evidence.
D08 scope and review deadline remain **November 19, 2026 or M1-17 implementation,
whichever comes first**, sooner on a compatible fix or exposure change. No waiver,
suppression, new exception or expanded exposure is introduced. Limitations remain
Chrome emulation, no physical-device/Safari/Firefox/screen-reader certification,
and original English editorial content. Certificate target content was not
re-audited; exact source URL and secure link behavior are preserved. Static source
revocation still requires a validated rebuild; later RAG behavior is outside scope.

### Targeted screenshot gallery and final confirmation

Exact local gallery:

```text
/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/refinements.html
```

```sh
open "/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-08/refinements.html"
```

[Open final refinement gallery](../../browser-output/M0-08/refinements.html).
The original 24-image gallery is retained as historical baseline and was not
regenerated. All captures/gallery/results are ignored local artifacts, not committed.
Final screenshot paths relative to the repository root:

- `browser-output/M0-08/refined-en-US-desktop-light-overview.png`
- `browser-output/M0-08/refined-en-US-desktop-light-page-end.png`
- `browser-output/M0-08/refined-en-US-mobile-dark-overview.png`
- `browser-output/M0-08/refined-en-US-mobile-dark-page-end.png`
- `browser-output/M0-08/refined-it-IT-desktop-light-overview.png`
- `browser-output/M0-08/refined-it-IT-desktop-light-page-end.png`
- `browser-output/M0-08/refined-it-IT-mobile-light-overview.png`
- `browser-output/M0-08/refined-it-IT-mobile-light-page-end.png`
- `browser-output/M0-08/refined-pt-BR-desktop-dark-overview.png`
- `browser-output/M0-08/refined-pt-BR-desktop-dark-page-end.png`
- `browser-output/M0-08/refined-pt-BR-mobile-light-overview.png`
- `browser-output/M0-08/refined-pt-BR-mobile-light-page-end.png`

Browser group results: `browser-output/M0-08/refinements-results.json`.
Preview remains <http://localhost:3108/en-US/courses/ai-engineer-core-track-llm-engineering>.
No M0-09, new dependencies, commit, push or deployment. **M0-08 remains In progress;
stop for the owner's final confirmation before Done.**

## Final owner approval and completion (D26)

The owner explicitly approves the final design and implemented editorial
refinements, including reviewed Portuguese progress and Italian overview.
Fresh browser verification closes the requested Italian Learning progress check:
exact heading/count/clarification, no clipping at 320/390/720/1440px in both themes;
new mobile-light/desktop-dark images visually inspected. All fresh completion
checks pass and only M0-08 is marked Done. [Final report](M0-08.md) records 296 tests,
34 HTTP/build cases, 17 Chrome groups, fresh audits and exact changed files.
This final decision supersedes every historical pending-approval statement above.

Italian verification gallery: `browser-output/M0-08/final-checks.html`.
Original and refinement galleries remain available. No application/source changes,
new dependencies, commit, staging, push, deployment or later task in finalization.
