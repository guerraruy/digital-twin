# M1-02 Stage A — offline fingerprinted PDF generation

October 20, 2026. **Final status: M1-02 Done (D49).** The owner explicitly
accepts all three actual automated PDFs and PDF-B01's resolution; the final
technical gate passes. See [final acceptance](M1-02.md) and
[Stage B corrective evidence](M1-02-stage-b.md). This report preserves the original
Stage A setup/results under D46; references below to pending Stage B/visual review
are historical and superseded by D49. M1-03 and integrated MVP/V1 acceptance
remain pending. No staging, commit, push or deployment.

## Scope and checkpoint

Read AGENTS.md, specification Section 13 and applicable publication/privacy,
locale/hash/security requirements, plan Sections 1.4/1.6 and M1-01–M1-03,
M1-01 final acceptance, existing routes/components/contracts/scripts and the
preceding conversation's approved assessment. Reused installed T14 guidance and
T15 bundled Next.js production/static-rendering/testing documentation. Existing
Node/Vitest/Zod/uv infrastructure plus the exact owner-approved tools suffice;
no additional Skill, MCP, plugin, service or account was connected.

The implementation adds the four-field fingerprint and strict manifest contract,
JSON Schema, `pdf:generate`, a controlled browser/server lifecycle, read-only PDF
inspection, focused tests and operator instructions. Existing CV/course content,
manifest publication approvals, reviewed bundles, presentation/CSS, template 4,
specification and unrelated RAG implementation are unchanged.

## Exact setup and integrity evidence

Environment: macOS 26.6.2 x86-64; Node 22.23.3, npm 10.9.9; existing Python 3.14.5.

| Item                    | Actual setup and provenance                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Playwright Core         | `playwright-core@1.64.1`, exact project-local dev dependency. [Official source](https://github.com/microsoft/playwright/tree/v1.64.1/packages/playwright-core), Apache-2.0, Node >=20; no declared npm dependencies or install scripts. Registry SHA-512 matched the fetched archive; both published registry signatures verified using npm's published signing key. Archive package/browser metadata matched the official versioned source.                                                                                                                                                                                                                                                                                                          |
| Chromium                | Full Chrome for Testing 156.0.8078.4, Playwright revision 1248, installed by the pinned Core CLI with `--no-shell` into `.cache/ms-playwright/chromium-1248`. [Version manifest](https://github.com/microsoft/playwright/blob/v1.64.1/packages/playwright-core/browsers.json). No Firefox, WebKit, separate headless shell, OS package or CI setup.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Browser acquisition     | Official URL `https://cdn.playwright.dev/builds/cft/156.0.8078.4/mac-x64/chrome-mac-x64.zip`, redirecting to Google's `chrome-for-testing-public` storage for the same version/platform. 205332100 bytes; published Google MD5 `C4NnmNqDpJ5B1ECGiEL/Ew==` matched fetched bytes. Locally calculated SHA-256: `4e75da96830224185ddddc80012ad3732d6a29a4f92bac728c84c8e8ebd66c34`. Independent archive comparison matched all 349 installed non-directory entries (regular-file bytes compared; existing symlink entries were not dereferenced as archive bytes).                                                                                                                                                                                       |
| Browser-integrity limit | `codesign --verify --deep --strict` reports the bundle is unsigned. No publisher-signed SHA-256 was found; local SHA-256 is evidence of inspected bytes, not an independent publisher signature. Available trust is official HTTPS acquisition, version-pinned source/metadata, matching published transport MD5, archive/installed-file comparison and successful version/launch checks. No certificate or OS security bypass was used.                                                                                                                                                                                                                                                                                                              |
| FFmpeg decision         | Pinned standard `install chromium --no-shell --dry-run` queues FFmpeg revision 1013. Registry source confirms browser selection also queues the helper. It is unnecessary for PDF rendering but omission would depart from that standard installation path. Conditional owner authorization therefore covers its local installation after review. Never executed for this task, never included in public assets.                                                                                                                                                                                                                                                                                                                                      |
| FFmpeg source/notices   | `https://cdn.playwright.dev/dbazure/download/playwright/builds/ffmpeg/1013/ffmpeg-mac.zip`, official Microsoft download redirect; 1549708 bytes. Archive contains exactly `ffmpeg-mac` and `COPYING.LGPLv2.1`. Reviewed the bundled LGPL-2.1 text and [upstream licensing guidance](https://ffmpeg.org/legal.html); no separate third-party notice file is supplied. Intended use is local development, without binary redistribution. Archive SHA-256 `ffdf08ab13def2b63e81ed9782e39debc5bd498220e8e134f9a36e984db6d9db`; helper SHA-256 `f27ce14239706cd419035cd986ad50ff85ffd169916d0e64772bccfc42b9b5d3`; notice SHA-256 `b634ab5640e258563c536e658cad87080553df6f34f62269a21d554844e58bfe`. Both installed files matched reviewed archive bytes. |
| pypdf                   | `pypdf==6.21.1`, existing uv project's development group only. [Published release](https://pypi.org/project/pypdf/6.21.1/), BSD-3-Clause, Python >=3.9. No mandatory transitive additions on Python 3.14.5. The 405134-byte wheel matched published SHA-256 `553e2d42f5bb3bb2a785a7d3de8ef90bb7df74b5413eff5a7b4388007ea9254b`; uv locks this hash. Imported version verified. No production knowledge dependency or PDF renderer was added.                                                                                                                                                                                                                                                                                                          |

Actual setup commands:

```sh
npm install --save-dev --save-exact playwright-core@1.64.1 --ignore-scripts --no-audit --no-fund --engine-strict --cache /private/tmp/digital-twin-M1-02-npm-cache
uv add --project services/knowledge --dev --no-sync --cache-dir /private/tmp/digital-twin-M1-02-uv-cache 'pypdf==6.21.1'
uv sync --project services/knowledge --locked --cache-dir /private/tmp/digital-twin-M1-02-uv-cache
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" ./node_modules/.bin/playwright-core install chromium --no-shell --dry-run
PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/ms-playwright" ./node_modules/.bin/playwright-core install chromium --no-shell
```

Initial uv access to its default user cache was sandbox-denied; the approved
resolution used a temporary cache. Initial Chromium launch inside the execution
sandbox aborted with SIGABRT/EPERM. The approved escalated retry launched the
project-local binary with `chromiumSandbox: true`, reported 156.0.8078.4, loaded
`about:blank` and closed. Actual rendering also used the approved escalated process
permission. Chromium uses a debugging pipe, no public debugging listener, and a
fresh temporary profile. No `--no-sandbox` or personal/other-project browser.

Lock review: npm adds one package record plus the root dev dependency; all previous
package records are byte-equivalent as JSON. uv adds pypdf and its dev-group links;
no previous package versions or artifacts changed. No unexpected dependencies.

## Fingerprint and manifest contract

`lib/cv/pdf.ts` hashes exactly `{sourceHash, locale, translationHash,
printTemplateVersion}` using existing canonical JSON v1: sorted object keys,
source-ordered arrays, NFC/LF strings, compact UTF-8 JSON without a trailing newline,
then SHA-256. `sourceHash` remains the normalized canonical CV's `contentHash`.
No timestamp, Git state, course/corpus hash or PDF bytes enter this identity.

| Locale | Full input hash; first 16 hex digits identify the filename         |
| ------ | ------------------------------------------------------------------ |
| en-US  | `eb1e625768e77792492fa5bb0c1ea29d0971d2fb43e45111402209b7d2b2be7a` |
| it-IT  | `67e46d17abc0946680399b7316f92f3ebb4ceafe4d77bd9523592a4c3c3b6f25` |
| pt-BR  | `5c6d005c5bad4501de2ad69803eb4d1f64f100e83534cbb5ec037e4fef81467a` |

The strict schema v1 has exactly en-US/it-IT/pt-BR entries. Each records locale,
canonical source and translation hashes, template version, full input hash,
filename/site-relative URL, separate artifact SHA-256, byte length, page count,
and pinned renderer/version/revision/platform metadata. Unknown fields reject.
Semantic parsing recomputes hashes/names/URLs and checks key/entry locale equality.
Filesystem access additionally rejects symlink boundaries and nonregular files.
JSON Schema identifies `urn:digital-twin:pdf-manifest:1`; schema alone grants no
publication approval or proof that files are valid/current.

Owned name: `ruy-guerra-cv-(en-US|it-IT|pt-BR)-[a-f0-9]{16}.pdf`, anchored exactly.
URL is constructed as `/cv/` plus that filename. No manifest filesystem paths,
external URLs, traversal, fragments or query strings. Prefix/full-hash collisions
and existing destination files fail closed. Safe current artifacts are reused only
after matching the full input identity, integrity and actual PDF inspection.

## Generation and publication

1. Acquire an exclusive project-local generation lock. Resolve current manifest-
   approved canonical CV and validate all three exact reviewed bundles.
2. Snapshot inputs/relevant render source against concurrent preparation changes;
   this guard does not become the PDF fingerprint. Check existing manifest/files.
3. When rendering is needed, run the ordinary translation-gated production build
   with CSP postbuild finalization and start an owned server on 127.0.0.1.
4. Use the fixed project-local Chromium executable in a new context per locale.
   Permit only its exact print URL and required same-origin static assets. External
   requests are blocked. No provider credentials are passed to the print server.
5. Check HTTP status, final URL, document locale, template marker, full approved
   text blocks and contact links. Wait for fonts, load completion and stable
   consecutive print-layout measurements. Preserve CSP and reject runtime/console
   errors and asset failures.
6. Print A4 portrait, scale 1, backgrounds enabled, headers/footers disabled,
   `preferCSSPageSize: true`; margins remain the existing CSS 15mm policy.
7. Stage outside public output. pypdf checks header/EOF, strict structure, page
   tree, unencrypted/no-form/no-script boundaries, every page's A4/crop/rotation,
   approved text blocks and exact allowed/required URI annotations. Whitespace
   introduced/removed by PDF layout is ignored; Unicode text characters remain
   checked. No universal claim that text extraction proves visual fidelity.
8. Close browser and server, recheck inputs, create final files exclusively,
   sync writes, validate byte integrity, and atomically rename the complete manifest
   last. This rename is the commit point, not filesystem-wide atomicity.
9. Before-commit failure removes only newly created final files and owned temporary
   resources. Previously valid referenced files/manifest remain. Post-commit cleanup
   only considers obsolete regular files in the exact owned naming pattern.

Ordinary generation performs no provisioning or dependency installation, has no
runtime route, uses no AI, and permits only required loopback rendering requests.
The browser installer remains an explicit separate operation. Corrupt existing
artifacts and malformed manifests require operator review instead of silently
rewriting an immutable filename. A hard process/host kill may leave a lock or
unreferenced files; no automatic lock stealing or crash-durability claim is made.
README documents safe operator investigation. Local filesystem checks assume no
hostile same-user process racing directory replacements; the generation lock
coordinates this command's concurrent invocations.

## Actual generated artifacts and reuse

Generated manifest: `content/generated/pdf-manifest.json` (Git-ignored).
All outputs below live under `public/cv/` and are Git-ignored.

| Locale / filename                                  | Pages | Bytes  | PDF-byte SHA-256                                                   |
| -------------------------------------------------- | ----- | ------ | ------------------------------------------------------------------ |
| en-US / `ruy-guerra-cv-en-US-eb1e625768e77792.pdf` | 3     | 229675 | `a180cae1dba6bd8dd76d302a3d7b07094f67351ce7ee76b77442987abcd626ab` |
| it-IT / `ruy-guerra-cv-it-IT-67e46d17abc09466.pdf` | 3     | 229077 | `677611d8dd31bbab4dbebc0c69ca22d1c74715b1dc539a6a1ec3bb79f0d21167` |
| pt-BR / `ruy-guerra-cv-pt-BR-5c6d005c5bad4501.pdf` | 3     | 249026 | `ab7a2f92a18734a53c43882843ecc4d044dcddd8c2654e3ac393305b28b5b611` |

Every page measures 594.95996 × 841.91998 pt, within the documented 1pt A4
rounding tolerance; portrait, unrotated, no cropping. Each PDF has exactly the two
approved email/profile URI destinations. Independent pypdf/hash checks confirmed
manifest lengths/digests and all nine page dimensions. All current source paragraphs,
section titles, employment company/role/location text, localized dates and public contact text pass inspection,
including locale-specific accented text. Synthetic prohibited contact input rejects;
no private overlay or number was requested/stored.

Repeated `npm run pdf:generate` reported reuse of all three files, with no build
or browser launch. An independent Node assertion captured manifest/PDF SHA-256 and
mtime values before and after another invocation: all bytes and mtimes unchanged.
Thus unchanged inputs retain the exact URLs/files. Byte-identical forced rerendering
is not claimed; browser-generated metadata can vary.

Initial development smokes stopped before publication while inspection was refined:
Chromium uses a standard `/Type /Action` URI dictionary and extracted paragraphs
contain bullet/layout whitespace. The final checks accept that standard action type,
verify each approved Markdown paragraph separately, and ignore extraction whitespace.
No CV/CSS change or partial manifest publication occurred during those failures.

## Verification outcomes

All commands below actually ran under the pinned runtimes; no paid APIs.

| Command/check                                                                                                               | Outcome                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `npm test -- --reporter=dot`                                                                                                | 379 passed across 12 files; 45 focused PDF cases added to the existing 334.                                                        |
| `npm run typecheck`                                                                                                         | Pass, strict TypeScript and route type generation.                                                                                 |
| `npm run lint`                                                                                                              | Pass, zero warnings.                                                                                                               |
| `npm run validate:cv`                                                                                                       | Pass, 17 sections, unchanged canonical revision.                                                                                   |
| `npm run validate:courses`                                                                                                  | Pass, 2 approved sources / 1 course.                                                                                               |
| `npm run validate:translations`                                                                                             | Pass, all three reviewed bundles.                                                                                                  |
| `npm run schema:pdf`                                                                                                        | Pass, tracked versioned JSON Schema generated.                                                                                     |
| `npm run pdf:generate`                                                                                                      | Pass, real three-locale generation and manifest publication; repeated reuse passes.                                                |
| Production build inside generation                                                                                          | Pass, normal `npm run build`, 17 static HTML documents finalized.                                                                  |
| `npm run verify:csp` and prestart                                                                                           | Pass, 17 finalized documents.                                                                                                      |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3112 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-02-csp npm run verify:csp:production` | Pass, 144 HTTP checks / 15 exact public documents, unchanged RSC/cache/denial behavior.                                            |
| `PRINT_TEST_ORIGIN=http://127.0.0.1:3112 node scripts/verify-cv-print.mjs`                                                  | Pass, 21 production print-route checks.                                                                                            |
| `uv run --project services/knowledge --locked --no-sync --cache-dir /private/tmp/digital-twin-M1-02-uv-cache pytest`        | 249 passed; existing knowledge behavior preserved.                                                                                 |
| `npm audit --omit=dev --json --ignore-scripts` with temporary cache                                                         | Exit 0, zero findings.                                                                                                             |
| Full npm audit, same options/cache                                                                                          | Exit 1, exactly D08's same five high development entries.                                                                          |
| Exact OSV checks                                                                                                            | Playwright Core/pypdf: no reported advisories. Batch query of all 35 locked Python registry packages: no findings.                 |
| Artifact/ignore/preservation checks                                                                                         | Exact output hashes/dimensions, unchanged reuse bytes/mtimes, ignored binaries/manifest and protected-input preservation verified. |

`npm run format:check` and `git diff --check` pass. Direct HEAD comparisons confirm
39 protected source/presentation files unchanged, including all approved content,
locale bundles, template 4, routes/components/styles, AGENTS.md and the specification.
Every previous uv dependency record is unchanged. Next runtime file traces contain
no Playwright Core, browser cache or pypdf package. No staging directory or generation
lock remains. Git ignore checks confirm the three PDFs, manifest and browser cache
are excluded. No application test result substitutes for owner acceptance.

Focused tests cover known-answer/canonical identity, real synthetic course-only
non-invalidation, source/template/locale invalidation, strict manifest/URL safety,
missing/corrupt artifacts, reuse, symlinks, concurrency, partial rollback preserving
an existing valid set, safe cleanup, browser navigation/timeout/context-close
failures, missing browser setup, synthetic valid A4/link parsing, wrong dimensions,
missing content/contact annotations and synthetic private-contact rejection.
They do not claim a real OS crash or hanging Chromium process was fault-injected.

## Historical Stage A security and Stage B boundaries

D08 remains unchanged: `GHSA-vfj7-8cjw-p6xm`, the exact existing
`eslint-config-next@16.4.2` → `@next/eslint-plugin-next@16.4.2` →
`fast-glob@3.3.1` → `micromatch@4.0.8` → `braces@3.0.3` chain. No suppression,
override, CI waiver, new exception or broader acceptance. Reassess by **November 19,
2026 or M1-17, whichever comes first**, sooner under its original triggers.

All three page counts match M1-01. No newly generated PDF was visually opened or
raster-reviewed by the agent, and no new owner visual acceptance is claimed.
System-font metrics/Type3 PDF glyphs, exact blue appearance, clipping, employment
boundaries and English Help Lightning's page-2 placement require Stage B visual
review. Linux/browser/font equivalence and a forced fresh-render reproducibility
check remain pending; macOS generation does not prove Linux execution.

Stage B must independently review implementation/failure behavior and actual
artifacts, conduct focused visual/font/contact review, and record findings before
explicit final owner approval. M1-03 remains responsible for the standalone
`pdf:verify` command, public download links and cache/download integration. No CI
workflow, deployment or release completion was implemented.

Routine PDFs, browser binaries, profiles, raw output and CSP evidence remain ignored
or outside Git. No binary fixture, CV text dump, screenshot or browser trace is
committed. The owned verification server was stopped after HTTP checks.
