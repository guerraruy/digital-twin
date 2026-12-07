# Indexing setup

## Incremental embedding workload (M2-01)

`--mode prepare` adds a `workload` to the release envelope. `--mode dry-run`
includes the same plan under `embedding`, alongside its existing cost estimate.
Both CLI modes run without credentials or a database connection and estimate
embedding all groups. An authorized Python caller can use
`knowledge.real_publication.review(root, store, baseline_release_id=release_id)`
for a read-only incremental dry-run against a named ready release. With a
supplied store and no explicit ID, the default baseline is the most recently
created ready release, ordered by release ID for ties. An exact ready target
is validated first and reports zero requests.

The summary identifies the target release and embedding fingerprint, baseline
release, reusable groups and vector count, recomputed groups with reasons and
vector count, and removed groups and sources. `input_tokens` and `requests` are
estimates for the groups requiring embeddings. `request_sha256` binds the exact
planned request bodies. The indexing result reports actual request count and
`provider_usage` separately. Usage is `null` when no request was sent.

Reuse requires matching group descriptors, ordered member inputs and positions,
and the full embedding fingerprint. The indexer checks candidate vectors against
the ready release's membership and chunk descriptors. It writes reused values
with the target revision's chunk descriptors and citation IDs. Unchanged
document revisions can retain their existing IDs. Removed evidence leaves the
new membership and retained releases keep their existing rows.

The historical M1-07 publication workflow checks its offline authorization
envelope before connecting and binds the transport to the incremental request
hashes before transmission. The standalone CLI full-corpus estimate remains the
conservative authorization envelope. The latest ready row is a comparison
baseline. Use a named release for a review against a specific deployment pin.
See the [isolated verification](verification/M2-01.md).

## Guarded release admission (M2-02)

For [routine M2-13 publication](hosted-mvp-release.md#routine-publication-m2-13),
the owner-local coordinator uses the existing store, advisory lock and exact
admission capabilities. It computes the bounded workload before editorial
approval and re-plans under the lock before provider work. Keep the writer and
any provider key in the owner profile. Continue to use the commands below for
explicit withdrawal, manual fallback and uncertain outcomes that need operator
reconciliation.
Use the same owner database profile for writes. During protected cutover the
local coordinator holds the advisory lock and retains a short-lived routing
authorization in that profile. An interrupted or uncertain cutover blocks
a subsequent admission until reconciled. Follow the urgent withdrawal
procedure for coordinated recovery if a cutover is pending.

The operator reviews one CV or course candidate per admission. Keep the
private `candidate.json` and `decision.json` from the editorial workflow and
select the exact reviewed inputs in the checkout. The indexer rederives the
candidate ID, verifies the source and manifest bytes, checks reviewed presentation
file hashes and runs existing production translation validation. A course review
also pins its three CV PDF input fingerprints. Other eligible source bytes must
match the ready baseline. The source manifest determines publication eligibility.

The local database target requires the existing receipt and scoped SCRAM writer,
the accepted retrieval schema, and the admission and revision-withdrawal
migrations applied under separate database authorization. The retained M1-07
receipt identifies the original bootstrap. The connector requires the admission
journal and revision guard for M2 modes and requires the journal's absence for
the historical `publish` mode. The
latest admission attempt and its ready corpus are the reference for new
admissions. The initial reference comes from the existing ready corpus. The
deployment pin remains an independent input to protected release preparation.

### Hosted owner target for M2-10

Use this profile only after Stage B authorization and live verification. Apply
`20261204000100_release_admission.sql` and
`20261204000200_revision_withdrawals.sql` in order after the accepted migrations.
Reuse the existing least-privilege model. The scoped login must have no direct
privileged access or admin powers, and exactly one membership granting SET of
`digital_twin_indexer` without inheritance or admin option. The publisher role
stays non-login and exposes only the existing guarded transition. Establish the
scoped login and verify its grants as the owner using separately authorized
database administration.

Save a private `database-receipt.json` with `version: 1`,
`scope: M2-hosted-corpus`, the verified `project_ref`, the `digital_twin_…`
`login`, exact string `server_version_num`, `vector_version` and
`ca_sha256` for the project CA. Save the original dashboard CA as
`database-ca.pem` and one scoped credential in `indexer.pgpass`
in the same directory. Store these files as mode 0600 in the owner-only
directory.

- For IPv4, choose **Connect → Session pooler** in the verified Supabase
  project. Set `session_pooler_host` to the exact host from the dashboard.
  Keep the bare PostgreSQL role in `login`. The passfile line is
  `<pooler-host>:5432:postgres:<login>.<project_ref>:<64 lowercase hex characters>`.
- For a direct connection, omit `session_pooler_host`. The passfile line is
  `db.<project_ref>.supabase.co:5432:postgres:<login>:<64 lowercase hex characters>`.

The connector fixes the port at 5432, uses TLS `verify-full` with the pinned
CA and requires SCRAM. It sets session timeouts, checks the backend role,
PostgreSQL and pgvector versions and verifies the effective grants and both
M2 schema guards. The same connection holds `SET ROLE`, the session advisory
lock and all admission transactions. Keep the existing fresh-session
reconciliation procedure if a commit outcome is uncertain.

Before admitting through the pooler, the owner should verify the scoped
login against the hosted project. Check the effective role and timeouts in
one connection, confirm the same backend across a read-only transaction,
and verify that a second scoped connection cannot acquire the same advisory
lock until the first releases it. Use a short window with no concurrent
publication and rerun the restricted HTTPS read-back. Keep writer credentials
local. Actions uses its restricted runtime JWT for HTTPS read-back.
[Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres) ·
[Session timeout behavior](https://supabase.com/docs/guides/database/postgres/timeouts)

### Owner-operated commands

Use the approved Python 3.14.5 environment and the installed Node runtime. The
examples assume `RAG_PY` points to the pinned Python executable and `PRIVATE_DIR`
is an absolute owner-only directory outside the checkout with mode `0700`.
Verify that the locked `knowledge` installation resolves to the selected
checkout before using its capabilities. Keep
the receipt, approval files, `indexer.pgpass`, and the separately approved
`voyage.key` in that directory with mode `0600`. The key is read only if a
guarded embedding request is needed. Retain the exact `admission.json` bytes
after execution for recovery. Use an expiry within one hour for each capability.

Obtain the local implementation hashes using the installed package. The
capabilities use `version: 1`, `expires_at` with timezone, `code_sha256` from
this command, and `target_receipt_sha256` from the receipt's exact file bytes.

```sh
"$RAG_PY" -I -B -c 'import json; from knowledge.admission_cli import admission_code_hashes; print(json.dumps(admission_code_hashes()))'
```

1. Make `review.json` with the common fields, `scope: M2-02-admission-review`,
   and `candidate_id` from the existing editorial record. Run the read-only
   incremental review. It reports `binding`, `workload`, and the conservative
   `maximum_cost_nanodollars`. The binding covers the exact source snapshot,
   target corpus ID and fingerprint, prior ready release and admission attempt,
   source authority, workload hash, and explicit source withdrawals.

   ```sh
   "$RAG_PY" -I -B -m knowledge.index_cli --mode admission-review --authorization-file "$PRIVATE_DIR/review.json"
   ```

2. Record the owner's release authorization separately in `decision.json` for
   the same candidate ID. Make `admission.json` with the common fields,
   `scope: M2-02-admit`, a fresh random 64-character lowercase hex `attempt_id`,
   the exact reviewed `binding`, and `decision_sha256` from the final decision
   file bytes. Record the approved `max_requests`, `max_input_tokens`,
   `max_cost_nanodollars`, `provider_processing_approved`, and `expense_approved`.
   Confirm current provider terms, account limits and pricing before any live
   authorization. The existing cost bound is an estimate based on planned
   request envelopes. Run admission only within the authorized limits.

   ```sh
   "$RAG_PY" -I -B -m knowledge.index_cli --mode admit --authorization-file "$PRIVATE_DIR/admission.json"
   ```

3. If an operation stops without a ready handoff, make a fresh `recovery.json`
   with the common fields, `scope: M2-02-reconcile`, the original `attempt_id`
   and `release_id`, and `authorization_sha256` from the exact original
   `admission.json` file bytes. Run reconciliation from a new connection. The
   original authorization may have expired. Keep it unchanged and use current
   authorization for recovery.

   ```sh
   "$RAG_PY" -I -B -m knowledge.index_cli --mode reconcile --authorization-file "$PRIVATE_DIR/recovery.json"
   ```

### Transaction and recovery behavior

A database-local session lock covers plan verification, bounded provider calls,
and admission. PostgreSQL rejects competing writes while the session owns that
lock. The attempt journal permits one unresolved attempt across private
workspaces. A committed attempt continues to block new attempts until the exact
outcome has been read back. An attempt pins the authorization digest and target
release. The transport checks approved request-body hashes in order and stops
after a failed provider call.

An ordinary correction or addition changes source authority, documents, chunks,
membership, and readiness in one database transaction. The existing SQL
transition and persisted read-back validate complete membership, fingerprint,
chunk descriptors, vector space and citations. Any failure rolls back the new
evidence. The previous release keeps its authority. A matching current ready
corpus is validated and reused with zero embedding requests. An exact older
corpus can also be admitted for a new reviewed revision, for example when
withdrawing a newly added source restores an earlier corpus identity. The
attempt sequence prevents earlier authorizations from becoming current again.

An explicit source withdrawal is the removal or revocation of a currently
public and approved registration, listed in the exact authorization binding.
The indexer commits those revocations before attempting the replacement.
PostgreSQL blocks reversal of the source's `revoked` status. This source-level
guard leaves retained evidence intact and withholds it from the existing
retrieval RPC. Use the independent withdrawal command below for an urgent
withdrawal while the replacement or reconciliation is still pending.

If the acknowledgement is lost, the CLI exits unsuccessful and reports the
attempt and release IDs. Reconciliation confirms the exact journal and
ready target on a fresh authorized connection. It checks current editorial
inputs, ready head, membership, fingerprint and source approval before
returning a ready handoff. A confirmed commit with stale inputs is ineligible
for handoff. If only the intent committed, reconciliation records
`not-admitted` after read-back. If the intent is absent it reports `not-started`.
Use only a `status: ready` handoff for coordinated release preparation. Replan
against current database authority and use a fresh authorization and attempt
ID for any new attempt. Previously committed withdrawals remain in force.

The corpus handoff carries the attempt ID, reviewed candidate and source
snapshot, ready corpus ID and embedding fingerprint, plus its prior authority
and workload binding. M2-10 will associate that identity with the exact source
revision, verified PDFs and prebuilt artifact, and independently read back the
corpus with the restricted runtime credential. The scoped hosted writer and
separately approved hosted migration remain operational prerequisites.
[Isolated verification](verification/M2-02.md)

## Withdrawal authority and rollback checks (M2-03)

Apply `20261204000100_release_admission.sql` and
`20261204000200_revision_withdrawals.sql` in order after the accepted retrieval
migration. Apply them only under separately authorized database operation. The
new migration leaves the existing retrieval RPC and ready corpus rows intact.
A restrictive document read policy applies to its existing definer. The runtime
role still executes only the restricted RPC, and the scoped writer can read
retained evidence and append authority records. Retain all referenced release,
document, membership, chunk and vector rows.

An ordinary correction leaves earlier approved revisions eligible while a
replacement is prepared. For an explicit withdrawal, save the owner's decision
and affected source and evidence privately, separately from any replacement
approval. Make `withdraw.json` with the common M2 capability fields, scope
`M2-03-withdraw`, `source_id`, `withdrawal_approved: true`, and `kind`
`source` for the whole registration or `revision` for evidence within it.
Use a fresh random 64-character lowercase hex `withdrawal_id` and the current
partial `expected_withdrawal_id` from the authority check, or `null` if there
has been none. Run against the exact authorized database target.

```sh
"$RAG_PY" -I -B -m knowledge.index_cli --mode withdraw --authorization-file "$PRIVATE_DIR/withdraw.json"
```

The whole registration becomes irreversibly revoked. A partial withdrawal
immediately withholds the entire affected source from all retained corpora.
Each new partial withdrawal replaces the set of eligible source hashes with an
empty set. It commits independently of a replacement and can run with an
unresolved admission journal once the earlier writer releases the lock. A
lock conflict requires checking the guarded writer's state. On an uncertain
withdrawal commit, use fresh authority read-back before taking further action
and verify the exact source's status or withdrawal ID.

For a partial withdrawal, review an exact replacement that removes the
withdrawn material, including any translated or rendered copies. Run a fresh
`admission-review` and exact M2 admission with separate release authorization.
The source becomes retrievable only for the exact clean source bytes approved
with a ready release under the current withdrawal. New ordinary corrections
can add approved hashes under the same withdrawal without removing earlier
clean hashes. Historical indexed bytes excluded by a withdrawal cannot be
reregistered as clean. A clean replacement never lifts a whole-source
revocation. The authority digest in the admission binding changes on
withdrawal, so stale plans fail before a provider request or an admission write.

Make `rollback-access.json` with the common fields, scope
`M2-03-rollback-check` and `inventory_sha256: null` for read-only authority
inspection. The result is the current digest, revoked source IDs and any
partial withdrawal IDs with eligible hashes. Set `inventory_sha256` to the
digest of the reviewed `rollback-inventory.json` to assess one exact candidate.
Re-use the same command with the selected capability.

```sh
"$RAG_PY" -I -B -m knowledge.index_cli --mode rollback-check --authorization-file "$PRIVATE_DIR/rollback-access.json"
```

The hosted target uses the same checks against the authorized project. The
scoped writer and hosted migrations still require Stage B execution and
verification. The result from an isolated database applies only to that database. Use the [owner-operated withdrawal and recovery runbook](hosted-mvp-release.md#withdrawal-and-retained-deployment-eligibility-m2-03)
for artifact evidence and the public routing decision.

## M1-07 acceptance and history

**Final acceptance (D98): M1-07 Completed.** The owner accepted the first real
publication; [the plan's final review](../IMPLEMENTATION_PLAN.md#m1-07-final-owner-acceptance-and-completion-d98)
maps the original criteria to D94–D97 evidence, with no unsatisfied M1-07 criterion.
The ready release and fingerprint are unchanged. The USD 0.00068928 cost remains
an estimate from returned usage; the final account charge is unverified. Preserve
the persistent database/volume, credentials and receipts. No repeat provider call
or publication is authorized. M1-08 remains Not started; no push or deployment.
The checkpoint descriptions below retain their historical status; D98 supersedes
their pending-final-review language. The original D97 publication report is unchanged.

**Latest real publication (D97):** [Authorized execution, usage and independent
read-only verification](verification/M1-07-first-real-publication.md).
The exact approved CV/course corpus is now persisted as a `ready` release:
`7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`.
One Voyage request returned HTTP 200 and 5,744 provider tokens, with USD 0.00068928
estimated cost; actual account billing was not inspected. Verified 2 documents,
33 finite 1024D vectors, 25 groups, 2 release memberships and bounded vector lookup.
The existing persistent volume/database/receipt and fingerprint remain unchanged.
The execution capability is revoked and the temporary provider-key copy removed;
no repeat publication is authorized. Preserve all persisted data and operational
receipts. M1-07 remains In progress pending final owner review; no commit/push/deploy.

The D96 and earlier sections below preserve their original checkpoint state;
D97 supersedes their empty-database and pending-first-publication descriptions.

**Current persistent target (D96):** [Initialization, permissions, persistence,
private handoff and remaining publication approvals](verification/M1-07-persistent-database.md).
The retained database is initialized and running at `127.0.0.1:55474`, database
`digital_twin_corpus`, volume `digital-twin-corpus-data`. Restricted SCRAM and
stop/start persistence are verified; all corpus tables are empty. Ordinary shutdown
must preserve the volume and private operational receipts. No real-publication
capability/provider request was issued. The D95 checkpoint is committed; the first
real corpus still requires explicit content, processing, expense and publication
approval plus secure key handoff. No production/hosted approval is implied.

**Current first-real-publication preparation (D95):** [Guarded CLI, exact dry-run,
persistent database plan, credentials and separate execution approvals](verification/M1-07-publication-readiness.md).
D94 Stage C synthetic acceptance is complete. This preparation opens no external
gate. Use `npm run rag:index -- --mode dry-run` for a credential-free offline review.
The proposed persistent target is `127.0.0.1:55474`, database `digital_twin_corpus`,
with its own retained named volume and ownership receipt. Creation, migrations,
Voyage processing/expense and real publication require fresh explicit approvals.
The new persistent connector has no delete/cleanup operation. Ordinary `rag:index`
remains offline preparation; real mode requires `--mode publish` and a valid private
one-use authorization. No persistent resource/provider operation was executed here.

Earlier sections below preserve historical stages and gates; the D95 report and
accepted D94 report describe current readiness. They do not authorize execution.

**Current local synthetic path (D89):** [Scoped offline implementation and fresh
execution procedure](verification/M1-07-local-integration.md).
The owner replaces the earlier custom-image/container-Python/network-none/runtime
rollover prerequisites only for M1-07 local synthetic testing. The accepted Mac
Python 3.14.5/Psycopg 3.3.6 environment and historical fingerprint are retained.
A separately authorized exact localhost port, dedicated private Docker bridge, restricted
SCRAM credentials, actual socket/ownership checks and receipt-bound cleanup are
required. No Docker/database operation occurred during this offline implementation.
Earlier sections below preserve historical requirements/findings; they do not
block this expressly approved local alternative. M1-06 and production unchanged.

**Stage C3 static qualification (D88):** [Exact acquired Trixie package/ABI findings
and remaining security gates](verification/M1-07-stage-c3.md). The immutable image
is cached and its OpenSSL backports are verified. Overall build qualification is
withheld because other affected native libraries and candidate-runtime findings
remain unresolved. No container was created or executed; existing artifact catalogs,
Dockerfile, runtime/dependency defaults and both identity baselines are unchanged.

**Stage C2 shadow follow-up (D87):** [Verified 3.14.9 candidates, old/new identity
mapping, Trixie metadata/security limits and coordinated rollover plan](verification/M1-07-stage-c2.md).
The isolated Mac candidate produces deterministic new identities with identical
normalized content and citations. Accepted defaults, dependency locks, fingerprints
and artifact catalogs remain unchanged. Trixie is an assessment candidate, not an
approved image. Actual native package qualification and runtime/dependency rollover
must precede separate build and H5 execution approvals.

**Cached-base/identity follow-up (D86, assessment only):** [Exact native-library
findings and coordinated runtime rollover proposal](verification/M1-07-d85-follow-up.md).
The approved cached base contains Debian-affected OpenSSL 3.0.22-1~deb12u1.
Eleven SONAMEs are statically resolved; security and real-runtime compatibility
remain gated. CPython 3.14.9 would change derived identities, including the embedding
space. Preserve the old fingerprint as historical evidence; no runtime, dependency,
base or identity replacement is approved by this inspection.

**D84 security follow-up (D85, assessment only):** [Remediation options and
runtime/identity blockers](verification/M1-07-d84-security-assessment.md). Preferred candidate is Astral 3.14.9 with plain
Psycopg 3.3.6, conditional on verified patched system libraries and explicit identity
policy approval. No replacement artifact or dependency change is authorized.
The earlier acquisition findings and hashes below remain historical evidence.

**Current artifact follow-up (D84):** [Stage C1 acquisition and verification](verification/M1-07-stage-c1.md)
records the exact downloaded Astral runtime and 25 locked wheels. Security, license
and base-library gates block final build readiness; no image/runtime execution or
installation occurred. The D83 catalog and all 57 operational bindings remain
unchanged; supplementary artifact evidence does not grant execution permission.
Earlier no-acquisition statements below describe the preserved D83 checkpoint.

**Current offline runtime follow-up (D83):** [Artifact inventory, security corrections,
build procedure and remaining gates](verification/M1-07-runtime-readiness.md). No runtime artifacts were acquired
and no Docker/database operation occurred. Resource creation remains disabled;
compiled Linux runtime and derived-image authorization/receipt/credential handoff
are still prerequisites. The earlier D82/D81/D80 evidence below is preserved.

**Current Stage C0 implementation (D82):** Psycopg 3.3.6/binary is installed in the
knowledge environment. `PostgresCorpusStore` implements fixed bound persistence
operations and native transactions; shared `index_corpus` preserves the memory
rehearsal/CLI restrictions. Durable publisher membership intent, verified revocation
and unresolved-state recovery are implemented and tested offline. See
[current C0 evidence](verification/M1-07-stage-c0.md).

No PostgreSQL connection or Docker operation occurred. `npm run rag:index` still
supports only offline prepare/rehearse; it cannot select the PostgreSQL adapter.
The supplied-connection API grants no operational permission. Uncertain COMMIT
requires authorized fresh reconciliation and never triggers write retry or automatic
failed marking. Source-state commits remain separate from evidence rollback.

The derived-image definition and artifact plan are under `services/knowledge/docker`.
They require a reviewed Linux CPython runtime, exact artifact hashes/build procedure
and final image digest. Missing inputs are explicit; no download/build is implicit.
Stage C main refuses resource creation until separately approved image/lifecycle/
credential handoff is completed; it cannot report fixture-only SQL as indexer proof.
The container-local connection constructor is default-deny and has no host/hosted
target argument. The M1-06 standalone harness and all migrations remain unchanged.
Historical Stage A/B/C0 descriptions below record their original state.

**Stage C0 (D81): stopped at transport feasibility.** No approved persistent,
parameterized PostgreSQL connection implementation is available. The existing
one-shot fixture psql API cannot serve as the indexer adapter. The
[C0 report](verification/M1-07-stage-c0.md) specifies a proposed dedicated
container-local psql transport and the additional design approval required.
No adapter, indexer, membership cleanup or integrity-binding changes were made.
Stage C remains blocked; existing default-deny commands and isolation are intact.

**Current Stage C preflight (D80): blocked before execution.** The owner accepts
Stage B and conditionally authorizes two synthetic database builds, but the required
PostgreSQL persistence adapter does not exist. `rehearse_index` accepts only the
memory test double; the prepared SQL fixture runner is not end-to-end indexer
integration. No Docker/SQL operation or execution authorization file was created.
See [the Stage C blocker and bounded offline work](verification/M1-07-stage-c.md).
Do not run the prepared harness as a substitute. Temporary publisher membership
also lacks guaranteed revocation on unexpected failure before the successful
revoke path; review/correction or an approved disposal protocol is required before
execution. Implementation changes require separate owner approval.

Stage B is prepared offline under D79. The additive migration and fixed synthetic
Stage C runner described below have **not** been executed. No Docker/PostgreSQL
operation, provider transmission or real publication is authorized. Stage A CLI
behavior is unchanged.

Stage A is a local contract/preparation and in-memory rehearsal implementation.
It has no PostgreSQL adapter, live provider activation, executed SQL publisher or
persistent release. M1-07 remains In progress. Do not interpret `simulated_status: ready` as
an actual published corpus. Every CLI success includes `published: false`.

## Commands

Use the existing approved Node 22.23.3 and installed knowledge environment:

```sh
npm run rag:index
npm run rag:index -- --mode prepare
npm run rag:index -- --mode rehearse
services/knowledge/.venv/bin/python -I -B -m knowledge.index_cli --mode prepare
```

The default preparation writes no files and prints a proposed release envelope,
including source identities, hashes, citation descriptors and provenance pointers.
Treat output as professional corpus metadata, not an operational log. Rehearsal
prints only safe summary fields and discards its memory store on exit. An explicit
`--root` may name a synthetic fixture root with the same canonical input layout.
Only manifest registrations are resolved; no corpus file globbing occurs.

The npm command is a fixed, shell-free delegate to installed project Python. It
cannot install/synchronize dependencies, download Python/tokenizers, create a DB,
load dotenv or select another executable through arguments/environment variables.
Missing installation fails. Live/publish/connection arguments are rejected. An
existing API key, database URL or spent M1-05 authorization does not enable anything.
No build, render, request or background hook calls the command.

## Release contract and identity

`contracts/corpus-release.schema.json` is generated from `knowledge.releases`;
`tests/fixtures/releases/manifest-v1.json` is a synthetic deterministic fixture.
The envelope has `release_id` and `manifest`. Strict models reject extra fields.
The manifest contains:

- Explicit schema/canonical JSON versions and publication policy
  `manifest-public-approved-snapshot-v1`.
- Derived embedding fingerprint plus tokenizer/preprocessing fingerprints.
- Documents ordered by stable source ID, each with its public/approved registration
  and unchanged `DocumentRevision` (locale/path/raw/normalized/parser identities).
- Chunk expectations ordered by chunk key, including original content/group/input
  hashes, group position, token count, citation and normalized provenance pointers.
- Full existing group descriptors ordered by group key; `ordered_chunk_keys` retain
  semantic order. Every expected chunk must appear exactly once in a group.
- Exact source/document/chunk/group counts. The document list is the complete
  required release membership, one revision per source.

Identity formula, introduced for owner review in Stage A:

```text
descriptor_hash = SHA256(canonicalJson({domain: "release-chunk-v1", payload: originalChunk}))
release_id = SHA256(canonicalJson({domain: "corpus-manifest-v1", payload: manifest}))
```

Both use the existing `digest`/canonical JSON v1 conventions, not JSONB text or PDF
bytes. Optional upstream fields remain omitted via `exclude_unset=True`; manifest
version/policy fields are explicitly materialized. No UUIDs, timestamps, vectors,
provider response order or unrelated files enter either identity. Source/group/
chunk/revision hashes are never replaced by these new release-layer identities.
Manifest set-like lists are sorted; semantic group order remains significant.
Changing a selected revision, membership, expectation or embedding space changes
release identity. Reordering manifest registrations alone does not.

## Source authority and snapshots

Existing normalization and chunking perform factual/schema validation. Preparation
reuses those implementations and independently validates original citation anchors
and provenance pointers against normalized documents. Only public/approved registered
sources enter the artifact. Registered ineligible inputs are still locally validated
under the existing all-or-nothing normalizer; their text is never sent or indexed.
Templates, unregistered files, translations, PDFs, development artifacts and private
overlays are not discovered. Structured private-contact fields remain forbidden;
free-text privacy still requires editorial review. No real private number is used
for testing.

The snapshot hashes exact manifest bytes and only registered document bytes.
These guard hashes are separate from the corpus identity: whitespace or registration
order changes can invalidate an in-flight snapshot without changing corpus identity.
Checks bracket preparation and occur before fake transmission, after response and
before simulated readiness. Source synchronization is outside simulated rollback.
Removed sources become revoked; current private/draft/revoked states are retained.
Unreadable/malformed manifest authority revokes eligibility in the memory model and
fails closed. Failed preparation cannot restore stale approval.

This is a serialized offline snapshot workflow, not an atomic filesystem/database
commit or multiwriter guarantee. M2-02 owns concurrency and interrupted-run recovery.
Real source state must also be enforced by the later M1-08 retrieval boundary.

## Embeddings and persistence

`FakeEmbeddingProvider` implements the existing provider interface through an
in-process fake transport and the unchanged Voyage response validator. It reverses
indexed response arrays; the existing adapter restores exact chunk mapping. Its
vectors are deterministic synthetic values dependent on group contents and position,
not real semantic embeddings. Fake usage is deliberately synthetic, not billing.
The orchestrator revalidates result contracts, exact chunk identity/content, coverage,
fingerprint, request count and local token count. Run token/request budgets are
checked before any fake transport call. Existing per-request shape/size/deadline
contracts remain unchanged. Rehearsal accepts only the concrete fake provider and
memory-store family; supplying the live-capable provider is rejected.

`CorpusStore` defines the five-table persistence operations. `MemoryCorpusStore`
models independently committed source synchronization; revision lookup and immutable
comparison; new chunk persistence; release resolution/membership/completeness; and
`indexing -> ready` or `indexing -> failed`. There is no ready/failed reopening,
published mutation or DELETE API. A failed release requires a later explicit recovery
decision; automatic retries are not implemented.

Newly persisted document/chunk rows receive UUIDs. Existing compatible rows
retain UUIDs/vectors after immutable evidence comparison. Identical ready reruns
validate current evidence and make no fake embedding calls. A changed corpus follows
full embedding preparation; already-stored immutable rows retain their original
vectors, without assuming the newly computed provider vectors are byte-identical.
This is identity safety, not a general incremental cache.

Rehearsal creates an indexing record, then simulates a transaction over revisions,
chunks, membership and readiness. Failure restores those tables and marks the new
indexing record failed; source revocations remain effective. Prior ready records
and citation evidence remain unchanged. Completeness compares exact membership,
revision descriptors, every chunk descriptor/group, expected counts and current
approval, then reuses the existing full storage-contract validator. Dictionary
rollback proves no PostgreSQL transaction, locking, grant or RLS behavior.

<a id="stage-b-proposal--requires-separate-approval-no-sql-implemented"></a>

## Historical Stage A publication proposal

Current migration 002 grants the indexer SELECT/INSERT preparation permissions and
column-limited source-state UPDATE only. INSERT policy permits `indexing`, not
`ready`/`failed`; there is no release UPDATE privilege/policy. The owner role has
FORCE RLS and no permissive DML policy. Giving the indexer SET ROLE owner or using
superuser/service-role bypass would not be an acceptable publication mechanism.

The following D78 proposal was accepted in principle for offline Stage B under D79.
Its initial permission/ownership reasoning is retained; the actual boundary and
Stage C approval requirements follow below.

Proposed one additive migration, preserving both accepted migration bytes:

1. Provision a dedicated `digital_twin_publisher` NOLOGIN, NOINHERIT,
   NOSUPERUSER, NOBYPASSRLS, NOCREATEDB, NOCREATEROLE, NOREPLICATION role with no
   memberships. This is a privileged setup prerequisite, not an indexer operation.
   The existing restricted migrator cannot create roles or implicitly assign
   ownership to this role. For isolated setup, bootstrap authority must explicitly
   grant that migrator temporary SET-only membership for the reviewed ownership
   assignment, then revoke it and verify absence before acceptance tests. The
   publisher itself has no membership in other roles. Indexer/runtime never receive
   this membership. Hosted setup authority requires separate verification.
2. Give this role only schema/type usage, SELECT on the five corpus tables and
   UPDATE of `corpus_releases.status`. Add explicit FORCE-RLS policies for those
   reads and only transitions from an existing `indexing` row to `ready`/`failed`.
   No INSERT, revision/vector/membership UPDATE, DELETE, TRUNCATE or public access.
3. Add one fully qualified, narrowly typed SECURITY DEFINER transition function,
   owned by that role, accepting a release ID, expected manifest, original expected
   chunk descriptors, and target `ready` or `failed`. No dynamic SQL, arbitrary
   relation name, credential, URL, filesystem path or caller-supplied search path.
   Pin `search_path=pg_catalog`; qualify every application relation/type/function.
   Migration authority must supply CREATE privilege only as required to assign
   function ownership, then revoke it before COMMIT. No ongoing publisher schema
   CREATE privilege or indexer membership in the publisher role is permitted.
4. Revoke default PUBLIC execution in the migration transaction. Grant EXECUTE
   solely to `digital_twin_indexer`; anonymous/authenticated/runtime callers remain
   denied. Ordinary indexer direct release UPDATE/ready INSERT remains denied.
   The caller is the controlled offline indexer login; no browser/API exposure.
5. Require existing `indexing` status and exact stored-manifest/fingerprint agreement.
   For `ready`, compare complete document/source membership and revision descriptors,
   exact chunk/group metadata against original expected descriptors, expected
   counts/positions/hashes/anchors, vector dimensions and current public approval.
   Reject extra/missing evidence or mixed spaces. Perform validation and conditional
   status UPDATE in one short transaction. For `failed`, require exact release identity
   and `indexing` status; incomplete preparation is allowed, published evidence is not.
6. Hash recomputation and actual file/anchor authority remain Python responsibilities;
   SQL JSONB serialization must not pretend to implement canonical JSON v1. The
   function cross-checks supplied validated descriptors against persisted data; it
   cannot read or independently approve repository files. The indexer is trusted
   offline infrastructure, never a public untrusted-authoring principal.

The application preparation transaction persists complete evidence/membership before
calling readiness; no provider network operation runs inside it. A readiness failure
rolls back promotion; an independent bounded failure transition may record failure.
Source-state synchronization commits separately. Published releases cannot be
reopened or changed. No general advisory/distributed lock, competing-writer protocol,
retry/resume scheduler, deployment pointer or retention machinery is proposed here.

Stage B must review function ownership/default privileges, safe grants and actual
SQL feasibility before implementation. Stage C must exercise real restricted-login
EXECUTE/direct-DML denial; publisher role escalation denial; valid/invalid transitions;
complete/incomplete/mixed-space/stale-approval inputs; failure rollback; immutable
published evidence; fixed diagnostics; and migration transaction rollback. Do not
use administrator success as restricted-role evidence. Existing M1-06 tests remain.

## Stage B implementation — offline, not executed

`20261022000100_corpus_publication.sql` is the single new migration. Both accepted
M1-06 migrations remain unchanged. It adds five publisher SELECT policies, one
column-limited status UPDATE policy and one function; no sixth table, indexer DML
expansion, retrieval RPC, new extension or provider call.

### Exact privileges and ownership

`digital_twin_publisher` must be provisioned as a fresh restricted NOLOGIN group
with NOINHERIT/NOSUPERUSER/NOBYPASSRLS/NOCREATEDB/NOCREATEROLE/NOREPLICATION and
no memberships in other roles. The new migration refuses unexpected publisher
relation/function ownership, public schema CREATE rights or visitor/indexer/runtime
membership in that role. It grants only schema/type USAGE, SELECT on the five corpus
tables and UPDATE of `corpus_releases.status`. Explicit policies permit those reads
and only old `indexing` rows with new `ready`/`failed` status. FORCE RLS remains enabled.
The publisher does not own corpus tables and cannot insert/delete evidence, update
vectors/documents/membership or grant itself roles.

The existing owner role grants the table/column privileges and policies; schema
authority grants schema/type usage. Restricted migration authority creates the
function, revokes PUBLIC/visitor/runtime execution and grants EXECUTE only to the
indexer. Temporary public schema CREATE permits ownership assignment to publisher,
then is revoked in the same migration transaction. After the unchanged legacy suite completes, bootstrap authority grants the restricted
migration login temporary SET-only publisher membership solely for ownership transfer;
the harness revokes it immediately after migration COMMIT, before acceptance tests.
If migration or revocation fails, stop; never silently accept the temporary membership.
Administrative bootstrap is not used to call/prove successful publication.

This follows PostgreSQL's documented [RLS rules](https://www.postgresql.org/docs/17/ddl-rowsecurity.html)
and [ownership transfer requirements](https://www.postgresql.org/docs/17/sql-alterfunction.html).
Grants and permissive policies are both necessary under FORCE RLS. No table-owner,
superuser or BYPASSRLS behavior is used by the transition function.

### Function and handoff

```text
public.transition_corpus_release(
  p_release_id text,
  p_manifest_identity text,
  p_chunk_identities jsonb,
  p_target text
) returns void
```

`publication_contract.transition_arguments` is a pure argument builder. It revalidates
the accepted release envelope and emits existing canonical JSON v1 bytes:

- `p_manifest_identity` is `{domain: "corpus-manifest-v1", payload: manifest}` as
  canonical text; its SHA-256 must equal the target release ID.
- For ready, `p_chunk_identities` is an array of canonical text strings, one
  `{domain: "release-chunk-v1", payload: originalChunk}` per manifest expectation,
  in canonical source/chunk order. Each SHA-256 must match `descriptor_hash`.
- For failed, the chunk array must be empty. The release/manifest/fingerprint binding
  still must match; completeness/current source approval is not required to record failure.

These arguments add no new identity convention or publication authority. Built-in
[SHA-256 over UTF-8 bytes](https://www.postgresql.org/docs/17/functions-binarystring.html)
needs no pgcrypto extension. SQL checks byte-hash commitments and parsed-object
equality; it does **not** generate canonical JSON from JSONB or independently prove
the caller serialized canonically. Python remains the canonical producer/validator.
Manifest and chunk argument envelopes are bounded to 4 MiB and 8 MiB respectively.
Nothing wires this operation into the Stage A CLI or creates a live database writer.

The sole SECURITY DEFINER function is owned by publisher, has fixed
`search_path=pg_catalog, pg_temp`, `row_security=on`, a three-second lock timeout,
qualified tables/types/core/pgvector functions, and no dynamic SQL, session flags,
role-name input or privileged helper chain. PUBLIC EXECUTE is revoked before COMMIT.
PostgreSQL's [security-definer guidance](https://www.postgresql.org/docs/17/sql-createfunction.html#SQL-CREATEFUNCTION-SECURITY)
explains temporary-schema placement and transactional ACL changes.

### Transition matrix and transaction boundaries

| Existing state  | Requested state             | Outcome                                                                                                                                             |
| --------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| indexing        | ready                       | Validate exact persisted coverage and current source eligibility, then update only target status                                                    |
| indexing        | failed                      | Require matching manifest identity/fingerprint and empty descriptor array; incomplete/missing membership or vectors and revoked sources are allowed |
| ready           | ready / failed              | Reject without rewriting evidence; application resolves unchanged ready releases separately                                                         |
| failed          | ready / failed              | Reject; no automatic reopening/recovery                                                                                                             |
| any             | indexing / arbitrary / null | Reject                                                                                                                                              |
| missing release | ready / failed              | Reject                                                                                                                                              |

The function locks only its explicit target release row with FOR UPDATE. Its status
UPDATE grant suffices for that lock; no extra source/document UPDATE privilege is
introduced for locking. Validation and conditional status UPDATE are one function
call in the caller's transaction. Failure rolls back that call; caller rollback also
undoes successful promotion. The suite verifies statement/transaction rollback and
previous-ready preservation. Locking a single status transition is not the M2
competing-writer protocol. Source edits, added members or revocation by overlapping
writers are not claimed to be fully coordinated; M2 remains deferred.

Source-state sync commits separately before preparation/promotion. Re-read and compare
manifest/source snapshots immediately before handoff and recheck database eligibility
at final status UPDATE. Do not restore source approval on any failure. Recording failure
never rewrites the manifest, evidence, older releases or source state. Duplicate calls
return fixed state rejection, not successful mutation.

Diagnostics preserve SQLSTATE with fixed input/state/readiness/timeout/lock/operation
messages. Raw native error text, document content, credential values and SQL parameters
are not interpolated. The guarded client continues SQLSTATE-only errors. Original
failure categories must remain recorded if a later failure-recording attempt also fails.

### Validation boundary

| Database verifies                                                                                                                           | Trusted Python/editorial responsibility                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Exact supplied manifest bytes hash to release ID and parsed manifest equals stored manifest                                                 | Canonical JSON/NFC/LF conventions and strict complete production schema                                          |
| Release fingerprint equals manifest and every selected chunk space                                                                          | Derive fingerprint from approved configuration; verify document/query provider compatibility                     |
| Exact source/document membership, document revision/raw/normalized/parser identity columns and paths                                        | Recompute upstream hashes/revisions from actual canonical approved files                                         |
| Current source rows equal expected public/approved registrations; repeat at write                                                           | Canonical manifest remains the only authority; synchronize removals/revocations and verify current file snapshot |
| Exact chunk keys/counts, full original chunk JSON bound to descriptor hashes, group descriptors/positions/order, all expected groups/counts | Regenerate deterministic artifacts; independently check context/input hash formulas and semantic categories      |
| Stored 1024D vectors and type/schema validity, selected-space isolation                                                                     | Validate provider mapping, actual provider provenance and semantic relevance; fake vectors prove neither         |
| Nonempty syntactically valid stored anchors and unchanged citation/provenance objects                                                       | Validate actual rendered CV/course/module anchors, provenance pointers, factual/privacy/copyright approval       |

There is no `validated=true` flag. Missing/extra members/chunks/descriptors, wrong
revision/space/count/group/order/current approval or contradictory stored state fail.
Other revisions/spaces may coexist outside selected release scope. Local files and
PostgreSQL cannot be committed atomically; serialized snapshot checks do not eliminate
that limitation. Hosted defaults and concurrent preparation remain separate verification.

### Prepared Stage C entry and authorization

Future entry, **not executed and not authorized by Stage B**:

```sh
services/knowledge/.venv/bin/python -I -B -m knowledge.publication_harness --authorization-file /private/tmp/<private-directory>/authorization.json
```

This runs only the fixed synthetic suites on two fresh owned databases. It reuses
the original image, explicit local daemon/context, network none, no ports/privileged
container/socket/bind escape, private SCRAM credentials, creation-intent receipts,
independent rtnetlink/identity attestation and exact-resource cleanup. It never pulls
images, activates Docker, opens host/hosted connections or accepts SQL/target overrides.

The new permission has the existing private-file/expiry/operations/context/image/
acknowledgment fields, **scope `M1-07-stage-c`**, `migration_sha256` for exactly all
three pinned migrations, and `test_sha256` for the fixed eight files listed in
`publication_harness.TEST_FILES`. Hashes are rechecked before every subprocess.
M1-06 permissions do not authorize this runner, and M1-07 permissions do not authorize
the old runner. No execution permission file is created in Stage B.

Receipts accept only the two explicit execution scopes; cleanup validates matching
receipt scope. New `M1-07-cleanup` authority can recover only exact receipt-bound
M1-07 resources and retains all original one-hour TTL/identity/non-force safeguards.
It cannot start PostgreSQL or execute SQL. Old `M1-06-cleanup` cannot adopt new receipts.
Ordinary failure does not broaden cleanup or suppress the original incident.

Stage C retains all 208 original SQL acceptance cases before applying migration 003,
then the new fixed publication cases plus migration-failure/catalog/rollback/revocation
steps. Admin sessions provision/catalog-check and inject only synthetic unpublished
fixture defects; restricted indexer/visitor/runtime/migrator sessions prove permissions.
Construction/static tests and mocked lifecycle tests are not execution evidence.

## Remaining gates

- **Stage B:** authorized offline under D79; technical review/evidence is recorded in
  `docs/verification/M1-07-stage-b.md`. Migration exists but has not been executed.
- **Stage C / H5:** fresh authorization for the existing pinned, network-none,
  receipt-bound disposable PostgreSQL harness and synthetic/fake-vector tests.
  Never reuse expired M1-06 permission or weaken guards/open host ports.
- **Stage D / H4/H5/publication:** explicit real-corpus snapshot, account data
  retention/training acceptance, token/request/expense limits, approved DB target,
  real provider execution and readiness publication. D56 authorized synthetic
  requests only and is spent. Current offline corpus has 5,744 materialized tokens;
  the assessment estimated $0.00068928 at $0.12/million, not an actual charge or cap.
- **Hosted Supabase:** separately reviewed project/credentials/connectivity and
  managed-platform compatibility; local PostgreSQL with emulated visitor roles is
  not proof of auth/PostgREST/managed-role/pooler parity.

M1-08 retrieval RPC, M1-09 runtime retrieval, M2 incremental reuse/concurrency/
retention, CI, deployment and real publication remain outside Stage A.
