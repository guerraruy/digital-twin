# M1-08 — Bounded integration stopped in preflight (D100)

**Final state:** M1-08 completed under [D102](M1-08-D102.md), reusing accepted D101
Phase A and a successful fresh Phase B. Historical D100/D101 failures below remain
preserved; they are not rewritten as successful attempts.

**Later evidence (D101):** The exact negative-label defect was reproduced and
corrected. All 92 synthetic SQL cases passed with rollback and cleanup. Persistent
backup authentication then failed before migration; execution stopped. See the
[D101 actual results](M1-08-D101.md). The D100 record below remains historical.

October 23, 2026. **M1-08 remains In progress.** The owner accepted D99 offline
implementation and authorized one bounded synthetic execution, followed only on
complete success by a backup, persistent migration and read-only corpus retrieval.
The attempt stopped at its first mandatory preflight failure. No SQL was executed;
no disposable resources were created; Phase B was not entered.

## Authorization and existing tooling

Read AGENTS, the implementation plan, specification Section 9, D99 verification,
RPC contract, existing local/persistent harnesses, membership/ownership guards and
the prepared retrieval cases. The session tool and Skill inventory was inspected.
D99's tooling assessment remains applicable: existing approved Docker Desktop,
cached PostgreSQL 17/pgvector 0.8.7 profile, Python 3.14.5/Psycopg, pytest, Git/rg
and project Prettier suffice. No new installation, account, plugin, Skill,
dependency, provider or infrastructure redesign was proposed or activated.

The existing disposable harness rejects any resource carrying the project label,
including the retained persistent corpus introduced after that harness. A temporary
read-only handoff was prepared outside Git to verify the exact retained identities
and test a narrowly scoped inventory exclusion before any lifecycle operation.
No existing harness guard or repository implementation was modified.

## Actual execution and failure

Commands actually executed:

```sh
services/knowledge/.venv/bin/python -m pytest services/knowledge/tests/test_retrieval.py services/knowledge/tests/test_publication.py services/knowledge/tests/test_database_cases.py -q
env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin LANG=C services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-08-preflight.py
```

The focused offline regression passed: **200 passed in 29.38 s**. The preflight
received native sandbox permission, ran once and exited **1** with an
`AssertionError: Docker metadata command failed` at handoff line 37, raised by
the command helper at line 14. No correction or execution retry followed.

The failing inventory call used this argument pattern, for one of the fixed
container/network/volume inventory kinds:

```text
<kind> ls [--all for container]
  --filter label=digital-twin.project
  --filter label!=digital-twin.project=digital-twin-corpus
  --format <fixed ID/name formatter>
```

The handoff checked only the Docker return code and did not retain stderr or the
current loop kind. Therefore the precise underlying Docker diagnostic is **not
available**. The negative-label filter is the immediate suspect, not a verified
root cause; no daemon, image, SQL, RLS or RPC defect is established by this failure.
This diagnostic omission belongs to the temporary handoff, not the accepted SQL.
The failing command was not repeated to recover its diagnostic because the owner
required stopping on the first mandatory failure.

The traceback establishes that preceding read-only checks completed: receipt/hash,
fixed persistent container identity, Docker context/endpoint/daemon, cached image,
container/network/volume identity and creation timestamps, sole volume consumer,
and initial resource inventory. The final success summary was never written, so
no complete preflight, fresh database-version check or final inventory comparison
is claimed. All handoff Docker calls were inspect/list operations. It has no SQL,
resource creation/start/stop/removal or backup operation.

## Phase results and preservation

| Work                                             | Passed              | Failed | Not reached           | Evidence                                  |
| ------------------------------------------------ | ------------------- | ------ | --------------------- | ----------------------------------------- |
| Mandatory preflight                              | Partial checks only | 1      | Final success summary | Docker inventory command returned nonzero |
| Phase A: prepared SQL cases                      | 0                   | 0      | **92**                | No database connection or SQL execution   |
| Phase A: migration rollback / membership cleanup | 0                   | 0      | Required checks       | No migration or role grant attempted      |
| Phase B: backup, migration and retrieval         | 0                   | 0      | Entire phase          | Conditional gate never opened             |

No cases were intentionally skipped; all 92 were **not reached**, not passed.
No disposable resource was created, so there was no owned disposable cleanup to
perform. No persistent database connection, backup, migration, grant, receipt
update, revocation simulation, corpus write, provider request, embedding,
reindex/publication or unrelated Docker resource mutation occurred. Persistent
data preservation follows from absence of any database access; no fresh SQL
before/after data digest is claimed.

## Evidence, checks and next requirement

Private evidence directory:
`/private/tmp/digital-twin-m1-08-d100-4auaawra` (0700). A concise 0600 failure
record retains the executed handoff hash, failed stage, exit/traceback category,
case counts and stop decision. The temporary handoff remains outside Git,
unchanged after failure. No credentials, vector values, raw content or Docker
stderr were copied into repository evidence.

Final installed Prettier and `git diff --check` checks passed. The accepted SQL
migrations, D99 implementation/tests, dependencies, specification and content
remain unchanged from the beginning of this attempt. Historical D99 evidence is
preserved; this report and a pointer ahead of it distinguish the failed attempt
from the successful offline preparation.

The remaining blocker is a corrected, diagnostically complete bounded inventory
handoff, validated before a newly authorized execution. It must preserve the
retained exact identities while supporting the existing disposable profile,
without weakening isolation/cleanup. All 92 real SQL cases, migration rollback and
temporary-role cleanup remain unverified. Phase B still requires its original
fresh identity/permission/migration checks, verified restricted backup, application
of only migration four, RPC checks and unchanged-corpus read-back.

HEAD remains `befed0a4b66627edb0befaf12cfcc161a4046f84`. Nothing staged, committed,
pushed or deployed. Final worktree: two modified tracked files and six untracked
files, including the pre-existing D99 implementation and this additional report.
M1-09 remains Not started; integrated MVP/V1 acceptance checklists remain pending.
