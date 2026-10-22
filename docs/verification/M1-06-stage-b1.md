# M1-06 — Stage B1 isolated PostgreSQL harness preparation

October 21, 2026. Owner accepted offline hardening and authorized **B1 preparation
only**. **M1-06 remains In progress. B2 execution is unauthorized.** No Docker
process/daemon, PostgreSQL command or provider was contacted. No image, binary,
dependency or tool was installed/downloaded. SQL below is authored test code,
not executed evidence. Standalone PostgreSQL is a scoped testing environment;
Supabase PostgreSQL remains the approved application architecture.

## Durable ownership and cleanup-only recovery (D67)

October 21, 2026. Owner accepts D66 cleanup and authorizes **offline harness hardening
only**. No Docker daemon, container/image operation, SQL, hosted service or provider
request was made. No real B2/cleanup authorization or credential was created/reused.
All permission/receipt files used by tests are synthetic pytest temporary fixtures.
M1-06 remains In progress. This section supersedes older statements that durable
recovery/cleanup-only scopes do not exist; their real behavior remains unverified.

Existing approved Python 3.14.5 stdlib (`fcntl`, `os`, JSON/hash/path primitives),
pytest 9.1.1, pinned Node/Prettier and Docker-shaped fake transports suffice.
No new dependency, Skill, plugin, driver, Docker/Supabase tool or installation.
The project remains Supabase PostgreSQL/pgvector; no SQL/schema/storage contract change.

### Receipt lifecycle and protected storage

New `knowledge.database_ownership.Receipt` is created by Harness **before the first
volume/container creation**, after read-only preflight/collision checks. The path is
`<private-authorization-parent>/ownership-<generated-project>/receipt.json`, outside
the repository/general `.env`. Each directory is exclusively created 0700 and each
journal/lock/pending file is 0600, owned by the current UID. Existing directories
cannot be reused. Canonical nonsymlink paths, regular single-link files, size limits,
strict JSON shape and duplicate-key rejection prevent ambiguous inputs. Live file,
lock and directory inode changes are rejected. The receipt lock is held throughout
the live lifecycle or cleanup; a competing reader/writer fails closed.

The immutable intent contains: generated 256-bit execution/ownership nonce, project,
exact context/local Unix endpoint, independently observed daemon identity, approved
image digest/local identity, exact planned container/volume names and types, exact
allowed labels, originating B2 permission scope/expiration, creation timestamp and
network/port/privilege/mount/resource requirements. No passwords, provider tokens,
connection secrets, environment dumps, SQL, content or Docker credential config.

Each resource records `planned → creating → observed → removing → removed`.
`creating` is durable before its Docker create command. Immediately after creation,
independent inspection records actual container ID/creation timestamp or volume
name/creation/driver/scope/mountpoint, before full isolation attestation or credentials
are copied. Names alone never establish ownership. Actual identity metadata is retained
after removal. The volume has no Docker immutable UUID; its combined metadata/nonce
must match. Migration COMMIT receipts remain a separate mechanism, unchanged.

Updates hold an exclusive `flock`, verify the previous bytes/generation/identity,
write a new exclusive pending file, flush/fsync it, atomically replace the committed
journal and fsync the directory. Initial files and parent directory entries are
also synced. An envelope checksum and immutable-intent hash detect corruption;
checksums are **not signatures** against a hostile same-UID user/Docker administrator.
A stale pending file causes reopened recovery to stop for review. Receipts are retained
after cleanup; do not remove their private parent during authorization revocation.
For retention across OS temporary-directory cleanup, the owner must choose a persistent
private authorization parent outside Git. No universal power-loss/hardware durability
or transaction spanning Docker and the filesystem is claimed.

### Separate permissions and entry points — not executed

Normal B2 still requires the original exact `M1-06-stage-b2` scope, all original
acknowledgments/migration pins, private file checks and bounded expiration. It cannot
accept cleanup-only permission. Fresh preflight now pins daemon ID and local image
identity for subsequent operations. A new receipt is mandatory; legacy objects with
no creation receipt are never silently adopted.

Cleanup is a distinct `M1-06-cleanup` scope with **only** `["cleanup"]`, valid for at
most one hour. Exact required fields (no additional keys): `scope`, `operations`,
`expires_at`, `context`, `daemon_id`, `image_digest`, `receipt_path`, `execution_nonce`,
`intent_sha256`, `resources`. `resources` is exactly `{container: <recorded full ID or
null>, volume: <recorded volume name or null>}`. Values come from the protected receipt,
not caller ownership assertions. Null means creation was never independently recorded;
it never authorizes deletion by intended name. Original B2 expiration may be past,
but recovery requires **new explicit owner approval** and a fresh cleanup permission.
No usable authorization file was created by this offline increment.

Prepared entry point, **not executed**:

```sh
services/knowledge/.venv/bin/python -B -m knowledge.database_harness --cleanup-only --authorization-file /private/tmp/<new-owner-approved-private-directory>/authorization.json
```

Before process discovery the cleanup scope/expiration and receipt bindings must pass.
Every subprocess rechecks the permission, environment rejection and live locked receipt.
Cleanup constructs no Harness, database passwords or SQL client. Its fixed command
allowlist excludes create/start/stop/pull/exec/cp/prune, alternate targets and sensitive
inspect formats. Only the recorded immutable container ID and exact volume may be
removed, nonforced, following fresh matching context/daemon/image/timestamp/label/
mount/network/capability checks. Container must already be stopped; a running container
needs a separately reviewed stop decision, never cleanup-scope escalation. Volume
consumers must be exactly the owned stopped container before removal, then zero before
volume removal. Image is inspected and preserved, never deleted/downloaded.

Permission is consumed by unlink+parent fsync after a valid recovery run, including
failure/interruption paths the process can catch. A changed replacement permission
is never unlinked. A hard kill cannot guarantee revocation; expiration, exclusive
receipt locking, durable removing states and fresh owner review remain required.
Invalid permission/receipt rejected before run is not converted into usable authority.

### Crash, ambiguity and partial-failure behavior

- Create fails before any object exists: successful exact-name inventory checks can
  mark missing planned/creating resources removed; no deletion occurs.
- Docker succeeds but the process dies before actual observed identity is committed:
  an existing object in `creating` state is **ambiguous and untouched**, even with
  matching labels. Separate review is required; no discovery-and-adopt fallback.
- Capability/ownership/inspection failure: preserve the intent and any committed
  observed identities. Current unsafe or mismatched objects are not removed.
- Startup/migration/test failure or interruption: `run_rehearsal` preserves the original
  failure, records a safe failure category where possible, releases the journal lock
  and performs no automatic recovery. Receipt/release errors cannot replace the
  original error. Safe generated target IDs are reported without SQL/native errors.
- Before deletion: persist `removing`; after verified absence: persist `removed`.
  A crash after successful deletion can reconcile absence only with an existing
  durable removing intent. Unexpected absence from observed state fails closed.
- Partial cleanup: keep committed identities/states, consume attempted cleanup
  permission, require a new approval. Repeated approved cleanup is a verified no-op
  only if removed resource names/IDs remain absent. Replacements/conflicts stop it.
- Pending/corrupt/missing journal, revoked/expired permission, changed daemon/image,
  incorrect IDs/labels, unsafe mounts/network, consumer conflicts or concurrent local
  receipt use: fail closed, leave uncertain resources for review. No global Docker
  administrator lock or atomic Docker inspect/delete guarantee is claimed.

### Verification and remaining authorization

Focused offline suite: **322 passed in 6.25 s** (67 new recovery cases). **Full final Python regression: 675 passed in 200.41 s.** Python syntax/AST, full repository formatting and
`git diff --check` pass. Tests use deterministic fake Docker
observations and temporary filesystem fixtures; they prove neither actual Docker
cleanup nor PostgreSQL/RLS behavior. Socket denial and real Process discovery denial
remain intact. No standalone TypeScript suite needed: no TypeScript/public contract
changed; existing Python regression includes the cross-runtime contract oracle.

Focused command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_database_ownership.py services/knowledge/tests/test_storage_contract.py -q
```

Full regression uses the same prefix and pytest configuration without focused paths.
Before real use, separately authorize actual Docker receipt/metadata inspection,
creation/interrupt/recovery/permission-consumption tests, then B2 execution and
PostgreSQL 17.11/pgvector 0.8.7 migration/constraint/restricted-login RLS/rollback/two
fresh rebuilds. Hosted Supabase parity and complete image vulnerability analysis
remain unverified. D66 image-cache evidence is historical, not rechecked in D67.
M1-06 is not ready for final acceptance; no Done, commit, push or deployment.

Verified final source hashes:

- Harness SHA-256: `3de26d5f75dadd4f0111318d1e30593e2a2687082aa5cac4e93dff67fab76576`.
- Ownership module SHA-256: `7173405121024bdfe51be3fcc9a65581ca2f0871c10b925d7127fc70a7d24ffa`.

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; final total inventory
is one modified tracked file and sixteen untracked files, nothing staged. Byte
comparison against the pre-D67 snapshot confirms all other existing files unchanged;
only the two listed new ownership module/test files were added in this increment.

D67 changes exactly nine files:

- `services/knowledge/src/knowledge/database_harness.py`
- `services/knowledge/src/knowledge/database_ownership.py` (new)
- `services/knowledge/tests/test_database_harness.py`
- `services/knowledge/tests/test_database_ownership.py` (new)
- `IMPLEMENTATION_PLAN.md`
- `docs/database-setup.md`
- `docs/verification/M1-06-stage-b1.md`
- `docs/verification/M1-06-stage-b2.md`
- `docs/verification/M1-06-h5-readiness.md`

SQL migrations, database test definitions,
source/content/chunk/embedding contracts and identities, fingerprint, dependency
locks, socket-denial fixture and D08's five findings/original November 19, 2026 or
M1-17 deadline remain unchanged.

## Historical B1 scope, tooling and exact files

Read AGENTS, specification sections 9/16/18.2, task/H5/decision records, accepted
Stage A and H5 reports, guide, both migrations, fixture/validator/isolation code and
M1-04/M1-05 contracts. Reused available approved Python/Node tooling and prior
image research; inspected the session tool catalog. No relevant extra Skill,
DB connector, ORM, driver, SQL parser or Supabase CLI is needed. No React changes.

| Tool                                                   | Availability/scope/permissions                                                                                                                                                                         | Decision                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Python 3.14.5 stdlib and installed pytest 9.1.1        | Existing project environment; pure checks/fake transports under unchanged socket-denial fixture. No new dependency or network permission.                                                              | Reuse for B1.                          |
| Existing pinned Node 22.23.3/Vitest/type/lint/Prettier | Existing project dependencies, offline contract/content regression.                                                                                                                                    | Reuse for B1.                          |
| Docker Desktop 4.92.0 / CLI 29.8.0                     | Prior inspection evidence only. No process invocation in B1. Privileged daemon capability and image download require B2 approval.                                                                      | Prepared command boundary only.        |
| Official PG/pgvector image                             | Candidate digest accepted for planning, not a security clearance or startup authorization. PostgreSQL License for PG/vector plus base component licenses; local resource/registry/Desktop terms apply. | Existing research reused; no download. |

Seven files added/updated in B1:

| File                                                   | Result                                                                                                                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `services/knowledge/src/knowledge/database_harness.py` | Gated executable, fixed Docker subprocess boundary, independent observations, owned lifecycle, credential transport/bootstrap and guarded psql.                    |
| `services/knowledge/tests/test_database_harness.py`    | Offline authorization, effective-state, network, lifecycle, secret/redaction and failure tests. Real Process discovery is explicitly prohibited by this test file. |
| `supabase/tests/database_cases.py`                     | Actual PostgreSQL assertion definitions; no automatic pytest collection or import-time execution.                                                                  |
| `docs/verification/M1-06-stage-b1.md`                  | This report.                                                                                                                                                       |
| `docs/database-setup.md`                               | Current B1 entry point, authorization and no-network setup procedure.                                                                                              |
| `docs/verification/M1-06-h5-readiness.md`              | B1 supersession and remaining B2 security/parity gaps.                                                                                                             |
| `IMPLEMENTATION_PLAN.md`                               | D60 authorization/evidence; M1-06 stays In progress.                                                                                                               |

Both production migration files, existing `database_target.py`, storage validator,
seed, contracts, dependency manifests/locks and content are unchanged in B1.
The older unconditional execution-denial helper stays denied; this new runner
uses a separate, explicit authorization boundary for a container-local transport.
It does not weaken the prior host/port guard or introduce a hosted fallback.

## Executable entry and authorization boundary

Future B2 entry, **not executed**:

```sh
services/knowledge/.venv/bin/python -B -m knowledge.database_harness --authorization-file /private/tmp/<owner-private-approval-directory>/authorization.json
```

The authorization file is outside the repository and general `.env` configuration,
canonical/nonsymlink, a regular UID-owned 0600 file in a UID-owned 0700 directory.
It is rechecked before every subprocess, including cleanup; expiration/deletion
stops operations. It is an owner-local permission artifact, not a cryptographic
signature or resource ownership attestation. Do not use synthetic pytest approval
fixtures as owner permission. No usable B2 approval file was prepared by B1.

Required exact JSON fields (placeholders are intentionally unusable):

```json
{
  "scope": "M1-06-stage-b2",
  "context": "desktop-linux",
  "image_digest": "sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3",
  "expires_at": "<owner-selected timezone-aware timestamp, at most 24 hours away>",
  "operations": ["create", "start", "bootstrap", "migrate", "test", "cleanup"],
  "image_security_review_accepted": true,
  "supabase_parity_limit_accepted": true,
  "docker_desktop_license_confirmed": true,
  "migration_sha256": {
    "20261021000100_vector_store.sql": "<reviewed current file SHA-256>",
    "20261021000200_vector_store_permissions.sql": "<reviewed current file SHA-256>"
  }
}
```

Reviewed current migration bytes (unchanged in B1):

| File                                          | SHA-256                                                            |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `20261021000100_vector_store.sql`             | `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e` |
| `20261021000200_vector_store_permissions.sql` | `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077` |

Acknowledgments must follow the separate owner decision and image/license review;
setting booleans is not security verification. Missing, expired, overbroad,
extra-key, mismatched-digest/context or changed-migration authorization is rejected.
No target IDs, SQL, executable, image override, shell, env file, resume or linked
project can be supplied through configuration. No secrets are CLI arguments.
The no-argument path stops before Docker discovery. `--help` only prints usage.

The actual process executable is the existing Mac Docker Desktop binary at
`/Applications/Docker.app/Contents/Resources/bin/docker`, always with explicit
`--context desktop-linux`, no shell, a 90-second per-command timeout, captured
stdout/stderr and only HOME/PATH/LANG. No Linux-native Docker backend is claimed.
Inherited PG/DATABASE/SUPABASE/DOCKER/COMPOSE/DOTENV keys are rejected, including
case variants and POSTGRES/DB/RAG/DIRECT_URL/CONNECTION_STRING aliases; credentials
are not silently overridden. Duplicate authorization keys are rejected. The user Docker context
metadata is read solely for the explicit local context; general project secrets
are never loaded. No pull or daemon activation is implemented in the runner.

## Independent identity, effective isolation and lifecycle

The runner independently queries its selected context, requiring the exact local
`unix://<home>/.docker/run/docker.sock` endpoint. Remote/TCP/SSH and other contexts
fail. Daemon must report Linux amd64/x86_64 Docker Desktop, at least two CPUs and
3 GiB VM RAM. Host free disk and Desktop license are separate B2 checks. A missing
image/daemon is a stop condition, never an automatic pull/start.

Image inspection requires the exact repository manifest digest, Linux/amd64,
immutable image ID and expected entrypoint. The runner mints a random project,
nonce and resource names; successful absence queries precede creation. Container
ID comes from this instance's create response. No existing-resource or caller-ID
adoption is supported. Fresh volume labels and local driver without options are
verified. Random names/labels alone are insufficient: observations are gathered
again by the runner before connections, start, stop/removal and each SQL command.
Docker administrators are a trusted boundary; a hostile daemon/root user cannot
be defeated by these checks.

Requested resources: one container, one owned data volume, **no network resource
and no published ports**; `--network none`, no restart/autoremove, two CPUs/2 GiB,
no privileged mode, dropped capabilities except initialization's CHOWN,
DAC_OVERRIDE, FOWNER, SETGID and SETUID, and no-new-privileges. No host bind/socket
mounts. Effective container ID/image/name/labels, command, ports, network mode,
network membership/addresses, caps/security settings, limits and exactly the owned
data mount are independently inspected. Missing observations fail closed.
An EXPOSE-only `5432/tcp: null` is allowed; any published binding fails.

Docker [documents none networking as loopback-only](https://docs.docker.com/engine/network/drivers/none/).
The runner verifies effective none configuration and additionally reads actual
`/proc/net/dev`, IPv4 and IPv6 route files: only loopback is allowed. These checks
run after startup and before psql, not only against requested flags. No host or
external database connection is used: Docker exec runs psql at **container-local
127.0.0.1:5432**, on the recorded owned container. No alternate networking is
needed on the planned behavior; actual Docker/kernel behavior remains unverified
until B2. Stop rather than introducing a bridge/host-port fallback if checks fail.

The recorded container ID and fresh volume name are used for successful cleanup; volume labels are rechecked
and no remaining volume users are permitted. No prune, wildcard, label-only
cleanup, unrelated image deletion or network cleanup exists. Failure or mismatched
attestation leaves resources untouched; there is no automatic finally cleanup or
resume. An owner must separately inspect any leftovers before manual scoped
recovery. No host credential directory or Docker-global setting is modified.

## Credentials, bootstrap and migration compatibility

Secrets are fresh random hex values in memory, never real production credentials.
The new stopped container's public passwd entry supplies the postgres UID/GID.
An in-memory tar archive copies the bootstrap password and scoped pgpass via stdin
with preserved ownership: 0700 directory, 0600 regular files, in the container's
private writable layer. No host secret mount/file or general pgpass is used.
Runtime stat checks verify UID/mode/type before SQL. Successful container removal
removes these files; volume removal destroys test credential hashes/data.

The pinned image's entrypoint performs fresh-cluster setup at startup: this is
explicit **B2 database setup**, not a read-only command. INITDB requests SCRAM for
local and host authentication. PostgreSQL listens only on 127.0.0.1; statement
logging is disabled and statement-on-error logging suppressed. The runner never
reads Docker/container logs. psql receives a clean environment, fixed database and
login, password file, no password prompt/psqlrc and ON_ERROR_STOP; SQL/passwords
travel through stdin, not argv. Failure output is suppressed; expected failures
are checked by SQLSTATE, never full SQL/detail/rows.

Before bootstrap DDL, actual server identity must match the generated database,
postgres session, `server_version_num=170011`, and available vector 0.8.7. Initial
unguarded access permits only that fixed probe and, after a matching probe, the
fixed bootstrap script. After bootstrap, each psql session checks the database,
expected session user and protected admin-owned identity marker on the same
connection, before SET ROLE/test statements. No caller observation can substitute
for this check. Active extension, listen addresses and HBA methods are queried.

| Identity                     | Bootstrap privilege strategy                                                                                                                                                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Initial `postgres`           | Container bootstrap, extension installation, protected `harness.identity`, version/constraint observations only. Not used as RLS authorization evidence.                                                                                                                 |
| `digital_twin_owner`         | NOLOGIN/NOSUPERUSER/NOBYPASSRLS/NOCREATEDB/NOCREATEROLE/NOREPLICATION/NOINHERIT; owns application tables; receives public schema USAGE/CREATE and extensions schema/vector type USAGE. FORCE RLS remains effective for ordinary DML.                                     |
| `digital_twin_test_migrator` | Restricted NOINHERIT login; may SET ROLE owner, owns public schema for migration authority, receives extension schema/type USAGE WITH GRANT OPTION. No superuser, createdb/createrole, bypass or marker modification.                                                    |
| Indexer/runtime groups       | Same restricted NOLOGIN attributes, no group-to-group memberships. Production migrations supply application grants/policies; runtime remains denied.                                                                                                                     |
| `anon`, `authenticated`      | Restricted NOLOGIN groups, no membership in privileged groups; explicit separate restricted test logins. Emulates only the SQL role boundary.                                                                                                                            |
| Five restricted test logins  | Fresh SCRAM passwords; CONNECT only to owned DB, read-only protected identity marker, INHERIT FALSE / SET TRUE membership in exactly their designated group. No membership administration. Test sessions authenticate independently and explicitly SET ROLE their group. |

Standalone prerequisites faithfully represented: pgvector installed in
`extensions` at 0.8.7; required group roles and safe membership graph; migration
public-schema authority and grantable extension usage. Core SQL, pgvector types,
FK/CHECK/unique constraints, transactions and RLS are portable PostgreSQL.
No `auth` schema, auth.uid, PostgREST, Supabase SDK, service_role or RPC is required
by these migrations. No production migration was rewritten for this harness.

Supabase managed ownership/default grants, service_role behavior, auth/JWT role
mapping, API/schema exposure, platform extension packaging and hosted permissions
remain unverified. A passing standalone run cannot establish complete Supabase
parity. Production credentials and browser/runtime contracts are untouched.

## Real SQL definitions and evidence boundaries

`supabase/tests/database_cases.py` is executed only by the authorized CLI. Ordinary
pytest does not collect it. Imports do not start Docker or SQL. Fake process and
pure assertion tests validate runner decisions only; none is counted as a passing
PostgreSQL or RLS test. The ordinary suite's socket-denial fixture is unchanged;
B1 runner tests additionally prohibit real Docker Process construction.

Prepared actual SQL checks:

- Inject failure before COMMIT of 001; confirm all five tables remain absent.
  Apply 001. Inject failure in 002; confirm no partial policies/SELECT grants.
  Apply 002. Migration receipts advance only after successful explicit COMMIT.
- Verify five tables, 1024D vectors and FORCE RLS. Raw replay must fail visibly;
  two fresh complete lifecycle runs verify rebuild reproducibility.
- Authenticate each separate login; verify session/current identity and no
  superuser/bypass; reject unauthorized SET ROLE, role creation/grants, schema
  writes and identity-marker mutation. Owner DML is checked separately under
  FORCE RLS. All public/anonymous/authenticated/runtime table reads/writes denied.
- Rehearse the unchanged rollback-only synthetic seed and verify zero state;
  then persist only its synthetic rows inside the disposable DB. Verify counts,
  coexisting revisions, shared chunk keys/distinct version UUIDs and dimensions.
- Reject wrong dimensions, NaN/infinities, missing/malformed fingerprints,
  invalid UUIDs, duplicate PK/semantic identities, invalid locales/token bounds,
  missing raw/parser provenance, malformed JSON/reference arrays/group descriptors,
  missing preprocessing fingerprints and unsafe/out-of-range group positions.
- Verify invalid release states, denied ready/failed indexer INSERT/promotion,
  membership PK/FK/source uniqueness and fingerprint compatibility. SQL cannot
  recompute the complete embedding fingerprint; the unchanged Python contract
  validates derivation before fixture insertion, while SQL membership enforces
  matching stored spaces. No ready-release completeness/publisher is implemented.
- Verify indexer column-limited source sync and append-only restrictions;
  revoked-source document INSERT rejection; successful explicit transaction
  rollback. Constraint assertions using admin are separated from restricted-role
  authorization assertions.

There is no persistent production migration-history mechanism. Receipts are
in-memory test evidence, never automatic migration state: failed SQL yields no
receipt, and uncertain commit outcome stops the run without retry. Raw migration
transactions stay intact. Real atomicity, failure SQLSTATEs, grants, query behavior
and repeatability are unverified until B2; mocks/static text do not establish them.

## Image integrity, resources and B2 approval requirements

Candidate remains `pgvector/pgvector:0.8.7-pg17-bookworm`, Linux/amd64 manifest
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
Prior official manifest/config/source evidence supports PG 17.11 / pgvector 0.8.7;
no running version or signed source-to-image attestation was verified. See the
[H5 research](M1-06-h5-readiness.md) for index digest, package version, sources,
security fixes and limitations. Do not use CLI 2.121.0/pgvector 0.8.2 or substitute
an arbitrary image. No Supabase CLI is used or installed.

Before B2: owner must accept/resolve outstanding image provenance and whole-image
OS/security-review gaps, confirm current upstream advisories and Desktop licensing,
authorize activation only if needed, and approve the one pinned image download
(about 153 MiB compressed, plus unpacking). No dependency/client install is needed.
Budget two CPUs/2 GiB container RAM plus Docker overhead, at least 3 GiB VM RAM and
provisionally 3–5 GiB disposable disk. Actual Desktop/VM disk capacity must be
checked before startup. Prior daemon unreachable evidence is preserved; nothing
was contacted to refresh it in B1. No hosted account, provider or paid API needed.

B2 must explicitly authorize local Docker inspection and any necessary activation,
pinned download/integrity checks, fresh container/volume creation, credential copy,
startup/entrypoint initialization, extension/role/marker bootstrap, migrations,
restricted-session synthetic SQL/failure tests, two fresh rebuilds and exact-owned
stop/removal. Approve the standalone Supabase parity limitation and authorize the
private short-lived approval file only after those decisions. No host ports or
additional network/resource/privilege are included.

Expected Docker operations: context/info/image selected-field inspection; absence
lists; volume create/inspect; create stopped container; copy public passwd out and
private credential tar in; start; selected-field inspect and exec of fixed cat,
stat, readiness and env/psql executables; exact stop/rm/volume-rm. There is no pull,
network creation, shell-from-config, automatic daemon start, compose, CLI reset,
hosted linking or general cleanup in the runner. Pull/activation, if approved,
are separate preparation actions; use the exact digest, never a tag fallback.

Stop on authorization expiry/change, wrong context/daemon/image/architecture or
PG/vector version, insufficient resources, existing/ambiguous resource, unexpected
mount/capability/network/port, missing credential/identity proof, SQL/native error,
new privilege/tool/cost, unexpected network or unredacted diagnostic. No fallback.

## Actual offline verification

Commands used the existing pinned Node/knowledge environments, no installation:

| Check                                            | Actual result                                                                                                                                                                                                                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Final focused runner plus existing storage tests | **199 passed**, 2.43 s (69 new B1 cases plus 130 existing storage cases). Final focused run includes the owner extension-usage bootstrap correction.                                                                                                     |
| Full Python regressions                          | **552 passed**, 151.42 s. Prior intermediate full run: 545 passed before seven added alias/duplicate-key cases.                                                                                                                                          |
| TypeScript/Vitest                                | **479 passed / 16 files**, 85.78 s. Includes existing cross-runtime embedding fingerprint parity checks.                                                                                                                                                 |
| CV/course/source/translation validators          | Pass; unchanged CV hash, two eligible sources/one course, three current reviewed locales.                                                                                                                                                                |
| Typecheck/lint                                   | Exit 0, no lint warnings.                                                                                                                                                                                                                                |
| Python AST and StorageFixture JSON Schema        | Pass; no additional Python type checker/SQL parser installed.                                                                                                                                                                                            |
| Formatting/whitespace                            | Existing local Prettier and `git diff --check` pass after documentation edits.                                                                                                                                                                           |
| Socket-denied deterministic regeneration         | Normalization/chunk/fingerprint values unchanged below; no provider call.                                                                                                                                                                                |
| Preservation                                     | Start-of-B1 SHA-256 snapshot, exact D08 row and release-policy/checklist comparison with HEAD: pass; both migrations, accepted contracts/fixtures/guards, specification, source content/approvals and dependency manifests/locks unchanged. Index empty. |

Focused command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_storage_contract.py -q
```

Full pytest used the same prefix without the focused paths. Vitest used
`fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 UV_OFFLINE=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache npm test`.
Validation/type/lint/format scripts used the same pinned fnm Node. Reports from
fake Docker lifecycle tests are offline control-flow evidence only, never live
container/SQL/RLS results. Real database definitions were not run or reported as
passing, and no socket-denial protection was weakened.

Independent regeneration:

- Normalization newline SHA-256: `7af65d598e59b4e3dddae886018c00d70cb48afe471a1936ad387e108a8539a8`.
- Chunk artifact newline SHA-256: `ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8`.
- Derived embedding fingerprint: `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.

D08 retains its original five development-only findings, scope and **November 19,
2026 or M1-17, whichever first** deadline. No new dependency audit/waiver claimed.
M1-06 stays In progress; B2 remains separately authorized.

## Git and complete pending inventory

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; nothing staged.
There are fourteen pending files, including the previously accepted Stage A work:

| State     | Exact path                                                        |
| --------- | ----------------------------------------------------------------- |
| Modified  | `IMPLEMENTATION_PLAN.md`                                          |
| Untracked | `docs/database-setup.md`                                          |
| Untracked | `docs/verification/M1-06-stage-a.md`                              |
| Untracked | `docs/verification/M1-06-h5-readiness.md`                         |
| Untracked | `docs/verification/M1-06-stage-b1.md`                             |
| Untracked | `services/knowledge/src/knowledge/database_harness.py`            |
| Untracked | `services/knowledge/src/knowledge/database_target.py`             |
| Untracked | `services/knowledge/src/knowledge/storage_contract.py`            |
| Untracked | `services/knowledge/tests/test_database_harness.py`               |
| Untracked | `services/knowledge/tests/test_storage_contract.py`               |
| Untracked | `supabase/migrations/20261021000100_vector_store.sql`             |
| Untracked | `supabase/migrations/20261021000200_vector_store_permissions.sql` |
| Untracked | `supabase/tests/database_cases.py`                                |
| Untracked | `supabase/tests/synthetic_seed.py`                                |

No commit, push, deployment, production operation or downstream task advance.
