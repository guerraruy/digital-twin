# M1-04 Stage A — Offline semantic chunks and contextual groups

**Final approval — October 20, 2026 (D39): M1-04 is Done.** The owner explicitly
approved the implementation and B01 correction; fresh mandatory acceptance
verification passed. See [final verification](M1-04.md). The prior Stage A and
checkpoint statuses below are historical. No later task or release is completed.

**B01 correction update — October 20, 2026:** The owner authorized the bounded
soft-target/hard-limit fallback fix. B01 now passes (682-token attribution,
732-token valid fragment); 11 new regression cases pass, full pytest is 249,
Vitest is 323. Real output remains 33 chunks / 25 groups, tokens 38 / 194 / 285
(minimum / median / maximum). Contracts and content remain unchanged; the existing
code fingerprint invalidates group/embedding-input hashes as designed. Full gates,
security/D08, exact correction and historical blocked review are recorded in
[the current verification report](M1-04.md). **M1-04 remains In progress pending
final owner approval.** Earlier Stage A evidence below is historical.

Date: October 20, 2026. **Stage A implemented; M1-04 In progress pending explicit
final owner technical approval.** No M1-05 work, embeddings, database operations,
release publication, staging, commit, push or deployment.

## Authorization, tooling and resolved dependency checkpoint

D34 records the design checkpoint. D35 records approval of the chunk/group/hash
architecture, exact tokenizer dependency graph and immutable tokenizer artifact,
including the mandatory stop when universal resolution found an extra package.
The owner subsequently explicitly approved httpx2-jsfetch 1.0 solely as an
Emscripten-conditional lock entry, and authorized resuming Stage A (D36). No
intermediate owner review was required after successful tokenizer verification.
M1-04 remains In progress; no final approval or integrated release is inferred.

Read applicable AGENTS.md/specification/plan sections, M0-10 and relevant earlier
contract/publication/course verification, existing adapters/models/AST/CLI and
TypeScript reference tests. Reused T07/T08 and D34's official-source tooling
assessment. No React change requires T14; no new Skill, MCP, account, external
integration or installation tool was activated. Existing Python standard library,
Pydantic, Markdown parser, pytest, jsonschema and Node tools suffice besides the
explicitly approved tokenizer graph. All engineering artifacts remain English.

`pyproject.toml` adds tokenizers==0.23.3 as a direct runtime dependency. Exact
constraints preserve the approved closure and existing packaging/typing versions.
`uv.lock` has 35 records: local editable project, 19 unchanged earlier external
records and 15 additions (14 host packages plus the conditional package). Parsed
old/new comparison proves every earlier external record, version, hash and edge
is unchanged. No package beyond this approved graph was resolved or installed.

| Approved addition          | Version  |
| -------------------------- | -------- |
| tokenizers                 | 0.23.3   |
| huggingface-hub            | 2.2.0    |
| click                      | 8.5.0    |
| filelock                   | 4.2.4    |
| fsspec                     | 2026.9.0 |
| hf-xet                     | 1.7.0    |
| httpx2 / httpcore2         | 2.15.1   |
| anyio                      | 4.15.1   |
| idna                       | 3.20     |
| truststore                 | 0.10.5   |
| h11                        | 0.16.0   |
| PyYAML                     | 6.0.3    |
| tqdm                       | 4.70.1   |
| httpx2-jsfetch — lock only | 1.0      |

Sources/publishers/licenses remain those reviewed in D34; package versions and
artifact metadata were freshly checked against PyPI. Tokenizers is maintained by
Hugging Face under Apache-2.0; the published versioned source declares Python

> =3.10 and Python 3.14 support. Fourteen compatible host wheels were downloaded
> into memory for pre-installation inspection, matched independently to PyPI and
> lockfile SHA-256 values, checked non-yanked and inspected for startup `.pth` and
> `.data/scripts` payloads (none). Expected console entry points are not activated.
> Native wheel payloads are present in Tokenizers, hf-xet and PyYAML; no compiler,
> Rust toolchain, source build or additional build dependency was installed.
> This is bounded provenance/archive inspection, not a complete upstream/native audit.

Fresh PyPI vulnerability metadata and OSV exact-version queries returned no known
advisories for **all 34 external locked versions**, including the conditional
entries. This does not certify absence of undisclosed vulnerabilities.
No CV/course content was sent to registries or advisory services.

### Emscripten-only package verification

The exact locked edge is `httpx2 -> httpx2-jsfetch` with
`sys_platform == 'emscripten'`. The package has no declared dependencies and is not
a direct project dependency. macOS installation selection excludes it. Wheel-only
host installation and subsequent normal locked synchronization leave it absent
from installed metadata; it was never imported or executed. Cache inspection finds
index/distribution metadata only for jsfetch, without an extracted package/archive.
No jsfetch wheel or source distribution was deliberately downloaded.

Published identity: [httpx2-jsfetch 1.0](https://pypi.org/project/httpx2-jsfetch/1.0/),
Hood Chatham / hoodchatham, BSD-3-Clause, Python >=3.12. PyPI supplies no project
source URL and reports Twine upload without Trusted Publishing. Upstream HTTPX2
selects it for Emscripten/Pyodide JavaScript-fetch transport. No account, key or
paid service is needed for this lock record. Approval **is not a complete source
security audit**, nor authorization to use Emscripten or execute its transport.

Published/locked wheel: `httpx2_jsfetch-1.0-py3-none-any.whl`, 6,382 bytes,
SHA-256 `cb916b707601e69a07721aabc8f3f6659be3a6893bc1ff5c6f9e02241df2da32`.
Published/locked sdist SHA-256:
`70a0e3eabfef7cce5ad9c629f7d01ca05e418f586646f4ddf14782e4c1454c60`.
These are registry/lock identities; their bytes were not fetched for verification.

## Actual setup and local tokenizer verification

Python 3.14.5 and uv 0.12.3 reused. Commands from the repository root used
`UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache` and
`UV_PYTHON_DOWNLOADS=never`:

```sh
uv lock --no-build --project services/knowledge
uv sync --locked --no-build --no-install-project --dry-run --project services/knowledge
uv sync --locked --no-build --no-install-project --project services/knowledge
uv sync --locked --offline --project services/knowledge
uv lock --check --offline --project services/knowledge
uv pip check --python services/knowledge/.venv/bin/python
```

All listed commands succeed. Initial blanket `--no-build` dry-run without
`--no-install-project` failed because the local editable project has no external
wheel; it installed nothing. The corrected command installs only reviewed external
wheels, then normal offline sync builds/reinstalls only the local project through
the already approved bundled uv_build backend. Final normal sync checks **33
installed distributions** (32 external plus local), with jsfetch and Windows-only
colorama absent. Existing packaging 26.3 and typing-extensions 4.16.0 remain exact.
The dependency-check command initially hit the sandbox's default-cache restriction;
its approved retry succeeded. No dependency or permission-scope expansion resulted.

Explicit provisioning is reproducible with:

```sh
UV_PYTHON_DOWNLOADS=never uv run --locked --project services/knowledge python -m knowledge.provision_tokenizer
```

Only the approved JSON was fetched from the immutable official model repository.
The provisioner verifies all three identities before storing bytes, uses an owned
temporary file and atomic replacement, rejects symlink destinations and verifies
an already-present file without downloading again. It is separate from every
normalization/chunk/test invocation; no automatic fallback or Hub lookup exists.

| Tokenizer artifact   | Verified result                                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| Official model       | voyage-context-4; official voyageai alias resolves to MongoDB/voyage-context-4                                  |
| Revision             | 8ca946072a18e398cd61f2ad0243b56d0350b1db                                                                        |
| Filename / size      | tokenizer.json / 7,031,645 bytes                                                                                |
| Git blob SHA-1       | 443909a61d429dff23010e5bddd28ff530edda00; computed over Git blob framing plus exact bytes                       |
| SHA-256              | c0382117ea329cdf097041132f6d735924b697924d6f6fc3945713e96ce87539                                                |
| Artifact license     | Apache-2.0 declared by official repository metadata                                                             |
| Location             | services/knowledge/.cache/tokenizers/voyage-context-4/<revision>/tokenizer.json                                 |
| Retention            | Project-local, Git-ignored; no tokenizer/model binary retained in Git                                           |
| Published host wheel | tokenizers-0.23.3-cp310-abi3-macosx_10_12_x86_64.whl                                                            |
| Host wheel SHA-256   | 9d2b5c97daf61688c2ad1803ca851800feaba50fb68d5821779e9ea5880d968c; downloaded bytes verified before installation |

`Tokenizer.from_file` imports/loads successfully on this actual macOS x86-64
CPython environment. Artifact configuration has null padding/truncation, NFC
normalization and ByteLevel postprocessing. Runtime disables both padding and
truncation explicitly. Encoding uses add_special_tokens=True; the approved file
adds **zero special tokens**. Raw `a ` repeated 350/600/800/1000 times yields
351/601/801/1001 tokens respectively; no truncation concealed oversized input.

Compared independent encoder instances using the reviewed official SDK operations:
load the same tokenizer JSON, no_truncation, encode_batch, sum encoded lengths.
Token IDs/counts agree with explicit per-string encoding for multilingual, Unicode
and oversized synthetic inputs, including socket-denied execution. Official source:
[voyageai _base.py at reviewed revision](https://github.com/voyage-ai/voyageai-python/blob/9aca465efd0011c478031f6d584b70a3a4393a7c/voyageai/_base.py).
The SDK was not installed; this proves operation equivalence, not live API/billing
parity. No weights, unrelated repository files, remote model code or credentials.

## Implemented evidence and splitting policy

`chunker.py` consumes unchanged normalized-document v1 envelopes from the existing
manifest resolver. Each CV employment record owns its complete body and descendants;
overlapping section projections are suppressed. Capability groups and remaining
nonempty section bodies remain separate; unrelated employers are never merged.

Course modules own distinct syllabus, typed progress and actual exercise evidence
within one module group. Overview, syllabus introduction, course-level progress
and nonempty notes use separate groups. Raw progress/exercise YAML is not indexed
again. Empty exercises and notes emit no evidence. Genuine exercises retain their
original confirmation, module association and optional evidence URL. No course
coverage/progress is recast as personal mastery, practice or employment.

Materialized text is canonical JSON of allowlisted factual attribution, two LF
characters, then the evidence body. Original-language Markdown bodies are preserved;
typed progress/exercises use canonical representations of the original fields.
No generated summary or factual paraphrase is introduced. Provenance references
normalized fields, not invented raw line offsets. Citation identity remains
separate from the original evidence section identity.

Splitting prefers AST blocks, list items, paragraphs, sentences and whitespace,
then conservative Unicode-safe boundaries for long URLs/code/unbroken text.
Tokenizer offsets bound candidate-search work only; every accepted complete
materialized fragment is independently recounted. Target 350–600, hard max 800,
zero overlapping source text. Useful indivisible blocks may occupy 601–800.
Short units remain short. Fragment bodies reconstruct the unit exactly, including
whitespace; the full artifact cannot succeed if reconstruction/validation fails.
Attribution with no safe capacity and oversized indivisible Unicode clusters fail
with redacted diagnostics. Split Markdown fragments are evidence strings, not
independently renderable Markdown documents.

Citation checks preserve existing CV/course/module IDs and actual rendered
anchors. Employment fragments cite employment anchors. Course exercise chunks
cite the rendered exercises section while retaining their module identity.
Empty nonrendered sections cannot supply anchors. Missing unsupported CV anchors
fail; course detail-page fallback is permitted by the contract but not needed for
current inputs. Runtime locale URL construction and current approval rechecking
remain downstream responsibilities; no fabricated Udemy deep links.

## Contracts, identities and invalidation

New chunk, context-group and containing artifact JSON Schemas use version 1,
Draft 2020-12 and strict Pydantic models. No framework/database types leak into
contracts. Structural validation alone is insufficient: `validate_artifact` binds
output to fresh authoritative normalized envelopes, re-extracts/reconstructs the
expected artifact and rejects extra/duplicate/missing/reordered records, wrong
citations/provenance/counts/configuration and hash disagreement before stdout.
This boundary must never accept caller-asserted publication eligibility as authority.

`H(domain,payload)` is SHA-256 of existing canonical JSON v1 encoding of
`{domain,payload}`. NFC/LF, UTF-16 key ordering, ordered arrays, UTF-8 and omission
versus allowed null retain their existing meanings.

| Identity/hash             | Implemented inputs                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Parser fingerprint        | Relevant parser/validator source and original shared-contract digests; actual relevant dependency, Python and Unicode versions |
| Document revision         | Source ID/type/path/locale, normalized content hash, exact-byte raw source hash, parser fingerprint                            |
| Stable unit/chunk key     | Source/evidence-unit identity, existing section/module/exercise IDs, fragment ordinal; no timestamp/content hash               |
| Chunk content hash        | Exact materialized content, semantic attribution/category, section identity/title and citation descriptor                      |
| Preprocessing fingerprint | Versioned projection/splitting/grouping/token policy, relevant new source digests, Python/Unicode versions                     |
| Context-group hash        | Group identity, preprocessing/tokenizer fingerprints and complete ordered member keys/content hashes/text                      |
| Embedding-input hash      | Requested-profile fingerprint, tokenizer fingerprint, group hash, member key/position/content hash                             |

Tokenizer identity includes the exact artifact revision/SHA, package version and
counting flags. Planned Voyage/model/1024D/document/float/no-auto-chunk profile is
**configuration only**, not evidence of provider access. Document-wide revisions
and raw hashes are not injected into effective text/group hashes. Unrelated group
inputs therefore remain stable when another unit changes. Source reordering changes
artifact ordering without invalidating independent unchanged groups. Partition
changes can renumber later fragments in the affected unit; arbitrary fragment
stability without persistent author IDs is not claimed.

Tests verify group-wide invalidation for member edits, insertion/deletion,
reordering and relevant attribution changes. Tokenizer/preprocessing changes
invalidate affected groups. Unchanged groups retain effective-input hashes.
Duplicate/unknown membership and tampered fields fail source-bound validation.
The 32K local group-text ceiling fails visibly without silently regrouping content;
it is a planning constraint, not exact provider request/billing accounting.
M1-05 must verify server prompt overhead, request batching and live access.

## CLI, actual checks and preservation

```sh
env -u PYTHONPATH uv run --locked --offline --project services/knowledge python -m knowledge.cli chunk
```

`--root` still selects only the publication-input root. Tokenizer resolution is
fixed project-local provisioning. All registered inputs validate before eligible
chunks are built. All chunks/groups/contracts validate before a single canonical
artifact and newline is written. Exit 1 has empty stdout and redacted English
stderr; invalid arguments retain exit 2. No provider, network, DB or generated
output-file operation occurs. Python's normal bytecode cache can be disabled with
PYTHONDONTWRITEBYTECODE=1, as in subprocess verification.

Actual current output summary: **2 documents, 33 chunks, 25 groups**, exact token
counts **38–285**, sum **5,744**. Every supplied course module is represented;
current real source has no exercise evidence or nonempty notes. Repeated offline
runs produce identical bytes. The exact output SHA-256 and final test totals are
recorded below from the final frozen-code checks.

All npm commands use fnm exec --using=22.23.3. Python tests use the approved project
environment, offline uv cache and disabled pytest plugin autoload:

```sh
fnm exec --using=22.23.3 env PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache UV_PYTHON_DOWNLOADS=never uv run --locked --offline --project services/knowledge python -m pytest -c services/knowledge/pyproject.toml -q
```

| Check                                                                                 | Actual outcome                                                                                |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Locked graph, compatible wheel hashes, old-record preservation, conditional exclusion | Pass; no additional unapproved version/package                                                |
| Final locked offline sync, lock check, uv pip check                                   | Pass; 33 installed distributions, jsfetch absent                                              |
| Tokenizer integrity/load/SDK-operation comparison/offline checks                      | Pass                                                                                          |
| Full final pytest                                                                     | Pass; **238 passed** (70 new task checks plus 168 existing checks), 77.73 s                   |
| Known-answer and cross-runtime JSON/hash checks                                       | Pass in pytest; original CV known-answer preserved                                            |
| New domain known-answer                                                               | c43bf0485102443ed4aca6c961218ccced31b0710ba5bb57946558c0eb1cf3c1                              |
| Actual offline chunk CLI and repeated-run comparison                                  | Pass; summary above; SHA-256 078dee46659a6c3da11a4699022f4b4dbf4575d3dacae801df23757a56f8eff3 |
| Existing normalize CLI                                                                | Pass; unchanged SHA-256 7af65d598e59b4e3dddae886018c00d70cb48afe471a1936ad387e108a8539a8      |
| CV/course/translation validators                                                      | Pass; 17 CV sections, 2 eligible sources / 1 course, all three reviewed bundles valid         |
| Full Vitest                                                                           | Pass; 323 tests / 10 files                                                                    |
| Typecheck and ESLint                                                                  | Pass; no warnings                                                                             |
| Prettier and git diff --check                                                         | Pass; final whole-repository Prettier check and whitespace check                              |
| Normal production build and verify:csp                                                | Pass; 12 public static pages and 2 framework errors, 14 CSP policies                          |
| Fresh npm production audit                                                            | Exit 0; zero findings                                                                         |
| Fresh full npm audit                                                                  | Exit 1; only the same five high D08 development entries                                       |
| Fresh PyPI/OSV exact lock graph                                                       | No reported advisories across 34 external versions                                            |

Coverage includes exact 350/600/800 boundaries, oversized attribution/bodies,
accented/NFD/emoji/combining/Indic/Hangul text, URLs/code/lists/unbroken strings,
lossless reconstruction, local repartitioning, all eight real course modules,
genuine synthetic exercises, rendered citations, strict schemas/semantic tampering,
privacy/publication/path/symlink failures, no partial CLI output, offline installed
execution and missing/corrupt/incompatible tokenizer behavior. Existing 168 M0-10
checks remain included. No browser/gallery rerun is warranted for this offline
change; no public rendering code changed.

Protected-file SHA-256 comparison against the initial baseline confirms approved
CV/course, translations, publication manifest, supplied specification, existing
schemas/fixtures, parser/normalization implementation and npm dependencies remain
unchanged. Existing CLI changes are additive dispatch only, preserving normalize
serialization and errors. Existing external uv lock records are identical. The
Git index is unchanged. Only task source/contracts/tests, Python setup, README,
plan and this report are affected; no unrelated task/checklist is completed.

D08 is preserved: five high development findings for GHSA-vfj7-8cjw-p6xm on
eslint-config-next 16.4.2 -> @next/eslint-plugin-next 16.4.2 -> fast-glob 3.3.1 ->
micromatch 4.0.8 -> braces 3.0.3. Review by **November 19, 2026 or M1-17, whichever
comes first**, sooner on a compatible fix or exposure change. No suppression,
override, forced fix, CI exception or expanded waiver. Full audit remains failing.

Retain concise textual evidence and code/contract tests. Raw audits, package review
metadata and baseline checks remain under /private/tmp/digital-twin-m1-04, outside
Git. Dependency environments and provisioned tokenizer stay ignored. No full owner
output, real private telephone, binary evidence, profile or screenshot is committed.

Limitations: representative syntax/Unicode checks are not a universal text proof;
conservative cluster handling may reject pathological indivisible input. Editorial
privacy/truth/copyright review remains necessary for arbitrary prose. Installation
is tested on actual macOS x86-64, not every universal-lock platform. No full native
supply-chain audit or live provider validation is claimed. Deployment/retrieval must
recheck approval; the offline artifact is not a ready corpus release. All later
embedding/storage/retrieval tasks remain unimplemented.

**Stop for final owner technical review. M1-04 remains In progress, not Done.**
