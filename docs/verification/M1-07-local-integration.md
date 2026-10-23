# M1-07 — Simplified local synthetic integration (D89)

October 22, 2026. **Offline implementation; no Docker, PostgreSQL, Voyage or hosted
service contacted. M1-07 remains In progress.**

## Decision and boundary

The owner explicitly replaces the earlier custom-image, container-local Python,
network-none, zero published ports, Python 3.14.9 rollover and comprehensive native
security clearance prerequisites **only for temporary M1-07 local synthetic tests**.
D78–D88 and their original failure/security evidence remain historical records.
M1-06's network-none runner, production requirements and D08 are not superseded.
D08 retains its five development-only findings and November 19, 2026 or M1-17
reassessment deadline, whichever comes first. This decision creates no general
native-library security exception or real-corpus publication permission.

Existing approved tools suffice; no installation, dependency/lock change, new
runtime, custom image or new indexing implementation is needed. Python 3.14.5,
installed Psycopg/binary 3.3.6 and the accepted derived fingerprint
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`
remain active. The 3.14.9 candidate and custom-image catalogs remain inactive.

The future runner uses the already cached Linux/amd64 image:

`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`

No cache, daemon or database state was inspected in this offline turn. Cached
availability and versions must be reverified during the separately authorized run.

## Implementation

- `local_profile.py`: exact expiring permission schema and file/hash bindings,
  separate strict local receipt schema, actual Docker network/container observation
  validators, independent Mac socket validator and restricted Psycopg factory.
- `local_harness.py`: one fixed synthetic disposable build, dedicated private bridge,
  explicit IPv4 localhost mapping, credential provisioning, existing SQL suite and
  real shared indexer exercise, exact-resource cleanup and cleanup-only recovery.
- `database_ownership.py`: subclass hooks for receipt validation and resource kinds;
  default validator, states, durable writes, locks and M1-06 behavior preserved.
- `test_local_database.py`: offline authorization, socket, connection, credential,
  lifecycle and failure/recovery tests, using fakes, not real SQL evidence.
- `test_stage_c_readiness.py`: preserve and checksum the retired custom-image
  snapshot and verify its dependency closure. Current application hashes belong
  to the new local profile; adding a module no longer requires rewriting an
  inactive historical image catalog.

The source hash of `database_harness.py` is unchanged from this turn's initial
snapshot. All three SQL migrations, canonical content, source approvals,
normalization/chunking implementations, fingerprint fixtures and dependency locks
are unchanged. The existing PostgreSQL adapter and indexing orchestration were
reused without modification. No second indexer, retrieval RPC or M2 feature added.

## Connection and privacy

The factory accepts a trusted runner capability, never a DSN, arbitrary keyword
arguments, role/table identifier or user-selected database. It rejects inherited
PG/database/Docker overrides through the existing environment guard, requires Mac
Python 3.14.5/Psycopg 3.3.6, and rechecks authority and ownership before connection.
Fixed `host` and `hostaddr` are both `127.0.0.1`; only the exactly authorized numeric
port is accepted. There is no port fallback, DNS, IPv6 or production connection.

The host passfile contains **only the random restricted indexer credential**,
owned by the current UID, mode 0600, single link, in a private canonical 0700
outside-repository receipt directory. Admin and migration credentials travel to
the container through stdin tar bytes, never arguments/environment values/logs.
They remain in postgres-owned 0700/0600 files. The trusted host harness administers
the disposable database; the Python persistence connection receives only the
restricted indexer login and assumes only `digital_twin_indexer`.

Psycopg requires SCRAM-SHA-256, disables TLS/GSS negotiation for this local-only
synthetic transport, uses explicit timeouts and an idle autocommit connection.
Same-connection bound checks verify generated database name, nonce, actual login,
PostgreSQL 17.11 and pgvector 0.8.7 before setting the restricted role. The shared
store retains fixed bound SQL, JSONB/UUID/vector handling, separate source-state
commits, atomic evidence/readiness transactions and uncertain-COMMIT no-retry
behavior. Native diagnostics and passwords are never printed.

Only `tests/fixtures/cv/valid.md`, `tests/fixtures/courses/valid.md` and the existing
synthetic manifest are copied into a temporary workspace. Real CV/course inputs,
secrets and repository discovery are excluded. Embeddings use the existing
in-process deterministic fake provider. Ordinary `npm run rag:index` remains
prepare/rehearse-only; no live mode or environment toggle was added.

## Network and resource checks

A dedicated private bridge has IPv6 disabled, NAT gateway mode, inter-container
communication disabled and loopback default binding. Exactly one explicit mapping
`127.0.0.1:<authorized-port>:5432` is supplied. PostgreSQL listens on its container
interfaces so Docker can forward that mapping; SCRAM applies to every HBA rule.
There are no published wildcard/IPv6 ports, additional network memberships, host
bind mounts, Docker sockets, privileged mode or arbitrary execution arguments.

This is a normal user-defined NAT bridge, not Docker's `--internal` mode (which
can suppress host port publishing). Outbound connectivity is not claimed to be
blocked. No database/test operation requests external network access; synthetic
inputs and fixed operations remain mandatory. [Docker's port-publishing guidance](https://docs.docker.com/engine/network/port-publishing/)
documents localhost binding and the older-engine caveat;
[the upstream internal-network report](https://github.com/moby/moby/discussions/53256)
explains why the draft `--internal` choice was corrected before live testing.

Preflight requires already-running local Docker Desktop, `desktop-linux`, its
expected Unix socket and the authorization-bound daemon ID. Docker Engine must be
at least 28.0.0 because earlier versions have a known localhost-publishing exposure.
Only the exact cached image is accepted; `--pull=never`, no automatic start or pull.
Existing project test resources block creation; unrelated resources are not
adopted or mutated.

Requested `HostConfig.PortBindings` and effective `NetworkSettings.Ports` must both
match exactly. Independently, bounded `/usr/sbin/lsof` listener observations must
contain only IPv4 TCP `127.0.0.1:<port>` records. Missing/ambiguous observations,
extra ports, wildcard/IPv6 bindings, unknown network members, image changes or
unsafe host settings stop execution. Network/volume/container IDs, labels,
timestamps, mounts, consumers and credential/data-directory permissions are
rechecked independently against the durable receipt.

This is a developer-host trust boundary: other local users/processes can attempt
the localhost endpoint; the Docker administrator and current UID remain trusted.
Random restricted credentials, SCRAM, a dedicated single-container bridge and a
short resource lifetime limit that exposure. TLS-free loopback is accepted only
for synthetic local data. Historical native-library findings remain unresolved;
this scoped exposure acceptance does not clear those packages for deployment.
An actual wider interface, old engine, unexpected peer/resource or unsafe auth
configuration is a stop condition, not an accepted residual risk.

## Authorization, cleanup and recovery

A future **separate owner-approved execution** creates `authorization.json` outside
the repository in a private 0700 directory; file mode 0600. Nothing in this turn
creates a live authorization or reserves a port. Required exact fields:

- `scope: M1-07-local-synthetic`, `context: desktop-linux`, approved `image_digest`.
- Independently verified local `daemon_id` and one explicit integer `host_port`
  (1024–65535). The owner must name the port in the execution approval; 55432 in
  offline tests is synthetic, not a reservation or current permission.
- Timezone-aware `expires_at`, future and at most one hour away.
- `operations`: `create`, `start`, `bootstrap`, `migrate`, `test`, `cleanup`, in order.
- `synthetic_local_risk_accepted: true`, `docker_desktop_license_confirmed: true`.
- Exact `migration_sha256` for the three accepted migration names and `test_sha256`
  equal to `knowledge.local_profile.bindings()` over fixed reviewed inputs.

Unknown fields, changed bytes, scope changes, expired/replaced permission and
inherited overrides are rejected. Hashes cover migrations separately and the
existing SQL cases, indexer, adapter, synthetic fixtures, fake provider, contracts,
locks, source/revision/group/embedding logic, ownership/membership/security guards
and new local modules/tests. The retired image catalogs are not execution inputs.

Creation intent is fsynced before network/volume/container creation. Successful
responses are independently inspected before recorded identities are accepted.
Temporary publisher membership reuses durable intent, set-only/no-inherit grants,
verified revocation, unresolved journals and rejection of later elevated phases.
The indexer never receives publisher membership or administrative credentials.

On success or failure the runner attempts cleanup of exactly the recorded owned
resources: attest, stop its container, remove without force, verify absence, remove
its unused volume and empty network, verify absence. Cached images remain intact.
After verified cleanup it removes the host indexer passfile, clears in-memory
passwords and renames the current authorization to `authorization.revoked.json`.
Private nonsecret ownership/membership evidence remains for review. No prune.

Expiration or unresolved publisher state can deliberately block automatic cleanup;
the original receipt remains and another normal run is rejected. Abrupt termination
is not solved by `finally`. Separately authorized `M1-07-local-cleanup` permission
must bind `receipt_path`, `intent_sha256`, all recorded resource IDs/names and the
same daemon, image and port, with `operations: [cleanup]`. Cleanup-only cannot
create/start/index/bootstrap or issue SQL. Destruction of the exact database-bearing
resources may mark an unresolved membership journal **disposed**, never falsely
claim that membership was successfully revoked. Lost create/delete acknowledgements
or missing/mismatching resource identity fail closed for explicit recovery review;
there is no resource adoption or automatic write retry.

## Prepared live acceptance procedure — not executed

After separate approval, using the accepted project interpreter:

```sh
services/knowledge/.venv/bin/python -B -m knowledge.local_harness \
  --authorization-file /private/tmp/<private-run-directory>/authorization.json
```

One invocation performs one fresh disposable build, never an automatic retry. It
runs the original M1-06 suite, three ordered migrations and all 60 publication case
definitions through actual restricted logins. Actual SQL execution and expected
SQLSTATE assertion counts are collected; previous nominal case totals are not
assumed to equal calls executed. Then it runs existing
`exercise_synthetic_indexer()` against the real `PostgresCorpusStore`: new immutable
rows and exact JSONB/vector read-back, complete membership/groups, ready promotion,
bounded test-only lookup and wrong-release/fingerprint denials, repeat reuse with
no provider calls, changed revision coexistence and three injected failure paths.
Failures must preserve previous ready releases and roll back new evidence.
Publisher absence is independently checked after the indexer phase.

A first mandatory failure stops later phases; cleanup is still attempted. No
migration edits, expectation rewrites, permission weakening or automatic retry.
Report actual versions/counters/results and cleanup evidence after execution.
Standalone PostgreSQL does not establish hosted Supabase parity. A second build,
real corpus/Voyage transmission and expense, hosted connectivity and first real
publication remain separately authorized work.

## Offline evidence

Results and final inventory are recorded below. Fake lifecycle
and connection tests do **not** prove Docker networking, real libpq negotiation,
SQL transaction/RLS behavior, runtime package loading or actual cleanup.

### Commands and results

| Check                                                                      | Actual outcome                                                                                                                               |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused local, retired-profile, membership and PostgreSQL adapter tests    | 129 passed; final local-profile rerun: 61 passed in 3.07 s; fake connections/processes only                                                  |
| Full Python suite                                                          | Expanded full suite: **1,082 passed in 361.98 s**; initial run: 1,073 passed in 381.53 s                                                     |
| Full TypeScript suite (`npm test`)                                         | 479 passed, 16 files, 75.62 s                                                                                                                |
| `npm run typecheck`                                                        | Passed                                                                                                                                       |
| `npm run lint`                                                             | Passed, zero warnings                                                                                                                        |
| `npm run validate:cv`                                                      | Passed, 17 sections                                                                                                                          |
| `npm run validate:courses`                                                 | Passed, two eligible sources and one course                                                                                                  |
| `npm run validate:translations`                                            | Passed for en-US, pt-BR and it-IT                                                                                                            |
| `npm run format:check`                                                     | Passed; configured ignores preserve implementation-plan historical formatting                                                                |
| `uv lock --check --offline --project services/knowledge`                   | Passed, 39 packages; no dependency changes                                                                                                   |
| Python AST/tokenization/tabnanny                                           | Passed for five changed/new Python files; no new formatter installed                                                                         |
| Fingerprint parity                                                         | Actual Python 3.14.5 derived the accepted `107f40…e6c`; Python/TypeScript parity covered in regression suites                                |
| Storage/release schemas, normalization/chunking and authorization security | Covered by full Python and TypeScript regressions, not live SQL                                                                              |
| Protected inputs                                                           | Compared against initial 343-file SHA-256 snapshot: specification, M1-06 runner, content, migrations, locks and historical catalog unchanged |
| `git diff --check`                                                         | Passed                                                                                                                                       |

The expanded full run began before the final bridge compatibility correction.
The 61 local-profile tests were rerun against the final ordinary-private-bridge
configuration and passed; the remaining project components were unchanged. No
failed offline test or waived expectation is hidden by that correction. The
initial 1,073-test run preceded the last nine local security/recovery additions.

Commands used the existing `.venv/bin/python -B`, pytest configuration and pinned
Node 22.23.3/npm installation. Python runs set `PYTHONDONTWRITEBYTECODE=1`,
`PYTEST_DISABLE_PLUGIN_AUTOLOAD=1` and the approved `NODE_BINARY`. The existing
pytest autouse socket denial remained active. New Docker/lsof/database operations
were simulated by explicit fakes; no live permission file was created. No tests
claim to establish actual SQL, RLS, libpq authentication or network reachability.

The new profile binds **54 fixed paths**, plus the three migration hashes:

| Migration                                     | SHA-256                                                            |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `20261021000100_vector_store.sql`             | `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e` |
| `20261021000200_vector_store_permissions.sql` | `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077` |
| `20261022000100_corpus_publication.sql`       | `2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41` |

### Git inventory

Branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`. Nothing staged,
committed, pushed or deployed. The initial tree had 48 pending paths. This turn
changes nine paths (including four newly created paths):

- `IMPLEMENTATION_PLAN.md`
- `docs/indexing-setup.md`
- `docs/verification/M1-07-stage-c.md`
- `docs/verification/M1-07-local-integration.md` (new)
- `services/knowledge/src/knowledge/database_ownership.py`
- `services/knowledge/src/knowledge/local_profile.py` (new)
- `services/knowledge/src/knowledge/local_harness.py` (new)
- `services/knowledge/tests/test_local_database.py` (new)
- `services/knowledge/tests/test_stage_c_readiness.py`

The complete pending inventory includes earlier accepted uncommitted work:
**52 paths: seven tracked modifications and 45 untracked files**. In particular,
tracked dependency/M1-06 harness changes shown by Git predate this turn and were
not altered here. `M` means tracked modification and `??` means untracked:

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
?? docs/verification/M1-07-d84-security-assessment.md
?? docs/verification/M1-07-d85-follow-up.md
?? docs/verification/M1-07-local-integration.md
?? docs/verification/M1-07-runtime-readiness.md
?? docs/verification/M1-07-stage-a.md
?? docs/verification/M1-07-stage-b.md
?? docs/verification/M1-07-stage-c.md
?? docs/verification/M1-07-stage-c0.md
?? docs/verification/M1-07-stage-c1.md
?? docs/verification/M1-07-stage-c2-identities.json
?? docs/verification/M1-07-stage-c2.md
?? docs/verification/M1-07-stage-c3.md
?? scripts/rag-index.mjs
?? services/knowledge/docker/.dockerignore
?? services/knowledge/docker/stage-c-artifacts.json
?? services/knowledge/docker/stage-c-entry.py
?? services/knowledge/docker/stage-c-runtime.json
?? services/knowledge/docker/stage-c.Dockerfile
?? services/knowledge/docker/stage-c1-verification.json
?? services/knowledge/src/knowledge/corpus_preparation.py
?? services/knowledge/src/knowledge/corpus_store.py
?? services/knowledge/src/knowledge/database_connection.py
?? services/knowledge/src/knowledge/fake_embeddings.py
?? services/knowledge/src/knowledge/index_cli.py
?? services/knowledge/src/knowledge/indexer.py
?? services/knowledge/src/knowledge/local_harness.py
?? services/knowledge/src/knowledge/local_profile.py
?? services/knowledge/src/knowledge/postgres_store.py
?? services/knowledge/src/knowledge/publication_contract.py
?? services/knowledge/src/knowledge/publication_harness.py
?? services/knowledge/src/knowledge/publication_integration.py
?? services/knowledge/src/knowledge/publisher_membership.py
?? services/knowledge/src/knowledge/releases.py
?? services/knowledge/src/knowledge/stage_c_readiness.py
?? services/knowledge/tests/test_indexer.py
?? services/knowledge/tests/test_local_database.py
?? services/knowledge/tests/test_postgres_store.py
?? services/knowledge/tests/test_publication.py
?? services/knowledge/tests/test_publisher_membership.py
?? services/knowledge/tests/test_stage_c_readiness.py
?? supabase/migrations/20261022000100_corpus_publication.sql
?? supabase/tests/publication_cases.py
?? tests/fixtures/releases/manifest-v1.json
```

### Next approval and remaining limitations

No concrete blocking security defect was demonstrated by offline verification.
Runtime preflight must still reject old/remote engines, wrong image/database,
non-loopback listeners, unsafe SCRAM/HBA, unexpected bridge peers or unresolved
ownership/membership state. Known historical native findings remain accepted only
at the owner's stated synthetic local exposure, not cleared for production.

Approve **one fresh local synthetic integration run** with an exact IPv4 localhost
port, current 54-path/three-migration hashes, daemon/image identity, private
expiring authorization, creation/cleanup authority and scoped residual-risk
acknowledgment. Then verify actual Docker Desktop forwarding on the dedicated private
bridge, SCRAM negotiation, all migration/RLS tests, real adapter/indexer behavior,
rollback/readiness/idempotency/revision coexistence and exact cleanup. If local
Docker cannot expose this dedicated private bridge safely, stop for the observed issue;
no automatic network relaxation. A second run and all real corpus/Voyage expense,
privacy/publication or hosted Supabase activity need their separate approvals.
