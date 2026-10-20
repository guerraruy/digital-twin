# M0-10 Stage A — Python source adapters and normalization

**Completion update — October 20, 2026:** M0-10 is Done after explicit final
owner technical approval and fresh acceptance verification (D33). See the
[final report](M0-10.md). Historical Stage A and packaging evidence below is
preserved; earlier pending-status statements describe their original checkpoints.

Historical Stage A record, October 19, 2026. **M0-10 In progress.** Stage A implementation and technical
verification pass. Final owner technical review and explicit approval remain
outstanding; this report does not mark the task Done or complete M0/MVP/V1.
No staging, commit, push, deployment or later task was performed.

## Approved packaging correction — October 20, 2026 (D32)

The initial virtual-project setup below was superseded after the owner explicitly
approved **uv_build==0.12.3** solely for local package building/installation.
`package = false` was removed; the project now has a standard build system with
`build-backend = "uv_build"`, exact `requires = ["uv_build==0.12.3"]`, and explicit
`module-name = "knowledge"`, `module-root = "src"`. Existing distribution name,
Python pin and all external locked package records are unchanged. uv.lock changes
the local project source from virtual to editable.

uv 0.12.3 used its bundled backend; no separate backend distribution or additional
runtime/development dependency was installed. Normal editable installation imports
knowledge from the existing src tree through installed package metadata. pytest's
src-path setting and CLI subprocess import-path injection have been removed.
Seven real uv/installed-package regression cases were added. Current verification:
**168 pytest cases, 323 Vitest tests, exact no-prefix CLI and all required checks
pass**. M0-10 stays In progress pending final owner authorization to mark Done.
See [the current final verification](M0-10.md) for commands and complete outcomes.
Initial Stage A counts below are historical evidence, not the current test count.

## Authorization and tooling checkpoint (D30)

Read AGENTS.md, the specification's architecture/content/ingestion/privacy/test
requirements, plan Sections 1 and M0-10, M0-02/M0-03/M0-04/M0-09 final reports,
existing TypeScript parsers/normalizer/manifest/validation utilities, shared
schemas and synthetic fixtures. M0-02/M0-03 prerequisites are Done; M0-04 supplies
the real approved sources. Starting HEAD: `488718c`, clean working tree.

The owner explicitly authorized M0-10 Stage A, project-local configuration and
only these exact direct packages plus reviewed normal required transitives:

- Runtime: `pydantic==2.14.1`, `ruamel.yaml==0.19.1`, `markdown-it-py==4.2.0`.
- Development: `pytest==9.1.1`, `jsonschema==4.26.0`.

The prior assessment and current session Skill/tool catalog were reviewed.
T07/T08/T10 map to this task. Existing Node tooling supplies the TS reference and
website checks; installed Python/uv supply offline execution. No applicable Python
Skill/MCP or external account is needed. T14's React guidance is not applicable to
these non-React changes; T15 framework guidance is not needed for unchanged Next
code. Deferred tools remain inactive. LangChain, alternate parsers, packaging
backends, linters, security CLIs and other libraries were not installed.

| Tools and official source / maintainer                                                        | Recommendation and approved scope                                   | Benefits / trust / access / cost                                                                                                       |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [uv](https://docs.astral.sh/uv/concepts/projects/sync/), Astral; existing Python              | Strongly recommended reuse, T07; project-local pin/environment/lock | Existing uv 0.12.3 and CPython 3.14.5; no interpreter download/global change. Registry access only during preparation; no service fee. |
| [Pydantic](https://github.com/pydantic/pydantic), Pydantic maintainers                        | Strongly recommended; exact approved project runtime package        | Strict models and semantic validation; MIT. Required native core wheel verified; no remote service.                                    |
| [ruamel.yaml](https://yaml.dev/doc/ruamel.yaml/api/), Anthon van der Neut/project maintainers | Strongly recommended; exact approved project runtime package        | Pure safe YAML parser with explicit JS core resolver compatibility; MIT; no extras/native YAML extension.                              |
| [markdown-it-py](https://github.com/executablebooks/markdown-it-py), Executable Books         | Strongly recommended; exact approved project runtime package        | CommonMark token parsing, line maps and domain projection; MIT. Rendering defaults do not substitute for security validation.          |
| [pytest](https://github.com/pytest-dev/pytest), pytest-dev                                    | Strongly recommended; exact approved project dev package            | Filesystem/CLI/contract tests, MIT; unrelated plugin autoload disabled.                                                                |
| [jsonschema](https://github.com/python-jsonschema/jsonschema), python-jsonschema maintainers  | Strongly recommended; exact approved project dev package            | Draft 2020-12 validation with local-only resources, MIT; normal required graph reviewed.                                               |
| LangChain, new Skills/MCP/connectors and external services                                    | Defer; not required or activated                                    | Direct domain adapters are expressly permitted by specification 8.2; no named useful framework function justifies its graph here.      |

## Pre-installation review and actual setup

Before installing, `uv lock --no-build` resolved the approved graph using existing
Python 3.14.5. A temporary standard-library inspection script read every exact
external version's PyPI JSON metadata, selected a compatible published wheel,
checked non-yanked status and agreement between PyPI SHA-256 and uv.lock, downloaded
the wheel into memory and independently verified its bytes. All **19 external
locked packages** were checked, including conditional Windows colorama.
Wheel metadata, Python requirements, licenses, ordinary dependencies and console
entry points were inspected. No startup `.pth` or `.data/scripts/` install payload
was found. Normal pytest/Markdown/Pygments console entry points require no extra
permissions or services. Wheels were installed without source builds or build
hooks. This bounded artifact review is not a complete audit of upstream source.

PyPI vulnerability metadata returned zero advisories for all 19 exact versions;
OSV querybatch also returned 19 empty results. No extra audit library was installed.
These findings do not guarantee absence of undisclosed vulnerabilities.

Native artifact verification:

| Package              | Compatible published wheel                                 | Verified SHA-256                                                   |
| -------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| pydantic-core 2.50.1 | `pydantic_core-2.50.1-cp314-cp314-macosx_10_12_x86_64.whl` | `1cf41f1ae3fa155cf167a72689ad044bcc1e3c97e064123677149bdfb5dafc4a` |
| rpds-py 2026.9.1     | `rpds_py-2026.9.1-cp314-cp314-macosx_10_12_x86_64.whl`     | `c9d1aca01f49170fdcf5c92761b1fafe97f554b721ca4570c5949fff778f0d4b` |

Actual initial preparation, from the repository root:

```sh
UV_CACHE_DIR=/private/tmp/digital-twin-m0-10-uv-cache UV_PYTHON_DOWNLOADS=never uv lock --project services/knowledge --python /usr/local/bin/python3 --no-build
python3 -B /private/tmp/digital-twin-m0-10-review.py
UV_CACHE_DIR=/private/tmp/digital-twin-m0-10-uv-cache UV_PYTHON_DOWNLOADS=never uv sync --locked --project services/knowledge --python /usr/local/bin/python3 --no-build
```

All exited 0. The existing interpreter resolves to CPython **3.14.5** on macOS
x86-64. uv **0.12.3** created only the project `.venv`; 18 packages were installed.
No interpreter, compiler, additional dependency, privilege, account or paid service
was needed. Imports of all five direct dependencies passed; `uv pip check` reports
all 18 installed packages compatible.

Initial Stage A used a virtual project without a build backend. Its temporary
import-path workaround and pytest src setting caused the later exact-command
failure. Both were removed by the approved packaging correction above; use the
installed package and current commands, not that superseded setup. No global
defaults changed.

### Exact locked dependency inventory

| Package                   | Version  | Published license metadata             | Local status                        |
| ------------------------- | -------- | -------------------------------------- | ----------------------------------- |
| annotated-types           | 0.8.0    | MIT                                    | Installed                           |
| attrs                     | 26.1.0   | MIT                                    | Installed                           |
| colorama                  | 0.4.6    | License :: OSI Approved :: BSD License | Windows only; locked, not installed |
| iniconfig                 | 2.3.1    | MIT                                    | Installed                           |
| jsonschema                | 4.26.0   | MIT                                    | Installed                           |
| jsonschema-specifications | 2025.9.1 | MIT                                    | Installed                           |
| markdown-it-py            | 4.2.0    | License :: OSI Approved :: MIT License | Installed                           |
| mdurl                     | 0.1.2    | License :: OSI Approved :: MIT License | Installed                           |
| packaging                 | 26.3     | Apache-2.0 OR BSD-2-Clause             | Installed                           |
| pluggy                    | 1.7.0    | MIT                                    | Installed                           |
| pydantic                  | 2.14.1   | MIT                                    | Installed                           |
| pydantic-core             | 2.50.1   | MIT                                    | Installed                           |
| pygments                  | 2.21.0   | BSD-2-Clause                           | Installed                           |
| pytest                    | 9.1.1    | MIT                                    | Installed                           |
| referencing               | 0.37.0   | MIT                                    | Installed                           |
| rpds-py                   | 2026.9.1 | MIT                                    | Installed                           |
| ruamel-yaml               | 0.19.1   | MIT                                    | Installed                           |
| typing-extensions         | 4.16.0   | PSF-2.0                                | Installed                           |
| typing-inspection         | 0.4.4    | MIT                                    | Installed                           |

The full wheel URLs/digests are in `services/knowledge/uv.lock`. License labels
above come from artifact metadata; markdown-it-py's MIT LICENSE was also read.
The lock graph contains the virtual local project plus 19 external packages.
`colorama` is Windows-conditional and was reviewed but not installed on macOS.

## Implementation files

- `services/knowledge/{pyproject.toml,.python-version,uv.lock}`: approved exact
  dependencies, interpreter pin, virtual project and test configuration.
- `src/knowledge/{__init__,cli,manifest,validation,markdown,models,normalize}.py`:
  source validation, redacted errors, CommonMark projection, strict data models,
  deterministic envelope/hashing and CLI; paths relative to services/knowledge.
- `src/knowledge/sources/{__init__,cv,courses}.py`: real V1 adapters only.
- `services/knowledge/tests/{conftest,test_contracts,test_manifest_cli}.py` and
  `reference.ts`: filesystem/CLI/security/contract checks and unchanged production
  TypeScript parser/resolver oracle.
- `contracts/normalized-document.schema.json`: minimal framework-independent v1
  envelope referencing the unchanged existing CV/course/source schemas.
- README: actual setup/normalization/test commands and output/limitations.
- IMPLEMENTATION_PLAN.md: D30 decision/setup/evidence and In progress status only;
  other task states and release checklists preserved.

No existing TypeScript parser, contract, source fixture, application component,
package/lockfile, approved content/translation, publication manifest or supplied
specification was modified. No new public rendering path or browser gallery.

## Normalized-document v1 contract

Output is an ordered array in manifest order. Each envelope has:

| Field                                   | Definition                                                                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`, `canonicalJsonVersion` | Both 1; unsupported versions fail strict validation.                                                                                                                |
| `source`                                | Exact matching manifest entry: id, source_type, canonical path, visibility public, status approved. This is a snapshot of authority, not another approval registry. |
| `sourceLocale`                          | Original document metadata locale, independent of visitor locale.                                                                                                   |
| `provenance.rawSourceHash`              | SHA-256 of exact source bytes before BOM/newline/Unicode normalization.                                                                                             |
| `contentHash`                           | SHA-256 of canonical normalized CV/course content as defined below.                                                                                                 |
| `document`                              | Existing structured CV or course payload, including source-ordered sections and stable anchors; no framework-specific classes.                                      |

For CVs, nested `document` matches `CvDocument` exactly: metadata, sections,
experiences, skills, projects and contentHash. Both envelope and nested CV hashes
are the unchanged TS canonical CV digest, excluding the nested hash field itself.
CV bundle sourceHash retains this same meaning; translations are never ingested.

For courses, nested `document` matches `CourseDocument` exactly: metadata, sections,
modules/progress and independent exercises. The envelope's document contentHash
uses the existing canonical JSON v1/SHA-256 convention over this complete parsed
course payload. There is no new nested course hash field or changed TS contract.
Course body/metadata normalization follows the existing TS parser, including the
structured progress/exercise fence text retained in sections. Formatting changes
to those section bodies may therefore change the course hash.

Canonical strings use NFC/LF, object keys sort by ECMAScript UTF-16 order, arrays
retain order, JSON is compact UTF-8, absent properties remain absent and explicit
allowed nulls remain null. Provenance, source approval and the envelope itself are
not inputs to the normalized document digest. In particular, raw-source,
translation, corpus-manifest, context-group and embedding hashes are distinct.
Content identity does not invent a revision counter or publish a corpus release;
later release/index tasks own that lifecycle.

The runtime envelope model revalidates nested shape, publication eligibility,
locale and computed CV/course digest before returning output. Tampered version,
shape, locale, approval or hash fails visibly. The JSON Schema describes shape;
semantic parsing/hash checks remain mandatory, as with the existing contracts.

## Semantic equivalence methodology and results

Tests run pinned Node 22.23.3 directly with built-in TypeScript stripping; no new
runner was added. `tests/reference.ts` is test-only and imports the unchanged
production parseCv, parseCourse, resolvePublicSources, readYaml and canonicalJson.
Both runtimes read the same actual approved or synthetic fixture file. Mutations
are written into isolated temporary files before either runtime reads them.
Complete returned payloads and canonical serialized values are compared, alongside
expected acceptance/rejection. The existing fixtures and known-answer hash are
unchanged; discrepancies were corrected in Python, never by weakening TS rules.

Initial probes caught and resolved these differences:

- ruamel's implicit binary/underscore numerics versus JS YAML core strings;
  resolver patterns now match the installed JS core implementation. Explicit core
  tags are supported where the reference supports them; aliases/custom tags fail.
  Timestamp scalar extensions are not implicitly enabled.
- WHATWG HTTPS URL normalization/validation versus stdlib parsing, including
  special-scheme slashes, forbidden host characters, percent-encoded private
  contact hosts, IDNA/IPv4/IPv6, default ports and dot-segment uniqueness.
- Markdown image alt emphasis: projected text now matches mdast's flattened alt.
- Fenced language/metadata whitespace and JS trim/UTF-16 ordering behavior.

Coverage includes required/optional fields, strict types, literal booleans,
null/omission, duplicate/malformed YAML, supported/unsupported tags and aliases,
Unicode/NFC/NFD/BOM/CRLF/CR, heading hierarchy/duplicates/anchors, setext and fenced
headings, plaintext links/references/images/lists/quotes/breaks, employment/date
chronology, course completion/evidence, independent exercises, project groups,
publication states, filesystem identity and safe errors. Tests deny Python socket
creation/connection; local JSON Schema refs cannot fetch remote schemas.

**161 pytest cases pass.** Actual approved CV and course payloads match TS in full.
The synthetic CV retains known-answer hash:

`246feccbb28ca9df4f6b18d2f8867d320cdce8590be5bd4bf81922822c63f86c`

Actual current approved inputs (freshly parsed, not copied from older reports):

| Source                                        | Sections | Normalized contentHash                                             | Raw source SHA-256                                                 |
| --------------------------------------------- | -------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| canonical-cv                                  | 17       | `b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f` | `6facd7e5cd645a77a7bec91f5d87376e62d0b318bd6d946e6e9225d5f8d31742` |
| course-ai-engineer-core-track-llm-engineering | 13       | `cbcc38704a8576c5b59fa3e1500e5203ba7861b4c71f559c02637ae9c16b39e9` | `2744690b718f8d1cf1f064f6ef222ad0f9aa2ee507a0cb4f038b050ba66d4918` |

No unexplained observed contract/hash discrepancy remains. Evidence establishes
the tested contracts/cases, not exhaustive equivalence for every possible
CommonMark, YAML or URL input. New syntax should extend differential coverage.

## Publication, privacy and CLI safeguards

- Only content/sources.yaml discovers sources. Templates/unregistered files are
  never read; only public/approved entries are emitted. Every registered file,
  including noneligible files, must validate before success.
- IDs/paths are unique; course ID/slug/path agree. Canonical path/type rules,
  traversal rejection, regular-file checks and file/directory/manifest symlink
  rejection preserve the existing resolver policy.
- No valid-prefix/partial successful JSON is emitted on a later error. Rendering,
  database writes and release publication are absent. Output reflects source
  authority at invocation time; future publication/retrieval must recheck approval.
- Pydantic strict fields reject coercions; unknown/private fields and unsafe
  Markdown destinations fail. Employment, learning, syllabus and actual exercises
  remain separate. No progress/experience facts are inferred.
- Controlled diagnostics omit source excerpts, raw values, underlying exceptions
  and tracebacks, including Python/YAML/Pydantic exception chaining. Synthetic
  PRIVATE-SENTINEL and synthetic telephone values never enter public output or
  CLI errors; traceback formatting is also tested. No real private number used.
- Free-text factual truth, copyright, approved contact channels and private
  information in arbitrary prose still require editorial review.

From the repository root (after approved dependency setup):

```sh
UV_PYTHON_DOWNLOADS=never UV_OFFLINE=1 env -u PYTHONPATH uv run --locked --project services/knowledge python -m knowledge.cli normalize
```

Success: exit 0, one deterministic JSON array and newline on stdout, no stderr.
Source failure: exit 1, empty stdout and redacted English stderr. Invalid CLI
arguments: exit 2 without echoing arbitrary arguments. `--root PATH` selects an
isolated source root; the registry location remains fixed beneath it.
There is no file-output option or implicit source/generated-content write.
Shell redirection is the caller's responsibility and is not an atomic file API.

## Actual verification gates

All npm commands use `fnm exec --using=22.23.3`; Python commands use the pinned
project environment. These are actual outcomes, not intended future commands.

| Command/check                                                                          | Outcome                                                                                                |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Approved lock, artifact review, wheel-only uv sync                                     | Exit 0; Python 3.14.5, 18 installed packages, exact five direct versions.                              |
| Direct dependency imports; `uv pip check --python services/knowledge/.venv/bin/python` | Exit 0; all imports pass, installed requirements compatible.                                           |
| `uv lock --check --offline --project services/knowledge`                               | Exit 0; lock current.                                                                                  |
| `uv sync --locked --offline --no-build --project services/knowledge`                   | Exit 0; 18 packages checked without network/build/download.                                            |
| pytest command below                                                                   | Exit 0; **161 passed**.                                                                                |
| Real offline CLI                                                                       | Exit 0; exactly two eligible sources; current hashes above.                                            |
| Repeated normalization / known-answer / full TS comparisons / hash rejection           | Pass in pytest; deterministic source ordering and output, no observed mismatch.                        |
| Offline normalization                                                                  | Python socket entry points denied during tests; actual offline uv CLI/sync pass.                       |
| `npm run validate:cv`                                                                  | Exit 0; 17 sections; current normalized hash above.                                                    |
| `npm run validate:courses`                                                             | Exit 0; 2 eligible sources, 1 course.                                                                  |
| `npm run validate:translations`                                                        | Exit 0; three reviewed locales valid.                                                                  |
| `npm test`                                                                             | Exit 0; **323 tests, 10 files**.                                                                       |
| `npm run typecheck`                                                                    | Exit 0.                                                                                                |
| `npm run lint`                                                                         | Exit 0; no warnings or lint configuration change.                                                      |
| `npm run format:check`                                                                 | Exit 0; Python/TOML are not formatted by Prettier.                                                     |
| `npm run build`                                                                        | Exit 0; 12 public static pages plus framework errors; normal postbuild finalizes all 14 CSP documents. |
| `npm run verify:csp`                                                                   | Exit 0; all 14 finalized policies valid.                                                               |
| `git diff --check` and preservation checks                                             | Exit 0; protected tracked files unchanged, no staged changes.                                          |
| npm production audit                                                                   | Exit 0; zero findings.                                                                                 |
| npm full audit                                                                         | Exit 1; same five high D08 development entries, no new advisory/chain.                                 |
| PyPI/OSV exact Python graph checks                                                     | Zero known advisories across 19 reviewed locked external versions.                                     |

```sh
fnm exec --using=22.23.3 env PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_CACHE_DIR=/private/tmp/digital-twin-m0-10-uv-cache uv run --locked --offline --project services/knowledge python -m pytest -c services/knowledge/pyproject.toml -q
```

No browser rerun/gallery is warranted: public application/rendering behavior is
unchanged; existing M0-09 browser evidence remains applicable. A successful build
is not deployment or integrated release evidence.

## Security and D08

Fresh audits used `npm audit --omit=dev --json --ignore-scripts` and
`npm audit --json --ignore-scripts` with the existing temporary npm cache.
Production: zero findings. Full audit: five high entries for
`GHSA-vfj7-8cjw-p6xm` on the unchanged chain:

`eslint-config-next@16.4.2` → `@next/eslint-plugin-next@16.4.2` →
`fast-glob@3.3.1` → `micromatch@4.0.8` → `braces@3.0.3`.

The exact npm lock/configuration and D08 record remain unchanged. No new untrusted
glob configuration, waiver, suppression, dependency override, forced fix, broader
acceptance or CI exception. **Review by November 19, 2026 or M1-17 implementation,
whichever comes first; sooner on a compatible fix or exposure change.** The full
audit remains failing and is not described as clean. Python findings would require
separate handling; none was reported by the reviewed sources.

## Retention, limitations and owner checkpoint

This concise text report, source/tests and versioned schema are retained. Raw
normalized owner output, dependency review metadata, audits and baseline hashes
are temporary under `/private/tmp/digital-twin-m0-10-*`, outside Git. No screenshot,
profile, trace, binary package or environment is retained in Git. The committed
lockfile carries published artifact identities; no credential/private data used.

A baseline digest of every tracked input confirms only README and the plan changed
among pre-existing tracked files. New task files are listed above. Existing source
schemas, fixtures, canonical CV/course, reviewed bundles, publication approvals,
AGENTS.md, specification, application and npm dependencies remain byte-identical.
Other task states and MVP/V1 checklists remain unchanged. No Git index mutation,
commit, push, external connection or deployment.

Known limits: no proof of arbitrary prose privacy/truth, no universal syntax
certification, no multi-platform installation test beyond the actual macOS
x86-64 host, and no future chunking/embedding/database/release functionality.
Python dates use UTC; tests fix the validation date where chronology matters.
The approved packaging correction removes manual import-path configuration;
uv_build 0.12.3 is the only newly approved build requirement.

**Outstanding decision: final owner technical review and explicit approval of
M0-10. Stage A passes; M0-10 remains In progress. Stop here.**
