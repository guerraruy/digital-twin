# M1-07 — Stage C0 Psycopg integration and membership remediation (D82)

**Current offline runtime follow-up (D83):** [Artifact inventory, security corrections,
build procedure and remaining gates](M1-07-runtime-readiness.md). No runtime artifacts were acquired
and no Docker/database operation occurred. Resource creation remains disabled;
compiled Linux runtime and derived-image authorization/receipt/credential handoff
are still prerequisites. The earlier D82/D81/D80 evidence below is preserved.

October 22, 2026. **Offline implementation delivered under D82; M1-07 In progress.**
Owner approves Psycopg architecture and project-local `psycopg[binary]==3.3.6`,
shared persistence orchestration, bounded membership remediation, offline tests and
an unbuilt derived-image definition. No Docker/PostgreSQL/SQL/provider execution,
real publication or image build occurred. Historical D81 findings follow unchanged.

## Dependency and artifact review

Official PyPI metadata and its official artifact hosts only were used for dependency
resolution/download. All new lock artifact URLs/SHA-256 values were compared with
version-specific PyPI JSON before installation. PyPI returned empty vulnerability
lists for the three resolved releases; this is not a complete bundled-library audit.

| Distribution / artifact                                    | SHA-256 / disposition                                                                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `psycopg-3.3.6-py3-none-any.whl`                           | `a1db9f7148b06a28606767efaca51fa6f9398c5c0a3810519be69d7000bdb631`; installed                                  |
| `psycopg_binary-3.3.6-cp314-cp314-macosx_10_15_x86_64.whl` | `b3f75dee0f9afafabe4edc52c4842f1e1878ed2069bd05b22d6fe961e97e4dba`; installed                                  |
| Linux/amd64 CPython 3.14 binary wheel                      | `31cd942c23f613276b81a6e6598cefa12960058b0f46e1e874b540c793f6aca5`; metadata verified, not downloaded/executed |
| `tzdata-2026.5-py2.py3-none-any.whl`                       | `b683bd1b6659ddcd810ff02ad09ba821d4bf1065072805063eb35c49617905ac`; Windows-only marker, not installed         |

The expected Windows-only `tzdata` dependency was identified from Psycopg metadata
before resolution. No unexpected package or unrelated locked package changed.
Lockfile has 39 packages instead of 36: Psycopg 3.3.6, binary 3.3.6 and conditional
tzdata 2026.5; only the root project dependency declaration otherwise changes.
All existing package records (versions, sources and artifacts) compare equal.
Conditional tzdata declares Apache-2.0 in its official metadata.
Psycopg/binary are LGPL-3.0-only. Redistribution/third-party notices, bundled library
maintenance/advisories and hosted production use require separate review.

Actual project-local import reports **Psycopg 3.3.6, binary implementation,
libpq 180006**. It opens no connection. No global/system interpreter change, ORM,
pool, pgvector client, SDK or formatter installation. Commands used existing uv:

```sh
env UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv lock --project services/knowledge --default-index https://pypi.org/simple
env UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv sync --locked --project services/knowledge --no-build --no-install-project --default-index https://pypi.org/simple
env UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv sync --locked --offline --project services/knowledge
```

The dependency-only sync unexpectedly removed the editable local project registration;
the final offline sync rebuilt/reinstalled only that local project using existing
approved build tooling. It restored normal imports; existing distributions were not
upgraded. An initial metadata-check script assumed every distribution had an sdist;
it stopped on the binary distribution, then the corrected check verified all
available new artifacts before installation.

## Adapter, orchestration and transaction contract

`postgres_store.py` implements the actual `CorpusStore` operations through an
explicitly supplied idle autocommit Psycopg connection. It does not discover a DB,
load secrets or create a connection on import/construction. Its context manager
closes the persistent connection. All operations use fixed statements and bound
values, native UUID values and `Jsonb`; no caller supplies SQL/identifiers/roles.
JSON null uses `Jsonb(None)`, distinct from a `None` SQL NULL parameter. Existing
canonical manifest/chunk identity strings are passed unchanged to the publisher.

Vectors require exactly 1024 finite numeric values, excluding bool/string values,
NaN/infinity and float32 overflow. They are explicitly rounded to float32 and sent
as a bound textual value with a fixed `extensions.vector` cast. Read-back checks
float32 equivalence. No assumption is made that fresh embeddings equal old vectors.
Existing document/chunk identities are compared; published evidence is never updated.
Rows are read from PostgreSQL and validated using the unchanged Stage A relational
completeness logic. The memory store is reused as a validation snapshot only, not as
persistence evidence or a substitute SQL backend.

`index_corpus` is the shared business flow; `rehearse_index` retains its concrete
memory/fake-provider restriction and delegates to it. Ordinary CLI/npm behavior is
unchanged and remains default-deny. There is no production/hosted connection mode.
The lower-level supplied connection/provider are capabilities constructed only by
a separately authorized caller; arbitrary Python execution is not a sandbox.

Transaction sequence:

1. Source-state synchronization commits independently, including removals/revocations.
2. Normalization/chunking/snapshots, request budgets and fake/provider validation finish
   before opening the evidence transaction.
3. A new durable `indexing` marker is created. Repeat ready releases revalidate exact
   evidence and retain stored vector/citation UUIDs without another embedding call.
4. Recheck snapshots and synchronize current source state before evidence persistence.
   The adapter refuses source sync inside an active preparation; a savepoint is not
   misrepresented as an independent commit.
5. One native transaction persists new revisions/chunks/membership, validates actual
   read-back, rechecks the source snapshot and calls the approved transition function.
   Ready status and evidence commit together. A confirmed earlier failure rolls back
   evidence; failure status and current source sync occur outside that rollback.
6. Prior ready releases are retained. Failed/indexing identities are not automatically
   reopened. No incremental cache, distributed writer coordination or retention work.

Operational/Interface failure during COMMIT yields `CommitOutcomeUnknown`, with the
release identity when known. The store becomes unusable and the orchestration performs
no automatic write retry, source sync or failed transition. Fresh authorized access
must reconcile outcome; seeing an indexing row alone is not proof the old transaction
has ended. A source-sync COMMIT before preparation may have no release identity yet.
Other adapter failures expose fixed diagnostics and sanitized SQLSTATE, not native
messages/parameters. Local files and DB transactions remain non-atomic; M2 concurrency
and comprehensive crash recovery are not claimed.

## Membership security and recovery

`publisher_membership.py` owns the sole temporary grant path. The existing SQL
migration is unchanged. The fixed admin inspector verifies effective absence and,
after grant, exactly one non-inherited, SET-only membership without ADMIN option.
The recipient remains `digital_twin_test_migrator`; the owner cannot independently
provide a publisher-membership path. Legacy SQL cases precede every temporary grant.

A private 0600 checksum-protected `publisher.json` sidecar binds intent/generation,
container ID and the immutable creation-intent digest. Exclusive receipt locking,
fsync/atomic replacement and private owned directories are reused. It records intent
before GRANT, verifies membership, scopes setup, attempts REVOKE for normal/expected/
unexpected/timeout/interrupted paths and verifies absence independently. Expected
migration failure and normal migration application now use separate grant scopes.
All 60 acceptance definitions and expected SQLSTATE values remain unchanged.

Revocation is still attempted if a journal update fails. Unverified revocation,
failed post-revocation inspection or failed durable acknowledgement produces a typed
cleanup error and retains fixed primary/cleanup failure categories. It clears the
active-journal exemption so subsequent authorized SQL phases also stop. The current
private authorization directory is scanned for unresolved/pending owned journals;
new executions cannot silently adopt them. No native error or secret is journaled.

Abrupt termination cannot be handled by finally alone. Intent/granted/pending states
remain blockers. Existing separately scoped exact-resource cleanup is preserved;
after it verifies container and volume removal, recovery records `disposed`, never
pretends SQL revocation was observed. If existing cleanup cannot handle a still-running
resource or damaged journal, stop for separately reviewed recovery authorization;
no stop/force/prune power was added. Same-UID/Docker administrators remain trusted
boundaries. No real privilege or recovery operation was tested in this stage.

## Container-local integration and image gate

`database_connection.py` provides only a fixed container-local constructor: Linux
amd64, CPython 3.14.5, UID 39431, `127.0.0.1:5432`, restricted indexer login, private
indexer-only passfile, bounded timeouts, identity/nonce/version checks and fixed
SET ROLE. No DSN, password argument, host address or role input. The private expiring
container authorization must match the approved runtime plan. The integration runner
rechecks authorization at SQL/commit boundaries. Ordinary environment variables
cannot enable it; authorization/configuration rejection occurs before connecting.
Connection context exit preserves uncertain-COMMIT exceptions and closes the session.

`publication_integration.py` uses the same indexer with only fixed synthetic fixture
inputs and deterministic fake embeddings. Its prepared suite covers read-back,
idempotency, changed revisions, bounded test-only vector lookup, persistence and
pre-readiness failures, revocation and preservation of prior ready rows. This is
not an M1-08 retrieval RPC. Fake-connection tests exercise that same entry; real
PostgreSQL execution is still mandatory.

The derived Dockerfile uses the exact accepted pgvector base digest and only copies
local runtime/application/fixture artifacts; it contains no download/install step.
It creates a dedicated non-root UID/group and immutable application paths while
retaining PostgreSQL's entrypoint. No build was attempted. The runtime archive must
contain reviewed Linux CPython 3.14.5, locked non-editable dependencies/application,
required shared libraries and the existing approved tokenizer at the path expected
by the unchanged tokenizer implementation. No Linux runtime artifact is selected,
downloaded or approved yet, so the definition cannot currently be built reproducibly.
The accompanying artifact plan explicitly has null hashes/result digest and
`owner_approved: false`; no unpinned download fills those gaps.

Separate approval must identify exact runtime sources/artifacts/hashes/licenses,
artifact assembly and build procedure, application/fixture archives, native-library
security, runner filesystem/secret isolation, resource ownership, final image digest
and independent runtime attestation. The final digest is held in the external plan,
not embedded into its own image bytes. The runner must be unable to read admin
secrets or PostgreSQL data files; these properties require real OS-level checks.

The future Stage C source binding now covers 36 fixed files: migrations separately,
SQL/seed suites, synthetic sources, release fixture/schema, adapter/orchestration,
provider/fingerprint/chunk/normalization contracts, role/membership/ownership/network
code, dependency locks and image definition/plan. The old M1-06 path is unchanged.
**Stage C's main execution entry explicitly refuses resource creation**, even if an
operator edits the plan: derived-image receipt/authorization and credential handoff
must be completed under exact image approval. This is intentional; the base-image
SQL-only runner cannot report end-to-end indexing success. Cleanup-only remains gated
and available for its accepted resource type.

## Verification

| Fresh check                                     | Result                                                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Focused final C0 adapter/integration/membership | **44 passed**, 76.95 s                                                                                                 |
| Stage A/B plus initial C0 focused               | **170 passed**, 263.90 s; before four additional adapter tests and final journal-write failure test                    |
| Final full Python suite                         | **997 passed**, 458.36 s; 953 pre-C0 + 44 new cases                                                                    |
| Final membership failure-path focus             | **15 passed**, 2.21 s; subset of the above                                                                             |
| Full Vitest                                     | **479 passed / 16 files**, 98.82 s                                                                                     |
| TypeScript typecheck / ESLint                   | Passed, zero lint warnings                                                                                             |
| CV / source / translation validators            | Passed: 17 CV sections, two approved sources/one course, all three reviewed locales                                    |
| Release schema / deterministic fixture          | Exact schema parity and JSON Schema fixture validation passed                                                          |
| Normalization/chunking/embedding fingerprint    | Regressions and local corpus parity pass in full Python/Vitest; upstream artifacts/fingerprint unchanged               |
| Python syntax / tokenization / indentation      | Ten changed/new Python files passed AST/tokenize/tabnanny; manual style reviewed                                       |
| Python formatter                                | Existing approved formatter remains unavailable; none installed and no autoformat success claimed                      |
| uv lock consistency                             | Offline check passes, 39 locked packages; all previous package records unchanged                                       |
| npm installed graph                             | Exit 0; direct pins match; same six previously documented optional extraneous platform entries                         |
| Configured Prettier / whitespace                | Repository check and final documentation checks passed; `git diff --check` passed                                      |
| Security/preservation                           | Protected hashes, D08 exact row, historical D81 report and unrelated plan/checklist content preserved; Git index empty |

Representative commands (existing tools; no Docker/SQL/provider operations):

```sh
env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_postgres_store.py services/knowledge/tests/test_publisher_membership.py -q
env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml -q
fnm exec --using=22.23.3 npm test
fnm exec --using=22.23.3 npm run typecheck
fnm exec --using=22.23.3 npm run lint
fnm exec --using=22.23.3 npm run validate:cv
fnm exec --using=22.23.3 npm run validate:courses
fnm exec --using=22.23.3 npm run validate:translations
fnm exec --using=22.23.3 npm run format:check
env UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv lock --check --offline --project services/knowledge
fnm exec --using=22.23.3 npm ls --all --offline --ignore-scripts --json
git diff --check
```

The initial development run had 63 passing and six failing focused tests: two new
fault/rejection assertions needed the correct redacted API expectation/COMMIT phase,
and four legacy setup tests needed adaptation to the new structured membership scope.
No SQL acceptance expectation was weakened. Those were corrected before the focused
170-case success. A first full run passed 996 cases, but security review then required
explicit revocation despite journal-write failure and removal of the active-journal
exemption after unresolved cleanup. A new failure test and the final full 997-case
run cover that final implementation. Earlier counts are not substituted for final
verification. Both full runs' commands deny sockets through the existing autouse
fixture; Docker tests prohibit actual Process construction and use deterministic fakes.

The historical whole-plan Prettier warning was independently present in committed
HEAD and the starting plan (242-line formatting diffs, historical table alignment).
The configured ignore policy is unchanged. Removing only D82 additions/status wording
restores the exact starting plan SHA-256; no historical section was reformatted.
D81's complete historical report suffix compares byte-identically with the start
baseline. No new general dependency audit, binary vulnerability scan or live RLS
claim is made.
Mocks/fake connections do not prove PostgreSQL parsing, float32 storage, transactions,
RLS or grants. No SQL acceptance case was executed; PostgreSQL/pgvector versions
were not freshly observed. Historical M1-06 evidence and D78–D81 remain historical.

## Remaining approval boundaries and Git

Offline adapter/remediation is ready for review. Stage C execution is **not ready**:
reviewed runtime artifacts, exact derived image build/digest, matching lifecycle/
receipt/credential handoff and fresh H5 permission/preflight remain required.
Stage D additionally requires real-corpus processing/privacy/retention, account quota,
request/expense limits, approved target and actual release publication authority.
No Voyage or hosted Supabase access, real corpus transmission or deployment occurred.
D08's five findings and November 19, 2026 or M1-17 deadline remain unchanged.

This increment changes ten existing pending/tracked files: the plan, three indexing
reports/guides, pyproject/uv.lock, shared indexer, publication harness/tests and SQL
suite setup. It adds eight files: four Python modules (adapter, connection gate,
synthetic integration and membership journal), two focused test modules and the
Dockerfile/runtime plan. Historical Stage A/B files remain pending from earlier
increments; they are not new C0 changes.

Complete pending inventory: **35 paths, seven modified tracked files and 28 untracked
files**, nothing staged:

```text
 M IMPLEMENTATION_PLAN.md
 M package.json
 M services/knowledge/pyproject.toml
 M services/knowledge/src/knowledge/database_harness.py
 M services/knowledge/src/knowledge/database_ownership.py
 M services/knowledge/tests/test_storage_contract.py
 M services/knowledge/uv.lock
?? contracts/corpus-release.schema.json
?? docs/indexing-setup.md
?? docs/verification/M1-07-stage-a.md
?? docs/verification/M1-07-stage-b.md
?? docs/verification/M1-07-stage-c.md
?? docs/verification/M1-07-stage-c0.md
?? scripts/rag-index.mjs
?? services/knowledge/docker/stage-c-runtime.json
?? services/knowledge/docker/stage-c.Dockerfile
?? services/knowledge/src/knowledge/corpus_preparation.py
?? services/knowledge/src/knowledge/corpus_store.py
?? services/knowledge/src/knowledge/database_connection.py
?? services/knowledge/src/knowledge/fake_embeddings.py
?? services/knowledge/src/knowledge/index_cli.py
?? services/knowledge/src/knowledge/indexer.py
?? services/knowledge/src/knowledge/postgres_store.py
?? services/knowledge/src/knowledge/publication_contract.py
?? services/knowledge/src/knowledge/publication_harness.py
?? services/knowledge/src/knowledge/publication_integration.py
?? services/knowledge/src/knowledge/publisher_membership.py
?? services/knowledge/src/knowledge/releases.py
?? services/knowledge/tests/test_indexer.py
?? services/knowledge/tests/test_postgres_store.py
?? services/knowledge/tests/test_publication.py
?? services/knowledge/tests/test_publisher_membership.py
?? supabase/migrations/20261022000100_corpus_publication.sql
?? supabase/tests/publication_cases.py
?? tests/fixtures/releases/manifest-v1.json
```

Branch `main`, HEAD
`b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; no staging/commit/push/deploy.

---

# M1-07 — Stage C0 transport feasibility gate

October 22, 2026. **Stopped at the feasibility gate under D81. M1-07 In progress.**
Owner accepts D80 and authorizes bounded offline integration/security remediation,
conditional on finding an approved executable parameterized database transport.
No adapter or security remediation was implemented after this gate failed.

## Findings

Reviewed repository instructions, relevant specification Sections 8–9, the task and
D78–D80 decisions, Stage A/B/C evidence and operator guide, accepted M1-06 evidence,
the three unchanged migrations and relevant indexer/store/CLI, publication arguments,
SQL cases and guarded transport/ownership/recovery code. Existing tools and Skills
were assessed; no applicable Skill or connected database plugin supplies the missing
project Python transport. No connector activation, dependency installation, credential
inspection, Docker/PostgreSQL contact or SQL execution occurred.

| Existing mechanism                                       | Finding                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Python manifest/lock and installed distribution metadata | No Psycopg, asyncpg, pg8000 or SQLAlchemy driver declared or installed                                                                |
| Node manifest/lock and repository transport search       | No approved PostgreSQL driver for the Python offline indexer; TypeScript is not a substitute indexer                                  |
| Host executable lookup                                   | `psql` and `pg_config` not found on the current PATH; no executables installed or downloaded                                          |
| `Harness.sql`                                            | Restricted fixed-suite API taking complete SQL text; starts a separate container-local `psql --file=-` invocation per call            |
| Existing transactions                                    | SQL scripts can contain BEGIN/COMMIT, but connections are not retained between `CorpusStore` operations                               |
| Existing codecs                                          | Storage serializers and canonical transition arguments exist; no parameter-binding/execution API or persistent result protocol exists |
| `CorpusStore` / orchestration                            | Protocol plus memory double only; `rehearse_index` still intentionally rejects other stores                                           |

The existing harness protects identities, private pgpass, SQLSTATE-only diagnostics
and resource isolation. Those protections do not turn its SQL-text API into an
approved parameterized production connection. Reusing fixture literal interpolation
or issuing BEGIN and later writes through different psql invocations would not meet
the adapter requirements. No fake connection/interface is presented as an executable
PostgreSQL adapter.

The feasibility failure is about the **existing reviewed transport**, not a claim
that PostgreSQL's tools lack parameter support. PostgreSQL 17 documents psql's
[`\bind`](https://www.postgresql.org/docs/17/app-psql.html#APP-PSQL-META-COMMAND-BIND)
for supplying values separately to placeholders. Its documentation also describes
script input and output behavior. A new persistent parameterized transport around
that executable is technically a candidate; none has been implemented, reviewed or
verified here. It requires an explicit bounded transport-design decision before
building on it, as requested by the owner.

## Minimum transport decision required

Prefer reviewing a **dedicated container-local persistent psql transport** first
for synthetic Stage C, using the already approved PostgreSQL 17.11 image target.
This adds no package and preserves network mode none. This is a proposal, not a
claim of executable support already in the repository:

- Expose only fixed five-table operations and the reviewed publication function;
  keep SQL templates static and values in actual `\bind` parameters. Never expose
  a general SQL/role/endpoint argument through the CLI or harness configuration.
- Use a strictly validated encoding for psql parameter input, with explicit null,
  UTF-8, JSONB, UUID and finite 1024D vector handling. Arbitrary values must never
  become psql meta-commands or SQL source. Encoding alone is not parameter binding.
- Preserve one authenticated container-local psql session for a preparation
  transaction, including read-back and controlled publication. Commit/rollback and
  error/output framing must be explicit and bounded. Source revocation commits
  independently; a lost/ambiguous connection must fail closed without blind retry.
- Retain identity guards, fixed role, private container pgpass, no secret argv/logs,
  clean environment, no shell and authorization/ownership/network checks at every
  relevant boundary. Define cancellation/expiry/abrupt-exit behavior for a persistent
  child process; existing one-shot guards cannot be assumed sufficient unchanged.
- Implement it separately from the legacy fixture API. Extend Stage C hashes to the
  transport, adapter, synthetic fixtures, orchestration and tests. Preserve the
  M1-06 standalone runner and all accepted migrations.

**Exact requested additional approval:** authorize offline design/implementation of
this dedicated, fixed-operation persistent psql transport, its typed parameter and
result protocol, lifecycle/authorization guards and fake-process tests, then the
already scoped `CorpusStore` integration and membership remediation. This authorizes
no Docker/psql execution, dependency, endpoint, resource or operational permission.
If the transport design proves inadequate, stop again before adding a driver or
weakening isolation. Stage C would still require a fresh independent preflight and
execution approval for the final reviewed source hashes.

Tool assessment and alternatives:

| Tool / category / official source                                                                                                    | Scope, trust, permissions, compatibility, cost                                                                                                                                                                                                                                                                                                                                                | Recommendation / approval                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing Python 3.14.5, uv, pytest and Node/Prettier                                                                                 | Existing approved project environment; local read/tests only, no new credentials/expense. Prior publisher/tooling reviews remain applicable.                                                                                                                                                                                                                                                  | Strongly recommended reuse for this feasibility/documentation check.                                                                                                                                                               |
| PGDG psql from the approved cached image target                                                                                      | PostgreSQL license; existing fixed-suite use approved. New persistent protocol requires parser/framing/timeout/security review; no host port, account, package or provider cost needed. Actual binary/cache not inspected this turn.                                                                                                                                                          | Recommended transport-design review; not an existing indexer connector. Approval above required.                                                                                                                                   |
| [Psycopg 3.3.6](https://pypi.org/project/psycopg/3.3.6/) with [psycopg-binary 3.3.6](https://pypi.org/project/psycopg-binary/3.3.6/) | Psycopg Team/Daniele Varrazzo; LGPL-3.0-only. Published Python >=3.10 and CPython 3.14 macOS/amd64 Linux wheels. Offers maintained parameter binding/transactions/JSON adaptation. Bundled client-library patching and license obligations need review; package artifacts and complete dependency closure must be locked and verified. No software fee; installation downloads need approval. | Optional later driver alternative, uninstalled/unapproved. No ORM/pool/pgvector package proposed. Host installation alone cannot reach a network-none container with no ports: execution placement/transport must be approved too. |

Psycopg's official [parameter documentation](https://www.psycopg.org/psycopg3/docs/basic/params.html)
supports separating SQL from values; it is not proof of this project's integration.
The current docs identify themselves as development documentation, while the
candidate package pin above is the published 3.3.6 release. No package assets were
downloaded or executed, and no vulnerability-free or installation-success claim is
made. A driver alternative would require separate approval of the exact packages,
resolved dependency/artifact hashes, project-only install and execution placement.

## Deferred implementation and security work

No adapter, transaction code, indexer refactor, membership cleanup, new bindings or
tests were added. The required normal/exception/timeout/revoke-verification and
durable recovery remediation remains pending, including reporting unresolved
membership rather than claiming successful cleanup. The reviewed failure gap
remains open; no migration was weakened to avoid it. The eight existing Stage C
source bindings and three migration bindings are unchanged and do not yet cover an
indexer integration. Ordinary npm/Python CLI remains prepare/rehearse-only.

If transport approval is granted, the remaining C0 work still includes immutable
read-back/idempotency and transaction/failure tests, source synchronization outside
rollback, synthetic orchestration, membership exception safety and recovery
metadata, expanded integrity bindings and the requested full offline regression
matrix. None of that evidence is replaced by this feasibility review.

Stage C is **not ready**. Stage D privacy/retention, real-corpus transmission,
Voyage quota/expense, target and real-publication approvals remain closed. Hosted
Supabase compatibility/connectivity remains separately gated. No real database or
provider result, release record or publication is claimed.

## Verification and formatting provenance

Only documentation changed. Full Python/Vitest/type/lint/content suites were not
rerun after the explicit feasibility stop; historical D79 counts remain historical.
Fresh focused offline publication regression: **47 passed in 3.65 seconds**.
Command: `env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_publication.py -q`.
Autouse tests prohibit Docker process discovery and socket connections. Fake
authorization files are test inputs only; no operational permission was issued.
All three migration SHA-256 values match D79/D80; no migration content changed.

For the plan warning, the existing `.prettierignore` explicitly preserves formatting
of supplied governance documents including `IMPLEMENTATION_PLAN.md`. Independently
formatted copies were compared **without modifying the originals**, using the
installed pinned Node/Prettier with `--stdin-filepath IMPLEMENTATION_PLAN.md
--ignore-path /dev/null`. Both committed HEAD and the C0 starting plan differ from
Prettier output, each producing a 242-line unified formatting diff beginning at
the historical tooling table around line 56. The warning therefore predates C0.
Current changes do not reformat those tables or historical decisions. Final checks
compare the unchanged portions of the plan before/after, and check new prose apart
from the intentionally ignored whole file.

## Git and exact inventory

Branch `main`; HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; index empty.
This turn changes the plan, operator guide, adds a current-status cross-reference
to the Stage C report, and creates this report. Historical D80 findings remain.
All source/migration/schema/fixture/lock/content bytes are unchanged this turn.
D08's exact five development-only findings and November 19, 2026 or M1-17 deadline
remain unchanged. No stage/commit/push/deploy and no external execution.

Configured Prettier and `git diff --check` pass. The new D81 prose separately
matches installed Prettier output. Removing only D81 additions/status wording
restores the exact starting plan, proving no unrelated formatting/content change.
A SHA-256 baseline comparison confirms only the three existing documents changed,
plus this new report.

Complete final pending inventory: **25 paths (five modified tracked files, twenty
untracked files)**, including unchanged earlier work:

```text
 M IMPLEMENTATION_PLAN.md
 M package.json
 M services/knowledge/src/knowledge/database_harness.py
 M services/knowledge/src/knowledge/database_ownership.py
 M services/knowledge/tests/test_storage_contract.py
?? contracts/corpus-release.schema.json
?? docs/indexing-setup.md
?? docs/verification/M1-07-stage-a.md
?? docs/verification/M1-07-stage-b.md
?? docs/verification/M1-07-stage-c.md
?? docs/verification/M1-07-stage-c0.md
?? scripts/rag-index.mjs
?? services/knowledge/src/knowledge/corpus_preparation.py
?? services/knowledge/src/knowledge/corpus_store.py
?? services/knowledge/src/knowledge/fake_embeddings.py
?? services/knowledge/src/knowledge/index_cli.py
?? services/knowledge/src/knowledge/indexer.py
?? services/knowledge/src/knowledge/publication_contract.py
?? services/knowledge/src/knowledge/publication_harness.py
?? services/knowledge/src/knowledge/releases.py
?? services/knowledge/tests/test_indexer.py
?? services/knowledge/tests/test_publication.py
?? supabase/migrations/20261022000100_corpus_publication.sql
?? supabase/tests/publication_cases.py
?? tests/fixtures/releases/manifest-v1.json
```
