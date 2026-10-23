# Secure retrieval RPC (M1-08)

The additive migration is
`supabase/migrations/20261023000100_secure_retrieval.sql`. D101 passed **92/92 real
SQL acceptance cases**, including rollback and temporary-role cleanup. D102 reused
that accepted Phase A, validated a complete private backup, applied the migration
to the retained local database and verified exact read-only retrieval, security
and unchanged corpus hashes. **M1-08 Completed**; see
[D102 acceptance evidence](verification/M1-08-D102.md).

## Interface

```sql
public.retrieve_chunks(
  query_embedding extensions.vector,
  corpus_release_id text,
  embedding_fingerprint text,
  match_count integer,
  filters jsonb default '{}'::jsonb
)
```

Specification Section 9 defines these required inputs and security predicates.
It does not prescribe a function name, concrete result record, distance operator,
filter keys, numeric cap or SQLSTATEs. This migration supplies those bounded SQL
details while preserving the existing publication/storage contracts. Exact L2
distance follows the accepted M1-07 stored-vector smoke and existing
`publication_integration.py` lookup. No alternate retrieval pipeline, approximate index,
similarity threshold, locale filter or new embedding fingerprint is introduced.

Inputs:

- Non-null 1024-dimensional finite vector. PostgreSQL function argument typmods
  are insufficient to validate dimensions; the body checks `vector_dims` and
  `vector_norm`. pgvector rejects non-finite elements during conversion. Zero
  vectors are valid for L2 distance.
- Non-null release ID and fingerprint, each exactly 64 lowercase hexadecimal
  characters. A missing/non-ready release or incompatible fingerprint raises the
  same safe `55000` error, without returning rows.
- Required integer `match_count` from **1 through 20**. Normal runtime selection
  can use the specification's approximately 5–8 chunks. Invalid values are rejected,
  never silently expanded or interpreted as an unlimited query.
- Optional object `filters`, accepting only `source_id` (a stable slug of at most
  128 characters) and `evidence_kind` (one existing chunk evidence category).
  Both constrain the same result with AND. Unknown keys, nulls, arrays, non-string
  values and invalid values raise `22023`; an absent matching source yields no rows.
  Omission means `{}`; explicit SQL NULL and JSON null are rejected.

Body validation errors use `22023`, `retrieval rejected: input`. Ineligible
release errors use `55000`, `retrieval rejected: release`. Native vector conversion
and PostgreSQL type-conversion failures happen before function entry. Permission
denials use PostgreSQL's native `42501`. No query values are interpolated into
custom error messages. The later runtime must map errors to safe public messages.

The result is a set of records:

| Field                                         | SQL type           | Meaning                                                                                                         |
| --------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------- |
| `chunk_version_id`                            | `uuid`             | Existing `document_chunks.id`, the version-specific citation ID                                                 |
| `document_id`                                 | `uuid`             | Immutable document revision row                                                                                 |
| `source_id`                                   | `text`             | Manifest source identity                                                                                        |
| `release_id`                                  | `text`             | Requested ready release                                                                                         |
| `fingerprint`                                 | `text`             | Matching release/chunk vector space                                                                             |
| `document_revision`                           | `text`             | Existing document revision digest                                                                               |
| `chunk_key`, `content`                        | `text`             | Stable semantic key and exact stored text                                                                       |
| `source_locale`, `source_path`, `source_type` | `text`             | Original source identity, language and kind                                                                     |
| `section_id`, `evidence_kind`                 | `text`             | Existing section/module anchor identity and evidence category                                                   |
| `metadata`                                    | `jsonb`            | Unmodified stored `chunk` and `context_group`, including citation, provenance, attribution, hashes and ordering |
| `distance`                                    | `double precision` | Exact Euclidean distance; lower ranks first, not a truth probability                                            |

Ordering is distance, source ID under `COLLATE "C"`, stable chunk key under
`COLLATE "C"`, then version UUID. The limit applies after every authorization and
server filter. Results preserve original source languages; UI locale never
restricts retrieval. All pgvector function/operator references are qualified in
`extensions`, including `OPERATOR(extensions.<->)`.

## Authorization and current approval

Only `digital_twin_runtime` receives RPC EXECUTE. `PUBLIC`, `anon`, `authenticated`
and `digital_twin_indexer` do not receive it. The existing trusted definer owner
and administrative authority retain PostgreSQL ownership/administration powers;
this is not an exclusion boundary against the database administrator.

The `SECURITY DEFINER`, `STABLE` function belongs to the existing restricted
`digital_twin_publisher`: NOLOGIN, NOINHERIT, no superuser/BYPASSRLS, no membership
in other roles. It reuses that role's existing five SELECT policies and privileges.
Its existing status-only publication UPDATE privilege is unchanged; this function
contains no write and is declared STABLE. No new elevated role, table grants,
role memberships, policies or RLS bypass are introduced. FORCE RLS remains enabled
on all five tables. The search path is `pg_catalog, pg_temp`, RLS is enabled,
and every application relation and extension operator is schema-qualified.

The return query joins ready release → exact membership → document revision →
current source → chunks in the release's fingerprint. Source identity and path
must match. Current `sources.visibility = public` and `sources.status = approved`
are mandatory even for retained releases; stored chunk approval flags also remain
required. The existing document contract has no independent mutable approval
field. Approval comes only from the synchronized manifest-backed `sources` row.
The RPC does not read YAML at request time: operational revocation must first be
committed through the existing trusted source synchronization path. A statement
sees its PostgreSQL snapshot; later statements observe committed revocations.

The runtime gets schema/type USAGE and RPC EXECUTE only. It receives no direct
table reads/writes, publication capability, role elevation or service-role secret.
Its server credential must be a separately provisioned restricted login able to
SET ROLE only to `digital_twin_runtime`, with no owner/indexer/publisher membership,
superuser or BYPASSRLS. No runtime login or credential is provisioned by this task.
The server must pin release/fingerprint and choose filters/count independently of
visitor input; the database credential must stay server-side. This database role
does not itself bind a credential to one deployment release. That configuration
boundary is M1-09; it is not implemented here.

## Migration and accepted integration

After D101's backup failure, D102 separately authorized the corrected private
PGPASSFILE handoff and one fresh Phase B. It completed successfully and applied
only the new migration. The accepted three migrations, original persistent
receipt/foundation comment, real content, providers and Docker architecture remain
unchanged. A separate private `corpus-admin/m1-08-retrieval-receipt.json` records
migration four, its function-definition hash, verified backup and unchanged corpus
hashes. Existing foundation attestation remains scoped to the original three
migrations; runtime provisioning/configuration remains M1-09.

D101 used the existing PostgreSQL 17/pgvector 0.8.7 environment and restricted
login harness, applying the accepted three migrations unchanged and then the new
migration with the existing exception-safe temporary SET-only publisher membership
mechanism. Membership absence was verified after injected failure and success.
No permanent membership is granted by SQL.
The migration's CREATE schema grant used for ownership assignment is revoked
within its transaction, following the accepted publisher migration pattern.

`supabase/tests/retrieval_cases.py` exposes `verify(harness)` for an already
authorized, migrated, empty disposable database, using existing synthetic source
fixtures and real publication transitions for two ready releases. It refuses
incomplete migration receipts or nonempty tables before seeding. It has no CLI,
target discovery, connection, lifecycle or automatic execution. The existing
M1-06/M1-07 capabilities cannot execute a fourth migration. The new
`retrieval_integration.py` handoff supplies a mandatory M1-08 scope with source,
test, four-migration and protected-receipt hashes and expiry checks. It reuses the
existing local profile, with an inventory hook whose historical default behavior
is unchanged. `retrieval_inventory.py` checks exact protected resources using
supported positive queries and client-side comparison. Existing cleanup guards
remain unchanged; D101 removed only its own disposable resources.

D101's completed real execution includes the new access matrix, source revocation after
ready publication in both retained releases, indexing/failed/mismatched release
errors, stored wrong-space rows, distinct version citation IDs, exact metadata,
limits/dimensions/vector parser errors, exact distance/ranking and hostile caller
search path. Injected failure verified migration rollback and membership removal.
All 92 prepared SQL cases passed, alongside focused offline regressions. D102
accepted Phase A without repeating it. The private complete backup passed native
exit/list/full-decode/count/checksum checks; no full database restore was performed.
The persistent migration and eight-result read-only RPC verification passed;
all five corpus table hashes, binary vectors, release/fingerprint and existing
security hashes matched before/after. The temporary password file was removed,
migration membership was revoked and execution authorization was retired.
Existing M1-06/M1-07 full live acceptance was not repeated. Hosted Supabase/
PostgREST parity requires separate authorization; no hosted result is claimed.

| Caller                        | RPC expected                                | Direct tables / publication expected | Current evidence                                            |
| ----------------------------- | ------------------------------------------- | ------------------------------------ | ----------------------------------------------------------- |
| Runtime restricted login/role | Approved ready members only                 | Denied                               | D101 actual restricted-login SQL cases passed               |
| Anonymous / authenticated     | Denied                                      | Denied                               | D101 actual restricted-login SQL cases passed               |
| Indexer                       | Denied                                      | Existing controlled indexing rights  | D101 actual restricted-login RPC denial passed              |
| Table-owner migration role    | Denied RPC (definer has separate ownership) | Existing migration authority         | D101 actual role-context RPC denial passed                  |
| Publisher / administrator     | Trusted ownership authority                 | Existing controlled rights           | D101 actual disposable-target definer/catalog checks passed |

See [D99 offline verification](verification/M1-08.md), [D101 actual SQL acceptance](verification/M1-08-D101.md)
and [D102 persistent completion](verification/M1-08-D102.md) for actual commands,
results, backup location policy, credential contract and explicit limitations.
