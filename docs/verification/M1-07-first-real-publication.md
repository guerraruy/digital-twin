# M1-07 — First real corpus publication (D97)

October 23, 2026. **The first approved real corpus was published successfully to
the retained local database.** One Voyage request returned HTTP 200; the existing
indexer committed the expected `ready` release. Independent restricted read-only
verification passed. **M1-07 remains In progress pending final owner review; it is
not marked Done.** Nothing was staged, committed, pushed or deployed.

## Owner authorization and tooling checkpoint

The owner explicitly authorized exactly the two approved CV/course documents,
the existing `voyage-context-4` model/fingerprint, the existing persistent target,
one request, at most 10,000 local input tokens and USD 0.01 estimated cost.
Transmission waited for the owner's separate explicit statement:

> I reviewed the Voyage organization's data-retention and model-training settings and accept them for this publication.

That statement is the owner attestation. Account settings were not independently
inspected or changed, and no specific retention duration or training toggle value
is inferred from it. The existing key's authentication/access for this request was
confirmed by the successful response; account balance and final billing remain
unverified.

Existing approved tools were sufficient. Available session tools/Skills were
reviewed; no additional Skill, plugin, account connection, package or tool was
installed, configured or activated. No React/frontend work required T14 guidance.
D94–D96 assessments and approval boundaries were reused without reopening runtime,
native-library, Docker or database design.

| Existing approved tool                                                                                                       | Purpose and scope                                                               | Access and decision                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project Python 3.14.5, existing Voyage adapter and guarded index CLI                                                         | Existing full-rebuild publication, exact source/request bindings; project scope | One explicitly approved Voyage request; no dependency or fingerprint change. Reuse strongly recommended.                                                |
| [Psycopg 3.3.6](https://www.psycopg.org/psycopg3/docs/) / [pgvector 0.8.7](https://github.com/pgvector/pgvector/tree/v0.8.7) | Existing restricted connector/store and bounded vector lookup                   | Existing private SCRAM credential, fixed localhost target; no hosted account or expanded permissions. Reuse strongly recommended.                       |
| Existing Docker Desktop CLI, Git and project Prettier                                                                        | Identity/state attestation, Git review and documentation formatting             | Local metadata reads and one verified existing-container start; no image acquisition, infrastructure creation or Git publication. Reuse approved tools. |

These are existing approved uses, not new installation recommendations. There is
no new tool setup requiring approval. All application code, runtime/dependencies,
three migrations, content and source approvals remain unchanged.

## Fresh preflight and persistent target

Verified `main`, HEAD `79cc83c972dd7610bac32fddba01c51be68da54a`, no staged changes,
and exactly the three pending D96 documentation paths. Their original bytes and
hashes were saved privately before documentation updates. Every file in the real
publication code-hash binding matched the checkpoint's committed bytes.

The initial live preflight refused a stopped container at the existing running-state
isolation check. Safe diagnostics identified `exited`, not source/database corruption.
Read-only checks verified the exact stopped container, daemon/context, cached image,
network, named volume, labels, creation times and sole volume consumer. Started only
the same receipt-bound container; the unchanged running-state attestation then passed.
No resource was recreated, migrated, reset or deleted. These were preflight checks,
not publication attempts, and no provider request occurred during them.

Fresh preflight after the privacy attestation again passed. The restricted connector
verified SCRAM, PostgreSQL 17.11, pgvector 0.8.7, database nonce/migration commitment,
minimal role membership, FORCE RLS, immutable-evidence write restrictions and the
publication function's owner/configuration/EXECUTE boundary.

| Item                   | Verified result                                                      |
| ---------------------- | -------------------------------------------------------------------- |
| Target                 | `127.0.0.1:55474/digital_twin_corpus`                                |
| Login / effective role | `digital_twin_corpus_indexer` / `digital_twin_indexer`               |
| Container              | `705e1cfdeba5c8a93b1279f13fb8a91dc94a5dcb63d35262b3c44c1399e835e8`   |
| Retained volume        | `digital-twin-corpus-data`                                           |
| Receipt-file SHA-256   | `e22f5da0f167110e43cfd25cd8001d5e8220e8d083e3d805af32842616e634c9`   |
| Before publication     | Sources/documents/chunks/releases/memberships: **0 / 0 / 0 / 0 / 0** |

The existing CLI dry-run and fresh `real_publication.review` matched D95/D96 exactly:

- Only `content/cv.md` and
  `content/courses/ai-engineer-core-track-llm-engineering.md`, selected by
  `content/sources.yaml` as `public/approved`.
- **2 documents, 33 chunks, 25 contextual groups, 5,744 local tokens, one request**.
- Snapshot SHA-256:
  `77be944733a2c935bf7decf1c84331c39bd9fcdb3191134955571a999901abe7`.
- Request-body SHA-256:
  `7f9bc2603b6c3ac75e8dc749caa5bd399fffd1d9ce7eed7885377506214784c6`.
- Fingerprint:
  `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
- Expected and actual release ID:
  `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`.

The offline dry-run still labels its target proposed/unverified and lists generic
approval blockers. Actual target readiness and consent are established by the
separate live preflight and owner authorization, not those static labels.

## One-use capability and actual execution

Securely extracted only the existing `VOYAGE_API_KEY` setting from the ignored
`.env` into the required owner-only `voyage.key` handoff. No key/password value was
printed or retained in evidence. The original `.env` was not changed. Administrative
credentials were not used by the publication.

Issued the existing `PublicationApproval` with a fresh nonce, 30-minute expiry,
exact snapshot/release/fingerprint, actual receipt-file hash and current code hashes.
All five explicit approval flags were true. Limits: **one request, 10,000 local
tokens, 10,000,000 nanodollars (USD 0.01)**. The conservative existing 30,000-token
request envelope estimated USD 0.0036, also below the expense cap.

An external temporary operator script invoked the unchanged
`knowledge.index_cli.main` once with `--mode publish --authorization-file`.
It used Python's profiling callback only to observe the existing HTTPS transport's
call/return metadata, preserving its returned response and all existing guards.
No replacement transport, second indexer, retry, provider substitution or repository
implementation edit was introduced. Only allowlisted usage/status/hash metadata was
retained; raw response vectors and request content were not saved as evidence.

Execution: **2026-10-23 13:49:44.498193–13:50:02.111198 UTC**.

| Measurement                                | Actual result                  |
| ------------------------------------------ | ------------------------------ |
| Guarded CLI exit                           | **0**                          |
| Provider / model                           | Voyage AI / `voyage-context-4` |
| Requests attempted / responses             | **1 / 1**                      |
| HTTP status                                | **200**                        |
| Local tokens / provider-reported tokens    | **5,744 / 5,744**              |
| Retries / additional query-embedding calls | **0 / 0**                      |
| Estimated cost from actual reported usage  | **USD 0.00068928**             |
| Actual account charge                      | **Not independently verified** |
| Published / reused existing ready release  | **true / false**               |
| Commit / release status                    | **Successful / ready**         |
| Built-in bounded vector smoke              | **Passed**                     |

[Voyage's published pricing](https://docs.voyageai.com/docs/pricing), checked again
October 23, 2026, remains USD 0.12 per million tokens. The cost above is calculated
from returned usage, not an invoice or an assumption of free credits.

The durable attempt receipt is `ready`. After execution, the authorization was
explicitly expired and rejection was verified; the task-created private key copy
was removed. The attempt receipt, database receipt and restricted database credential
remain available for audit/operations. No second publication was run.

## Independent persisted verification

A fresh restricted connection performed verification inside a read-only transaction,
reusing `PostgresCorpusStore.validate_complete` and its exact stored-evidence
snapshot checks. It made no provider request or indexing call.

| Persisted evidence                                                  | Actual result                                       |
| ------------------------------------------------------------------- | --------------------------------------------------- |
| Approved source rows                                                | **2**, exact expected IDs, both public/approved     |
| Document revisions / release memberships                            | **2 / 2**                                           |
| Chunks / embeddings                                                 | **33 / 33**                                         |
| Ordered contextual groups                                           | **25**, exact descriptors/order validated           |
| Vector dimensions                                                   | **1024 for all 33**                                 |
| Vector values / fingerprints                                        | All finite; exactly the approved fingerprint        |
| Releases / status                                                   | **1 / ready**, exact expected manifest and identity |
| Completeness, revisions, hashes, provenance, anchors and membership | **Passed existing exact validation**                |

The bounded L2 lookup used a persisted vector and the existing qualified
`OPERATOR(extensions.<->)` query, with current approval/release/fingerprint filters
and `LIMIT 3`. It returned three valid citation IDs belonging to this release;
the first was the stored probe chunk. Wrong-release and wrong-fingerprint lookups
each returned zero rows. These smokes demonstrate stored-vector queryability, not
semantic query quality or M1-08/M1-09 runtime retrieval.

Returned citation IDs:

- `623b3b80-1390-4218-9bf2-97f1126cead6`
- `ed514f34-2c59-4127-bc36-667aa597f607`
- `3c9a31e4-6cfb-49cf-b332-56a4d539855b`

Canonical ordered persisted-vector evidence SHA-256:
`c5afab2c5c11aeef4dd0fecaecda6aadedc79dda43ce9be8364fdb1b437bc3b5`.
This is an audit measurement, not a new embedding fingerprint or release identity.

## Commands and evidence retention

Actual commands used the installed project Python with isolated mode, no bytecode,
and a minimal environment. Native target/provider operations received sandbox
approval; no network or filesystem guard was bypassed.

```sh
npm run rag:index -- --mode dry-run
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin LANG=C services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-07-preflight.py
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin LANG=C services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-07-start-existing.py
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin LANG=C services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-07-publish-once.py
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin LANG=C services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-07-verify-publication.py
```

The start-existing command belonged to the preceding stopped-target preflight;
it was not repeated during publication. Preflight was repeated after the owner's
privacy confirmation. The publication command ran once; verification ran once.

Private evidence directory: `/private/tmp/digital-twin-m1-07-d97-62sdoir6`, owner-only
0700 with 0600 files. It retains the dry-run, source-code bindings in the issued
capability, owner attestation, publication outcome, provider metadata, revocation,
key-removal confirmation, read-only verification and original D96 document copies.
Earlier preflight outcomes are retained separately outside Git. Temporary operator
scripts also remain outside Git; no binary/browser/raw provider evidence is committed.

## Acceptance proposal and Git boundary

Final documentation checks: `git diff --check` and installed Prettier checks on
the setup guide/new report passed. A byte-hash comparison confirmed the D96 report
is unchanged; content comparisons confirmed its original setup-guide body and plan
checkpoint remain preserved. Git shows no staged paths and only the two modified
documentation files plus the two untracked D96/D97 reports. No application test
suite was rerun because repository implementation bytes did not change; accepted
D94/D95 tests are historical evidence, not newly claimed results.

D94 already proves real PostgreSQL idempotence, revision coexistence, immutable
published evidence, failure rollback, durable revocation and previous-ready
preservation using synthetic fixtures. That accepted suite was not repeated, and
no deliberate failure was injected into the first real corpus. D97 supplies the
remaining authorized real-content/provider/publication/queryability evidence.

**Proposed final acceptance:** review this report with D94–D96 and accept M1-07.
No additional paid request or publication is required by the current task evidence.
M1-07 stays **In progress** until final owner review; MVP/V1 checklists stay pending.
Hosted Supabase compatibility, retrieval RPC/runtime, evaluation and deployment
belong to later authorized tasks and are not claimed here.

Preserved the D96 report unchanged and retained the original D96 additions in the
plan/setup guide, with this newer checkpoint added ahead of historical state.
Documentation updates only: `IMPLEMENTATION_PLAN.md`, `docs/indexing-setup.md`, and
this report. The pre-existing untracked D96 report remains untracked. No application,
content, migrations, locks, runtime or infrastructure configuration changed.
Final HEAD remains `79cc83c972dd7610bac32fddba01c51be68da54a`; no staging, commit,
push or deployment is authorized or performed.
