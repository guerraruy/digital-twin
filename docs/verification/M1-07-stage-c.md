# M1-07 — Qualified vector lookup and completed synthetic acceptance (D94)

October 23, 2026. **Stage C local synthetic acceptance completed.** All required
checks in the single newly authorized run passed, including real PostgresCorpusStore
indexing, vector lookup, revision coexistence and the three previously pending
adapter failure scenarios. Cleanup is independently verified. **M1-07 remains
In progress:** the approved real CV/course corpus has not been embedded or published.

The owner accepted D93 and authorized a minimal test-only operator correction,
focused offline verification and one conditional fresh localhost synthetic run.
D94 records that bounded follow-up. Existing approved tools sufficed; no new
infrastructure, runtime, dependency, privilege, migration or identity change.
All earlier failure reports and decisions below remain historical evidence.

## Exact SQL correction and operator verification

The shared bounded test lookup now uses:

```sql
order by c.embedding OPERATOR(extensions.<->) %s::extensions.vector, c.id limit 3
```

The stored left operand remains `extensions.vector(1024)`; the bound right operand
remains validated finite float32 vector text with 1024 dimensions and a fixed
`extensions.vector` cast. L2 distance, release/fingerprint/approval filters,
limit and deterministic UUID tie-break remain unchanged. The same constant serves
the positive lookup and both wrong-release/wrong-fingerprint negative lookups;
review found no other unqualified test vector operator in the relevant code.
No indexer business logic, SQL migration, grant or search path was changed.

The official [pgvector v0.8.7 operator definition](https://github.com/pgvector/pgvector/blob/v0.8.7/sql/vector.sql)
assigns `<->(vector, vector)` to `l2_distance`. The live smoke independently
confirmed vector 0.8.7 in schema `extensions`, the exact vector/vector operator,
its double-precision result and `extensions.l2_distance` implementation. It also
checked the restricted session/current role and unchanged effective search path
(`public`, with implicit pg_catalog), then measured **5** between synthetic
`[0,0,0]` and `[3,4,0]`. The smoke's small operands test the generic operator;
the actual indexer/read-back/lookup separately verify the 1024-dimensional contract.

## Early smoke placement and isolation

`VECTOR_SMOKE` is a fixed read-only test statement inside explicit `BEGIN` /
`SET LOCAL ROLE digital_twin_indexer` / `ROLLBACK`, with no grants, DDL, inserts
or search-path changes. `LocalHarness.apply_migration` invokes it once at each
reviewed boundary, rejecting any result other than `t`:

1. Immediately after migration two grants the existing indexer schema/type access,
   before the bulk legacy security tests: **passed at invocation 18**.
2. After migration three, before the 60 publication definitions:
   **passed at invocation 228**.

This ordering preserves the original legacy suite, which must begin with an
empty schema and exercise injected migration rollback before applying its two
migrations. Applying all three before that suite would invalidate its acceptance
assumptions. The smoke therefore runs at the earliest valid existing restricted
permission boundary and repeats after the third migration. No extra database,
privilege, migration rewrite or legacy-test bypass was introduced. A focused test
verifies the third migration's membership recursion does not duplicate the smoke.
The M1-06 network-none harness and its accepted behavior are unchanged.

## Fresh offline verification

| Check                                                                          | Actual outcome              |
| ------------------------------------------------------------------------------ | --------------------------- |
| Final focused adapter/local/publication/membership suite                       | **272 passed**, 86.06 s     |
| Initial focused pass before final recursion regression                         | 271 passed, 96.86 s         |
| Qualified lookup, known L2 fixture, smoke boundary/fail-closed/recursion tests | Passed in final focused run |
| Configured Prettier                                                            | Passed                      |
| Python AST/tokenization/tabnanny for four changed Python files                 | Passed                      |
| `git diff --check`                                                             | Passed                      |
| Protected implementation, content, dependencies, migrations and D08            | Unchanged                   |

Command: existing `.venv/bin/python -B -m pytest -c
services/knowledge/pyproject.toml` on `test_postgres_store.py`,
`test_local_database.py`, `test_publication.py`, `test_publisher_membership.py`,
with existing offline socket denial and unapproved plugin autoloading disabled.
No new formatter/tool was installed. This turn used the authorized focused scope;
D93's full 1,198 Python / 479 TypeScript results remain historical, not fresh claims.
No TypeScript or dependency files changed. Focused mocks did not substitute for
real PostgreSQL acceptance below.

## Fresh preflight and actual execution

One run: **2026-10-23 10:18:47.187401–10:30:21.423807 UTC**. Preflight verified
`main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`, local `desktop-linux`
Desktop Unix endpoint/daemon, Engine **29.8.0**, exact cached Linux/amd64 image,
port 55473 available, no unresolved owned resource/membership state, and all
**54 frozen source/test bindings plus three accepted migration hashes**.
Four retained local execution receipts were resolved. No image download/build,
port substitution, daemon configuration change or revoked-authority reuse.

Image:
`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`.

Fresh private expiring authorization and durable creation intent preceded resources.
Actual private NAT bridge, immutable resource ownership, nonprivileged container,
IPv4-only **127.0.0.1:55473 → 5432**, independent listener, credential permissions,
SCRAM-only bootstrap and disposable identity checks passed. The Mac Psycopg
connection used explicit `require_auth=scram-sha-256` and only restricted indexer
credentials. Only synthetic fixtures and deterministic fake embeddings were used.
Actual versions: **PostgreSQL 17.11**, **pgvector 0.8.7**.

| Live evidence                                                         | Actual outcome                              |
| --------------------------------------------------------------------- | ------------------------------------------- |
| Three accepted migrations                                             | Applied in approved order, unchanged        |
| Early/post-publication operator smoke                                 | **2 passed**, both transactions rolled back |
| Original M1-06 SQL invocations                                        | **208 passed**                              |
| Legacy wrapper count including its early smoke                        | **209 completed invocations**               |
| Publication definitions                                               | **60 passed, 0 failed, 0 skipped**          |
| Restricted caller probes                                              | **5 passed**                                |
| Publication wrapper including legacy work and both smokes             | **423 completed invocations**               |
| Publication/setup work beyond original legacy suite, excluding smokes | **213 completed invocations**               |
| Entire harness including bootstrap/final membership check             | **430 attempted / 430 completed**           |
| Expected SQLSTATE assertions                                          | **210 completed**                           |
| Actual Psycopg cursor execute calls                                   | **243**                                     |
| Mandatory live failures / retries                                     | **0 / 0**                                   |

Counts are harness invocations, not individual SQL statements. Wrapper counts
include nested work and must not be added twice. Actual restricted-login/RLS,
FORCE RLS, direct status-write denial, SECURITY DEFINER restrictions, immutable
published-evidence restrictions, permission denials, transaction rollback,
committed revocation and previous-ready checks all passed against PostgreSQL.

## Completed real indexer scenarios

The existing `exercise_synthetic_indexer` executed the shared Python orchestration
through real PostgresCorpusStore; SQL fixture tests did not stand in for indexing.

| Scenario                                                  | Actual result                                                                                                        |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| First indexing of a new synthetic CV revision plus course | New document/chunk evidence and exact membership persisted; ready transition committed                               |
| Read-back                                                 | JSONB/provenance/chunk/group metadata, vector(1024), float32 round-trip and coverage validations passed              |
| Bounded positive vector lookup                            | Returned only citation IDs belonging to the prepared release                                                         |
| Wrong-release / wrong-fingerprint lookups                 | Both returned zero rows                                                                                              |
| Repeated identical indexing                               | Same ready release resolved, `reused_ready=True`, zero embedding requests; existing evidence retained                |
| Changed CV revision                                       | Distinct ready release created; original release completeness still validated                                        |
| Injected persistence failure                              | Actual new chunk write followed by failure; new revision rolled back; attempt failed; prior ready releases preserved |
| Injected failure before readiness                         | Preparation rolled back; no partial ready release; attempt failed; prior ready releases preserved                    |
| Approval revoked after completeness check                 | Snapshot recheck prevented readiness; preparation rolled back; attempt failed; prior ready releases preserved        |

All three injected failures were expected test conditions and their assertions
passed. The checks found no newly inserted CV revision remaining after each failed
attempt and confirmed both earlier synthetic ready releases stayed ready. Published
vector/citation evidence remains protected by the append-only restricted-role
rules exercised in the SQL suite; revocation continues to override retrieval
eligibility even while historical ready rows are retained.

Returned synthetic release identities:

- Initial: `4ae3946bf653cd2abd5bd7cfa230dc0b3eb17cb2bfaddc721299c593fafde335`.
- Changed revision: `4b263d0f989dcf4e6e2f75de215eb571ba3150a92588efe44c840b7d628eafb5`.
- Nine first-release citation UUIDs were collected; `repeated=True`,
  `injected_failures=3`, `synthetic=True`, `real_corpus_published=False`.

These disposable records were removed during cleanup. No production release,
real corpus vectors, retrieval RPC or hosted compatibility is implied.

## Independently verified cleanup and retained evidence

Both temporary publisher membership scopes verified `absent → set-only → absent`
with explicit revoke and independent post-revoke queries; the runner's final
membership query also returned `absent`. The durable journal is `disposed`,
generation 9, with no cleanup error, after receipt-bound database resource removal.
The host indexer passfile is absent, no pending membership write remains, and the
fresh execution authorization is revoked. No successful-cleanup claim relies
only on a finally block.

Independent final context/daemon/resource/port checks confirmed all receipt
resources `removed`, no labelled project resources and port 55473 free.
Preflight/final complete inventory sets match exactly: **zero containers,
zero volumes, three pre-existing networks and five cached images**. Both approved
Bookworm/Trixie images and all unrelated resources are unchanged. No broad prune.
All source/test integrity bindings remained frozen throughout execution.

Private evidence directory: `/private/tmp/digital-twin-m1-07-d94-dh1_oiuh` (0700;
files 0600), containing before/frozen hashes, focused logs/exit status, fresh
preflight, single-attempt record, sanitized execution results, ownership/membership
receipts, revoked authorization and final independent inventory. No credentials
or native sensitive diagnostics are reproduced in this report.

## Completion boundary and exact changes

**Stage C local synthetic acceptance is complete under the latest one-run owner
authorization.** This report proves one fresh disposable build; it does not invent
a second build or rewrite historical attempts. The remaining M1-07 acceptance is
separately authorized actual approved-corpus Voyage processing, privacy/expense
approval and the first real queryable ready corpus publication. No Stage D or
hosted operation started. M1-07 remains **In progress**, not Done.

Changed this turn: `services/knowledge/src/knowledge/publication_integration.py`,
`services/knowledge/src/knowledge/local_harness.py`,
`services/knowledge/tests/test_postgres_store.py`,
`services/knowledge/tests/test_local_database.py`, `IMPLEMENTATION_PLAN.md`, and
this report. No paths added/removed. Git `main`, HEAD
`b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; total **52 pending files: seven
tracked modifications and 45 untracked files** (47 ordinary grouped status
entries). Nothing staged, committed, pushed or deployed.

Technical specification, migrations, default Python 3.14.5/Psycopg 3.3.6,
dependency locks, canonical content/source approvals, indexer business logic,
PostgresCorpusStore and the active historical embedding fingerprint
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`
remain unchanged. D08's five development findings and November 19, 2026 or M1-17
deadline are preserved. No Voyage/Supabase call, real content transmission,
new infrastructure research or downstream implementation occurred.

---

# M1-07 — Publication role correction and real indexer attempt (D93)

October 23, 2026. **Offline corrections passed; all 60 publication cases and the
208-invocation legacy SQL suite passed against real PostgreSQL. The actual
PostgresCorpusStore indexer completed initial persistence/readiness and an
idempotent repeat, then stopped at the first test-only vector lookup failure.
Cleanup is independently verified. Stage C remains incomplete; M1-07 In progress.**

The owner accepted D92 and authorized narrow fixture corrections, a preventive
60-case role audit, offline regressions and one conditional fresh local synthetic
execution. This follow-up is recorded as D93; D92 and earlier evidence below are
preserved. Existing approved Python/Psycopg/Docker/pytest/Node tools sufficed.
No new tool, infrastructure design, grant, migration, dependency or runtime change.

## Exact fixture correction and role audit

`supabase/tests/publication_cases.py` now selects `digital_twin_indexer` before:

- `unknown-release`: preserves expected **55000**. This is an authorized caller
  referencing a nonexistent release, rather than an unauthorized login testing
  function EXECUTE. No row is inserted by this case.
- `function-replacement-denied`: preserves **42501**, testing denial under the
  intended application role rather than only under its NOINHERIT login.
- `publisher-escalation-denied`: first enters the indexer role, then attempts
  the forbidden publisher role; preserves **42501**.

All 60 definitions were reviewed: **37 indexer, one restricted owner/migration,
three anonymous, three authenticated, three runtime, 13 admin catalog/grant
inspection cases**. Restricted cases explicitly select the intended role before
the operation. Admin definitions only SELECT; the two separate admin damage hooks
intentionally affect one unpublished revision and restore it afterward. Existing
permission-denial expectations remain intact. The common old ready release is
explicit setup in `verify`, not an accidental successful preceding test.

Each harness SQL invocation starts a fresh restricted psql login connection.
Transaction-scoped roles end on rollback; erroring transactions roll back on
connection close; session-scoped roles cannot leak between invocations. No role
reset, inherited privilege, elevated application login or RLS bypass was added.

Five new fixed caller-context probes independently check `current_user`,
`session_user`, absence of superuser/BYPASSRLS and actual publication EXECUTE
privilege under indexer, owner/migration, anonymous, authenticated and runtime
roles. Only the indexer is expected to have EXECUTE. These probes do not grant
anything. They all passed against the real database.

`services/knowledge/tests/test_publication.py` adds per-case role/setup regression
coverage for all 60 definitions and positive/negative tests for the five probes.
The initial focused pass had one new assertion defect: it matched the string
literal `'UPDATE'` in a read-only privilege query. The assertion was corrected to
inspect SQL outside quoted literals. Final focused/full suites passed. No live
expectation was changed to accommodate a failure.

## Fresh offline verification

| Check                                                         | Actual outcome                    |
| ------------------------------------------------------------- | --------------------------------- |
| Focused publication/local/membership suite                    | **239 passed**, 19.34 s           |
| Full Python regression suite                                  | **1,198 passed**, 457.43 s        |
| Full TypeScript Vitest                                        | **479 passed**, 16 files, 96.05 s |
| TypeScript typecheck / ESLint                                 | Passed                            |
| CV, source/course, all three translation validators           | Passed                            |
| Configured Prettier                                           | Passed                            |
| Python AST/tokenization/tabnanny for two changed Python files | Passed                            |
| Protected inputs, lockfiles, migrations and D08               | Unchanged                         |
| `git diff --check`                                            | Passed                            |

Commands used existing `.venv/bin/python -B -m pytest -c
services/knowledge/pyproject.toml`, `PYTHONDONTWRITEBYTECODE=1`, disabled unapproved
pytest plugin autoloading, pinned Node 22.23.3 and existing npm scripts. Offline
socket denial remained active. An earlier full Python invocation was interrupted
by a daemon/session restart; its partial output is not counted as a pass. Before
resuming, private evidence confirmed no live-attempt record/authorization existed,
and process-name inspection confirmed no Python process remained. One complete
offline rerun produced the reported 1,198-pass result, with durable output/exit
status. No live resource operation was repeated because of that restart.

## One fresh live execution

Actual window: **2026-10-23 09:10:04.935035–09:20:59.233420 UTC**. Fresh preflight
passed `main`, expected HEAD, local `desktop-linux` Unix endpoint/daemon,
Desktop Engine **29.8.0**, port 55473 available, resolved retained receipts and no
leftover owned resources or unresolved publisher state. All **54 frozen
source/test bindings and three accepted migration hashes** matched before the run
and remained unchanged through final checks. The sole cached image was:

`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`

Fresh mode-0600 expiring authority and creation intent preceded resources; no
revoked permission was reused. Actual stopped/running attachment, private NAT
bridge, IPv4-only **127.0.0.1:55473 → 5432**, independent listener, nonprivileged
execution and protected credential checks passed. SCRAM-only bootstrap and strict
disposable database identity passed. Host Psycopg connected with explicit
`require_auth=scram-sha-256` and verified the restricted identity.
Actual versions: **PostgreSQL 17.11**, **pgvector 0.8.7**.

| Live evidence                              | Actual outcome                                                   |
| ------------------------------------------ | ---------------------------------------------------------------- |
| Three accepted migrations                  | Applied in approved order, unchanged                             |
| Existing M1-06 SQL suite                   | **208 harness SQL invocations completed**                        |
| M1-07 publication definitions              | **60 passed, 0 failed, 0 skipped**                               |
| Restricted caller-context probes           | **5 passed**                                                     |
| Publication suite including legacy suite   | **421 completed SQL invocations**                                |
| Publication/setup work beyond legacy suite | **213 completed SQL invocations**, including the five new probes |
| Entire harness including bootstrap         | **427 attempted / 427 completed**                                |
| Expected SQLSTATE assertions               | **210 completed**                                                |
| Actual Psycopg cursor execute calls        | **66**, including the failed test lookup                         |

Invocation counts are not individual SQL statement counts. The 421 publication
wrapper count already includes 208 legacy invocations; do not add them twice.
The SQL suite completed its final committed source-revocation/failure sequence,
previous-ready preservation assertions, restricted role/FORCE RLS checks,
SECURITY DEFINER/catalog/grant checks and all 60 definition assertions.

## Actual Python indexing and first mandatory failure

The existing shared `index_corpus` orchestration executed through the actual
PostgresCorpusStore, using only the fixed synthetic CV/course and fake vectors.
Control flow reached `publication_integration.py:55`, establishing that:

- The initial changed synthetic CV revision was genuinely persisted, rather than
  resolving only the SQL fixture's existing release.
- Document/chunk persistence, contextual-group/JSONB/provenance read-back,
  finite vector(1024) validation and float32 round-trip checks completed.
- Exact release membership/read-back validation and controlled readiness completed
  inside the evidence transaction, and the transaction committed successfully.
- The repeated identical run resolved the same ready release with
  `reused_ready=True` and **zero embedding requests**; its explicit guard passed.

The next operation, the bounded test-only vector lookup, raised Psycopg
**UndefinedFunction**, PostgreSQL SQLSTATE **42883**. The original sanitized
location is `knowledge.publication_integration.exercise_synthetic_indexer`, line 55. Static inspection identifies the query's unqualified `<->` operator while
pgvector is installed in `extensions`; qualifying the type alone does not qualify
the operator. The proposed narrow correction is:

```sql
order by c.embedding OPERATOR(extensions.<->) %s::extensions.vector, c.id limit 3
```

This is a test-query qualification issue; it does not justify grants, migration
changes, search-path widening or a retrieval implementation. **It was not fixed
or retried during this execution.** The Python indexer itself was not substituted
with SQL fixtures. Its successful initial/repeated phases are partial integration
evidence, not a claim that the entire integration entry point passed.

The lookup result/negative release-fingerprint lookups, subsequent changed revision
coexistence and three adapter failure injections (persistence, readiness and source
revocation) were **not reached**. Their previous-ready/rollback assertions therefore
remain pending real adapter execution, even though the separate SQL rollback,
revocation and previous-ready acceptance checks passed.

## Independently verified cleanup

Both temporary publisher membership scopes observed `absent → set-only → absent`
with explicit revoke and independent post-revoke verification. No publisher
cleanup error occurred. The durable journal is now `disposed` (generation 9),
separately recording complete resource disposal rather than replacing revocation
proof. The core runner stopped on the first mandatory failure and performed exact
receipt-bound cleanup; no retry, test change or implementation edit occurred live.

Independent final checks verified all receipt resources `removed`, no project
container/volume/network remaining, no host indexer passfile or pending membership
journal, revoked execution authority and port 55473 free. Full preflight/final
inventory sets match: **zero containers, zero volumes, three pre-existing networks,
five cached images**. Bookworm/Trixie images and all unrelated resources remained
unchanged. No broad prune, image acquisition/build or daemon change.

Private evidence: `/private/tmp/digital-twin-m1-07-d93-wsycsthl`, directory 0700,
files 0600, containing source bindings, offline logs/results, fresh preflight,
sanitized execution result, ownership/membership receipts, revoked authority and
final inventory. Native error text/credentials are not reproduced here.

## Exact changes, Git and next gate

Changed this turn: `supabase/tests/publication_cases.py`,
`services/knowledge/tests/test_publication.py`, `IMPLEMENTATION_PLAN.md`, and this
report. No file added/removed. Total pending inventory remains **52 files: seven
tracked modifications, 45 untracked files** (47 ordinary status entries when
untracked directories are grouped). Nothing staged or committed. Branch `main`,
HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`.

Next approval: the bounded test-only operator qualification, focused/full
applicable offline checks, then **one fresh independently authorized localhost
run** to finish the remaining real adapter scenarios. No infrastructure research,
permission broadening, migration change or new dependency is indicated.

M1-07 remains **In progress**. Stage C is partially verified, not complete.
Real Voyage/privacy/expense and first real corpus publication remain separately
gated. All migrations, canonical content/source approvals, dependencies, Python
3.14.5 and fingerprint
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`
are unchanged. D08 and its five development findings/deadline remain unchanged.
No provider/hosted calls, real publication, commit, push, deployment or downstream work.

---

# M1-07 — Lifecycle-aware attestation and one fresh execution (D92)

October 23, 2026. **The bounded attestation correction and offline verification
passed. PostgreSQL started; all three migrations applied and the existing
M1-06 suite passed. The single fresh run stopped at the first mandatory M1-07
publication test failure. Stage C remains incomplete; M1-07 remains In progress.**

## Authorized correction

The owner's stopped-container correction and one conditional execution approval
were recorded under D92. Existing approved tools sufficed; no new tool,
dependency, runtime, infrastructure architecture or security exception was needed.
Earlier execution permissions stayed revoked. Historical evidence below is preserved.

- `local_profile.validate_attachment` now separates configured stopped state from
  runtime attachment. Before startup, the independently identified owned empty
  bridge and intended container network configuration must agree. A stopped
  container may have an empty/unassigned NetworkID; a contradictory nonempty ID,
  unexpected network or active endpoint/address metadata is rejected.
- After startup, exactly the intended network must be present. Its full NetworkID,
  endpoint ID, private IPv4/subnet and independently inspected network member must
  agree with the immutable container identity and name. Missing or contradictory
  runtime metadata and IPv6 evidence fail closed.
- `LocalHarness._network_check` correlates the actual inspected bridge with the
  actual container observation. Existing image, ownership, localhost binding,
  privilege and cleanup guards remain mandatory. M1-06 network-none is unchanged.
- Focused tests cover valid stopped/running states, absent/wrong identities,
  malformed attachment, unsafe binding, ownership/configuration mismatches and
  cleanup after validation failure. No source change occurred during live execution.

## Fresh offline evidence

| Check                                                           | Result                            |
| --------------------------------------------------------------- | --------------------------------- |
| Full Python regression suite                                    | **1,128 passed**, 402.95 s        |
| Focused localhost/security suite                                | **107 passed**, 4.74 s            |
| Legacy harness/ownership/network-attestation suite              | **264 passed**, 8.49 s            |
| Full TypeScript Vitest                                          | **479 passed**, 16 files, 73.53 s |
| Configured Prettier                                             | Passed                            |
| Python AST/tokenization/tabnanny for three changed Python files | Passed                            |
| Protected inputs and derived embedding fingerprint              | Unchanged                         |
| `git diff --check`                                              | Passed                            |

Commands used the existing project `.venv/bin/python -B -m pytest`, explicit
pytest configuration, disabled unapproved plugin autoloading, existing socket-denial
fixtures and pinned Node 22.23.3/npm test and formatting tools. These offline
checks do not establish real PostgreSQL behavior. No new formatter was installed.
The final changed implementation was frozen before the live attempt.

## Actual preflight and execution

The one execution ran **2026-10-23 08:25:55.982631–08:32:13.343563 UTC**.
Fresh preflight verified `main` at
`b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`, local `desktop-linux`, the approved
Unix endpoint/daemon, Desktop Engine **29.8.0**, port 55473 available and seven
resolved prior receipts. No leftover project resources or unresolved membership
state was found. All 54 reviewed bindings and the three migration hashes matched.
The exact cached Linux/amd64 image was:

`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`

Fresh private expiring authority and creation intent preceded resources. No pull,
build, port substitution, daemon reconfiguration or previous-authorization reuse.
Actual created/stopped and running attestations passed. The only published mapping
was IPv4 **127.0.0.1:55473 → 5432**; independent Mac listener inspection passed,
with no wildcard/IPv6 publication. The private NAT bridge, nonprivileged container,
SCRAM-only HBA/bootstrap and disposable identity passed existing guards.
Actual version probe: **PostgreSQL 17.11**, **pgvector 0.8.7**.

| Live phase                                               | Actual evidence                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------ |
| Migrations                                               | All three existing migrations applied in approved order, unchanged |
| Existing M1-06 security regression suite                 | **208 harness SQL invocations completed**                          |
| M1-07 publication suite                                  | **9 of 60 case definitions completed**, then stopped on case 10    |
| Additional publication/setup SQL beyond the legacy suite | 45 completed, next invocation failed validation                    |
| Entire run including bootstrap                           | **259 SQL invocations attempted; 258 completed**                   |
| Expected SQLSTATE assertions                             | **173 completed**                                                  |
| Actual Psycopg/indexer calls                             | **0**; end-to-end phase was not reached                            |

Counts describe harness SQL invocations/definitions, not individual SQL statements.
The publication wrapper's 253 completed invocations include the legacy 208; these
counts must not be added twice. The read-only observer preserved categories,
SQLSTATEs and version/attachment metadata without changing execution or expectations.

## First mandatory failure and bounded next correction

Case **`unknown-release`**, `supabase/tests/publication_cases.py`, expected
SQLSTATE **55000** but actually received **42501**. The preceding nine definitions
completed, including complete ready/failed transitions, missing-membership
rejection and repeated/invalid transition rejection. Their per-case checks also
confirmed preservation of the previously ready synthetic release.

Static inspection identifies the test setup gap: unlike neighboring cases,
`unknown-release` supplies `call(ready)` without `SET ROLE digital_twin_indexer`.
The actual indexer login is NOINHERIT with SET-only group membership; function
EXECUTE is granted to the restricted group, not its login. Permission denial
therefore occurs before the function can return the expected missing-release
state error. This is not evidence that the function's missing-release handling
passed, nor a reason to broaden privileges or change the expected SQLSTATE.

**No test, migration, policy or implementation was changed after this failure.
No retry occurred.** A separately approved narrow test-role setup correction,
offline regression and one fresh execution are required. The remaining 51 case
definitions, final committed-revocation sequence and real PostgresCorpusStore
indexing/read-back/idempotency/revision/failure scenarios remain unverified.
The successful early synthetic SQL publication is not end-to-end indexer evidence.

## Cleanup and retained evidence

Both temporary publisher grant scopes completed explicit revoke and independent
`absent` verification before the later failure. Durable journal generation 9 is
now `disposed`, with no cleanup error; disposal is recorded separately from the
verified earlier revocations. Cleanup verified exact receipt-bound ownership,
stopped/removed only this container, removed only its volume and empty bridge,
and independently confirmed absence. All receipt resources are `removed`.
The host indexer credential file is absent and execution authorization is revoked.

Final independent read-only checks confirmed port 55473 free, no project-labelled
resources and exactly matching preflight/final inventory sets: zero containers,
zero volumes, three pre-existing networks and five cached images. Both approved
Bookworm/Trixie images remain cached. No unrelated resource changed. All 54
implementation/test hashes remained frozen through execution.

Private mode-0700 evidence directory (mode-0600 files):
`/private/tmp/digital-twin-m1-07-d92-rfbg8jzw`. Retained nonsecret result,
preflight/final inventories, hash bindings, ownership/membership receipts and
revoked permission identify the attempt; credentials and native SQL error details
are not reproduced in this report.

## Exact changes and remaining scope

Changed in this correction: `IMPLEMENTATION_PLAN.md`, this report,
`services/knowledge/src/knowledge/local_profile.py`,
`services/knowledge/src/knowledge/local_harness.py`, and
`services/knowledge/tests/test_local_database.py`. No paths added or removed.
Complete pending inventory remains 52 files (seven tracked modifications and
45 untracked files). Ordinary `git status --short` displays 47 entries because
it groups directory contents: seven modified and 40 untracked entries. Nothing staged.
The existing D89 report retains the full prior inventory. Branch and HEAD unchanged.

Technical specification, all migrations, dependencies/locks, canonical content,
source approvals, Python 3.14.5, Psycopg 3.3.6 and the historical embedding
fingerprint `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`
remain unchanged. D08's five development findings and November 19, 2026 or M1-17
reassessment deadline remain unchanged. No Voyage, hosted Supabase, real corpus,
commit, push, deployment or downstream work. Stage C and real publication remain
incomplete; M1-07 is **In progress**.

---

# M1-07 — Orphan recovery, network correction and fresh attempt (D91)

October 22, 2026. **Recovery and bounded offline correction completed. One fresh
synthetic attempt stopped at the first mandatory failure before startup. Cleanup
verified; Stage C database/indexer acceptance remains incomplete. M1-07 In progress.**

The owner authorized exact D90 orphan recovery, precise IPv4 validation/creation
recording corrections, offline checks and one conditional fresh local synthetic
run. D90's revoked permission was not reused. Existing approved tools suffice;
no runtime/dependency/image build, migration, canonical content or fingerprint change.
D08 and all historical acceptance/failure evidence remain unchanged.

## Recovery of the D90 orphan

Verified the same local Desktop daemon/context/Unix socket, exact immutable ID,
name, project/nonce labels, creation window, bridge configuration and empty endpoint
membership against the original private execution evidence. Persisted a new recovery
intent; reconciled the previously unrecorded ID into its receipt under this explicit
owner authorization; recorded removal intent; removed exactly:

`394c5777cffa6ddf5dbd36818b87263335c6ccf8a6ca195fd4d693694fa02b7b`

Absence was independently confirmed and the old receipt now has all resources
`removed`; its failure flag and historical snapshots were preserved. Removal was
performed once, without force/prune, unrelated resource removal or old permission reuse.

The initial recovery inventory comparison flagged a built-in `bridge` ID change:
`aabc4177…e4fb560` to `d491b4ce…3d874`. Read-only reconciliation confirmed the
same daemon, unchanged host/none networks, no containers/volumes and unchanged image
inventory; only built-in `bridge` differed in addition to the intended removal.
No command targeted that built-in bridge; no unsupported causal claim is made.
The exact orphan removal itself succeeded, and durable receipt reconciliation
completed after independent absence checks. This observation is retained rather
than claiming that the first inventory comparison passed. The later fresh-run
baseline and final inventory match exactly, including all network IDs.

## Implemented bounded corrections

Only the localhost modules/tests changed; the M1-06 runner and shared ownership
implementation are byte-identical to this turn's initial snapshot.

- Network options accept exactly the original three-key map or that map plus
  `com.docker.network.enable_ipv4: "true"`, as observed on Engine 29.8.0.
  False/boolean values, IPv6 enablement, routed gateways, trusted interfaces,
  wildcard binding and unknown options are rejected. No localhost/container
  privilege or port-binding check was relaxed.
- `record_network_creation()` fsyncs a private checksummed `network-created.json`
  acknowledgement containing the returned immutable ID and creation-intent hash
  **before any network inspection or configuration validation**.
- `network_identity()` independently checks exact ID, name, nonce/project labels,
  local bridge identity and creation timestamp. Receipt metadata is recorded
  before the stricter operational configuration validation.
- Cleanup separately verifies ownership and empty membership. Thus unexpected
  options do not prevent removal of the exact empty owned network. Missing or
  corrupt acknowledgement/identity, changed ownership or foreign endpoints block
  deletion; no discovery-and-adopt fallback was introduced.
- Cleanup-only authorization binds the acknowledged ID even if interruption
  preceded receipt metadata. A durable `removing` state plus successful, strictly
  parsed absence observations can reconcile a lost removal response without a
  second delete command. This does not retry an uncertain create or database write.

Tests cover success, interruption immediately after the durable create response,
configuration failure, unsafe options, incomplete/corrupt identity, foreign
endpoints, removal failure, cleanup-only recovery, lost removal acknowledgement
and malformed absence observations. No new indexer, SQL runner or infrastructure
architecture was introduced.

## Offline verification before execution

| Check                                                      | Actual result                                                                                            |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Final full Python suite                                    | **1,100 passed**, 386.04 s                                                                               |
| Initial full Python pass before final recovery edge cases  | 1,097 passed, 401.77 s                                                                                   |
| Final local-profile suite                                  | **79 passed**, 4.65 s                                                                                    |
| Focused legacy harness/ownership/network-attestation suite | **264 passed**, 3.95 s                                                                                   |
| Full TypeScript Vitest                                     | **479 passed**, 16 files, 71.92 s                                                                        |
| Configured Prettier / `git diff --check`                   | Passed                                                                                                   |
| Python AST/tokenization/tabnanny                           | Passed for three changed Python files; no formatter installed                                            |
| Protected inputs and derived fingerprint                   | Unchanged; actual derived fingerprint `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c` |

Commands used the accepted `.venv/bin/python -B -m pytest` configuration,
`PYTHONDONTWRITEBYTECODE=1`, `PYTEST_DISABLE_PLUGIN_AUTOLOAD=1`, pinned Node oracle
and Node 22.23.3/npm Vitest/Prettier. Offline tests retained the socket-denial
fixture and used explicit fakes. Passing mocks did not establish Docker behavior.
No mandatory offline test failed or expectation was rewritten after execution.

## One fresh live attempt and first failure

After all offline gates passed, fresh preflight verified local Desktop Engine
**29.8.0**, `desktop-linux`, the previously approved Unix endpoint/daemon ID,
exact cached Linux/amd64 image:

`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`

Port 55473 passed the IPv4 bind probe and independent listener-absence check.
Six retained receipts were resolved; no project-owned resource/publisher journal
remained unresolved. Daemon config had no direct-routing/forward-no-drop or
trusted-interface override. The 54 frozen source/test bindings and three accepted
migration hashes matched. Fresh private expiring execution permission was created;
D90 stayed revoked. No port/image substitution, download, build or daemon change.

The attempt ran **2026-10-22 19:37:30.873420–19:37:34.662870 UTC**. Network
validation passed and its creation acknowledgement/receipt were durable. Container
and volume were then created, but `LocalHarness.attest()` line 213 rejected the
stopped container's endpoint metadata before startup:

```text
running: false
NetworkSettings.Ports: {}
HostConfig.PortBindings: 127.0.0.1:55473 -> 5432/tcp
NetworkSettings.Networks[intended-network].NetworkID: ""
EndpointID / IPAddress / GlobalIPv6Address: ""
network inspect: exact recorded full ID, no attached endpoints
```

The validator assumed a nonempty matching `NetworkID` whenever the intended network
entry existed, including before start. Docker supplies an unpopulated endpoint
record for this stopped container. All existing container/image/capability/mount/
port checks passed; the independently inspected network and recorded identities
matched. This is a stopped-state attestation/fixture-fidelity defect, not evidence
of another active network attachment or an externally reachable database.

| Live evidence                                        | Actual result                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| Fresh authorized attempts                            | **1**, no retry                                                                 |
| Network / volume / container creation                | **1 / 1 / 1**, identities recorded                                              |
| Network-option validation                            | Passed                                                                          |
| Container startup                                    | **Not reached**                                                                 |
| Actual published/listening port                      | None; requested binding correct, effective ports empty; port free after cleanup |
| PostgreSQL / pgvector runtime versions               | **Not executed/verified**                                                       |
| Database bootstrap / roles / migrations              | **0 / 0 / 0 of 3**                                                              |
| SQL calls / SQLSTATE assertions                      | **0 / 0**                                                                       |
| M1-06 regression / M1-07 publication cases           | Not started; zero cases executed, **0 of 60** new definitions                   |
| Real PostgresCorpusStore exercise                    | Not started                                                                     |
| Ready release / idempotency / vector/JSONB read-back | No live evidence obtained                                                       |
| Indexer failure injections / rollback / revocation   | **0 of 3** scenarios executed                                                   |
| Temporary publisher membership                       | Never granted; no PostgreSQL process or database role created                   |
| Mandatory live failure                               | Stopped-container `NetworkID` attestation                                       |

Source, test, migration and expectation bindings were unchanged throughout live
execution. No implementation fix or automatic retry followed this failure. No real
corpus, Voyage, hosted Supabase, actual embeddings or real release publication.

## Verified cleanup after the fresh failure

The runner's cleanup hit the same stopped-state attestation assumption. Under the
owner's explicit independent exact-resource cleanup authority, a new private,
short-lived cleanup-only record bound all recorded IDs and the creation-intent
hash. Recovery independently rechecked daemon/context, the unchanged receipt,
exact ID/name/labels/creation timestamps/image, every existing stopped-container
safety check, empty endpoint addresses, strict network configuration and membership,
volume metadata and sole consumer. Accepting an empty endpoint ID for deletion of
this **verified stopped** container did not enable startup or bypass a database test.
No production validator, SQL, test expectation or permission policy was edited.

Removal intents were fsynced, then only these resources were removed, without force:

- Container `3be31a7ad2874e6c52337a39c1629361b61afb44118fca358866e60d315e376a`.
- Volume `digital-twin-test-499215e3f3085e6262f853cc-data` after verifying no consumer.
- Empty network `bc50fc760479b5ca0441abba69b89d7fbe749935194cf171a5521aaa51483bb7`.

Each absence was independently verified before receipt state became `removed`.
No publisher role was granted or PostgreSQL started; there was no membership to
revoke. Credential handoff had not occurred: no host indexer passfile or container
credential injection was reached. Execution and cleanup permissions were both
revoked. Port 55473 is free. Both approved cached images remain. Final container,
volume, network and image inventory sets exactly match fresh preflight, with no
project-labelled resources. An initial final read-only verification helper had a
`NameError`; the corrected read-only verification passed and performed no resource
mutation or integration retry. A separate final source-inventory helper initially
used system Python (the project package was unavailable); it passed under the
approved project interpreter. These reporting-helper corrections did not change
implementation or test expectations and did not rerun database execution.

Private nonsecret evidence, including recovery/fresh-preflight/offline results,
creation acknowledgement/receipts, sanitized failure locations, cleanup authority
and final inventory, is retained at:

`/private/tmp/digital-twin-m1-07-d91-o37wqkyj`

## Remaining bounded blocker and Git

A separately approved small offline correction should permit empty `NetworkID`
only for a genuinely stopped, unpopulated endpoint while retaining exact full-ID
matching for running containers and rejecting any wrong nonempty ID. Add faithful
stopped/running Docker metadata and cleanup regressions. No new architecture,
image, migration, dependency or fingerprint change is needed. Another live attempt
requires fresh owner authorization; the one approved here is consumed.

Changed this turn: `IMPLEMENTATION_PLAN.md`, this report,
`services/knowledge/src/knowledge/local_profile.py`,
`services/knowledge/src/knowledge/local_harness.py`, and
`services/knowledge/tests/test_local_database.py`. No file added or removed. Git
remains `main` at `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`, 52 pending paths
(seven tracked modifications and 45 untracked), nothing staged/committed/pushed.
The complete pre-existing pending inventory remains in the D89 report. M1-07 is
**In progress**. Synthetic SQL/indexer acceptance and real-corpus processing,
privacy/expense approval and first real ready release are still outstanding.

---

The following D90 and earlier reports are preserved as historical evidence.

# M1-07 — One localhost synthetic execution stopped (D90)

October 22, 2026. **One authorized attempt performed; Stage C synthetic acceptance
not completed. M1-07 remains In progress. No retry or implementation correction.**

The owner accepts D89 and authorizes one temporary local synthetic build using
`127.0.0.1:55473:5432`, the exact cached Trixie image, fresh restricted credentials,
three migrations, SQL/indexer tests and receipt-bound cleanup. The documented
native-library residual risk is accepted only for this synthetic exposure.
M1-06 and production requirements, D08 and all historical evidence remain unchanged.
Existing approved Docker/Python/Psycopg tools suffice; no new tool or dependency.

## Actual preflight

- Git `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; 52 pending paths
  (seven tracked modifications, 45 untracked); nothing staged. Initial content
  hashes recorded before execution; no implementation/content change during run.
- Docker Desktop already running, local `desktop-linux` context and Unix socket
  `unix:///Users/ruyguerra/.docker/run/docker.sock`; daemon
  `a83a090f-8b22-490a-b924-ee2942685ca5`; Linux/x86_64; **Engine 29.8.0**.
- Exact cached Linux/amd64 image and reported image ID verified:
  `pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`.
  No pull, build, tag or image substitution. The earlier Bookworm image retained.
- Port 55473 available: successful bounded IPv4 bind probe, closed immediately,
  and independent `lsof` confirmed no TCP listener. No alternative port selected.
- No project-labelled containers, volumes or networks. Five retained ownership
  receipts have all resources removed; no unresolved publisher journals/pending
  writes found in the inspected retained scopes. No database contacted for this
  preflight; no active disposable database existed.
- Exact three migration hashes matched D89; all 54 reviewed source/test bindings
  captured and revalidated. Approved Python 3.14.5/Psycopg 3.3.6 and fingerprint
  unchanged. No unrelated file/dependency/runtime changes.
- `~/.docker/daemon.json` checked only for relevant routing settings: no enabled
  direct-routing, forward-no-drop or trusted-host-interface override; NAT default.
  Dedicated bridge requested NAT, IPv6 disabled, ICC disabled, loopback host
  binding. No daemon settings changed. The Desktop settings store did not expose
  daemon options under the known keys; actual daemon configuration was then checked.
- Sufficient local disk space verified (>4 GiB). A fresh private directory,
  mode-0600 expiring authorization and single-attempt record were persisted.
  Ownership intent preceded the only resource creation.

## First mandatory failure and actual counts

The attempt ran at **2026-10-22 19:12:06.749990–19:12:10.051637 UTC**. The existing
`knowledge.local_harness.run(LocalHarness(...))` was invoked once. An external
read-only Python trace retained only function/line/error categories and sanitized
observations; it did not replace indexing logic, validation, SQL or expectations.
The authorization bound the current 54 paths and three migration identities.

One private bridge was created. `local_profile.validate_network`, line 120,
rejected its actual metadata before the runner recorded the returned identity.
Docker added this otherwise ordinary IPv4 option:

```text
com.docker.network.enable_ipv4=true
```

The strict equality check expected only the three explicitly supplied bridge
options. Actual options were:

```json
{
  "com.docker.network.bridge.enable_icc": "false",
  "com.docker.network.bridge.gateway_mode_ipv4": "nat",
  "com.docker.network.bridge.host_binding_ipv4": "127.0.0.1",
  "com.docker.network.enable_ipv4": "true"
}
```

Actual driver `bridge`, scope `local`, `Internal=false`, IPv6 disabled,
Ingress/Attachable false, default IPv4 IPAM, subnet `172.18.0.0/16`, gateway
`172.18.0.1`, empty network membership and exact intended labels were observed.
This is a validator compatibility defect, not evidence of a published LAN database
or a newly established native-library exploit. It was not corrected or waived.

| Operation / evidence                                              | Actual result                                                                         |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Authorized execution attempts                                     | **1**, no automatic retry                                                             |
| Local daemon/image/port preflight                                 | Passed                                                                                |
| Network creation                                                  | 1; mandatory metadata validation failed                                               |
| Container / volume creation                                       | **0 / 0**                                                                             |
| PostgreSQL / pgvector runtime versions                            | **Not executed or verified**; image metadata does not substitute for runtime evidence |
| Database bootstrap / fresh roles                                  | Not reached                                                                           |
| Migrations applied                                                | **0 of 3**                                                                            |
| SQL calls attempted / completed                                   | **0 / 0**                                                                             |
| Expected SQLSTATE assertions completed                            | **0**                                                                                 |
| M1-06 regression suite                                            | Not started; zero cases executed                                                      |
| M1-07 publication suite                                           | Not started; **0 of 60** definitions executed                                         |
| Synthetic PostgresCorpusStore indexer                             | Not started                                                                           |
| Vector/JSONB/RLS/readiness/idempotency/revision/rollback evidence | Not obtained                                                                          |
| Expected indexing failure-injection scenarios                     | Not started; **0 of 3**                                                               |
| Temporary publisher membership                                    | Never granted; no database or role created                                            |
| Mandatory execution failures                                      | **1**, network metadata validation                                                    |
| Cleanup failure                                                   | **1 blocked cleanup**, unrecorded network identity                                    |

Downstream tests were **not reached**, not reported as passing or framework-skipped
cases. No provider calls, real corpus preparation/publication, hosted connection,
SQL execution or migrations occurred. The live attempt confirms neither the SQL
permission design nor end-to-end indexer acceptance.

## Cleanup and precise recovery requirement

The runner attempted its existing guarded cleanup on failure. It independently
confirmed no container/volume existed and recorded both as removed. The network
was still `creating` with `metadata=null`; cleanup refused name-based discovery and
deletion of an unrecorded identity. No guard was weakened, receipt fabricated,
resource adopted or arbitrary removal command substituted.

**One empty network remains:**

- Name: `digital-twin-test-75df40de6db3fe79174595c9-network`
- ID: `394c5777cffa6ddf5dbd36818b87263335c6ccf8a6ca195fd4d693694fa02b7b`
- Created: `2026-10-22T19:12:09.123470343Z`
- Creation-intent SHA-256: `2240f9d27a06640c8647da095e07096b67261d34d85ff8892151faf8974d03c2`
- Receipt: `/private/tmp/digital-twin-m1-07-d90-607nr140/ownership-digital-twin-test-75df40de6db3fe79174595c9/receipt.json`
- State: container `removed`, volume `removed`, network `creating` / no metadata.

Read-only failure inspection matched the exact nonce/project labels and creation
window. Before/after inventory has exactly this network added, with no containers
or volumes and no unrelated identities removed. Both cached images remain; the
Bookworm immutable reference was independently rechecked. Port 55473 still has no
listener. No database credential file was written; generated in-memory passwords
expired with the runner process. No publisher membership journal exists for this
attempt, and there is no database privilege to revoke.

The active execution permission was separately revoked by atomic rename to
`authorization.revoked.json` (still private mode 0600); no active execution
permission remains. Necessary nonsecret evidence is retained under:

`/private/tmp/digital-twin-m1-07-d90-607nr140`

Files: initial source/hash bindings, daemon/image/inventory preflight metadata,
`execution-started.json`, `execution-result.json`, `failure-inspection.json`, revoked
permission and the ownership receipt. The first result records authorization as
not yet revoked at failure time; the later inspection records completed revocation.
No raw credentials, private content or native SQL diagnostics are retained.

**Required next owner decision:** permit narrowly scoped recovery of the exact
empty network above after independent daemon/ID/name/nonce/creation/membership
checks and explicit reconciliation of the unrecorded creation. The current
cleanup-only adapter cannot silently fill this missing identity. Also approve a
bounded offline validator/test correction for Docker's verified IPv4 option and
review durable identity recording before full configuration validation. Any
further live integration attempt needs fresh separate authorization; this one is
consumed. No migration, permission, dependency or fingerprint change is proposed.

## Documentation verification and Git

Only `IMPLEMENTATION_PLAN.md` and this report changed during this execution turn.
The initial hash snapshot verified all project inputs unchanged before report
updates, including all migrations and implementation files. Documentation-only
Prettier and `git diff --check` are the applicable checks; full offline application
suites were not rerun to disguise the real execution blocker. D89's earlier offline
results remain historical evidence, not proof that this live run passed.

Final Git remains `main` at the same HEAD, with 52 pending paths (seven tracked
modifications, 45 untracked), nothing staged or committed. The complete existing
pending inventory is in the D89 report; no file was added or removed this turn.
M1-07 remains **In progress**. Synthetic acceptance, first approved-corpus Voyage
processing/expense/privacy approval and real ready release publication remain open.

---

The following original D80/D81/D82/D83/D89 records are preserved as historical evidence.

# M1-07 — Stage C preflight stopped before resource creation

**Current local synthetic path (D89):** [Scoped offline implementation and fresh
execution procedure](M1-07-local-integration.md).
The owner replaces the earlier custom-image/container-Python/network-none/runtime
rollover prerequisites only for M1-07 local synthetic testing. The accepted Mac
Python 3.14.5/Psycopg 3.3.6 environment and historical fingerprint are retained.
A separately authorized exact localhost port, dedicated private Docker bridge, restricted
SCRAM credentials, actual socket/ownership checks and receipt-bound cleanup are
required. No Docker/database operation occurred during this offline implementation.
Earlier sections below preserve historical requirements/findings; they do not
block this expressly approved local alternative. M1-06 and production unchanged.

**Current offline runtime follow-up (D83):** [Artifact inventory, security corrections,
build procedure and remaining gates](M1-07-runtime-readiness.md). No runtime artifacts were acquired
and no Docker/database operation occurred. Resource creation remains disabled;
compiled Linux runtime and derived-image authorization/receipt/credential handoff
are still prerequisites. The earlier D82/D81/D80 evidence below is preserved.

Current offline follow-up: [Stage C0 implementation / D82](M1-07-stage-c0.md)
implements the Psycopg adapter/shared indexer and membership remediation. These
have only fake-connection/offline evidence. Derived-image artifacts and final
authorization/receipt/credential handoff remain unapproved; Stage C has not run.
The original D80 failure and D81 checkpoint below remain historical evidence.

Subsequent offline checkpoint: [Stage C0 / D81](M1-07-stage-c0.md) accepts these
findings and stops at the missing approved parameterized-transport gate. No adapter
or membership remediation has been implemented, and no Stage C execution occurred.
The original D80 evidence below is preserved.

October 22, 2026. **Stage C blocked at the mandatory persistence integration gate
under D80. M1-07 remains In progress.** Owner accepts Stage B under D79 and
authorizes two independent synthetic PostgreSQL builds only after the required
readiness/security gates pass. Those builds were not started.

## Preflight result

Branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; initial inventory
matches all 23 pending Stage A/B paths (five tracked modifications, eighteen
untracked files). Nothing is staged. Read the repository instructions, relevant
specification ingestion/storage requirements and M1-07 task, Stage A/B reports and
operator guide, M1-06 acceptance/current B2/H5 evidence, all three migrations,
publication SQL case definitions and relevant orchestration/harness code.

The exact M1-07 requirement remains a Python-delegated full rebuild that persists
approved revisions and membership, validates completeness, publishes a ready
release, preserves immutable earlier evidence on repeat and survives forced
failure without a partial publication. Stage C specifically requires synthetic
sources/fake vectors with actual PostgreSQL persistence through that orchestration,
in addition to restricted-role SQL acceptance tests. Direct SQL fixtures cannot
satisfy the orchestration requirement.

The mandatory integration gate **does not pass**:

| Component                     | Actual implementation                                                                             | Missing integration                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `corpus_store.py`             | `CorpusStore` protocol and `MemoryCorpusStore` test double                                        | No PostgreSQL implementation of the protocol                            |
| `indexer.py`                  | `rehearse_index` rejects stores outside `MemoryCorpusStore`; exact fake provider/transport checks | No authorized synthetic database orchestration entry                    |
| `publication_contract.py`     | Pure canonical transition argument construction                                                   | No connection, transaction or transition execution adapter              |
| `publication_cases.py`        | Fixed SQL fixtures invoking `harness.sql`, including transition function calls                    | Does not invoke `rehearse_index` or exercise a real corpus store        |
| `publication_harness.py`      | Two fixed synthetic SQL rehearsals, three migration hashes and eight test-source hashes           | Does not bind or execute a PostgreSQL indexer implementation/test suite |
| `index_cli.py` / npm delegate | Prepare/rehearse only, `published: false`                                                         | Intentionally no live database mode                                     |

Source inspection/search found no other `CorpusStore` implementation. The Python
project declares no PostgreSQL driver. Existing bundled container-local `psql` is
used by the fixed SQL harness, not by an indexer persistence adapter. A protocol,
row serializer and SQL fixture runner together are not a production integration.

Per the owner's explicit stop condition, **no Docker command, daemon inspection,
PostgreSQL connection, SQL execution or resource creation was attempted**. The
remaining operational preflight is not certified. No image/cache/context/version,
old-resource absence or runtime network-isolation observation was made this turn.

## Static permission review observations

Migration `20261022000100_corpus_publication.sql` still contains the reviewed
restricted NOLOGIN/non-superuser/non-BYPASSRLS publisher prerequisite, SELECT on
five tables and column-only release-status UPDATE, compatible publisher RLS
policies, explicit function ownership, restricted indexer EXECUTE and revoked
PUBLIC/visitor/runtime EXECUTE. It retains fixed `pg_catalog, pg_temp` search path,
`row_security=on`, qualified application objects, no dynamic SQL, bounded canonical
identity arguments and one target-row lock/status update. Published evidence is
not an UPDATE target. Only `indexing -> ready` and `indexing -> failed` are accepted;
ready/failed repetitions are rejected. Readiness checks exact selected evidence,
coverage, descriptors, fingerprint and current source eligibility. Canonical
serialization, actual file authority/snapshots, privacy and upstream hash derivation
remain Python/editorial responsibilities. These are source observations, not proof
that PostgreSQL compiles or enforces this migration.

Temporary publisher membership merits explicit follow-up before execution:

1. The recipient is **`digital_twin_test_migrator`**, not the indexer, runtime or
   visitor. The fixed admin setup grants it after the legacy suite and before
   migration 003, with `INHERIT FALSE, SET TRUE`.
2. Ownership transfer requires SET ROLE capability to the new function owner,
   and that owner temporarily needs schema CREATE. These requirements are
   documented in [PostgreSQL ALTER FUNCTION](https://www.postgresql.org/docs/17/sql-alterfunction.html).
   Membership does not automatically inherit publisher privileges, but permits
   explicitly assuming them; NOINHERIT alone is not a privilege barrier.
   See [PostgreSQL role membership](https://www.postgresql.org/docs/17/role-membership.html).
3. The successful migration path revokes the membership before publication cases;
   the migration revokes temporary schema CREATE inside its transaction. Existing
   catalog cases check membership absence, owner attributes, status-only rights,
   function ACLs, ownership and all five FORCE RLS flags. The legacy suite executes
   before the grant, preserving its original membership expectations.
4. The grant is committed separately from migration 003. `apply_migration` revokes
   it only after SQL succeeds; there is **no failure-finally revocation**. The
   deliberately failed migration rollback probe intentionally retains membership
   for the subsequent normal application. An unexpected failure between grant and
   revoke can therefore leave SET ROLE capability in the disposable database.
   `run_rehearsal` records failure and stops; it does not automatically clean up.
   Exact-resource recovery is a separate guarded path. No claim is made that the
   current runner guarantees revocation after every failure.
5. Bootstrap confines these roles to the newly created synthetic cluster. Restricted
   indexer sessions are distinct from the migrator. Actual before/after privilege
   checks and failure-path cleanup must still be demonstrated. None ran this turn.

This failure-path limitation needs explicit offline review/correction approval or
an approved disposal protocol before execution. No migration, test expectation or
harness implementation has been changed here. No material escalation path was
exercised; static review cannot certify actual privileges.

## Migration and authorization bindings

All migration bytes match Stage B and accepted M1-06 evidence:

| Migration                                     | SHA-256                                                            | Stage C applications |
| --------------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| `20261021000100_vector_store.sql`             | `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e` | 0                    |
| `20261021000200_vector_store_permissions.sql` | `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077` | 0                    |
| `20261022000100_corpus_publication.sql`       | `2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41` | 0                    |

The prepared harness requires scope `M1-07-stage-c`, these exact three migration
hashes and `test_sha256` for its fixed eight sources: publication cases, publication
contract, publication harness, database harness, ownership, network attestation,
release schema and release fixture. No new execution authorization file or receipt
was created. The current bound sources do not include a real indexer adapter because
none exists; future adapter/test additions require explicitly reviewed hash bindings.
No historical M1-06 authorization was reused.

The approved image/digest remains
`pgvector/pgvector:0.8.7-pg17-bookworm`,
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
This is an approved target, not a fresh cache or version observation. Historical
D76 PostgreSQL 17.11 / pgvector 0.8.7 results belong to M1-06 only.

## Actual verification and execution counts

All 60 new publication case definitions were reviewed, including their generated
loops, setup and rollback/revocation steps; 42 define expected SQL errors. The
runner also calls the legacy suite before the new migration. No acceptance SQL ran:

| Check                                                  | This Stage C attempt                          |
| ------------------------------------------------------ | --------------------------------------------- |
| Fresh disposable builds                                | 0 started of 2 planned                        |
| PostgreSQL / activated pgvector versions               | Not observed                                  |
| Legacy M1-06 SQL cases                                 | 0 executed; 208 definitions per planned build |
| New M1-07 SQL cases                                    | 0 executed; 60 definitions per planned build  |
| Real migration/role/RLS/transaction checks             | Not executed                                  |
| End-to-end indexer persistence/read-back/vector lookup | Blocked; adapter absent                       |
| Repeatability and real failure injection               | Not executed                                  |
| Owned resources/cleanup                                | None created; cleanup unnecessary             |
| Execution permission/revocation                        | No permission file issued; nothing to revoke  |

Fresh offline focused check:

```sh
env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_publication.py -q
```

**47 passed in 5.21 seconds.** These tests prohibit actual Docker process discovery
and socket connections and exercise static contracts/fake lifecycle boundaries.
Private authorization fixtures created inside tests are synthetic test inputs,
not issued operational permissions. No PostgreSQL/SQL result is implied.
Only documentation changed, so unrelated full Python/TypeScript suites were not
repeated. Historical Stage B 953 Python / 479 Vitest results remain historical.
Configured Prettier checks pass for the changed documents; the plan is excluded
by the existing ignore policy. An additional unignored whole-plan check reports
formatting differences; no broad reformat of historical decisions was performed.
`git diff --check` passes.
Content SHA-256 comparison against the initial Git-visible file inventory confirms
only the two existing documents changed, plus this new report. D08 and both
historical release checklists are preserved.

## Bounded offline work requiring separate approval

Before a new execution attempt, approve a small M1-07-only offline integration
increment with these concrete deliverables:

- Implement a restricted PostgreSQL `CorpusStore` adapter: five-table mapping,
  UUID-preserving read-back, immutable evidence comparison, source synchronization
  committed independently, explicit preparation transaction, exact membership and
  controlled ready/failed calls through `transition_arguments`.
- Add a guarded synthetic-only orchestration entry using the existing preparation,
  chunking and fake provider. Preserve the ordinary CLI's default-deny behavior and
  keep all real corpus/provider/hosted activation closed. Do not simply remove the
  current concrete memory-store guard to accept arbitrary writers.
- Specify the container-local transport and transaction design before code. Reuse
  approved bundled `psql` where adequate; a new driver is not implicitly approved.
  A persistent transaction must not be simulated by unrelated short-lived sessions.
  Propose any genuinely necessary dependency separately with an exact reviewed pin.
- Add fixed synthetic integration tests for persisted read-back, bounded test-only
  vector lookup, repeated identical runs, changed revisions, preserved earlier ready
  releases, persistence/pre-readiness failures, independently committed revocation
  and release/fingerprint isolation. Keep M1-08/M1-09/M2 outside scope.
- Address temporary membership on unexpected migration/setup failure and independently
  verify actual membership/options before grant and after revocation. Preserve
  original failure evidence and receipt-bound cleanup without bypassing attestation.
- Extend the fixed Stage C source-hash bindings to the reviewed adapter, orchestration
  and tests; add offline denial/transaction/security tests. Preserve accepted migration
  bytes and all isolation guards. Then obtain renewed execution approval for the
  changed harness/hash set and two planned disposable builds.

This list requests approval for missing work; none is implemented by this report.
Stage D additionally requires explicit approved-corpus transmission, provider privacy/
retention and quota/budget approval, target credentials and real publication approval.
Hosted Supabase compatibility/connectivity remains separately gated. No Voyage,
hosted, real-content embedding, production publication or downstream task occurred.

## Changes and preservation

This turn changes only `IMPLEMENTATION_PLAN.md`, `docs/indexing-setup.md` and this
new report. Stage A/B source, schemas, fixtures, reports, all migrations, dependency
manifests/locks, canonical content/source approvals and the specification remain
unchanged. D78/D79 historical decisions and D08's five development-only findings
and November 19, 2026 or M1-17 reassessment deadline remain unchanged.

Complete final pending inventory: five modified tracked and nineteen untracked
paths, including all unchanged pre-existing Stage A/B work:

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

No staging, commit, push, deployment or Stage D work. **Stage C is stopped before
execution, not complete and not partially database-verified.**
