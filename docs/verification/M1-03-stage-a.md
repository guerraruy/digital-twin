# M1-03 Stage A — standalone read-only PDF verification

**Final status: M1-03 Done (D52), October 20, 2026.** The owner explicitly
approves Stage B and final completion; mandatory final review passes. See
[final acceptance](M1-03.md) for freshly executed checks, complete inventory and
accepted limitations. The original Stage A scope/results below are retained historical
evidence; their pending/In-progress statements describe that earlier checkpoint
and are superseded by D52. Finalization did not change implementation or artifacts.

October 20, 2026. **Stage A implemented; M1-03 In progress (D50), not Done.**
Stage B requires separate owner authorization. No download integration, cache
headers, build hooks, preparation bypass, CI or deployment is implemented.

## Authorization and tooling checkpoint

Read AGENTS.md, specification Section 13 and applicable publication, translation,
privacy and verification requirements, plan Sections 1.4/1.6 and M1-03, M1-01/M1-02
final reports and the completed read-only assessment in the conversation. The owner
explicitly approved Stage A only and reuse of its proposed architecture.

Existing approved tools suffice: Node 22.23.3/npm 10.9.9, Vitest 5.0.5, Zod 4.6.7,
Python 3.14.5 and pypdf 6.21.1. Reuse the accepted assessment and D46–D49 exact
source/license/permissions/privacy/cost evidence. No new tool, package, service,
plugin, account, browser or dependency was installed, downloaded or activated.
This script does not require browser access. No frontend changes require additional
React guidance. The public application does not import the new helpers.

## Exact changed files

| File                                  | Change                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------- |
| `scripts/verify-pdfs.ts`              | Standalone read-only verification, optimistic consistency checks and sanitized CLI. |
| `scripts/lib/pdf-inputs.ts`           | Extracted existing current-input and complete localized evidence logic.             |
| `scripts/generate-pdfs.ts`            | Imports/calls the extracted helper; existing orchestration unchanged.               |
| `package.json`                        | Adds only the standalone `pdf:verify` script.                                       |
| `tests/unit/pdf-verification.test.ts` | Synthetic positive, negative, concurrency and CLI integration cases.                |
| `IMPLEMENTATION_PLAN.md`              | D50 authorization/checkpoint, M1-03 In progress and scoped evidence pointer.        |
| `docs/verification/M1-03-stage-a.md`  | This retained textual report/operator instructions.                                 |

No source facts, publication approvals, reviewed bundles, schema, fingerprint,
print-template version, browser/inspector version or dependency lockfile changed.
Next.js configuration, application/components/styles, PDF-B01 timeout/cleanup code
and automatic build/start hooks are unchanged. No existing test was weakened.

## Shared helpers and command contract

From the repository root, with the existing approved environments provisioned:

```sh
npm run pdf:verify
```

The package script executes
`node --experimental-strip-types scripts/verify-pdfs.ts`. Exit **0** means all three
current approved PDFs passed. Any verification/environment/usage failure exits
**1**. No flags, repair mode or arbitrary filesystem-path argument is accepted.

`currentPdfInputs()` is the prior generator function extracted without changing
its algorithm. It resolves the canonical CV through publication authority, validates
all three exact reviewed bundles, enforces template 4, constructs the four-field
identity and derives complete text/URI evidence. This includes original paragraph
blocks, section titles, name/headline, employment company/role/location, formatted
dates, localized Present labels and approved public contact labels/destinations.
It imports no browser or publication orchestration.

Verification reuses existing canonical JSON and SHA-256, strict manifest parsing,
locale/name/URL equality, safe path construction, artifact-size/digest verification
and the pinned pypdf inspector. It compares each entry with current source and
translation identities and template 4, then checks actual regular files, PDF
structure, unencrypted portrait A4 pages, page counts, complete expected localized
text and required/allowed public contact annotations. The established 1pt A4
rounding tolerance and all existing action/form/annotation/contact protections remain.

Before/after snapshots cover canonical CV, publication registry, three bundles,
three UI message files, template definition, PDF contract/schema, shared input and
inspection helpers, inspector script and manifest. Snapshots use existing digest
logic plus device/inode/size/nanosecond modification/change times. They reject
ordinary edits, replacements and edit/restore races. Artifacts are integrity-checked
again after inspection, and current approval/evidence validation repeats. Course
text does not enter CV identity or the snapshot; a valid unrelated approved-course
text edit during inspection passes.

Success output appears only after the complete set passes, in en-US/it-IT/pt-BR
order. Failures print one fixed category and an allowlisted locale when applicable,
for example:

```text
PDF verification failed [en-US]: canonical source mismatch
PDF verification failed [en-US]: missing, unsafe or corrupt artifact (size or SHA-256)
PDF verification failed [en-US]: PDF inspection failed or unavailable (structure, A4, localized content or contacts)
PDF verification failed: inputs, manifest or artifacts changed during verification
```

Missing/unsafe/unreadable manifests and schema/semantic failures use distinct fixed
manifest categories. Invalid current source/bundle approval uses a fixed approved-input
category. Missing Python/pypdf, inspector timeout or parser errors fail closed through
the fixed inspection category. No caught error text, parser output, CV text,
private path, secret or environment dump is printed. Unsupported arguments print
`Usage: npm run pdf:verify` and exit 1.

## Read-only and privacy guarantees

The verifier has no generator/browser/server/build/provisioning call. It creates no
lock, directory, staging file, receipt, manifest or PDF. Existing inspection only
reads artifacts; its subprocess disables Python bytecode writes, bounds execution
at 15 seconds, restricts output and sanitizes parser failures. No network call is
introduced. Shared publication helpers remain unused by the verifier.

Tests explicitly trap generator, browser/server launch, generation lock and
publication calls on success and failure. CLI tests verify no `.cache` or `.next`
creation and deterministic exit/output behavior. Successful and failed verification
preserve manifest/PDF digests, lengths and modification times. A synthetic staging
directory belonging to another operation is preserved. Test fixture creation and
cleanup occur only in invocation-owned temporary directories outside Git.

Only synthetic contact data is used in negative fixtures. Existing canonical schema,
review/translation gates and inspector contact checks are reused; no real private
number was requested or stored. Complete expected-text checks supplement approval;
they are not a universal detector of all conceivable unauthorized free text.

## Tests and current artifacts

The new suite has **51 cases**. Coverage includes:

- Valid current template-4 source, reviewed translations and three real synthetic A4
  PDFs, with complete locale-specific evidence and public contact annotations.
- Missing manifest, malformed JSON/schema, missing/extra locales, wrong locale entry,
  mismatched filename/URL, foreign URL, traversal and encoded traversal.
- Self-consistent outdated source, translation and template fingerprints; invalid
  current source/translation approval, source revision, digest and synthetic private field.
- Missing, symlinked/nonregular artifact; symlinked manifest/parent boundaries;
  byte-length/digest mismatch; corrupt/truncated files with matching integrity metadata.
- Wrong page size/orientation, locale text, missing contacts, unexpected annotations,
  prohibited actions, unapproved URI, encryption and synthetic private contact text.
- Wrong page count; missing inspection environment; sanitized arbitrary inspector error.
- Concurrent CV/bundle/UI label/template/manifest/artifact edits, whitespace-only
  manifest change and artifact edit/restore; unrelated approved course changes pass.
- Real CLI success/failure/usage exit behavior, deterministic diagnostics, unchanged
  files, preserved unrelated staging and forbidden orchestration calls.

The initial development run found a fixture setup error: linking only its Python
executable did not preserve virtual-environment package resolution. It was corrected
to reference the existing approved environment from the temporary fixture. Initial
strict-type errors were corrected. No production inspector or dependency change was
needed. The final results below supersede those failed development runs.

Fresh standalone verification of actual approved artifacts succeeds:

| Locale | Filename                                   |  Bytes | Pages |
| ------ | ------------------------------------------ | -----: | ----: |
| en-US  | `ruy-guerra-cv-en-US-eb1e625768e77792.pdf` | 229675 |     3 |
| it-IT  | `ruy-guerra-cv-it-IT-67e46d17abc09466.pdf` | 229077 |     3 |
| pt-BR  | `ruy-guerra-cv-pt-BR-5c6d005c5bad4501.pdf` | 249026 |     3 |

The full fingerprints and artifact hashes remain the D49 values. Manifest SHA-256
remains `3fd50508bdc12ad69c87c3830143a43c31b60a1ade182351f563960add9bb634`.
Independent baseline comparison confirms all four files retain exactly their initial
SHA-256, byte length and modification time. The existing inspector is used with
complete shared evidence; no second parser was introduced. D49 nine-page dimension
measurements and owner visual approval are inherited evidence, not a fresh visual
review. This stage makes no printed-layout change.

## Fresh verification ledger

Node/npm commands run through `fnm exec --using=22.23.3`. The production test server
is this invocation's Next.js server at `http://127.0.0.1:3114`, started after the
fresh normal production build. No Chromium was launched or PDF rerendered.

| Actual command/check                                                                                                        | Outcome                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused PDF tests during development                                                                                        | Initial fixture/type issues corrected; final suite includes all existing 63 PDF cases and 51 new verifier cases.                                    |
| `npm test -- --reporter=dot`                                                                                                | **448 passed across 14 files**, including all **51 new** verifier cases and the existing **63 PDF** cases.                                          |
| `uv run --project services/knowledge --locked --no-sync --cache-dir /private/tmp/digital-twin-M1-03-uv-cache pytest`        | 249 passed; existing Python behavior preserved.                                                                                                     |
| `npm run pdf:verify`                                                                                                        | Exit 0; all three current real artifacts pass complete shared inspection.                                                                           |
| `npm run pdf:generate`                                                                                                      | Exit 0; reuses all three approved artifacts; no build/browser/render path.                                                                          |
| `npm run validate:cv`                                                                                                       | Pass; 17 sections, unchanged canonical content hash.                                                                                                |
| `npm run validate:courses`                                                                                                  | Pass; 2 eligible sources / 1 approved course.                                                                                                       |
| `npm run validate:translations`                                                                                             | Pass; all three release-reviewed bundles.                                                                                                           |
| `npm run typecheck`                                                                                                         | Pass after initial strict-type corrections.                                                                                                         |
| `npm run lint`                                                                                                              | Pass; zero warnings.                                                                                                                                |
| `npm run format:check`                                                                                                      | Pass; all matched files use Prettier style.                                                                                                         |
| `npm run build`                                                                                                             | Pass; unchanged prebuild translation gate, 17 static HTML documents and automatic CSP postbuild finalization.                                       |
| `npm run verify:csp` / automatic prestart                                                                                   | Pass; 17 documents.                                                                                                                                 |
| `THEME_TEST_ORIGIN=http://127.0.0.1:3114 CSP_TEST_OUTPUT=/private/tmp/digital-twin-M1-03-csp npm run verify:csp:production` | Pass; 144 HTTP cases, 15 exact finalized public documents; RSC/denial/cache behavior preserved.                                                     |
| `PRINT_TEST_ORIGIN=http://127.0.0.1:3114 node scripts/verify-cv-print.mjs`                                                  | Pass; 21 cases across all three locales.                                                                                                            |
| `npm audit --omit=dev --json --ignore-scripts --cache /private/tmp/digital-twin-M1-03-npm-cache`                            | Zero production findings.                                                                                                                           |
| `npm audit --json --ignore-scripts --cache /private/tmp/digital-twin-M1-03-npm-cache`                                       | Expected exit 1; exactly D08's five high development findings.                                                                                      |
| Baseline/package/governance assertions                                                                                      | PDF/manifest hashes/lengths/mtimes unchanged; package change is only the standalone script; D08 exact record and release checklist boxes unchanged. |
| `git diff --check`                                                                                                          | Pass; final check repeated after documentation.                                                                                                     |

## Security disposition and limitations

D08 is unchanged: `GHSA-vfj7-8cjw-p6xm`, installed chain
`eslint-config-next@16.4.2` → `@next/eslint-plugin-next@16.4.2` →
`fast-glob@3.3.1` → `micromatch@4.0.8` → `braces@3.0.3`. Full audit remains
non-clean. Preserve its restrictions and reassess by **November 19, 2026 or M1-17,
whichever comes first**, sooner under its existing triggers. No suppression, override,
forced fix, CI exception or widened acceptance. Dependency/lock bytes are unchanged;
D49's Python/Playwright vulnerability/provenance findings are inherited, not fresh
OSV or browser signature checks.

Consistency checking is optimistic, not an atomic filesystem transaction or defense
against a hostile same-user process. It cannot promise detection of every transient
change between reads or any edit after command completion. Build/publication must
consume the verified matching workspace; coordinating that boundary remains later work.
Missing dependencies fail rather than trigger repair/provisioning. Read-only refers
to application writes; operating-system access-time bookkeeping is not controlled.

Verification does not prove visual layout, authenticity of a fully attacker-modified
workspace or universal private-number recognition. Existing D49 macOS-only browser
rendering evidence, unsigned-browser limitation and unowned PID disposition remain
unchanged. Linux/hosted execution and deployment acceptance are still unverified.

## Stage B requirements and Git boundary

Stage B must add server-selected localized downloads, direct HTTP/MIME/download
smokes and narrowly scoped immutable headers. Missing/stale assets must block the
appropriate final build/publication gate while local development remains readable
without broken download links. Generation currently invokes `npm run build`; adding
a mandatory PDF gate there would create a fresh-checkout dependency cycle. A bounded
print-preparation/final-build separation needs separate Stage B review/authorization,
with existing translation/CSP gates preserved and preparation output unsuitable for
publication. No such bypass or gate is implemented here.

M1-03 remains **In progress**, not Done. Stage B, CI/deployment, other task states and
MVP/V1 checklists are unchanged. Branch is `main`; changes remain unstaged/uncommitted.
No Git staging, commit, push, browser download, deployment or unrelated task work.
Routine audit JSON/CSP output/baseline data remain under `/private/tmp`; no real CV
text dumps, PDFs, screenshots, profiles or binary fixtures are added to Git.
