# M1-06 — H5 blocker resolution and offline hardening

## Final acceptance (D77)

October 22, 2026: explicit owner approval and independent offline completion
review recorded. **M1-06 is Done**; see the [consolidated acceptance report](M1-06.md).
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
[Complete D76 per-build counts, identities, SQLSTATEs and limitations](M1-06-stage-b2.md#current-stage-b2-completion-two-complete-isolated-builds-passed-d76).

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
[Complete D75 negative-case ledger, correction and limitations](M1-06-stage-b2.md#current-offline-fk-fixture-correction-and-complete-case-audit-d75).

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
[Full D74 counts, SQLSTATE evidence, identities and limitations](M1-06-stage-b2.md#current-b2-attempt-jsonb-verified-membership-fixture-blocked-acceptance-d74).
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
[Full D73 correction, review, commands and limitations](M1-06-stage-b2.md#current-offline-fixture-correction-and-retry-preparation-d73).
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
[Complete D72 evidence, counts, exact identities and correction proposal](M1-06-stage-b2.md#current-b2-attempt-migrations-passed-acceptance-stopped-on-fixture-encoding-d72).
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

[Full D71 evidence, exact resource identity, test commands and limitations](M1-06-stage-b2.md#authoritative-network-probe-and-conditional-offline-correction-d71)
records the actual probe separately from mocked regressions. Focused tests: **394
passed**; full regression: **747 passed in 142.46 s**. New B2 postgres-user collection,
real two-migration/constraint/restricted-login RLS/rollback/two-build testing and
hosted Supabase parity remain unverified. No automatic B2 retry is authorized.
M1-06 In progress; D08 unchanged. Separate fresh B2 owner permission and full
preflight/receipt/isolation checks remain mandatory.

## Historical preparation and evidence

October 21, 2026. Owner accepted Stage A and the independent H5 assessment, then
explicitly authorized these targeted offline corrections and public metadata
research. **M1-06 remains In progress. Stage B is not authorized.** No tool was
installed; no binary/image layer downloaded; no Docker daemon or database was
contacted in this increment. The prior H5 assessment was conversational; this
report records its relevant findings and their disposition.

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
[D70 assessment and bounded evidence proposal](M1-06-stage-b2.md#offline-correction-assessment-stopped-on-evidence-gaps-d70)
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

[D69 evidence and correction proposal](M1-06-stage-b2.md#startup-network-attestation-diagnosis-and-receipt-bound-recovery-d69)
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
[D68 actual evidence](M1-06-stage-b2.md#current-guarded-b2-attempt-stopped-during-startup-attestation-d68).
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

## Current one-time recovery outcome (D66)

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
retroactively manufactured. [D66 evidence](M1-06-stage-b2.md#one-time-exact-resource-recovery-completed-d66)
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
B2 retry. [Full D65 evidence](M1-06-stage-b2.md#capability-normalization-and-conditional-cleanup-review-d65).
M1-06 stays In progress; zero SQL/migrations/RLS tests, no startup/download or
production/hosted access. D08 and image/Supabase limitations remain unchanged.
Historical permission statements below do not authorize execution.

## Historical execution outcome (D64)

Owner accepted the helper fix, confirmed unchanged personal/free Desktop eligibility
and accepted the documented incomplete whole-image vulnerability analysis solely
for isolated synthetic testing. A fresh private expiring authorization enabled
exactly one approved amd64 digest pull: **succeeded**. Local Docker Desktop 4.92.0,
CLI/Engine 29.8.0 and `desktop-linux` preflight passed. The unchanged harness then
created one stopped container and one volume, but its first container attestation
rejected Docker's `CAP_`-prefixed capability names. **No startup, SQL, bootstrap,
migration, constraint/RLS, rollback or rebuild test ran.** PostgreSQL 17.11 and
pgvector 0.8.7 are still metadata expectations, not measured server versions.

Cleanup was blocked by the same unchanged guard. The exact remaining resource IDs,
sanitized observations and zero-test counts are in the
[current B2 report](M1-06-stage-b2.md#current-reauthorized-attempt-pull-succeeded-isolation-guard-stopped-execution-d64).
The fresh authorization was removed on failure; no retry, runner/schema change,
manual cleanup or alternate image was attempted. The image remains cached. M1-06
is **In progress, not ready for final acceptance**. Separate approval is required
for a targeted capability representation correction, independently attested cleanup
and any later execution. D08 and all existing contracts are unchanged. Complete
image vulnerability analysis and hosted Supabase compatibility remain unverified.
Earlier permission/environment statements below are historical, superseded by this
outcome; they do not authorize further execution.

## Historical bounded pull diagnosis (D63)

Owner permits local read-only diagnosis and a minimal established-defect fix;
**no new pull/B2 execution**. [B2 diagnosis](M1-06-stage-b2.md#bounded-local-pull-diagnosis-and-offline-correction-d63)
records structural desktop-store selection, executable helper missing from the
old child PATH, matching interactive/guarded config and installed CLI pre-pull
credential/error flow. Original stderr/network trace remains unavailable.
Minimal offline correction adds only the reviewed Docker.app binary directory to
the child PATH, validating fixed CLI/helper executability/location/permissions.
No helper invocation, credential/config/global PATH change, registry request,
lifecycle or SQL. Revoked permission stays absent; image is absent. Separate B2
retry authorization remains required. Image integrity/security and Supabase parity
limitations and M1-06 In progress status are unchanged.

## Subsequent owner decision: B2 authorized subject to preflight (D61)

Owner accepts B1 and authorizes isolated B2 download/lifecycle/bootstrap/SQL/RLS,
two fresh builds and owned cleanup, with mandatory stop conditions. The
[B2 report](M1-06-stage-b2.md) supersedes earlier permission and daemon-availability
statements for the current run. M1-06 remains In progress. Local daemon is already
reachable; no activation was performed. Official pinned image manifest/config and
associated BuildKit provenance were rehashed; no complete vulnerability analysis
or independently verified signature/SLSA guarantee is claimed. D62 records owner confirmation of personal/free license eligibility and its true
acknowledgment in the initial private, unexpired B2 permission file. One exact
pinned-image pull subsequently failed with exit 1; no retry, resource creation,
DB/SQL operation or guard/config change. Private approval was revoked/removed.
The image cannot be verified locally; actual SQL/RLS/rollback/repeatability remains
pending. See B2 evidence for sanitized diagnostics and possible, unconfirmed
credential-helper/PATH compatibility issue. No helper secrets/account data read.

## Subsequent owner decision: B1 preparation only (D60)

Owner accepts these results and authorizes offline harness preparation using the
pinned standalone image, not real execution. [Stage B1 report](M1-06-stage-b1.md)
records the new guarded executable, bootstrap, real SQL definitions and actual
offline tests. **B2 remains unauthorized; M1-06 stays In progress.** Existing
migrations/contracts/fingerprints and D08 are unchanged in B1.

The historical command proposal below is superseded for B2 by **network none,
no published host ports, no separate network and no host secret bind mount**.
Docker exec runs psql at container-local loopback. The runner independently checks
effective image/context/resource IDs, volume ownership, settings, interfaces/routes,
credentials and DB marker, with a private expiring B2 permission file. No caller
JSON can attest ownership; fake transports are unit-test evidence only. No Docker
or PostgreSQL operation was performed while implementing it. Original helper's
unconditional denial remains intact; the new runner has a separate explicit gate.

Supported patched Supabase CLI pairing remains unresolved. The standalone image's
whole-image advisory/provenance gaps, current runtime PG/vector versions, Docker
availability/resources/license and actual RLS/migration behavior remain B2 checks.
Scope/approval schema, exact future operations and stop conditions are in the B1
report. Do not execute the historical network/CLI recipes as a fallback.

## Corrections and evidence boundaries

| Finding                                                                        | Offline correction                                                                                                                                                                                                                                                     | Remaining real-database evidence                                                                                                                                                                        |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medium: provenance array shape alone admitted invalid elements                 | Migration 001 requires an object provenance, a nonempty array of strings and nonblank references using the existing JS trim whitespace set. Strict JSONPath avoids automatic array unwrapping.                                                                         | Exercise objects, scalars, nested arrays, nulls, numbers and all whitespace cases against PostgreSQL; expect CHECK rejection rather than native function errors.                                        |
| Medium: incomplete required group descriptor                                   | Require existing `unit_key = group_key`, `semantic-unit-v1`, string/hex preprocessing and tokenizer fingerprints and valid ordered semantic keys. No new contract field.                                                                                               | Execute constraints. SQL shape checks do not recompute canonical hashes or derive a space fingerprint from metadata. The unchanged Python validator does both for fixtures.                             |
| Medium: malformed shapes and bigint narrowing could raise native errors        | CASE gates array functions and membership extraction. Only a nonnegative bigint less than the integer array length reaches the integer cast. No reliance on AND evaluation order.                                                                                      | Test maximum safe JSON integer, 32-bit boundaries, negative/out-of-range positions and malformed JSON under real query execution.                                                                       |
| High execution risk: caller observations could be mistaken for ownership proof | Explicit execution gate always denies, including forged matching observations; inherited connection configuration is rejected. Pure host-state fixture validation covers ownership labels, digest, volume, exclusive internal network and effective loopback bindings. | Independent trusted collection, credential-file checks, effective firewall/routing checks, same-session database marker and destructive-operation recheck are not implemented. No execution is enabled. |
| H5 blocker: reviewed Supabase image contains pgvector 0.8.2                    | New official versions researched below; no older-extension exception accepted.                                                                                                                                                                                         | Owner must select a permitted testing route and approve its remaining checks before startup.                                                                                                            |

Only migration 001, `knowledge/database_target.py` and focused tests changed in
implementation. Migration 002, storage validator and synthetic seed are unchanged
from accepted Stage A. Five tables, FK/unique constraints, 1024D vectors, 1–800
tokens, distinct section/group positions, RLS/FORCE RLS, grants, role prerequisites,
transactions and runtime denial are preserved. No helper function, RPC,
publication completeness or concurrency protocol was added. Optional metadata
and explicitly nullable citation anchors remain optional/nullable.

PostgreSQL documents [undefined expression evaluation order](https://www.postgresql.org/docs/17/sql-expressions.html#SYNTAX-EXPRESS-EVAL)
and [JSONPath strict mode, filters and error suppression](https://www.postgresql.org/docs/17/functions-json.html).
The new text checks are regression guardrails, **not PostgreSQL syntax, constraint
or RLS validation**. Real parsing/execution and restricted sessions remain mandatory.

## Official image and CLI research

Research used official GitHub release/source metadata, official registry tag,
manifest and OCI configuration requests, and upstream advisories. Anonymous
registry read tokens stayed in memory and were not printed. No image layers,
executable archives, packages or credentials were fetched. Manifest bytes were
hashed and compared with their declared digest. Source/metadata evidence of image
contents still needs confirmation from the approved running image.

### Supabase route: no verified patched pairing found

[Latest stable CLI](https://api.github.com/repos/supabase/cli/releases/latest) is
**2.121.0**. Newer listed 2.122.0 beta and 3.0.0-next releases are prereleases,
not a verified replacement. Its [tagged artifact catalog](https://github.com/supabase/cli/blob/v2.121.0/packages/stack/src/Artifacts.ts)
pins the PostgreSQL slim image below when the supported slim-image setting is
used; unknown pins can fall back to upstream tags and must be rejected.

| Candidate                                             | Exact evidence                                                                                                                                                                                                                                                             | Disposition                                                                                                                                |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `ghcr.io/supabase/cli/postgres:17.11.0.004-r1`        | Index `sha256:8fb7ae7cd0d8121c460c8756d7f2791ce9a19c3331b46987456dfa4f8b45d701`; Linux/amd64 child `sha256:18ab093ff96f5ae11a65a63d1c0d0695a43524223d1f266b08dba6c472dee224`. PG 17.11; prior official slim manifest/SBOM lists `vector-0.8.2.so` and 0.8.2 control files. | CLI-compatible reviewed candidate, blocked by extension version. Pins/size/SBOM are preserved prior H5 evidence, not a new image download. |
| `supabase/postgres:17.11.0.006` and `17.11.0.006-x86` | Official October 19 releases; both tagged `nix/ext/versions.json` still stop at vector 0.8.2. `nix/ext/pgvector.nix` selects the highest compatible declared version. Current develop source also stops at 0.8.2.                                                          | Not patched candidates. No claim of binary contents or supported CLI pairing. Digests not pursued for rejected candidates.                 |

[Tagged .006 extension versions](https://github.com/supabase/postgres/blob/17.11.0.006/nix/ext/versions.json),
[.006-x86 versions](https://github.com/supabase/postgres/blob/17.11.0.006-x86/nix/ext/versions.json),
[version-selection build](https://github.com/supabase/postgres/blob/17.11.0.006/nix/ext/pgvector.nix),
[Supabase releases](https://github.com/supabase/postgres/releases), and
[slim release/SBOM assets](https://github.com/supabase/slim-services/releases/tag/postgres-17.11.0.004-r1)
establish the bounded search. This does not prove no unpublished image exists.
There is **no recommended patched CLI/image combination** on this evidence.
Do not replace its PostgreSQL image arbitrarily or accept 0.8.2 silently.

The native Intel Mac CLI artifact is verified in
[official release metadata](https://api.github.com/repos/supabase/cli/releases/tags/v2.121.0)
and [published checksums](https://github.com/supabase/cli/releases/download/v2.121.0/checksums.txt):

- Artifact: `supabase_2.121.0_darwin_amd64.tar.gz`, 53,298,529 bytes,
  [official URL](https://github.com/supabase/cli/releases/download/v2.121.0/supabase_2.121.0_darwin_amd64.tar.gz).
- SHA-256: `8e6696259bc187e48ef2732669e1e45539a630a6486e91484dd60dc50b2a676f`.
- Checksum-file SHA-256: `c27eacc52029b5d83d2848db32441fefd013148df7d898c8500e3bbd778862ad`.
- Agreement is between official publisher metadata and checksum text, not an
  independently downloaded binary hash or third-party signature verification.
- Supabase maintainer; MIT; native project-only temporary install with no sudo or
  global PATH change. No Node package needed; npm alternative requires Node 20+.
  Existing Node 22.23.3 is compatible but npm installation is unnecessary.
- No CLI installation recommended for alternative A. Retain this candidate for
  a future supported patched Supabase pairing. No published CLI advisory is not
  proof of a clean transitive image closure.

### Bounded alternative A: official pgvector image

Candidate **`docker.io/pgvector/pgvector:0.8.7-pg17-bookworm`**, maintained by
pgvector upstream, Linux/amd64:

- Multi-platform index: `sha256:ac08538c6f8b9904c33c8224c5e5706dbe760aca29db1d096972b4052c22a75d`.
- Immutable Linux/amd64 manifest: `sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
- OCI config: `PG_MAJOR=17`, `PG_VERSION=17.11-1.pgdg12+2`, built October 1, 2026.
- Compressed layers total **160,545,628 bytes** (about 153 MiB); no layer fetched.
- Official [v0.8.7 Dockerfile](https://github.com/pgvector/pgvector/blob/v0.8.7/Dockerfile)
  builds v0.8.7 on the official PostgreSQL base; [control file](https://github.com/pgvector/pgvector/blob/v0.8.7/vector.control)
  declares 0.8.7. Tag, source and config support the candidate version; no signed
  source-to-image attestation or live extension query was verified.
- Registry evidence: `/v2/pgvector/pgvector/tags/list` and
  `/v2/pgvector/pgvector/manifests/0.8.7-pg17-bookworm` at
  `registry-1.docker.io`, followed by the exact platform manifest and its config.
  The immutable platform digest, not a mutable tag, would govern any future pull.
- The `0.8.7-pg17` alias currently has the same index/platform digests. The trixie
  variant has PG package `17.11-1.pgdg13+2`, index
  `sha256:7a7e9f22015b67edb4bef5c59daeebcd7e74bfa570df6ce60ae01237c8648a84`,
  amd64 `sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`;
  no advantage justifies broadening the proposed test matrix.

[pgvector 0.8.7](https://www.postgresql.org/about/news/pgvector-087-released-3392/)
fixes an IVFFlat build buffer overflow and an empty-average error. The
[upstream issue](https://github.com/pgvector/pgvector/issues/1036) and
[changelog](https://github.com/pgvector/pgvector/blob/v0.8.7/CHANGELOG.md) also identify
prior fixes absent from 0.8.2. Exact search does not justify accepting that old
extension. [PG security releases](https://www.postgresql.org/support/security/)
include fixes in 17.11 (including CVE-2026-19385). No whole-image OS-package
vulnerability scan, signed SBOM verification or claim of zero advisories is made.
Those remain approval gaps, not a D08 waiver.

PostgreSQL and pgvector use the PostgreSQL License; Debian/base components have
additional licenses. No Node/Python package or host DB client is required: use
bundled psql after approval. Linux/amd64 runs on the x86_64 Mac through the existing
Docker VM and on Linux amd64. No hosted project, account, provider or subscription
is needed; registry limits, local compute/storage and Docker Desktop terms apply.

This is **not a supported Supabase CLI image replacement**. It can verify the
five migrations' SQL/RLS boundary with explicitly provisioned Supabase-compatible
`anon`/`authenticated` roles and controlled group/login grants. It cannot prove
Supabase managed defaults, service_role/API integration or a full local Supabase
workflow. Migration files need no image-specific changes; extension-in-extensions
and explicit safe role/schema prerequisites still apply. Managed Supabase
compatibility must remain pending if it cannot be independently established.

| Alternative                               | Recommendation and approval requirement                                                                                                                                                                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A: official patched PG/pgvector container | Preferred bounded schema/RLS testing candidate if owner accepts the explicit Supabase parity limitation and separately approves runner implementation, image/security verification and lifecycle. Production architecture stays Supabase PostgreSQL. |
| B: custom development image               | Not recommended. Requires new build/provenance, patching and maintenance responsibilities; no permission to construct it. Separate architecture/policy review and owner approval would be needed.                                                    |
| C: postpone startup                       | Lowest operational risk and required default until approval. Required for full supported Supabase workflow if no patched official pairing is established.                                                                                            |

## Docker evidence and startup risks

Preserved prior read-only inspection: Docker Desktop **4.92.0**, CLI **29.8.0**,
macOS x86_64, context **desktop-linux**, daemon unreachable from that assessment
environment. Unreachable does not prove stopped. About 147 GiB temporary disk was
free then; RAM, CPU and Docker VM allocation were not verified. **No Docker
command or daemon request was made during this hardening task.**

CLI 2.121.0 [Postgres service source](https://github.com/supabase/cli/blob/v2.121.0/apps/cli/src/command-internal/db-bootstrap/postgres.service.ts)
and [startup/bootstrap sources](https://github.com/supabase/cli/tree/v2.121.0/apps/cli/src/command-internal/db-bootstrap)
show fixed development administrator credentials, host-port publishing without an
explicit HostIP, automatic database setup and optional service migration jobs.
Tagged source review also identified dotenv/SUPABASE_ENV/project-link and version
pin discovery, failure log output and label-scoped automatic cleanup. Bare
`supabase start`, `db start`, `db reset` and generic `stop` are not approved recipes.

Mitigations before any future runner:

1. Empty owned work directory, minimal environment and absolute executable paths;
   reject inherited PG/DATABASE/SUPABASE/DOCKER/COMPOSE/DOTENV configuration.
   Never load general `.env`, existing pgpass, linked-project files or cached pins.
2. Avoid CLI side effects for A. Create a stopped, digest-pinned container first;
   independently inspect its effective configuration before starting it. Approve
   entrypoint's fresh-cluster bootstrap separately as database setup.
3. Explicit `127.0.0.1:55432:5432` and one dedicated internal network; inspect
   effective HostIP/port, network membership, forwarding/firewall behavior and
   mounted resources before SQL. `--internal` or a loopback request alone is not
   isolation proof. Check host reachability from nonloopback interfaces and reject
   proxies/additional networks. If effective isolation cannot be verified, stop.
4. Fresh strong credentials in owned 0700 directory/0600 files, file-based bootstrap
   secret, separate test identities, no credentials in argv/source/output. Verify
   file UID/mode/nonsymlink and exact pgpass scope independently. Delete credentials
   only as part of approved owned cleanup; do not log observations containing them.
5. Capture setup failures privately and emit fixed categories/SQLSTATE only.
   No `--debug`, unredacted CLI/container logs, raw SQL DETAIL or environment dumps.
6. Ownership nonce labels on container/network/volume; record immutable IDs before
   lifecycle operations. Cleanup exact owned IDs after re-attestation only; no
   label-only pruning, Docker prune or broad automatic failure cleanup.

Provisional budget for A: 2 CPUs, 2 GiB VM RAM and 3–5 GiB free disposable storage
plus existing Docker overhead; one published loopback port 55432 and private 5432.
These are conservative requested caps, not measured consumption or host capacity.
Docker Desktop's general minimum is not proof this workload fits. Full Supabase
would require more images/ports/resources and a separately verified closure.

## Proposed Stage B boundary — commands NOT executed

All rows are a proposal requiring separate authorization. Placeholders must be
resolved to independently owned IDs/files; these are not an existing runnable
runner. `require_database_execution` deliberately prevents execution today.
No hosted linking/login, real corpus, embeddings, provider requests or publication.

| Phase / command form                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Scope and mandatory gate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker --context desktop-linux version --format '{{json .Server}}'`; `docker context show`; host resource checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Read-only; renewed inspection permission. If daemon is unreachable, stop; activation requires separate approval. No context change.                                                                                                                                                                                                                                                                                                                                                                      |
| `docker --context desktop-linux pull --platform linux/amd64 docker.io/pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Installation/download, about 153 MiB compressed plus engine unpacking. Approved endpoints only. Verify platform digest, licenses/security and effective contents before use. No CLI needed for A.                                                                                                                                                                                                                                                                                                        |
| `docker --context desktop-linux network create --internal --label digital-twin.project=<owned-project> --label digital-twin.owner=<nonce> <owned-network>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Resource creation. Fresh owned ID, isolated membership; not proof of effective networking. Nonsecret ownership nonce is not a DB credential.                                                                                                                                                                                                                                                                                                                                                             |
| `docker --context desktop-linux volume create --label digital-twin.project=<owned-project> --label digital-twin.owner=<nonce> <owned-project>-data`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Resource creation; exact owned volume recorded. No existing/shared volumes.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `docker --context desktop-linux create --name <owned-project> --label digital-twin.project=<owned-project> --label digital-twin.owner=<nonce> --network <owned-network-id> --publish 127.0.0.1:55432:5432 --cpus 2 --memory 2g --mount type=volume,src=<owned-project>-data,dst=/var/lib/postgresql/data --mount type=bind,src=<owned-0600-bootstrap-secret>,dst=/run/secrets/postgres-password,readonly --env POSTGRES_PASSWORD_FILE=/run/secrets/postgres-password --env POSTGRES_DB=<owned-database> --platform linux/amd64 docker.io/pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3` | Resource creation only; no container start. This single reviewed secret-file mount needs a narrow independently verified exception in the future host collector; current pure fixture checker rejects all bind mounts. Do not relax that rule without review. No init-script/host-directory/socket mounts or privileged mode.                                                                                                                                                                            |
| Selected-field `docker inspect <owned-container-id>`, `docker network inspect <owned-network-id>`, `docker volume inspect <owned-volume>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Read-only. Collect only ID/image, labels, mounts, effective ports, networking/security properties, never env/secret/log dumps. Inspect before start and again after. Reject unexpected command/entrypoint, privileged mode, capabilities, host networking, extra mounts/ports or membership. Current fixture checker is necessary but not sufficient.                                                                                                                                                    |
| `docker --context desktop-linux start <owned-container-id>`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Startup and automatic private database initialization; explicit setup approval. No application migrations mounted. Re-attest host state before first connection.                                                                                                                                                                                                                                                                                                                                         |
| Fixed-identity local psql/runner preflight                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | First DB connection/read, then explicitly approved bootstrap writes: version/extension availability, owned database and protected nonce marker, required schema/roles and restricted logins. No arbitrary SQL caller override. Database identity verified on the same session before subsequent operations. Image's bundled psql and secret files avoid host dependency installation. Container-internal psql credentials and host endpoint identity must be correlated, not treated as interchangeable. |
| `psql --no-psqlrc --set=ON_ERROR_STOP=1 --file=<migration>` through reviewed local runner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Database writes after host/credential/database gates. Apply 001 then 002 explicitly; no implicit import/startup/ordinary-test migration. Fixed DB/user/environment, passwords in pgpass only. Do not execute this bare command outside runner.                                                                                                                                                                                                                                                           |
| Dedicated real-DB test invocation, to be implemented under Stage B approval                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Synthetic seed only; restricted login sessions for indexer/runtime/anon/authenticated, not superuser evidence. Verify checks including malformed JSON/large positions, dimensions/fingerprints, all PK/FK/unique constraints, role inheritance/SET ROLE/default grants/FORCE RLS and safe errors.                                                                                                                                                                                                        |
| Inject statement failure within a migration; rollback synthetic seed; rebuild owned disposable target; history-aware repeat                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Database writes/destructive test scope. Prove atomicity, no failed success-history record, inaccessible intermediate schema, repeated fresh rebuild and deliberate drift failure. No blind raw migration replay. History mechanism and crash safety must be reviewed before use; no runner exists now.                                                                                                                                                                                                   |
| `docker --context desktop-linux stop <owned-container-id>`; `docker ... rm <owned-container-id>`; `docker ... volume rm <owned-volume>`; `docker ... network rm <owned-network-id>`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Lifecycle/destructive cleanup only after independent exact-ID ownership checks and final evidence retention. Rebuild/reset is not allowed on any preexisting/unowned target. No prune or label-scoped wildcard cleanup; no removing unrelated images.                                                                                                                                                                                                                                                    |

If Supabase route C later becomes available, first re-review the exact CLI binary,
all image/helper digests and startup side effects. A clean workdir with auth,
storage and realtime disabled can reduce bootstrap services for `db start`, but
this is not a currently approved or verified patched workflow. Do not install the
CLI now or translate A's digest into an undocumented CLI image override.

Stop on unexpected network/download, mutable/unknown image, changed digest,
remote Docker context, missing identity/credential proof, port conflict, extra
mount/network, insufficient resources, new privilege/cost/dependency, unexpected
SQL target or unredacted failure. Do not proceed with a partial attestation.

Owner decisions still required: A versus continued postponement; acceptance of
A's Supabase parity limitation; remaining image integrity/advisory review; Docker
inspection/activation and license eligibility; pinned download/resource budget;
independent runner implementation and its narrow secret-file mount contract;
local bootstrap/credentials/roles/extensions/SQL/RLS/failure tests; and exact owned
reset/cleanup scope. Stage B authorization must explicitly cover these operations.
No application production credentials or service account is needed.

## Offline verification and inventory

Actual offline commands and outcomes (existing tooling, no installs):

| Check                            | Command / outcome                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused contracts/isolation      | `fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_storage_contract.py -q`: **130 passed**, 2.26 s. |
| Full Python regression           | Same offline pytest invocation without focused path: **483 passed**, 170.07 s; existing autouse socket denial unchanged.                                                                                                                                                                                                                                                          |
| TypeScript contracts/regressions | `fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 UV_OFFLINE=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache npm test`: **479 passed / 16 files**, 102.43 s.                                                                                                                                                                              |
| Publication/content/translations | `npm run validate:cv`, `validate:courses`, `validate:translations` through pinned fnm: pass; unchanged CV content hash, two eligible sources/one course and all three reviewed locales.                                                                                                                                                                                           |
| Type/lint                        | `npm run typecheck`, `npm run lint` through pinned fnm: exit 0, no warnings.                                                                                                                                                                                                                                                                                                      |
| Formatting/whitespace            | Local existing Prettier on changed Markdown; `npm run format:check` and `git diff --check`: pass.                                                                                                                                                                                                                                                                                 |
| Python/type/schema               | AST parsing of four Stage A Python files and `Draft202012Validator.check_schema(StorageFixture.model_json_schema())`: pass. No separate Python type checker added.                                                                                                                                                                                                                |
| Preservation/security            | Socket-denied hash regeneration; SHA-256 comparison with start-of-task snapshot; exact D08 row and release-policy/checklist comparison with HEAD; empty Git index: pass.                                                                                                                                                                                                          |

The one ad hoc preservation invocation initially passed an unsupported tokenizer
argument to `chunk_sources`; it stopped with TypeError before producing results.
The corrected invocation passed. No application correction was needed.

Regeneration preserves normalization SHA-256
`7af65d598e59b4e3dddae886018c00d70cb48afe471a1936ad387e108a8539a8`,
chunk artifact SHA-256
`ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8`, and derived
embedding fingerprint
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
Dependency manifests/locks, specification, existing source approvals/content,
normalization/chunk/embedding contracts and socket-denial fixture are unchanged.
D08 retains exactly its five development-only findings and original **November
19, 2026 or M1-17, whichever first** deadline; no fresh general dependency audit or
new security exception is claimed.

SQL validation was manual/static only; no installed SQL parser was introduced.
Malformed-shape/native-error outcomes, real constraint/RLS enforcement, role
inheritance and grants, transaction/history failure safety, query plans and actual
network isolation remain mandatory unverified Stage B/C work.

This increment changes six existing Stage A files: migration 001, database target
helper, focused tests, setup guide, Stage A report and plan; it adds this report.
The complete pending Git inventory is ten files:

| Git state | Exact path                                                        |
| --------- | ----------------------------------------------------------------- |
| Modified  | `IMPLEMENTATION_PLAN.md`                                          |
| Untracked | `docs/database-setup.md`                                          |
| Untracked | `docs/verification/M1-06-stage-a.md`                              |
| Untracked | `docs/verification/M1-06-h5-readiness.md`                         |
| Untracked | `services/knowledge/src/knowledge/database_target.py`             |
| Untracked | `services/knowledge/src/knowledge/storage_contract.py`            |
| Untracked | `services/knowledge/tests/test_storage_contract.py`               |
| Untracked | `supabase/migrations/20261021000100_vector_store.sql`             |
| Untracked | `supabase/migrations/20261021000200_vector_store_permissions.sql` |
| Untracked | `supabase/tests/synthetic_seed.py`                                |

Branch `main`, HEAD `ddc998de541fd273b17d9e84ed83066790ce91bc`; index empty.
No staging, commit, push, deployment, task completion or downstream work.
