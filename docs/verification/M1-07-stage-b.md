# M1-07 — Offline publication-permission preparation, Stage B

October 22, 2026. **Stage B implemented offline under D79; M1-07 In progress.**
Owner accepts Stage A under D78 and authorizes one additive migration, synthetic
SQL acceptance definitions and a bounded separately authorized Stage C harness.
This report contains no real migration, SQL, PostgreSQL, Docker or provider results.

## Mandatory Stage A review and tooling checkpoint

Initial Git: `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`, two modified
tracked and twelve untracked Stage A paths, nothing staged. All 14 paths match the
accepted inventory below. A content-only SHA-256 baseline was stored outside Git
before changes; Stage A source/schema/fixture/CLI/report bytes remain unchanged.
Only its plan and operator guide receive authorized Stage B documentation updates.
D78 and historical M1-05/M1-06 evidence remain intact.

Reviewed AGENTS.md, relevant specification scope/Sections 8–9/16/18, plan/task and
decision register, Stage A report/guide and all six new source modules, release
schema/fixture/tests, accepted storage/migrations, M1-06 final/B2/H5 records and
actual harness/authorization/ownership/recovery/network modules. No material Stage A
defect invalidating the database design was found. Strict required version/policy
fields and schema-level public/approved restrictions are included in the fresh full
regression run, unlike the narrower final follow-up in Stage A.

Stage A continues to use the existing canonical JSON v1 domain
`corpus-manifest-v1` for release identity and `release-chunk-v1` for descriptor
commitments. Membership/counts and group ordering are explicit; hashes/revisions
are not replaced. Fake provider cardinality/mapping/fingerprint revalidation,
immutable simulated rows/repeated ready resolution, default-deny CLI, current
manifest-only selection and independently synchronized revocation remain unchanged.

| Existing tool / official source                                                                                                                                                                                                                                                                                          | Recommendation, scope and risk                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [uv](https://github.com/astral-sh/uv) 0.12.3 / Python 3.14.5, existing Pydantic/pytest/jsonschema                                                                                                                                                                                                                        | Strongly recommended reuse, T07/T08 project scope; existing Astral MIT/Apache-2.0, PSF/MIT package licenses. Locked offline/no-sync execution, no dependency/asset installation or paid access.                |
| [PostgreSQL 17 RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html), [CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html), [ALTER FUNCTION](https://www.postgresql.org/docs/17/sql-alterfunction.html), [core SHA-256](https://www.postgresql.org/docs/17/functions-binarystring.html) | Strongly recommended official PGDG documentation for T09 semantics. Public read-only research, no database/account connection. Documentation supports design, not SQL execution success.                       |
| Existing restricted Docker/psql/pgvector harness                                                                                                                                                                                                                                                                         | Strongly recommended reuse of code/security boundaries only; the already approved pinned image/license/security limitations remain. No Docker discovery or execution; fresh Stage C H5 authority is mandatory. |
| Existing Node/npm, Vitest, TypeScript/ESLint/Prettier                                                                                                                                                                                                                                                                    | Strongly recommended T07/T08 regression reuse, same exact pins/permissions; D08 unchanged. No new formatter, SQL parser, SDK, driver, ORM, plugin or Skill.                                                    |

Catalog inspection found no relevant connected database service or indexing Skill.
React guidance is not applicable to these non-React changes. Existing tools suffice;
no new setup is recommended. No account access, provider expense or new hosting cost.

## Additive migration and privilege model

New file: `supabase/migrations/20261022000100_corpus_publication.sql`.
SHA-256: `2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41`.

Unchanged accepted migrations:

- 001: `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e`.
- 002: `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077`.

The single new migration adds five SELECT policies and one status UPDATE policy
for `digital_twin_publisher`, plus one controlled transition function. No data-model
table/index or upstream constraint changes. Existing indexer, visitor and runtime
policies/grants are not weakened. The legacy migration inventory test is explicitly
scoped to the original two files, preserving all its original five-table/no-function
assertions; a new test independently asserts the complete exact three-file inventory.

| Principal                                       | Rights after reviewed setup/migration                                                                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Publisher NOLOGIN group                         | Schema/type USAGE; SELECT on five tables; UPDATE only release `status`; explicit SELECT/transition RLS policies; owns only transition function                   |
| Offline indexer                                 | Existing immutable preparation/source-sync rights plus EXECUTE on transition function; still no direct release UPDATE or ready/failed INSERT                     |
| Runtime / anon / generic authenticated / PUBLIC | No transition EXECUTE or new corpus-table permissions                                                                                                            |
| Migration authority                             | Existing reviewed DDL authority; temporary SET-only publisher membership for ownership assignment, revoked immediately after migration before acceptance testing |
| Bootstrap authority                             | Provision fresh restricted roles/memberships in attested disposable DB; not used to prove successful publication                                                 |

Publisher is NOINHERIT/NOSUPERUSER/NOBYPASSRLS/NOCREATEDB/NOCREATEROLE/NOREPLICATION,
has no memberships in other roles and owns no corpus relation. FORCE RLS remains
enabled on all five tables. Table owner grants permissions/policies; publication
runs as the ordinary restricted function owner through those policies, not as a
table owner, administrator or service role.

The function owner must temporarily have schema CREATE for PostgreSQL ownership
transfer semantics. The migration grants/revokes that right in its transaction;
bootstrap authority grants the migrator's SET-only membership only after the original
208-case suite completes, immediately before migration 003, and revokes it afterward. No ongoing publisher CREATE or runtime/indexer membership is
allowed. Hosted schema/role/default ACL compatibility remains unverified.

## SECURITY DEFINER and state boundary

Exact signature:

```text
public.transition_corpus_release(text, text, jsonb, text) returns void
```

Arguments are explicit release ID, canonical manifest identity text, canonical
chunk identity string array and requested target. There is no arbitrary SQL,
relation name, credential, role name, search path or `validated=true` argument.

- Fixed `search_path=pg_catalog, pg_temp` and `row_security=on`; qualified application
  tables/types, core hash/JSON functions and pgvector dimension function.
- VOLATILE, PARALLEL UNSAFE; one explicit target-row FOR UPDATE lock, three-second
  lock timeout and one conditional UPDATE of only the target status.
- No dynamic SQL, provider call, privileged helper chain or session-variable trust.
- PUBLIC/anon/authenticated/runtime EXECUTE revoked transactionally; indexer gets
  EXECUTE without grant option. Publisher owns function without corpus ownership.
- Fixed input/state/readiness/lock/timeout/operation messages. SQLSTATE is retained;
  raw exception text, SQL parameters or document values are never interpolated.
- Statement/function failure rolls back promotion; caller rollback undoes successful
  promotion. The function does not commit source state or switch a deployment.

Only `indexing -> ready` and `indexing -> failed` are accepted. Existing ready/failed
rows reject every transition, including repeated identical calls, with state rejection.
Other/null requested states are invalid input. An unchanged ready release is resolved
by the existing application logic without invoking this operation or rewriting rows.

Failure may be recorded for an indexing release with zero, incomplete or complete
membership/vectors and with revoked/private sources. It still requires exact
release/manifest/fingerprint binding and an empty descriptor array. It cannot rewrite
manifest/evidence, remove a ready release or restore source approval.

## Readiness and Python/database boundary

`publication_contract.py` adds a pure handoff builder, not a connection/writer. It
revalidates the accepted release model and exact original chunk commitments. It
canonicalizes ordering without altering upstream hashes. The existing Stage A
indexer/CLI remain fake-only and are not wired to this new SQL operation.

Database checks before ready:

1. Supplied identity bytes hash to the target release ID using core SHA-256 and
   UTF-8; parsed domain/payload equals stored manifest; fingerprint agrees.
2. Required version/policy identities and fingerprint shapes; nonempty canonical
   source list; exact membership cardinality and one selected revision per source.
3. Current source rows equal public/approved expected registrations and paths.
4. Exact stored document source/locale/path/revision/raw/normalized/parser identities.
5. Exact selected-space chunk cardinality/keys, complete canonical chunk identity
   array, byte-hash descriptor commitments and full stored original chunk JSON.
6. Exact group descriptors/positions/order, no missing/extra/duplicated group members,
   matching tokenizer/preprocessing space and total source/document/chunk/group counts.
7. 1024 dimensions and existing vector/type/schema constraints; unchanged stored
   citation/provenance JSON and nonempty syntactically valid anchors.
8. Repeat current source eligibility in the final conditional status write.

SQL does not serialize canonical JSON from JSONB. Python must prove canonical
NFC/LF/key ordering, strict full schemas, hash/revision/context/input derivations,
current manifest/file snapshot, real rendered anchors/provenance pointers and provider
vector-to-chunk provenance. Editorial approval/privacy/truth/copyright are not database
facts. Exact byte commitments prevent handoff/storage disagreement without pretending
PostgreSQL can independently read/approve source files. Only trusted offline indexing
can call the function; it is not an untrusted public authoring interface.

Argument envelopes are bounded at 4 MiB manifest and 8 MiB chunk identity JSON.
Vectors from other revisions/spaces may coexist outside selected release scope.
No vector rewrite or general embedding cache is added.

The function locks the target release only; that needs no extra UPDATE grant on
sources or evidence. Separate snapshot/source synchronization is repeated before
handoff. File/database atomicity, competing writers/member insertion and concurrent
revocation coordination remain documented limitations for M2; no broader publication
lock/retry/resume/retention protocol or runtime retrieval has been implemented.

## Synthetic SQL acceptance and harness

`supabase/tests/publication_cases.py` defines **60 new SQL cases**, including **42
expected-error cases**, plus fixed setup, migration-failure, prior-ready checks and
durable revocation steps. It retains the original 208-case suite before applying
the new migration. These are prepared definitions, **zero SQL cases executed here**.

Coverage maps to valid ready/failed incomplete/complete calls; missing/extra membership;
missing unpublished chunk; wrong revision/fingerprint/count/group/descriptor data;
invalid/repeated status transitions; direct DML and evidence mutation denial; actual
restricted indexer invocation and visitor/runtime denial; function/catalog ownership,
grants, FORCE RLS and role escalation; hostile caller search path with shadow objects;
transaction rollback, failed migration rollback and prior ready preservation.

Missing-document RLS denial is intentionally 42501; the existing M1-06 composite-FK
case separately tests 23503. Damaged-vector fixtures target only an unpublished second
CV revision and leave compatible vectors present so membership INSERT succeeds and
readiness is reached; offline construction tests verify those preconditions. Temporary
fixture damage is restored. Revocation is also committed in its own step before a
failed readiness call and failure recording, then verified still revoked. No source
approval restoration is hidden in failure cleanup.

`publication_harness.py` inherits the accepted pinned image/local daemon/transport/
network-none/no-port/no-privilege/socket-escape safeguards. It adds exactly one fixed
migration, publisher setup/revocation and a fixed two-fresh-build suite. No SQL/file/
image/target override is exposed through CLI. Existing `Harness.sql` remains the
trusted fixed-suite internal API, not a new general SQL command or production writer.

Fresh authorization requires scope `M1-07-stage-c`, existing exact operations/image/
context/expiry/private-file/security/license acknowledgments, all three migration
hashes and eight fixed test-source hashes. All checks repeat before subprocesses.
Old M1-06 authorization remains bound to its two-file scope. Stage B creates no usable
execution permission; synthetic pytest permission fixtures are not owner authority.

Creation-intent receipts accept the two explicit execution scopes. Recovery now
requires matching execution/cleanup scope in addition to original exact identities,
nonce, hash, daemon/image, TTL, exclusive receipt and ownership checks. New
`M1-07-cleanup` retains cleanup-only behavior; old cleanup cannot adopt new receipts.
Normal cleanup still attests/stops/removes exact owned resources with no force/prune.
No daemon discovery, container lifecycle or SQL occurred during preparation/tests.

## Fresh offline verification

| Check actually performed                                           | Outcome                                                                                                                                               |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focused publication/cases/storage/harness/ownership/network pytest | **516 passed**, 28.44 s; includes 47 new Stage B tests, subset of full suite                                                                          |
| Full Python regression including final Stage A schema hardening    | **953 passed**, 402.26 s; includes 822 existing, 84 Stage A and 47 Stage B cases                                                                      |
| Full TypeScript Vitest                                             | **479 passed / 16 files**, 78.52 s                                                                                                                    |
| Typecheck / ESLint                                                 | Passed, zero lint warnings                                                                                                                            |
| CV/course/reviewed translations                                    | Passed: 17 sections, two approved sources/one course, all three locales                                                                               |
| Schema/hash/normalization/chunking/fingerprint parity              | Covered by full regression and final independent preservation check                                                                                   |
| Python syntax/tokenization/indentation/manual style                | Passed AST/tokenize/tabnanny for all Python files and final seven Stage B files; manual style review; no approved formatter installed                 |
| Dependency/lock preservation                                       | uv offline lock check passed, 36 packages; manifests/locks unchanged except previously accepted npm delegate script                                   |
| Prettier / whitespace / protected files                            | Passed repository-wide Prettier, whitespace, 28 protected HEAD paths, Stage A baseline, schema/fixture/hash/corpus parity and dependency graph checks |

Commands use existing approved tools, no synchronization/install:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv run --locked --offline --no-sync --project services/knowledge python -B -m pytest -c services/knowledge/pyproject.toml -q
fnm exec --using=22.23.3 npm test
fnm exec --using=22.23.3 npm run typecheck
fnm exec --using=22.23.3 npm run lint
fnm exec --using=22.23.3 npm run validate:cv
fnm exec --using=22.23.3 npm run validate:courses
fnm exec --using=22.23.3 npm run validate:translations
UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv lock --check --offline --project services/knowledge
fnm exec --using=22.23.3 npm run format:check
git diff --check
```

Focused pytest uses the same Python prefix and `test_publication.py`,
`test_database_cases.py`, `test_storage_contract.py`, `test_database_harness.py`,
`test_database_ownership.py`, `test_network_attestation.py`. Static SQL checks assert
security guardrails and case construction, not PostgreSQL parsing/behavior. Existing
socket denial and explicit process-discovery denial remain active; CLI refusal is
also exercised in an audit-hook subprocess denying sockets/subprocesses/os.system.
Tests use only synthetic permission/credential/sensitive-value fixtures.

Initial intermediate results are retained accurately: 305 focused checks passed;
two new recovery-test assertions used nonexistent fake-object attribute names and
were corrected (cleanup itself had succeeded); the broader first focused run then
found the old global two-migration inventory assumption. Scope correction preserves
its assertions and adds the new exact inventory guard. The 513-case rerun passed. A subsequent setup-order review found that granting
publisher membership before the unchanged legacy suite would violate its exact
migrator-membership assertion. The fixed grant now occurs after that suite and
immediately before migration 003; three ordering guards were added. Final focused
verification: 516 passed. The initial full run passed 950 tests before this correction;
the final full run includes all 953 cases. No legacy permission assertion was weakened.
No failing SQL/permission behavior was reclassified as successful live evidence.

## Remaining gates and limitations

**Prepared for separately authorized Stage C**, with all offline gates passed.
Real PostgreSQL must parse/apply/compile the migration and execute every restricted-role,
policy, ownership, search-path, shape, transition and rollback case on two fresh owned
builds. Static inspection, mocked cleanup and public documentation prove none of that.
Fresh H5 owner authorization must bind current bytes and accept existing image-security,
Docker license/resource and standalone-Supabase-parity limitations. Re-attest real daemon,
cached image, ownership/network/credential state before any operation. Expired M1-06
authorization cannot be reused. Stop on setup, SQLSTATE, privilege or isolation mismatch.

Hosted Supabase project/credentials/role ownership/default ACL/extension/auth/PostgREST/
pooler compatibility remains separately unverified; no hosted connection is needed now.
Stage C uses synthetic sources/vectors only and grants no real corpus publication.

Stage D still needs explicit real-corpus snapshot/data-processing/retention/training
acceptance, actual account quota/pricing/expense/request limits, approved database
target and real publication authority. M1-05's synthetic permission is spent and does
not authorize this corpus. No M1-08/M1-09/M2, CI/deployment or integrated release claim.

## Exact working tree and preservation

Branch `main`; HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`. M1-07 In progress.
No staging/commit/push/deployment. Complete pending inventory: **23 paths**.

Tracked modified paths (5):

```text
IMPLEMENTATION_PLAN.md
package.json
services/knowledge/src/knowledge/database_harness.py
services/knowledge/src/knowledge/database_ownership.py
services/knowledge/tests/test_storage_contract.py
```

Untracked paths (18):

```text
contracts/corpus-release.schema.json
docs/indexing-setup.md
docs/verification/M1-07-stage-a.md
docs/verification/M1-07-stage-b.md
scripts/rag-index.mjs
services/knowledge/src/knowledge/corpus_preparation.py
services/knowledge/src/knowledge/corpus_store.py
services/knowledge/src/knowledge/fake_embeddings.py
services/knowledge/src/knowledge/index_cli.py
services/knowledge/src/knowledge/indexer.py
services/knowledge/src/knowledge/publication_contract.py
services/knowledge/src/knowledge/publication_harness.py
services/knowledge/src/knowledge/releases.py
services/knowledge/tests/test_indexer.py
services/knowledge/tests/test_publication.py
supabase/migrations/20261022000100_corpus_publication.sql
supabase/tests/publication_cases.py
tests/fixtures/releases/manifest-v1.json
```

Stage B adds six new files and changes three existing tracked implementation/test
files plus plan/operator documentation. Stage A's remaining twelve pending paths
are byte-preserved. Canonical CV/course/translations/manifest, upstream hash code,
approved embedding fingerprint, both accepted migrations, dependencies/locks,
specification, historical acceptance reports and aggregate release checklists remain
unchanged. D78 is unchanged. D08 preserves its exact five development-only findings
and **November 19, 2026 or M1-17, whichever comes first** reassessment deadline.
No secret, private authorization, real vectors, binary evidence or raw logs retained.
