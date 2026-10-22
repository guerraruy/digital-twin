# M1-06 — Stage A offline vector store preparation

October 21, 2026. **Stage A implemented; M1-06 In progress.** D58 records explicit
owner authorization for offline work only. H5 and Stages B/C database setup,
migration execution and security acceptance remain pending separate approval.

## Scope and exact inventory

Read AGENTS.md, the applicable specification/plan sections, M0-10/M1-04/M1-05
final acceptance reports, current Python/JSON/TypeScript source-publication,
normalization, chunk/group, embedding and provenance contracts. The accepted
M1-06 technical assessment is in the preceding conversation. Reused the existing
tool inventory and approved Python/Node tooling; no React change or applicable
additional skill. No dependency, MCP/plugin activation or account connection.

Nine changed/new files:

| Path                                                              | Change                                                                                                                |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `IMPLEMENTATION_PLAN.md`                                          | D58 scope/tooling decision, M1-06 In progress and Stage A evidence pointer. Other tasks/release checklists unchanged. |
| `supabase/migrations/20261021000100_vector_store.sql`             | Five-table schema, prerequisites, constraints/indexes, immediate RLS/revokes/default privilege protection.            |
| `supabase/migrations/20261021000200_vector_store_permissions.sql` | Restricted preparation indexer policies/grants; runtime remains denied.                                               |
| `supabase/tests/synthetic_seed.py`                                | Deterministic fixture and five-table INSERT SQL generator; no execution/client; default transaction rolls back.       |
| `services/knowledge/src/knowledge/storage_contract.py`            | Offline relational fixture validation using existing strict contracts and existing hash functions.                    |
| `services/knowledge/src/knowledge/database_target.py`             | Pure explicit-target, minimal-environment and disposable-identity guards; no I/O.                                     |
| `services/knowledge/tests/test_storage_contract.py`               | Focused synthetic storage, redaction, isolation and migration-text regression checks.                                 |
| `docs/database-setup.md`                                          | Storage/access mapping, future migration/isolation procedure, H5 proposal and approval gaps.                          |
| `docs/verification/M1-06-stage-a.md`                              | This evidence report.                                                                                                 |

No Supabase config, DB connection/client, new npm/uv script, migration runner,
history table, environment secret, runtime retrieval RPC, indexer, publisher, CI
or deployment is introduced. No database SQL has been executed. SQL text emitted
inside tests is kept in memory, not piped to a client or retained as raw logs.

## Schema and security decisions

The two ordered migrations require preprovisioned vector in `extensions`, safe
Supabase visitor roles, and distinct NOLOGIN/NOSUPERUSER/NOBYPASSRLS/NOINHERIT
application owner/indexer/runtime group roles. They do not provision roles,
extensions or passwords. A separately authorized migration login must be able to
manage the fresh schema and SET ROLE owner. Schema/type USAGE grants occur under
migration authority; table grants occur under table ownership.

All five tables have ENABLE and FORCE RLS plus immediate anonymous/authenticated/
PUBLIC/runtime revokes. Schema CREATE is denied to visitor/indexer/runtime roles.
Owner default table privileges are narrowed; global default function EXECUTE is
revoked (a schema-specific revoke cannot remove the global function default).
No SECURITY DEFINER function, view, runtime grant or public SQL path is added.

Indexer can read controlled stored data, INSERT preparation data, and update only
source visibility/status/config for manifest synchronization. It cannot UPDATE,
DELETE or TRUNCATE document revisions/vectors/membership, or UPDATE releases.
Release INSERT is restricted to `indexing`; membership requires current public/
approved source, an indexing release and compatible vector fingerprint. A ready
reference denies further same-document/same-space vector insertion. No ready
promotion path is implemented. This is not proof of concurrent publication safety
or real RLS behavior; those require actual SQL tests and downstream release work.

Stable source IDs, document-revision-v1 keys, separate normalized/raw/parser
digests, version-specific chunk UUIDs, stable chunk keys, 1–800 tokens, original
locales/categories and separate section/group positions are preserved. Document
uniqueness is `(source_id, revision_key)`; vector uniqueness is
`(document_id, chunk_key, embedding_fingerprint)`. A composite document/source FK
and release/source uniqueness prevent ambiguous multi-revision release membership.
Restrictive FKs protect referenced data; there are no broad cascading deletes.

Chunks store `extensions.vector(1024)` and a full fingerprint; releases store the
same fingerprint. Full original Chunk/ContextGroup objects remain in metadata.
SQL checks cover required provenance/citation structure, typed-column agreement
and local ordered-member position. They do not recompute canonical hashes or
prove complete contextual groups. The offline fixture validator verifies the
existing revision/content/group/input formulas and relationship/order consistency.
No new corpus hash algorithm or production release-manifest contract is invented.

Different fingerprints are not interchangeable because dimensions match. The
fixture validates the supplied automatically derived EmbeddingSpace; database
membership requires a matching space. M1-07 must validate complete inputs before
ready publication; M1-08 must filter every retrieval by membership, ready state,
matching fingerprint and current manifest-synchronized public approval. These
downstream requirements have not been implemented or represented as completed.

## Fixtures and isolation coverage

The generator reads only existing fictional Markdown fixtures in `tests/fixtures`,
creates two revisions of the same synthetic CV and one synthetic course through
the existing normalizer/chunker, and assigns deterministic test UUID labels.
Vectors are synthetic 1024D basis vectors, not model output. It emits only INSERTs
inside a transaction ending ROLLBACK, with standard-conforming strings enabled.
It never reads real corpus files or calls a provider/database.

Focused tests cover shared semantic keys with distinct UUIDs, separate revisions,
primary and semantic duplicate identities, ambiguous release/source associations,
1024D shapes, invalid dimensions/booleans/strings/nonfinite values, missing/wrong
fingerprints, invalid states/locales/categories, missing provenance, token/position
bounds, body/hash/group tampering, complete ordered groups, private/draft/revoked/
unregistered source rejection and synthetic structured private-contact rejection
at the existing normalization boundary. Errors are fixed/redacted. Arbitrary
prose still needs editorial privacy/copyright review; no universal phone detector
or database publication authority is claimed.

Isolation helpers require numeric loopback, explicit owned test DB/project names,
nonprivileged port and ownership nonce. No DSN, default database, remote hostname,
extra password field, implicit secret loading or inherited connection environment.
Client environments select explicit allowlisted migration/indexer/runtime/anonymous/
authenticated test logins and reference only a project-matched temporary pgpass.
No password appears in source, repr, logs or command arguments.

The disposable-identity helper requires exact independent database/ownership and
host-endpoint attestations. It performs no I/O and cannot independently establish
their truth. The future runner must validate container identity/image/loopback
mapping before connecting, pgpass permissions/ownership, a protected database
marker on the same session before reset, and external-DB network denial. It must
scope cleanup to exact owned resource IDs. That runner is not implemented here.
Existing pytest socket denial is unchanged and remains active for the new tests.

## Actual offline verification

All commands below reused existing installations/caches. No sync, package/tool
installation, interpreter/model download, Docker daemon call, SQL parsing through
a database, provider request or hosted account access occurred.

Final focused command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_storage_contract.py -q
```

Full Python command uses the same environment and arguments without the focused
test path. TypeScript command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 UV_OFFLINE=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache npm test
```

| Command/check                       | Actual result                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused storage/isolation tests     | 72 passed in 2.95 s on the final revision                                                                                                         |
| Full pytest                         | 425 passed in 156.77 s; prior broader run: 421 passed before four added login-selection cases                                                     |
| Full Vitest                         | 479 passed / 16 files, 81.73 s; includes existing Python/TypeScript fingerprint parity                                                            |
| `npm run validate:cv`               | Pass; 17 sections; unchanged canonical CV content hash                                                                                            |
| `npm run validate:courses`          | Pass; 2 public/approved sources, 1 course                                                                                                         |
| `npm run validate:translations`     | Pass; all three reviewed locales                                                                                                                  |
| `npm run typecheck`                 | Pass; route types and strict TypeScript                                                                                                           |
| `npm run lint`                      | Pass; no warnings                                                                                                                                 |
| Storage model JSON Schema           | Draft 2020-12 schema definition check passes; no new public/shared schema version                                                                 |
| New Python AST/tokenize/tabnanny    | Pass for four Python files; no configured Python formatter/linter installed                                                                       |
| Offline lock check / `uv pip check` | Pass; 36 universal lock records, 34 compatible installed distributions                                                                            |
| `npm ls --depth=0`                  | Exit 0; six pre-existing optional/WASM entries reported extraneous; no cleanup/reinstall performed                                                |
| Protected files / dependency pins   | `git diff --exit-code HEAD --` protected paths passes; all existing contracts/code/manifest/content/translation/lock bytes unchanged              |
| SQL review                          | Manual/static inventory checks only. No PostgreSQL parser/formatter on PATH; SQL syntax, plans, migrations, CHECK/RLS semantics remain unverified |
| Formatting / whitespace             | Whole-repository Prettier check and git diff --check pass; final new-file whitespace/preservation review passes                                   |

Initial focused run: 17 passed, 44 fixture setup errors and one textual assertion
failure. The new validator incorrectly equated course group and member unit keys;
that assumption was removed without modifying existing contracts. The SQL text
check incorrectly prohibited procedural prerequisite `IF NOT EXISTS`; it now
checks drift-hiding CREATE TABLE IF NOT EXISTS specifically. Subsequent focused
runs passed (62, then 68, then 72 as coverage expanded). These failures were not
hidden or represented as passing acceptance runs.

Socket-denied read-only regeneration independently reproduced accepted hashes:

| Identity                                         | Unchanged value                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| Normalization newline-terminated output SHA-256  | `7af65d598e59b4e3dddae886018c00d70cb48afe471a1936ad387e108a8539a8` |
| Chunk artifact newline-terminated output SHA-256 | `ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8` |
| Automatically computed embedding fingerprint     | `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c` |

D08's exact decision row, five development-only findings, scope/restrictions and
**November 19, 2026 or M1-17, whichever occurs first** deadline remain unchanged.
No fresh remote dependency audit or advisory waiver is claimed. Existing locked
dependencies were not modified. Offline security evidence covers unchanged pins,
source filtering/privacy tests, no-secret environment construction/redacted errors
and absence of live DB/provider paths. This is not a claim of no new advisories.

No build/browser/PDF regeneration is required for this offline database increment;
those artifacts and application code are unchanged. No routine binary evidence,
raw vectors, owner source content, credentials or browser profiles are retained.

## H5 proposal, remaining verification and owner checkpoints

The [setup guide](../database-setup.md) contains the full reviewed proposal with
official sources, maintainers, licenses, platform/runtime compatibility,
permissions, costs and gaps. Existing approved tools suffice for Stage A. Prefer
local Supabase and the existing Docker installation after compatibility review,
project-scoped pinned CLI and immutable image digests. No new SDK/ORM/driver,
pgTAP, Testcontainers or database plugin is necessary for this stage.

CLI **2.121.0**, PostgreSQL **17.11**, pgvector **0.8.7** remain candidates only.
Release metadata was accessible, but tagged source/tree, GitHub release metadata
and checksum text requests failed with inaccessible/404/cache-miss results.
Exact platform artifact checksum, required image/helper closure, tags/platform
digests, bundled PG/vector versions, supported digest-pinning method, actual
Desktop/daemon compatibility, local resources and resolved security status remain
unverified. No binary/package/image bytes were downloaded; no pin is invented.

Local resource/download use applies; no hosted subscription or paid provider is
required. Docker license eligibility and actual RAM/disk needs remain to confirm.
Hosted Supabase is optional/later and separately authorized. Account creation,
billing, provider/privacy settings and real-corpus transmission are untouched.

Before Stage B, the owner must approve the resolved exact artifact/image set,
project installation scope and network downloads; Docker daemon inspection/start
and dedicated container/network/volume operations; local database/extension/role/
credential/marker provisioning; an independently attested migration/test runner;
and exact owned disposable reset/cleanup scope. Unexpected privilege, dependency,
paid-service or external-account requirements require renewed approval.

Mandatory real-DB evidence remains pending: fresh migration, actual extension/
CLI/image versions, restricted session access matrix, RLS/grants/role inheritance,
SQL constraints and vector storage behavior, transaction rollback, repeatability,
migration failure/history safety, query plans and production-target rejection.
Synthetic fixtures and static assertions do **not** satisfy those criteria.

M1-07 ingestion/publication and M1-08 retrieval RPC remain Not started. MVP/V1
checklists are unchanged. **M1-06 remains In progress. Stop after Stage A.**

Branch `main`; HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`. Nine Stage A
files are modified/untracked; none staged. No commit, push or deployment.

## Accepted Stage A — subsequent H5 corrections (D59)

Owner accepted the offline implementation and the independent H5 findings, then
explicitly authorized targeted offline corrections. The historical results and
initial tooling gaps above describe the initial Stage A run; the dedicated
[H5 report](M1-06-h5-readiness.md) supersedes its tooling findings and records fresh
verification. M1-06 remains In progress pending real isolated migration/RLS tests.

Migration 001 now checks structured provenance element types/nonblank references,
required contextual-group descriptor fields (including preprocessing fingerprint),
ordered key shapes and guarded array/integer operations using CASE. No new
required field or optional/null semantics were introduced. Migration 002,
fixture validator and seed are unchanged. SQL semantics remain unexecuted.

Database execution is now denied unconditionally. Environment and effective
host-state fixture checks reject ambiguous inherited settings and unowned or
nonloopback targets; actual independent attestation is not implemented. No
caller-supplied observation can enable SQL/reset. Focused regression coverage
expanded from 72 to 130 tests. See H5 report for final full-suite results and
mandatory real-DB cases. No Docker daemon, DB or provider was contacted.

Complete pending inventory now includes the original nine files listed above
plus `docs/verification/M1-06-h5-readiness.md`; none staged. D08 unchanged.
