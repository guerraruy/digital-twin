# M1-06 — Stage B2 isolated PostgreSQL/pgvector verification

## Final acceptance (D77)

October 22, 2026: explicit owner approval and independent offline completion
review recorded. **M1-06 is Done**; see the [consolidated acceptance report](M1-06.md).
The following D76 execution and earlier incident records are retained unchanged
as historical evidence. No Docker/PostgreSQL operation was performed for D77.
Hosted Supabase provisioning, credentials and platform parity remain pending
separate authorization; full image vulnerability analysis remains unavailable.
M1-07 and later tasks remain unstarted and require their own authorization.

## Current Stage B2 completion: two complete isolated builds passed (D76)

October 22, 2026. Owner approves D75 fixture correction/audit and explicitly
authorizes one fresh B2 execution with two planned independent builds. **Stage B2
completed successfully. Each build passed all 208 acceptance SQL cases and guarded
cleanup. M1-06 remains In progress pending separate final owner acceptance.**
No source, test, migration, expectation or guard was changed during execution.
No failed operation was retried. Historical D72/D74 failures remain below.

### Fresh preflight and approved tools

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; the complete
**21 pending paths** were reviewed as M1-06 work (unchanged inventory below),
nothing staged. Fresh fixture/storage/harness/ownership/network tests: **469 passed
in 22.45 s**. D75's **822 full Python tests** remain historical; source bytes are
unchanged and this increment edits documentation only. Existing approved Docker CLI,
Python/uv/pytest and local Node/Prettier suffice; no new Skill/plugin/tool/dependency,
installation, provider request or external database connection.

| Mandatory preflight        | Actual observation                                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Context / endpoint         | `desktop-linux`; `unix:///Users/ruyguerra/.docker/run/docker.sock`                                                     |
| Local daemon               | `a83a090f-8b22-490a-b924-ee2942685ca5`; Docker Desktop, Linux x86_64                                                   |
| Docker CLI / server        | **29.8.0 / 29.8.0**                                                                                                    |
| Daemon resources           | 12 CPUs; 8,321,871,872 bytes RAM                                                                                       |
| Host free disk             | 158,215,794,688 bytes                                                                                                  |
| Prior disposable resources | No containers or local volumes; no Digital Twin test/probe resources                                                   |
| Executable/helper          | Existing fixed Docker.app Docker CLI/desktop credential helper; canonical/executable and not group/world writable      |
| Child environment          | Fixed reviewed PATH; inherited DB configuration rejected; no general project `.env` loaded                             |
| Cached image               | `pgvector/pgvector:0.8.7-pg17-bookworm` candidate, selected only by immutable digest; Linux/amd64; expected entrypoint |
| Image ID / RepoDigest      | Match `sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`                                        |

The actual image reference was
`pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
**Zero downloads, pulls, alternative images, registry authentication changes or
new dependencies.** Owner's Docker Desktop free-license acknowledgment and scoped
residual image-security/Supabase-parity acceptance were recorded in the new private
permission. No new material security/isolation issue was observed. This reuses the
documented image review; a complete vulnerability scan remains unavailable and no
vulnerability-free claim is made.

### Fresh authorization and durable ownership

One new private **45-minute** `M1-06-stage-b2` permission covered exactly the planned
two builds, pinned operations/context/image/migration hashes and accepted conditions.
No revoked permission was reused or expiry bypassed/extended. Each new Harness
created a fresh execution/ownership nonce and protected creation-intent receipt
**before resource creation**, binding the expected local daemon, image, intended
names/types/labels, isolation and originating permission scope/expiration.
Canonical 0700 directories/0600 files, exclusive locking, checksums, fsync and
atomic updates stayed enforced. Actual immutable identities/timestamps were
independently inspected and recorded immediately after creation, then freshly
rechecked before SQL and cleanup. Receipt alone was not treated as current identity.

| Owned resource                  | Build 1                                                            | Build 2                                                            |
| ------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Container name                  | `digital-twin-test-0adb7bfaf01737925335bbf1`                       | `digital-twin-test-1a3fe926164aa721a6205c64`                       |
| Immutable container ID          | `44bc39e7b2a710895e8c4533dc75ea1fabfe57435f1fcba07a6499bade4610ef` | `10a84e3fb9b62d50cd3fd8439d13871790b27b9da2255746a144bc1eec2af406` |
| Container created UTC           | `2026-10-22T09:15:55.078495576Z`                                   | `2026-10-22T09:19:56.079371583Z`                                   |
| Exact local volume              | `digital-twin-test-0adb7bfaf01737925335bbf1-data`                  | `digital-twin-test-1a3fe926164aa721a6205c64-data`                  |
| Volume created UTC              | `2026-10-22T09:15:54Z`                                             | `2026-10-22T09:19:55Z`                                             |
| Receipt generation / failure    | **8 / null**                                                       | **8 / null**                                                       |
| Final container / volume states | **removed / removed**                                              | **removed / removed**                                              |

Both volumes used local driver/scope and their independently verified mountpoints
`/var/lib/docker/volumes/<exact-volume-name>/_data`. Fresh nonces, container IDs,
volumes and generated database names were distinct; no shared/legacy volume was
adopted. Build 1 cleanup finished before build 2 resource creation.

### Actual versions, migrations and case 188

**Both builds** authenticated to their exact dedicated database, verified
PostgreSQL **17.11** (`server_version_num=170011`), available **pgvector 0.8.7**,
and activated extension **0.8.7** in `extensions`. SCRAM-only HBA, loopback listener,
restricted login properties/memberships and migration ownership were verified.
Separate sessions used actual migration/indexer/runtime/anonymous/authenticated
login identities; administrator results were used only for constraint/catalog checks.

Both unchanged migrations committed in order in **each** fresh build:

1. `20261021000100_vector_store.sql` — SHA-256 `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e`.
2. `20261021000200_vector_store_permissions.sql` — SHA-256 `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077`.

That is **four successful versioned migration applications total**, plus the
separate planned injected-failure/replay tests below. No migration file was edited.

**Corrected case 188 returned exactly `23503` in both builds.** The fixture used
absent UUID `00000000-0000-4000-8000-00000001869f`, existing release `b` repeated
64 times and existing source `course-synthetic`, with both membership unique keys
free. Those construction preconditions were checked; valid parent rows were seeded
and verified before the actual administrator INSERT. No secondary uniqueness
collision or alternate accepted SQLSTATE. Constraint identity under test is the
migration's composite `(document_id, source_id) → documents(id, source_id)` FK;
no unrestricted native error/DETAIL was retained or needed.

JSONB string/number/array/bad-object shapes returned **23514**, SQL NULL **23502**,
and the distinct malformed JSON parser case **22P02**, in **both** builds.

### Complete real acceptance results

These are sequential guarded SQL cases, not pytest database counts. Every one of
the full 208 cases ran again on each build; no earlier case was skipped on the
strength of previous evidence.

| Evidence unit                                   | Executed | Passed  | Failed | Skipped | Not reached |
| ----------------------------------------------- | -------- | ------- | ------ | ------- | ----------- |
| Build 1 acceptance SQL                          | **208**  | **208** | **0**  | **0**   | **0**       |
| Build 2 acceptance SQL                          | **208**  | **208** | **0**  | **0**   | **0**       |
| Acceptance total                                | **416**  | **416** | **0**  | **0**   | **0**       |
| Bootstrap/version SQL, separately               | **10**   | **10**  | **0**  | **0**   | **0**       |
| Returned-result/receipt comparisons, separately | **78**   | **78**  | **0**  | **0**   | **0**       |

Each build had 213 successful guarded SQL calls (208 acceptance + 5 bootstrap)
and 39 successful result comparisons. Comparisons are not added to SQL totals as
extra database tests. **166 negative SQL cases passed per build** (332 total);
expected errors are successful negative evidence, not failed tests:

| Validated expected SQLSTATE            | Per build | Both builds |
| -------------------------------------- | --------- | ----------- |
| `42501` restricted privileges/policies | 109       | 218         |
| `23514` CHECK                          | 35        | 70          |
| `23502` NOT NULL                       | 5         | 10          |
| `23505` uniqueness                     | 6         | 12          |
| `22000` invalid vectors                | 5         | 10          |
| `22P02` malformed UUID/JSON            | 2         | 4           |
| `P0001` injected migration failure     | 2         | 4           |
| `42P07` raw migration replay/drift     | 1         | 2           |
| `23503` corrected document/source FK   | 1         | 2           |

### RLS, integrity, rollback and repeatability evidence

Both fresh builds verified all five tables, owner and ENABLE/FORCE RLS catalog
flags; valid `vector(1024)` storage; 1023/1025 dimensions and NaN/±Infinity rejection;
document revision coexistence and distinct version-specific chunk UUIDs; duplicate
identities; required digest/fingerprint shape, locale and token bounds; structured
provenance/context-group metadata; safe bigint group positions; release state,
FK and unambiguous membership integrity; incompatible fingerprint membership denial.
These SQL checks complement existing offline canonical-hash contracts; they do not
claim PostgreSQL recomputes canonical chunk/group/content hashes.

Real restricted-login results, fully reached in both builds:

- Anonymous/generic authenticated/runtime SELECT/INSERT/UPDATE/DELETE on every
  application table and release promotion denied. Runtime remains without direct
  table privileges or a retrieval RPC at this milestone.
- Correct role membership/SET ROLE and NOSUPERUSER/NOBYPASSRLS/nonadministrative
  properties; forbidden role escalation, role creation, schema DDL and marker writes
  rejected. Privileged administrator sessions were not substituted for these tests.
- Indexer valid seed/read/preparation allowed; immutable source columns, document/
  chunk mutation, table DELETE/TRUNCATE and ready/failed/promotion operations denied.
- FORCE RLS actually applied to the restricted migration login after SET ROLE owner:
  seeded sources invisible and INSERT denied. This is separate from table ACL denial.
- Valid-key membership under the wrong release fingerprint rejected; revocation
  followed by document INSERT returned `42501`. The D75-documented permission/key
  overlap therefore produced the required real denial in both runs.

Rollback/failure safety in each build:

- Injected failure before migration 001 COMMIT returned `P0001`; all five tables
  remained absent and success receipts empty.
- Injected failure before migration 002 COMMIT returned `P0001`; no partial policies
  or indexer SELECT grant persisted, and only 001 had a success receipt.
- Normal migrations then committed and recorded ordered success; raw replay of 001
  rejected drift with `42P07` without changing the success list. Planned negatives
  were not retries of unexpected failures.
- Synthetic seed default rollback left zero sources; deliberate valid seed then
  committed; final independent `rollback-source` INSERT/ROLLBACK left no such row.

**Fresh-build repeatability passed:** build 1 was completely cleaned before build 2;
distinct databases/volumes/nonces replayed all 208 cases. The two complete sanitized
SQL case audits (identity, source location, expected state and validated outcome)
were identical, as were migration order, JSON/FK results and returned-result counts.
There are **no skipped, blocked or unimplemented cases in the approved 208-case
procedure**. Hosted-platform and downstream behavior excluded below is not counted
as tested. D75's fixture-overlap limitations are retained, with exact real outcomes
now verified rather than inferred from offline construction.

### Runtime isolation and cleanup

Each new running container independently passed the existing rtnetlink predicate:
**10 links, 2 loopback addresses, 4 local loopback routes, 5 default rules**.
Nine extra kinds `ipip`, `gre`, `gretap`, `erspan`, `vti`, `vti6`, `sit`, `ip6tnl`,
`ip6gre` matched their exact dormant profiles, administratively DOWN with no
addresses/routes; loopback was correctly configured. Fresh dumps were recollected
at attestation, not replaced by prior probe observations.

Docker `--network none`, no host ports/external attachments/privilege/Docker socket/
bind mounts, approved restricted capabilities, 2 CPU/2 GiB limits, exact owned volume,
image/labels/identity and credential permissions were independently checked before
startup/SQL and running cleanup. PostgreSQL operated only container-locally with
fresh synthetic SCRAM credentials. No general `.env`, production credentials,
real corpus, external provider or hosted database.

**Both guarded cleanups passed:** fresh attestation, graceful exact-container stop,
stopped identity recheck, non-force exact container removal, fresh volume metadata/
zero-consumer check, non-force exact volume removal and absence verification.
No prune, force deletion, cleanup-only permission, legacy adoption or unrelated
resource operation was used. Both protected receipts remain generation 8 with no
failure, immutable metadata and both resources removed.

Final **read-only** postflight reverified local context/endpoint/daemon, **zero
containers and zero volumes**, exact approved cached image preserved and execution
permission absent. The only mutations were the two independently attested resource
pairs; unrelated Docker resources were untouched. Permission was revoked/removed in
`finally` at **09:23:16 UTC**, before expiry. No continuing execution authority.

### Evidence, preservation and acceptance readiness

Actual attempt ran **09:15:50–09:23:16 UTC**. Build 1 acceptance ended 09:19:49,
cleanup 09:19:54; build 2 acceptance ended 09:23:11, cleanup 09:23:16.
Sanitized audit/postflight and protected receipts remain outside Git at
`/private/tmp/digital-twin-b2-d76-j4anpvos`; temporary files may be cleared by the OS,
so this Markdown retains essential identities/counts/results. No password, private
permission contents, arbitrary SQL/native DETAIL or environment dump is embedded.
Private observation driver called unchanged guarded Harness stages and recorded
safe counters/source locations/states only; the harness still validated every result.

D76 changes **only four documentation paths**: `IMPLEMENTATION_PLAN.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/verification/M1-06-h5-readiness.md`,
`docs/database-setup.md`. Formatting/whitespace/protected-byte verification:
**passed** (full Prettier, `git diff --check`, protected-byte comparison, exact D08 row, receipt nonce/permissions and empty-index checks). Migrations, implementation/tests, source/content/chunk/
revision/group identities and hashes, approved fingerprint, seed and locks unchanged.
D08 retains its exact five development-only findings and original **November 19,
2026 or M1-17, whichever occurs first** reassessment deadline. No task/release
checkbox changed, later work, staging, commit, push or deployment.

**Technically ready for final owner acceptance of M1-06's scoped isolated vector-store
work. M1-06 remains In progress until that separate decision.** The local H5 database
verification evidence is now complete for the approved standalone harness scope.
This does **not** establish full hosted Supabase parity: Supabase auth/PostgREST/
service-role/platform configuration and hosted credentials were not connected or
tested. Supabase visitor-role behavior here is explicitly emulated. No Supabase CLI
was installed/used; the application architecture remains Supabase PostgreSQL/pgvector.
M1-07 real ingestion/release publication and M1-08 retrieval RPC remain unimplemented
and unauthorized. Full image vulnerability analysis remains unavailable under the
owner's scoped residual acceptance. No broader production/security exception.

Git `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; **21 pending paths**
(one tracked modification, twenty untracked), nothing staged. Complete inventory
remains the D72 list plus the D73 fixture test module, preserved below. Stop here;
no further database operation or commit is authorized by these passing results.

## Current offline FK fixture correction and complete case audit (D75)

October 22, 2026. Owner accepts D74's partial real evidence and authorizes offline
FK-fixture correction and a systematic audit, with tests/documentation only.
**Correction implemented; M1-06 remains In progress. No Docker/PostgreSQL contact,
SQL execution, new operational authorization, image/download/install, provider or
hosted access occurred. Another B2 execution is not authorized.**

### Confirmed collision and exact correction

D74's acceptance case **188** (formerly `database_cases.py:183`) expected `23503`,
received `23505`. Migration 001 lines 200–206 require an existing release and
composite `(document_id, source_id)` document reference, plus uniqueness of
`(corpus_release_id, document_id)` and `(corpus_release_id, source_id)`.
The old probe copied a seeded membership and changed only document UUID; it also
collided with an existing release/source pair. D74's real `23505` and static seed
reconstruction agree. The schema correctly rejects this mixed-invalid row; it did
not independently test the intended FK. No schema defect or SQLSTATE-priority
assumption is used to justify a change.

New small pure helper **`missing_document_member(rows)`** retains the deterministic
absent UUID `00000000-0000-4000-8000-00000001869f`, verifies it is absent from seeded
documents/memberships, and selects the lexically first existing release/source pair
not occupied by membership. In the current seed this is release **`b` repeated 64
times** and **`course-synthetic`**. Both parent identities exist; both unique keys
are free; required values are non-null/valid text/UUID; only the document/source
FK is invalid. Helper fails closed on reserved-ID collision or exhausted pairs,
never invents a parent, never mutates seed rows, and is independent of row ordering.

Case 188 still executes as the administrator for constraint-only evidence and still
expects **`23503`**. No RLS/constraint weakening, new SQL setup or altered expected
state. Comparison against the before-edit construction proves **only case 188 SQL
changed out of 208**, including byte-identical first 187 previously passing SQL
statements. All 208 expected outcomes remain unchanged. No existing source/revision/
chunk/group/hash/fingerprint/seed identity changed; this helper only assembles the
negative probe from existing parents and its original absent-document UUID.

### Systematic audit: 208 cases / 166 negative cases

Audited **all 208 distinct prepared SQL cases per build**, including every **166
expected rejection** and 42 success/result probes. Prior D74's failed case 188 and
**all 20 unreached cases 189–208** received explicit key/reference/order review.
The second build uses the same 208 definitions in an entirely fresh environment;
416 planned executions are not 416 distinct fixtures. No simulated case is counted
as an executed database test.

Common state/order rules used in the ledger:

- **A:** bootstrap exists, no application schema initially; migration fault/replay
  sequences intentionally transition/check that state. Every injected failure closes
  its transaction before the next operation; fresh builds start from A again.
- **B:** both migrations exist, application tables empty. Permission tests use
  valid synthetic row shapes; some child parent rows are deliberately not yet
  inserted. They assert `42501`, not an FK or CHECK outcome. If another error wins,
  the mandatory test must fail, never accept a fallback state.
- **C:** deterministic valid seed committed after the rollback rehearsal. Its
  parent references, semantic keys, UUIDs, metadata and fingerprint validate through
  existing storage contracts. Copied chunk negatives also retain chunk-key and group-
  position unique tuples unless the mutated field changes them. Each negative INSERT is a separate guarded session;
  failed statements must not persist rows. Duplicate probes intentionally reuse seed.
- **D:** case 190 adds the separate indexing release with incompatible fingerprint.
  Its ID has no seed collision; subsequent cases can refer to it.
- **E:** case 205 revokes the seeded source; case 206 must follow it. Case 207 uses
  an independent new source ID/path and explicit rollback; 208 checks absence.
- All phases are recreated in each fresh database; no generated DB name, prior run,
  persistent fixture mutation or random row identity is required. Two independent
  complete offline constructions produce byte-identical ordered statements.

Every expected-rejection case is covered below. Ordinals refer to stable constructed
SQL calls, including the two normal migration calls, not source line numbers.
Each row records boundary/state, invalid condition, other possible rejections and
state dependency; the common phase rules supply order and both-build requirements.

| Case ordinals              | Intended boundary / SQLSTATE                      | Invalid condition and other-constraint review                                                                                                                                                                                              | State |
| -------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| 1, 8                       | Injected migration failure / `P0001`              | Explicit fault before COMMIT; ordered prerequisite schema/roles valid; full rollback checks follow                                                                                                                                         | A     |
| 15                         | Schema drift / `42P07`                            | Raw migration replay intentionally finds existing objects; not an idempotent success                                                                                                                                                       | A → B |
| 23–24, 32–33, 41–42, 50–51 | SET ROLE escalation / `42501`                     | Indexer/runtime/anon/auth attempt postgres/owner; no row or key mutation                                                                                                                                                                   | B     |
| 25, 34, 43, 52             | Role creation / `42501`                           | Same restricted identities lack CREATEROLE; forbidden role remains absent after each expected failure                                                                                                                                      | B     |
| 26, 35, 44, 53             | Schema CREATE / `42501`                           | Restricted group lacks CREATE; no existing forbidden table or input-value conflict                                                                                                                                                         | B     |
| 27, 36, 45, 54             | Membership elevation / `42501`                    | Attempt owner-role grant without administration privilege                                                                                                                                                                                  | B     |
| 19, 28, 37, 46, 55         | Harness marker write / `42501`                    | All five restricted logins lack UPDATE; existing marker is otherwise valid                                                                                                                                                                 | B     |
| 56–75, 77–96, 98–117       | Table ACL / `42501`                               | Anonymous/authenticated/runtime × five tables × SELECT/DELETE/UPDATE/INSERT; valid syntactic statements, some child FKs absent pre-seed; not isolated row-constraint probes                                                                | B     |
| 76, 97, 118                | Visitor/runtime promotion / `42501`               | UPDATE to an allowed enum value denied by privilege; empty-table state must not make permission check succeed                                                                                                                              | B     |
| 123, 125, 127, 129, 131    | Duplicate identities / `23505`                    | Exact row duplication on all five tables; may hit several UNIQUE keys, intentionally tests uniqueness family, not one named key; valid parent/shape/policy state                                                                           | C     |
| 134–138                    | Vector validation / `22000`                       | 1023/1025 dimensions, NaN/±Infinity; fresh UUID but stable document/group keys also occupied; parser/type error is asserted, not uniqueness coverage                                                                                       | C     |
| 139                        | UUID parser / `22P02`                             | Invalid UUID text; cannot form a UUID key, all other base values remain valid                                                                                                                                                              | C     |
| 140                        | Vector fingerprint required / `23502`             | SQL NULL fingerprint, fresh UUID; required-column failure, no NULL-to-string conversion                                                                                                                                                    | C     |
| 141–144                    | Fingerprint/locale/token CHECK / `23514`          | Invalid digest, fr-FR, 0/801 tokens. Locale also disagrees with metadata/document-locale FK; some group keys collide. D74 verified expected CHECK family; no claim to isolated named CHECK/FK precedence                                   | C     |
| 145                        | JSON parser / `22P02`                             | Separate raw malformed JSON text; no table keys or RLS involved                                                                                                                                                                            | C     |
| 146                        | Metadata required / `23502`                       | SQL NULL, deliberately distinct from JSON null; seeded UUID can also duplicate, not an isolated uniqueness probe                                                                                                                           | C     |
| 147–150                    | Metadata shape / `23514`                          | Valid JSON array/string/number/bad object; base identity also duplicates. Explicit JSON encoding preserved; D74 verified these exact CHECK-family results                                                                                  | C     |
| 151–160                    | Provenance CHECK / `23514`                        | normalized_refs None/object/string/empty/invalid entries/blank; keys otherwise copied, deliberate duplicate identity retained; D74 verified                                                                                                | C     |
| 161–171                    | Context metadata CHECK / `23514`                  | preprocessing fingerprint None/invalid/number; missing tokenizer; invalid unit/policy/ordered keys. Other metadata equalities can fail within same CHECK; duplicate UUID retained; D74 verified                                            | C     |
| 172–175                    | Ordered position CHECK / `23514`                  | -1/int32 edge/overflow/int53 maximum; group position mirrored into metadata; CASE bounds, not unsafe integer narrowing; duplicate UUID retained; D74 verified                                                                              | C     |
| 176–177                    | Document provenance NOT NULL / `23502`            | Missing raw hash/parser fingerprint; existing document/revision keys duplicate. D74 verified required-column result; not a uniqueness test                                                                                                 | C     |
| 179                        | Owner FORCE RLS INSERT / `42501`                  | Valid seeded source repeated through restricted owner role, so uniqueness would also reject if policy permitted; D74 verified actual policy denial                                                                                         | C     |
| 180–182                    | Immutable source columns / `42501`                | UPDATE id/kind/path to same values; data remains valid, only column privilege is invalid                                                                                                                                                   | C     |
| 183–184                    | Release fingerprint / `23502`, `23514`            | NULL/invalid digest on existing release identity; indexer indexing-state policy satisfied; D74 verified errors despite duplicate ID                                                                                                        | C     |
| 185                        | Release enum / `23514`                            | Invalid `published` status under admin; release ID also duplicates; D74 verified CHECK family                                                                                                                                              | C     |
| 186–187                    | Release insert policy / `42501`                   | Ready/failed enum is schema-valid but indexer cannot insert it; duplicate ID secondary; D74 verified policy denial                                                                                                                         | C     |
| 188                        | Document/source FK / `23503`                      | **Corrected:** absent UUID, existing release/source, free PK/release-source unique pair; no other row-key/reference defect                                                                                                                 | C     |
| 189                        | Ambiguous release revision / `23505`              | Valid second CV revision moved into first release: PK free, composite FK valid, compatible vectors/indexing/approved source; only release/source UNIQUE conflict                                                                           | C     |
| 191                        | Fingerprint membership policy / `42501`           | Existing document/source and new release with different fingerprint; all FK/UNIQUE keys valid, no matching vectors. Must follow successful case 190                                                                                        | D     |
| 192, 194, 196, 198, 200    | Indexer DELETE / `42501`                          | Missing DELETE privilege/policy on each table; no new malformed row; reference restrictions secondary if access were granted                                                                                                               | D     |
| 193, 195, 197, 199, 201    | Indexer TRUNCATE / `42501`                        | Missing TRUNCATE privilege; FK dependencies are secondary, no data/key construction. Real restriction result still pending                                                                                                                 | D     |
| 202–204                    | Indexer immutable docs/chunks/promotion / `42501` | UPDATE same metadata/content or valid ready enum; missing UPDATE privileges; otherwise valid row values                                                                                                                                    | D     |
| 206                        | Revoked-source document policy / `42501`          | Reuses a structurally valid seeded revision after its source is revoked, so ID/revision uniqueness also conflicts. Explicit permission test, not an FK test; real denial versus secondary error still pending; no alternate state accepted | E     |

The retained overlaps are explicit: cases that already passed are not arbitrarily
rewritten. No offline assertion establishes SQL constraint evaluation order or
predicts an unexecuted permission result. Several retained tests verify an error
**family** or privilege rather than a particular named constraint. Their secondary
key/data conflicts cannot make a wrong SQLSTATE pass: the guarded runner requires
the exact expected state and stops otherwise. D74's exact observations remain
historical evidence, not a general precedence guarantee. Case 188 was different:
its unrelated uniqueness conflict actually prevented the intended FK result and
has now been removed. **No additional definite serialization/key/reference defect
was established in the other 207 cases; no additional production fixture changed.**

### Audit of successes, order and two-build determinism

The 42 success/result probes were reviewed for migration ordering, expected catalog/
role observations, seed rollback then commit, positive table/vector/revision counts,
owner-filtered read, wrong-release setup, revocation update and final rollback.
For cases 189–208 specifically, regressions establish:

- Ambiguous-membership probe has valid FK/PK and only the intended release/source
  UNIQUE conflict; its release/fingerprint/source preparation predicate is satisfied.
- Wrong-space release uses unused `c`-64 identity and `d`-64 fingerprint, valid
  indexing/object manifest. Membership has valid parents/free keys but no compatible
  vector. Setup precedes denied membership INSERT; no constraint-order assumption.
- Later delete/truncate/update tests have valid statements and real restricted
  identities; no accidental malformed JSON introduced by the earlier correction.
- Revocation precedes document INSERT; its deliberate duplicate-record permission
  overlap is recorded above. Offline review cannot confirm its actual `42501`.
- `rollback-source` and its course path are unused, valid source values. The explicit
  rollback statement precedes the administrator absence check and is independent
  of the earlier revoked canonical source.

Fixed synthetic IDs may repeat across **different fresh databases**, with each
state transition recreated independently. Existing seed generation and source/hash/
fingerprint derivation stay unchanged. Errors cannot be treated as harmless setup
success; real failure must still stop the run before a second build.

### Offline verification and preserved real evidence

Added **10 focused regressions** in `test_database_cases.py`: exact single-FK-defect
preconditions, reproduction of old dual collision, row-order independence, document/
membership reserved-UUID collision rejection, exhausted-pair rejection, unambiguous
unique probe, valid-key incompatible-space probe, equivalent complete two-build
construction and remaining-case setup/revocation/rollback ordering.
These are pure data/statement checks, **not PostgreSQL, RLS or Docker simulations**.

- Focused fixture/storage/harness/ownership/network: **469 passed in 20.05 s**.
- Full Python regression: **822 passed in 188.23 s**.
- Syntax, formatting/whitespace, protected-byte/D08/index checks: **passed (Python AST, full Prettier check, git diff --check, protected-byte/D08 and empty-index checks)**.
- TypeScript unchanged; full Python retains the existing cross-runtime contract/
  fingerprint oracle. No separate TS suite required for this fixture-only correction.
- Global socket-denial and synthetic-only tests unchanged. No Docker transport or
  operational execution/cleanup authorization was used or created.

The offline before/after comparison's first private-copy attempt could not resolve
its relative seed path; assigning its original module origin corrected that local
comparison harness. Final comparison passed: only SQL case 188 differs, every state
unchanged. This transient was not a project or database failure and executed no SQL.

Actual focused command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_cases.py services/knowledge/tests/test_storage_contract.py services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_database_ownership.py services/knowledge/tests/test_network_attestation.py -q
```

Full regression omits the five paths. Existing approved Python stdlib/pytest/uv/
Node/Prettier suffice; prior tooling/Skill assessment reused, no new dependency,
installation, plugin, external research or connection needed for this bounded audit.

D74's real PostgreSQL 17.11/pgvector 0.8.7, two migrations, **187 passing cases**,
corrected JSONB, restricted logins/FORCE RLS, rollback and network findings remain
historical and unchanged. D74's failure remains below; it is not rewritten as passed.
Its actual container/volume cleanup and cached-image check are the latest Docker
evidence; **no fresh Docker inspection in D75**. Next preflight must recheck them.

Case 188's corrected real `23503`, all 20 later cases and two complete fresh builds
remain pending. A new B2 owner decision, fresh unexpired private permission,
local daemon/cached digest/no-old-resources preflight and unchanged receipt/isolation/
credential/cleanup guards are mandatory. Residual image-security and hosted Supabase
parity limitations remain. **Prepared for separately authorized full B2 retry;
not ready for final M1-06 acceptance. No execution authority is implied.**

### Exact files and preservation

Six paths changed in D75: `supabase/tests/database_cases.py`,
`services/knowledge/tests/test_database_cases.py`, `IMPLEMENTATION_PLAN.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/verification/M1-06-h5-readiness.md`,
`docs/database-setup.md`. No new repository path.
All migration/RLS/ownership/authorization/network/storage/content/seed/hash/fingerprint/
lock bytes preserved; D08's exact row, five findings and original November 19, 2026
or M1-17 deadline unchanged. No other task/release checkbox advanced.

Git `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; **21 pending paths**
(one tracked modification and twenty untracked), nothing staged/committed/pushed.
The complete pending inventory is unchanged from D74/D73 below. Stop offline here.

## Current B2 attempt: JSONB verified, membership fixture blocked acceptance (D74)

October 22, 2026. Owner approves D73 JSONB correction and authorizes one new B2
attempt, including two planned fresh builds. **Attempt stopped at the first
mandatory failure; guarded cleanup passed and execution authorization was revoked.
M1-06 remains In progress, not ready for final owner acceptance.** No runner,
fixture, migration, contract or test expectation was changed during/after execution.
No retry or second build followed the failure. Prior D72/D73 evidence remains below.

### Fresh preflight and approved execution boundary

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; complete 21-path
working tree reviewed as M1-06 work, nothing staged. Fresh focused fixture/storage/
harness/ownership/network suite: **459 passed in 9.34 s**. D73's 812 full Python
results remain historical; this increment changes documentation only. Reused existing
approved Python/uv/pytest, Node/Prettier and Docker CLI; no relevant new Skill,
plugin, dependency, tool activation or installation needed.

| Property               | Independently verified value                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Context                | `desktop-linux`                                                                                   |
| Local endpoint         | `unix:///Users/ruyguerra/.docker/run/docker.sock`                                                 |
| Daemon                 | `a83a090f-8b22-490a-b924-ee2942685ca5`; Docker Desktop, Linux x86_64                              |
| Docker client / server | 29.8.0 / 29.8.0                                                                                   |
| Daemon resources       | 12 CPUs; 8,321,880,064 bytes RAM                                                                  |
| Host free disk         | 158,243,708,928 bytes                                                                             |
| Preexisting resources  | No containers or local volumes; no Digital Twin test/probe resources                              |
| Executable/helper      | Existing fixed Docker.app docker/helper, canonical/executable, not group/world writable           |
| Child environment      | Fixed reviewed PATH, filtered environment, inherited DB configuration rejected; no general `.env` |
| Cached image           | Approved `pgvector/pgvector:0.8.7-pg17-bookworm`, Linux/amd64, expected entrypoint                |

Selection used only
`pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`;
local image ID and RepoDigest matched. **No pull, alternative image or registry/auth
configuration change.** Owner's Docker Desktop free-license acknowledgment and
scoped image-security/Supabase-parity limitations were recorded in the new permission.
Existing residual whole-image vulnerability uncertainty was accepted only for this
synthetic isolated environment; no new material security/isolation issue was observed.
No complete vulnerability scan or vulnerability-free claim.

### Authorization, resources and real isolation

A new private **45-minute** execution permission was created outside Git/general
`.env`; no revoked file was reused. Scope/context/digest/migration hashes and expiry
were validated before each operation. Before creation, a new protected intent receipt
persisted fresh execution nonce, intended names/types/labels, expected local daemon/
image, permission scope/expiry and isolation. Canonical 0700 directory/0600 files,
exclusive lock, checksum and fsync/atomic updates remained enforced. Actual immutable
IDs and observed metadata were recorded immediately after creation and freshly
rechecked before later operations; receipt alone was never accepted as identity proof.

| Created resource       | Identity                                                                        |
| ---------------------- | ------------------------------------------------------------------------------- |
| Container name         | `digital-twin-test-2b250471762b6b23de70c7c3`                                    |
| Immutable container ID | `cb16fe7c762fd55ca27041c4c0fc4ac7b2ddb9d527e10769fa57cb719f0e9a36`              |
| Container created      | `2026-10-22T08:39:04.419927416Z`                                                |
| Local owned volume     | `digital-twin-test-2b250471762b6b23de70c7c3-data`                               |
| Volume created         | `2026-10-22T08:39:04Z`                                                          |
| Volume mountpoint      | `/var/lib/docker/volumes/digital-twin-test-2b250471762b6b23de70c7c3-data/_data` |

Actual network/credential startup attestation passed at 08:39:09 UTC. Fresh rtnetlink
observations in this container contained **10 links, 2 loopback addresses, 4 local
loopback routes and 5 default rules**. Exact dormant kinds: `ipip`, `gre`, `gretap`,
`erspan`, `vti`, `vti6`, `sit`, `ip6tnl`, `ip6gre`; each passed the existing measured
name/kind/hardware/flags/DOWN profile, with no assigned address or non-loopback route.
The new container's actual dumps were validated, not the previous probe's fixture.
Docker mode `none`, no published ports/external attachments/privilege/socket/bind
mounts, approved image/capabilities, single owned data volume and private credential
owner/mode were independently checked. Startup and running cleanup used the same
network policy. Container limit 2 CPUs/2 GiB; no production credentials, provider,
hosted Supabase or real corpus. SQL used container-local, actual SCRAM login sessions.

The private observation driver called unchanged guarded Harness methods in the
fixed B2 order, observing counts/source locations/SQLSTATEs and validated network
summaries only. No SQL text/password/environment/native DETAIL was logged. Every
SQL result and rejection still passed through the existing harness validators.

### Versions, migrations and corrected JSONB evidence

Authenticated probes verified **PostgreSQL 17.11** (`170011`), available and activated
**pgvector 0.8.7**, exact disposable DB/session identity, SCRAM-only HBA rules and
listener `127.0.0.1`. Bootstrap created the intended separate restricted logins/group
roles. Both unchanged migrations committed in order:

1. `20261021000100_vector_store.sql`.
2. `20261021000200_vector_store_permissions.sql`.

Both pre-COMMIT fault injections returned expected `P0001` with successful rollback
checks (no partial first-migration tables; no partial second-migration policies or
indexer SELECT grant). No failed migration success receipt. Replaying raw migration
001 returned expected `42P07`; no drift masking or retry of an unexpected failure.
All five tables, owner and ENABLE/FORCE RLS flags were checked against real catalogs.

The previously blocked JSON cases **now passed against real PostgreSQL**:

| Actual prepared case                | Observed and validated SQLSTATE |
| ----------------------------------- | ------------------------------- |
| Scalar-string metadata, valid JSON  | `23514`                         |
| Numeric-scalar metadata, valid JSON | `23514`                         |
| Array/bad-object metadata           | `23514`                         |
| SQL NULL metadata                   | `23502`                         |
| Separate malformed JSON parser case | `22P02`                         |

### Counts and actual restricted-role evidence

Prepared acceptance is a sequential SQL function, not pytest database tests.
Offline construction establishes **208 authored SQL cases per build**, 416 planned
for two builds; this count does not execute or simulate PostgreSQL. Actual guarded
execution counters establish:

| Evidence unit                                   | Passed  | Failed | Explicitly skipped | Not reached |
| ----------------------------------------------- | ------- | ------ | ------------------ | ----------- |
| Build 1 acceptance SQL cases                    | **187** | **1**  | **0**              | **20**      |
| Build 2 acceptance SQL cases                    | **0**   | **0**  | **0**              | **208**     |
| Acceptance total                                | **187** | **1**  | **0**              | **228**     |
| Build 1 bootstrap/version SQL, separately       | **5**   | **0**  | **0**              | —           |
| Returned-result/receipt comparisons, separately | **38**  | **0**  | **0**              | —           |

The 192 successful SQL calls include **149 passing expected rejections**:
`42501` 94, `23514` 35, `23502` 5, `23505` 5, `22000` 5, `22P02` 2,
`P0001` 2, `42P07` 1. Do not sum comparisons into SQL totals as additional DB tests.

Successfully reached beyond D72: all authored provenance `normalized_refs`,
contextual-group preprocessing/tokenizer/policy/unit/ordered-membership negatives,
guarded bigint group-position bounds, required document provenance, release
fingerprint syntax/NULL and invalid-state checks. Valid vectors/revision coexistence/
chunk identities/duplicates and invalid dimensions/non-finite values also passed.

Authorization evidence used genuine restricted migration/indexer/runtime/anonymous/
authenticated logins, not superuser proxies. All table reads/writes were denied to
anonymous/authenticated/runtime, forbidden role escalation/DDL rejected, intended
indexer seed/read allowed, and immutable source-column writes denied. FORCE RLS
was **actually exercised** through the migration login SET ROLE owner: SELECT saw
zero sources and INSERT was denied. Indexer insertion of ready/failed releases was
denied. These results do not stand in for later blocked policy cases.

### Mandatory failure and static diagnosis — no correction performed

At **`supabase/tests/database_cases.py:183`**, the missing-document membership case
expected **`23503`** (foreign key violation), but actually returned **`23505`**
(unique violation). Existing harness raised `IsolationError` at line 360 and stopped.
Only SQLSTATE/source-location evidence was retained; no unrestricted native error.

The fixture copies an already inserted membership and changes only `document_id`
to an absent synthetic UUID. Its `(corpus_release_id, source_id)` pair therefore
still duplicates the seed. Migration 001 lines 204–206 enforce both a primary key,
composite document/source FK and **unique (corpus_release_id, source_id)**. Static
call-order reconstruction confirmed acceptance case 188 is this exact fixture,
its document UUID is absent, and its release/source pair already exists.
PostgreSQL's real `23505` is consistent with that concurrent uniqueness violation;
the intended FK is not independently demonstrated by this mixed-invalid input.
No schema defect or constraint-order guarantee is established by the failure.

**Proposed separate offline correction:** isolate the missing-document FK test by
using a valid synthetic release/source association whose uniqueness keys are unused,
while leaving only the intended document relationship invalid. Preserve `23503`
as the FK expectation and keep the distinct ambiguous-membership uniqueness case.
Add construction regressions proving the FK probe does not also collide with a
unique key. Do not simply accept `23505` and lose FK coverage. **No fixture, schema,
expectation or runner was changed now; separate approval is required.**

Remaining 20 first-build cases cover ambiguous release membership, incompatible
fingerprint membership, later indexer delete/truncate/document/chunk/promotion
boundaries, source-revocation rejection and final explicit source rollback. The
second fresh build/repeatability was **not attempted**. Seed rollback and both
migration-failure rollbacks did pass in build 1. Full acceptance remains incomplete.

### Cleanup, retained evidence and final status

Original failure was durably recorded before cleanup while retaining the live
receipt lock. Still-valid execution permission authorized existing same-instance
guarded cleanup: fresh running/network attestation, graceful exact-container stop,
stopped identity check, non-force exact container removal, fresh volume metadata/
zero-consumer checks, non-force exact volume removal. No broad prune/image/network
operation or legacy adoption; no cleanup-only authorization was invented.

**Cleanup passed.** Protected receipt generation **9** retains
`failure=execution_failed`, immutable metadata and both resource states `removed`.
Read-only postflight separately confirmed no remaining Digital Twin test/probe
containers/volumes and the exact approved image still cached. Pre/post inventories
had zero containers/volumes; only this attested pair was created/removed, with no
unrelated Docker resource mutation. Permission revoked/removed in `finally` at
08:42:41 UTC; no usable execution authorization remains. No second build resources.

Private sanitized audit/receipt/postflight/case-count evidence remains outside Git
at `/private/tmp/digital-twin-b2-d74-j_lyjzmq`; local temporary evidence may be cleared
by the OS, so this Markdown retains essential outcomes. No credentials/private
permission contents are embedded. Actual guarded attempt ran 08:39:00–08:42:41 UTC.

D74 changes **only four documentation paths**: `IMPLEMENTATION_PLAN.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/verification/M1-06-h5-readiness.md`,
`docs/database-setup.md`. Formatting/whitespace/preservation checks:
**passed** (full Prettier, `git diff --check`, protected-byte comparison, exact D08 row and empty-index checks). All implementation/tests/migrations/contracts/content/
source/chunk hashes/approved fingerprint/locks unchanged. Exact D08 row and its
five development-only findings/November 19, 2026 or M1-17 deadline preserved.

Git: `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`, **21 pending paths**
(one tracked modification, twenty untracked), nothing staged. Complete inventory
is the D72 list below plus `services/knowledge/tests/test_database_cases.py` from D73.
No commit/push/deployment, M1-07 work or task/release completion change.

**Not ready for final owner acceptance.** Requires separately approved narrow
membership-fixture correction/regressions, then newly authorized complete suite and
two fresh builds. Supabase visitor roles are emulated for these SQL tests; complete
hosted Supabase/platform parity and future retrieval RPC remain unverified.
Accepted residual whole-image security uncertainty remains scoped to local synthetic
verification. Stop here; no further execution authority is implied.

## Current offline fixture correction and retry preparation (D73)

October 22, 2026. Owner accepts D72's partial real evidence and authorizes only
narrow offline fixture correction, related review/regressions and documentation.
**Correction implemented; M1-06 remains In progress. No Docker/PostgreSQL contact,
SQL execution, container operation, download, installation, provider/hosted request
or operational B2 authorization creation/reuse occurred.** No B2 retry is authorized.

### Confirmed cause and preserved constraint expectation

D72 stopped at the original metadata-shape case near former
`supabase/tests/database_cases.py:142`: expected `23514`, observed `22P02`.
The same case remains in `verify`, with its original identity/purpose and expectation.
`literal()` serialized dict/list values but treated scalar strings as SQL text;
`insert()` previously applied no JSONB-column-aware serialization. Hence the input
was JSON syntax failure, not valid JSON reaching a CHECK. The approved
`chunk_metadata_required` constraint requires object-shaped metadata containing the
existing Chunk/ContextGroup/provenance descriptors and wraps its predicate with
`IS TRUE`; a valid JSON scalar violates it. **23514 remains the intended result**.
No schema defect was established; both approved migrations are unchanged.

| Input purpose                               | Before                                             | After                                                     | Intended real SQLSTATE                |
| ------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- |
| Scalar-string metadata                      | `'scalar'` interpreted as invalid JSON text        | `'"scalar"'::jsonb`, valid JSON string with invalid shape | `23514`                               |
| Numeric-scalar metadata                     | SQL integer `1`, lacking JSONB conversion          | `'1'::jsonb`, valid JSON number with invalid shape        | `23514`                               |
| Array/object metadata                       | JSON-encoded SQL string, implicit JSONB conversion | Same JSON value with explicit JSONB cast                  | Existing CHECK expectations unchanged |
| Python None for required column             | SQL `null`                                         | SQL `null`                                                | `23502`                               |
| Nested None (e.g. nullable citation anchor) | JSON `null` inside structured metadata             | Same JSON `null`; optional keys remain omitted            | Existing contract semantics unchanged |
| Genuinely malformed JSON text               | Previously conflated with scalar-shape test        | Separate fixed `select 'scalar'::jsonb;` negative case    | `22P02`                               |

Minimal correction in `database_cases.py`: `column_literal()` explicitly JSON-encodes
non-None values only for the known JSONB columns `config`, `metadata`, `manifest`,
using existing `json.dumps(..., ensure_ascii=True, allow_nan=False)` and SQL-literal
escaping, then adds `::jsonb`. SQL NULL is preserved. Ordinary text/integer/UUID/
vector handling and allowed identifier checks remain unchanged. No manual JSON
quoting or relaxed expected state. The new malformed-JSON parser case is authored
for the next authorized real run; **it was not executed now**.

### Related-fixture review

Reviewed all five-table builders and prepared JSON negatives, structured storage
contracts, existing synthetic seed mapping and both migrations:

- Scalar strings and numbers were demonstrably defective at the root JSONB-column
  level; both now reach the intended type/shape check in generated SQL.
- Arrays/objects already serialized correctly; explicit casts preserve their values.
  Non-finite JSON numbers are rejected offline before generation.
- None at column level still means SQL NULL for NOT NULL tests; nested None becomes
  JSON null, distinct from the JSON string `"null"`. No new sentinel/nullable field.
- Provenance `normalized_refs` and contextual-group `ordered_chunk_keys`, invalid
  preprocessing/tokenizer fingerprints, optional/required descriptors and nested
  malformed values were already inside dicts, so their existing serialization
  was valid. Their test expectations/structures and hashes were not changed.
- `synthetic_seed.sql_seed` receives validated rows with object-shaped JSON fields;
  its existing dict/list serialization was not defective for those inputs. It and
  the canonical fixture generator remain byte-identical; no second builder rewrite.

### Offline verification and tools

Existing approved Python 3.14.5 stdlib/JSON, pytest 9.1.1, pinned uv/Node and local
Prettier suffice. Reused the valid D71/D72 tooling assessment; no relevant additional
Skill/plugin/tool, external research or installation was needed for this bounded
serialization correction. No dependency/lock change or new database driver.

New `services/knowledge/tests/test_database_cases.py` adds **65 deterministic cases**:
JSON strings/numbers/booleans/arrays/objects round-trip with their types, SQL NULL
versus nested JSON null, apostrophe/backslash/Unicode escaping, non-finite rejection,
all known JSONB columns, unchanged text/integer/vector handling, complete synthetic
Chunk/ContextGroup/provenance mapping, unchanged optional fields/order, and identifier
rejection. A recording-only construction test walks all authored cases with result
assertions disabled, asserting that the original metadata negatives retain
`23514`/`23502` and malformed text separately expects `22P02`. It executes no SQL
and simulates no PostgreSQL results; this is **not** evidence of later cases passing.

- Focused fixture/construction/storage/harness/ownership/network tests: **459 passed
  in 9.15 s**, including the 65 new cases.
- Full Python regression: **812 passed in 156.46 s**.
- Python syntax, full Prettier, whitespace, byte preservation, D08 and empty-index
  verification: **passed (Python AST, full Prettier check, git diff --check, protected-byte/D08 comparison and empty index)**.
- TypeScript source/contracts unchanged; no separate TS suite required. Full
  Python regression retains the existing live TypeScript contract/fingerprint oracle.
- Global socket-denial fixture unchanged; the new module additionally forbids
  constructing a real Docker transport. Existing authorization/security tests use synthetic mocked permission fixtures only; no operational B2 permission was created. No executable Docker/SQL test was run.

Actual focused command:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_cases.py services/knowledge/tests/test_storage_contract.py services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_database_ownership.py services/knowledge/tests/test_network_attestation.py -q
```

Full regression omits the five focused paths. Python AST and the existing local
Prettier/`npm run format:check`, plus `git diff --check`, require no new tool.

### Retained real evidence and next gate

D72's real PostgreSQL 17.11/activated pgvector 0.8.7, two successful unchanged
migrations, 146 passing SQL acceptance cases, restricted-login denials, seed and
injected-failure rollback, and actual network attestation remain valid **historical**
evidence. D72's one failing case remains recorded below; offline correction does
not retrospectively convert it to a passing real case. No new real test counts.

The latest actual Docker evidence is still D72: exact container/volume removed,
receipt retains execution failure and removed states, permission revoked, cached
approved image present. **No fresh daemon inspection was performed in D73**; cache/
resource state must be rechecked at the next authorized preflight.

Remaining real acceptance: corrected scalar CHECK expectations and malformed parser
case, subsequent provenance/context-group/position/document checks, release states/
membership/fingerprint/FK cases, remaining owner/indexer/RLS/revocation/rollback
checks, and **two complete fresh builds**. All remain unverified by this increment.
A new owner B2 decision, fresh unexpired private permission, migration/code review,
local daemon/digest/no-old-resources preflight and unchanged independent receipt/
isolation/credential/cleanup guards are required. No old authorization may be reused.
Hosted Supabase parity and the accepted scoped image-security uncertainty remain.
**Prepared for a separately authorized retry, not final M1-06 acceptance.**

### Changed files and preservation

D73 changes six paths:

- `supabase/tests/database_cases.py`.
- `services/knowledge/tests/test_database_cases.py` (new).
- `IMPLEMENTATION_PLAN.md`.
- `docs/verification/M1-06-stage-b2.md`.
- `docs/verification/M1-06-h5-readiness.md`.
- `docs/database-setup.md`.

Both migrations, all ownership/authorization/network/RLS logic, storage/chunk/source/
embedding contracts and approved fingerprint, canonical content, seed fixture and
dependency locks remain unchanged. D08 retains its same five development-only
findings and original November 19, 2026 or M1-17 deadline. No task/release checkbox
or M1-07 work advanced. No staging, commit, push or deployment.

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`.
Complete working tree: **21 pending paths**, one tracked modification and twenty
untracked, including all D72 pending paths below plus the new fixture test module.
Nothing staged. Historical D72 cleanup and failure evidence remain intact below.

## Current B2 attempt: migrations passed, acceptance stopped on fixture encoding (D72)

October 22, 2026. Owner accepts D71 network evidence/correction and authorizes one
new bounded B2 attempt, including two planned fresh builds, without downloads or
hosted/provider access. **Attempt stopped on the first mandatory test failure;
second build was not started. Guarded cleanup completed. M1-06 remains In progress
and is not ready for final acceptance.** No runner, migration, contract or test
implementation was modified during or after execution. No automatic retry.

### Fresh preflight and tool reuse

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; all 20 pending
paths were inspected and belong to M1-06 (complete inventory below). Nothing staged.
Fresh **394 focused offline tests passed in 6.59 s**, covering network, harness,
receipt/recovery, isolation, authorization expiry/scope, redaction and storage.
D71's 747 full Python results remain historical; no new full suite was required
for this execution/documentation increment. Existing approved Docker CLI, Python
stdlib, pinned uv/pytest and Node/Prettier suffice. No relevant additional Skill,
plugin, dependency, installation, credential connection or tool activation.

| Preflight property          | Actual result                                                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Context / endpoint          | `desktop-linux`; `unix:///Users/ruyguerra/.docker/run/docker.sock`                                                                      |
| Daemon ID                   | `a83a090f-8b22-490a-b924-ee2942685ca5`                                                                                                  |
| Docker CLI / Engine         | 29.8.0 / 29.8.0; Linux x86_64, Docker Desktop                                                                                           |
| Available daemon resources  | 12 CPUs, 8,321,871,872 bytes RAM; harness container limited to 2 CPUs / 2 GiB                                                           |
| Host free disk              | 158,293,258,240 bytes at preflight                                                                                                      |
| Docker aggregate inventory  | 0 containers, 0 local volumes; 4 existing images; no prior Digital Twin test/probe resources                                            |
| Approved executable/helper  | Existing fixed Docker.app `docker` and `docker-credential-desktop`; executable, canonical and not group/world writable                  |
| Child execution environment | Fixed `/usr/bin:/bin:/Applications/Docker.app/Contents/Resources/bin`; inherited DB configuration rejected; general `.env` never loaded |
| Cached image                | `pgvector/pgvector:0.8.7-pg17-bookworm` candidate, selected by the immutable digest below; Linux/amd64; expected entrypoint             |
| Image ID and RepoDigest     | Both match `sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`                                                    |

Actual image selection was
`pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
**Zero image pulls, new dependencies or tool installations.** The owner's Docker
Desktop personal/free-license acknowledgment and scoped residual image-security
acceptance were recorded as true in the new private execution permission. This
reuses the documented image review, not a fresh complete vulnerability scan;
no newly observed material security/isolation issue occurred. Complete image
vulnerability analysis remains unavailable, and no vulnerability-free claim is made.

### Authorization, receipt and runtime isolation

A new private 45-minute permission was created at 08:00:57 UTC, outside Git/general
`.env`, scope `M1-06-stage-b2`, fixed operations, exact digest and migration byte
hashes. Previous revoked authorizations were not reused. Permission validity was
checked before every operation. A new protected creation-intent receipt preceded
volume/container creation, binding fresh nonce, expected local daemon/context,
image, resource names, labels, scope/expiry and isolation. Files/directories 0600/
0700, checksum/lock/fsync/atomic updates; actual independently observed identities
were recorded immediately after creation and rechecked before later operations.

The private audit driver called existing guarded Harness methods in fixed order
and observed only counters, source locations and SQLSTATEs. It did not change the
runner, SQL suite, guards or acceptance expectations. No raw native stderr, SQL,
password, authorization contents or Docker environment dump is retained in reports.

One fresh resource pair was created:

| Resource               | Actual identity                                                                 |
| ---------------------- | ------------------------------------------------------------------------------- |
| Container name         | `digital-twin-test-f2bb5f2887f92f670f7f4947`                                    |
| Immutable container ID | `72e7a4248d1be822924c7836a638322ce57bcd7ee21b16c160ba2f1f0db6f5b2`              |
| Container creation     | `2026-10-22T08:00:58.993177529Z`                                                |
| Owned local volume     | `digital-twin-test-f2bb5f2887f92f670f7f4947-data`                               |
| Volume creation        | `2026-10-22T08:00:58Z`; local driver/scope                                      |
| Volume mountpoint      | `/var/lib/docker/volumes/digital-twin-test-f2bb5f2887f92f670f7f4947-data/_data` |

Startup/network/credential attestation passed at 08:01:03 UTC. The corrected
collector ran as the real `postgres` OS user and independently recollected links,
addresses, routes and rules in this new container. The complete observation passed
the D71 exact-kind/dormant-state/loopback-address/local-route/default-rule predicate;
no probe snapshot was substituted. Per-interface raw snapshots were not separately
retained for this execution, so no unrecorded exact link count is claimed.

Docker `none` mode, no host ports/external attachments, no privilege/Docker-socket/
bind mounts, exact owned volume/image/receipt identity and normalized restricted
capabilities were checked independently. Container-local SQL used fresh synthetic
SCRAM logins and private password files with verified owner/mode, sanitized errors,
no production credentials or general `.env`. No real corpus or provider input.
Startup and running cleanup used the same actual kernel policy; neither was bypassed.

### Actual PostgreSQL and migration evidence

Authenticated version/identity probes established **PostgreSQL 17.11**
(`server_version_num=170011`), available **pgvector 0.8.7**, and the exact generated
database and administrator session. Bootstrap activated vector **0.8.7** in
`extensions`; HBA rules were verified SCRAM-only and listener `127.0.0.1`.
Separate restricted login roles were created with NOSUPERUSER/NOBYPASSRLS/no role
creation/DB creation/replication; only intended group membership and SET ROLE.
No hosted Supabase connection or claim of complete Supabase role parity.

Both unchanged authored migrations committed in order:

1. `20261021000100_vector_store.sql`.
2. `20261021000200_vector_store_permissions.sql`.

Five tables, ownership by `digital_twin_owner`, and RLS plus FORCE RLS on all five
were verified from real catalogs. Planned failure injection before each migration's
COMMIT returned `P0001`; rollback checks confirmed no first-migration tables and no
second-migration partial policies/indexer SELECT grant. No success receipt followed
a failed transaction. Raw migration-001 replay returned expected `42P07`, exposing
schema drift rather than masking it. These were planned negative tests, not retries
of an unexpected failure. Both successful migration receipts remained ordered.

### Actual case counts, restricted sessions and mandatory failure

The fixed suite is a sequential SQL acceptance function, not pytest database tests.
Counts below come from actual guarded calls and result comparisons, not static tests.

| Executed evidence unit                                        | Passed  | Failed | Explicitly skipped |
| ------------------------------------------------------------- | ------- | ------ | ------------------ |
| Acceptance SQL cases entered through `verify`                 | **146** | **1**  | **0**              |
| Bootstrap/version SQL calls, separately                       | **5**   | **0**  | **0**              |
| Python comparisons of returned data/receipt state, separately | **37**  | **0**  | **0**              |

The 151 successful SQL calls include **109 expected SQL rejections**; these are
passing negative cases. Do not add the result-comparison count to SQL counts as
independent database tests. Remaining first-build cases were **blocked**, not
silently skipped/passed. Build 1 was partial; build 2 was not attempted.

Successfully reached before the stop:

- Both migrations, injected-failure rollback, duplicate migration rejection,
  all five tables, exact ownership and RLS catalog flags.
- Genuinely separate restricted migration/indexer/runtime/anonymous/authenticated
  authenticated sessions; role properties, intended membership/SET ROLE, and
  forbidden escalation/role creation/schema creation/identity-marker mutation.
- Every application table denied SELECT/INSERT/UPDATE/DELETE to anonymous,
  generic authenticated and runtime identities (`42501`), with release-promotion
  denial. These are real restricted-login permission results, not admin proxies.
- Indexer synthetic seed rollback left zero sources; valid synthetic rows then
  inserted/read under actual indexer RLS. Duplicate rows were rejected on all
  five tables. Revision coexistence and semantic keys with distinct chunk UUIDs
  were verified. Valid vectors stored with `vector_dims=1024`.
- 1023/1025 dimensions, NaN/Infinity/-Infinity, invalid UUID, missing/invalid
  fingerprint, unsupported locale and token counts 0/801 rejected as expected.
- Missing metadata returned `23502`; array-shaped metadata returned `23514`.

**Mandatory failure:** `supabase/tests/database_cases.py:142`, administrator
constraint-shape case, expected `23514` (check violation), actual **`22P02`**
(invalid text representation). The harness raised `IsolationError` at
`database_harness.py:360` and stopped immediately; no constraints were weakened.

Static diagnosis of the unchanged builder explains this mismatch:
`literal()` (lines 26–33) JSON-encodes dictionaries/lists only; `insert()` (line 42)
has no JSONB-column-aware conversion. The synthetic scalar string is emitted as
SQL `'scalar'` for `metadata`, which is invalid JSON text; the intended valid JSON
string value would require SQL `'"scalar"'::jsonb`. Thus the test cannot reach the
shape CHECK for that input. This is a concrete **test-fixture serialization defect**,
not evidence that a valid JSON scalar bypasses or fails the schema constraint.
Offline call-order reconstruction matched the 147th acceptance SQL call exactly to the scalar-string metadata case; that reconstruction executed no SQL and is not counted as database evidence. The raw SQL/native error was not exposed or retried. The subsequent integer scalar
case is also statically at risk of an SQL type mismatch; it was **not executed**.

Proposed separate offline correction: serialize all non-NULL values for the known
JSONB columns (`metadata`, `config`, `manifest`) as JSON with an explicit JSONB cast;
preserve Python None as SQL NULL for NOT NULL tests, and preserve ordinary text,
vector and integer column handling. Add focused generator regressions for scalar
strings/numbers, arrays/objects and SQL NULL. **No correction was implemented in
D72. Separate approval and a fresh B2 authorization are needed.** No migration
change is justified by this observed failure.

Blocked checks include remaining provenance/context-group invalid metadata,
bigint positions, document provenance, owner FORCE-RLS behavior, release invalid
states/fingerprint membership/FK cases, later indexer delete/truncate/promotion and
revoked-source policy cases, final explicit source transaction rollback and the
second fresh rebuild. Earlier real source-seed and injected-migration rollback
checks did pass. Table ACL denial is not a substitute for all these remaining RLS
policy tests; **full RLS and acceptance coverage remain incomplete**.

### Cleanup, evidence retention and status

The original sanitized failure was recorded before cleanup without releasing its
live receipt lock. Active, unexpired execution permission then permitted the same
instance's existing guarded cleanup: fresh running attestation, normal graceful
stop, stopped identity check, exact container removal without force/volume cascade,
fresh volume metadata/zero-consumer checks, exact volume removal. No exception to
ownership requirements or cleanup-only authorization was needed/invented.

Receipt generation **9** retains `failure=execution_failed`, actual identities and
both resource states **removed**. Cleanup passed. A separate read-only postflight
confirmed no remaining Digital Twin test/probe container or volume, and the exact
approved cached image still present. Preflight had no containers/volumes; postflight
has none. Only the attested pair was created/removed; no unrelated Docker resource
was modified and no prune/network/image operation occurred.

The new authorization was revoked/removed in `finally` at 08:03:19 UTC. Protected
audit/receipt remain outside Git at `/private/tmp/digital-twin-b2-d72-oj7caasc`;
no credentials or private permission contents are embedded here. Preflight and
byte-baseline records are private `/private/tmp/m1-06-d72-*.json`. These temporary
local files may be cleared by the OS; this Markdown retains essential evidence.

D72 changes **only four documentation paths**: `IMPLEMENTATION_PLAN.md`,
`docs/database-setup.md`, `docs/verification/M1-06-stage-b2.md`,
`docs/verification/M1-06-h5-readiness.md`. Formatting/whitespace/protected-byte checks:
**passed** (full Prettier check, `git diff --check`, byte-baseline comparison, exact D08 row comparison and empty-index check). SQL migrations, all implementation/tests/contracts,
source/chunk hashes, approved embedding fingerprint and dependency locks unchanged.
D08's five development-only findings and original November 19, 2026 or M1-17
reassessment deadline unchanged. No staged files, commit, push or deployment.

Complete pending Git inventory (one tracked modification, nineteen untracked):

```text
IMPLEMENTATION_PLAN.md
docs/database-setup.md
docs/verification/M1-06-h5-readiness.md
docs/verification/M1-06-stage-a.md
docs/verification/M1-06-stage-b1.md
docs/verification/M1-06-stage-b2.md
services/knowledge/src/knowledge/database_harness.py
services/knowledge/src/knowledge/database_ownership.py
services/knowledge/src/knowledge/database_target.py
services/knowledge/src/knowledge/network_attestation.py
services/knowledge/src/knowledge/storage_contract.py
services/knowledge/tests/fixtures/network/network-none.json
services/knowledge/tests/test_database_harness.py
services/knowledge/tests/test_database_ownership.py
services/knowledge/tests/test_network_attestation.py
services/knowledge/tests/test_storage_contract.py
supabase/migrations/20261021000100_vector_store.sql
supabase/migrations/20261021000200_vector_store_permissions.sql
supabase/tests/database_cases.py
supabase/tests/synthetic_seed.py
```

**Not ready for final M1-06 acceptance.** Requires separately approved fixture
correction/regressions, then newly authorized complete real suite and two fresh
builds. Standalone PostgreSQL verification does not establish hosted Supabase
role/platform compatibility or the future M1-08 retrieval RPC. Residual accepted
image-security uncertainty remains scoped to synthetic local testing. No M1-07 or
other task/release checklist was advanced; stop here.

## Authoritative network probe and conditional offline correction (D71)

October 21, 2026. Owner accepts the evidence-gap assessment and explicitly authorizes
one isolated network-probe-only container plus a narrow offline correction if the
capture establishes the missing classifications. **This increment completed that
probe and correction. M1-06 remains In progress; no B2 retry, PostgreSQL startup,
bootstrap, SQL, migration or RLS test was performed.**

### Preflight, collector and authorization boundary

Local `desktop-linux`, endpoint `unix:///Users/ruyguerra/.docker/run/docker.sock`,
daemon `a83a090f-8b22-490a-b924-ee2942685ca5`, Docker client/server 29.8.0,
Linux/x86_64 and the approved cached Linux/amd64 image were independently verified.
No previous Digital Twin test/probe container or volume remained. Image selection
used `pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`;
no image pull, fallback, installation or registry authentication change occurred.

Read-only `docker image save` of the **cached** image was parsed in memory (16
layers), without filesystem extraction/download. Package/file inspection found no
usable iproute2 `ip`, Python or BusyBox collector. It established existing executable
`/usr/bin/perl` and Socket.pm, Perl/perl-base `5.36.0-7+deb12u3`. A reviewed fixed
Perl script uses only read-only Linux rtnetlink GET dumps: GETLINK, GETADDR, IPv4/
IPv6 GETROUTE across all tables, and IPv4/IPv6 GETRULE. No shell, configuration-
derived command, file write, PostgreSQL invocation or external connection. Kernel
sender/sequence, framing, completion status, interruption/filter flags and bounded
output are checked; timeout 10 seconds, at most 128 datagrams/1 MiB per dump.
The host decoder rejects incomplete/duplicate/malformed TLVs and unsupported
byte-order representations. Official UAPI sources:
[Linux rtnetlink](https://raw.githubusercontent.com/torvalds/linux/v6.18/include/uapi/linux/rtnetlink.h),
[link metadata](https://raw.githubusercontent.com/torvalds/linux/v6.18/include/uapi/linux/if_link.h),
[address metadata](https://raw.githubusercontent.com/torvalds/linux/v6.18/include/uapi/linux/if_addr.h),
[routing rules](https://raw.githubusercontent.com/torvalds/linux/v6.18/include/uapi/linux/fib_rules.h).
These sources define formats; the actual probe establishes this environment's values.

| Existing tool                                 | Scope and decision                                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Approved Docker CLI, Python stdlib and pytest | Reused within authorized local probe/offline scope; no new plugin, Skill, dependency or configuration.            |
| Perl already in approved image                | Fixed read-only collector, no installation or new package closure; probe UID 65534 with all capabilities dropped. |
| iproute2/Python inside image                  | Unavailable as collectors; no installation proposed or performed.                                                 |

The normal B2 authorization/ownership module cannot safely represent probe startup
without database lifecycle semantics. It was **not widened or bypassed**. A separate
one-time static, non-general-purpose probe driver outside Git used only the owner's
explicit network-probe scope. A fresh private 20-minute authorization and protected
creation-intent receipt existed before creation, bound to daemon/context/image,
nonce, exact name/type, script hash, labels and isolation. Files/directories were
0600/0700, locked, checksummed and atomically synced. Actual immutable identity
and independently observed configuration were persisted before start. Receipt
alone was never accepted as current identity proof. No B2 authorization was created
or reused. Probe permission was consumed/removed; sanitized audit and receipt
remain outside Git under `/private/tmp/digital-twin-network-d71-iis3jwlo`.
This exceptional probe does not add a general runner operation or future authority.

### Actual probe isolation and cleanup

One container `digital-twin-probe-5a3f84e61e1fea4ae7c2596e`, immutable ID
`886e93645b140f92f9c9b95661316de60e323cbb5fa9f7f9afbb8759392757e9`,
ran from 18:52:41–18:52:55 UTC within the authorized operation. Exact image,
labels, command and ownership were inspected before execution and removal.
Configuration: `--pull=never --platform linux/amd64 --network none --cap-drop ALL`,
no cap additions/privilege/ports/host networking/bind mounts/Docker socket,
read-only root, UID/GID 65534, no-new-privileges, 128 MiB/1 CPU/32 PIDs,
restart disabled, logging disabled. The image-declared PGDATA volume was overridden
by a 1 MiB read-only/noexec/nosuid/nodev tmpfs, avoiding an anonymous Docker volume.
Entrypoint was only `/usr/bin/perl -e <fixed reviewed collector>`; no database or
production credentials or general `.env` input. Effective Docker isolation was
verified independently rather than inferred from requested flags.

The collector exited 0 naturally. Stopped identity/configuration was rechecked,
then only its full immutable ID was removed without force or volume removal.
Container absence, no created disk volume/network, unchanged unrelated container/
volume inventory and preservation of the approved cached image were verified.
**Cleanup passed; no probe resources remain.** No cleanup-only B2 permission or
legacy adoption was used. No resource was stopped by force; PostgreSQL never ran.

### Authoritative kernel observations and allowed profile

Six complete dumps contain **10 links, 2 assigned addresses, 4 routes and 5 rules**.
The sanitized decoded observation is retained once in
`services/knowledge/tests/fixtures/network/network-none.json`; it contains isolated
network metadata/loopback addresses only, no credentials or authorization contents.

| Interface  | Actual IFLA_INFO_KIND      | ARPHRD | Flags     | Operational state / carrier        |
| ---------- | -------------------------- | ------ | --------- | ---------------------------------- |
| `lo`       | absent (loopback hardware) | 772    | `0x10049` | UNKNOWN / 1; UP, RUNNING, LOWER_UP |
| `tunl0`    | `ipip`                     | 768    | `0x80`    | DOWN / 1                           |
| `gre0`     | `gre`                      | 778    | `0x80`    | DOWN / 1                           |
| `gretap0`  | `gretap`                   | 1      | `0x1002`  | DOWN / 1                           |
| `erspan0`  | `erspan`                   | 1      | `0x1002`  | DOWN / 1                           |
| `ip_vti0`  | `vti`                      | 768    | `0x80`    | DOWN / 1                           |
| `ip6_vti0` | `vti6`                     | 769    | `0x80`    | DOWN / 1                           |
| `sit0`     | `sit`                      | 776    | `0x80`    | DOWN / 1                           |
| `ip6tnl0`  | `ip6tnl`                   | 769    | `0x80`    | DOWN / 1                           |
| `ip6gre0`  | `ip6gre`                   | 823    | `0x80`    | DOWN / 1                           |

Every extra link has UP/RUNNING/LOWER_UP clear, operational state DOWN, no master,
no namespace association, link index 0, and **no assigned IPv4/IPv6 address**.
Carrier 1 is genuinely reported for these dormant virtual defaults; it does not
alone establish operational activity. The guard requires this entire measured
profile, including kind/hardware/flags/state, rather than treating carrier or names
alone as proof. Unrecognized names/kinds and any profile change fail closed.

Only `lo` has `127.0.0.1/8` and `::1/128`, permanent and host-scoped. All routes
use `lo` and table 255: IPv4 local `127.0.0.0/8`, local `127.0.0.1/32`, broadcast
`127.255.255.255/32`, IPv6 local `::1/128`. No default/gateway/non-loopback route
in any dumped table. IPv4 rules are standard local/main/default (priorities
0/32766/32767); IPv6 local/main (0/32766). No policy selectors, marks or redirects.

### Narrow correction, diagnostics and evidence limits

`knowledge/network_attestation.py` contains the fixed read-only collector, strict
wire decoder and pure snapshot predicate. It allows loopback alone or a subset of
exactly these nine observed dormant name/kind/hardware/flag profiles; requires the
two configured loopback addresses, four semantic local routes and five default
rules; rejects incomplete evidence, duplicates, unknown/active links, peer/master/
namespace associations, non-loopback addresses and any unexpected routing.
IPv6 cache counters may vary but must retain the valid bounded auxiliary format.
No wildcard tunnel/down-interface exception or default-empty observation exists.

`Harness.attest()` now collects kernel evidence as the restricted `postgres` OS
user through fixed `/usr/bin/env -i ... /usr/bin/perl -` with the reviewed script
on stdin. This starts no database client/server. Startup and **running** normal
cleanup use that same predicate after unchanged structural/image/receipt checks.
Stopped cleanup-only recovery remains independently attested and cannot exec/start.
The old pure `/proc` parser remains only for conservative legacy unit cases; no
runtime attestation calls it. B2 authorization, durable receipts, capability
normalization, credentials, mounts, ports and Docker none-mode guards are unchanged.

Network failures now carry only fixed category/property/mismatch/phase diagnostics
(`startup`, `cleanup`, `runtime`), never raw inspect/stdout/stderr/environment.
The CLI prints that safe category, while the existing failure path preserves the
original exception even if recording/recovery fails. No speculative schema or
permission changes were made.

The real probe proves the recorded network state and this collector on UID 65534
in this image/environment. Mocked tests prove code decisions/control flow, **not**
real Docker cleanup, future isolation, PostgreSQL constraints or RLS. The new
collector in the actual B2 postgres-user lifecycle still requires a separately
authorized run; every future attestation must recollect and verify state. Hostile
host/daemon administrators remain outside this local disposable harness trust
boundary. Complete image vulnerability analysis and hosted Supabase parity remain
unverified; no vulnerability-free or full Supabase-compatibility claim.

### Offline verification and status

Final focused harness/network/ownership/storage checks: **394 passed in 5.81 s**
(including **72 new network cases**); initial focused run: 385 passed in 5.87 s.
Full Python regression: **747 passed in 142.46 s**. Python syntax/format/whitespace and
protected-byte checks: **passed (Python AST, full Prettier check, git diff --check, baseline byte comparison and exact D08 row comparison)**. TypeScript source/contracts unchanged;
no separate TypeScript test run required for this network-only correction (the
full Python suite retains its cross-runtime parity checks). Ordinary tests retain
socket denial and never construct real Docker subprocesses.

Actual test command uses existing approved fnm/uv and pinned offline environment:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_network_attestation.py services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_database_ownership.py services/knowledge/tests/test_storage_contract.py -q
```

Full regression omits the four focused paths. Formatting uses existing local
Prettier; Python AST checks require no added package. No live provider/socket/SQL
test is counted as passing.

D71 changes nine paths: `IMPLEMENTATION_PLAN.md`, `docs/database-setup.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/verification/M1-06-h5-readiness.md`,
`services/knowledge/src/knowledge/database_harness.py`,
`services/knowledge/src/knowledge/network_attestation.py`,
`services/knowledge/tests/test_database_harness.py`,
`services/knowledge/tests/test_network_attestation.py`, and
`services/knowledge/tests/fixtures/network/network-none.json`.
All other source/content/schema/migration/lock/ownership/authorization bytes and
D08's five findings/original deadline remain unchanged.

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`;
20 pending paths (one tracked modification, 19 untracked), nothing staged. Earlier
pending M1-06 work remains; this increment does not authorize a commit or acceptance.
**Ready to request a separate bounded B2 authorization**, subject to fresh preflight,
image/daemon/resource/receipt checks. Real migration/constraint/restricted-login
RLS/rollback/two-build acceptance evidence is still entirely pending.

## Historical B2 authorization and evidence

October 21, 2026. Owner explicitly accepts Stage B1 and authorizes bounded B2:
local Docker inspection, the exact pinned image download, dedicated disposable
resources, synthetic bootstrap/migrations/restricted-role tests, two fresh builds
and independently verified owned cleanup. **M1-06 remains In progress.** No hosted
Supabase, production DB, real corpus ingestion, provider request or deployment.

## Offline correction assessment stopped on evidence gaps (D70)

October 21, 2026. Owner accepts D69 recovery and conditionally authorizes only an
offline, narrowly validated dormant-interface correction, with no Docker contact.
Section 2 explicitly requires stopping if the existing evidence cannot adequately
establish permitted interface classifications/state, rather than introducing a broad
exception. **No implementation was changed. M1-06 remains In progress.**

Read AGENTS/specification/plan/B1/B2/H5/setup guidance, the actual harness/ownership
callers and tests, and genuine retained D69 diagnostic/stop/cleanup JSON outside Git.
Existing approved filesystem/Python tools suffice for this bounded assessment; no
new tool, dependency, plugin or Skill was installed/configured/activated. No Docker
process or daemon, hosted service, provider or network source was contacted.

### What the retained evidence establishes

The exact rejection remains `check_network_file('/proc/net/dev')` requiring only
`lo`. D69 records nine extras with these genuine observations:

| Names                 | ARPHRD hardware type | Flags              | State |
| --------------------- | -------------------- | ------------------ | ----- |
| `tunl0`, `ip_vti0`    | 768                  | `0x80`, UP clear   | down  |
| `gre0`                | 778                  | `0x80`, UP clear   | down  |
| `gretap0`, `erspan0`  | 1 (Ethernet)         | `0x1002`, UP clear | down  |
| `ip6_vti0`, `ip6tnl0` | 769                  | `0x80`, UP clear   | down  |
| `sit0`                | 776                  | `0x80`, UP clear   | down  |
| `ip6gre0`             | 823                  | `0x80`, UP clear   | down  |

The actual per-interface fields retained are **only** `name`, `arp_hardware_type`,
`flags_hex`, `iff_up`, `operstate`. D69 additionally retains summary booleans for
loopback-only IPv4 local/FIB addresses, IPv6 interface addresses and IPv6 routes,
and zero IPv4 main route rows. It does not retain per-interface address lists,
independent link-kind metadata or full address/routing observations. Stop/cleanup
receipts do not supply those missing network observations. Original raw files were
not retained under the evidence-minimization policy; do not manufacture them now.

### Why no exception was implemented

- Type 1 establishes Ethernet hardware representation, not independently that a link
  is GRE TAP or ERSPAN. Those two names alone cannot establish tunnel kind. Their
  down state is useful evidence, not a classification of all possible Ethernet links.
- The existing IPv4 collector reads routing/FIB data; it is not an independent
  per-interface assigned-address enumeration. Extending its conclusions to every
  configured address, including dormant links, would overstate the evidence. The
  requested rejection of non-loopback assigned IPv4/IPv6 addresses needs a collector
  whose observation contract covers them, not a synthetic list filled from interface
  names or a claim that a global loopback-only summary is complete address evidence.
- Carrier/operational acceptance and independent link/address/route fields must be
  explicit in the observation contract. The recorded flags/states must be preserved;
  missing data must not silently become empty address lists or safe defaults.

This does **not** reverse the D69 finding: no active external connectivity was observed,
and the explicit exact-ID stop plus stopped receipt-bound cleanup succeeded. It
limits which broader future startup acceptance claims can be derived from those
summaries. The approved Docker image is not being called unsafe. No newly invented
nonce or network evidence, broad DOWN-interface allowlist or weakened ownership guard.

### Bounded resolution proposal — requires separate owner decision

Obtain an authoritative per-interface snapshot that includes actual link kind/type,
flags, operational/carrier state, IPv4/IPv6 assigned addresses and route tables,
including policy/default routes, along with the same Docker none/port/ownership
proof. An owner-supplied sanitized export is one option. Because D69 removed the
resource, fresh local collection would require a separately authorized disposable
**network-probe-only** run; this task grants no such resource creation or Docker
contact, and no B2/PostgreSQL execution is needed for that probe.

Before selecting a collector, inspect/review availability of an already approved
bundled address/link reporting tool or a narrowly scoped native collector. Do not
assume an `ip`/iproute2 binary exists in the approved image, silently add a dependency,
or activate an unapproved tool. Any needed tool/image/installation change requires
its normal owner approval. No new tool was selected or implemented here.

After evidence/collector approval, implement strict exact classifications with
complete independent observations: loopback present/configured, reviewed dormant
link kinds only, administratively down with no contradictory active state, no
non-loopback addresses or routes/default routes, no unknown/malformed/duplicate data,
and unchanged Docker none/port/mount/capability/ownership/receipt/auth checks.
Startup and running normal cleanup must share the same predicate. Cleanup-only
recovery remains limited to stopped containers and cannot gain stop/exec/SQL rights.

Then add the requested positive/negative offline tests, bounded phase/reason/expected-
property/observed-category diagnostics and original-failure preservation, run focused
and full regression, and obtain separate authorization for real verification/B2.
No test should claim mocks establish actual network isolation.

### Actual verification and status

Retained-evidence structural inspection, source/caller review, formatting and
`git diff --check` passed. **No new guard/test implementation, no focused/full Python
regression run**, no TypeScript change, no real network/SQL/RLS validation. D67/D68
passing offline results remain historical; no new passing implementation claim.

Changed only `IMPLEMENTATION_PLAN.md`, this report,
`docs/verification/M1-06-h5-readiness.md` and `docs/database-setup.md`. All implementation,
existing tests, migrations, storage/embedding/source contracts and hashes, lockfiles,
D08's exact row/five findings and original November 19, 2026 or M1-17 deadline remain
unchanged. No authorization file or credentials were created/reused. No Docker
operation, image download, installation, commit/push/deploy or Done status.

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; one modified tracked
file and sixteen untracked files, nothing staged. **Not ready for a new B2 attempt**:
close the network-observation gap, implement/verify the authorized narrow policy and
diagnostics, then obtain explicit fresh execution approval. All original database/
RLS/rollback/rebuild and image-security/Supabase-parity limits remain outstanding.

## Startup network-attestation diagnosis and receipt-bound recovery (D69)

October 21, 2026. Owner explicitly authorizes read-only diagnosis, fresh ownership/
safety inspection, one-time graceful stop of only the exact D68 container, then new
receipt-bound cleanup-only recovery if its guards pass. **No B2 retry, SQL, migrations,
code correction or new image/tool is authorized. M1-06 remains In progress.**
Existing approved Docker CLI and Python stdlib suffice; no installation or external
service/provider request. The revoked execution permission was not recreated/reused.

### Reproduced failing condition and attribution

Read-only inspection of the running resource plus the unchanged pure validator
reproduced `IsolationError` at
`services/knowledge/src/knowledge/database_harness.py:463`:

```python
if devices != ['lo']:
    raise IsolationError()
```

`Harness.attest()` at line 307 reads `/proc/net/dev` first when running. The actual
unmodified file yielded this ordered interface inventory:

```text
lo, tunl0, gre0, gretap0, erspan0, ip_vti0, ip6_vti0, sit0, ip6tnl0, ip6gre0
```

The loopback-only equality check rejects that inventory before credential checks.
Both `start()` after Docker start (line 322) and `cleanup()` before Docker stop
(line 386) call this same running attestation path. Thus the same reproducible
predicate explains both failures. D68 did not retain an inner exception trace or
original `/proc` bytes: this conclusion is based on current reproduction, unchanged
code/identity and matching resource state, **not a manufactured historical trace**.

No permission/receipt transition, capability, mount, label, timestamp or image
mismatch was found. Fresh credential metadata exactly matches the existing guard:
postgres UID 999, directory `999:700:directory`, both pgpass/password files
`999:600:regular file`. No credential content was read or printed.

Additional fixed read-only kernel/sysfs inspections established:

| Interface(s)          | Hardware type | Flags            | Operational state  |
| --------------------- | ------------- | ---------------- | ------------------ |
| `lo`                  | 772           | `0x9`, UP        | unknown (loopback) |
| `tunl0`, `ip_vti0`    | 768           | `0x80`, not UP   | down               |
| `gre0`                | 778           | `0x80`, not UP   | down               |
| `gretap0`, `erspan0`  | 1             | `0x1002`, not UP | down               |
| `ip6_vti0`, `ip6tnl0` | 769           | `0x80`, not UP   | down               |
| `sit0`                | 776           | `0x80`, not UP   | down               |
| `ip6gre0`             | 823           | `0x80`, not UP   | down               |

IPv4 main routing table: **zero data rows**. IPv6 routes: **three loopback rows**.
Observed IPv6 interface addresses and IPv4 local addresses were loopback-only.
The existing route validators passed; only the interface-name inventory failed.
These are dormant tunnel-style interfaces in this actual Docker namespace, not
observed active external connectivity. The code equates isolation with absence of
all non-loopback interfaces; that assumption is stricter than the observed isolated
state. No network guard or permission was relaxed to continue B2. Any future revised
acceptance policy requires separate owner approval and independent data checks.

### Independent ownership/safety checks before stop

Local `desktop-linux`, exact Unix endpoint
`unix:///Users/ruyguerra/.docker/run/docker.sock`, daemon
`a83a090f-8b22-490a-b924-ee2942685ca5`; trusted fixed Docker executable/helper checks
and inherited-environment rejection passed. Receipt checksum/schema/private files/
lock/intent/resource IDs were valid at generation **5** with both states observed,
original failure `execution_failed`, and directory 0700/receipt+lock 0600.

Fresh Docker metadata matched the real pre-creation receipt, including nonce/labels,
creation timestamps, names, approved local image identity and exact volume metadata:

- Container ID: `7a650ef6d008cf62b37c6b84be54c0c8672b17a9b53ebc7aba77f634a1609e27`.
- Container name: `digital-twin-test-b47078a00f8fa00716791732`.
- Created: `2026-10-21T17:38:40.884917477Z`; started `17:38:42.311744518Z`.
- Volume: `digital-twin-test-b47078a00f8fa00716791732-data`, created
  `2026-10-21T17:38:40Z`, local driver/scope, matching unchanged mountpoint.
- Image: Linux/amd64,
  `pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
- Structural guard passed: network `none`, no IP endpoint/published ports, no bind
  or socket mounts, one correct volume whose mount source matches its inspected
  mountpoint, nonprivileged, exact allowed capabilities/no-new-privileges and limits.
- The volume's only consumer was this immutable container ID. Repeated pre-stop
  snapshots matched; extra interfaces remained down and route checks passed.

No unexplained resource identity/configuration change was established. Kernel files,
UID and stat metadata were read only after ownership checks; no PostgreSQL/readiness/
SQL command, shell, credential contents or unrestricted environment inspection.

### Stop and cleanup: actual operations/results

Exactly one graceful stop used the reviewed absolute Docker CLI with explicit
context and full immutable ID:

```sh
/Applications/Docker.app/Contents/Resources/bin/docker --context desktop-linux stop --time 10 7a650ef6d008cf62b37c6b84be54c0c8672b17a9b53ebc7aba77f634a1609e27
```

Docker returned exit 0. The temporary recovery audit then hit an expected-stdout
assertion, so it ended before creating cleanup permission. Raw stop stdout was not
retained; its exact formatting mismatch is unknown. This was **not a failed Docker
stop**. Independent read-only inspection established the same container exited with
code **0**, finished **17:57:49.126482025 UTC**, no OOM, unchanged identity and intact
volume. No stop retry occurred. Continuing the already authorized cleanup after fresh
state proof did not change any ordinary guard or execution authorization.

A **new** private cleanup permission was then created, directory 0700/file 0600,
`M1-06-cleanup`, only `[cleanup]`, expiring **18:19:19.942185 UTC**. It bound the actual
receipt path, execution nonce, intent hash, daemon/context, image digest, exact full
container ID and exact volume. No B2 permission or credentials were generated.
Fresh stopped-container ownership/structural/isolation/sole-consumer checks passed.

The unchanged `database_ownership.Recovery.run()` executed at
**17:59:19.072583–17:59:24.053863 UTC**. It re-attested before nonforced full-ID
container removal, verified absence, reinspected the unchanged exact volume with
zero consumers, removed it nonforced and verified absence. No alternative deletion
mechanism, force, prune, start, image pull/removal or network deletion. Recovery consumed
the cleanup authorization; old revoked B2 permission remains absent.

**Both resources are absent; none remain.** The approved image identity/digests/
platform remain cached and unchanged. Container/volume inventories differ only by
these two removals; image/network inventories unchanged. Bounded daemon events show
no unrelated resource event. The additional `network disconnect` event is explicitly
associated with this exact stopped container and the `none` network at 17:57:49;
no network object/configuration was deleted or changed by a command.

The retained protected receipt reopens valid at generation **9**, both resource states
**removed**, original failure `execution_failed` preserved:
`/private/tmp/digital-twin-b2-d68-5c4l_rhz/ownership-digital-twin-test-b47078a00f8fa00716791732/receipt.json`.
The real protected-receipt/stopped cleanup-only path has now succeeded once. No claim
of real interrupted-removal/hard-kill recovery or PostgreSQL/RLS validation follows.
Necessary sanitized audit metadata is retained outside Git; no raw logs/secrets.

### Smallest justified correction proposal — not implemented

1. Separately approve a narrowly defined dormant-interface profile for this local
   environment. Keep all existing image/daemon/ownership/network-none/port/mount/
   capability checks. Require loopback and reject every unknown interface, any
   non-loopback UP flag/address/route, missing/malformed observations or conflicting
   state. Accept only explicitly reviewed tunnel-name/type combinations **when down**;
   do not simply delete the inventory check or allow arbitrary extra interfaces.
   This changes a network acceptance predicate and needs owner security-policy
   approval. No such change was made during recovery.
2. Collect independent per-interface flags/state/type and IPv4/IPv6 address/route
   evidence before that predicate. Use the same validated policy for startup and
   running cleanup. Preserve the cleanup-only requirement for already stopped
   containers and its prohibition on stop/exec/SQL/create/pull.
3. Add focused regressions for this actual dormant profile; unknown eth/veth/bridge
   interfaces (including DOWN), known interfaces UP or inconsistent, nonloopback
   addresses/routes, missing/malformed/duplicate data and changed namespace/mount/
   capability/port observations. Test that startup/cleanup emit the same safe reason.
4. Record bounded named attestation stages/reason codes with expected/actual sanitized
   interface metadata and original failure location before unwinding. Never log
   credential values, raw SQL/native errors or unrestricted Env/HostConfig. Preserve
   the original error if cleanup also fails. For temporary operational audits, use
   command exit status plus independent exact-state verification rather than assuming
   a particular successful stop stdout spelling. Do not retry a mutation to get output.

No code, test, authorization schema or SQL changed in D69. Offline existing-validator
replay reproduced the failing network predicate; structural, route, stat, protected
receipt and actual standard recovery checks passed as described. Formatting and
`git diff --check` pass. No redundant regression rerun for documentation-only changes;
D67/D68 offline test results remain historical. Byte comparisons preserve all source,
migrations, fixtures, content/contracts/fingerprints, locks and D08's exact row/five
findings/November 19, 2026 or M1-17 deadline.

Changed only `IMPLEMENTATION_PLAN.md`, this B2 report,
`docs/verification/M1-06-h5-readiness.md` and `docs/database-setup.md`. Branch `main`,
HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; one modified tracked file and sixteen
untracked files, nothing staged/committed/pushed/deployed. M1-06 In progress. Before
another B2: approve/implement/test the bounded policy/diagnostic correction, then
separately authorize a new B2 run with fresh permission/preflight. All actual
migration/constraint/restricted-role RLS/rollback/two-build acceptance evidence and
image-security/hosted-Supabase parity limitations remain outstanding.

## Historical guarded B2 attempt stopped during startup attestation (D68)

October 21, 2026. Owner accepts D67 durable recovery and authorizes one bounded B2
execution using the cached exact image, two planned fresh builds and normal guarded
cleanup. No downloads, substitutions, source/schema corrections or retries. Personal
Docker Desktop license eligibility and the previously accepted bounded image-analysis
limitation persist. **M1-06 remains In progress, not ready for final acceptance.**

### Fresh preflight and private permission

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; one modified tracked
file and sixteen untracked M1-06 files, nothing staged. Existing approved tools
suffice. Fresh focused harness/ownership/storage tests: **322 passed in 5.88 s**.
Reviewed harness/ownership source and both migration hashes match accepted D67/B1.
No approved migration, test definition, storage contract or fingerprint was changed.

Actual local observations before resource creation:

- `desktop-linux`, `unix:///Users/ruyguerra/.docker/run/docker.sock`;
  daemon `a83a090f-8b22-490a-b924-ee2942685ca5`, CLI/Engine **29.8.0**,
  Docker Desktop, Linux/x86_64. Previously recorded Desktop application version
  4.92.0 was not separately re-read; daemon identified itself as Docker Desktop.
- 12 CPUs, **8,321,884,160 bytes VM RAM**, **159,400,247,296 host temporary-volume
  free bytes**. Planned container limits remained two CPUs/2 GiB.
- Trusted absolute executable/helper permission checks and corrected restricted PATH
  discovery passed. Capability normalization and inherited-configuration rejection
  passed. No general `.env` or Docker authentication/configuration secret was read.
- Exact approved image already cached, Linux/amd64, expected entrypoint and RepoDigest:
  `pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
  Local image ID matches that digest. **Zero image downloads.**
- Successful container/volume inventories found **zero** prior `digital-twin-test-`
  resources. D66 orphans were absent; no legacy identity was reused.
- No new material security concern was established from the reviewed state. Complete
  whole-image vulnerability analysis/signature guarantees remain unavailable; this
  is the existing accepted uncertainty, not a vulnerability-free claim.

Fresh private authorization used the unchanged B2 schema and exact migration pins,
license acknowledgment true, directory 0700/file 0600, expiration
**2026-10-21T21:37:49.028544Z**. It was new, valid throughout the attempt and removed
on failure. No previous revoked permission was reused and no cleanup-only permission
was created. The pre-creation receipt binds the originating scope/expiry to this
new nonce, intended names, actual approved daemon and image; no extra fields were
injected into the strict execution-authorization schema.

### Actual execution and retained ownership evidence

First cycle ran **17:38:40.161404–17:38:43.785660 UTC**. The unchanged Harness methods
were driven in the approved order with a private observational audit; no mocks,
transport overrides, monkeypatches or guard bypasses. SQL/test definitions were
unchanged. Audit retained stages, counts, identifiers and sanitized categories only.

- Preflight and create completed. Receipt intent was durably persisted before any
  Docker creation, then actual volume/container metadata was independently inspected
  and committed. Initial stopped-container capability/isolation attestation passed.
- Docker start succeeded. `Harness.start()` then raised **IsolationError** before
  bootstrap or any SQL. The exact failed inner runtime-attestation check/trace was
  not retained; do not invent a network, credential-permission or SQL cause.
- Normal cleanup was attempted through the **same live Harness and still-valid B2
  authorization**. Its attestation also raised IsolationError before stop/removal.
  No cleanup workaround, operation retry or new permission was attempted.
- The original failure was preserved, receipt failure category became
  `execution_failed`, lock was released, execution permission revoked/removed and
  the second planned fresh build was **not attempted**.

Remaining exact resources:

| Resource               | Actual identity / metadata                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| Container name         | `digital-twin-test-b47078a00f8fa00716791732`                                                                  |
| Immutable container ID | `7a650ef6d008cf62b37c6b84be54c0c8672b17a9b53ebc7aba77f634a1609e27`                                            |
| Container creation     | `2026-10-21T17:38:40.884917477Z`                                                                              |
| Volume                 | `digital-twin-test-b47078a00f8fa00716791732-data`                                                             |
| Volume creation        | `2026-10-21T17:38:40Z`; local driver/scope, matching recorded mountpoint metadata                             |
| Volume mountpoint      | `/var/lib/docker/volumes/digital-twin-test-b47078a00f8fa00716791732-data/_data`; no contents inspected        |
| Protected receipt      | `/private/tmp/digital-twin-b2-d68-5c4l_rhz/ownership-digital-twin-test-b47078a00f8fa00716791732/receipt.json` |

Read-only post-failure inspection: container **running**, started
`17:38:42.311744518Z`, exit code 0, no OOM/Error flag. Network `none`, no host ports,
nonprivileged, expected five `CAP_` capabilities and no-new-privileges, two CPUs/2 GiB.
Fresh structural `check_container` passes with actual running state; this does not
identify or clear the failed earlier runtime attestation. Volume metadata matches
its receipt and its only consumer is the exact container. No further exec, readiness,
SQL, start, stop or removal was performed after revocation. Bounded logs were read
in memory and reduced to fixed startup categories/version only, never persisted raw.

The receipt reopens with checksum/schema/inode/lock checks passing, generation **5**,
both resource states **observed**, original nonce/identity evidence present and
failure category `execution_failed`. Directory 0700; receipt/lock 0600. Unlike D64,
this run has a genuine pre-creation ownership receipt. It remains outside Git for
future explicitly authorized recovery; do not remove its private parent. No claim
of full real cleanup-only/partial-crash validation is made.

### Actual database results — blocked, not passing

| Verification                                      | Actual outcome                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| PostgreSQL server                                 | **17.11 from actual startup log**, not an authenticated SQL version probe                            |
| pgvector installed/activated version              | **Unverified**; approved image expects 0.8.7, but the version/activation checks were not reached     |
| Authored bootstrap / SQL calls                    | **0 / 0**; image entrypoint initialized PostgreSQL during authorized startup                         |
| Approved migrations applied                       | **0 of 2**                                                                                           |
| Real acceptance SQL checks                        | **0 passed, 0 failed at SQL level**; entire suite blocked before entry, not counted as skipped tests |
| Restricted-login/RLS/role results                 | **Not reached**, no passing authorization evidence                                                   |
| Injected migration failure / transaction rollback | **Not reached**                                                                                      |
| Fresh builds completed                            | **0 of 2**; one startup/attestation failure, second build not attempted                              |
| Resource cleanup                                  | **0 containers/volumes removed**; guarded cleanup blocked before destructive commands                |
| Cached image                                      | Preserved, exact identity verified after failure                                                     |

The original blocking category is **startup runtime attestation: IsolationError**;
no SQL failure or required schema correction has been established. The audit did
not capture the precise inner failed guard, so root cause remains unresolved.
Do not use later structural success as permission to repeat the failed execution.

### Required next decision and limitations

Stop B2. Separately authorize bounded diagnosis of the original runtime-attestation
failure and **stopping only this exact independently attested running container**.
The cleanup-only scope cannot stop a running object. After it is stopped and fresh
ownership/isolation/consumer checks pass, separately authorize a new private,
short-lived cleanup-only permission tied to this actual receipt/nonce/intent hash
and exact recorded resource identities. No old authorization can be recreated/reused.
If recovery guards fail, leave resources untouched. No prune or image removal.

After diagnosis/recovery, any new B2 attempt needs another explicit owner decision
and fresh private permission/preflight; two planned builds are not failure retries.
All migration/constraint/restricted-login RLS/rollback/rebuild acceptance evidence
remains outstanding. Managed Supabase role/default-grant/JWT/API/extension parity
and full image vulnerability analysis remain unverified. M1-06 is **not Done**.

D68 changes only `IMPLEMENTATION_PLAN.md`, this report,
`docs/verification/M1-06-h5-readiness.md` and `docs/database-setup.md`. Formatting,
`git diff --check` and byte-preservation checks pass; all implementation/migration/
fixture/test/content/contract/lock bytes, approved fingerprint and D08's five findings
and original November 19, 2026 or M1-17 deadline remain unchanged. No commit/push/deploy.
Earlier permission/resource-state statements below are historical and superseded.

## Historical durable recovery preparation (D67) — offline only

Owner accepts D66 cleanup and authorizes protected ownership receipts and a separate
cleanup-only scope **offline**. Harness now durably writes a private creation intent
before any disposable resource creation, records actual inspected IDs/metadata,
and preserves atomic lifecycle/failure states. New cleanup-only permission binds
to that receipt, execution nonce, intent hash, exact resource IDs, daemon/context and
image, expires within one hour and is consumed after attempted recovery. Every
command is allowlisted and rechecks authorization/receipt; fresh inspection and a
stopped container/zero-other-consumer checks remain mandatory. No legacy adoption,
create/start/pull/SQL or force/prune authority exists in cleanup scope.

[Detailed lifecycle, scopes, crash limits and test evidence](M1-06-stage-b1.md#durable-ownership-and-cleanup-only-recovery-d67)
are authoritative. **Focused: 322 passed; full Python regression: 675 passed in 200.41 s.**
Syntax, full repository formatting and `git diff --check` pass. These are offline
simulations, not real Docker/PostgreSQL evidence. A create-before-ID-save crash leaves an ambiguous object untouched;
a pending/corrupt receipt stops recovery. Protected receipts do not replace fresh
Docker evidence or defend against hostile same-UID/Docker administrators. Running
containers require a separately approved stop action. Cleanup authorization cannot
turn into B2 execution permission.

No Docker/hosted/provider contact, actual authorization, credentials, SQL, mutation,
installation or dependency change in D67. Real recovery and B2 need separate owner
authorization. M1-06 stays In progress; D08 and approved contracts/fingerprints unchanged.
Earlier resource states and proposed-not-implemented statements below are historical.

## One-time exact-resource recovery completed (D66)

October 21, 2026. Owner explicitly authorizes removal of only the exact orphaned
container and volume below, accepts the missing original independent creation-time
nonce receipt for this exception alone, and requires fresh safety checks. This is
**exceptional recovery, not standard runner authorization or B2 resumption**. Owner
acceptance does not recover or retroactively establish a missing nonce receipt.
Existing approved Docker/Python tooling suffices; no new tool/dependency, credentials
or authorization file was created, and revoked B2 permission was not reused.

### Fresh verification and accepted evidence

Recovery ran **17:09:00.761645–17:09:13.602243 UTC**. Final pre-container-deletion
checks passed at **17:09:11.449402 UTC**. The preceding read-only assessment at
17:03:41 UTC, genuine D64 private audit and D65 observations were compared with fresh
Docker observations; a second full snapshot matched before deletion.

| Observation                | Verified actual value                                                                                                                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Context / endpoint         | `desktop-linux`; `unix:///Users/ruyguerra/.docker/run/docker.sock`                                                                                                                                                           |
| Daemon                     | `a83a090f-8b22-490a-b924-ee2942685ca5`, Docker Desktop Engine 29.8.0, Linux/x86_64                                                                                                                                           |
| Container name             | `digital-twin-test-d9a2deff4fdc0621858b64f4` resolves to the exact full ID below                                                                                                                                             |
| Container ID               | `d134ac7813cca4ab8c3a53b1877d6f1fc4b9a9ad4da0a6580cb2189e229f0b75`                                                                                                                                                           |
| Container creation/state   | `2026-10-21T16:21:06.229925146Z`; `created`, running false, start/finish timestamps zero, restarts 0, not paused/restarting/dead; consistent with never started                                                              |
| Volume identity            | `digital-twin-test-d9a2deff4fdc0621858b64f4-data`, created `2026-10-21T16:21:06Z`; local driver/scope, null options                                                                                                          |
| Volume mountpoint metadata | `/var/lib/docker/volumes/digital-twin-test-d9a2deff4fdc0621858b64f4-data/_data`; contents never read                                                                                                                         |
| Labels                     | Exact project/owner keys; expected project value; owner nonce equal on both resources and its hash matches the newly observed 17:03 assessment fingerprint; raw nonce omitted                                                |
| Pinned image               | Linux/amd64, `pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`, same container/cache/D64 identity                                                                                  |
| Isolation/security         | Corrected `check_container` passed unchanged; network `none`, no addresses/published ports/bind mounts; one exact local volume at `/var/lib/postgresql/data`; approved command/entrypoint/capabilities/limits, nonprivileged |
| History comparison         | Exact IDs/image and safe HostConfig fields match D64; creation/state match D65; container filesystem diff empty                                                                                                              |
| Consumers before removal   | Only the authorized full container ID                                                                                                                                                                                        |
| Concurrent-change checks   | Repeated snapshot/context checks and bounded daemon event queries found no intervening unrelated events; resource inventories compared before/after                                                                          |

The 17:03 nonce hash is a **new recovery-assessment observation**, not an independent
creation-time record. Volume identity has no immutable container-style UUID; exact
name, creation time, driver/scope, mountpoint, labels and consumers were compared.
The owner explicitly accepts this attribution limitation for these two resources
only. The ordinary Harness neither adopted these objects nor had its guards changed.

### Exact actions and actual results

A temporary, fixed-command exceptional procedure used the reviewed Docker process
boundary (absolute existing executable, explicit context, minimal environment,
no shell). It did not install a general recovery tool or alter the standard runner.
Only these two mutating Docker commands were issued, in order:

```sh
/Applications/Docker.app/Contents/Resources/bin/docker --context desktop-linux rm d134ac7813cca4ab8c3a53b1877d6f1fc4b9a9ad4da0a6580cb2189e229f0b75
/Applications/Docker.app/Contents/Resources/bin/docker --context desktop-linux volume rm digital-twin-test-d9a2deff4fdc0621858b64f4-data
```

Both returned exit 0 and their exact expected identifiers. No force, `-v`, stop,
start, prune, wildcard, image or network removal was used. Between removals, fresh
context/daemon/volume inspections matched the saved metadata and confirmed **zero
volume consumers**, then rechecked immediately before removal.

Post-cleanup successful inventory queries prove the exact container and volume are
absent. No recovery resource remains. Container/volume inventories differ only by
the authorized removals; image/network inventories are unchanged. Bounded daemon
events contain only the two expected resource removals and no unrelated event.
These observations support no concurrent unrelated change during the checked window;
they do not assert a global Docker-administrator lock or atomic conditional deletion.
The exact approved image remains cached with unchanged identity/platform/digest.
No unrelated resource was targeted by any mutating command. A sanitized temporary
receipt outside Git records identifiers, checks, timestamps and results only;
no credentials, private Docker config, raw nonce, SQL or volume contents were retained.

### Remaining requirements and future improvement — not implemented

The orphaned-resource blocker is resolved. **No B2 execution is authorized** and no
PostgreSQL server, bootstrap, SQL, migration, constraint/RLS, rollback or rebuild
was run here. Real database verification and two fresh rebuilds still require a new
explicit owner decision/private unexpired B2 permission and mandatory preflight.
PostgreSQL 17.11/pgvector 0.8.7 remain expected metadata versions, not measured live
versions. Complete image vulnerability analysis and hosted Supabase-specific parity
remain unverified. M1-06 stays **In progress**, not ready for final acceptance.

Separately approve future runner hardening before implementation: write a protected
creation-intent receipt before resource creation, including generated ownership nonce
and approved target/configuration; atomically append actual created IDs and inspected
metadata; preserve independent evidence outside caller claims; support a distinct
short-lived cleanup-only permission tied to that receipt and exact resources; reattest
immediately before nonforced deletion; fail closed on mismatches, extra consumers,
expiry or incomplete evidence. Never automatically adopt old resources or treat this
one-time exception as routine cleanup authority. No such functionality was added.

Only `IMPLEMENTATION_PLAN.md`, this report, `docs/verification/M1-06-h5-readiness.md`
and `docs/database-setup.md` changed in D66. Snapshot verification preserves all
implementation/test/migration/content/contract/lock bytes and approved fingerprints;
D08's five development-only findings and November 19, 2026 or M1-17 deadline are
unchanged. Formatting and `git diff --check` pass. No redundant Python rerun for
these documentation-only edits; D65's accepted test results remain historical.
Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; one modified tracked
file, fourteen untracked files, no staged changes, commit, push or deployment.
Earlier permission/resource-state statements below are historical and superseded
by this completed exceptional cleanup; they grant no further authority.

## Capability normalization and conditional cleanup review (D65)

October 21, 2026. Owner authorizes only a narrow offline guard correction, offline
tests, exact-resource read-only inspection and conditional cleanup. **No new B2
attempt, image pull, container start, SQL or migration is authorized. M1-06 remains
In progress.** Existing Python/pytest/Node formatting tools and the already approved
Docker CLI suffice; no new Skill, dependency, driver, plugin or tool is proposed.

### Confirmed defect and minimal correction

`Harness.attest()` obtains capability values directly from Docker inspect
`.HostConfig.CapAdd`. Actual Docker 29.8.0 returns `CAP_CHOWN`, `CAP_DAC_OVERRIDE`,
`CAP_FOWNER`, `CAP_SETGID`, `CAP_SETUID`; the guard compared their sorted spellings
with unprefixed `CAPS`, causing the D64 stop.

`knowledge.database_harness.normalized_capabilities` now accepts a **list of exact
strings**, strips at most one uppercase `CAP_` prefix, permits only the original
five allowed names and rejects repeated semantic names (including mixed-spelling
duplicates). The guard still requires the **complete exact set**. Unknown, excessive,
lowercase, whitespace-padded, double-prefixed, nonstring, missing and malformed
entries fail closed. Reordering or mixing valid spellings of different capabilities
has no effect on meaning. This is a spelling correction, not a privilege expansion.
`CapDrop=[ALL]`, no-new-privileges, identity/ownership, pinned image, stopped/running
state, network, ports, mounts and all other controls remain intact. No authorization,
cleanup, SQL, migration or storage behavior changed.

Focused regression: **255 passed in 2.40 s**, including 49 new cases covering the
representations, forbidden/unknown entries, duplicates, malformed inspect structures,
unchanged host guards and cleanup-only authorization refusal before Docker discovery.
These tests use synthetic observations/fake transports, not real PostgreSQL evidence.
**Full Python regression: 608 passed in 144.25 s.** Socket denial and the focused
tests' real-process-discovery prohibition remain unchanged.

Actual focused command (existing pinned environment; no synchronization/install):

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_storage_contract.py -q
```

The full regression uses the same prefix and `python -B -m pytest -c
services/knowledge/pyproject.toml -q` without focused paths. Python AST parsing,
`fnm exec --using=22.23.3 npm run format:check` and `git diff --check` pass.
The revised harness SHA-256 is
`645c0a5e8697f451fd7d843d72ead661534788c7790b415be1825c331d63302d`.
Snapshot comparison confirms only the six D65 files below changed. Exact D08 row
matches HEAD. Branch remains `main`, HEAD
`ddc998de541fd273b17d9e84ed83066790ce91bc`; total pending inventory remains one
modified tracked file and fourteen untracked files, no staged work.

### Exact-resource read-only inspection

Only explicit local `desktop-linux` Unix-endpoint requests were made through the
reviewed fixed Docker executable/environment. No Env, logs, credential helper output,
Docker config secrets, unrelated resource descriptions or raw owner nonce were
printed or persisted. Observations obtained directly from Docker:

| Check                   | Actual evidence                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Container               | `d134ac7813cca4ab8c3a53b1877d6f1fc4b9a9ad4da0a6580cb2189e229f0b75`, name `digital-twin-test-d9a2deff4fdc0621858b64f4`; exact match to private D64 audit IDs        |
| Volume                  | `digital-twin-test-d9a2deff4fdc0621858b64f4-data`; local driver, no driver options; exact prior recorded name                                                      |
| Creation                | Container `2026-10-21T16:21:06.229925146Z`, volume `2026-10-21T16:21:06Z`, within recorded failed-run interval                                                     |
| State                   | `created`, running false; StartedAt/FinishedAt zero, RestartCount 0; no container start performed                                                                  |
| Image                   | Approved immutable RepoDigest cached, Linux/amd64; container image identity matches cached image and D64 private record                                            |
| Labels                  | Exact project/owner keys; project matches; 64-hex owner nonce well-formed and equal on both resources; nonce not disclosed                                         |
| Structural guard        | Corrected `check_container` passes on fresh inspect; expected entrypoint/command, exact one owned volume mount, no bind mounts, no privilege/host namespace excess |
| Effective host settings | All previously recorded safe HostConfig fields unchanged; network `none`, no published ports; network names and ports unchanged from D64                           |
| Consumers               | Volume-filtered all-container ID query returns only the exact stopped container; no unexpected consumer                                                            |
| Filesystem              | Exact-container `docker diff` empty                                                                                                                                |
| Prior permission        | Revoked D64 authorization file remains absent; no new permission file created                                                                                      |

No in-container network/SQL probe was run. The container has never started; host
inspection does not prove future effective in-container isolation. Structural labels,
matching historical IDs/time and sole-consumer checks support association with the
failed run, but **the prior private audit contains no independent saved owner nonce**.
Matching nonce labels alone are not an independent creation-time attestation; do not
claim cryptographic provenance, complete historical immutability or exclusive
ownership proof sufficient for destructive adoption.

### Cleanup outcome: intentionally blocked

**Neither resource was removed or modified. The cached image was preserved.**
`validate_authorization` accepts only scope `M1-06-stage-b2` and the exact operations
`create/start/bootstrap/migrate/test/cleanup`. A `cleanup`-only file is rejected.
`Harness` owns only resources returned by its own create operations; there is no
cross-process adoption/resume API. Its current cleanup also calls `stop` even for a
stopped container. Therefore the existing mechanism cannot safely express this
owner's cleanup-only permission for the prior run. The explicit owner stop condition
applies; no broad B2 authorization was minted, old permission reused, IDs injected
into a new Harness, guard bypassed, direct `docker rm` issued or cleanup attempted.

A separate owner decision is required before implementing a bounded recovery path:
private expiring **cleanup-only** scope restricted to exact container ID/volume,
context and image, with no create/start/exec/pull/SQL capability; trusted creation
receipt/nonce comparison (or an explicitly reviewed alternative evidence policy for
this already orphaned run); fresh independent resource, state, mount and sole-consumer
attestation immediately before exact-ID removal; no forced removal/stop/prune or
unrelated cleanup; revoke private permission afterward. Authorization identifies
permitted operations, never substitutes for independent ownership evidence. No such
recovery code or permission was implemented here.

The normalization fix is offline-tested and the observed stopped container now
passes its structural guard. **A B2 retry is not currently authorized or fully ready**:
resolve the cleanup authorization/ownership gap and separately approve a fresh
private B2 permission. All PostgreSQL constraint/RLS, rollback and two-rebuild results
remain pending (zero executed). Full image vulnerability analysis and managed
Supabase role/default-grant/JWT/API/extension parity remain unverified.

Changed in D65: `services/knowledge/src/knowledge/database_harness.py`,
`services/knowledge/tests/test_database_harness.py`, `IMPLEMENTATION_PLAN.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/verification/M1-06-h5-readiness.md`,
`docs/database-setup.md`. Migrations, approved fingerprint, contracts/content,
dependency locks and D08's five findings/deadline are unchanged. No commit/push/deploy.

## Current reauthorized attempt: pull succeeded, isolation guard stopped execution (D64)

October 21, 2026. Owner accepts D63's helper correction, confirms unchanged personal
Docker Desktop license eligibility and explicitly accepts the documented incomplete
image vulnerability analysis for this isolated synthetic environment. Owner permits
one new exact-digest pull, then the unchanged guarded tests only if every guard
passes. This section supersedes earlier current-permission statements below;
historical evidence is retained. **Execution has stopped; M1-06 remains In progress
and is not ready for final acceptance.** No retry or guard correction was performed.

### Fresh preflight and single pull

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`. Starting pending
inventory: one tracked modification and fourteen untracked files, all M1-06, nothing
staged. Existing approved tools suffice. No installation, Supabase CLI or new tool.

- Docker Desktop **4.92.0 (240144)**, CLI/Engine **29.8.0**, API 1.56;
  already-running local `desktop-linux` context at
  `unix:///Users/ruyguerra/.docker/run/docker.sock`, Linux amd64/x86_64.
- Docker VM: **12 CPUs, 8,321,871,872 bytes RAM**. No unrelated resources modified.
- Exact Docker CLI/helper locations and executable/permission checks passed.
  Effective child PATH remains `/usr/bin:/bin:/Applications/Docker.app/Contents/Resources/bin`.
  Structural configuration selects the existing desktop credential store; no
  credential value was printed, copied into Git or changed. No general `.env` read.
- Reviewed harness SHA-256 remains
  `cdd2b8e95bb33283c3102ddc7c3225b9570820fe7882159cd016b2b54ad81377`;
  migrations and SQL test definitions unchanged. Environment rejection, redaction,
  image/context and ownership checks remain enabled.
- Fresh authorization: private directory 0700/file 0600, specific B2 scope and exact
  image/migration pins, license acknowledgment true. Expiry
  **2026-10-21T20:18:54.088179Z**; execution ended before expiry. Previous revoked
  authorization was not reused. The fresh authorization was removed on failure.
- Official manifest/provenance/advisory review below remains applicable; complete
  package vulnerability analysis and independent signature verification are still
  unavailable. No clean-image claim or newly established material advisory.

Exactly **one** pull succeeded (exit 0), completed **16:19:24.667479 UTC**:

```sh
docker --context desktop-linux pull --platform linux/amd64 pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3
```

It ran through the reviewed fixed-environment process boundary, using the existing
credential helper normally. No retry, alternate registry/image, login/logout or
configuration change. Post-pull harness preflight independently confirmed the exact
RepoDigest, Linux/amd64 architecture and expected entrypoint in the local cache.
The downloaded image remains cached; no image removal was attempted.

### Actual stop and resource state

First cycle began **16:21:04.632775 UTC**, stopped **16:21:07.366454 UTC** at
`Harness.create()` → `attest()` → `check_container()`, before credential copy,
container startup, PostgreSQL bootstrap or any SQL. Docker returned these added
capabilities:

```text
CAP_CHOWN, CAP_DAC_OVERRIDE, CAP_FOWNER, CAP_SETGID, CAP_SETUID
```

The guard compares against `CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `SETGID`, `SETUID`
without prefix normalization (`services/knowledge/src/knowledge/database_harness.py`,
`CAPS` and `check_container`, currently line 391). This is a concrete representation
mismatch sufficient to reject the observation with `IsolationError`; it does not
establish that all remaining guard conditions would pass. No security control was
relaxed, and no runner/migration correction was made during execution.

Sanitized effective observations: network mode `none`, no host port bindings,
`PublishAllPorts=false`, `Privileged=false`, `CapDrop=[ALL]`, no-new-privileges true,
restart policy `no`, memory 2,147,483,648 bytes, two CPUs, and `running=false`.
No effective in-container network, server, credential or SQL checks were reached.

Resources created and **left untouched because cleanup re-attestation failed**:

| Resource               | Exact identifier                                                   |
| ---------------------- | ------------------------------------------------------------------ |
| Stopped container name | `digital-twin-test-d9a2deff4fdc0621858b64f4`                       |
| Container ID           | `d134ac7813cca4ab8c3a53b1877d6f1fc4b9a9ad4da0a6580cb2189e229f0b75` |
| Disposable volume      | `digital-twin-test-d9a2deff4fdc0621858b64f4-data`                  |

The volume's independent initial ownership check passed; full container attestation
failed. The unchanged cleanup path re-ran the guard and refused further operations.
**Zero containers/volumes removed**, no network resource created, no broad prune.
No database password/pgpass archive was copied into the stopped container. Resource
IDs above are diagnostic identifiers, not sufficient independent cleanup proof.
A separately approved correction/cleanup plan must re-establish exact ownership;
never treat this report alone as permission to delete resources.

### Actual verification counts and remaining work

| Verification                                          | Actual result                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| Pinned image pull                                     | 1 attempt, 1 success                                                     |
| Fresh harness preflight                               | Passed for first cycle                                                   |
| Fresh resource creation                               | 1 stopped container and 1 volume; subsequent guard failed                |
| PostgreSQL / pgvector runtime versions                | **Not reached / unverified**; 17.11 / 0.8.7 remain metadata expectations |
| Bootstrap / SQL statements / migrations               | **0 / 0 / 0**                                                            |
| Constraint / restricted-login / RLS tests             | **0 executed**, no passing database evidence                             |
| Rollback / injected migration failure / repeatability | **Not reached**                                                          |
| Completed fresh builds                                | **0 of 2**; second cycle never attempted                                 |
| Cleanup                                               | Blocked by unchanged guard; both resources remain                        |
| Authorization lifecycle                               | Fresh permission removed on failure; no usable authorization retained    |

A private observational audit captured stages, counts, SQLSTATE categories and
selected nonsecret Docker fields only; it did not replace the runner, test cases or
transport. No raw SQL errors/passwords were retained. All approved migrations,
contracts, source hashes, fingerprint, content, dependency locks and D08's five
findings/deadline remain unchanged. Only the three documentation files requested
for this execution changed. Documentation formatting and `git diff --check` pass;
byte comparison against the pre-attempt snapshot confirms all other files unchanged.
No offline regression rerun is represented as real PostgreSQL evidence.

Required next decision: separately authorize a narrowly tested capability-name
compatibility correction and ownership-verified cleanup of these exact resources.
A new execution authorization would then be needed for any future B2 attempt;
this failed attempt grants no automatic retry. Supabase managed-role/default-grant,
JWT/API and hosted extension compatibility remain unverified, as do all standalone
SQL/RLS acceptance requirements. No commit, push, deployment or Done status.

## Historical initial preflight (D61)

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`. Starting tree:
one modified tracked file (`IMPLEMENTATION_PLAN.md`) and thirteen untracked paths,
exactly the fourteen M1-06 files in the B1 report. All are within accepted Stage
A/B1 scope; no unrelated pending work or staged file. SHA-256 snapshot retained
outside Git for preservation verification. Read applicable AGENTS/specification,
plan, A/H5/B1 reports, guide, both migrations, actual harness/guards and synthetic
fixture/real SQL definitions. Existing approved tools suffice; no new tool/Skill,
plugin, driver, package or Supabase CLI is used.

| Observation              | Actual result before any image download/resource creation                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Docker endpoint          | `desktop-linux`: `unix:///Users/ruyguerra/.docker/run/docker.sock`; local Unix endpoint, no context change.                                                                                                                    |
| Desktop / engine         | Already reachable; Desktop **4.92.0 (240144)**, Engine **29.8.0**, API 1.56; no activation/start performed.                                                                                                                    |
| Platform                 | Linux amd64/x86_64, kernel 7.0.12-linuxkit; containerd 2.3.5, runc 1.5.1.                                                                                                                                                      |
| Docker VM                | **12 CPUs**, **8,321,867,776 bytes RAM**; meets runner minimum two CPUs/3 GiB VM, planned container two CPUs/2 GiB.                                                                                                            |
| Disk                     | Host temporary volume about **148 GiB free**. Docker.raw sparse file logical 499,963,133,952 bytes, allocated 10,311,790,592 bytes. This is disk-image capacity/allocation, not a direct VM filesystem free-space measurement. |
| Aggregate Docker storage | Three images totaling 1.097 GB, zero containers/volumes; build cache 8.155 GB. Read-only aggregate query, no cleanup or unrelated-resource modification.                                                                       |
| Environment              | No inherited PG/DATABASE/POSTGRES/DB/RAG/SUPABASE/DOCKER/COMPOSE/DOTENV connection configuration or direct-connection aliases detected. General `.env` not read.                                                               |
| Implementation           | Harness `ccc0a13a6bcb5ca77d1d95ef1aabbac0187de76e3ca682e77b0a10e354ba9106`; SQL cases `bb495ad8e5fbaaaca03fe659e1187000e8ebbab77a20ecd46a50fc2b28518239`. Reviewed B1 implementation unchanged.                                |

Migration byte pins match accepted B1:

- 001: `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e`.
- 002: `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077`.

Inspection commands used only the approved existing Docker binary, explicit local
context, selected endpoint/version/resource fields and `system df` aggregates.
No unrelated container secrets, environment or account data was displayed.

## Official image integrity and security review

Candidate `pgvector/pgvector:0.8.7-pg17-bookworm`; execution selection is exclusively
`pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
Public official registry metadata independently rehashed:

- Linux/amd64 manifest matches approved digest; 16 layers, **160,545,628 bytes**
  compressed (about 153 MiB). No image layer was downloaded during this review.
- Image config hash `sha256:151aa1c2e849e7828ed8aef2183ae15f692cbe887d2f28921d8b44b26e154d7e`;
  platform Linux/amd64, built October 1, `PG_VERSION=17.11-1.pgdg12+2`.
- Official version tag index includes that exact platform manifest and an
  associated BuildKit SLSA provenance v1 attestation manifest
  `sha256:02cf0b79fece986178e4b29e08e75637a286455026b0e12ae9e0c1199aa743eb`.
- Attestation JSON hash `sha256:5d672a3ccfa8e19eeb16e16704386282f4587e1faa899eedbbd4572217727c6b`
  reverified; subject matches approved platform digest. Resolved dependencies
  identify official `postgres:17-bookworm` amd64 base
  `sha256:639ab7ceb90e13123085b741fb31ef493fba25463002f6da665352e7b534b652`
  and pgvector v0.8.7 source commit `f37c13f68b57d2c3472b2214fbcff699d6d34876`.
  That source matches the official GitHub v0.8.7 tag object.

Registry metadata was requested from official Docker Hub auth/registry endpoints;
anonymous read tokens stayed in memory. Public JSON attestations/configuration
were read, not executable archives or container filesystem layers. Attestation
is hash-associated publisher metadata; no independent signature verification or
SLSA compliance claim. Builder identity is empty and completeness flags are false.
No whole-image package SBOM/advisory scan is available from this review. The image
is **not claimed vulnerability-free**; Debian/library/transitive exposure remains
uncertain. No material concern requiring image substitution was established by
the reviewed official evidence; any later material finding stops execution.

Official [v0.8.7 changelog](https://github.com/pgvector/pgvector/blob/v0.8.7/CHANGELOG.md)
includes the IVFFlat build overflow fix. The
[public pgvector advisories API](https://api.github.com/repos/pgvector/pgvector/security-advisories)
returned an empty list; that is not evidence of no vulnerabilities. The
[PostgreSQL security table](https://www.postgresql.org/support/security/)
currently lists fixes through 17.11. The
[official Dockerfile](https://github.com/pgvector/pgvector/blob/v0.8.7/Dockerfile)
uses v0.8.7 source with official PostgreSQL base. Docker Desktop's
[license guidance](https://docs.docker.com/subscription-billing/desktop-license/)
allows personal/qualifying free use and lists paid-license cases; no account,
billing or license token was inspected.

## Owner license acknowledgment and resumed attempt (D62)

Owner explicitly confirms individual use on their own Mac for this personal
Digital Twin portfolio, not on behalf of an employer/organization, and confirms
eligibility for the free Docker Desktop license under current terms. The owner
instructed recording `docker_desktop_license_confirmed: true` in the existing
mechanism and resuming B2 without expiry/guard bypass.

No prior executable B2 permission file existed during the license wait. Created
the initial private 0700 temporary directory and 0600 `authorization.json`, outside
Git/general `.env`, with the actual owner acknowledgment, exact image/context and
migration hashes, all bounded operations, and a four-hour expiration:
**2026-10-21 19:54:56.236150 UTC**. Revalidated through the unchanged
`private_file`/`validate_authorization` implementation before the pull. No expired
permission was extended, renewed or ignored. Existing implementation and migration
hashes still matched reviewed B1; inherited DB configuration remained absent.

Read-only preflight was refreshed: same already-running local Unix Docker endpoint,
Desktop/Engine/platform/resources and ~148 GiB host free space. No Docker activation
or context change. Public image provenance/security findings above remain the
reviewed basis, with explicit incomplete-analysis limitations.

## Actual execution result — stopped at image download

Executed **one** exact digest-pinned download attempt through the existing
`Process` boundary (fixed Docker binary, explicit local context, minimal environment,
no shell), after authorization validation:

```sh
/Applications/Docker.app/Contents/Resources/bin/docker --context desktop-linux pull --platform linux/amd64 pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3
```

Result: **exit code 1**, at **2026-10-21 15:55:05.659750 UTC**, returned immediately.
No automatic retry, alternate image/provider, restriction relaxation or source
correction. Raw native output was captured by the subprocess boundary but not
emitted or retained; only exit status/timestamp/image pin were recorded. Therefore
the specific native failure reason is **unconfirmed**, not a diagnosed SQL/network
or credentials error. No unrestricted error output/credential was persisted.

Read-only post-failure inspection through the same local Docker process boundary:

| Check                                         | Actual result                                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Daemon version                                | Exit 0; still reachable, Engine 29.8.0, Linux/amd64.                                                                                             |
| Approved image inspection                     | Exit 1; approved image could not be verified locally. No image substitution. Partial layer/cache effects of the failed pull are not established. |
| Containers                                    | Exit 0; empty list.                                                                                                                              |
| Volumes                                       | Exit 0; empty list.                                                                                                                              |
| Bundled credential helper filesystem presence | `docker-credential-desktop` exists in the Docker application Resources/bin directory, but not in the runner's fixed `/usr/bin:/bin` PATH.        |

The helper/PATH observation is a **possible compatibility issue**, not proof of
the pull's cause: no credential-store configuration, account/keychain values or
helper secrets were inspected. No helper was explicitly invoked, Docker configuration
changed, PATH broadened or download retried. A later bounded sanitized download
diagnostic must establish the actual failure before choosing a correction.

The mandatory image availability/preflight condition is unmet. **Stopped before
container creation, startup, database connection or any SQL.** No fresh database
build was attempted. Actual PostgreSQL and pgvector versions were not queried;
17.11/0.8.7 remain source/registry metadata expectations only.

| Required real verification                    | Actual outcome                                   |
| --------------------------------------------- | ------------------------------------------------ |
| Migrations 001 and 002                        | **0 executed**, no committed migration receipts. |
| PostgreSQL constraints/vector/integrity tests | **0 executed**, not passing evidence.            |
| Restricted-login/RLS/role-escalation tests    | **0 executed**, not passing evidence.            |
| Rollback/injected migration failures/replay   | **Not executed**.                                |
| Two fresh isolated builds/repeatability       | **0 of 2 executed**.                             |
| SQL/bootstrap corrections                     | None made; no database/SQL failure was observed. |

## Cleanup and retained evidence

No container, volume, network, database, role, extension or synthetic DB credential
was created, so no Docker/database cleanup was performed. No uncertain target or
owned resource identifier exists to report. Unrelated images/cache/resources were
left untouched; no prune. Do not describe the failed pull as a successful image
installation or assert that partial download/cache bytes were removed.

Removed/revoked **only the freshly created private authorization file**, after
checking its private-file ownership/permissions. It was still unexpired. The
private directory retains only nonsecret sanitized pull/post-failure metadata;
no usable approval, password, connection secret, raw SQL, vector or full error.
No retry or new authorization file was created after the failure.

## Remaining acceptance and compatibility

Real standalone SQL/RLS evidence is still pending; M1-06 is **not ready for final
owner technical acceptance**. Diagnose and resolve the failed download under a
bounded follow-up decision, then repeat required preflight before execution. Supabase managed ownership and
default grants, auth/JWT/API role mapping, service_role, platform extension
packaging and hosted permissions remain outside this standalone scope even if it
passes. No production or hosted credential is needed or permitted.

D08 remains unchanged with its five development-only findings and original
**November 19, 2026 or M1-17, whichever first** reassessment deadline. No new
security waiver, dependency change or downstream work. No commit/push/deployment.

## Offline checks and changed files

Pre-license preflight focused verification (reused after this documentation-only
resume; no implementation changes): **199 passed in 3.58 s** using the existing pinned
Python/pytest command recorded in B1 (runner plus storage tests), with unchanged
socket denial and no actual Docker subprocess from the offline suite. Existing
formatter and git diff whitespace checks pass after documentation edits. No full
application regression is newly claimed for this documentation/execution step.

Files changed in this B2 attempt: `IMPLEMENTATION_PLAN.md`,
`docs/database-setup.md`, `docs/verification/M1-06-h5-readiness.md`, and new
`docs/verification/M1-06-stage-b2.md`. Harness, bootstrap, SQL cases, migrations,
contracts, content, dependency locks and fingerprint are unchanged. Total pending
inventory becomes fifteen paths (initial fourteen plus this report), one tracked
modified file and fourteen untracked files; none staged. Complete initial inventory
is retained in the B1 report and matches this run's preflight.

## Bounded local pull diagnosis and offline correction (D63)

Owner authorizes read-only local configuration/executable diagnosis and the
smallest offline correction for an established runner defect. **No new pull or
B2 execution is authorized.** The revoked authorization remains absent and was
not recreated/reused. No registry/hosted-service request, helper invocation,
container/volume/network lifecycle, SQL or credential-store modification occurred.

### Evidence and attribution

The original failed command and exit status above are retained, but its original
stderr was discarded by the capture boundary. No historical packet trace exists.
Do not invent a verbatim native error or claim direct observation of registry
traffic from exit code 1. Current structural/local evidence establishes the
configured-helper discovery failure independently:

| Read-only observation      | Result                                                                                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker config selection    | No interactive DOCKER_CONFIG override; interactive and guarded HOME/default `.docker` configuration locations match. No general `.env` read.                                                                     |
| Config structure           | `credsStore: desktop`, zero registry-specific `credHelpers` overrides, zero `auths` entries, current context desktop-linux. No credential/token/auth value or full config printed/copied.                        |
| Config continuity          | config.json mtime **2026-10-21 15:42:33.829265 UTC**, before the failed pull at 15:55:05 UTC. No config changes performed.                                                                                       |
| CLI discovery              | Interactive Docker resolves to the runner's exact approved `/Applications/Docker.app/Contents/Resources/bin/docker`.                                                                                             |
| Required helper            | `/Applications/Docker.app/Contents/Resources/bin/docker-credential-desktop` exists, resolves to that same reviewed path, is executable, UID 501/mode 0755. Interactive lookup finds it.                          |
| Original child environment | Fixed PATH `/usr/bin:/bin` cannot find the configured helper. This is a confirmed prerequisite failure, independent of registry credentials.                                                                     |
| File/config permissions    | Config readable, UID 501/mode 0644; helper executable. No alternate config directory, missing installed helper or observed configuration read error explains the mismatch. No keychain/account values inspected. |

Static inspection of the **installed** CLI executable with macOS `nm`/`otool`
(read binary only, no Docker/helper execution) establishes the client flow:
`image.runPull` → `RetrieveAuthTokenFromImage` → `ConfigFile.GetAuthConfig` →
credentials store/native helper. `runPull` calls token resolution at address
`0x17994e9` and tests its error return immediately, before proceeding to the pull
client. `RetrieveAuthTokenFromImage` calls GetAuthConfig at `0x1722981` and returns
its error before encoding registry auth. The native store's credentials path calls
`docker-credential-helpers/client.Get`. Its installed shell-program factory
calls `client.createProgramCmdRedirectErr`, which calls `os/exec.Command`; the
helper name is resolved using the child process PATH before helper execution.

Therefore the established defect is **the restricted child PATH excludes the
helper selected by Docker's existing credential-store configuration**. That local
lookup failure is on the pre-pull authentication path; it provides a deterministic
client-side failure mechanism before the image-pull request, without executing
another pull or querying credentials. Attribution is based on configuration,
lookup and installed-code control flow, not a retained native error/packet trace.
The exact old stderr and independently measured historical network timing remain
unavailable; unrelated registry/network problems after helper discovery are not
ruled out by an offline correction.

Read-only local cache inspection of the exact approved digest returned exit 1,
sanitized category **image_absent** (`No such image` matched internally; raw error
not retained). No registry access, cache deletion or image substitution. The
candidate remains pgvector 0.8.7/PG17-bookworm, amd64 digest
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.

### Minimal correction

`knowledge.database_harness.Process` now uses the fixed child PATH
`/usr/bin:/bin:/Applications/Docker.app/Contents/Resources/bin`. The exact CLI and
`docker-credential-desktop` files must be executable, must resolve to their reviewed
locations and must not be group/other writable. Missing/nonexecutable/writable or
out-of-location symlink executables fail closed before process launch. No user
PATH directory or DOCKER_CONFIG override is inherited; HOME/PATH/LANG remain the
only child environment keys. No shell, helper replacement, credential-store
change, inline authentication, global PATH edit or alternate executable discovery.

The existing store remains enabled. A later authorized pull may use its existing
helper normally; **the correction and tests do not invoke it**. Tests use synthetic
unexecuted executable files and fake subprocesses. Filesystem validation on the
actual existing installation passed; only a local image-inspection request was
sent to Docker. It requires no registry auth/helper call.

Unchanged controls: private expiring authorization, current environment rejection,
exact image/context, no-network/no-host-port target, independent ownership checks,
restricted SQL credentials, safe error suppression, synthetic-only tests and
exact-owned cleanup. No migration, hash, embedding contract/fingerprint, source
approval, dependency or D08 exception changed. B2 and SQL remain disabled without
new separate execution authorization; no usable permission file exists.

### Verification and retry readiness

Fresh focused offline runner/storage suite: **206 passed in 3.16 s**. Seven new
cases reproduce missing helper discovery under the old PATH, verify only the
fixed child PATH locates the synthetic reviewed helper, reject missing/nonexecuting/
writable/symlinked executables, and prove inherited PATH/DOCKER_CONFIG do not leak. The corrected harness SHA-256
is `cdd2b8e95bb33283c3102ddc7c3225b9570820fe7882159cd016b2b54ad81377`.
Existing tests cover error redaction, authorization expiry/revocation, image pin,
context, isolation/ownership and restricted SQL control flow. Real subprocess
construction remains denied by the test fixture; socket denial is unchanged.
**Full Python regression: 559 passed in 182.51 s.** Python AST, formatting and
`git diff --check` passed. All protected migrations/contracts/content/locks, exact
D08 row and release checklists were compared unchanged; revoked authorization is
still absent and Git index empty. No real database
or pull test is counted as passing. No new dependencies/tools or network research.

A **separately authorized retry is appropriate for validating the corrected
client/helper prerequisite**, subject to a new private unexpired file and all
original preflight/security checks. This does not predict registry/SQL success,
clear the whole-image vulnerability uncertainty or establish Supabase parity.
Current authorization permits diagnosis/offline correction only; stop here.

D63 changes six files: `services/knowledge/src/knowledge/database_harness.py`,
`services/knowledge/tests/test_database_harness.py`, `IMPLEMENTATION_PLAN.md`,
`docs/verification/M1-06-stage-b2.md`, `docs/database-setup.md` and
`docs/verification/M1-06-h5-readiness.md`. M1-06 remains In progress. Branch/HEAD
and total pending inventory remain as recorded above; nothing staged/committed.

Actual offline commands for D63 used the B1 pinned fnm/uv prefix:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_database_harness.py services/knowledge/tests/test_storage_contract.py -q
```

Full regression omitted the two focused paths; formatting used the existing local
Prettier/`npm run format:check`, plus `git diff --check`. No install or network call.
Current branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`;
one modified tracked file and fourteen untracked files, nothing staged.
