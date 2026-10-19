# M0-07 Stage A — Portfolio and complete localized CV

Date: October 19, 2026. Current status: **Done — explicit final owner visual approval received and final verification passed (D22)**.
The [final M0-07 report](M0-07.md) records the owner’s explicit approval, final checks and completion. The Stage A/checkpoint history below preserves its then-pending states; they are not the current task status. No professional content or approval revision changed during finalization.

## Final mobile language-label refinement (D21)

The owner accepts the overall visual direction and requests only compact mobile
language labels before closing M0-07. Final confirmation is still required;
**M0-07 remains In progress, not Done**. Existing approved T14 guidance, T15
version-matched Next documentation, installed test tools and Chrome/CDP suffice;
prior tooling assessment/scopes remain valid. No installation or activation,
T17 still deferred. D08 remains unchanged; no new audit/security exception.

Minimal implementation: `LanguageSwitcher.tsx` renders full and compact visual
spans in the existing links. Each link's `aria-label` remains its full native
language name; both visual spans are aria-hidden to avoid duplicate announcements.
The existing CSS breakpoint (max-width 39.99rem) selects EN / IT / PT-BR on
mobile; desktop retains English (US) / Italiano / Português (Brasil). Mobile
links fill their three equal columns, with minimum 44px width/height and
nonwrapping abbreviations. Existing active border/underline, focus ring, language
attributes, native links, event handlers and route/cookie/fragment logic remain.
No viewport JavaScript, new listener, component or hydration-dependent label.

| Check                                                                      | Actual result                                                                                                                                                                                      |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test -- tests/unit/language-switcher.test.ts tests/unit/i18n.test.ts` | Exit 0, **53 tests**; three new SSR link/accessibility cases plus all 50 existing routing/preference/destination cases.                                                                            |
| `npm test`                                                                 | Exit 0, **265 tests across seven files**.                                                                                                                                                          |
| `npm run typecheck` / `npm run lint` / `npm run format:check`              | Exit 0, strict types, no lint warnings, whole-repository formatting.                                                                                                                               |
| `npm run build`                                                            | Exit 0 through the normal three-locale production translation gate; all six public routes prerender, no build warning.                                                                             |
| `git diff --check`                                                         | Exit 0.                                                                                                                                                                                            |
| Protected-input SHA-256 baseline                                           | Pass; canonical CV, all approved generated bundle bytes/reviews/hashes, course/manifest, specification, SEO module, messages, dependencies and lockfile unchanged byte-for-byte in this iteration. |
| Actual production Chrome harness                                           | Exit 0, **38 case groups**.                                                                                                                                                                        |

Browser command (approved Node 22.23.3):
`fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-mobile-switcher.mjs`.
The tested build is running at `http://localhost:3000` using the normal start
script. Isolated Chrome was closed after the checks.

The 38 groups cover 18 mobile combinations (three locales × 320/375/390px ×
light/dark), checking both home/CV headers for exact compact visual labels,
full Chrome AX accessible names, all three language targets at least 44×44 CSS
pixels, selected state and no line wrapping, overlap or horizontal overflow.
Three desktop locale checks preserve full visual/accessibility names. Nine
actual touch switches retain CV path/skills anchor, filter unapproved queries and
persist the cookie; three keyboard Tab/focus/Enter switches retain the employment
anchor. All locales retain compact labels/full accessible names and four-job CV
content with page JavaScript disabled. Print still hides the selector, and no
uncaught application exception occurred. An initial harness print selector
mistakenly selected primary navigation; it was corrected to select the actual
language nav, and the complete final run passed without application changes.

**Updated workspace-local gallery:**
[browser-output/M0-07/mobile-language-switcher.html](../../browser-output/M0-07/mobile-language-switcher.html).
It contains all 18 actual light/dark mobile-header captures, clearly labelled by
locale and width. PNG dimensions/existence were verified; all image references
are relative files for local Finder/VS Code access. The main `index.html` gallery
links this refinement, and its 390px mobile homepage/CV captures were refreshed
in both appearances. Browser images/manifests/results remain in the existing
ignored directory and out of Git. Representative files:

- `pt-BR-mobile-header-320-light.png`
- `it-IT-mobile-header-375-dark.png`
- `en-US-mobile-header-390-light.png`

Exact code/test/doc files changed in this iteration:
`components/LanguageSwitcher.tsx`, `components/LanguageSwitcher.module.css`,
`tests/unit/language-switcher.test.ts`, `IMPLEMENTATION_PLAN.md`, and this report.
No unrelated component, professional content, translation, source approval,
SEO or dependency change. No commit/push/deployment or task completion. Coverage
remains Chrome emulation rather than physical devices/cross-browser or a real
screen-reader certification. Stop for the owner's final confirmation.

## Checkpoint B owner editorial approval

The owner explicitly approved the exact revised Portuguese and Italian translations
in **M0-07 — Checkpoint B: Editorial Approval and Final Visual Review Preparation**,
including all four affected headline/summary/SEO fields, and reaffirmed the canonical
“Senior Software Engineer” positioning with React/TypeScript/Next.js/frontend
specialization. This records that actual decision, not inferred approval from tests.
The owner separately requires final visual approval; **M0-07 is not Done**.

Before writing any approval metadata, freshly parsed Node canonical normalization
and translation digest functions plus an independent Python standard-library
canonical JSON/NFC/LF/SHA-256 implementation verified these actual revisions:

| Revision              | Owner-approved and independently verified hash                     |
| --------------------- | ------------------------------------------------------------------ |
| Canonical sourceHash  | `b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f` |
| pt-BR translationHash | `71aef7267706d7ec893a34f21e0090bdcd9a2ad977caad3e964fa3f7b905e93d` |
| it-IT translationHash | `6ffaf6402bca31fb31b506a5eeb8989cec258cb690f8a1af7287e9b8afe161f7` |

The independent check also matched unchanged English bundle hash
`b94dadc344f3ac06172ae77decb7c9dfccf68c47b27d9ae3c2d75a66fe90e59c`.
No discrepancy was overridden. The current source and bundle inputs were compared
again to the independently verified snapshot immediately before the write.

Used existing `validateBundle`, `translationDigest`, `writeBundles` and approval
schema. Recorded eight genuine reviews (four per target) with the exact
sourceTextHash, translated textHash and evidence reference
`docs/verification/M0-07-stage-a.md#checkpoint-b-owner-editorial-approval`.
Two root records identify `reviewer: owner`, the verified sourceHash and exact
translationHash with that same evidence reference. No date, signature, earlier
approval or identity attestation was fabricated. All 70 unchanged target field
reviews/evidence objects remain identical. Both targets now have 39 reviewed
fields and matching root approvals; English remains canonical-copy/null approval.

`translate:cv` regenerated all three bundles through the normal workflow;
`review:translations` regenerated readable copies. Follow-up assertions verify
identical approved content/hash values, all fields reviewed, exact root approval,
and deterministic regeneration for each bundle. Only review metadata/approval
notices changed in the target artifacts. No canonical CV text, employment facts,
contact, course, source manifest, validator or contract was changed at Checkpoint B.
Historical M0-04/M0-06 reports remain untouched. The positioning review package
records current approval above its preserved historical Checkpoint A proposal.

### Checkpoint B tooling and scope

Read current instructions/specification/plan, M0-06 evidence, Checkpoint A review,
translation workflow and current page/contact tests. Reused the existing approved
T14 React Best Practices Skill, T15 bundled Next 16.4.2 CSS/RSC guidance, existing
Node 22.23.3/npm, validators/Vitest/TypeScript/ESLint/Prettier and Chrome/CDP.
Current session capabilities inspected; D19/D18 provenance, permissions and
assessment remain applicable. **Existing approved tools suffice.** No new package,
Skill, MCP, plugin, external account, font or paid API was installed/connected.
T17 remains deferred. Only task-owned stale preview processes were stopped;
the final reviewed production build is now running on localhost port 3000.

Dependency/lockfile/configuration and application code are unchanged in this
checkpoint. No fresh npm audit is claimed; D18's audits remain historical. D08's
exact local-development chain, restrictions and November 19, 2026 or M1-17 deadline
remain unchanged, sooner on fix/exposure changes. No new security finding,
exception, suppression, CI acceptance or authority expansion was introduced.
The approved LinkedIn URL was visited only as transient public-profile new-tab
navigation during requested browser verification; no sign-in/account action occurred.

### Checkpoint B automated and production results

All npm/Node commands used `fnm exec --using=22.23.3`.

| Actual command/check                                                                           | Result                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fresh Node hashes and independent Python hashes before approval                                | Pass; all owner-authorized exact revisions match actual current inputs.                                                                                                                                      |
| Existing approval-schema operation using `validateBundle`, `translationDigest`, `writeBundles` | Pass; 8 changed-field reviews and 2 root approvals recorded only after verification; unchanged 70 reviews/content/facts preserved.                                                                           |
| `npm run translate:cv`                                                                         | Exit 0; three normal regenerated bundles retain genuine owner approval and exact content/hash values.                                                                                                        |
| `npm run review:translations`                                                                  | Exit 0; current readable target copies report editorial approval records; English remains canonical copy.                                                                                                    |
| `npm run validate:cv`                                                                          | Exit 0, 17 sections and exact authorized source hash.                                                                                                                                                        |
| `npm run validate:courses`                                                                     | Exit 0, two eligible public/approved sources and one course; existing manifest/course unchanged.                                                                                                             |
| `npm run validate:translations`                                                                | Exit 0 for en-US, pt-BR, it-IT with the normal editorial gate.                                                                                                                                               |
| `npm test`                                                                                     | Exit 0, **262 tests across six files**, including all 12 current page/contact/gate cases and 48 translation-contract cases. All three real approved locales now execute the full route-rendering assertions. |
| `npm run typecheck`                                                                            | Exit 0; route types and strict TypeScript.                                                                                                                                                                   |
| `npm run lint`                                                                                 | Exit 0, no warnings.                                                                                                                                                                                         |
| `npm run format:check`                                                                         | Exit 0, whole repository including current data/docs.                                                                                                                                                        |
| `npm run build`                                                                                | Exit 0 through normal `prebuild` translation validation; Next 16.4.2 production build generates all six localized public pages with **no warnings**. No direct Next bypass command.                          |
| `git diff --check`                                                                             | Exit 0.                                                                                                                                                                                                      |
| Production HTTP harness                                                                        | Exit 0, **11 cases**: all six localized home/CV pages have correct content, document language, contacts, canonical/alternates and scope; unsupported locales and unimplemented course/chat routes stay 404.  |
| Production browser harness                                                                     | Exit 0, **49 case groups**, detailed below.                                                                                                                                                                  |
| Local-file gallery browser check                                                               | Exit 0; file:// gallery loads all 24 real PNG previews, references 48 distinct relative screenshot files and fits mobile width without a server.                                                             |
| Post-generation deterministic/content assertions                                               | Pass; all approved content/hashes and 70 unchanged review objects retained; all 39 fields per bundle reviewed; generator returns identical bundle objects.                                                   |

An initial temporary approval-helper import referenced `canonicalJson` from the
wrong module and stopped before any write; the unused import was removed. The
local-gallery harness initially expected 48 link elements instead of 72 (24 image
links plus 48 text links to 48 unique files); corrected the harness count and the
final check passed. No application, schema, test assertion or approval gate was
weakened to resolve either harness issue. Native Chrome emitted display-link
warnings in headless mode; final application checks/screenshots succeeded without
uncaught application exceptions.

### Checkpoint B actual browser and visual review coverage

Commands:

```sh
fnm exec --using=22.23.3 npm run start -- --port 3000
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-http.mjs
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-checkpoint-b-browser.mjs
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-gallery-check.mjs
```

Reused installed headless Chrome with isolated temporary profile, local CDP port
9237 and approved runtime launch. Screenshots are from the actual normal
production build, so no development overlay or conceptual mockup is substituted.

The 49 case groups cover:

- **24 full page/viewport/appearance cases:** all three locales × home/CV ×
  1440×1000 desktop / 390×844 mobile × light/dark. Confirm actual approved
  headline/content, language, anchor validity, minimum 44px link target heights and no
  horizontal document overflow. Save both full-page and viewport PNGs.
- **Six actual LinkedIn new-tab checks:** mouse input on each localized homepage
  and CV produces `Page.windowOpen` for the exact approved profile and a separate
  Chrome page target. Original page path stays unchanged; transient new tab is
  immediately closed. All 24 render cases also check `_blank`, exact
  `noopener noreferrer`, localized hidden announcement and internal same-tab
  semantics. No change to the public contact URL or email.
- **24 rendered contrast pairs:** 12 per appearance, normal/hover/selected text,
  focus ring and control boundary. All meet the checked 4.5:1 text / 3:1 control
  thresholds. Minimum tested normal-text pair: 5.23:1 light, 8.36:1 dark.
- Keyboard skip-to-main and visible Tab focus; Enter changes English CV to
  Italian while preserving the job anchor and dropping unapproved query input;
  locale preference persists. Mobile touch changes Italian CV to Portuguese
  preserving the skills anchor.
- All six routes reflow at 320px, 768px and 720px (the 1440px/200% layout
  equivalent). All six remain readable with page JavaScript disabled; complete
  CVs retain four jobs and native language links. No-JS keyboard navigation
  opens the CV and changes its language.
- Ordinary print CSS plus **six locale/system-appearance print cases**: full
  four-job CV, hidden header/sidebar/footer, black-on-white ink and readable
  print typography in both system appearances. Three locale print screenshots.
- Chrome AX landmarks/navigation/headings and absence of uncaught application
  exceptions or unexpected main-page external requests. Transient LinkedIn
  target navigation is the intentional external-link test, not an API/account
  integration.

Agent screenshot inspection confirms the current hero/skills composition,
selected experience hierarchy, complete CV text flow, contact visibility,
mobile selector wrapping and long Portuguese/Italian heading/paragraph wrapping.
The current card retains two columns on desktop and stacks naturally on mobile.
No clipping/overlap finding required a code or content change in this checkpoint.
This inspection is not the owner's final visual approval.

### Final local screenshot gallery and owner review

**Gallery:** [browser-output/M0-07/index.html](../../browser-output/M0-07/index.html)

Absolute Mac path:
`/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-07/index.html`.
Open that file from VS Code, or in Finder use Go → Go to Folder and enter
`/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-07/`, then open
`index.html` in a browser. This is a standalone local HTML file: relative PNG
paths, no JavaScript, network dependency or server needed. Browser-verified all
24 preview images load from `file://`; each card identifies locale/page/viewport,
exact viewport size and appearance and offers viewport/full-page image links.
The gallery also provides the three actual ordinary-print-style captures.

`browser-output/M0-07/screenshots.json` records the approved source/translation
hashes and 24 labelled screenshot pairs. `results.json` records the browser
case results. All artifacts are under the existing ignored browser-output root;
no PNG, browser profile, raw trace or authentication state is retained in Git.
Artifacts are temporary and may disappear after cleanup; this report preserves
essential textual verification evidence.

| Locale               | Homepage                            | Complete CV                            |
| -------------------- | ----------------------------------- | -------------------------------------- |
| English              | [Open](http://localhost:3000/en-US) | [Open](http://localhost:3000/en-US/cv) |
| Italian              | [Open](http://localhost:3000/it-IT) | [Open](http://localhost:3000/it-IT/cv) |
| Brazilian Portuguese | [Open](http://localhost:3000/pt-BR) | [Open](http://localhost:3000/pt-BR/cv) |

The reviewed production server is left running. If needed, rerun the normal
`npm run build` and `npm run start -- --port 3000` with the approved Node runtime.
No deployment/public release was performed.

Limitations: Chrome desktop/mobile emulation only, no physical device/Safari/
Firefox or real screen-reader certification. 200% is reflow-equivalent layout,
not physical-browser zoom validation. No Lighthouse/axe installation or score;
no generated PDF or printer-specific pagination certification. System fonts
vary by OS. Theme preference controls remain M0-09; AI/PDF/course-detail/database
features remain omitted. Existing D08 development audit findings remain subject
to the unchanged exception. Final owner visual approval is still required.

### Exact Checkpoint B changed files

- `content/generated/cv.pt-BR.json`
- `content/generated/cv.it-IT.json`
- `docs/review/cv.pt-BR.md`
- `docs/review/cv.it-IT.md`
- `docs/review/M0-07-positioning-review.md`
- `docs/review/M0-06-editorial-review.md` (context pointer only; historical approvals intact)
- `docs/verification/M0-07-stage-a.md`
- `IMPLEMENTATION_PLAN.md`
- `README.md`

Ignored local-only artifacts: `browser-output/M0-07/` gallery, screenshot pairs,
print captures, manifest and concise browser results. English content/review bytes,
canonical CV/source facts, application/test code, dependencies, specification,
M0-04/M0-06 reports, course/manifest and unrelated task/checklist states are
unchanged in Checkpoint B. No commit/push/deployment or task completion.

Everything below records the earlier Checkpoint A and D18 baseline states,
including their then-pending approvals and prior verification outcomes.

## Historical positioning iteration — Checkpoint A (D19)

### Authorization, baseline and tooling

The owner explicitly authorizes the controlled professional positioning change,
secure new-tab LinkedIn links and conservative visual refinement. The overall
visual direction is accepted, but new translations and the final visual result
require separate approval. No source/translation approval is inferred from tests.

Before editing, `approvedCv` returned normalized sourceHash
`82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`.
All three existing bundles passed exact production validation: English hash
`154d02ec8198b33a282652373b6f86039ceee615e22cd3af330b671555e247b2`,
Portuguese `aea13fb89afb5a7f44c696416fe726c01f91cab073a1d750d9109ca0597be700`,
Italian `c2f721d9d2f8836e5e3c361a5794cf95300b887a796d789d41a579bbf64d57a1`.
Each had 39 reviewed fields and the expected exact owner approvals/canonical-copy
state. The existing dirty files are the preceding M0-07 work in this session;
no unexpected source/content change required reconciliation. Those edits are
preserved. A temporary baseline snapshot supported exact before/after assertions.

| Existing approved tools / official source / publisher                                                                                                     | Recommendation and use                                                                           | Scope and access                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| T14 [React Best Practices](https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278/skills/react-best-practices), Vercel | Strongly recommended/reused; existing RSC and contact component composition, no new client code. | Installed project-local MIT guidance; unchanged D02 scope, no account or service fee.                                                               |
| T15 installed Next 16.4.2 docs / Vercel; [Next.js](https://github.com/vercel/next.js)                                                                     | Strongly recommended/reused; task-relevant bundled server/client and CSS documentation.          | Read-only local guidance; no separate Skill/download/setup.                                                                                         |
| T07/T08 existing Node 22.23.3/npm, validators, Vitest, TypeScript, ESLint, Prettier                                                                       | Strongly recommended/reused; canonical synchronization, offline review, gates and checks.        | Existing project/local permissions; no new package or paid API.                                                                                     |
| T12 existing Chrome/CDP and Node WebSocket / Google                                                                                                       | Reused for permitted English development routes only, with actual public loader checks intact.   | Isolated temporary browser profile; approved runtime launch, local pages and ignored workspace screenshots.                                         |
| T17/new tools or external services                                                                                                                        | No new setup recommended; T17 explicitly remains deferred. Existing approved tooling suffices.   | Session catalogs inspected; prior assessment reused within unchanged scope. No new dependency, Skill, MCP, plugin, account, secret or paid service. |

Dependency/lockfile contents did not change in this iteration. No security audit
was rerun; earlier D18 results remain historical. D08's exact exception, scope,
safeguards and November 19, 2026/M1-17 deadline are unchanged. No new exception
or suppression was introduced.

### Controlled content synchronization and Checkpoint A review

Only four canonical fields changed: `meta.headline`, `meta.seo.title`,
`meta.seo.description`, and `summary.body`. The old headline
“Senior React Developer / Frontend Engineer” becomes exactly “Senior Software
Engineer”; SEO title follows it. Only the personal “Senior Frontend Engineer”
opening in summary/SEO description becomes “Senior Software Engineer”. The
React/TypeScript/Next.js/frontend architecture specialization and remaining text
are untouched. The new positioning is owner-authorized, not a new experience claim.

Used existing `translate:cv -- --edits` once per target locale, then
`review:translations`. English regenerated deterministically from the canonical
source. Portuguese uses “Engenheiro de Software Sênior”; Italian uses the exact
preferred “Ingegnere del software senior”. Existing translations outside the four
changed fields remain byte-equivalent, including their 35 review objects per
locale. Exactly four fields per target are now needs-review/null review, and both
root approvals are null because source/translation revisions changed. No new
approval stamps or reviewer evidence were created. Whole-bundle reapproval is
required by the unchanged contract; field-level evidence reuse is not bundle approval.

| Revision                               | New hash                                                           |
| -------------------------------------- | ------------------------------------------------------------------ |
| Canonical normalized source            | `b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f` |
| en-US deterministic translation bundle | `b94dadc344f3ac06172ae77decb7c9dfccf68c47b27d9ae3c2d75a66fe90e59c` |
| pt-BR pending translation bundle       | `71aef7267706d7ec893a34f21e0090bdcd9a2ad977caad3e964fa3f7b905e93d` |
| it-IT pending translation bundle       | `6ffaf6402bca31fb31b506a5eeb8989cec258cb690f8a1af7287e9b8afe161f7` |

Independent Python canonical JSON/NFC/SHA-256 calculations matched all four Node
hashes. Exact assertions confirm unchanged employment objects (including historical
roles/dates/responsibilities), skills, all non-summary sections, names, education,
languages, email, URLs and location. Source manifest/course/specification unchanged.
Repeated `generateBundle` produces identical bundle objects for all locales.
Previously approved target revisions now fail as stale, and the new drafts fail
production approval validation as expected.

The complete before/after fields, proposed Portuguese/Italian excerpts and exact
approval request are in [the Checkpoint A editorial package](../review/M0-07-positioning-review.md).
Current full readable copies were regenerated, explicitly carrying DRAFT notices
for both targets. The M0-06 review index gained only a historical-context pointer;
its original hash approvals and the M0-06 verification report are preserved.

### LinkedIn and visual refinements implemented

`Contacts` now centrally sets `target="_blank" rel="noopener noreferrer"` on
approved external professional links, preserving the exact LinkedIn URL. The
existing external arrow remains decorative; screen-reader text announces the new
tab using localized UI messages: “Opens in a new tab”, “Abre em uma nova aba”,
“Si apre in una nuova scheda”. Email and internal navigation remain same-tab.
No external account/destination was opened during verification; tests inspect the
native link semantics and attributes. No new client component was introduced.

Preserved composition, numbering, selected jobs, skills card and CV sidebar.
Hero prose uses foreground text, 18px/1.75 line-height and bounded reading width;
CTA minimum height is 52px, with equal full widths on narrow screens. Increased
card padding/category spacing and 16px skill text. Employment names, roles,
metadata and descriptions have clearer size/weight/spacing differences. CV body
is 18px/1.75 with more paragraph/bullet space, 15px secondary metadata and clearer
technology summaries. Intermediate desktop widths stack CV job metadata before
prose to avoid cramped columns; print retains its compact readable sizing. New
reading-size tokens live in `styles/theme.css`. Header navigation uses the concise
UI label “CV” in every locale, preserving full CV document labels. Mobile language
links use a three-column wrapping grid and an explicit current-state border.
Contact text is 16px with wider spacing and existing strong focus outlines.
Palette, factual copy and locale switcher routing/persistence logic are unchanged.

### Current verification results (not the historical table below)

All npm/Node commands use `fnm exec --using=22.23.3`.

| Command/check                                                                                                       | Actual result                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline `approvedCv` + strict `validateBundle` on all three bundles                                                | Pass before edits; exact previous approved source/hash revisions verified.                                                                                                                                 |
| `npm run translate:cv -- --edits /private/tmp/digital-twin-M0-07-positioning-pt-BR.json` and matching it-IT command | Exit 0; no approval granted, unchanged field reviews preserved.                                                                                                                                            |
| `npm run review:translations`                                                                                       | Exit 0; current full readable copies, target DRAFT labels.                                                                                                                                                 |
| `npm run validate:cv`                                                                                               | Exit 0, 17 sections, new authorized normalized hash.                                                                                                                                                       |
| `npm run check:translation-drafts`                                                                                  | Exit 0, all three pass structure/protected facts/current fingerprints; not a release approval.                                                                                                             |
| `npm run validate:translations`                                                                                     | Expected exit 1: English passes; pt-BR/it-IT each reject with “Translated fields still need owner review”. Pending editorial approval.                                                                     |
| `npm run build`                                                                                                     | **Not run in this iteration** because the production editorial gate correctly rejects target drafts. No direct Next build or alternate approval flag used.                                                 |
| `npm test`                                                                                                          | Exit 0, **262 tests across six files**, including 12 portfolio/contact/gate cases and unchanged 48 translation-contract tests.                                                                             |
| `npm run typecheck`                                                                                                 | Exit 0; Next route generation and strict TypeScript.                                                                                                                                                       |
| `npm run lint`                                                                                                      | Exit 0, no warnings.                                                                                                                                                                                       |
| `npm run format:check`                                                                                              | Exit 0; final changed documentation also checked.                                                                                                                                                          |
| `git diff --check`                                                                                                  | Exit 0.                                                                                                                                                                                                    |
| Exact baseline comparison + independent Python hashes                                                               | Pass; exactly four changed canonical/translated fields, 35 target field evidence objects unchanged, all protected professional facts preserved, old approvals rejected, regenerated objects deterministic. |
| English Chrome development-browser checks                                                                           | **15 groups pass**; details below.                                                                                                                                                                         |
| Current development HTTP gates                                                                                      | Four target home/CV requests reject with HTTP 500 and no draft headline in the response; `/fr-FR/cv` is 404. No unapproved page exposed.                                                                   |

Existing route tests now explicitly assert rejection when real current bundles
are pending and retain full rendering checks when editorial approval exists.
They do not mock current approval. Added three localized contact tests for the
new-tab announcement/attributes and unchanged email behavior, plus canonical
positioning/deterministic normalization checks. Shared components/English pages
retain anchor/fact coverage; offline schema validation of target bundles is
kept separate from permission to render public routes. Existing validators,
contracts, approval mechanisms and negative fixture tests are unchanged.

Initial focused tests caught a test-only error-message regex (“needs” versus
“need”); corrected to recognize the actual contract errors, without changing
runtime errors/gates. The first sandboxed Next dev launch could not start its
macOS FSEvent watcher; the required runtime escalation was approved and the same
command then worked. No package or server configuration workaround was introduced.

### English-only interim visual evidence and remaining gate

The new English canonical bundle is valid for rendering, so its existing routes
were verified using `npm run dev -- --port 3007`. This is a local development
preview, not a production build or a route that allows drafts. The same unchanged
public loader rejects both translated drafts. The old port-3000 production artifact,
if still running, represents the historical D18 build and is not this iteration.

Browser command:
`fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-positioning-browser.mjs`.
Reused isolated headless Chrome profile/port 9237; closed Chrome after verification.

The 15 English-only case groups cover home/CV at 1440×1000 and 390×844 in light
and dark appearances; new authorized headline, no horizontal overflow, 44px
LinkedIn target and localized accessible new-tab semantics, internal same-tab links;
320/768/720px reflow; Tab/Enter skip-to-main and visible LinkedIn focus; both pages
with JavaScript disabled, including all four CV jobs; and black-ink print layout
under both system appearances. 720px is the 1440px/200% reflow equivalent, not a
physical-device zoom test. Earlier palette contrast evidence remains applicable
because color pairs did not change; no new full contrast/accessibility audit claimed.

Screenshots are now **inside the local workspace**, in the existing ignored
`browser-output/m0-07-checkpoint-a/` directory. No binaries are staged/committed.
Open [the local screenshot gallery](../../browser-output/m0-07-checkpoint-a/index.html)
or the full-page actual-application files:

| English-only interim view | Workspace image                                                              |
| ------------------------- | ---------------------------------------------------------------------------- |
| Homepage desktop          | [Open](../../browser-output/m0-07-checkpoint-a/en-US-home-desktop-light.png) |
| Homepage mobile           | [Open](../../browser-output/m0-07-checkpoint-a/en-US-home-mobile-light.png)  |
| Complete CV desktop       | [Open](../../browser-output/m0-07-checkpoint-a/en-US-cv-desktop-light.png)   |
| Complete CV mobile        | [Open](../../browser-output/m0-07-checkpoint-a/en-US-cv-mobile-light.png)    |

The same names ending in `-dark.png` show dark appearance. These are interim
English screenshots; **final multilingual screenshots/build and final visual
approval are deferred until renewed editorial approval**. No draft page is
rendered in these artifacts. Browser coverage is Chrome emulation only, no
physical device, Safari/Firefox, real screen-reader or printer certification.
Pending locales currently produce a fail-closed 500 in development, not a localized
public error design; no production release is prepared in this state.

### Files changed in this iteration

- `content/cv.md`: four authorized positioning fields only.
- `content/generated/cv.{en-US,pt-BR,it-IT}.json`: controlled synchronized revisions.
- `docs/review/cv.{en-US,pt-BR,it-IT}.md`: regenerated current readable copies.
- `docs/review/M0-07-positioning-review.md`: new exact-revision Checkpoint A package.
- `docs/review/M0-06-editorial-review.md`: historical-approval context pointer only.
- `components/cv/{Contacts,CvDocument}.tsx`, `components/portfolio/Portfolio.tsx`,
  `lib/cv/page-labels.ts`, `messages/{en-US,pt-BR,it-IT}.json`: shared external-link
  semantics, localized announcement and short shell CV labels.
- `styles/{globals,theme}.css`, `components/LanguageSwitcher.module.css`,
  `components/cv/CvPrint.module.css`: conservative readability/layout refinements.
- `tests/unit/portfolio.test.ts`: current editorial gate and new contact/positioning checks.
- `README.md`, `IMPLEMENTATION_PLAN.md`, this report: current gate/review evidence.
- Ignored `browser-output/m0-07-checkpoint-a/`: temporary English screenshots,
  local gallery and concise browser results, outside Git history.

No specification, course, source manifest, historical M0-06 verification evidence,
contract/validator, dependency/lockfile, later task, release checklist, commit,
push, deployment or paid-service change. **Stop at Checkpoint A:** owner must review
and explicitly approve the two exact translated revisions (or request changes).
M0-07 remains In progress, with separate visual approval still required afterward.

## Historical initial Stage A delivery — D18

The following results describe the earlier approved-content baseline. They do not
assert approval of the new translation revisions or a current passing production
gate. The M0-06 completion report remains unchanged historical evidence.

Implementation and technical verification were complete for that initial Stage A baseline. Passing checks
and this agent's screenshot inspection do not constitute owner visual approval.
No Stage B, commit, push, deployment or public release was performed.

## Authorization, prerequisites and tooling

Read repository instructions, relevant specification Sections 7/7.1, 12–16,
18 and 22, the implementation plan, M0-04–M0-06 content/routing/translation
implementations and their verification evidence. M0-05/M0-06 are Done.
The initial checkpoint changed only this report and the plan; those edits were
preserved. The owner then explicitly approved exactly Tailwind 4.3.3 and its
PostCSS plugin 4.3.3, ordinary transitive/platform dependencies, package/lock
updates and bounded configuration, with lifecycle scripts disabled. D17/D18
record the assessment, actual decision and setup; approval is not inferred.

| Tool / official source / publisher                                                                                                                                         | Decision and M0-07 use                                                                                                                                                                                             | Scope, access, compatibility, privacy and cost                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T14 [React Best Practices](https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278/skills/react-best-practices), Vercel                  | **Strongly recommended/reused**, installed and approved. Read Skill plus serialization and analyzable-path rules; preserve RSC and narrow client props.                                                            | Existing project-local MIT guidance, no setup/account/fee. No collection-wide install.                                                                                                                                                                                                                                                                                         |
| T15 [Next.js](https://github.com/vercel/next.js), Vercel                                                                                                                   | **Strongly recommended/reused**, approved installed 16.4.2 docs: `11-css.md`, `05-server-and-client-components.md`, `14-metadata-and-og-images.md` under `node_modules/next/dist/docs/01-app/01-getting-started/`. | Local read-only version-matched guidance; no new documentation Skill or full documentation copy.                                                                                                                                                                                                                                                                               |
| T07/T08 installed Node/npm, Vitest/TypeScript/ESLint/Prettier, respective maintainers                                                                                      | **Strongly recommended/reused** for all deterministic checks.                                                                                                                                                      | Existing local scope; no extra test framework, service, credentials or API fees. D08 unchanged.                                                                                                                                                                                                                                                                                |
| T12 existing [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/), Google                                                                       | **Strongly recommended/reused.** Existing browser inventory was empty; reused installed Chrome and Node's built-in WebSocket as in M0-05. Local headless launch received runtime approval.                         | Isolated temporary profile, localhost application only; no browser/driver installation, personal browsing profile, account or paid service. Screenshots/raw logs remain outside Git.                                                                                                                                                                                           |
| T17 [Web Design Guidelines Skill](https://github.com/vercel-labs/agent-skills/blob/ba46938889d4e58635362fb8f618e1178ac3ec46/skills/web-design-guidelines/SKILL.md), Vercel | **Optional; explicitly remains deferred.** Supplemental focus/anchor/wrapping/touch/hydration review has meaningful but largely overlapping value. **Not installed or activated.**                                 | Reviewed Skill 1.0.0 at `ba46938889d4e58635362fb8f618e1178ac3ec46`, guidelines at `4ecfb9fb8d1d3b7009674869b3aaee2f904042e1`. MIT collection per prior assessment. Potential project-local files/public GitHub fetches; no credential/upload instruction or fee in reviewed Skill. Mutable remote instructions require review and cannot override governance or approved copy. |
| [Tailwind Next.js integration](https://tailwindcss.com/docs/installation/framework-guides/nextjs), Tailwind Labs                                                           | **Strongly recommended; explicitly approved and installed.** Exact `tailwindcss@4.3.3`, `@tailwindcss/postcss@4.3.3`.                                                                                              | Project dev dependencies; registry access, no account/key/runtime CDN or service fee. Ordinary native/platform packages reviewed; scripts disabled. No legacy v3 configuration or extra direct PostCSS dependency.                                                                                                                                                             |
| T16/T18, new test/axe/font/icon/UI packages, external service plugins                                                                                                      | **Not recommended for new setup in this task; inactive.**                                                                                                                                                          | Existing capabilities suffice. No new Skill/MCP/plugin/service or font asset; no credentials or paid API. Theme controls remain M0-09.                                                                                                                                                                                                                                         |

T17 was researched only. Its generic copy, keyboard-handler, truncation and
state-library suggestions do not authorize approved text edits, redundant native
link handlers, clipped CV content or new dependencies.

## Dependency installation, compatibility and security

Verified before installation: Node 22.23.3/npm 10.9.9, Next 16.4.2, React/React DOM
19.3.1, TypeScript 5.9.3 and existing tooling. Inspected exact npm metadata and
installed Next's Tailwind integration guidance. The PostCSS plugin has no
React/TypeScript peer coupling; oxide's Node >=20 requirement accepts Node 22.
The actual build/type/lint/test runs verify integration beyond metadata.

All npm/Node commands below used `fnm exec --using=22.23.3`. Registry commands used
`--cache /private/tmp/digital-twin-npm-cache`.

```sh
npm install --save-dev --save-exact tailwindcss@4.3.3 @tailwindcss/postcss@4.3.3 \
  --ignore-scripts --no-audit --no-fund --engine-strict \
  --cache /private/tmp/digital-twin-npm-cache
```

Exit 0: 17 packages installed, 34 new lock entries including platform variants.
Every pre-existing non-root lock entry is byte-equivalent as parsed JSON: no
existing version, integrity, resolved URL or classification changed. Root changes
are the two approved dev dependencies. New lock entries use MIT, ISC and MPL-2.0
(lightningcss/platform binaries). None declares `hasInstallScript` in the lock;
lifecycle scripts were disabled regardless. No risky executable download script,
new privilege, credential or paid service was needed.

`npm ls --all --json`: exit 0, no missing/invalid dependency or peer errors.
It reports six optional extraneous WASM/platform-support entries: existing
`@emnapi/runtime` and `@img/sharp-wasm32`, plus `@emnapi/core`,
`@emnapi/wasi-threads`, `@napi-rs/wasm-runtime` and `@tybys/wasm-util` after
installation. These are npm's optional native/WASM support artifacts, not new
direct dependencies; no cleanup or unrelated package changes were made.

- `npm audit --omit=dev --json`: **exit 0, zero vulnerabilities**.
- `npm audit --json`: **exit 1, the same five high development entries**, only
  `GHSA-vfj7-8cjw-p6xm`: `eslint-config-next@16.4.2` →
  `@next/eslint-plugin-next@16.4.2` → `fast-glob@3.3.1` →
  `micromatch@4.0.8` → `braces@3.0.3`. **No newly introduced audit findings.**

D08 remains limited to the exact approved local-development chain and safeguards.
No exception, waiver, override, suppression, forced fix, untrusted glob or CI
acceptance was added. Review deadline stays **November 19, 2026 or M1-17
implementation, whichever comes first**, sooner if a compatible fix or changed
exposure appears. A clean audit is not a guarantee against undisclosed flaws.

## Architecture, content and behavior

- `app/[locale]/layout.tsx`: validated locale and document language; shared header,
  existing language switcher, native overview/CV links, skip link and footer.
- `app/[locale]/page.tsx`: server metadata and `Portfolio`; approved headline,
  first complete summary paragraph, all skill groups, two selected employment
  introductions, approved contacts and both education entries.
- `app/[locale]/cv/page.tsx`: server metadata and `CvDocument`; full summary, all
  four employment entries including complete responsibilities/technologies, skills,
  education and language proficiency. Browser Print needs no script.
- `lib/cv/public.ts`: React request-scoped cache around existing `approvedCv`,
  `readBundle`, `validateBundle` with approval required, and exact locale check.
  Only validated `bundle.content` is returned; review/provenance records are not
  client props. No runtime/build translation, provider call, ingestion or write.
- `lib/cv/translation-files.ts`: existing symlink preflight retained; three literal
  allowlisted read paths bound Next output tracing. CLI semantics, source contracts,
  generated bytes, approval hashes and validators are preserved.
- Shared server components render contacts, skills, education, employment dates
  and Markdown. The existing Markdown parser produces React text/elements, never
  injected HTML. Only safe public HTTPS Markdown destinations become links;
  unsupported/raw HTML is escaped. Contact email is the approved explicit mailto.
  External professional links use `rel="noopener noreferrer"` and the same tab.
- UI messages hold labels only. `getPageLabels` obtains them through next-intl.
  Professional text, job titles and descriptions are never hardcoded there.
- `cvMetadata` derives approved localized titles/descriptions, canonical,
  reciprocal hreflang/x-default and basic Open Graph metadata. Local default
  metadata origin is `http://localhost:3000`; a future authorized deployment must
  set `SITE_URL` to its approved public origin. No deployed domain is invented.

All 17 canonical section identities exist exactly once on each complete CV.
Top-level sections use h2 beneath one page h1; employment/skill/degree headings
use h3 and employment subheadings h4. Stable IDs and semantic employment times
remain locale-independent; month presentation uses `Intl.DateTimeFormat` in UTC.
All professional content, contacts, source approval and translated terminology
remain unchanged. Existing M0-06 validation still blocks stale/unreviewed bundles.

## Visual decisions and accessibility

Cool neutral background, strong blue primary actions and restrained teal metadata;
solid reading surfaces, editorial dividers and whitespace instead of decorative
landing-page artwork. Desktop homepage has asymmetric introduction/skills columns;
CV has a section-navigation rail and date/content employment blocks. Mobile stacks
in natural reading order; language controls wrap, navigation stays visible and
there is no scripted hamburger. Dates remain intact instead of breaking mid-date.

`styles/theme.css` is the palette/type/spacing/print source; Tailwind 4 maps semantic
utilities to it. `styles/globals.css` owns shared composition and responsive rules;
`CvPrint.module.css` owns ordinary print layout and break rules. Print aliases force readable black-on-white content in either system
appearance. Body text is 17px,
hero summary 18px, small metadata 14–15px, 1.65 line-height, bounded prose width and
responsive 40–72px page names. The approved system font fallback avoids new font
assets, licenses, network requests and font-loading shifts. All text is visible
at initial server render; no animation, new client component or browser measurement
is required. Only the existing language switcher uses client interaction.

Automatic dark appearance uses the same semantic tokens and works without JS.
Persisted System/Light/Dark controls and next-themes remain M0-09. No placeholder
control claims those controls or PDF/chat/course functionality exists.

Native links, visible 3px focus outlines, keyboard skip-to-main focus, landmark
structure, stable anchors, non-color-only current-language state and at least
44px rendered contact/navigation targets were checked. Long descriptions and
translated labels wrap without hidden text or horizontal document overflow.
There is no motion to disable. Representative rendered token combinations in
both appearances passed contrast checks: minimum tested text ratio **5.23:1
light, 8.36:1 dark**; control border/focus combinations exceed 3:1. Tested primary
normal/hover pairs and selected-language surface text. Decorative separators are
not used as essential control boundaries.

## Actual verification results

| Command / check                                                                                        | Final result                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                                  | Exit 0, 17 sections, exact approved sourceHash `82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`.                                                              |
| `npm run validate:translations`                                                                        | Exit 0 for en-US, pt-BR, it-IT through normal production prebuild; no bypass.                                                                                                   |
| `npm test -- tests/unit/portfolio.test.ts`                                                             | Exit 0, 8 new focused cases.                                                                                                                                                    |
| `npm test`                                                                                             | Exit 0, 258 tests across 6 files.                                                                                                                                               |
| `npm test -- tests/unit/portfolio.test.ts tests/unit/translations.test.ts` after literal reader change | Exit 0, 56 tests, including retained symlink/approval/CLI cases.                                                                                                                |
| `npm run typecheck`                                                                                    | Exit 0, Next route types and strict TypeScript.                                                                                                                                 |
| `npm run lint`                                                                                         | Exit 0, zero warnings.                                                                                                                                                          |
| `npm run format:check`                                                                                 | Exit 0, whole repository.                                                                                                                                                       |
| `npm run build`                                                                                        | Exit 0, normal translation-gated Next 16.4.2 production build, all six localized pages statically generated; final build has no warning.                                        |
| `git diff --check`                                                                                     | Exit 0.                                                                                                                                                                         |
| Temporary production HTTP harness                                                                      | Exit 0, 11 cases: six actual pages with language/content/contacts/canonical/alternates/scope checks; 404 for `/fr-FR`, `/fr-FR/cv`, `/en-GB/cv`, `/en-US/courses`, `/api/chat`. |
| Temporary Chrome browser harness                                                                       | Exit 0; actual case details below and in temporary `results.json`.                                                                                                              |
| Protected source preservation                                                                          | Git diff confirms no change to specification, AGENTS.md, canonical CV, all generated bundles/review hashes, course or source manifest.                                          |

New tests render the actual async route components with only label-service and
not-found boundaries mocked. They check all corresponding approved Markdown text
leaves, all four jobs/dates/titles, language/education/skills, approved contacts,
unique anchors, metadata, unsupported routes, unavailable publication, missing
editorial approval and safe Markdown rendering. Existing 50 locale/routing tests
and 48 translation tests remain intact. HTTP/browser checks exercise actual
production routing, localization and HTML without those mocks.

Initial findings resolved: ESLint rejected an anonymous default PostCSS export;
a named configuration fixed it. The first build warned that the existing dynamic
bundle reader traced the whole project; literal final paths removed the warning
without dropping symlink checks. Screenshot review found a cramped desktop date
column; widening it and keeping date strings together improved readability.
The browser contrast harness initially did not expand optimized three-digit hex
colors; its parser was corrected and the complete run passed. No failed result
was counted as passing and no lint/test/security rule was weakened.

## Real browser coverage and retained evidence

Started the tested production application at `http://localhost:3000` with
`fnm exec --using=22.23.3 npm run start -- --port 3000`. Reused installed Chrome
headless with isolated `/private/tmp/digital-twin-chrome-m0-07-profile`, localhost
remote-debugging port 9237 and the M0-05 background-networking/telemetry flags.
The temporary Node CDP harness installs nothing.

The final complete browser run passed **37 case groups**. Actual checks cover:

- 24 page/viewport/appearance cases: all six routes, 1440×1000 desktop and
  390×844 mobile emulation, automatic light/dark. Correct language, real anchors,
  44px targets and no horizontal overflow; full-page screenshots captured.
- 24 contrast measurements (12 per palette), including primary/hover text,
  muted text, selected surface text, focus ring and secondary-action border.
- The keyboard skip link transfers focus to main; desktop Tab/Enter visible focus and existing language switcher:
  `/en-US/cv?discard=1#experience-chegg` → `/it-IT/cv#experience-chegg`;
  query removed, fragment retained and locale cookie persisted.
- Mobile touch locale switch `/it-IT/cv#skills` → `/pt-BR/cv#skills`.
- All six routes also fit 320px, 768px and 720px layouts. The 720px case tests
  reflow equivalent to a 1440px desktop at 200%; this is not physical browser
  zoom/device validation.
- All six pages retain readable content and native language links with page
  JavaScript disabled; each complete CV still has four employment entries. Native
  keyboard navigation opens the CV and switches its language without JavaScript.
- Ordinary print CSS hides header/rail/footer and retains the complete CV;
  Chrome AX tree exposes main/banner/contentinfo/navigation/headings.
- No uncaught JavaScript exceptions or external application network requests.

After the final print-palette refinement, the normal production build passed
again with no warnings. Restarted that build and ran a focused additional
**two-case print regression**: under both light and dark system appearance,
employment roles, metadata and skill text render black on white, navigation is
hidden and actual print-style screenshots were refreshed. The isolated headless
browser was closed; the local application server remains running.

Exact temporary harness commands (using the same approved Node runtime):

```sh
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-http.mjs
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-browser.mjs
fnm exec --using=22.23.3 node /private/tmp/digital-twin-M0-07-print.mjs
```

Raw harnesses: `/private/tmp/digital-twin-M0-07-{http,browser}.mjs`.
Screenshots/results: `/private/tmp/digital-twin-M0-07-visual/`.
No browser profile, screenshot, raw trace or binary evidence is committed.
Temporary evidence can disappear on cleanup; this textual evidence remains.

Representative actual views:

| View                       | Screenshot                                                                       |
| -------------------------- | -------------------------------------------------------------------------------- |
| Homepage desktop           | [Full page](/private/tmp/digital-twin-M0-07-visual/en-US-home-desktop-light.png) |
| Complete CV desktop        | [Full page](/private/tmp/digital-twin-M0-07-visual/en-US-cv-desktop-light.png)   |
| Homepage mobile            | [Full page](/private/tmp/digital-twin-M0-07-visual/en-US-home-mobile-light.png)  |
| Complete CV mobile         | [Full page](/private/tmp/digital-twin-M0-07-visual/en-US-cv-mobile-light.png)    |
| Italian desktop dark       | [Homepage](/private/tmp/digital-twin-M0-07-visual/it-IT-home-desktop-dark.png)   |
| Portuguese mobile          | [Homepage](/private/tmp/digital-twin-M0-07-visual/pt-BR-home-mobile-light.png)   |
| Italian complete CV mobile | [Full page](/private/tmp/digital-twin-M0-07-visual/it-IT-cv-mobile-light.png)    |
| Ordinary print CSS         | [CV](/private/tmp/digital-twin-M0-07-visual/en-US-cv-print.png)                  |

All locales follow the same filename convention: `{locale}-{home|cv}-{desktop|mobile}-{light|dark}.png`.
Full-length screenshots should be opened at native scale for reading. No conceptual
mockup substitutes for these implemented application captures.

## Local owner review and remaining limitations

The local production server is left running for review. If it has stopped:

```sh
fnm exec --using=22.23.3 npm run build
fnm exec --using=22.23.3 npm run start -- --port 3000
```

| Locale               | Homepage                            | Complete CV                            |
| -------------------- | ----------------------------------- | -------------------------------------- |
| English              | [Open](http://localhost:3000/en-US) | [Open](http://localhost:3000/en-US/cv) |
| Italian              | [Open](http://localhost:3000/it-IT) | [Open](http://localhost:3000/it-IT/cv) |
| Brazilian Portuguese | [Open](http://localhost:3000/pt-BR) | [Open](http://localhost:3000/pt-BR/cv) |

Review hierarchy, wording as presented, spacing, mobile reading flow and the
complete employment history. Switch language while on a CV anchor, use Tab/Enter,
change system appearance and try ordinary browser Print. Supply explicit visual
approval or requested refinements; M0-07 remains **In progress** until then.

Limitations: Chrome emulation only, no physical device/Safari/Firefox or real
screen-reader certification. AX/contrast/keyboard checks are focused evidence,
not a complete WCAG audit. Lighthouse/axe were not installed or run; no score is
claimed. Browser Print CSS was inspected without generating a PDF or validating
a printer's pagination. External email/LinkedIn destinations were verified as
approved hrefs, not sent/opened as external-account actions. Fragment preservation
needs JavaScript because the fragment is unavailable server-side; no-JS language
links preserve the page path. System font appearance varies by OS. Broader SEO,
explicit theme preference controls, courses, PDFs, AI, database and hosting remain
later tasks. Full npm audit remains subject to the unchanged D08 exception.

## File inventory

Created:

- `app/[locale]/cv/page.tsx`
- `components/portfolio/Portfolio.tsx`
- `components/cv/Contacts.tsx`
- `components/cv/CvDocument.tsx`
- `components/cv/CvPrint.module.css`
- `components/cv/Experience.tsx`
- `components/cv/Markdown.tsx`
- `components/cv/Sections.tsx`
- `lib/cv/public.ts`
- `lib/cv/page-labels.ts`
- `lib/cv/metadata.ts`
- `styles/theme.css`
- `styles/globals.css`
- `postcss.config.mjs`
- `tests/unit/portfolio.test.ts`
- This `docs/verification/M0-07-stage-a.md` report (created at the initial checkpoint).

Modified:

- `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`
- `components/LanguageSwitcher.module.css` (existing switcher logic unchanged)
- `lib/cv/translation-files.ts` (bounded read paths only)
- `messages/en-US.json`, `messages/it-IT.json`, `messages/pt-BR.json` (UI only)
- `package.json`, `package-lock.json` (approved dependency pair only)
- `README.md`, `IMPLEMENTATION_PLAN.md`
