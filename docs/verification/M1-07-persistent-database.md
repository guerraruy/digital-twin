# M1-07 — D95 checkpoint and persistent local database (D96)

October 23, 2026. The owner accepted D95 and explicitly authorized one reviewed
checkpoint commit plus persistent-local database initialization/verification.
**Both actions completed. M1-07 remains In progress.** No provider request, paid
embedding, real corpus record/release, hosted connection, push or deployment.
Existing approved tools/profile/image were reused; no infrastructure, runtime or
native-library research, new dependency or implementation redesign.

## Reviewed checkpoint

Commit: **`79cc83c972dd7610bac32fddba01c51be68da54a`**

```text
feat(rag): complete M1-07 indexing and publication preparation
```

Exactly **56 reviewed files** through D95: seven prior tracked modifications and
49 prior untracked files. The explicit inventory matched the final D95 record;
all files were UTF-8 text, scoped to knowledge/indexing contracts, scripts, tests,
approved dependencies, migrations or verification/history. No secret/credential
path, runtime binary, wheel/archive, environment file, raw log or temporary output
was included. Historical custom-image definitions/manifests remain reviewed
textual evidence, not an active execution architecture.

Only the reviewed path list was staged; no `git add -A`. Staged names were compared
against the inventory before committing. The staged whitespace check caught one
extra terminal blank line in the formerly untracked `database_connection.py`;
removed that single newline, without changing executable code. Staged check then
passed. The tree was clean immediately after commit. Nothing was pushed.

Final checkpoint checks: **37 focused publication tests passed**, configured
formatting, CV/course/source/translation validators and staged `git diff --check`
passed. D95's accepted full 1,239 Python / 479 TypeScript results remain historical;
no full synthetic Stage C repetition was needed for this operation.

## Fresh persistent preflight and scope

Verified local Docker Desktop **29.8.0**, `desktop-linux`, the approved Unix socket
and daemon identity, Linux/amd64, sufficient disk and exact cached image:

`pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`

Both approved cached images were retained; nothing pulled/built/tagged/pruned.
Port **55474** was available. Exact target names and persistent control directories
were absent; no resource was adopted/overwritten and no unresolved earlier
project-resource or publisher state was found. Rechecked target absence before
creation. Three accepted migration hashes matched. Current checkpoint/code hashes
and a fresh expiring **initialization-only** permission were bound to the operation.
No real-publication capability was issued or reused.

Private creation intent preceded resource creation. Returned resource IDs were
persisted immediately before subsequent configuration validation. Only the fixed
container/network/named volume were created; all carry explicit project and nonce
ownership labels. Actual image, IDs, creation times, mount, consumer, attachments,
private NAT configuration and IPv4-only **127.0.0.1:55474 → 5432** were attested.
No wildcard/IPv6 publication, privileged container, Docker socket or host bind mount.

| Resource                | Verified identity                                                  |
| ----------------------- | ------------------------------------------------------------------ |
| Container               | `digital-twin-corpus`                                              |
| Container ID            | `705e1cfdeba5c8a93b1279f13fb8a91dc94a5dcb63d35262b3c44c1399e835e8` |
| Network                 | `digital-twin-corpus-network`                                      |
| Network ID              | `7ec5dadeb63206273637725bae524d3d7423da33785b300f81d6c1f4426e883d` |
| Named persistent volume | `digital-twin-corpus-data`                                         |
| Database                | `digital_twin_corpus`                                              |
| Host endpoint           | `127.0.0.1:55474`                                                  |
| Final service state     | Running; restart policy `no`; data retained                        |

## Actual database initialization and restricted checks

Actual **PostgreSQL 17.11 / activated pgvector 0.8.7 in `extensions`** verified.
Fresh administrator, restricted migrator and application credentials were generated
and delivered only through private files/stdin; never password arguments, source,
logs or Git. SCRAM-SHA-256 HBA and password storage were verified. Separate
administrative and application credential directories are owner-only 0700;
credential files are owner-only 0600. Native clients require
`require_auth=scram-sha-256` and explicit IPv4 host/hostaddr.

The existing restricted migrator name `digital_twin_test_migrator` was retained
inside this new isolated PostgreSQL instance to reuse the reviewed fixed publisher
membership procedure. This is not a disposable resource identity or broader grant.
Its credential stays administrative; the application receives only
`digital_twin_corpus_indexer`, with SET-only, non-inherited membership in
`digital_twin_indexer`, no admin option or owner/publisher membership.

Applied once, unchanged, in order:

1. `20261021000100_vector_store.sql`
2. `20261021000200_vector_store_permissions.sql`
3. `20261022000100_corpus_publication.sql`

The existing exception-safe publisher-membership lease recorded durable grant
intent, verified SET-only membership, applied migration three, revoked it and
independently verified absence. Final durable membership journal: **`absent`,
generation 4, no cleanup error**. It is not marked disposed: resources intentionally
remain persistent. No role privilege or accepted migration was changed.

The existing `persistent_database.connect` was exercised against the actual
server, not a fake transport. It verified the database nonce/migration comment,
versions, login/current role, exact minimal membership, expected five named tables,
FORCE RLS, immutable-evidence mutation denial and publication-function owner,
SECURITY DEFINER configuration and EXECUTE permissions.

Actual identity:

```text
digital_twin_corpus | digital_twin_corpus_indexer | digital_twin_indexer
```

Additional native checks:

- All five corpus tables exist with RLS and FORCE RLS.
- Application SET ROLE publisher: **42501**.
- Application direct release-status UPDATE: **42501**.
- Application published-evidence/content UPDATE: **42501**.
- Authorized transition invocation against an unknown synthetic release:
  **55000**, proving EXECUTE is available without creating/promoting any release.
- Anonymous, authenticated and runtime publication EXECUTE are denied.
- Publisher membership independently absent after initialization and final verification.

The database comment stores the nonsecret owner nonce and approved migration-hash
commitment for future identity checks; no extra corpus table or harness table was
introduced. This is local PostgreSQL verification, not hosted Supabase parity.

## Persistence and harmless test-record handling

Inserted exactly one private/draft synthetic source record,
`m1-07-persistence-probe`, with a nonce-bound verification configuration. It had no
manifest registration, document/chunk/vector, membership or release and could not
be public retrieval evidence.

Performed a normal stop/start of the **same immutable container and named volume**.
The restricted application connection read back the exact synthetic record and
configuration after restart. Database identity, volume creation metadata and
ownership remained correct. Then administrative code deleted only that exact
private/draft nonce-bound test row (row count one).

Final restricted read-back: **sources=0, documents=0, chunks=0, releases=0,
memberships=0**. No test vector or ready/failed release was created. This gives a
clean persistent corpus target for the first real release while preserving its
schema/roles/identity and volume.

Final independent read-only attestation also checked PostgreSQL OS ownership and
filesystem metadata: PGDATA and the password directory **0700**, initial password
file **0600**, all owned by the PostgreSQL OS user. Host credentials remain separate.

## Final inventory assertion and non-destructive completion

The initial operation reached final target/readiness checks and saved the verified
dry-run, then its global inventory comparison rejected a changed **built-in Docker
`bridge` network ID**. Original outcome evidence is retained as a stopped/failed
aggregate attempt; no false first-pass success is claimed.

- Preflight built-in bridge: `d73a37538d81eee8b3077c193c16da8546421cd3146d2ca1a9f158fe28be0173`.
- Observed built-in bridge: `9a9e63cc67f5e145bfc2a849753ce050b7c597f9f47c2210dbd22d4120c63c84`.
- Its creation timestamp predates creation of the owned network; direct cause was
  not independently established. It was empty, local-scope, driver `bridge`.
- No initializer command targeted the built-in bridge. Container/volume deltas were
  exactly the owned target; host/none networks and the five cached images matched.

On that assertion failure the owned container was stopped, all storage/evidence
retained, and initialization permission revoked. Read-only diagnosis confirmed
all native initialization, permission, persistence and dry-run checks had passed;
only this inventory comparison failed. No infrastructure redesign was undertaken.

Under the same owner's existing non-destructive initialization/stop-start authority,
a fresh, narrowly scoped **verify-existing-only** permission independently checked
owned IDs, labels, creation times and stopped configuration, reconciled only the
known built-in bridge replacement, and started the exact same container. It did
**not** recreate anything, reapply migrations, change grants or write data. Native
restricted identity/permissions and empty corpus were checked again, followed by
independent running-target/localhost/volume/filesystem attestation. Verification
passed; the fresh verification permission was then revoked.

No destructive automatic recovery, prune or unrelated resource command was used.
The built-in bridge ID change remains explicitly recorded; do not claim a literally
identical complete network inventory. No unrelated container, volume or cached
image changed, and no unrelated network was targeted. Existing production and
M1-06 safeguards were not relaxed.

## Persistent state and recovery locations

Application directory (outside Git):
`/Users/ruyguerra/Library/Application Support/digital-twin/corpus`

- `database-receipt.json`: strict persistent ownership/identity envelope.
- `indexer.pgpass`: only the restricted application entry.
- No real-publication authorization or `voyage.key` was issued/copied.

Administrative directory (outside application handoff and Git):
`/Users/ruyguerra/Library/Application Support/digital-twin/corpus-admin`

Retains separate private admin/migration passfiles, creation intent, resource
receipt, membership journal and revoked initialization/verification permissions.
These are required persistent operational/recovery files, not disposable logs.
Do not delete them or the named volume as ordinary shutdown/test cleanup.

Private nonsecret verification evidence:
`/private/tmp/digital-twin-m1-07-d96-_s2olrkc` (0700, files 0600). Includes explicit
commit inventory, preflight, original stopped outcome, bridge reconciliation,
successful existing-target verification, final attestation and target-verified
dry-run. Credential values, hashes of passwords and raw native diagnostics are
not reproduced in this report.

## Final target-verified dry-run and provider availability

Used the existing `real_publication.review` plus independently verified restricted
persistent connectivity; no embedding provider post method was invoked. The saved
target-verified report identifies the actual receipt/container. The standalone CLI
`--mode dry-run` intentionally remains pure offline and cannot itself assert a
live target; no CLI/indexer implementation change was needed this turn.

- Exactly approved `content/cv.md` and
  `content/courses/ai-engineer-core-track-llm-engineering.md` from the sole source
  authority `content/sources.yaml`.
- **2 sources/documents, 33 chunks, 25 groups; 5,744 local tokens; one request**.
- Approved fingerprint:
  `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
- Expected release:
  `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`.
- Current estimate: **USD 0.00068928**; conservative 30,000-token request envelope
  **USD 0.0036**. Suggested future approval remains one request, 10,000 local tokens,
  USD 0.01 cap; none of these expenses is authorized or incurred here.
- Database receipt-file SHA-256:
  `e22f5da0f167110e43cfd25cd8001d5e8220e8d083e3d805af32842616e634c9`.

Provider availability check found a nonempty `VOYAGE_API_KEY` setting in the
existing ignored `.env`. No value was printed, copied to the persistent handoff,
stored in evidence, used for authentication or sent to Voyage. The expected private
`voyage.key` handoff is not yet present. Key validity, quota and account
retention/training settings remain unverified; no provider account was contacted.

## Readiness, remaining gates and Git

**Persistent database and guarded connection are verified and ready.** One real
publication can proceed after separate explicit approval of the exact content,
provider processing/retention settings, account readiness and request/token/cost
limits, plus secure existing-key handoff and a fresh one-use real-publication
capability. No further database implementation blocker was demonstrated. Do not
interpret database initialization or D95 acceptance as content-transmission consent.

M1-07 remains **In progress** until its real-publication acceptance is fulfilled.
Canonical content/approvals, all migrations, runtime/dependencies, fingerprint,
D08's five findings/deadline and prior acceptance evidence are unchanged. Only the
single terminal-whitespace correction was included with the authorized checkpoint.

After the checkpoint, this operation adds this report and updates only
`IMPLEMENTATION_PLAN.md` and `docs/indexing-setup.md`. These operational evidence
updates are left **uncommitted**; no second commit or push was made. Final branch
`main`, HEAD `79cc83c972dd7610bac32fddba01c51be68da54a`.
