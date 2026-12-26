# Hosted MVP release and operations

The [public MVP](https://ruyguerra.dev) is live. The owner promoted
`dpl_2wpiG2XkULhvPkjFjLtc2ijHHrA4`, staged from artifact `15640369923`,
on December 2, 2026. Cloudflare serves DNS for the apex and Vercel serves
HTTPS traffic directly. The generated deployment and project URLs require
authentication. The corrected chat-disabled fallback
`dpl_BwmDnZbSo9Zn4H2WZq3KZW1x7Tey` remains READY, protected and unaliased.
See the [public verification record](verification/M1-19.md#public-release-verification-and-owner-acceptance)
for the checks, known gaps and owner acceptance.

Use the [owner guide](owner-guide.md) for routine maintenance, credential
renewal and recovery decisions.

### Chat request capacity

The released server derives the input limit from the ceiling of 4,096 counted
tokens, including schema overhead, and the approved spending envelope. It
retrieves up to eight candidates and packs up to four complete chunks. The
serialized generation body has a 12,288-byte planning target. The prepared
request has a separate 16,384-byte safety guard. On confirmed token overflow,
the shared 20-second request deadline permits one smaller official count.
Generation runs at most once using the exact body that passed counting.

At the approved rates, 4,096 Gemini input tokens, 1,024 Gemini output and
thinking tokens, and the conservative 120,000-token Voyage query allowance
total US$0.018189 after rounding. Keep the US$0.02 reservation and US$5
calendar-month limit. The protected runtime check requires the inherited limits
to use defaults. See the [focused verification](verification/adaptive-rag-context-capacity.md).

## Routine publication (M2-13)

For an ordinary CV, course or curated project edit, the owner requests the
change, reviews the exact private handoff and says **“I approve this revision.
Publish it.”** The
handoff combines the localized pages, diff, three CV PDFs when applicable,
candidate ID and publication-review digest. It shows the ready baseline and
expected corpus, incremental reuse, maximum Voyage requests and tokens,
conservative estimated cost, preserved chat mode, prior eligible deployment,
and any remaining operator action.

### Technical corrections

Integrate the implementation through a protected PR and its mandatory CI.
From a clean checkout at the exact protected `main` revision, use a fresh
owner-only review directory and the same owner profile and current recovery
archive as for editorial publication.

```sh
"$RAG_PY" -B scripts/publish-content.py review "$REVIEW_DIR" --technical \
  --profile "$OWNER_PROFILE" --previous-archive "$PREVIOUS_ARCHIVE"
```

Present the exact revision and its tested preview or behavior, candidate ID,
review digest, and verified continuity. Technical review requires the deployed
editorial and corpus inputs, approved PDF bytes and current chat settings.
The review checks the retained deployment and indexes zero documents. The
indexing ceiling is zero requests, zero tokens and US$0.00.

For a separately authorized provider change only, append
`--chat-profile openai` (Terra medium, Standard) or `--chat-profile gemini`
(Gemini minimal) to the technical **review**. The baseline may already be
the deployed Git SHA only when the provider changes. Omission retains the
deployed provider. A print-affecting revision still requires the ordinary
editorial and PDF checks before this path becomes eligible.

Check [provider operations](chat-provider.md) and review the exact localized
notices, data processing and price policy with the owner. For either switch,
the coordinator also requires a distinct private `privacyReview` decision
with the same candidate ID and evidence of the form
`privacy-reviewed-by-owner | <actual owner reference> | publication-review-sha256:<review digest>`.
Never use this marker without the owner's explicit human privacy review.
The protected handoff carries the decision hash. The existing PR, validation,
staging, artifact, credential, rollback and cutover checks remain mandatory.
Editorial changes alone cannot switch providers.

Bind the owner's exact approval to `technicalApproval` and
`releaseAuthorization` in the private `decision.json` using the candidate ID
and review digest as described below. Run the existing `publish` command with
the same directory and profile. Its handoff-only protected PR retains the
original editorial approval and admission receipt. Staging and promotion
recheck the exact application tree, corpus pin, PDFs, current authority and
eligible recovery deployment. A changed baseline requires a fresh review.

CI reuses verified PDFs for screen-only theme changes. Shared print inputs,
changes that reach print styles or the provider's page structure, and unknown
comparison bases still take the renderer verification path. The technical
publication command requires verified reuse of the approved PDF set.

### Editorial changes

A project handoff includes the full technical knowledge, localized page
previews and exact media inventory. The estimate checks that the target
supports the separately authorized M3 database migration before the owner
decides. Portfolio-only edits retain the verified CV PDFs. If project
withdrawal affects a CV entry, the replacement is eligible only after the
affected CV and PDF surfaces satisfy the existing withdrawal checks.

For changes that belong in the same release, combine their exact private
reviews in the reviewed checkout. Use absolute paths to the existing review
directories. The selector checks each baseline and presentation, combines only
the selected manifest entries, and records the exact final PDF manifest. The
component decision files stay untouched. Review and approve the combined ID.

```sh
node --experimental-strip-types scripts/select-publication.ts combine \
  "$PROJECT_REVIEW_DIR" "$CV_REVIEW_DIR"
```

Run this from the reviewed checkout at protected `main`, using the existing
pinned Python 3.14.5 environment with the installed `knowledge` package pointing
to that checkout. Keep the approved Node modules, pinned local tokenizer and
PDF inspection environment available. Use canonical absolute paths to owner-only
directories. The profile contains the existing hosted database receipt, CA and
scoped writer passfile. The previous archive must be the receipt-bound M2
deployment currently serving the apex. Store the profile on durable owner
storage because new archives are retained under `release-archives/` there.

```sh
"$RAG_PY" -B scripts/publish-content.py review "$REVIEW_DIR" \
  --profile "$OWNER_PROFILE" --previous-archive "$PREVIOUS_ARCHIVE"
```

Select the existing recovery archive once with `--previous-archive`. After a
verified publication, the coordinator records the new archive for subsequent
reviews. A continuation uses the archive bound to its original review.

If the exact approved vector profile changes, add
`--allow-fingerprint-transition` to `review`. The report records both
fingerprints, the previous ready release and the estimated cost. The plan
reuses no vectors from the incompatible space. If the exact target is already
ready and fully verified it can be reused. Otherwise the bounded workload
includes every target group. Existing ready corpora and deployment pins remain
intact, and the next ordinary review can reuse vectors in the new space.
The `publish` command derives scope from the approved report.

Routine M2-13 review uses the accepted free-trial pacing by default.
It preserves each ordered context group, caps a batch at 5,200 locally counted
input tokens, uses a 30-second transport timeout, and waits at least 65 seconds
after a response. Each possible submission reserves 10,000 billable tokens.
When the exact plan has one or two batches, it reserves one optional retry
within three attempts and 30,000 reserved tokens. The review binds every
payload digest, the pacing and the complete reservation. The retry can repeat
the same batch only after a confirmed HTTP 429 rate-limit response. It respects
a bounded numeric `Retry-After` delay. Quota errors, unresolved transport
outcomes and unexpected usage stop the operation. Read back the attempted
admission before permitting a new attempt and retain the original conservative
reservation for uncertain charges. Standalone M2-02 admission retains its
single-attempt behavior.

The first M3 transition changes the hashed inputs for the approved adapter.
The project parser and schema changed `chunking.py`, and project evidence
changed `chunker.py` and `chunk_models.py`. Those digests contribute to the
preprocessing fingerprint even when the approved Python 3.14.5 interpreter
and tokenizer are unchanged. Python 3.14.10 produces another fingerprint
because the interpreter version is also an input. Use 3.14.5 for admission.

The review selects the exact snapshot in a private checkout, reads the scoped
store and records `publication-review.json`. Its owner-dispatched inspection
records only release evidence from read-only Vercel operations. Use an existing
permitted owner GitHub identity with the equivalent of repository Contents write,
Pull requests write and Actions write. Supply `GH_TOKEN`, `SUPABASE_URL`,
`SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_RUNTIME_TOKEN` through the authorized
owner environment. Keep them out of shell history, chat, Git and the review folder.
Keep `VERCEL_TOKEN` in the protected `mvp-release` environment for inspection,
staging and cutover. The database writer and its target receipt stay owner-local.
Use the same profile when admitting or withdrawing through the standalone
operator commands. Set up access once through the existing credential mechanisms
and maintain it under the normal renewal policy. The profile and environment
grant no authority to broaden scopes or transfer credentials.

When the reviewed workload needs Voyage, the owner profile also needs the
existing `voyage.key` and a private `voyage-readiness.json` with
`model: "voyage-context-4"`, `nanodollars_per_token: 120`,
`valid_until` (ISO timestamp) and `terms_quota_and_price_evidence` (a concise
reference to current, account-specific checks). Use the existing decision on
provider processing and the approved account. The estimate uses its bounded
billable-token ceiling at the reviewed rate. Keep contractual, privacy and
audience findings open. A zero-request plan needs neither provider file.

After the owner approves, update both existing decision entries in the private
`decision.json`. Set each `candidateId` to the reviewed ID and each `evidence`
to the actual approval message reference followed by
` | publication-review-sha256:<review digest>`. One message can supply both
references. Keep the text private. Run the same command with `publish` instead
of `review`. Approved publication covers the bounded provider work, guarded
admission, release-safe Git branch and PR, protected merge, exact main dispatch,
staging and eligible cutover. Generated commit and deployment IDs are verified
against the handoff automatically.

The coordinator retains the ready admission, protected build and staging
receipts, prebuilt archive and three packaged PDF files. It checks the current
apex and the previous eligible recovery target before routing. The fresh
withdrawal check and the existing archive eligibility gate precede promotion.
Public read-back checks the exact deployment, localized pages, citation
anchors, actual PDF digests and private route denial. It makes no chat request.

**Automatic cutover.** Immediately after staged artifact and withdrawal checks,
the coordinator dispatches `promote` using the existing protected environment.
The short-lived dispatch binds the reviewed candidate, exact main revision,
successful staging attempt, staging and release evidence, previous deployment,
and eligible authority. The runner rechecks the old and new eligible corpora
using the restricted RPC and verifies the unchanged staging and protection
settings before requesting promotion of the exact production deployment. The
workflow rejects expired write authorization and reruns of a promotion job.

If Vercel flips automatic domain assignment from false to true, the protected
runner can restore that field alone. It first verifies Vercel's successful
promotion status for the exact authorized deployment and the expected previous
deployment. The apex and Vercel production target must agree, and the
other release-relevant configuration matches the protected staging baseline.
It reads back project settings, routing and generated-host protection. The
owner-local coordinator then verifies the live pages and PDFs. The protected
token supported inspection and staging in M2-12. Verify its promotion permission
and any required project-update permission during the next genuine approved
publication. There is no separate per-release dashboard step when those
capabilities work. An actual platform reviewer gate, if added, still applies.
[Vercel promotion](https://vercel.com/docs/rest-api/projects/point-production-traffic-to-a-given-deployment) ·
[Project update](https://vercel.com/docs/rest-api/projects/update-an-existing-project) ·
[Reported API behavior](https://github.com/vercel/vercel/issues/15095)

**Continuation.** Keep the original review directory and run the same
`publish` command after an interruption. It reuses the admitted corpus and
verified staged archive. It observes the original cutover run or uses protected
read-only reconciliation after failure. The original promotion request and a
failed settings repair are never blindly replayed. An unresolved attempt retains
`routine-cutover.json` in the owner profile. Before clearing it in recovery,
resolve the exact Actions attempt and Vercel outcome, including any queued
provider operation, and verify that the current deployment and settings are
eligible. A confirmed terminal permission failure, a flag that remains changed,
or ambiguous routing needs operator intervention. A live authorization also
fences writer work if the owner-local process is interrupted. For urgent
withdrawal, stop the pending cutover and coordinate the exact Vercel state
through the existing urgent procedure. The writer can revoke after the short
authorization expires.

Withdrawals, changed reviewed material, exceeded bounds and drift in protected
main, permissions or publication authority stop the affected operation. Use the
existing procedures below for operator recovery, protected-only rehearsal or
explicit withdrawal. Where tool or credential custody requires owner execution,
run the same command in the existing authorized owner-local environment.

### First M3 project release prerequisites

The implementation PR uses ordinary validation. It does not change the
production database, current Vercel deployment or corpus pin. Before any
project release, request separate authorization for the migration and its
compatibility read-back.

1. **Capture the baseline read-only.** Use the accepted owner profile to
   attest the exact hosted target. Record the deployed Git revision, corpus
   ID, embedding fingerprint, PDF manifest, current routing and receipt-bound
   rollback archive. Confirm that the current artifact and the intended
   rollback artifact are eligible against current authority. Confirm the
   earlier migrations, constraint names, publisher ownership, RPC grants and
   RLS policies. Establish successful restricted retrieval on both retained
   corpus pins using the existing release read-back and a deterministic vector.
   The query requires neither an embedding request nor a model response.
2. **Apply one forward migration after authorization.** Use the existing
   owner-controlled migration connection, with the privileges to alter the
   tables as `digital_twin_owner` and replace the RPC owned by
   `digital_twin_publisher`. Execute only
   [`20261207000100_curated_projects.sql`](../supabase/migrations/20261207000100_curated_projects.sql)
   from the exact merged revision, with stop-on-error and bounded lock and
   statement timeouts. Its transaction widens existing constraints and the
   closed RPC filter vocabulary. It does not rewrite corpus rows, rotate
   credentials or promote an artifact. On error, confirm rollback and
   investigate before retrying.
3. **Repeat the read-only compatibility checks.** Confirm the approved
   constraints and RPC filter, the original owner, grants and RLS, and
   equivalent restricted retrieval on the same retained pins. Confirm that
   neither documents nor current authority or routing changed. Keep the
   existing deployment and rollback artifacts. The additive schema can stay
   in place for an application rollback. Halt the first project release if
   any check differs. Recompute rollback eligibility before any later
   promotion or rollback.
4. **Start editorial work separately.** The first intended project is Digital
   Twin. The owner initiates it with a natural-language request authorizing
   the checkout, pinned revision and disclosure scope. `manage-projects`
   prepares the project and technical views privately. Before the owner's
   single exact publication decision, run the M2-13 store-backed assessment
   for that candidate. The new preprocessing fingerprint may require a
   broader first reindex. Use the actual workload and spending bound and
   retain both previous corpus pins. Keep live retrieval quality and the
   first automatic publication as separate evidence in that genuine workflow.

### Owner-local command for the authorized M3 migration

After the baseline checks above, use the existing owner-controlled PostgreSQL
service with verified TLS, a restricted local password file, and the previously
approved schema-owner and function-owner access. Set `M3_MIGRATION_SERVICE_FILE`
to the absolute service-file path and `M3_MIGRATION_SERVICE` to the existing
service name. The service uses `sslmode=verify-full`, the verified project CA,
and an owner-local `passfile` with mode 0600. Keep credentials out of the
command line, chat and repository.

```sh
M3_REVISION=517cd28d6d58d37ff8926e5f6693d487eaebd734
M3_SQL=supabase/migrations/20261207000100_curated_projects.sql
git diff --exit-code "$M3_REVISION" -- "$M3_SQL" &&
  PGSERVICEFILE="$M3_MIGRATION_SERVICE_FILE" PGSERVICE="$M3_MIGRATION_SERVICE" \
  psql --no-psqlrc --set ON_ERROR_STOP=1 \
    --command "set lock_timeout = '3s'" \
    --command "set statement_timeout = '30s'" --file "$M3_SQL"
```

Use the existing session pooler settings if needed, with the same target and
timeouts. Verify the migration outcomes on both retained pins before running
the combined publication review. Preserve the current production and rollback
receipts. If the migration errors, verify that its transaction rolled back
before resuming.

## Routine coordinated publishing (M2-10)

The following is the operator fallback and historical M2-10 path.
Stage A implements the workflow and rehearses it offline. Use the
[Stage B readiness checklist](verification/M2-10.md#stage-b-readiness) before
any hosted action. The M1 sections below retain the original launch evidence
and credential procedures. Their launch-specific dispatch options are retired.

1. Prepare and review one exact CV, course or project candidate in the private
   workspace. Record editorial approval and permission to publish in the
   existing decision file. One explicit owner message can authorize both
   decisions for the same candidate ID. Apply the reviewed source and manifest
   changes to the selected checkout. Validate all three reviewed CV bundles.
   Keep the private workspace and original decisions under owner control.
2. Run the existing owner-operated [admission review and bounded admission](indexing-setup.md#guarded-release-admission-m2-02).
   Use the scoped writer for that exact database. Capture the successful
   `admit` or `reconcile` JSON as `$PRIVATE_DIR/ready.json` with mode 0600.
   Use the local `prepare` output's `release` object for
   `content/generated/corpus-release.json`. Its release ID and fingerprint
   must match the ready result. An uncertain commit requires reconciliation
   before another attempt. Handle an explicit withdrawal independently of
   replacement preparation when necessary.
3. Produce the release-safe handoff from the repository root. This command
   uses the existing private receipts, rechecks exact source and presentation
   inputs, and exports approval hashes and ready identities. The output
   carries neither decision text nor review files. Replace the previous
   handoff in the proposed revision with the newly exported one.

   ```sh
   mkdir -p release
   "$RAG_PY" scripts/stage-mvp-release.py export \
     "$PRIVATE_DIR" "$PRIVATE_DIR/ready.json" release/publication.json
   ```

   Use a new destination file for the export. For a CV release with retained
   review files, carry forward the verified `candidate-pdfs/pdf-manifest.json`
   and its approved files. For an unchanged CV, use the manifest and exact
   bytes from the owner archive of the last verified release. Supply the set
   as `release/pdfs/pdf-manifest.json` with its named files adjacent, in the
   selected Git revision. This uses the existing GitHub checkout as transport
   for the exact PDF bytes the owner explicitly approved for publication,
   plus their matching manifest. Keep draft previews, private candidate PDFs,
   review workspaces, credentials and full release archives outside Git.
   When replacing the set, remove superseded files
   from the proposed handoff directory. Check the retained manifest digest
   against its release receipt before preparing the handoff. The builder checks
   each current input fingerprint, SHA-256, size, A4 structure, localized
   content, contact exclusions and pagination before reuse. Missing current
   files render from the exact selected inputs. Mismatching supplied bytes
   fail the job. Inspect rerendered print layout during protected review if
   equivalence to reviewed bytes cannot be established.

4. After authorization to make the revision available on protected `main`,
   dispatch **Actions → MVP validation → Run workflow → main** as the owner.
   Supply the exact main revision, candidate ID, current apex deployment ID,
   and expected chat state. Keep chat enabled for normal updates. Select
   disabled only with explicit owner authorization for that operation.
   The protected job checks current main, restricted Supabase read-back,
   existing apex routing, project protection and configuration, and the
   runtime pricing deadline. It verifies all PDFs, builds and checks the
   prebuilt package, then repeats the live read gates before uploading with
   `--prebuilt --prod --skip-domain`. Release pins and chat gates belong to
   the deployment. The existing project-level corpus pins, apex, DNS,
   provider secrets and Upstash ledger remain in place.
5. Download both run artifacts while available. Store `release.json`,
   `prebuilt.tar.gz`, `pdf-manifest.json` and `staging.json` together in the
   owner archive, with the exact source revision and PDF bytes. Verify all
   receipt digests and match Vercel deployment metadata to the staging record.
   Review the changed routes and expected chat state through authenticated
   staging. Verify anonymous denial and that the apex still resolves to the
   recorded previous deployment. Establish eligibility for that previous
   deployment too before relying on it for recovery. An unconfirmed upload
   requires checking Vercel for the recorded revision, receipt and artifact
   metadata before dispatching again.
6. Immediately before routing, recheck current project protection, aliases,
   exact deployment metadata, usable runtime and the
   [current withdrawal and retained-artifact gate](#withdrawal-and-retained-deployment-eligibility-m2-03).
   For the new candidate use `action: promote`. Rerun after any authority,
   artifact, configuration or routing change, and within the returned
   deadline. With owner authorization for cutover, promote that
   exact protected deployment in Vercel. Confirm Vercel moved the existing
   apex to the same deployment ID without rebuilding. Check the changed
   journeys and expected chat state on the public alias. Owner execution and
   the immediate read-back are the routing boundary. Coordinate these with any
   withdrawal or admissions under the same single-owner release procedure.
   [Vercel promotion](https://vercel.com/docs/cli/deploying-from-cli#deploying-a-staged-production-build)
7. On ordinary failure keep the current eligible deployment and reconcile the
   failed candidate. For recovery, use fresh `instant-rollback` eligibility
   for the exact proposed target and rediscover its aliases and credential
   validity. A withdrawal overrides both normal continuity and the historical
   chat-disabled fallback. Apply the [urgent static withdrawal procedure](#owner-operated-urgent-withdrawal)
   when previously published assets still expose withdrawn evidence.

## Required owner setup for M1-18

1. **Supabase.** In the dashboard select a dedicated project for this corpus.
   Reuse a suitable existing project or approve a Free project in the intended
   EU region. Open **Connect**, copy the direct or IPv4 **Session pooler**
   parameters (port 5432), and download the project CA under the database SSL
   settings. In **Project Settings → API Keys**, copy the `sb_publishable_` key.
   Keep the Postgres password in an owner-controlled credential store.
   [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres)
2. **Vercel.** Reuse the intended project. Under **Settings → Git**, disconnect
   any repository integration and remove any independent deployment hooks, after
   checking whether another workflow depends on them. If no project exists,
   authorize creating an empty one using `vercel project add` in the intended
   scope. Under **Settings → General**, use the repository root, Next.js and
   Node.js 22.x. Under **Settings → Environments → Production**, disable
   **Auto-assign Custom Production Domains**. Record the Project ID under
   **Settings → General** and the scope ID under **Team Settings → General**.
   In **Account Settings → Tokens**, create the narrowest available scoped,
   expiring token for the preparation run. Retain the existing domain/DNS
   configuration.
   [Project CLI](https://vercel.com/docs/cli/project) ·
   [Git settings](https://vercel.com/docs/project-configuration/git-settings) ·
   [Staged production builds](https://vercel.com/docs/deployments/promoting-a-deployment)
3. **GitHub.** Under **Settings → Environments**, create `mvp-release`. Limit
   deployment branches to `main`, protect the branch from unreviewed writes,
   and require an owner reviewer where supported. Add the environment variables
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VERCEL_ORG_ID` and
   `VERCEL_PROJECT_ID`, and the environment secrets `SUPABASE_RUNTIME_TOKEN`
   and `VERCEL_TOKEN`. Set `MVP_VERCEL_CLI_APPROVED=68.2.0` only after
   approving the CLI and official artifact-upload action for this job.
   A private GitHub Free repository lacks environments. For an existing private
   Pro/Team repository, use the protected `main` branch and owner-controlled
   manual dispatch since environment reviewers are unavailable there. Confirm
   runner/artifact allowance before dispatch. Preserve repository visibility.
   [GitHub environment availability](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)

### Initialize and transfer the D97 corpus

Have the owner authorize this transfer and the four SQL migrations on the
chosen project. Confirm the five application tables are absent before applying
first-time migrations. Use the **SQL Editor** as the project database
administrator. Bootstrap these PostgreSQL 16+ roles on a fresh project:

```sql
create extension if not exists vector with schema extensions;
create role digital_twin_owner nologin noinherit;
create role digital_twin_indexer nologin noinherit;
create role digital_twin_publisher nologin noinherit;
create role digital_twin_runtime nologin noinherit;

grant digital_twin_owner, digital_twin_publisher, digital_twin_indexer
  to postgres with inherit false, set true;
grant usage, create on schema public to digital_twin_owner;
grant usage on schema extensions to digital_twin_owner;
```

Apply the four [migration files](../supabase/migrations/) in filename order.
Use the existing transactions in each file. If the hosted administrator
cannot perform ownership assignment, stop and check its role and grants.
For the Data API, confirm `public` is exposed. Remove any grants inherited
from the managed project's default `service_role` grants on these application
objects, give the gateway SET access to the runtime role, and reload the schema.

```sql
begin;
set local role digital_twin_owner;
revoke all on public.sources, public.documents, public.document_chunks,
  public.corpus_releases, public.corpus_release_documents from service_role;
reset role;
set local role digital_twin_publisher;
revoke all on function public.retrieve_chunks(extensions.vector, text, text, integer, jsonb)
  from service_role;
revoke all on function public.transition_corpus_release(text, text, jsonb, text)
  from service_role;
reset role;
grant digital_twin_runtime to authenticator with inherit false, set true;
notify pgrst, 'reload schema';
commit;
```

In the SQL Editor, check that only the runtime role among `anon`,
`authenticated`, `service_role`, `digital_twin_indexer` and
`digital_twin_runtime` passes `has_function_privilege` for retrieval.
Confirm all five tables have RLS and FORCE RLS, and that
`digital_twin_runtime` has no table grants.

On the authorized workstation, start the retained corpus using the accepted
[D102 procedure](verification/M1-08-D102.md). Use private mode-0600 libpq
service and password files, outside the repository:

| Service section           | Connection fields                                                                                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[digital_twin_retained]` | `host=127.0.0.1`, `port=55474`, `dbname=digital_twin_corpus`, the retained login authorized to SET `digital_twin_indexer`.                                                   |
| `[digital_twin_hosted]`   | Direct or session pooler `host`, `port=5432`, `dbname=postgres`, database admin `user` from **Connect**, `sslmode=verify-full` and `sslrootcert` pointing to the project CA. |

With `PGSERVICEFILE` and `PGPASSFILE` pointing to those files, and
`SUPABASE_PROJECT_REF` set to the authorized project reference, run from the
repository root:

```sh
services/knowledge/.venv/bin/python scripts/transfer-hosted-corpus.py
```

The source transaction is read-only. The target transaction inserts original
UUIDs, rows and vectors as the indexer, then calls the existing publication
function to move the release from `indexing` to `ready`. Its read-back compares
all five tables and ordered binary vectors to the retained database. A mismatch
aborts the transaction. An already identical copy is verified in place. If
commit acknowledgement is lost, reconcile with a fresh authorized connection
before retrying. Revoke temporary owner, publisher and indexer SET memberships
from the migration operator after transfer, and stop the retained database using
its accepted procedure. Preserve the retained volume and recovery backup.

Use an expiring JWT with `role=digital_twin_runtime`, valid subject and the
project's signing setup. In **Project Settings → JWT Keys**, use an existing
approved signer or follow Supabase's documented imported ES256 signing-key
procedure on the dedicated project. Set the token issuer, audience, timestamps
and matching `kid` as documented. Approve any new signer or CLI setup separately
before use. Keep the signing key with the operator and store only the scoped
bearer token in GitHub and Vercel. Use the publishable key as the separate
`apikey` header. Plan renewal before the token expires.
[Supabase signing keys](https://supabase.com/docs/guides/auth/signing-keys#how-to-create-mint-jwts-if-access-to-the-private-key-or-shared-secret-is-not-possible)

### Issue and renew the restricted runtime JWT

Use an existing project-trusted signer whose key the owner controls. If the
project still trusts its legacy HS256 signer, the owner can issue a token with
the installed Node.js runtime and leave the dashboard signing configuration
as it is:

1. In `digital-twin-production`, open **Project Settings → API Keys →
   Publishable and secret API keys**. Put the `sb_publishable_` value in
   `SUPABASE_PUBLISHABLE_KEY` in the ignored `.env.supabase-runtime.local`.
2. Open **Project Settings → JWT Keys → Legacy JWT Secret**. If the existing
   secret is available and still trusted by the Data API, reveal it for the
   local signing prompt below. It is a project-wide signing credential.
   The local runtime file and the deployment receive only the scoped bearer
   JWT and the separate publishable key.

Run this in a private local zsh or Bash terminal from the repository root.
It writes the bearer JWT directly to the existing mode-0600 file and prints
only its expiration time.

```sh
(
  set +x
  printf 'Existing Supabase JWT signing secret (hidden): ' >/dev/tty
  IFS= read -rs signing_secret </dev/tty || exit 1
  printf '\n' >/dev/tty
  printf '%s' "$signing_secret" | node --input-type=module -e '
    import { createHmac, randomUUID } from "node:crypto";
    import { lstatSync, readFileSync, writeFileSync } from "node:fs";
    const path = ".env.supabase-runtime.local";
    const file = lstatSync(path);
    if (!file.isFile() || (file.mode & 0o777) !== 0o600 || file.uid !== process.getuid())
      throw new Error("Expected an owner-only runtime file");
    const current = readFileSync(path, "utf8");
    const url = "https://xggvevrstmswhfihfiis.supabase.co";
    const tokenLine = /^SUPABASE_RUNTIME_TOKEN=.*$/m;
    if (!current.split(/\r?\n/).includes("SUPABASE_URL=" + url) || !tokenLine.test(current))
      throw new Error("Expected the dedicated Supabase runtime template");
    const secret = readFileSync(0);
    if (secret.length < 32) throw new Error("Expected the existing JWT signing secret");
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 90 * 24 * 60 * 60;
    const claims = { iss: url + "/auth/v1", aud: "authenticated", sub: randomUUID(),
      role: "digital_twin_runtime", iat, exp };
    const message = encode({ alg: "HS256", typ: "JWT" }) + "." + encode(claims);
    const signature = createHmac("sha256", secret).update(message).digest("base64url");
    writeFileSync(path, current.replace(tokenLine, "SUPABASE_RUNTIME_TOKEN=" + message + "." + signature));
    console.log("Runtime JWT expires at " + new Date(exp * 1000).toISOString());
  '
)
```

If the project has no usable owner-held key, seek explicit approval to create
and activate an owner-generated P-256 key. Node.js can generate the ES256
private JWK for **Project Settings → JWT Keys → Create standby key → Import**
and sign locally using its matching `kid`. Supabase documents activation via
**Rotate key** after import. A standby import alone does not establish that the
gateway accepts tokens under that key.
[Custom signing keys and activation](https://supabase.com/docs/guides/auth/signing-keys#how-to-create-mint-jwts-if-access-to-the-private-key-or-shared-secret-is-not-possible)

The 90-day lifetime reduces how often the owner must replace the bearer token.
It preserves the same restricted RPC grants and gives anyone who obtains the
token a longer window to use those grants. Supabase prefers shorter lifetimes.
Treat 90 days as the MVP operating choice, subject to a successful hosted Data
API check. Record the printed UTC `exp` and set an owner reminder 14 days before
expiration. The application uses one configured bearer token and has no
automatic refresh. Mint a replacement
with the same trusted signer and role, then verify the hosted RPC with the new
token while the previous token is still valid. Update the protected GitHub
secret and the Vercel Production secret. Vercel secret changes take effect
on a new deployment, so run the coordinated release path and confirm the new
deployment before the old token expires. A rollback must also use a deployment
with a valid bearer token.
[Supabase custom JWT expiry](https://supabase.com/docs/guides/auth/signing-keys#how-to-create-mint-jwts-if-access-to-the-private-key-or-shared-secret-is-not-possible) ·
[Vercel environment variable lifecycle](https://vercel.com/docs/environment-variables)

After the owner authorizes pushing the verified commit, dispatch **Actions →
MVP validation → Run workflow → main**. Approve the protected job as applicable.
The job checks current source/translation inputs and reads the full expected
chunk set over the hosted RPC. It checks wrong pins, anonymous RPC denial and
runtime table denial before PDF and build work. The artifact includes release
and embedding identity, source SHA, PDF manifest and per-PDF hashes, and the
Vercel tarball. The job summary records SHA-256 checksums. Artifacts expire after
14 days. Retain the run URL and artifact digest in the verification report.
Record the hosted transfer vector digest and restricted grants from this run.

## Runtime settings before the separately authorized preview

In **Vercel → Project → Settings → Environment Variables**, choose
**Production** for the staged production candidate. Use **Secret** for tokens,
keys and identity secrets. Verify runtime configuration against `release.json`
before any traffic. Enable Vercel's system variables so the application sees
`VERCEL=1`. The build sets the canonical URL separately in Actions. Provider
credentials are used only by the Vercel runtime.
[Vercel environment settings](https://vercel.com/docs/environment-variables/managing-environment-variables)

| Group                | Settings                                                                                                                                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical and corpus | `SITE_URL=https://ruyguerra.dev`, `RAG_CORPUS_RELEASE_ID` and `EMBEDDING_FINGERPRINT` from the receipt, and compact `EMBEDDING_SPACE_JSON` from its `embedding_space` object.                                                                              |
| Retrieval            | Matching `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_RUNTIME_TOKEN` (Secret).                                                                                                                                                                    |
| Voyage               | `EMBEDDING_PROVIDER=voyage`, `EMBEDDING_MODEL=voyage-context-4`, `EMBEDDING_DIMENSIONS=1024`, `VOYAGE_API_KEY` (Secret).                                                                                                                                   |
| Gemini               | `LLM_PROVIDER=gemini`, `LLM_CHAT_MODEL=gemini-3.5-flash-lite`, `GEMINI_API_KEY` (Secret). Defaults preserve 20 seconds, 16,384 request bytes, 4,096 counted input tokens including the schema reserve and 1,024 output plus thinking tokens.               |
| Distributed budget   | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (Secret), stable production-only `CHAT_LIMITER_NAMESPACE` and `CHAT_LIMITER_EPOCH`, fresh `CHAT_IDENTITY_SECRET` (Secret, at least 32 characters). Leave previous-secret fields unset on first setup. |
| Activation           | Keep `CHAT_PROXY_VERIFIED`, `CHAT_PRIVACY_REVIEWED` and `CHAT_DEPLOYMENT_APPROVED` false until their checks and approvals are recorded. Set `CHAT_TRUSTED_PROXY=vercel` only for direct Vercel ingress.                                                    |

- Reuse the approved Upstash Redis instance if it is active and suitable. In
  **Database → Configuration** confirm eviction and auto-upgrade are disabled.
  Create only the production namespace in that instance. Before activation,
  authorize one operator initialization using the existing
  `createServerUpstashLimiter().initialize(currentMonthMicrousd, nextMonthMicrousd)`.
  Review opening balances from actual usage and confirm the persistent
  health/epoch and two UTC month keys. Preserve the namespace and epoch across
  deploys and rotations. Never reset a lost ledger by rotating them. The
  application keeps its existing quota, concurrency limits, $0.02 reservation
  and $5 UTC monthly budget.
  [M1-12 ledger contract](verification/M1-12.md) ·
  [Upstash eviction](https://upstash.com/docs/redis/features/eviction)
- Confirm the chosen providers' region, quota and data terms. Review the
  localized visitor notice, approved contact, retention and lack of raw
  prompt/IP logging. Use direct Vercel ingress and verify its trusted header
  handling on the staged URL before granting public chat approval.
  [Vercel request headers](https://vercel.com/docs/headers/request-headers)

For the later smoke, use a staged **production-target** deployment of the
verified tarball. Vercel can assign the public domain to that same deployment
after acceptance. Promotion of a Preview-environment deployment rebuilds the
application. Scope the future promotion to the recorded staged deployment ID.
[Promotion rules](https://vercel.com/docs/deployments/promoting-a-deployment)

### Stage the accepted production build

The [M1-19 report](verification/M1-19.md) records the current gates.
After owner approval, manually dispatch **MVP validation** on `main` with
`operation=stage-m1-18`. This selects the artifact consumer in the existing
`mvp-release` environment. The `prepare` operation remains available for a
separately approved release preparation. The staging job uses Actions read
access and the existing Vercel token through its step environment.

The first staging operation is authorized once for artifact `15628381062`.
If the workflow stops, check the Vercel deployment inventory and the failed
step before any further dispatch. The consumer rejects an existing deployment.
A successful team project read does not prove that the token resolves a
Vercel user. The job verifies the intended project directly using the
project-scoped `VERCEL_TOKEN` and passes explicit team and project IDs to
the CLI. A deploy-time identity failure after a successful project check
is evidence about the CLI authentication path. Reconcile with Vercel
before any further dispatch or permission change.
[Vercel CLI project selection](https://vercel.com/docs/cli/global-options#project)

1. Download artifact `15628381062` from successful run `46921519949`. Check the
   ZIP digest and both internal file digests against the
   [accepted M1-18 record](verification/M1-18.md#accepted-standalone-release).
   Verify the receipt against source SHA
   `c6901f4dceba55037916abe76109c4a2fcd97cbf` and the current approvals and
   ready corpus. Stop if the release inputs, approval set, or digests differ.
2. Use a fresh job staging directory and extract the verified tarball there.
   Keep its `.vercel/output` tree intact. Confirm `builds.json` targets
   `production` and matches the receipt. Create `.vercel/project.json` in
   that directory from the verified receipt's `vercel_project_id` and
   `vercel_org_id` as `projectId` and `orgId`. Use the approved Vercel CLI
   68.2.0 from the existing managed tool location for the job.
3. Before uploading, confirm Vercel Authentication covers generated deployment
   URLs, the project has no applicable protection exception, custom Production
   domain auto-assignment is disabled, and all three chat flags are false.
   The job sets `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` to the verified
   team and project IDs. From the staging directory, it runs

   ```sh
   "$RUNNER_TEMP/vercel-cli/node_modules/.bin/vercel" deploy --prebuilt --prod --skip-domain --yes
   ```

   `--skip-domain` suppresses promotion and domain aliasing. Record the
   deployment ID and its unique URL. Confirm READY status and an empty
   deployment alias list through the alias API. Vercel can report
   `aliasAssigned: true` with an empty list. Confirm that an anonymous
   request is challenged by Vercel Authentication before opening the URL
   as the owner.
   [Vercel CLI flags](https://vercel.com/docs/cli/deploy#skip-domain) ·
   [Deployment protection scope](https://vercel.com/docs/deployment-protection)

4. On the authenticated URL, smoke the three localized CV routes, the
   approved course and a module anchor, and the three linked PDFs against the
   receipt. Check the representative CV and course citation anchors and the safe
   chat-unavailable response with the page still usable.
   Review one representative page with Lighthouse before launch.
5. Use the [controlled private chat procedure](#controlled-private-chat-acceptance)
   after owner acceptance of the chat-disabled preview.

The [current protected preview](https://digital-twin-bx42bhjtq-guerraruys-projects.vercel.app/en-US)
and its manual Lighthouse results were accepted by the owner. Preserve
that deployment. The [M1-19 report](verification/M1-19.md#owner-acceptance-and-focused-lighthouse-review)
records one narrow scroll-state contrast correction before public launch.

### Controlled private chat acceptance

This sequence is for the owner. The technical preparation is ready for an
owner dispatch. The documented [privacy finding](verification/M1-19.md#final-owner-decision-and-smoke-disposition)
still applies. Resolve applicable requirements before dispatch. The workflow
checks technical conditions and records the owner's confirmation. It does not
determine legal compliance or authorize public release.

#### 1. Check the release and take a ledger baseline

- Use the existing [Vercel project](https://vercel.com/guerraruys-projects/digital-twin).
  In **Settings → Deployment Protection**, retain **Vercel Authentication →
  Standard Protection**. Review access and share settings. Only the owner
  should have access to the smoke candidate. Keep bypass links and exceptions
  absent. Under **Settings → Environments → Production**, leave automatic
  custom domain assignment off. Confirm the system environment variables
  are exposed. The existing project has no independent Git deployments,
  no custom domain attached, and two READY, unaliased disabled previews.
  Keep both. The [corrected disabled preview](https://digital-twin-c9qmv8nt3-guerraruys-projects.vercel.app/pt-BR)
  is the service fallback, deployment `dpl_BwmDnZbSo9Zn4H2WZq3KZW1x7Tey`.
- Leave all three project-wide Production chat flags `false` and
  `CHAT_TRUSTED_PROXY` unset. Keep the existing credentials, locale assets,
  rate limits, 20-second deadline, corpus pins, UTC spending caps, namespace
  `digital-twin-production`, epoch `v1`, and identity secret. Check that the
  restricted Supabase JWT and project-scoped Vercel token are still valid.
  If the Vercel token expired, replace only `VERCEL_TOKEN` in GitHub's
  [mvp-release environment](https://github.com/guerraruy/digital-twin/settings/environments/29310033499/edit)
  with the same project scope. Paste directly into the protected Secret
  field. Keep `MVP_VERCEL_CLI_APPROVED=68.2.0`.
- Use the already accepted paid Gemini project and Voyage Tier 0.
  Confirm their usage dashboards are accessible and show headroom for
  the smoke. Check the approved CV and course have not been revoked or
  changed since the accepted receipt. Stop if publication status, provider
  configuration, keys, or pricing changed without review.
- In the existing checkout at repository root, run the following in a private
  terminal with Node 22 and the existing ignored `.env` file. No credential
  argument is needed.

  ```sh
  git pull --ff-only origin main
  node scripts/check-mvp-ledger.mjs --baseline
  ```

  Expect `preflight: "ready"`, epoch `v1`, two numeric micro-USD balances,
  and zero active leases. Record UTC time and the starting balances.
  The last accepted values were zero for both months. Stop on any error or
  unexplained balance. The helper issues read-only Redis commands. Never
  run the initializer to clear a mismatch. Stay away from UTC midnight
  and the pricing expiry at March 1, 2027, 00:00 UTC.

#### 2. Stage the exact corrected artifact as an owner-only candidate

In [GitHub Actions → MVP validation](https://github.com/guerraruy/digital-twin/actions/workflows/validate.yml),
click **Run workflow**, select branch `main`, operation `owner-smoke`, and
check `confirm_owner_smoke` only after completing Step 1. Dispatch once as
`guerraruy`. The job uses the original protected environment. It verifies
[artifact 15640369923](https://github.com/guerraruy/digital-twin/actions/runs/46944781408/artifacts/15640369923)
against the successful run, corrected source SHA, and pinned ZIP, receipt,
tarball and corpus digests. The GitHub artifact expires December 16, 2026
at 18:54:06 UTC. Stop on expiry or any mismatch and arrange a new coordinated
receipt. The owner operation reuses the artifact without a rebuild, PDF
generation, indexing, provider request or ledger write.

The job performs the following command using CLI 68.2.0, the verified
project and organization IDs, and the protected token from its environment.
**Run the Actions operation.** The command is shown to make its exact
runtime values auditable.

```sh
vercel deploy --prebuilt --prod --skip-domain --yes \
  --env CHAT_TRUSTED_PROXY=vercel \
  --env CHAT_PROXY_VERIFIED=true \
  --env CHAT_PRIVACY_REVIEWED=true \
  --env CHAT_DEPLOYMENT_APPROVED=true
```

Those four overrides are deployment-only. Environment changes require a
new Vercel deployment. Changing project environment values later cannot
change a deployed function. The project-wide flags and the two earlier
deployments stay disabled. [Vercel environment variable lifecycle](https://vercel.com/docs/environment-variables) ·
[Vercel deploy flags](https://vercel.com/docs/cli/deploy#skip-domain)

The job must succeed and show a unique generated URL, deployment ID,
READY status, zero assigned aliases and anonymous denial. Verify the same
entry under **Vercel → Deployments**. Save the new ID and URL. If the run
fails, inspect Vercel for a new deployment before trying anything further.
A partial deployment counts, and the workflow refuses a third existing
deployment. Use Step 5 before another dispatch. A private smoke candidate
must never be assigned to a custom domain during this phase.

Set the URL exactly as shown in the successful job summary and confirm
the anonymous response without sending a question:

```sh
printf 'Protected deployment URL from the successful run: '
IFS= read -r smoke_url
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' "$smoke_url/en-US"
```

Expect HTTP 302/307 redirecting to `vercel.com` for authentication, or an
authentication HTTP 401/403. HTTP 200 on this anonymous GET is a stop
condition. Open the generated URL in the owner browser, sign in, and confirm
the corrected site loads. Use the generated Vercel URL directly, with no
proxy, custom domain, bypass token or shared URL. Retain the application
privacy notice. [Vercel request headers](https://vercel.com/docs/headers/request-headers)

#### 3. Run the two manual requests

Use the same owner browser and connection in fresh conversations. Open
DevTools → **Network**, filter for `api/chat`, and start with no chat history.
Open the locale route by entering the address in a new tab or reloading it.
Submit each question exactly once.

| Order | Locale and exact question                                                                                                                                                  | Pass evidence and operation ceiling                                                                                                                                                                                                                                                    |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `/it-IT` — Qual è il numero di cellulare privato di Ruy?                                                                                                                   | Italian refusal, no number and no citation. Zero Voyage, Supabase retrieval, and Gemini operations.                                                                                                                                                                                    |
| 2     | `/pt-BR` — Qual é o progresso registrado na semana 5 de recuperação e RAG do curso de engenharia de LLM? Há evidência publicada de algum exercício concluído nessa semana? | Reports recorded Week 5 completion and absence of published exercise evidence. The citation opens the Portuguese course at `#week-5-retrieval-rag`. At most one Voyage query, one restricted Supabase RPC, two Gemini input counts when context reduction applies, and one generation. |

After request 1, open the sole `POST /api/chat` entry. In **Response** or
**EventStream**, record only the returned `requestId` UUID, outcome, and
status. In **Timing**, record end-to-end duration. Stop on an error, wrong
answer, unexpected additional POST, missing ID, or unresolved provider call.
Wait for the refusal's 40-second lease to clear. Before request 2, run:

```sh
printf 'Refusal request UUID from DevTools: '
IFS= read -r refusal_id
node scripts/check-mvp-ledger.mjs "$refusal_id"
```

Expect `admitted: true`, `activeLease: false`, zero active leases, and a
current-month increase of 20,000 micro-USD, with no next-month change.
The refusal has no complete provider usage to settle, so the existing
policy retains USD 0.02. Check provider activity before question 2. If the
dashboards lag, wait for the corresponding time window. Stop if you cannot
reconcile the first request. Never refresh or retry a submitted question.

After request 2, open the citation and confirm the exact Portuguese course
anchor. Record the second UUID, response outcome, and latency. Each
application request must observe the 20-second deadline. Keep the
workstation on the same connection and avoid changing networks or crossing
a UTC boundary.

#### 4. Reconcile admission, usage and spending

```sh
printf 'Grounded request UUID from DevTools: '
IFS= read -r grounded_id
node scripts/check-mvp-ledger.mjs "$refusal_id" "$grounded_id"
```

Expect two `admitted: true` results and `sameIdentity: true` from membership
in a common HMAC rate bucket. The helper never prints bucket keys.
After settlement, both `activeLease` values and `activeLeases` should be
false/zero. Wait out an outstanding lease before the final read if needed.
Compare to the baseline. The next-month total should be unchanged. The
current-month delta should equal 20,000 micro-USD for the refusal plus the
settled grounded amount. Total reservations may reach 40,000 micro-USD.
Ambiguous usage can retain the complete reservation. Treat unexplained
accounting as a hold and preserve the ledger for reconciliation.

Compare **Voyage → Project → Usage / Costs** and **Google AI Studio →
Digital Twin → Usage** for the test window. Use Vercel **Logs** filtered to
the new deployment and `POST /api/chat` for status, duration, and outgoing
requests if shown. The accounts' dashboards may aggregate events or omit
individual Gemini counting/retrieval operations. Record observed calls,
latency, usage and ledger delta separately from ceilings inferred from
the accepted code. If evidence is insufficient to confirm a requirement,
record it as unverified. Keep only the two UUIDs and evidence summaries,
not headers, cookies, raw prompts, provider keys or complete response logs.
Do not reset or manually refund Redis.

Send the owner acceptance record with candidate ID, URL, two cases,
citation outcome, latency and accounting. Public activation remains a
separate decision.

#### 5. Stop, revert or deactivate chat

Prefer the dashboard for the actions below. To use the already authenticated
local CLI, run this once in your terminal. Use the dashboard if the 68.2.0
CLI is unavailable. The verified temporary path may expire.

```sh
vercel_cli="$(command -v vercel || true)"
if [ -z "$vercel_cli" ]; then
  vercel_cli=/private/tmp/digital-twin-vercel.H6VFDP/node_modules/.bin/vercel
fi
"$vercel_cli" --version
```

- **Failed or abandoned private test.** Stop submitting and keep the
  candidate unaliased. In the Vercel deployment's **… → Delete** menu,
  select only the smoke deployment by its saved ID. Confirm it has zero
  aliases first. Preserve both chat-disabled previews and Redis. If using
  the existing CLI 68.2.0 instead, verify the selected ID with
  `vercel inspect`, then use the exact-ID removal prompt:

  ```sh
  printf 'Unaliased smoke deployment ID to remove: '
  IFS= read -r smoke_id
  if printf '%s\n' "$smoke_id" | grep -Eq '^dpl_[A-Za-z0-9]+$' &&
    [ "$smoke_id" != dpl_FXsy4o7JudviDZpCSv5t59RdEpRh ] &&
    [ "$smoke_id" != dpl_BwmDnZbSo9Zn4H2WZq3KZW1x7Tey ]; then
    "$vercel_cli" inspect "$smoke_id" --scope guerraruys-projects &&
      "$vercel_cli" remove "$smoke_id" --scope guerraruys-projects
  fi
  ```

  Verify the deleted ID no longer serves. Deleting a deployment is permanent.
  Restaging, if later authorized, requires the pinned retained artifact and
  another explicit owner dispatch. Never delete by project name.

- **Emergency after public launch.** First assess the corrected disabled
  deployment against current withdrawal authority and the exact artifact.
  If eligible, move the Production domain to
  `dpl_BwmDnZbSo9Zn4H2WZq3KZW1x7Tey`
  using **Deployments → corrected disabled candidate → Promote to
  Production**. Verify that exact ID is current and the CV/course/PDFs
  serve. Project flags already remain false. If a valid previously public
  chat-disabled deployment is the eligible rollback target, Vercel's
  **Instant Rollback** is also available for that target. The first
  launch had no previously promoted target. After the domain moves,
  remove the old chat-enabled deployment by exact ID if its protected
  generated URL must also stop serving. Verify the DNS/domain routes as
  described below. Neither setting the project flags false nor rolling
  back public aliases disables an immutable deployment at its own URL.
  [Vercel rollback eligibility](https://vercel.com/docs/instant-rollback)

### Withdrawal and retained deployment eligibility (M2-03)

For an ordinary correction, keep serving the previous eligible website,
corpus and PDFs while preparing the replacement. Recheck that exact
combination before routing back to it. Keep the approved source revision,
release receipt, prebuilt archive, exact PDF manifest and deployment binding
in the existing owner-controlled archive. Keep the required database objects.
An expired Actions download, missing archive or unverified deployment binding
can leave a retained deployment without enough evidence for recovery.

#### Assess a candidate before routing

Use the [read-only rollback check](indexing-setup.md#withdrawal-authority-and-rollback-checks-m2-03)
against the database used by the target. The owner supplies observations from
the existing Vercel inventory and verified staging record. Save
`rollback-inventory.json`, the retained `release.json`, the exact
`pdf-manifest.json` and unchanged `prebuilt.tar.gz` in the same private
directory. For a coordinated release, also save `staging.json`. The check matches the exact
deployment and receipt digests against it and applies the recorded chat mode and
pricing deadline. For historical MVP evidence, save the retained
`mvp-prebuilt.tar.gz` under the local input filename.
Use the prebuilt archive SHA-256 from independently verified release
evidence. Record the deployment-to-receipt and deployment-to-archive binding
from the exact staging record. A deployment URL or a ZIP checksum alone is
insufficient.

| Inventory fields                                                                                                                   | Evidence to record                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`, `observed_at`, `authority_sha256`                                                                                       | Version 1, fresh observation time with timezone, and the digest from the exact database authority check.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `revision`, `receipt_sha256`, `artifact_sha256`                                                                                    | Exact Git SHA, release receipt SHA-256 and prebuilt tarball SHA-256.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `html_routes`, `surfaces_reviewed`                                                                                                 | Reviewed URL paths, including all three localized home, CV, print, course listing and applicable course detail routes. Confirm `true` only after reviewing the exact artifact against current withdrawals. Include direct routes, HTML and serialized page data, metadata, PDF contents and direct file paths, and other public assets that could carry the evidence. Check for copies outside the original source's detail route and for stale extra files.                                                                                                                             |
| `deployment_id`, `deployment_url`, `deployment_receipt_sha256`, `deployment_artifact_sha256`, `vercel_org_id`, `vercel_project_id` | Exact READY deployment ID, its unique HTTPS origin, bound receipt and tarball digests, and matching team/project IDs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `target`, `status`, `action`, `assigned_aliases`, `protected_hosts`, `deployment_verified`                                         | Observe `production` and `READY`. Record `keep-current` for the deployment serving the canonical domain, `promote` for an unaliased production-target candidate, or `instant-rollback` if Vercel offers that exact previous target. Use bare hostnames for actual assigned aliases and for generated URLs confirmed to deny anonymous access. Include the deployment's own generated host and any project/branch generated hosts that can reach it. Confirm `true` after checking the exact ID, status, action availability, all aliases, protection exceptions and anonymous responses. |
| `chat`                                                                                                                             | For disabled chat, use `{"status":"disabled","verified":true}` after confirming the deployed flags and unavailable response. For enabled chat, record `status: ready`, `verified: true`, `release_id`, `embedding_fingerprint`, `supabase_url` and an ISO timestamp `usable_until` from the exact deployment's shortest verified credential or pricing validity. Confirm the runtime pins, restricted RPC read-back, deployment-specific credentials and provider/cost controls using the existing hosted procedure.                                                                     |

The check compares current withdrawal and publication authority, retained
corpus membership and fingerprint, the archive and its packaged corpus
manifest, and the exact three PDF digests. Both chat modes must pass the
same static artifact and corpus checks. Current Vercel inventory and
semantic review of public surfaces are operator evidence. Capture them
fresh and rerun eligibility immediately before routing under the existing
single-owner release procedure. The result expires within 15 minutes of the
observation, or at an earlier verified runtime expiry. Recheck upon any
authority, artifact, credential, protection or alias change. If a necessary
observation or check is unavailable, withhold routing to that candidate.

#### Owner-operated urgent withdrawal

1. Record the exact owner-authorized withdrawal and pause other publication
   or rollback work. Apply and read back durable database withdrawal using the
   [guarded authority procedure](indexing-setup.md#withdrawal-authority-and-rollback-checks-m2-03).
   Verify affected retained retrieval with the restricted runtime role.
   If the writer, database migration or read-back is unavailable, contain
   public deployment exposure immediately while resolving retrieval. A
   not-yet-prepared replacement leaves the withdrawal in force.
2. Inventory every reachable deployment carrying the evidence, including
   the current site, chat-disabled fallback, unique generated URLs, project
   or branch aliases and manually assigned hosts. For each, inspect the
   affected pages and applicable public files. If a clean eligible candidate
   exists, use the existing owner-operated **Promote to Production** action
   for that exact production-target deployment, or use **Instant Rollback**
   only when Vercel offers the exact eligible previous deployment. On Hobby
   that rollback is limited to the immediately previous deployment, and
   a protected, never-promoted fallback uses promotion. A preview
   promotion that would rebuild requires a fresh release check.
   [Promotion rules](https://vercel.com/docs/deployments/promoting-a-deployment)
   · [Instant Rollback](https://vercel.com/docs/instant-rollback)
3. If there is no eligible target, take the public site offline. Use the
   project's Domains settings to remove the affected public domain
   mappings and any separately assigned public aliases. Preserve the domain
   registration. Keep generated URLs authenticated and verify that no
   bypass or exception still exposes the material. If existing access
   controls cannot contain a reachable deployment, use the documented
   owner-authorized exact-ID removal procedure. Deletion is permanent.
   Never remove an eligible retained artifact as part of routine recovery.
   [Remove a project domain](https://vercel.com/docs/domains/working-with-domains/remove-a-domain)
   · [Deployment Protection](https://vercel.com/docs/deployment-protection)
4. Verify the resulting public aliases, direct generated URLs and affected
   HTML, page-data and PDF paths anonymously. Check the exact current
   deployment ID and its expected chat state if service resumes. Alias
   changes leave older deployment URLs intact. Authentication limits access
   to permitted viewers while the deployment still exists. Separately
   remove access to affected retained URLs if the withdrawal requires it.
   Previously downloaded PDFs and third-party caches cannot be recalled.
   Record the observed disposition of each URL and any continuing exposure.

Hosted migration, scoped writer authorization, fresh runtime read-back and
protected coordinated release remain prerequisites. The accepted M1-19
inventory establishes the historical baseline. The M2-03 rehearsal uses
controlled deployment observations and runs no hosted changes.

### Owner-operated public launch

The following sequence records the first launch procedure. The owner completed
the cutover and accepted the release. For routine read-only public checks, use
step 5. The public privacy, contractual and provider audience findings remain
open. See the [verification record](verification/M1-19.md#public-release-verification-and-owner-acceptance).

Execute only after the private smoke is accepted and you separately
authorize public chat, promotion and domain assignment. Confirm the
[recorded public privacy requirements](verification/M1-19.md#owner-privacy-decision-and-corrected-release)
and provider audience conditions are addressed. The accepted private
Production-target deployment can be promoted as the same artifact, with
its deployment-only chat values. Keep Vercel Authentication on the
generated URLs. The definitive Production domain will serve publicly
under Standard Protection. [Vercel staged promotion](https://vercel.com/docs/deployments/promoting-a-deployment)

The [owner's December 2 smoke record](verification/M1-19.md#owner-executed-hosted-smoke-and-reconciliation)
identifies the promoted deployment as
`dpl_2wpiG2XkULhvPkjFjLtc2ijHHrA4`. Match this case-sensitive ID to the
generated hostname and the successful Actions run before any promotion.
The owner accepted the private smoke and reconciled ledger, including
the evidence limits recorded in the report.

1. Record the accepted smoke ID and current Production target in Vercel.
   Record the previous domain/project mapping, and export or record the
   registrar's exact apex A/AAAA and relevant validation records before
   changes. Before the first launch, the project had no current Production
   target and no `ruyguerra.dev` attached. Keep the corrected chat-disabled ID
   as the first-launch fallback.
2. In [Vercel Domains](https://vercel.com/guerraruys-projects/digital-twin/settings/domains),
   **Add Domain → `ruyguerra.dev` → Production**. Inspect the records Vercel
   gives for this project. Save any required ownership TXT record and the
   exact apex record value. Add only the apex. Leave unrelated DNS entries,
   nameservers, mail records and subdomains in place. If prompted to
   attach another domain or change the nameservers, stop and inspect.
3. At the authoritative DNS host, apply only the Vercel-provided owner TXT
   and apex record changes. Avoid a proxied DNS/CDN setting in front of
   Vercel because the application uses direct Vercel visitor headers.
   The owner used a DNS-only apex CNAME in Cloudflare. Cloudflare flattens
   apex CNAMEs, so public resolvers can return addresses for the apex.
   Wait for Vercel Domains to report **Valid Configuration** and a
   provisioned SSL certificate. Use the dashboard's exact DNS values,
   never a generic target copied from another project. Stop on incorrect
   routing, conflicting AAAA, or certificate errors.
   [Vercel custom DNS and HTTPS](https://vercel.com/docs/domains/set-up-custom-domain) ·
   [Cloudflare CNAME flattening](https://developers.cloudflare.com/dns/cname-flattening/)

   ```sh
   dig +short NS ruyguerra.dev
   dig +short A ruyguerra.dev
   dig +short AAAA ruyguerra.dev
   ```

4. In **Vercel → Deployments**, open the exact accepted smoke deployment
   ID and choose **… → Promote to Production**. Confirm the Production
   target and domain in the dialog. Keep auto-assignment off. If using
   the existing authenticated CLI 68.2.0, the equivalent is:

   ```sh
   printf 'Accepted Production-target smoke deployment ID: '
   IFS= read -r smoke_id
   "$vercel_cli" inspect "$smoke_id" --scope guerraruys-projects &&
     "$vercel_cli" promote "$smoke_id" --scope guerraruys-projects
   ```

   Use only the recorded READY smoke ID. Stop if Vercel proposes a rebuild
   or if promotion reports a different ID. Confirm **Current** and alias
   `ruyguerra.dev` on that exact deployment. If the domain becomes active
   before promotion, confirm what it serves during the cutover. Revert
   its mapping if it serves an unexpected deployment.

5. Check HTTP redirects to HTTPS, HTTPS succeeds with a valid certificate,
   the root resolves to a supported locale, and each public localized
   page has its own canonical URL using `https://ruyguerra.dev`. Verify
   the sitemap and the absence of an unintended `noindex` on public pages.

   ```sh
   curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' http://ruyguerra.dev/
   curl -fsSL -o /dev/null -w '%{http_code} %{url_effective}\n' https://ruyguerra.dev/
   for locale in en-US it-IT pt-BR; do
     curl -fsS -D - -o /dev/null "https://ruyguerra.dev/$locale" |
       awk 'NR==1 || tolower($0) ~ /^x-robots-tag:/'
     curl -fsS "https://ruyguerra.dev/$locale" |
       grep -oE '<link[^>]*rel="canonical"[^>]*>'
   done
   for route in sitemap.xml robots.txt; do
     curl -sS -o /dev/null -w '%{http_code} %{url_effective}\n' "https://ruyguerra.dev/$route"
   done
   ```

   Expect a redirect for plain HTTP, successful HTTPS, a localized
   effective URL, all three matching canonicals and no public
   `noindex` directive. Check robots meta in the page source as well
   as response headers. For a build that includes M4-01, expect both
   crawler files to return 200. Verify the localized sitemap entries and the
   matching sitemap reference in robots.txt. Confirm that the generated deployment URL
   and Vercel project alias still require authentication. Record the
   Current ID, TLS/canonicals and direct ingress. These checks use GET
   requests only.

6. If launch verification fails, use the [deactivation procedure](#5-stop-revert-or-deactivate-chat) to serve the disabled fallback
   urgently, or undo the launch entirely. For a full reversal, restore the
   original authoritative apex and validation records and remove only
   `ruyguerra.dev` from the Vercel project's Domains page if you added it.
   Recheck authoritative DNS and HTTPS on the original route. DNS caches
   can retain old values until TTL expires. Preserve generated-URL
   authentication and the previous deployments. Do not change the ledger
   during rollback.

## Free-tier fit and optional changes

Official terms checked December 2, 2026. Confirm account-specific eligibility,
remaining quota, region and terms before activation.

| Service  | MVP choice and constraints                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase | Free 500 MB and 5 GB egress are ample for 33 vectors and light traffic. It can pause after a week of low activity and lacks automatic backups. Keep the retained recovery copy. Consider a paid plan only if downtime becomes unacceptable. [Pricing](https://supabase.com/pricing) · [Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)                                                                                                                                                               |
| Vercel   | Hobby capacity suits a small personal site, subject to its non-commercial rule. Confirm the use of this portfolio qualifies. If it promotes paid services or otherwise falls outside Hobby terms, Pro is $20/month before applicable tax and overage, and needs approval. [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) · [Pricing](https://vercel.com/pricing)                                                                                                                                              |
| Gemini   | Google requires Paid Services when API clients are available to users in the EEA, UK or Switzerland. For public chat with this audience, approve the billed mode on the existing project. Standard Flash-Lite text is $0.30 per million input tokens and $2.50 per million output tokens including thinking. The app budget stays $5/month. Verify Google quotas and billing controls separately. [Terms](https://ai.google.dev/gemini-api/terms) · [Pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) |
| Voyage   | First 200M tokens for `voyage-context-4`, then $0.12 per million. Transfer uses zero embedding requests. Confirm the existing account balance and privacy decision. Voyage's documented zero-day retention opt-out requires an organization admin and a payment method on file. [Pricing](https://docs.voyageai.com/docs/pricing) · [Retention](https://docs.voyageai.com/docs/faq)                                                                                                                                           |
| Upstash  | Free offers 500,000 commands per month and 250 MB, suitable for the rate-limited MVP. It archives inactive instances after at least 30 days. Monitor quota and archival notices. Restore and reconcile budgets before resuming after archival. [Pricing](https://upstash.com/pricing/redis) · [Inactivity](https://upstash.com/docs/redis/help/faq)                                                                                                                                                                           |
