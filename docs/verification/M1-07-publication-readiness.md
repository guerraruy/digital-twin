# M1-07 — First real publication preparation (D95)

October 23, 2026. The owner accepted D94 Stage C and authorized offline preparation
only. **M1-07 remains In progress.** No Docker/PostgreSQL operation, credential
inspection, real provider request, persistent resource creation or real release
publication occurred. Stage C remains accepted; its execution was not repeated.

## Implemented scope

- `knowledge.real_publication`: deterministic review/dry-run and separately
  authorized execution of the existing `index_corpus`, Voyage provider and
  PostgresCorpusStore. No second indexer or changed normalization/chunking logic.
- `knowledge.persistent_database`: fixed persistent-local connection construction
  and read-only ownership/isolation checks. It has **no create, start, stop,
  remove, reset, drop, prune or cleanup operation**. Closing a connection cannot
  delete corpus data. The disposable Stage C profile is unchanged.
- Existing Python CLI supports `--mode dry-run` and `--mode publish`. Prepare remains
  the safe default; rehearsal remains synthetic/in-memory. Publication requires an
  explicit private authorization file; environment variables/credentials alone
  cannot enable it. Invalid arguments and failures produce fixed redacted messages.
- Existing npm delegate still launches only the installed project Python, with
  `shell:false`, isolated Python and a minimal environment. It handles both
  `--mode publish` and `--mode=publish`. Publication uses provider/SQL deadlines and
  expiring authorization rather than the old generic preparation deadline that
  could kill Python mid-COMMIT.
- Future publication performs D94's bounded qualified vector lookup using a stored
  vector, then validates returned IDs against the complete persisted release.
  There is no query-provider request or retrieval RPC.

## Actual audited offline dry-run

```sh
npm run rag:index -- --mode dry-run
```

The equivalent Python review was additionally run with socket/subprocess audit
hooks and private-file reads denied. It succeeded without reading a key,
credential, authorization or database. Target state is explicitly **proposed and
unverified**, not reported as an existing connected database.

| Approved source ID                              | Exact canonical path                                        | Locale |
| ----------------------------------------------- | ----------------------------------------------------------- | ------ |
| `canonical-cv`                                  | `content/cv.md`                                             | en-US  |
| `course-ai-engineer-core-track-llm-engineering` | `content/courses/ai-engineer-core-track-llm-engineering.md` | en-US  |

Only these current `public/approved` manifest entries feed requests. No translations,
PDFs, template, reports, development files or private overlays are ingested. Existing
normalization, provenance, evidence categories and citation validation remain intact.
Provider inputs are the existing materialized contextual chunk texts, including
the approved CV and owner-authored course content; not arbitrary repository files.
No factual rewriting occurs.

- **2 sources/documents, 33 chunks, 25 ordered contextual groups**.
- **5,744 locally counted input tokens; one planned contextual request**.
- Provider `voyage-context-4`, document mode, float vectors, **1024 dimensions**,
  auto-chunking disabled; existing document/query fingerprint unchanged.
- Existing fingerprint:
  `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
- Expected real release identity:
  `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`.
- Exact raw-source/manifest snapshot SHA-256 for approval:
  `77be944733a2c935bf7decf1c84331c39bd9fcdb3191134955571a999901abe7`.
- Planned request-body SHA-256:
  `7f9bc2603b6c3ac75e8dc749caa5bd399fffd1d9ce7eed7885377506214784c6`.

These are current offline expectations, not database records or real embeddings.
Identical source preparation remains deterministic. Full dry-run JSON is retained
privately outside Git and includes exact selected revisions/raw hashes.

## Provider cost and processing approval

[Official pricing](https://docs.voyageai.com/docs/pricing), checked October 23, 2026,
lists voyage-context-4 at **USD 0.12/million tokens**. At 5,744 local tokens the
estimate is **USD 0.00068928**. Budgeting for the existing adapter's complete
30,000-token request limit gives a conservative **USD 0.0036** request envelope.
Suggested execution approval: **at most one request, 10,000 local input tokens,
USD 0.01 total budget** (10,000,000 nanodollars). No charge has occurred.

No free credit is assumed. Account quota, rate limits, balance and actual billing
are unverified; local tokenization/envelope estimates do not guarantee provider
billing. Cost authorization is checked before database/provider activity and
covers the complete planned request envelope. No retry or automatic provider
substitution is implemented. A timeout can still be billable; require operator
review before another attempt.

The [official FAQ](https://docs.voyageai.com/docs/faq) describes an admin opt-out
requiring a payment method for zero-day content retention. The
[terms](https://www.voyageai.com/tos) state that training-use opt-out applies to
subsequently submitted content and can affect free credits. **This account's
settings have not been inspected or changed.** Owner must explicitly confirm
acceptable processing/retention/training settings and authorize this exact public
corpus before transmission. D56 synthetic authorization and D94 acceptance do not
supply that approval. No account connection/configuration was performed.

## Proposed persistent database — execution not authorized

| Item                    | Proposed fixed value                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| Host/port               | `127.0.0.1:55474` (new explicit approval required)                                          |
| Database                | `digital_twin_corpus`                                                                       |
| Container               | `digital-twin-corpus`                                                                       |
| Named persistent volume | `digital-twin-corpus-data`                                                                  |
| Private NAT bridge      | `digital-twin-corpus-network`                                                               |
| Restricted login        | `digital_twin_corpus_indexer`                                                               |
| Application role        | Existing `digital_twin_indexer`                                                             |
| PostgreSQL / pgvector   | 17.11 / 0.8.7                                                                               |
| Image                   | `pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4` |

Future separately authorized provisioning must:

1. Verify local Desktop/context, Engine 28+, cached exact image, free proposed port,
   and absence of conflicting/unresolved owned resources. Never pull/build images.
2. Persist private creation intent and random ownership nonce before resource
   creation. Create only the fixed named bridge/volume/container with owner/project
   labels, explicit IPv4 localhost mapping, no IPv6/wildcard/direct-routing path,
   no privilege/socket/host bind mount, and the same bounded capabilities/resource
   configuration already tested in Stage C. Do not use `--rm` or volume auto-removal.
3. Verify actual container/network/volume IDs, creation times, labels, image,
   attachments, consumers, published ports and independent host listener. Store
   `PersistentReceipt` with the intent hash and exact migration hashes. It has a
   distinct persistent scope and cannot be passed to disposable cleanup.
4. Bootstrap an initially **empty** corpus database (no synthetic fixtures), SCRAM
   HBA/passwords and existing minimal roles. Keep admin/migration credentials
   separate. Apply the three unchanged migrations using the already reviewed
   temporary publisher membership/revoke/absence-verification procedure. No
   migration, new corpus table or application privilege expansion is proposed.
5. Create the restricted NOINHERIT login with only SET membership in the indexer
   role, no admin grant option, no owner/publisher membership, and only required
   database CONNECT. Give no credential or administrator access to application code.
6. After successful migration/security verification, set the nonsecret database
   comment `digital-twin-corpus-v1:<owner_nonce>:<digest_of_approved_migration_hashes>`.
   `own.digest(MIGRATIONS)` defines that last digest. This is bootstrap identity
   metadata, not a migration or a new publication authority.
7. Deliver only a single restricted pgpass entry in an owner-only file, then verify
   identity, permissions and queryability before allowing provider transmission.

No provisioner or generic Docker command runner was introduced. These are bounded
future operator actions requiring execution approval, not instructions to run now.
Receipt fields are strictly defined by `PersistentReceipt`; IDs/hashes must come
from independent observation, never invented placeholders.

The connector independently repeats context/daemon/image/resource/port checks and
uses fixed host **and hostaddr**, database, login, port, timeouts and
`require_auth=scram-sha-256`. It rejects inherited database/Docker configuration,
arbitrary DSNs/identifiers, extra target fields, unsafe file permissions and mixed
administrator credential files. Native database/comment/version checks precede
SET ROLE; restricted permissions/FORCE RLS/function ownership/configuration checks
follow on the same connection. All SQL is fixed and values are bound where used.
No password is placed in arguments, environment, output or Git.

**Retention:** ordinary shutdown means stop only the independently verified owned
container after separate operational authorization; retain the volume, receipt,
credentials and releases. Ordinary connection failure/test cleanup never deletes
persistent resources. Any destructive removal needs new explicit approval.
Stage C guards remain unchanged and may refuse to run while other project-labelled
persistent resources exist; never remove persistent data to satisfy a test preflight.
Local persistent operation does not prove hosted Supabase compatibility or expand
historical synthetic-only security acceptance into general production clearance.

## Fresh real-publication capability

Future command, **not executed or authorized now**:

```sh
npm run rag:index -- --mode publish --authorization-file /absolute/private-directory/authorization.json
```

The private directory must be owner-only 0700, outside the repository, without
symlink parents. Each file is regular, owner-owned 0600, one link. Fixed siblings:
`database-receipt.json`, `indexer.pgpass`, `voyage.key`. No `.env` loading or current
secret discovery is performed. The key is read lazily only at the approved request
boundary, so resolving an existing ready release makes no provider request/key read.

`PublicationApproval` requires a distinct real-publication scope, expiration within
one hour, fresh nonce, exact release/fingerprint/snapshot, exact receipt-file SHA-256,
current source-code hashes, integer request/token/nanodollar limits, and explicit
true approvals for content, provider processing, expense, persistent target and
publication. Invalid, stale, missing, integer-as-boolean or synthetic permissions
fail closed. File integrity uses the existing trusted-local-UID/operator capability
model; it is not a cryptographic proof of a remote owner decision. No operational
permission file has been issued during this preparation.

The provider guard binds exact canonical request-body hashes and rechecks current
source bytes/approval immediately before each transmission. Existing preparation
checks run before persistence/readiness. Database operation authorization deliberately
does not use the old source snapshot to block independent revocation synchronization.
The existing store/indexer retain separate source-state commits, atomic evidence /
membership / readiness, immutable old evidence and idempotent ready reuse.

An fsynced exclusive `publication-attempt.json` intent precedes connection/transmission.
Any prior/pending attempt blocks automatic replay. Ready/stopped/uncertain outcomes
retain the deterministic release and target identity. **Stopped does not prove a
rollback:** a post-commit read/check or connection-close failure may need reconciliation.
Connection loss during COMMIT retains `commit-outcome-unknown`; no retry, automatic
failed transition, release deletion or success assumption occurs. A new explicitly
authorized connection must reconcile state before any new execution. This is a
bounded operator handoff, not M2 crash recovery/concurrency infrastructure.

## Verification and checkpoint review

| Check                                                        | Actual result                     |
| ------------------------------------------------------------ | --------------------------------- |
| Focused real-publication / store / indexer suite             | **149 passed**, 305.05 s          |
| Initial full Python regression                               | **1,237 passed**, 535.47 s        |
| Final full Python after target-preflight/schema hardening    | **1,239 passed**, 483.35 s        |
| Full TypeScript rerun alone, unchanged settings              | **479 passed**, 16 files, 86.25 s |
| Typecheck / ESLint / CV/source/course/translation validators | Passed                            |
| Audited credential-free deterministic real-corpus dry-run    | Passed                            |
| npm delegation without publication authorization             | Refused with exit 2               |
| Python AST/tokenization/tabnanny and configured formatting   | Passed                            |
| Protected-input / lockfile / migration checks                | Unchanged                         |

The first TypeScript invocation while Python also ran had **475 pass / four
failures**: three configured 5,000 ms timeouts and one translation subprocess
with null status. The unchanged full suite passed when run alone. This is
consistent with transient timing/load, not a proven root-cause diagnosis; original
failures remain recorded, with no test/timeout weakening. Final target-preflight
hardening also exposed two new unit assertion failures: the assertion treated the
quoted privilege name `TRUNCATE` in a read-only query as executed SQL. Corrected
the test to inspect SQL outside quoted literals; the targeted connection/file
checks then passed (six tests). No database safety check was removed.

The final full Python rerun passed all 1,239 tests, including both new
boolean-version regressions and that assertion correction. Tests use deterministic fakes/socket denial; no live
persistent or provider behavior is claimed from mocks. The accepted D94 evidence
continues to cover the unchanged core store/indexer and disposable profile. The
new persistent factory's native SQL/privileges still require real verification
after separately approved resource creation; the complete Stage C run was not repeated.

The original **52 pending files** were reviewed: seven tracked modifications and
45 untracked files. They contain the Stage A manifest/indexer/CLI, Stage B migration
and acceptance suite, Stage C Psycopg/security integration, associated tests,
locks and historical textual runtime/artifact evidence. No new packages/binary
assets or secrets are proposed for this checkpoint. Old custom-image definitions
remain historical/deferred and must not be described as the active execution path.

A **scoped accepted-Stage-C checkpoint commit is appropriate**, after owner review,
using the exact pre-D95 versions. Preserve all files referenced by current tests
and evidence; do not selectively omit a referenced historical manifest/helper.
D95 changes overlap CLI/delegate/plan/setup documentation and must be excluded from
that checkpoint or clearly approved as a separate follow-up. No stage/commit was
performed. Exact 52-file inventory, hashes and pre-D95 file copies are retained at
`/private/tmp/digital-twin-m1-07-d95-cpy8t4xe/stage-c-checkpoint` for later separation.

## Remaining approvals

1. Optional separate approval to stage/commit the accepted Stage C checkpoint.
2. Explicit persistent-local resource/bootstrap execution approval for the target
   above, including ownership receipts, retained data, restricted credentials,
   unchanged migrations and verified publisher-membership revocation.
3. Explicit approval of the two exact source documents/current snapshot, Voyage
   processing/retention/training settings, account readiness and request/token/cost
   limits (suggested one request, 10,000 local tokens, USD 0.01).
4. Fresh one-use real-publication execution approval bound to the actual verified
   target receipt. Run only after database preflight succeeds; preserve data on failure.

No runtime/fingerprint/native-library architecture research was reopened. All
migrations, canonical content/approvals, Python 3.14.5, dependencies, derived
fingerprint, D08's five findings/deadline and historical acceptance remain unchanged.
No hosted operation, real vectors/release, staging, commit, push, deploy or Done.

## Exact change inventory

Changed existing files: `IMPLEMENTATION_PLAN.md`, `docs/indexing-setup.md`,
`scripts/rag-index.mjs`, `services/knowledge/src/knowledge/index_cli.py`.
New files: `services/knowledge/src/knowledge/real_publication.py`,
`services/knowledge/src/knowledge/persistent_database.py`,
`services/knowledge/tests/test_real_publication.py`, and this report.
Total current pending inventory: **56 files — seven tracked modifications and
49 untracked files**. Four new paths were added to the accepted 52-file baseline;
no historical path was removed. Branch `main`, HEAD
`b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; nothing staged or committed.
The accepted checkpoint copies are 52 UTF-8 text files, 1,348,890 bytes total.
No claim of a new live database/provider verification accompanies this preparation.
