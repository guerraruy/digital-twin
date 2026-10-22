# Isolated vector store: setup design and approval gates

## Final acceptance (D77)

October 22, 2026: explicit owner approval and independent offline completion
review recorded. **M1-06 is Done**; see the [consolidated acceptance report](verification/M1-06.md).
The following D76 execution and earlier incident records are retained unchanged
as historical evidence. No Docker/PostgreSQL operation was performed for D77.
Hosted Supabase provisioning, credentials and platform parity remain pending
separate authorization; full image vulnerability analysis remains unavailable.
M1-07 and later tasks remain unstarted and require their own authorization.

## Current Stage B2 completion and final acceptance gate (D76)

October 22, 2026. Owner approves D75 and authorizes one new bounded attempt with
two fresh builds. Fresh local daemon/context/cached digest/no-old-resources preflight
and **469 focused tests** passed. Both real PostgreSQL **17.11** / activated pgvector
**0.8.7** builds committed both unchanged migrations and completed **208/208 SQL
acceptance cases each**: **416 passed, 0 failed, 0 skipped, 0 not reached**.
Ten bootstrap calls and 78 result comparisons separately passed. Corrected case
188 returned **23503 in both builds**; JSONB states also matched in both.

Actual restricted logins, FORCE RLS, fingerprint/revocation policy checks, immutable
writes/DELETE/TRUNCATE/promotion denials, constraints, injected-failure/seed/final
transaction rollback and full fresh-build repeatability passed. Real per-container
network/credential/ownership attestation passed. Both exact container/volume pairs
were gracefully stopped and removed under existing guards; protected receipts at
generation 8 retain removed identities/no failure. Postflight confirms zero containers/
volumes, approved cached image retained, permission revoked/removed. No unrelated
resource mutation or image download. No code/schema/contract/hash/lock/D08 change.
[Complete D76 per-build counts, identities, SQLSTATEs and limitations](verification/M1-06-stage-b2.md#current-stage-b2-completion-two-complete-isolated-builds-passed-d76).

**M1-06 technically ready for separate final owner acceptance; remains In progress.**
Local H5 verification complete for approved standalone scope. Hosted Supabase auth/
PostgREST/platform parity and future M1-07/M1-08 behavior remain unverified; application
architecture unchanged. Accepted image-security uncertainty stays scoped to synthetic
local testing. Only four documentation files changed, no commit/push/deployment.
No continuing B2 execution authorization or later-task authority.

## Current offline FK correction and complete fixture audit (D75)

October 22, 2026. Owner authorizes offline correction/audit only. Case 188 now uses
a deterministic absent document UUID and an existing unoccupied release/source pair
(second release + course-synthetic). Both unique keys and the release parent are
valid; only the composite document/source FK is invalid. Expectation **23503**
preserved. Helper rejects identity collisions/exhausted pairs and never mutates seed.

Audited **208 prepared cases**, all **166 expected rejections**, including the **20
unreached cases**. Only case 188 SQL changed; all first 187 passing statements and
all expected states unchanged. Retained permission/uniqueness overlaps and actual
state/order dependencies are explicitly recorded, not treated as offline proof of
PostgreSQL precedence. No additional definite fixture defect found. New regressions
cover FK isolation, key collisions, compatible parents, ordering and both-build
construction. **469 focused tests passed**; full Python: **822 passed in 188.23 s**.
[Complete D75 negative-case ledger, correction and limitations](verification/M1-06-stage-b2.md#current-offline-fk-fixture-correction-and-complete-case-audit-d75).

No Docker/PostgreSQL/SQL, operational authorization, download or provider access.
D74 real results, failure and cleanup/cache evidence unchanged; no fresh daemon
inspection. Schema/RLS/contracts/hashes/fingerprints/runner/locks/D08 preserved.
**M1-06 In progress; prepared for separately authorized full B2 retry**, not final
acceptance. Corrected FK, later policy cases and two real fresh builds remain pending.

## Current B2 result: JSONB passed, membership fixture blocked (D74)

October 22, 2026. Owner approves D73 and authorizes one new B2 attempt, including
two planned builds. Fresh local context/daemon/cached digest/no-old-resources
preflight and **459 focused tests** passed. Existing approved tools reused; no
installation, image download or provider/hosted access. New private expiring
permission and durable receipt used. PostgreSQL **17.11**, activated pgvector
**0.8.7**, both unchanged migrations, actual network/credential isolation passed.

Corrected JSONB string/number/array/object shapes returned **23514**, SQL NULL
**23502**, malformed JSON **22P02**. **187 acceptance SQL cases passed, 1 failed,
0 skipped**; 20 remaining first-build cases and all 208 second-build cases blocked.
Five bootstrap calls and 38 result comparisons separately passed. Real restricted
logins, owner FORCE RLS, provenance/group/bigint checks and injected/seed rollback
passed. No claim of complete suite or two-build repeatability.

Failure at `database_cases.py:183`: missing-document membership expected **23503**,
received **23505**. Static reconstruction confirms that fixture also duplicates
an existing release/source unique key. No code/schema/expectation changed or retry;
isolating the FK fixture needs separate offline approval. Guarded exact cleanup
passed; receipt generation 9 retains failure and removed IDs. Postflight: no test
resources remain, approved image cached; new permission revoked. No unrelated mutation.
[Full D74 counts, SQLSTATE evidence, identities and limitations](verification/M1-06-stage-b2.md#current-b2-attempt-jsonb-verified-membership-fixture-blocked-acceptance-d74).
**M1-06 In progress, not ready for acceptance.** Complete suite and two fresh builds
require a new B2 decision after fixture correction. Hosted Supabase parity and
accepted image-security uncertainty remain. Only four documentation files changed;
all protected implementation/contract/hash/lock bytes and D08 unchanged.

## Current offline JSON fixture correction (D73)

October 22, 2026. Owner accepts D72 evidence and authorizes only offline fixture
correction/tests/documentation. The builder now JSON-encodes known JSONB columns
explicitly, including scalar strings/numbers, and preserves SQL NULL and non-JSON
handling. Original metadata-shape negatives still expect **23514**, required SQL
NULL expects **23502**; a separate malformed-JSON parser case expects **22P02**.
No migration, contract, RLS, ownership/auth/network, source/hash/fingerprint or
lock change. No Docker/PostgreSQL contact, SQL, authorization or B2 retry.

**459 focused tests passed** (65 new fixture cases); full Python: **812 passed in 156.46 s**.
These prove offline serialization/construction, not real SQLSTATE or RLS behavior.
[Full D73 correction, review, commands and limitations](verification/M1-06-stage-b2.md#current-offline-fixture-correction-and-retry-preparation-d73).
D72's 146 real passing cases/two migrations/versions/rollback remain historical;
its failure is not rewritten as a pass. Its verified cleanup/cache state was not
reinspected now. Corrected and subsequent cases plus two fresh complete builds
require new B2 permission and fresh preflight. **M1-06 In progress; prepared for
separately authorized retry, not final acceptance.** D08 unchanged.

## Current B2 result: acceptance blocked by fixture encoding (D72)

October 22, 2026. Owner accepts D71 and authorizes one bounded new B2 attempt,
including two planned fresh builds. Fresh local context/daemon/image/no-old-resource
preflight and **394 focused offline tests** passed. Existing approved tools reused;
no dependency, image pull or hosted/provider access. New private 45-minute permission
and protected receipt used; corrected network attestation passed on the new running
container. Authenticated PostgreSQL **17.11**, available/activated pgvector **0.8.7**.
Both unchanged migrations committed in order; injected-failure rollback and duplicate
migration detection passed. Real restricted-login anonymous/authenticated/runtime
table reads/writes denied; indexer seed/read/rollback and vector/revision checks passed.

Acceptance reached **146 passing SQL cases, 1 failed, 0 explicitly skipped**;
5 separate bootstrap SQL calls and 37 returned-result comparisons passed.
Later cases and second build **blocked**. Mandatory metadata-scalar test expected
23514 but received 22P02: unchanged SQL builder emits raw `scalar` text as JSONB,
instead of encoding a valid JSON string. No schema defect established by this test;
no code/migration fix or retry was attempted. Proposed column-aware JSONB fixture
serialization/regressions need separate approval. Full RLS/constraint suite and two
fresh builds remain incomplete; **M1-06 In progress, not ready for acceptance**.

Same-instance guarded cleanup passed under still-valid execution permission:
normal stop, exact receipt-bound container/volume removal, both absent, cached image
preserved. Receipt generation 9 retains original execution failure and removed
identities; permission revoked/removed. No remaining resources or unrelated mutation.
[Complete D72 evidence, counts, exact identities and correction proposal](verification/M1-06-stage-b2.md#current-b2-attempt-migrations-passed-acceptance-stopped-on-fixture-encoding-d72).
Hosted Supabase parity and accepted residual image-security limitations remain.
Only four documentation files changed; implementation/schema/contracts/locks/D08
unchanged. Separate offline-fix approval and a new B2 permission are required.

## Current network evidence and offline correction (D71)

Owner authorizes one isolated network-only probe and conditional correction;
**probe completed and cleaned up, narrow offline predicate implemented.** No B2,
PostgreSQL startup, SQL, bootstrap or migration. Cached exact approved image,
local desktop-linux/expected daemon, pre-creation protected probe receipt and
private expiring probe-only permission were independently checked. One cap-drop-ALL,
read-only, UID-65534, no-network/no-ports Perl collector exited 0 and was removed;
no disk volume/network created, unrelated inventory unchanged, cached image retained,
permission consumed/removed. No new dependencies or tools installed.

Complete rtnetlink dumps establish actual kinds `ipip`, `gre`, `gretap`, `erspan`,
`vti`, `vti6`, `sit`, `ip6tnl`, `ip6gre` on the nine exact observed default names.
All extras DOWN, UP/RUNNING/LOWER_UP clear, no addresses/routes/master/namespace;
virtual carrier is 1. Only lo has 127.0.0.1/8 and ::1/128, four local routes and
five default rules. The fixed collector/strict decoder now replace runtime proc-file
inventory attestation. Both startup/running cleanup require the same complete
profile; unknown/active links, addresses/routes/rules or missing evidence fail
closed. Stopped cleanup-only scope and ownership/auth/privilege guards unchanged.
Fixed safe phase/category/property diagnostics preserve original failure evidence.

[Full D71 evidence, exact resource identity, test commands and limitations](verification/M1-06-stage-b2.md#authoritative-network-probe-and-conditional-offline-correction-d71)
records the actual probe separately from mocked regressions. Focused tests: **394
passed**; full regression: **747 passed in 142.46 s**. New B2 postgres-user collection,
real two-migration/constraint/restricted-login RLS/rollback/two-build testing and
hosted Supabase parity remain unverified. No automatic B2 retry is authorized.
M1-06 In progress; D08 unchanged. Separate fresh B2 owner permission and full
preflight/receipt/isolation checks remain mandatory.

## Historical preparation and evidence

October 21, 2026. **Migrations remain unexecuted.** Stage A/B1 are offline
preparation; D64 downloaded the approved image and created a stopped container/volume
before a guard stopped execution. D65 corrected the guard offline; D66 below records
the explicitly authorized one-time cleanup. Historical setup procedures below are not evidence of successful SQL setup. M1-06 remains In progress. Read
[Stage A verification](verification/M1-06-stage-a.md) and the plan's D58/H5 records.

## Current offline correction assessment: evidence gap (D70)

Owner conditionally authorizes an offline narrow network correction and explicitly
requires stopping when existing evidence is inadequate for safe classification.
The actual retained D69 per-interface records contain only names, ARPHRD types,
flags/UP bit and operational state; address/route findings are summaries. In
particular type 1 does not independently establish GRE TAP/ERSPAN link kind, and
the IPv4 FIB collector is not a complete per-interface assigned-address collector.
No safe defaults, invented empty address lists or name-based exception were added.

**Implementation stopped before code changes.** The current loopback-only guard,
startup/cleanup behavior and diagnostics remain unchanged. No Docker contact,
authorization, tools/dependencies, tests or SQL were executed/created. Source/test/
migration/contract/lock bytes and D08 unchanged. Documentation format/diff checks pass.
[D70 assessment and bounded evidence proposal](verification/M1-06-stage-b2.md#offline-correction-assessment-stopped-on-evidence-gaps-d70)
records missing fields and a separately approved network-probe-only capture or
owner-supplied export option. No bundled address-reporting tool is assumed available.

M1-06 remains In progress, not ready for B2. Obtain adequate independent link/address/
route observations and approve any needed collector before implementing/testing the
narrow policy and diagnostics. Future actual Docker/B2 execution still requires a
new owner decision. D69 cleanup remains successful; its safety observations are not
being retroactively replaced or expanded.

## Historical diagnosis and receipt-bound recovery outcome (D69)

Owner authorizes bounded diagnosis, exact-container stop and new cleanup-only
recovery, **not B2 or code changes**. Read-only kernel inspection reproduced
`check_network_file('/proc/net/dev')` rejecting nine additional tunnel-style interfaces
because it requires exactly `[lo]`. All nine were down/not-UP; IPv4 main routes empty,
local IPv4/IPv6 addresses and IPv6 routes loopback-only. Structural ownership/image/
nonce/timestamp/mount/capability/port checks, route checks and credential stat metadata
passed. Startup and running cleanup share the same rejecting network predicate.
The original D68 inner trace was not retained; current reproduction and unchanged
resource/code evidence support attribution without inventing a historical trace.

The exact container was gracefully stopped once (Docker exit 0; independently
confirmed exited/code 0). A temporary stdout assertion interrupted the audit after
successful stop; no stop retry or guard change. Fresh stopped-state proof preceded
a new private 20-minute `M1-06-cleanup` permission bound to the real receipt and IDs.
The **unchanged recovery path succeeded**, both resources are absent, permission
consumed, original receipt retained at generation 9/both removed/original failure
preserved. Approved image remains cached; unrelated inventories unchanged and no
unrelated event. Expected `none` disconnect belonged only to the stopped container.

[D69 evidence and correction proposal](verification/M1-06-stage-b2.md#startup-network-attestation-diagnosis-and-receipt-bound-recovery-d69)
records exact identities, safe interface/stat evidence, actions and limitations.
No SQL/migration/RLS test or B2 retry. Separately approve a strict dormant-interface
policy and safe diagnostics, implement/test it, then explicitly authorize new B2
execution. No broad interface allowlist or deletion of a safety guard is proposed.
M1-06 remains In progress, not ready for acceptance; image-security/Supabase parity
limitations and D08 unchanged. Earlier state/permission statements are historical.

## Historical B2 execution stopped at startup attestation (D68)

Owner accepts D67 and authorizes one bounded B2 execution with cached image only.
Fresh local desktop-linux/approved daemon/image/resource/executable/ownership checks
and **322 offline security tests** passed. A new private B2 permission and protected
pre-creation receipt were used. First fresh resource creation/ownership recording
passed; startup then failed runtime attestation with **IsolationError** before any
authored bootstrap/SQL/migration/acceptance test. Guarded cleanup under the active
permission also failed attestation before stopping/removing anything. Permission
was removed, receipt retained, no retry or second build.

**One running container and its volume remain**, network `none`, no host ports;
exact identities, receipt path and sanitized findings are in
[D68 actual evidence](verification/M1-06-stage-b2.md#current-guarded-b2-attempt-stopped-during-startup-attestation-d68).
PostgreSQL startup log reports 17.11; authenticated version and pgvector
installed/activated verification were not reached. **Zero migrations and real SQL
acceptance tests executed.** A later structural guard passes, but the original inner
failed attestation was not captured; cause is unresolved, not a claimed SQL defect.
Cached image remains intact. No source/migration/guard correction during execution.

Separate owner approval is required for bounded failure diagnosis and an exact-resource
stop, followed by new receipt-bound cleanup-only authorization for the stopped target.
No cleanup-only permission was created. All real database/RLS/rollback/two-build
acceptance requirements and Supabase/security limitations remain outstanding.
M1-06 In progress, not ready for final acceptance; D08 unchanged. No further B2
execution is authorized. Earlier state/permission statements below are historical.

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

[Detailed lifecycle, scopes, crash limits and test evidence](verification/M1-06-stage-b1.md#durable-ownership-and-cleanup-only-recovery-d67)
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

## Historical one-time recovery outcome (D66)

Owner explicitly accepts the missing original creation-time nonce receipt for only
the two exact orphaned D64 resources and authorizes their exceptional cleanup after
fresh identity/safety checks. On October 21, 2026, at **17:09 UTC**, the local
context/endpoint, approved daemon ID, immutable container ID, timestamps, current
labels/nonce hash, exact volume metadata, corrected guard, no-network/no-port/no-bind
settings and sole-consumer relationship all passed repeated checks. The container
was removed by full ID without force/automatic volume removal; the unchanged volume
was then rechecked with zero consumers and removed by exact name without force.

**Both resources are absent; approved pinned image remains cached.** Unrelated
resource inventories are unchanged, and bounded event queries found only the two
expected removals. No startup, new resource, pull, SQL or migration. No old B2
permission reused, new permission minted, standard runner changed or missing receipt
retroactively manufactured. [D66 evidence](verification/M1-06-stage-b2.md#one-time-exact-resource-recovery-completed-d66)
records exact identities, observations and actual commands/results.

This exception grants no routine recovery or B2 execution authority. Future protected
creation-intent/atomic identity receipts and separate short-lived cleanup-only
permission are recommended, **not implemented**, pending separate approval.
M1-06 remains In progress. New explicit B2 authorization/fresh preflight and actual
PostgreSQL migration/constraint/RLS/rollback/two-rebuild testing remain necessary;
whole-image security and hosted Supabase parity limitations persist. D08 unchanged.
Earlier resource-state/permission statements below are historical.

## Historical capability fix and blocked cleanup (D65)

The owner authorizes only offline capability normalization, tests, read-only exact
resource inspection and conditional cleanup. The guard now accepts only exact
allowed capability names or one uppercase `CAP_` prefix, rejects duplicates and
malformed/unknown/excessive values, and still enforces all five required capabilities
and every other isolation restriction. Focused offline tests: **255 passed**; full Python regression: **608 passed in 144.25 s**.

Direct local inspection confirms the exact D64 container is `created`/never started,
correctly isolated by host settings and the sole consumer of the matching local
volume; both labels/nonce match each other. Corrected structural guard passes and
the approved amd64 digest remains cached. The prior audit did not preserve a separate
nonce record; cross-matching current labels is not independent ownership proof.

**Cleanup not attempted; both resources remain unchanged.** The current authorization
schema requires all B2 operations, cannot express cleanup-only permission and has
no guarded adoption path for earlier resources. No private permission was created
or old permission reused. Separately approve a narrowly bounded recovery mechanism
and its ownership-evidence policy before deletion, then separately authorize any
B2 retry. [Full D65 evidence](verification/M1-06-stage-b2.md#capability-normalization-and-conditional-cleanup-review-d65).
M1-06 stays In progress; zero SQL/migrations/RLS tests, no startup/download or
production/hosted access. D08 and image/Supabase limitations remain unchanged.
Historical permission statements below do not authorize execution.

## Historical pull diagnosis (D63) — no retry authorized

[B2 diagnosis](verification/M1-06-stage-b2.md#bounded-local-pull-diagnosis-and-offline-correction-d63)
confirms Docker selects its existing desktop credential helper, which was absent
from the old child PATH. Installed CLI static control flow confirms credential
resolution precedes pull. Original stderr/network trace was not retained; no
verbatim error or historical traffic observation is invented.

The offline correction adds only the trusted Docker.app Resources/bin to the
fixed child PATH and checks exact CLI/helper executable locations/permissions.
No global configuration, credential store, auth mode or safety gate changed.
No helper was invoked, image downloaded or B2 run retried. Approved image remains
absent locally. Revoked permission remains absent. Separate B2 authorization and
fresh private permission are required before testing the corrected prerequisite;
all image/security/isolation/ownership/expiry checks still apply.

## Stage B2 authorization and current preflight (D61)

Owner accepts B1 and authorizes bounded local B2 verification, including the exact
pinned download, disposable lifecycle, synthetic SQL/RLS/failure tests, two fresh
builds and owned cleanup. [B2 evidence](verification/M1-06-stage-b2.md) records
actual status; historical B1/H5 permission statements below are superseded only
within that scope. M1-06 remains In progress pending final review.

Read-only preflight now confirms the already-running local desktop-linux daemon,
Desktop 4.92.0/Engine 29.8.0, Linux/amd64, 12 CPUs/~7.75 GiB VM RAM and ~148 GiB
host free disk. Official manifest/config/associated provenance hashes reverified;
whole-image vulnerability analysis remains incomplete. D62 records the owner's explicit personal/free Docker license acknowledgment,
stored as true in the initial private expiring B2 authorization. One pinned-image
pull then failed with exit 1; no retry/resource/database/SQL operation occurred.
Post-failure inspection could not verify the approved image locally; zero
containers/volumes exist. Private approval was revoked/removed while unexpired.
The possible bundled-helper/PATH gap is unconfirmed; no guard/config was changed.
A bounded diagnostic must resolve the download failure before a new execution
attempt; all original preflight, image, ownership, expiry and cleanup checks apply.

## Historical Stage B1 prepared harness — superseded permission boundary

[Stage B1 evidence and procedure](verification/M1-06-stage-b1.md) supersedes the
historical H5 port/network/secret-mount proposal. The new guarded entry is
`python -B -m knowledge.database_harness --authorization-file <owner-private-path>/authorization.json`
using the existing installed knowledge Python. Without a valid private external
B2 permission file it stops before Docker discovery. Do not create that file or
execute Docker/SQL under B1 permission. No caller IDs, DSNs, environment opt-ins,
image override, arbitrary SQL/shell or resume option is accepted.

The accepted planning candidate is the exact pgvector 0.8.7 / PG 17.11 amd64 image
and digest recorded below. The runner never downloads it; missing image/daemon
means stop. B2 must separately approve integrity/advisory review, Desktop/license
and activation if needed, pinned download, fresh lifecycle, bootstrap/test writes
and cleanup. A standalone pass does not prove hosted Supabase compatibility.

Planned target: newly minted container and data volume, **network none, no host
ports**, fixed container-local 127.0.0.1:5432 via Docker exec. Independent context,
image, returned creation IDs, volume labels, effective settings/interfaces/routes,
credential permissions and protected same-session DB identity are required. No
network/host secret mount is created; secrets are copied as a restrictive in-memory
tar stream into the container, never into argv/source/logs. Fixed restricted logins
use SCRAM and explicit SET ROLE, not a superuser RLS test.

The B1 report gives the exact approval schema, bootstrap privileges, test coverage,
command scopes, resource requirements and stop conditions. SQL definitions live in
`supabase/tests/database_cases.py`, outside ordinary pytest discovery. Ordinary
imports/tests perform no database operation. The original pure `database_target`
host/port helpers below remain planning-only and unconditionally denied; they are
not an alternate way to enable this container-local runner.

## Scope and storage mapping

Supabase PostgreSQL with pgvector, `vector(1024)`, exact search initially. Python
owns future offline indexing; TypeScript owns future runtime retrieval. No application database SDK, runtime RPC or publication workflow exists.
The prepared B1 test executable requires separate B2 permission. Public pages/PDFs do not import these modules or depend on a DB.

| Table                      | Existing contract mapping and constraints                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sources`                  | Manifest `id` → PK; `source_type` → `kind`; unique canonical path. Publication visibility/status are synchronized copies of `content/sources.yaml`, never a second approval authority. Only current `cv`/`course` kinds are enabled.                                                                                                                                                       |
| `documents`                | New database UUID; unchanged `DocumentRevision.document_revision` → `revision_key`; unique `(source_id, revision_key)`. `document_content_hash`, `raw_source_hash` and `parser_fingerprint` remain separate typed columns. Locale/path/version preserved.                                                                                                                                  |
| `document_chunks`          | New version-specific UUID for citations, never a renamed semantic key. Unique `(document_id, chunk_key, embedding_fingerprint)`. Required 1024D vector and fingerprint; original hashes/content/locale/category/positions in columns. `metadata.chunk` and `metadata.context_group` preserve exact v1 objects, including attribution, body, citation and normalized provenance references. |
| `corpus_releases`          | ID is the eventual `corpus_manifest_hash`; full embedding fingerprint; states `indexing`, `ready`, `failed`; required object manifest. No new corpus hash convention or ready promotion is implemented.                                                                                                                                                                                    |
| `corpus_release_documents` | Explicit document revision membership. Composite document/source FK and unique release/source pair prevent two revisions of one source in one release.                                                                                                                                                                                                                                     |

The source-derived embedding fingerprint remains:

`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`

It is automatically computed by the unchanged `embedding-space-v1` code, stored on
both vector rows and releases, and never manually substituted. No SQL constant
hardcodes that value as a universal valid space. Same dimension does not imply
compatible embeddings. Membership INSERT policy requires at least one vector in
the release's space; it does not prove complete coverage. M1-07 must validate all
counts, hashes, current approval and complete ordered groups before publication.
M1-08 must join on release membership **and** fingerprint for every retrieval.

Document UUIDs, chunk UUIDs and semantic keys remain distinct. Seed UUIDs are
fixed synthetic test labels, not a production UUID derivation convention. Corpus
seed IDs are synthetic labels, not a production manifest-hashing implementation.

`section_position` is a fragment's position within its semantic unit;
`group_position` is its position in the contextual group. Course groups can join
different evidence units. Do not equate the group's `unit_key` with every member's
unit key. Ordered chunk keys and full group descriptors remain in metadata;
there is no sixth table. SQL checks verify local membership positions and required
metadata; the offline validator additionally checks group completeness, ordering
and existing hash formulas. Neither a JSON object nor a well-formed digest proves
semantic truth. Optional anchors/metadata remain null or omitted as prescribed by
the existing contracts; no guessed URLs or anchors are generated.

## Migration order and prerequisites — not executed

1. `20261021000100_vector_store.sql`: fail-fast prerequisites, five tables,
   restrictive FKs/checks/indexes, ENABLE/FORCE RLS, immediate revokes and narrowed
   owner default privileges. It creates no extension or role.
2. `20261021000200_vector_store_permissions.sql`: narrowly scoped indexer grants
   and policies. No runtime grants, functions, views or publication mechanism.

Each file contains explicit BEGIN/COMMIT and bounded lock/statement timeouts.
There are no broad cascades, drift-hiding CREATE IF NOT EXISTS statements,
approximate indexes, arbitrary SQL endpoints or automatic import-time execution.
Readiness state vocabulary is a constraint, not implemented readiness validation.

Stage B prerequisites, requiring separate approval:

- Start the reviewed Supabase stack only in a new owned temporary work directory
  with no repository migrations copied into its automatic startup path. This
  avoids startup attempting the application migrations before their role/extension
  prerequisites exist. Provision the dedicated test DB afterward and apply these
  files only through the guarded client. Default service schemas remain in the
  stack's own database; any later API/RPC testing must explicitly target the test
  database rather than silently falling back to that default.
- A dedicated owned disposable database, not the default Supabase `postgres`
  database and not an existing shared database. The guard intentionally requires
  `digital_twin_test_<8–32 lowercase alphanumeric characters>`.
- Preinstalled `vector` extension in schema `extensions`; record its actual
  version and compatible PostgreSQL version. Provisioning is an administrative
  setup action, not an ingestion/runtime privilege.
- Explicitly provisioned group roles `digital_twin_owner`,
  `digital_twin_indexer`, `digital_twin_runtime`: NOLOGIN, NOSUPERUSER,
  NOBYPASSRLS, NOCREATEDB, NOCREATEROLE, NOREPLICATION, NOINHERIT. They must not
  themselves be members of other roles.
- Supabase `anon` and `authenticated` roles must exist, without superuser/RLS
  bypass or membership in the application roles. Never grant those memberships.
- A separate local migration login, `digital_twin_test_migrator`, authorized to
  SET ROLE owner and administer this disposable schema only. It needs schema
  privilege-management authority plus USAGE/CREATE on `public` for owner and
  extension type usage; bootstrap must supply these before migration. The second
  migration grants schema/type USAGE as migration authority, then switches to
  table owner. Ownership of tables does not confer schema/extension ownership.
- Separate restricted test logins may SET ROLE only to their designated group,
  never owner or migration authority. Audit inherited roles and effective grants,
  not only role names. Group role membership must never reach browser identities.

Preflight rejects missing/unsafe roles and missing vector installation. It does
not infer compatibility from an installed Docker client. No credentials/passwords
or role-provisioning executable are committed.

## Access model

| Identity                                  | Intended effective access after these migrations                                                                                                                                                                                                                           |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anon`, generic `authenticated`, `PUBLIC` | No corpus-table privileges or policies. No write or public SQL path.                                                                                                                                                                                                       |
| `digital_twin_runtime`                    | No table privileges or policies. Future M1-08 will grant only its reviewed read-only retrieval RPC; it must not use service-role credentials.                                                                                                                              |
| `digital_twin_indexer`                    | SELECT for controlled indexing; INSERT source/revision/vector/preparation/membership rows; column-limited UPDATE of source publication state/config for manifest synchronization. No revision/vector/membership UPDATE/DELETE/TRUNCATE. No release UPDATE or ready INSERT. |
| `digital_twin_owner`                      | Owns application tables/default privileges. FORCE RLS applies to ordinary owner DML; it has no permissive DML policy. DDL ownership is privileged and kept away from indexer/runtime.                                                                                      |
| Migration/bootstrap authority             | Setup and DDL only in the authorized isolated target. Superuser/BYPASSRLS behavior is not a valid authorization test.                                                                                                                                                      |

Indexer INSERT policies reject documents/chunks from current private/draft/revoked
sources, inconsistent document metadata and membership without a matching vector
fingerprint. Membership must target an `indexing` release. Additional vectors in
the same document/space are denied once referenced by a ready release. Existing
ready data cannot be mutated with the granted indexer privileges. Race-safe
promotion/retention automation remains M2; there is no concurrency guarantee from
an unexecuted policy. Revocation overrides retained release visibility in the
future M1-08 RPC; Stage A provides no public read path.

No SECURITY DEFINER function is introduced. Future functions/views, EXECUTE
grants, ownership, safe search paths and any elevation require review. Supabase
service_role and superusers can bypass RLS; none is a runtime credential or proof
that restricted-role tests passed.

## Isolation safeguards and future runner obligations

`knowledge.database_target` contains pure validation helpers only. It never reads
`.env`, environment variables or credential files, starts a subprocess, connects,
resets, or invokes Docker.

- Target must be explicit: numeric `127.0.0.1` or `::1`, nonprivileged port,
  matching dedicated test database/project names and a 256-bit ownership nonce.
  Hostnames, DSNs, Unix socket paths, extra fields and default `postgres` fail.
- `connection_environment` requires an explicit migration/indexer/runtime/anonymous/
  authenticated test identity and returns an allowlist from scratch: no inherited
  PGHOST/PGSERVICE/PGPASSWORD/PGOPTIONS/DATABASE_URL/Supabase/provider secrets.
  It references only a project-matched temporary pgpass file. It does not read it.
  The seed transaction runs through the separate indexer test login, not the
  migration login; migration privileges are not used as authorization evidence.
- Stage B must independently verify pgpass ownership, mode 0600, nonsymlink file
  and parent directory ownership/mode before invocation; ensure the exact host,
  port, DB and login are the only credential entry. Never use an existing pgpass.
- Invoke a reviewed pinned client by absolute path with `--no-psqlrc` and
  `ON_ERROR_STOP=1`, a minimal process environment and no DSN/password arguments.
  Do not log command environments, raw SQL failure rows, CLI credential output or
  SQL parameters. Fixed English categories/SQLSTATE are sufficient.
- The future runner must independently inspect its newly created container's
  immutable ID, project/ownership labels, image digest and loopback port mapping.
  Complete this host attestation before opening any database connection.
  `server_address`/`server_port` in the pure attestation helper mean the host
  endpoint, not the container's internal PostgreSQL socket address/port.
- Before **any** destructive SQL, verify database name and an admin-owned
  disposable marker/nonce via the same connection. The marker belongs to test
  setup outside the five application tables; restrict marker alteration to the
  setup authority. Recheck identity immediately before reset and fail closed on
  absent/mismatched observations. Caller-provided JSON alone is not proof.
- Bind services only to loopback, use a dedicated test network/volume and block
  hosted DB/provider egress in the test process. No Supabase login/link or hosted
  tokens. A local endpoint can proxy a remote DB, so name checks alone are not
  sufficient; host/container provenance and network restrictions are mandatory.
- Cleanup must verify ownership and use exact recorded container/volume/network
  IDs. Never run Docker prune, shared compose cleanup or broad volume deletion.

The legacy helpers do not connect or prove network isolation. B1 now prepares a
separate gated container-local runner, documented above. B2 must verify it before
using migration or reset commands. Do not wire it into normal offline tests or
weaken `services/knowledge/tests/conftest.py` socket denial.

## Synthetic seed and verification

`supabase/tests/synthetic_seed.py` reads **only** existing synthetic Markdown
fixtures, builds two CV revisions plus one synthetic course through the existing
normalizer/chunker, assigns test UUIDs, and creates deterministic basis vectors
`[1, 0, …, 0]` at 1024 dimensions. No embedding provider is called. It preserves
original generated provenance, group descriptors, hashes and evidence categories.

The explicit offline command below generates SQL text only; it was **not executed
against a database**. Ordinary imports do not emit SQL or run the generator.

```sh
services/knowledge/.venv/bin/python -B supabase/tests/synthetic_seed.py
```

Output is an INSERT-only synthetic transaction ending in **ROLLBACK**. Generation
is tested in memory; output vectors/SQL need not be committed or logged. It has no
upsert, publish, cleanup or real-corpus path. Any persistent seed application
requires authorized Stage B tooling and disposable-target proof. The validator
is fixture validation, not a source-publication API or release-manifest contract.

After H5 approval, real SQL tests must cover fresh/repeated migration, dimensions
and finite values, required metadata, all PK/FK/uniqueness rules, revision
coexistence, group position checks, invalid states/locales, fingerprint mismatch,
anonymous/authenticated/runtime writes and reads, indexer restrictions, role
inheritance/bypass, transaction rollback and partial-migration failure safety.
Use actual restricted role sessions. Verify error redaction and target rejection
before connection. Static text checks and Python fixtures prove none of RLS,
PostgreSQL CHECK behavior, query plans or migration atomicity.

M1-07 owns real corpus ingestion, complete manifest/count/hash/anchor validation,
idempotent publication and safe failure; M1-08 owns the retrieval RPC and current
approval/fingerprint filters. Neither is implemented here.

## Application, history and recovery — future procedure only

After authorized setup and identity verification, apply the two files in lexical
order with a fail-fast client. Verify the actual runner supports their explicit
transactions. Do not surround them with an incompatible second transaction or
mark success before COMMIT. Record file digests and successful versions only
after success; prefer history committed atomically with its schema transaction.
The Stage B runner/history mechanism must be reviewed and tested, including a
crash between schema commit and any separate history write if the tool uses one.
No history runner/table or automatic migration hook exists in Stage A.

Repeatability means fresh rebuild plus correct already-applied history handling;
rerunning raw CREATE statements against existing objects must fail, exposing
drift. Inject failure between statements and inspect schema/grants/history before
and after. A failed transaction must not leave a success record. First migration
success followed by second migration failure leaves tables inaccessible, not
publicly exposed; investigate before retrying.

Disposable rollback means rebuild only the attested owned target. No destructive
down migration is supplied. Later populated/hosted upgrades need reviewed forward
corrections, backups and independently authorized recovery. Never use a linked
remote reset, blanket DROP/CASCADE, published-row upsert or shared Docker cleanup.

## H5 tooling proposal — startup remains blocked

The [H5 blocker-resolution report](verification/M1-06-h5-readiness.md) supersedes
the initial artifact/image uncertainty and records exact verified checksum and
platform digests, source/version evidence, security risks, command scopes and
remaining owner decisions. Nothing in that procedure was executed.

CLI 2.121.0 native Intel artifact/checksum is identified, but its pinned Supabase
PostgreSQL 17.11 image contains pgvector 0.8.2. Newer official 17.11.0.006 source
also stops at 0.8.2. **No supported patched CLI/image pairing was established.**
No arbitrary CLI image override or older-extension exception is approved.

The bounded alternative A is the official
`docker.io/pgvector/pgvector:0.8.7-pg17-bookworm`, Linux/amd64 manifest
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
Official source targets pgvector 0.8.7; image config records PG package
17.11-1.pgdg12+2. This is a candidate for isolated SQL/RLS tests with explicit
Supabase role compatibility tests, **not** a supported local Supabase CLI stack.
Live version, whole-image security/integrity and managed Supabase parity remain
unverified. A requires separate approval; postponement is the default. A custom
image is not recommended or authorized.

Existing approved Python/Node tools suffice; no new SDK/driver/ORM/SQL parser is
needed. Container-bundled psql is proposed later. Local testing needs no hosted
account/subscription or provider calls; Docker Desktop license eligibility,
registry limits and resource budget need owner confirmation. Preserve prior
Desktop 4.92.0, CLI 29.8.0, x86_64, desktop-linux, unreachable daemon evidence.
No new Docker inspection was performed during hardening.

### Fail-closed hardening

`require_database_execution` currently denies **all** connection, bootstrap,
migration, SQL, reset and cleanup requests. There is no opt-in flag or attestation
JSON that enables execution. Existing target/environment/identity helpers are
planning/fixture validation only, never execution permission.

`reject_inherited_configuration` accepts an explicit snapshot and rejects all
PG, DATABASE, SUPABASE, DOCKER, COMPOSE and DOTENV configuration keys, including
lowercase spellings. The future runner must collect its real environment itself;
it cannot accept a caller's sanitized substitute. No helper reads `.env` or
ambient credentials. `connection_environment` constructs a new minimal mapping
but does not prove credential file safety or authorize use.

`validate_host_observation` rejects mismatched ownership labels, digests, volumes,
additional networks/members/mounts and nonloopback effective bindings. Caller
snapshots are not independent proof. Current fixture mount rules admit only the
owned data volume; any narrowly scoped read-only bootstrap-secret mount requires
separate review before implementing a real collector. No existing function may
be bypassed by interpreting successful comparison as authorization.

Before Stage B SQL, independently collect container/network/volume identity,
effective bindings/routes, approved image and security settings; verify credential
files and correlate protected disposable DB marker through the same session.
Before resets, re-attest those identities. Internal networking and requested
loopback alone are insufficient. Reject unowned resources and stop on ambiguous
evidence. The new B1 runner collects observations independently only after separate B2
authorization; no such execution has occurred. These legacy helpers remain denied.

The report gives proposed resource, download, startup, migration, RLS, failure,
repeatability and cleanup boundaries. Owner must separately approve route A or
postponement, remaining security/parity gaps, Docker activation/downloads, runner
implementation, secret-file contract, owned bootstrap/SQL and exact-ID cleanup.
Stage A authorization grants none of these operations.
