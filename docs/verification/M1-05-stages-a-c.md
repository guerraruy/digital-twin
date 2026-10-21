# M1-05 — Offline Stages A–C

## Final owner acceptance and completion (D57)

October 21, 2026. **M1-05 Done.** The owner explicitly approved Stage D and final
completion; fresh mandatory offline gates pass (353 full / 104 focused pytest,
479 Vitest plus validators/contracts/security/preservation checks). See the
[consolidated final acceptance](M1-05.md) for exact commands, acceptance mapping,
limitations and the complete pending inventory. The approved embedding fingerprint
and original implementation/contracts are unchanged. No live request was rerun;
D56's two-request smoke is accepted historical evidence. No further provider use
or later task is authorized by this completion.

## Historical stage and preparation record

The dated approval boundaries, In progress states and commands below describe
their original stages; D57 supersedes pending-completion statements. Preserve the
corrected `.env` loader and spent-authorization guard as historical operator
guidance, not permission to rerun the smoke.

October 21, 2026. **M1-05 In progress.** Owner authorization covers deterministic
Stages A, B and C only (D53). Stage D, account access, external configuration,
paid requests, indexing/publication and subsequent tasks remain unauthorized.
No provider or database was contacted. No dependency or asset was installed or
downloaded. Successful synthetic tests do not establish live API access or quality.

## Owner acceptance and subsequent preparation (D54)

October 21, 2026: the owner explicitly approves Stages A–C and their reported
deterministic evidence, including the approved embedding fingerprint and complete
33-chunk/25-group integration. **M1-05 remains In progress.** The following report
retains the accepted implementation/verification record. Stage D preparation only
is now authorized; live execution is not. See [H4 readiness and the prepared
smoke](M1-05-h4-readiness.md) for current official documentation, secure setup,
account/privacy/billing uncertainties and the required separate execution decision.
No implementation or prior test result changes at this checkpoint.

## Scope and tooling checkpoint

Read AGENTS.md, applicable specification Sections 8–9, 16–18 and the M1-05 task,
M0-10/M1-04 completion reports, existing source/tokenizer/contracts/tests and the
completed pre-implementation assessment in the owner conversation. Reused its
approved recommendation: existing Python standard library, uv/Pydantic/pytest,
JSON Schema, pinned tokenizer and Node/Vitest are sufficient. No additional Skill,
MCP/plugin or dependency is required. React guidance is not applicable to this
Python provider change. No new research connection or advisory query was made.

| Existing tool/source                                                                                                                          | Scope and task use                                            | Permission, compatibility, cost and disposition                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| CPython 3.14.5, [PSF standard library](https://docs.python.org/3.14/library/http.client.html), PSF license                                    | Existing project interpreter; direct HTTPS and bounded worker | Strongly recommended/owner-approved reuse. No new package. HTTPS transport remains disabled unless explicitly opted in; no live use authorized here. |
| [uv](https://github.com/astral-sh/uv) 0.12.3, MIT/Apache-2.0; existing Pydantic 2.14.1, pytest 9.1.1, jsonschema 4.26.0 and tokenizers 0.23.3 | Existing project-local environment/contracts/tests            | Strongly recommended reuse within unchanged permissions. Locked offline checks only, no install/sync/download or paid service.                       |
| Existing Node 22.23.3 / npm 10.9.9 / Vitest 5.0.5                                                                                             | Shared fixture and application regressions                    | Approved project tooling, no new dependency or connection.                                                                                           |
| Voyage SDK 0.5.0 / LangChain embedding wrapper                                                                                                | Assessed previously, uninstalled                              | Not recommended for this task; existing REST path suffices. No activation or dependency change.                                                      |

## Exact changed files

- `IMPLEMENTATION_PLAN.md`: D53 authorization/evidence, M1-05 In progress and a
  bounded checkpoint pointer; unrelated task/checklist states and D08 preserved.
- `.env.example`: secret-free optional future-provider placeholders; no live switch.
- `services/knowledge/src/knowledge/embedding_models.py`: provider protocol, strict
  configuration/space/group/result/usage contracts and controlled error categories.
- `services/knowledge/src/knowledge/embedding_http.py`: injectable HTTP boundary,
  disabled-by-default production transport and private process-bounded HTTPS worker.
- `services/knowledge/src/knowledge/embeddings.py`: contextual request planning,
  mapping/validation, shared fingerprint and manifest-authorized pipeline entry.
- `services/knowledge/src/knowledge/schema_embeddings.py`: generation of only the
  four new JSON Schema contracts.
- `contracts/embedding-config.schema.json`
- `contracts/embedding-space.schema.json`
- `contracts/document-embeddings.schema.json`
- `contracts/query-embedding.schema.json`
- `services/knowledge/tests/test_embeddings.py`: deterministic provider, transport,
  security and full-pipeline integration tests.
- `tests/fixtures/embeddings/space-v1.json`: explicitly synthetic known-answer fixture.
- `tests/unit/embedding-fingerprint.test.ts`: existing TypeScript canonicalizer and
  Node SHA-256 reproduce the shared fixture, without a runtime query adapter.
- `docs/verification/M1-05-stages-a-c.md`: this report.

No existing normalization/chunking/tokenizer implementation or existing test was
edited. No canonical source, manifest approval, translation, technical specification,
lockfile, package declaration, CI or deployment configuration changed.

## Contract and fingerprint

`EmbeddingProvider` defines `embed_document_groups(groups)` and
`embed_query(text, query_id=...)`. Python query support is for the offline contract,
smoke verification and evaluation; runtime TypeScript querying remains M1-09.

Configuration fixes provider `voyage`, model `voyage-context-4`, dimensions 1024,
float output, document mode `document`, query mode `query` and auto-chunking false.
Configuration is frozen; settings for batching/time/size are bounded and do not
change the vector space. No import/configuration requires a key. Provider
construction reads the already-provisioned local tokenizer, never downloads it.

`embedding-space-v1` is SHA-256 of existing canonical JSON v1 serialization of
`{domain: "embedding-space-v1", payload: EmbeddingSpace.model_dump()}`. Its payload
includes schema/canonical versions, provider/model/dimensions/output, both modes,
auto-chunking policy, adapter version `voyage-contextual-rest-v1`, tokenizer
fingerprint and preprocessing fingerprint. There is one fingerprint for the paired
modes; no document/query mismatch is manufactured from their input types.

Current requested vector-space fingerprint:

`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`

- Tokenizer fingerprint:
  `b8a89683d62621400af8d409958425399728eb3515d31cbfbae734d6cc73a4b4`
- Preprocessing fingerprint:
  `bc1a2cee6af241eeec2f60a6cbc2d2222e416a75d1266f4a7c61345323790dcf`
- Synthetic fixture fingerprint (all-a/all-b dependency digests):
  `1ef5a6a39fd24577d364ffa47689609b017ffa41c908c36eae8004b55495c926`

The existing M1-04 `requested_embedding_profile_fingerprint`, configuration-only
profile, domain formulas and artifact identities are untouched. Results explicitly
retain `provider_verification: not-verified`; verification evidence is not part of
the vector-space hash. A future smoke report must record live evidence separately.
No hosted model revision or account entitlement is inferred from the model name.

New JSON Schemas are generated with the installed interpreter:

```sh
PYTHONDONTWRITEBYTECODE=1 services/knowledge/.venv/bin/python -B -m knowledge.schema_embeddings
```

The generator targets only the four new schemas. Contracts are strict; schema
validity alone cannot establish correct mappings/publication. Result serialization
preserves existing omission of unset optional chunk metadata, including ordinary
`model_dump()` on the new embedded-result wrapper. Float vector bytes are not
canonical content identity or a cross-runtime fingerprint input.

## Pipeline, batching and mappings

`embed_approved_sources(root, provider)` is the publication-aware entry point. It
regenerates the artifact from current `sources.yaml` through unchanged real
normalization/chunking/validation; it never trusts saved artifact approval flags.
It checks tokenizer/preprocessing compatibility and resolves each group's
`ordered_chunk_keys` to exact materialized contents. Low-level provider methods
accept explicit inputs and are not a publication authority.

Documents are nested arrays of complete groups with `input_type=document`.
Queries are independent singleton groups with `input_type=query`; the singular
query operation returns exactly one vector and a validated explicit query ID.
Query text uses existing NFC/newline canonicalization before counting/transmission.
Queries are bounded to 800 input characters and 512 local tokens. Documents with
noncanonical materialized text are rejected rather than silently rewritten.

Preflight validates all groups before any request. Default request ceilings:

- 30,000 local materialized tokens, reserving 2,000 against the stricter documented
  32K total-input bound for provider-added instructions/other accounting differences.
- 100 groups and 64 total chunks; the chunk ceiling is intentionally conservative.
- Complete contextual groups are never flattened, split or re-chunked.
- UTF-8 JSON payload at most 524,288 bytes, with an earlier conservative batch
  framing check. Oversized later groups fail before sending any earlier batch.

A group exceeding a ceiling fails; there is no truncation, vector-space fallback
or automatic provider chunking. Batching settings may be lowered without changing
the fingerprint. The 2,000-token allowance is a planning safety margin, not live
proof of server token accounting. Current corpus fits in one synthetic request.

Returned outer/inner indices are validated as exact integers, complete, unique and
in range, then restored to input order even when response arrays are reversed.
Optional returned text must exactly match its indexed input. Every vector has
exactly 1024 finite numeric elements; booleans, nonnumbers and nonfinite values fail.
Model identity, JSON shape/duplicate properties and usage are validated. Unknown
provider messages are never used as diagnostics.

Usage separates provider `total_tokens` from local materialized counts and request
count. Nonempty responses require positive safe-integer provider token counts;
malformed/extra usage fields fail. Aggregate usage sums only validated completed
batches. There is no fabricated billing amount in the contract. Empty input makes
zero requests. Any failed batch raises a controlled error and returns no partial
result, although earlier successful external requests could still incur cost in a
future authorized run. No persistent embedding cache, DB write or ready release
exists in this task.

## HTTP and security boundaries

`HttpTransport.post(body, timeout, max_bytes)` is injected in offline execution.
`StandardHttpsTransport` defaults to disabled, even if a key is supplied. It needs
both explicit `allow_live=True` and a valid explicit key to spawn the worker; no
entry point or environment variable activates it automatically. Stages A–C never
invoke it against Voyage. Tests of its enabled path mock process/HTTPS boundaries.

The worker uses `http.client.HTTPSConnection` and `ssl.create_default_context()`:
only `api.voyageai.com`, only `/v1/contextualizedembeddings`, only HTTPS POST.
Certificate and hostname checks are retained. There is no redirect handling,
HTTP downgrade, arbitrary host/URL or alternate origin. A redirect response is a
failure. Proxy behavior is explicitly **direct connections only**: http.client
never consults proxy variables, and only PATH/SYSTEMROOT are inherited by the
worker. A corporate proxy requirement would require separate owner review.

The default deadline is 20 seconds and the configurable maximum 30. Socket
operations also receive that timeout. A separate isolated Python worker is killed
and reaped on the parent `communicate` deadline, including stalled DNS/TLS/read
work. Response reads stop at the configured ceiling plus one byte; default/maximum
is 8 MiB. Worker stdin and serialized JSON framing are bounded. The parent also
checks encoded worker-output size. Keys/payloads travel through stdin, not process
arguments; worker stderr is suppressed. No automatic retries occur.

Safe categories: invalid configuration/input, authentication (401), authorization
(403), quota (402 or an allowlisted quota code on 429), rate limiting (other 429),
timeout, transport, malformed response and oversized response. Quota-code behavior
requires confirmation against actual authorized provider responses. Bodies,
headers, keys, source/query text and exception detail are not logged. Repr redacts
credentials. Fixtures use synthetic secrets and a synthetic private contact only.

Inherited pytest socket denial is unchanged and applies to the new suite.
Synthetic manifest exclusions cover draft/revoked/private/unregistered sources and
an unregistered proprietary/template sentinel. Structured synthetic private-contact
input fails in the real CV validator before the HTTP boundary. This is a focused
privacy regression, not a universal free-text phone/proprietary-content detector;
editorial review remains necessary. Original locales, syllabus/progress/employment
categories, citations and provenance are retained verbatim in the chunk contract.

## Fresh offline integration evidence

The full current approved corpus passes through the real pipeline with a synthetic
HTTP boundary. Distinct text-derived synthetic vectors expose swapped mappings;
response arrays are deliberately reversed to test indexed correspondence.

| Measurement                                          | Result                   |
| ---------------------------------------------------- | ------------------------ |
| Current manifest-approved documents                  | 2                        |
| Stable chunks / ordered groups                       | 33 / 25                  |
| Materialized input tokens                            | 5,744                    |
| Missing, duplicated or misassigned vectors           | 0                        |
| Synthetic document requests                          | 1                        |
| Source/category/citation/provenance payload equality | Exact per-chunk equality |
| Document/query vector-space fingerprint              | Identical                |
| Live requests / DB writes / publications             | 0 / 0 / 0                |

Fresh socket-denied repeated regeneration confirms:

- Normalization SHA-256:
  `7af65d598e59b4e3dddae886018c00d70cb48afe471a1936ad387e108a8539a8`
- Complete newline-terminated chunk artifact SHA-256:
  `ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8`
- Repeated chunk artifacts are identical; all 33/25 identities match M1-04.

## Verification commands and results

All commands are newly executed for this task unless explicitly labeled historical.
Node commands run under `fnm exec --using=22.23.3`. The Python command uses the
existing prepared uv cache, locked/offline mode and disabled interpreter downloads.

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml -q
```

Focused final command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_embeddings.py -q
```

| Check                                                                                                             | Fresh result                                             |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Focused `test_embeddings.py`                                                                                      | 104 passed in 31.02 s (standalone final focused run)     |
| Complete pytest                                                                                                   | 353 passed in 140.17 s; all 249 existing + 104 new cases |
| Complete `npm test`                                                                                               | 479 passed / 16 files in 71.20 s                         |
| Focused shared TypeScript fixture                                                                                 | 1 passed                                                 |
| `npm run validate:cv`                                                                                             | Pass; unchanged 17 sections/content hash                 |
| `npm run validate:courses`                                                                                        | Pass; 2 eligible sources / 1 course                      |
| `npm run validate:translations`                                                                                   | Pass; all three reviewed locales                         |
| `npm run typecheck`                                                                                               | Pass                                                     |
| `npm run lint`                                                                                                    | Pass; no warnings                                        |
| `npm run format:check`                                                                                            | Pass, including final report                             |
| `uv lock --check --offline --project services/knowledge` with existing temporary cache                            | Pass; 36 resolved packages; no lock changes              |
| `UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv pip check --python services/knowledge/.venv/bin/python` | Pass; 34 compatible installed packages                   |
| Python AST parsing, four new modules                                                                              | Pass; no new Python lint/type tool installed             |
| Fresh normalization/chunk identities and repeated bytes, sockets denied                                           | Pass; hashes above                                       |
| Protected content/dependencies/original pipeline/socket fixture diff                                              | Empty                                                    |
| D08 decision row exact comparison with HEAD                                                                       | Identical                                                |
| `git diff --check`                                                                                                | Pass after final documentation updates                   |

Development red runs: the first 85-case run had 32 failures because the new
boundary serialized existing unset optional metadata as explicit nulls. The new
wrapper/boundary now preserves omission without editing old models. Corrected
85-case run passed, followed by an expanded 336-case full run. A later added
isolated-import test initially patched socket before SSL class initialization;
its test harness now imports SSL first and the isolated regression passes.
Neither issue was hidden by weakening source validation or socket denial.

One `uv pip check` attempt omitted the already-approved temporary cache variable
and failed accessing the default sandbox-restricted cache. Repeating with the
existing temporary cache passed; no setup/escalation/download was needed.

No fresh npm/PyPI/OSV network audit was run under the offline authorization.
Historical security evidence remains explicitly historical: zero production npm
findings and D08's five development-only findings at prior acceptance. Current
local checks establish unchanged locked dependency bytes and compatible installed
packages, not absence of newly published advisories. D08's exact decision row,
chain/restrictions and **November 19, 2026 or M1-17, whichever occurs first** deadline
are unchanged. No new exception, suppression, override or CI bypass was added.

## Stage D decisions and proposed smoke (not executed)

Before any real request, the owner must authorize H4 account/key use, exact model
access, account/region availability, quotas, data terms/retention/training settings
and spending ceiling. Keys must be supplied through an approved secret mechanism,
never committed or printed. No billing/account setting was accessed here.

Official sources reviewed in the preceding assessment:
[contextual guide](https://docs.voyageai.com/docs/contextualized-chunk-embeddings),
[older REST reference](https://docs.voyageai.com/reference/contextualized-embeddings-api),
[pricing](https://docs.voyageai.com/docs/pricing), and
[data-policy FAQ](https://docs.voyageai.com/docs/faq). The guide/reference differ
on limits and the older reference retains legacy model wording; real schema,
usage/error codes and accounting remain integration uncertainties. The FAQ's
training/retention opt-out requires owner review of the actual account setting;
no zero-retention status is assumed.

Proposed minimal authorization: exactly two requests, no retries, 20-second
per-request deadlines. One synthetic two-chunk document group about fictional
technical topics, then one synthetic query about those topics. At most 128 total
local input tokens, preflighted with the pinned tokenizer; no owner corpus or
visitor data. Check dimensions/model/index mapping, shared fingerprint, latency
and returned usage, without claiming retrieval quality.

Reserve an estimated 1,000 billed tokens including provider overhead. At the
previously researched $0.12/million-token rate this is about $0.00012, subject to
pricing/account confirmation. Propose an explicit owner ceiling of $0.01 and
confirm available provider-side budget controls before execution; local token
estimates are not a billing guarantee. Free credits are not assumed. Unexpected
requirements, lack of access or a failed first request stop the smoke and remain
pending; no retry, model substitution, full indexing or next task is implied.

## Repository status and disposition

Branch `main`, HEAD `56f483cf37250443fb2cf277aa299c6d20ac5e6a`. Changes are local,
unstaged and uncommitted; Git index remains empty. No staging/commit/push, external
publication or deployment occurred. Final inventory: 1 modified tracked file and 13 new files (14 total);
all are listed above. No unrelated tracked or untracked output was introduced. **M1-05 remains In progress; stop pending explicit Stage D
authorization.**
