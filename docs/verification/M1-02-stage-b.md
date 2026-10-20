# M1-02 Stage B — PDF-B01 resolved and final acceptance recorded

October 20, 2026. **M1-02 Done (D49); PDF-B01 resolved.** The owner explicitly
approves the actual automated outputs after comparison with M1-01 and accepts the
corrective results. [Final acceptance](M1-02.md) records the passing technical gate,
unchanged published artifacts, fresh final reuse/integrity/CSP/audit checks and
accepted limitations. The 63 focused / 397 Vitest / 249 pytest results below are
actual D48 runs, not rerun during documentation-only finalization. Owner visual
evidence is recorded in the final report; no new agent raster review is claimed.

The corrective evidence under D48 follows and supersedes the original stop record
preserved below. No source facts, translations, publication approvals, print layout,
template 4, fingerprint/manifest contracts, browser/dependency versions, RAG behavior,
CI or deployment changed. No installation, browser download, Git staging/commit/push.

## Confirmed cause and correction

The 16.5-second observation alone was insufficient to prove a timing defect.
Inspection of the actual call path and the [official evaluation API](https://playwright.dev/docs/api/class-page#page-evaluate)
establishes the mechanism: `page.evaluate()` waits for the returned browser-side
promise and has no timeout option; `page.setDefaultTimeout(15000)` does not add a
deadline to this evaluation. The former function awaited `document.fonts.ready`
and animation frames without an enclosing deadline. With a never-settling promise,
its caller never reached the `finally` blocks. The old probe settled only after
external page closure, not through its nominal page timeout.

| Investigated factor  | Finding                                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real font loading    | Normal current print routes succeed. Synthetic immediate/delayed cases had `FontFaceSet.status=loaded`, no failed faces. No actual unavailable font or CSP/font outage was established as the original cause. |
| Pending font promise | The synthetic unresolved promise reproduced the latent unbounded operation.                                                                                                                                   |
| Font-loading errors  | `document.fonts.ready` may settle despite a failed face. New checks explicitly reject any face with `status=error`; the live failed-face probe observed that exact state.                                     |
| Evaluation semantics | A pending browser promise needs an explicit application deadline; this was an omission in the generator, not proof of a Playwright timeout implementation bug.                                                |
| Page closure         | Closing a page rejects its active evaluation. Previously this required the probe watchdog; now render failure closes the context through the real `finally` path.                                             |
| PDF generation       | The old blocked path did not reach printing. Fresh real three-locale printing succeeds after the fix.                                                                                                         |
| Native lifecycle     | Previous object-close evidence lacked native process attribution. New launches retain Playwright's owned process handle and verify termination. The older unowned process is handled separately below.        |

Changes are restricted to `scripts/lib/pdf-browser.ts`, its generator call site,
focused tests and operator/evidence documentation:

- Wrap the whole font/layout assertion in an explicit **15,000ms** Node deadline.
  It includes selector readiness, the font promise, animation frames, computed
  checks and stable-layout sampling. It rejects with the fixed diagnostic
  `Print font or layout readiness timed out`; no font check is skipped on expiry.
- Reject failed font faces with `Print font loading failed`, even if the overall
  font set reports loaded. Existing load/status, local asset, content, contact and
  CSP checks remain in force. No arbitrary readiness sleep or timeout increase.
- Bound context creation (15s) and the render operation (60s), retaining the existing
  navigation (30s), PDF printing (30s) and context shutdown (10s) bounds. Promise
  racing alone does not cancel browser work: rejection enters `renderPdf`'s
  `finally`, whose context closure cancels pending page work. Generator `finally`
  then closes its owned browser/server and removes staging/lock resources.
- Use the existing Playwright Core `launchServer`/`connect` APIs to retain a supported
  native ChildProcess capability. This is lifecycle supervision of the same pinned
  offline browser, not another service/dependency or render implementation. Its
  temporary control WebSocket binds **127.0.0.1 only**, uses the library's generated
  opaque endpoint, is not logged, and closes with the invocation. Chromium still
  uses its sandbox and a fresh isolated profile; no public debugging listener.
- Graceful browser shutdown has a 10s deadline. On rejection/timeout, call the
  supported owned server's `kill()` with another 10s bound and report failure, so
  the generator cannot publish after failed cleanup. The handle represents only
  that newly spawned invocation; no process-name scan, global PID kill or existing
  browser attachment is used. Native exit state is checked before success.
- Record newly owned browser/server PIDs to make future ownership auditable.
- Add `npm run pdf:generate -- --verify-render`: require three valid current
  artifacts, render all three again into owned staging, inspect them normally,
  then discard the fresh staging and preserve the existing manifest/files. It
  proves real recovery without overwriting immutable URLs. Normal generation and
  publication contracts remain unchanged.

These changes affect rejection/cancellation and ownership, not successful printed
identity. Template version remains 4, as explicitly required. Existing CSS, fonts,
viewport, media, A4/margin/scale/background/header settings are unchanged.

## Bounded real-browser diagnostics

Actual temporary harness:

```sh
node --experimental-strip-types /private/tmp/digital-twin-M1-02-stage-b/pdf-b01-live.mjs
```

It uses the existing approved browser and APIs, synthetic page content and invalid
in-memory font bytes; no provider/API, downloaded font or private content. Delayed
success is synchronized by an explicit promise release after the getter is reached,
not by sleeping and assuming readiness. Short test deadlines are injected only at
internal helper calls; normal generation retains the production bounds above.

| Live scenario                                                      | Observed result                                                                                                              |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Immediate readiness                                                | Success, 128ms; font status loaded, no failed faces.                                                                         |
| Delayed successful readiness                                       | Success after explicit release, 135ms; stable-layout checks completed.                                                       |
| Invalid FontFace                                                   | Font set reported loaded with one face in error; rejected `Print font loading failed`, 79ms.                                 |
| Never-settling browser-side readiness                              | Controlled timeout at 801ms for an 800ms test deadline; not success.                                                         |
| Page closed during operation                                       | Rejection within 10ms; no success was claimed.                                                                               |
| Actual production-route render with synthetic stalled font promise | `renderPdf` rejected at its configured readiness deadline and the real context had zero remaining pages after its `finally`. |

Probe browser PID **63581** was a direct child of the probe Node process **63577**;
its launch arguments retained sandboxing (no `--no-sandbox`). After failure, the
owned browser reported exit code 0 and the owned Next server PID **64043** reported
exit code 143 after termination. The actual native handles were no longer running.
Manifest/PDF hashes were unchanged; no generation lock or staging directory remained.
Unit orchestration tests additionally exercise the actual generator's lock/staging
cleanup and preservation of a prior valid set when the render rejects.

A failed or hung context/browser shutdown is never silently accepted. Mocked
shutdown rejection/hang tests verify the owned-only fallback and error propagation;
no claim that a real OS-denied SIGKILL or host crash was reproduced is made.

## Older process ownership and disposition

Fresh read-only `ps`/`lsof` evidence confirms:

- Main PID **47069**, PPID **1**, start time **October 20, 2026 19:35:18 local**.
- Executable inside this project's pinned Chromium 1248 installation.
- Main command line contains only the executable: no recorded automation profile,
  debugging pipe or invocation identifier. Working directory is `/`.
- Related helpers include processes reparented to PID 1 and children of 47069.
- The early Stage A smoke did not retain an owning native handle/PID record. The
  installation path and approximate time are insufficient to prove that this
  current session is an abandoned generator invocation rather than a user session.

**Disposition: untouched.** No process was terminated by PID/name/path matching.
After the new checks, PID 47069 had the same start time and remained present. Newly
owned render/probe PIDs 63070/63066 and 63581/64043 were absent in the after-run
inventory; no additional project-browser PID appeared beyond the pre-existing
set. The subsequent metadata comparison also verified its owned process exit.
This establishes cleanup of these owned attempts, not a machine-wide assertion
that all existing browsers are orphan-free. No further cleanup of 47069 is
justified without stronger ownership evidence or explicit owner direction.

## Forced rendering, integrity and reuse

Actual command, with the approved execution permission for browser/loopback server:

```sh
npm run pdf:generate -- --verify-render
npm run pdf:generate
```

The first invocation ran the normal translation-gated production build, finalized
17 CSP documents, started its owned local server (PID 63066), launched pinned
Chromium 156.0.8078.4 / revision 1248 (PID 63070), rendered all three actual print
routes, waited for fonts/assets/stable layout, and inspected the three fresh PDFs.
Each passed approved text, localized dates/contact annotations, strict structure
and three portrait A4 pages. Each page is 594.95996 × 841.91998 pt, within the existing
1pt rounding tolerance. Every fresh PDF retained its approved input hash/name/URL.
No staging file or replacement manifest was promoted by verification mode.

| Locale | Fresh staged bytes | Fresh staged SHA-256 from forced command                           |
| ------ | ------------------ | ------------------------------------------------------------------ |
| en-US  | 229675             | `bd4d8d6db58c2e116726513efc9910cfa65cab4f45f47dc300adc8cdbf0f8db1` |
| it-IT  | 229077             | `5c0e54cdebe5d4f9a50571aeb3edb0b4d7002ae6d9bb94f8f80a94765be591c4` |
| pt-BR  | 249026             | `0f7de8611625f10e653178ef2eafb6f2f11754473daf7bbcf7977b38cdcc5a07` |

The second invocation reused all three existing valid artifacts without building
or launching a browser. The **published** artifact names, full input hashes, byte
lengths and artifact hashes remain exactly those in the retained artifact table
below; manifest SHA-256 remains
`3fd50508bdc12ad69c87c3830143a43c31b60a1ade182351f563960add9bb634`.

A separate in-memory rerender comparison (`metadata-compare.mjs`, same temporary
evidence directory) checked all three original/fresh byte streams. They differed
before normalization but were **byte-equivalent after normalizing only the PDF
CreationDate/ModDate fields**. This directly establishes date-metadata-only
variation in those comparisons; it does not claim all future environments produce
identical bytes. The fresh comparison hashes were en-US
`ea1a76832f1e2110e7734bb092c5bc7b6be65154a2bfbe3e3fe21f7fddacccea`, it-IT
`8bb4ad7dca3657614805f662fe6aad3bfbfb1c032b972cf9e96538f1770bbd16`, pt-BR
`b1388f2ac219dcf2b77606901909da1153f3c81daf6833c54aa57e0816d865f3`.
Its owned browser PID 65702 exited; no comparison bytes were published or retained
as fixtures. PDF-byte differences never become input fingerprints.

## Fresh regression and security results

| Actual command/check                                                                                                 | Result                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `vitest run tests/unit/pdf-generation.test.ts tests/unit/pdf.test.ts --reporter=dot`                                 | 63 focused cases passed.                                                                                        |
| `npm test -- --reporter=dot`                                                                                         | **397 passed across 13 files** (18 new cases beyond Stage A).                                                   |
| `uv run --project services/knowledge --locked --no-sync --cache-dir /private/tmp/digital-twin-M1-02-uv-cache pytest` | **249 passed**, Python knowledge behavior unchanged.                                                            |
| `npm run typecheck` / `npm run lint`                                                                                 | Pass; strict types and zero lint warnings.                                                                      |
| CV/course/translation validators                                                                                     | Pass; unchanged canonical hash, 2 public/approved sources, 1 course, all 3 reviewed bundles.                    |
| Normal production build inside forced rendering and live probe                                                       | Pass; 17 static HTML documents finalized.                                                                       |
| `npm run verify:csp` / prestart                                                                                      | Pass, 17 documents.                                                                                             |
| Production CSP check on `http://127.0.0.1:3113`, output `/private/tmp/digital-twin-PDF-B01-csp`                      | **144 HTTP cases**, 15 exact finalized public documents; RSC/cache/denial preserved.                            |
| Print HTTP checks, same origin                                                                                       | **21 cases passed**, all locales and ordinary CV preservation.                                                  |
| `npm audit --omit=dev --json --ignore-scripts` with existing temporary cache                                         | Exit 0, zero findings.                                                                                          |
| Full npm audit, same options                                                                                         | Exit 1; exactly the same five D08 high development findings.                                                    |
| OSV exact-version batch                                                                                              | No findings for all 35 locked Python registry packages and Playwright Core 1.64.1.                              |
| Protected baseline                                                                                                   | All 41 source/presentation/contract/dependency/manifest files captured before correction remain byte-identical. |

The focused additions cover immediate/delayed/never-settling readiness, failed faces,
pending post-font layout evaluation, page-closure rejection, graceful browser close
rejection/hang with owned-only fallback, native exit confirmation, generator-level
second/third-locale failure, readiness-timeout cleanup, browser/server/launch/
validation failure, no partial publication, prior-set preservation and recovery
through both forced-render and reuse paths. Original tests were retained.

`npm run format:check` and `git diff --check` pass after documentation finalization. Raw
probe output and scripts stay outside Git; essential evidence is recorded here.
No full CV text, binary fixture, browser profile or routine screenshot is retained.

D08 is unchanged: its exact five entries/chain/advisory and **November 19, 2026 or
M1-17, whichever comes first**, retain the original scope and triggers. No new
exception, suppression or CI waiver. No new dependency, browser or OS installation.
The reviewed unsigned-browser limitation remains as disclosed in Stage A; no new
publisher signature or broader assurance is claimed by this correction.

## Accepted non-blocking limitations (D49)

PDF-B01 no longer blocks the supported local generation path. The older browser's
ownership remains undetermined and it is deliberately preserved as instructed.
Linux execution/fonts/native libraries and machine-crash/OS-denied cleanup remain
unverified. The owner has now explicitly accepted the actual three-locale visual
comparison and final technical results, including the documented unavailable
Chromium publisher signature; official provenance/integrity evidence is not
overstated as signature verification. PDF date metadata need not be byte-identical.
M1-03, public downloads, CI and deployment remain outside scope. The final
verification server was stopped after its checks. **M1-02 is Done (D49).**

---

The following original stop record is historical. Its pending technical-test and
PDF-B01 statements are superseded by the correction/results above; its original
artifact identities and explicitly unperformed visual review remain applicable.

## Historical Stage B stop record — superseded by the correction above

October 20, 2026. **M1-02 remains In progress; Stage B is not accepted or complete.**
The owner authorized technical verification, focused regression testing and artifact
preparation, with an explicit instruction to stop if a blocker is found. Final
owner acceptance remains required. No implementation fix, content/layout change,
dependency/browser download, M1-03 work, staging, commit, push or deployment occurred.

## Confirmed blocker PDF-B01 — unbounded font/layout readiness

`scripts/lib/pdf-browser.ts:181–185` awaits `document.fonts.ready` and animation
frames inside `page.evaluate()`. That evaluation has no explicit deadline or enclosing
operation deadline. The 15-second selector/default page timeout does not bound
this asynchronous evaluation. `generatePdfs` awaits `renderPdf`; its browser/server,
staging and lock cleanup cannot run while that await remains pending.

A real-browser synthetic probe reproduced the gap using the approved project-local
Chromium, with its sandbox enabled. The probe contained no CV data and made no
external requests. It set a 15,000ms page default timeout, mounted a synthetic
`data-print-template-version="4"` main element, and replaced the font readiness
promise with one that never settles. It then called the actual `assertPrintPage`.

Observed result:

```json
{
  "probe": "unresolved-font-readiness",
  "defaultTimeoutMs": 15000,
  "elapsedMs": 16566,
  "settled": false
}
```

Only the test's external watchdog closing the page caused evaluation to settle.
The probe's `finally` closed its context and browser. The process exited 0 because
its assertion successfully reproduced the defect; this is **not** a passing readiness-
timeout behavior test. It simulates unresolved font readiness, rather than claiming
an actual font download outage occurred on the current system-font print routes.

Reproduction command and retained synthetic harness:

```sh
node --experimental-strip-types /private/tmp/digital-twin-M1-02-stage-b/readiness-probe.mjs
```

The harness uses the installed `launchPdfBrowser`/`assertPrintPage`, no extra package.
It is temporary evidence outside Git; the reproduction method/result above is the
retained textual evidence. No new browser was installed. The browser launch required
the already established escalated execution permission; Chromium's sandbox remained
on. The probe did not start a Next server or acquire the generation lock.

**Impact:** an unresolved font/layout evaluation can stall the generation command
and retain its owned browser/server and generation lock instead of reaching a safe
timeout. The prior manifest is not overwritten while waiting, but required bounded
failure handling and resource release are not demonstrated. This blocks technical
acceptance even though current PDFs are usable and pass the checks below.

**Required follow-up:** explicitly bound readiness (including the animation-frame
wait), reject safely on expiry, and ensure the actual render/generator cleanup path
closes context/browser/server and releases lock/staging. Add a regression exercising
the unresolved promise through that path and asserting preservation of an existing
valid artifact set. No additional dependency or redesign is indicated. No fix was
made because the owner's Stage B instruction requires stopping on a blocker.

Existing unit coverage was source-reviewed: the generic `bounded()` unit test and
mock navigation/close failures do not exercise this font-readiness await. Historical
379-test success therefore does not invalidate the newly reproduced finding.

## Current artifact checks completed before the stop

Fresh `npm run pdf:generate` exited 0 and reused all three current artifacts. Its
normal path revalidated public/approved canonical CV and reviewed locale bundles,
strict manifest identities and integrity, expected approved text blocks/structured
employment dates/contact text, A4 structure and contact annotations. No rendering,
build, provisioning or public output replacement was needed.

A separate Python/pypdf stdin check reopened each actual PDF with strict parsing,
compared byte lengths/SHA-256 with the manifest, asserted exactly three pages and
template metadata 4, inspected dimensions and URI destinations, and located the
relevant headings by page. No full CV text was dumped or retained.

| Locale | Actual filename                            | Pages | Bytes  | Full input SHA-256                                                 | Artifact-byte SHA-256                                              |
| ------ | ------------------------------------------ | ----- | ------ | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| en-US  | `ruy-guerra-cv-en-US-eb1e625768e77792.pdf` | 3     | 229675 | `eb1e625768e77792492fa5bb0c1ea29d0971d2fb43e45111402209b7d2b2be7a` | `a180cae1dba6bd8dd76d302a3d7b07094f67351ce7ee76b77442987abcd626ab` |
| it-IT  | `ruy-guerra-cv-it-IT-67e46d17abc09466.pdf` | 3     | 229077 | `67e46d17abc0946680399b7316f92f3ebb4ceafe4d77bd9523592a4c3c3b6f25` | `677611d8dd31bbab4dbebc0c69ca22d1c74715b1dc539a6a1ec3bb79f0d21167` |
| pt-BR  | `ruy-guerra-cv-pt-BR-5c6d005c5bad4501.pdf` | 3     | 249026 | `5c6d005c5bad4501de2ad69803eb4d1f64f100e83534cbb5ec037e4fef81467a` | `ab7a2f92a18734a53c43882843ecc4d044dcddd8c2654e3ac393305b28b5b611` |

All nine page boxes are **594.95996 × 841.91998 pt**, portrait A4 within the documented
1pt rounding tolerance. The existing inspector additionally rejects encryption,
forms/scripts, unsupported annotations, crop/rotation mismatches and prohibited
contact patterns. Each actual PDF has exactly the approved email and LinkedIn URI
destinations; there are no extra URI destinations. No private-contact overlay was
used or requested.

Manifest: `content/generated/pdf-manifest.json`, strict schema v1, exactly en-US,
it-IT and pt-BR. Fresh manifest-file SHA-256:
`3fd50508bdc12ad69c87c3830143a43c31b60a1ade182351f563960add9bb634`.
This is the manifest file's byte-integrity measurement, distinct from PDF input
fingerprints and artifact integrity hashes. Filenames use the approved 16-hex input
prefixes. Current `lib/cv/print-template.ts` remains 4; approved source/bundles are
unchanged. The current renderer metadata identifies Playwright Core 1.64.1,
Chromium 156.0.8078.4 / revision 1248, platform darwin-x64.

The reuse path reports all three files reused, so no unnecessary browser render
occurred. Stage A's independent bytes/mtime reuse proof remains historical evidence;
it was not re-presented as a new Stage B mtime experiment. Translation/source/template/
course/metadata identity changes and corrupt/missing/truncated/stale negative cases
remain subject to the pending Stage B regression pass using synthetic inputs.

## M1-01 compatibility and visual status

| Requirement                                                                               | Fresh Stage B evidence / limit                                                                                         |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Three A4 portrait pages per locale                                                        | Confirmed in the actual three PDFs.                                                                                    |
| Help Lightning starts on page 2                                                           | Heading located on page 2 in all three actual PDFs by text extraction.                                                 |
| English Help Lightning entirely on page 2                                                 | Not yet established; heading placement alone does not prove the full entry fits.                                       |
| Skills, education and languages on page 3                                                 | All three headings located only on page 3 in each actual PDF by text extraction.                                       |
| White background, exact #1F4E79 accents, single column and 15mm visual margins            | Existing unchanged source/template policy is available; actual PDF appearance was not visually reviewed.               |
| Complete approved information                                                             | Existing inspection found all expected approved text blocks and structured markers; no missing expected text detected. |
| No duplicated sections, clipping, overlapping text, glyph defects or poor page boundaries | Not established by substring checks or page counts; manual visual review remains required.                             |

No PDF was visually opened/raster-reviewed by the agent in this Stage B checkpoint.
The native M1-01 exports were not substituted for these generated files. Owner review
must use the actual paths below. No visual-equivalence or final owner acceptance
claim is made.

## Browser provenance and environment

Fresh environment inventory: macOS **26.6.2**, build **25G83**, x86-64; Node **22.23.3**,
npm **10.9.9**, Python **3.14.5**. The probe's installed launcher checks exact package
1.64.1 and live browser version 156.0.8078.4 before returning; its fixed executable
is inside this project's `.cache/ms-playwright/chromium-1248`. Cache inventory contains
only `chromium-1248` and `ffmpeg-1013`. No personal browser or other-project binary
was used; no browser was added, substituted or downloaded in Stage B.

[Stage A evidence](M1-02-stage-a.md) was reviewed and is retained, not falsely
reported as a fresh download/signature experiment:

- Official pinned Playwright source/browser manifest and official Microsoft CDN →
  Google Chrome for Testing artifact source were checked in Stage A.
- Stage A archive bytes matched published MD5; locally recorded SHA-256 and installed-
  file comparisons identify the inspected bytes. npm registry signatures verified
  the package archive, not a platform signature on Chromium.
- macOS `codesign` reported the browser unsigned. A local SHA-256 is not an independent
  publisher signature; HTTPS/source attribution and transport/archive integrity are
  distinct evidence from cryptographic publisher attestation.
- Project policy does not explicitly require a signed Chromium bundle. The owner
  authorized this exact browser and then Stage B after reviewing the disclosed
  Stage A limitation. Continued bounded local verification is within that authority;
  no new unsigned-binary waiver or expansion of D08 is inferred. Unavailable publisher-
  signature assurance remains a non-blocking disclosed limitation under the current
  explicit tooling scope, subject to final owner acceptance.
- FFmpeg 1013 is the standard installer companion reviewed conditionally in Stage A,
  with bundled `COPYING.LGPLv2.1` and archive/helper/notice hashes. It is not used for
  PDF printing or redistributed in public outputs. No new installation/license
  requirement was introduced by this verification.
- Source review confirms generation has no installer call; rendering restricts
  context requests to exact loopback print routes and required local static assets.
  The synthetic probe carried no CV content and made no external requests. No
  whole-machine/browser-background network capture was performed or claimed.

**Cleanup observation:** a read-only, escalated process inventory after the probe
found an older project-local Chromium main process (PID 47069, parent PID 1,
start time October 20, 2026 19:35:18 local), plus related helpers. It predates the
Stage B probe. No pre-probe process baseline was captured, so this checkpoint cannot
attribute it to a specific earlier launch or certify the absence of orphaned
processes. It was not terminated because current ownership/use was not established.
The probe explicitly closed its own Playwright objects, but object-close success
alone is not proof that every native process is absent. Follow-up must investigate
this observation and verify lifecycle cleanup with before/after process identity.
The sandbox initially denied process listing; the recorded inventory used approved
read-only escalation. No process was killed.

Linux execution remains **unverified**. No Linux library installation, container or
CI configuration was attempted. Future CI must retain exact package/browser pins,
controlled runner/font environment, offline provisioning separation and real Linux
render/failure checks. macOS evidence does not prove Linux pagination or cleanup.

## Verification ledger and deferred gates

| Check                                                                              | This Stage B checkpoint                                                                                 |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run pdf:generate`                                                             | Exit 0; three validated current artifacts reused.                                                       |
| Independent pypdf/hash/page-location stdin check                                   | Exit 0; actual counts/dimensions/URIs/hashes/lengths and heading-page locations above.                  |
| Real Chromium unresolved-font probe                                                | Exit 0 reproducing PDF-B01; readiness remained pending after 16566ms.                                   |
| Installed versions/environment/cache inventory                                     | Exact versions and project cache recorded above.                                                        |
| `git diff --check`                                                                 | Exit 0 before report finalization; checked again after documentation formatting.                        |
| Full Vitest / existing pytest                                                      | Not rerun: stopped at confirmed blocker. Stage A's 379 / 249 successes are historical only.             |
| Fresh all-locale rendering / forced rerender reproducibility                       | Not run; original generated artifacts preserved. Fresh invocation exercised reuse only.                 |
| Full synthetic fingerprint/manifest/invalidation and failure matrix                | Source-reviewed, not rerun or expanded after the stop.                                                  |
| New build, content-validator CLIs, typecheck/lint/full format, CSP/production HTTP | Not rerun after the blocker. The reuse operation itself validates current source/bundles and artifacts. |
| New npm/Python audits                                                              | Not rerun after the blocker; prior results remain Stage A evidence.                                     |
| Visual review                                                                      | Not performed; owner review pending.                                                                    |

D08's exact record, five existing development findings and **November 19, 2026 or
M1-17, whichever comes first**, remain unchanged. No new security exception, audit
suppression, dependency/configuration change or claim of a clean full npm audit.

## Owner review paths and instructions

All three PDFs are existing regular files inside the intended absolute output
area `/Users/ruyguerra/__portfolio/digital-twin/public/cv/`:

```sh
open '/Users/ruyguerra/__portfolio/digital-twin/public/cv/ruy-guerra-cv-en-US-eb1e625768e77792.pdf'
open '/Users/ruyguerra/__portfolio/digital-twin/public/cv/ruy-guerra-cv-it-IT-67e46d17abc09466.pdf'
open '/Users/ruyguerra/__portfolio/digital-twin/public/cv/ruy-guerra-cv-pt-BR-5c6d005c5bad4501.pdf'
```

Manifest absolute path:
`/Users/ruyguerra/__portfolio/digital-twin/content/generated/pdf-manifest.json`.
It is in the intended generated metadata area, with no external/private path.
To open a file manually, paste the corresponding command into macOS Terminal, or
use Finder → Go → Go to Folder and paste its parent directory, then double-click.
These commands are owner instructions; the agent did not execute GUI open commands.

Review all nine pages for the baseline's colors, margins, complete employment text,
page boundaries, missing/duplicated sections, glyphs and link behavior. This review
can inform the next iteration, but technical acceptance remains blocked by PDF-B01.

Only this report and the plan's Stage B authorization/finding record are changed
by Stage B. Existing Stage A source/dependencies/PDFs/manifest are preserved.
Temporary synthetic probe evidence is outside Git; no real CV text dumps, binaries,
profiles or screenshots are added to tracked content. **Stop pending owner direction;
M1-02 is not Done.**
