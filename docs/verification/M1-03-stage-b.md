# M1-03 Stage B — manifest downloads and final delivery gates

**Final status: M1-03 Done (D52), October 20, 2026.** The owner explicitly
approves Stage B and final completion; mandatory final review passes. See
[final acceptance](M1-03.md) for freshly executed checks, complete inventory and
accepted limitations. The original Stage B scope/results below are retained historical
evidence; their pending/In-progress statements describe that earlier checkpoint
and are superseded by D52. Finalization did not change implementation or artifacts.

October 20, 2026. **Stage B implemented; M1-03 In progress (D51), pending final
owner acceptance.** Stage A is explicitly approved. No CI, deployment, Git staging,
commit/push, dependency installation, browser download or unrelated task work.

## Scope and tooling checkpoint

Read AGENTS.md, the governing specification/plan, M1-01/M1-02 acceptance, Stage A
report and actual PDF, UI, localization, build, CSP and static-serving code.
Reused the accepted tooling assessment, installed T14 React guidance (server-side
selection/minimal props/bounded tracing) and T15 Next.js 16.4.2 bundled documentation.
Refreshed official [headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers),
[distDir](https://nextjs.org/docs/app/api-reference/config/next-config-js/distDir)
and [Playwright Download](https://playwright.dev/docs/api/class-download) guidance.
Existing approved Node/npm, Vitest/Zod, Python/pypdf and pinned Playwright Core/
Chromium suffice. No new tool, account, service or setup is proposed or activated.

## Exact Stage B files

Stage A changes remain pending in the same working tree. This table lists Stage B
additions/edits relative to that approved Stage A state; the original Stage A report
and generator helper-call extraction remain historical Stage A work.

| File                                  | Stage B change                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `lib/cv/pdf-files.ts`                 | Extracts existing read-only manifest/path/integrity helpers unchanged.                                                   |
| `scripts/lib/pdf-files.ts`            | Reexports shared readers, retains existing generation/publication functions.                                             |
| `lib/cv/pdf-current.ts`               | Shared current approved CV/bundle identities and manifest freshness gate.                                                |
| `scripts/lib/pdf-inputs.ts`           | Uses shared current bundle gate, retains complete localized inspection evidence.                                         |
| `lib/cv/pdf-download.ts`              | Server-only current manifest selection, safe development omission and exact header rules.                                |
| `scripts/verify-pdfs.ts`              | Exports its input snapshot for build consistency; snapshots new shared identity helper.                                  |
| `scripts/lib/pdf-build.ts`            | Build-state digest, strict completion record, HTML/header and final-output checks.                                       |
| `scripts/build-site.ts`               | Explicit preparation/final compiler orchestration and pre/post PDF verification.                                         |
| `scripts/verify-pdf-build.ts`         | Read-only final publication/start consistency gate.                                                                      |
| `scripts/lib/pdf-browser.ts`          | Generator invokes dedicated preparation build and serves its output; bounded browser/readiness cleanup unchanged.        |
| `next.config.ts`                      | Separate fixed output directories and exact manifest-derived static PDF headers.                                         |
| `scripts/finalize-csp.ts`             | Chooses one of two fixed build directories; CSP policy/scanner/inventory unchanged.                                      |
| `package.json`                        | Explicit preparation scripts, final build orchestrator, post-CSP delivery and normal-start gates.                        |
| `app/[locale]/cv/page.tsx`            | Resolves locale download on server alongside existing CV/labels.                                                         |
| `components/cv/CvDocument.tsx`        | Ordinary-screen native download anchor near professional contacts; print variant omits it.                               |
| `components/portfolio/Portfolio.tsx`  | Adds only the shared label type; no homepage download.                                                                   |
| `lib/cv/page-labels.ts`               | Resolves localized UI label.                                                                                             |
| `messages/en-US.json`                 | Adds `Download CV (PDF)`.                                                                                                |
| `messages/it-IT.json`                 | Adds `Scarica il CV (PDF)`.                                                                                              |
| `messages/pt-BR.json`                 | Adds `Baixar currículo (PDF)`.                                                                                           |
| `styles/globals.css`                  | Small control spacing and ordinary-page print hiding; no print-view layout change.                                       |
| `tsconfig.json`                       | Includes generated types from the separate preparation output.                                                           |
| `.gitignore`                          | Ignores the dedicated generated `.next-pdf/` output.                                                                     |
| `.prettierignore`                     | Excludes that generated output from formatting.                                                                          |
| `eslint.config.mjs`                   | Adds only a literal generated-output ignore; no lint rule/advisory suppression or untrusted glob input.                  |
| `tests/unit/pdf-delivery.test.ts`     | 30 focused reader/output/start/build orchestration cases.                                                                |
| `tests/unit/pdf-verification.test.ts` | Copies the new shared identity helper into existing temporary fixtures.                                                  |
| `tests/unit/portfolio.test.ts`        | Replaces historical PDF prohibition with isolated native-download assertions; retains privacy/content/navigation checks. |
| `scripts/verify-pdf-delivery.mjs`     | Repeatable loopback HTTP and approved-browser download/accessibility smoke.                                              |
| `README.md`                           | Operator sequence, preparation/final distinction, gates, missing artifacts and cache behavior.                           |
| `IMPLEMENTATION_PLAN.md`              | D51 authorization/evidence; In progress, final acceptance pending.                                                       |
| `docs/verification/M1-03-stage-b.md`  | This retained textual evidence.                                                                                          |

The supplied technical specification, canonical CV/course/source approvals,
reviewed translation bundles, print-template version 4, PDF manifest/schema and
fingerprint rules, dependency/lock versions and PDF-B01 correction are unchanged.
Only UI-message bundles gain labels; these are separate from factual translations.

## Preparation versus final production

`npm run build:pdf-preparation` is the generator's preparation workflow. It retains
normal reviewed-translation/source validation, compiles the production print routes
into **`.next-pdf/`**, and automatically finalizes all 17 CSP documents. It needs no
PDFs/manifest, omits download controls and emits no PDF immutable header rules.
Its ignored `pdf-delivery.json` explicitly records preparation mode and
`deployable: false`; output is logged as NOT deployable. The generator starts only
an owned loopback server against this preparation directory. Existing sandbox,
font-readiness deadlines, context/browser shutdown and ownership logic are intact.

`npm run build` always selects final mode, independently of an inherited preparation
environment variable. Before compilation it captures relevant build state and runs
full standalone PDF verification. After compilation it repeats full inspection,
compares state, validates each ordinary CV's exact URL/filename/type/label, rejects
homepage/print downloads, and requires exactly the three literal cache rules in
Next's routes manifest. Only then is `.next/pdf-delivery.json` written with a strict
final-mode record, build ID and state digest. That build-only metadata does not
change the approved PDF manifest or PDF fingerprints and is never a public endpoint.

Existing automatic CSP postbuild finalization is preserved and followed by the
final-delivery gate, covering relevant changes through that step. Normal prestart
retains CSP verification and adds the same final-output gate. The start command
forces final mode. The gate checks current approvals/identities/artifact integrity,
state digest, build ID, HTML and exact header rules; it never launches Python or
Chromium. Full structural inspection already ran twice during the final build.

The fixed directories, explicit commands, strict final record and output checks
provide the distinction; a freely supplied environment flag alone cannot certify a
preparation build. Raw Next.js commands are not the supported publication workflow.
A preparation build deliberately copied to `.next` fails the normal start gate.
A failed final attempt invalidates its prior completion record, so incomplete output
cannot pass normal start/publication checks. No generation/repair runs in build hooks.

Build state reuses the verifier's approved-input snapshot, current manifest/PDF
bytes, package/lock/config and relevant app/component/style/i18n/lib/script sources.
Course text is not part of CV fingerprint identity. Ordinary concurrent identity,
artifact or rendering changes fail final consistency. This is optimistic consistency,
not a hostile-filesystem transaction or protection against edits after completion.

## Operator sequence and missing artifacts

With the approved environments already available:

```sh
npm run pdf:generate
npm run pdf:verify
npm run build
npm run start
```

Generation reuses existing valid files; when generation is needed it prepares its
own print build. Standalone verification never creates, repairs or provisions
anything. Final build performs mandatory verification regardless of the explicit
operator verification step; the latter provides an earlier diagnostic checkpoint.

A fresh checkout lacks the Git-ignored PDFs/manifest. Its final build fails before
compilation, while preparation succeeds. Local development catches unavailable,
stale or invalid artifact sets and omits downloads, keeping approved CV content
readable. Production rendering fails closed. Regenerate/review inputs through the
existing authorized workflow when necessary; do not overwrite immutable assets or
substitute manual exports. After preparation/generation, always run the final build.

## Download and static delivery

The ordinary CV route validates the locale and resolves the current manifest on the
server. It enforces publication/review freshness and all three artifacts' integrity
using shared helpers. Only URL/filename reach the presentation component. The native
anchor uses manifest `href`, manifest `download`, `type="application/pdf"` and the
exact approved localized label. Existing secondary-button and focus tokens are reused.
It has no client component, handler, dropdown, arbitrary path or runtime PDF endpoint.
Neither homepage nor dedicated print views receive a download control. Ordinary
browser printing hides the screen control; print-view content/layout remain unchanged.

Next.js `headers()` reads the validated current manifest in final mode and emits
three exact literal rules. Each current PDF response has:

```http
Content-Type: application/pdf
Cache-Control: public, max-age=31536000, immutable
```

No broad `/cv/:path*` rule exists. Preparation emits no such rules. Public URLs remain
same-origin `/cv/<manifest filename>`, independent of the page's locale prefix;
existing proxy exclusions avoid locale redirects/cookies for assets. Native download
filenames match the manifest; direct PDF URLs retain ordinary static-serving behavior.
HTML, RSC, redirects, errors, unversioned paths and manifest URLs do not acquire this
immutable policy. No manifest endpoint was added.

## Actual verification

All checks below were freshly executed in this stage with Node 22.23.3/npm 10.9.9
and the existing Python 3.14.5/pypdf 6.21.1 environment. No actual PDF was rerendered.
D45/D49 visual print/pagination approval and browser-provenance evidence are inherited.

| Command/check                                                                                                                       | Actual result                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused `pdf-delivery`, `portfolio`, `pdf-generation` runs                                                                          | Delivery/orchestration cases pass; historical ordinary-CV PDF prohibition was updated for the authorized feature. Latest delivery + portfolio run: 46 passed. |
| `npm test -- --reporter=dot`                                                                                                        | **478 passed across 15 files**, including 30 new delivery cases, 51 Stage A verifier cases and existing PDF regression tests.                                 |
| `uv run --project services/knowledge --locked --no-sync --cache-dir /private/tmp/digital-twin-M1-03-stage-b-uv-cache pytest`        | **249 passed**.                                                                                                                                               |
| `npm run pdf:verify`                                                                                                                | Three current approved three-page A4 artifacts pass complete shared inspection.                                                                               |
| `npm run pdf:generate`                                                                                                              | All three artifacts reused; no build/browser/render.                                                                                                          |
| `npm run build:pdf-preparation`                                                                                                     | Pass; separate output, 17 CSP documents, no downloads/PDF cache rules.                                                                                        |
| Real `preparePrintServer()` smoke                                                                                                   | Dedicated build, actual preparation print HTTP 200, no download; owned server PID 82990 closed normally. No browser/render.                                   |
| Fresh temporary checkout without manifest/PDFs: `npm run build`                                                                     | Expected exit 1 before compilation.                                                                                                                           |
| Same isolated checkout: `npm run build:pdf-preparation`                                                                             | Pass without artifacts; no download links or header rules.                                                                                                    |
| Its preparation output moved to `.next`, then `npm run start -- --port 3116`                                                        | CSP passes; final record gate rejects preparation with exit 1 before server start.                                                                            |
| Isolated internally consistent stale manifest, `npm run build`                                                                      | Expected exit 1; real approved CV/bundles untouched.                                                                                                          |
| Real development smoke without manifest, port 3117                                                                                  | HTTP 200, readable CV heading and no download; owned PID 85084 closed.                                                                                        |
| Final `npm run build`                                                                                                               | Pass; full pre/post PDF checks, current rendered links/exact headers, 17 CSP documents and post-CSP final gate.                                               |
| Normal `npm run start -- --port 3115`                                                                                               | CSP and final-record gates pass; final server starts.                                                                                                         |
| `PDF_TEST_ORIGIN=http://127.0.0.1:3115 node --experimental-strip-types scripts/verify-pdf-delivery.mjs`                             | **19 HTTP cases and 7 real-browser scenarios pass**; details below.                                                                                           |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3115 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-03-stage-b-csp npm run verify:csp:production` | **144 HTTP cases pass**, 15 exact finalized public documents; existing RSC/cache/denial behavior retained.                                                    |
| `PRINT_TEST_ORIGIN=http://127.0.0.1:3115 node scripts/verify-cv-print.mjs`                                                          | **21 cases pass**, all locales, full approved text/dates/contacts and ordinary CV preservation.                                                               |
| `npm run validate:cv`, `validate:courses`, `validate:translations`                                                                  | Pass; unchanged canonical hash, 2 approved sources/1 course, 3 reviewed bundles.                                                                              |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `git diff --check`                                                     | Pass; final formatting/whitespace checks repeated after documentation.                                                                                        |
| Production npm audit, `--omit=dev --json --ignore-scripts` with temporary cache                                                     | Zero findings.                                                                                                                                                |
| Full npm audit, `--json --ignore-scripts` with temporary cache                                                                      | Expected exit 1, exactly D08's five high development findings.                                                                                                |
| Runtime trace inspection                                                                                                            | No Playwright/browser cache, pypdf environment or PDF inspector in application file traces.                                                                   |

Synthetic tests cover missing/invalid/stale artifacts, malformed/unsafe/wrong-locale
manifests through the retained verifier suite, development omission, preparation
without assets, final preflight/compiler/state failures, preparation/incomplete/stale
records, wrong build ID, missing/wrong/extra HTML downloads, labels/filename/MIME
hint, exact headers and rejection of extra unversioned immutable rules. They also
verify an inherited preparation flag cannot bypass final orchestration.

Initial development corrections were an omitted local helper import, outdated
pre-feature UI assertions and exclusion of the new generated build directory from
lint/format. The fresh-checkout harness initially used an external dependency
symlink that Turbopack correctly refused; it was replaced with a local clone of the
exact already-installed dependencies, without installation or downloads. macOS
FSEvent watching and Chromium launch were blocked by the execution sandbox; approved
escalated retries passed, without disabling Chromium sandboxing or downloading tools.
No failed diagnostic is reported as a passing product check.

## HTTP, browser and visual observations

The 19 HTTP cases verify all localized CV pages and their single current downloads,
three direct 200 PDF responses with exact MIME/cache/hash/length and no locale
redirect/cookie, download-free print/home pages, unsupported/missing/unversioned
resources and manifest endpoint 404s, and a non-immutable locale redirect.

The approved project-local Chromium 156.0.8078.4 / revision 1248 ran seven isolated
contexts: each locale at 1440px/light with mouse activation and 320px/dark with real
Tab/Enter activation, plus en-US at 390px/dark with JavaScript disabled. All native
downloads completed with exact suggested filenames and artifact SHA-256 values.
Localized accessible names, keyboard reachability, solid visible focus, rendered
text contrast >=4.5:1, focus/background contrast >=3:1, and no horizontal overflow
passed. No page errors were observed. Browser requests were restricted to the local
origin; no external service was used. Owned browser PID 83913 exited through the
existing bounded cleanup helper. After the final post-CSP gate tightening, a fresh
server (PID 85175) and browser (PID 85324) repeated all 19 HTTP, 7 browser and 144
production CSP cases successfully. An additional actual RSC response retained
`text/x-component` and no immutable cache policy. Both newly owned processes closed.
The earlier task server PID 83277 was explicitly stopped before that restart.
No existing user browser was attached to or terminated.

Temporary screenshots were visually inspected for the English desktop light and
Italian 320px dark cases: the control fits near contacts, the focus ring is clear,
and existing header/navigation/reading layout remain intact. Seven screenshots and
downloaded test copies stay outside Git under
`/private/tmp/digital-twin-M1-03-stage-b-browser`. No binary evidence is committed.
This is focused task accessibility/visual evidence, not full WCAG, screen-reader or
cross-browser certification. PDF pages were not rerendered or re-reviewed.

## Preservation, security and remaining limits

All three original PDFs and manifest retain their pre-Stage-B SHA-256, byte lengths
and modification times. Source/translation fingerprints, filenames/URLs, manifest
version and print-template 4 remain unchanged. Canonical CV hash remains
`b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f`;
manifest byte SHA-256 remains
`3fd50508bdc12ad69c87c3830143a43c31b60a1ade182351f563960add9bb634`.
The public application imports only read/current-manifest helpers, never inspection
or browser orchestration. No arbitrary file serving, new endpoint, AI call, secret,
private-contact input or manifest publication authority is introduced.

D08's exact decision and restrictions remain unchanged, including advisory
`GHSA-vfj7-8cjw-p6xm`, chain `eslint-config-next@16.4.2` →
`@next/eslint-plugin-next@16.4.2` → `fast-glob@3.3.1` → `micromatch@4.0.8` →
`braces@3.0.3`, and reassessment by **November 19, 2026 or M1-17, whichever comes
first**, sooner under its original triggers. The only lint-config adjustment is a
literal ignore for owned generated output; no rule, dependency, dynamic/untrusted
glob input, audit suppression or security exception is added. Full audit is not
clean. Prior browser-signature and Linux-rendering limitations remain inherited.

Long-lived cached public PDFs cannot reliably be recalled from browser caches;
never overwrite their immutable URLs. Files accidentally placed in `public/` are
public regardless of manifest membership. Build/start gates protect the supported
workflow, not a hostile local actor deliberately bypassing commands or modifying
output afterwards. Concurrent protected build invocations/remote deployment
serialization and integrated corpus/site/PDF publication remain later CI/release
work. Actual Vercel/CDN behavior and Linux execution are unverified; no deployment
or hosting configuration was attempted. No full MVP/V1 readiness claim is made.

Final owner acceptance is the remaining M1-03 checkpoint. Branch `main`; all Stage A
and Stage B changes remain unstaged/uncommitted. No other task is started and no
release checklist is checked.
