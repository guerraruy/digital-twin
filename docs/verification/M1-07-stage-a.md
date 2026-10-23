# M1-07 — Offline corpus-indexer integration, Stage A

October 22, 2026. **M1-07 In progress under D78. Stage A only.** The owner accepts
the preceding read-only assessment and authorizes offline contracts/preparation,
fake-provider orchestration, persistence interfaces, CLI delegation and tests.
No Stage B SQL migration, database execution, real embeddings or publication.

## Scope and tooling checkpoint

Read AGENTS.md, specification Sections 8–9/16/18 and applicable scope/acceptance,
the plan/task/H4/H5/decision records, M0-10/M1-04/M1-05/M1-06 acceptance, database
guide, relevant provider/database readiness reports, the accepted assessment in
this conversation, and actual upstream contracts/code/tests. Historical readiness
failures are superseded by D57/D77 completion, not erased. The current catalog
exposes no needed authenticated database connector; no Skill/plugin activation
is needed for these non-React offline changes. Reuse same-day accepted research.

| Existing approved tools / official source                                                                                                                                           | Scope, trust and recommendation                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [uv](https://github.com/astral-sh/uv) 0.12.3 / Python 3.14.5                                                                                                                        | T07 project environment; Astral MIT/Apache-2.0 and Python PSF license. Strongly recommended reuse, locked/offline/no-sync; no installation or interpreter download.                                                  |
| [Pydantic](https://github.com/pydantic/pydantic) 2.14.1, [pytest](https://github.com/pytest-dev/pytest) 9.1.1, [jsonschema](https://github.com/python-jsonschema/jsonschema) 4.26.0 | T08 existing project contracts/tests, upstream-maintained MIT tools. Strongly recommended reuse; preserve pinned compatibility and existing socket denial. No account/credentials/cost.                              |
| Existing parser/tokenizer and [Voyage contextual contract](https://docs.voyageai.com/docs/contextualized-chunk-embeddings)                                                          | T10 approved direct REST adapter, ruamel.yaml 0.19.1, markdown-it-py 4.2.0 and tokenizers 0.23.3. Strongly recommended reuse; no asset fetch, live transport or SDK addition. Fake values are not provider evidence. |
| Existing Node 22.23.3/npm 10.9.9, Vitest 5.0.5, TypeScript/ESLint/Prettier                                                                                                          | T07/T08 local delegation and regressions. Strongly recommended reuse; unchanged dependency versions/permissions. D08 stays scoped and unchanged.                                                                     |
| Existing PostgreSQL/pgvector migrations and guarded harness                                                                                                                         | T09 read-only contract reference only in Stage A. Fresh H5 approval needed for any operational use. No driver/ORM/CLI/plugin addition recommended.                                                                   |

No new dependencies, tools, paid calls or accounts. Rejected/deferred connectors,
LangChain/SDK additions and alternate stacks remain inactive. Stage A simulation
cost is zero provider usage; local compute only. No new vulnerability audit was
run and no claim is made that historical audits cover new advisories.

## Implemented architecture and identity

The [operator/contract guide](../indexing-setup.md) specifies the full manifest,
snapshot/persistence contracts, CLI use and exact proposed permission design.

`prepare_corpus` brackets the existing normalizer/chunker with registered-file
snapshot hashes, validates original citation anchors and normalized provenance
pointers, and creates a deterministic release envelope. It does not rewrite facts
or change upstream source/revision/chunk/group/input/embedding hash algorithms.

The strict production contract contains explicit public source registrations,
unchanged document descriptors, exact chunk expectations and group descriptors,
source locale/provenance/citations, tokenizer/preprocessing/embedding fingerprints,
publication policy and exact counts. Document entries are required membership.
Source IDs, chunk keys and group keys are canonical sorted lists; each group's
ordered chunk keys preserve semantic order. Extra fields, noncanonical lists,
duplicate/ambiguous membership, incorrect counts/revisions/groups and stale release
hashes fail validation. Schema validity alone does not prove approval or facts.

New release-layer formulas, explicitly documented for owner review:

```text
chunk expectation descriptor_hash = digest("release-chunk-v1", originalChunk)
release_id = digest("corpus-manifest-v1", manifest)
digest(domain, payload) = SHA256(existingCanonicalJsonV1({domain, payload}))
```

Optional upstream fields stay omitted, and manifest version/policy defaults are
explicit inputs. No timestamps, generated UUIDs, vectors, provider response ordering
or unrelated files enter identity. The snapshot's raw file hashes are independent
guard state; a manifest-byte reorder can stop a run without changing release ID.

Current local approved corpus preparation (not published):

- Two sources/documents, **33 chunks / 25 groups**, **5,744 materialized tokens**.
- Proposed release ID: `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`.
- Existing derived fingerprint: `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
- Existing chunk artifact SHA-256: `ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8`.

The deterministic committed fixture uses synthetic CV/course inputs only, not
real vectors or additional owner factual content.

## Orchestration, privacy and persistence

The concrete fake provider uses the unchanged Voyage adapter's contextual request
and response validation with a deterministic in-process transport. Complete groups
remain intact, response indices are reversed and mapped back, and every result is
revalidated against exact original chunks and fingerprint. Run token/request budget
preflight precedes fake transport. No real provider construction/credential loading
is exposed by the CLI; the rehearsal rejects alternate live-capable provider or
transport types. Arbitrary Python execution is not a sandbox/security principal.

Source synchronization is independent of simulated rollback. Removal revokes stored
eligibility; private/draft/revoked state is preserved, and unreadable authority fails
closed. Snapshot checks before fake transmission and readiness reject source-byte,
approval or membership changes. Ineligible/unregistered/template/generated/private
artifacts cannot enter selected output. Structured phone-field regressions use
synthetic sentinels only; editorial free-text privacy remains necessary.

`CorpusStore` is a framework-free interface, not a live writer. The five-table memory
double models immutable UUID-bearing document/chunk rows, revisions, explicit
membership, exact completeness and controlled indexing/ready/failed states. Failed
preparation restores evidence/membership, marks only the new preparation failed,
and preserves old ready releases. Source revocations are not restored. Existing
ready repetitions revalidate evidence and retain vectors/citation IDs without
embedding. A changed full rebuild can discard newly computed vectors for already
stored immutable evidence, without assuming provider vectors are byte-identical.
No incremental cache, deletion, ready reopening or failed-release auto-recovery.

Memory dictionaries/rollback are **not real PostgreSQL transaction/RLS evidence**.
The current production SQL indexer still cannot promote a release. No SQL, real
index/release records, Docker contact, provider transmission or hosted DB occurred.

## CLI and diagnostics

`npm run rag:index` delegates shell-free to the installed project Python module.
Default mode is offline preparation; `--mode rehearse` uses only ephemeral fake
embeddings/storage. Both return `published: false`. `simulated_status: ready` is
explicitly a test result, never a successful real publication. `--mode live`,
`--publish`, arbitrary DB arguments and unknown arguments fail before execution.
No implicit dotenv, secret loading, dependency sync/download, SQL, database creation,
Next build hook or background activity. Ordinary environment authorization/key/URL
variables cannot activate operations. Errors are fixed/redacted and suppress native
provider/Pydantic/persistence diagnostics.

## Verification

Initial focused run: **72 passed in 182.75 s**. Subsequent review strengthened
immutable-vector reuse, UUID independence, direct memory-store invariants and
alternate-space/transport rejection. The general focused rerun passed 78 cases; final schema hardening added six cases
and rechecked the schema/fixture case (seven checks, one overlap). The full suite
passed before that narrow required-field/schema tightening; targeted final checks
cover those changes without rerunning unrelated regressions.

| Fresh check                                | Outcome                                                                                                                                                    |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Final focused M1-07 pytest                 | **78 passed**, 188.03 s; final concrete transport guard included                                                                                           |
| Full Python regression                     | **900 passed**, 385.30 s; 822 existing + 78 Stage A cases                                                                                                  |
| Full TypeScript Vitest                     | **479 passed / 16 files**, 102.76 s                                                                                                                        |
| TypeScript typecheck / ESLint              | Passed, zero lint warnings                                                                                                                                 |
| CV / course / translation validators       | Passed: 17 CV sections, two approved sources/one course, all three reviewed locales                                                                        |
| Release JSON Schema / synthetic fixture    | **7 final hardening checks passed / 77 deselected**, 2.49 s; six new cases + repeated schema/fixture parity; 84 distinct Stage A cases across focused runs |
| Actual npm delegate                        | Prepare/rehearse exit 0 with `published: false`; live/publish exit 2; poison credential/URL sentinel absent from output                                    |
| Python syntax/tokenization/indentation     | AST/tokenize/tabnanny passed for seven new Python files; manual style review                                                                               |
| Python formatter                           | No approved installed Black/Ruff/autopep8; no formatter was installed or automatic formatting success claimed                                              |
| uv lock consistency                        | `uv lock --check --offline --project services/knowledge` passed, 36 packages                                                                               |
| npm installed graph/direct versions        | Exit 0, all direct pins match; same six previously documented optional extraneous platform entries                                                         |
| Protected files / D08 / release checklists | Passed; canonical inputs, contracts/identities, accepted migrations, locks and historical acceptance evidence preserved                                    |
| Prettier / diff whitespace                 | Passed repository-wide; final documentation checked again                                                                                                  |

Commands use existing tools only:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml -q
fnm exec --using=22.23.3 npm test
fnm exec --using=22.23.3 npm run typecheck
fnm exec --using=22.23.3 npm run lint
fnm exec --using=22.23.3 npm run validate:cv
fnm exec --using=22.23.3 npm run validate:courses
fnm exec --using=22.23.3 npm run validate:translations
uv lock --check --offline --project services/knowledge
fnm exec --using=22.23.3 npm ls --all --offline --ignore-scripts --json
fnm exec --using=22.23.3 npm run format:check
git diff --check
```

The first default-cache uv lock check was blocked by filesystem sandbox permissions;
the approved elevated retry performed the offline consistency check successfully,
with no install or network. No actual secret value was read/scanned. Redaction
checks use synthetic values only. A separate audit-hook subprocess rejects socket,
subprocess and os.system events while importing/running the Python rehearsal;
ordinary pytest retains its existing socket-denial fixture and fake DB boundaries.
The npm wrapper necessarily starts its one fixed Python child, without a shell.

## Publication permission proposal and pending acceptance

The [exact Stage B proposal](../indexing-setup.md#stage-b-proposal--requires-separate-approval-no-sql-implemented)
introduces a dedicated restricted NOLOGIN publisher function owner and narrowly
granted SECURITY DEFINER transition function. It retains direct indexer status-DML
denial and anonymous/authenticated/runtime denial, pins search path, checks exact
expected data/current approval and permits only indexing-to-ready/failed. No new
migration is implemented. SQL must not pretend JSONB text reproduces canonical
hashes or that database metadata independently approves repository files.

Separate Stage B approval is required before migration/role/function implementation.
Stage C requires fresh receipt-bound, pinned-image, network-none H5 authorization
and real restricted-role/transaction tests. Existing harness scope/accepted M1-06
migrations remain unchanged. Hosted Supabase role/auth/PostgREST/version/pooler parity
is still pending separately approved access.

Stage D additionally requires explicit real-corpus transmission, account retention/
training acceptance, effective quota/budget/request limits, approved target and real
release publication authority. D56 synthetic access is historical and spent. The
accepted assessment's cost estimate is not a charge or authority. No M1-08/M1-09/M2,
CI/deployment or integrated MVP/V1 claim. **M1-07 remains In progress.**

## Exact inventory and Git

Branch `main`; HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`. No stage/commit/push/deploy.

Modified tracked paths:

```text
IMPLEMENTATION_PLAN.md
package.json
```

New untracked paths:

```text
contracts/corpus-release.schema.json
docs/indexing-setup.md
docs/verification/M1-07-stage-a.md
scripts/rag-index.mjs
services/knowledge/src/knowledge/corpus_preparation.py
services/knowledge/src/knowledge/corpus_store.py
services/knowledge/src/knowledge/fake_embeddings.py
services/knowledge/src/knowledge/index_cli.py
services/knowledge/src/knowledge/indexer.py
services/knowledge/src/knowledge/releases.py
services/knowledge/tests/test_indexer.py
tests/fixtures/releases/manifest-v1.json
```

No binary/browser evidence or raw output is committed. Routine ephemeral check
output stays outside Git. D08's exact five development-only findings and November
19, 2026 or M1-17 deadline, whichever comes first, remain unchanged.
