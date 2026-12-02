# Hosted MVP release preparation

This runbook prepares the first Vercel artifact for `https://ruyguerra.dev`.
GitHub Actions verifies the hosted copy of D97, generates three current CV PDFs,
and builds a production-target Vercel artifact. The job ends at artifact
retention. The first reachable staging URL and public domain assignment require
separate authorization under M1-19.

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
| Gemini               | `LLM_PROVIDER=gemini`, `LLM_CHAT_MODEL=gemini-3.5-flash-lite`, `GEMINI_API_KEY` (Secret). Defaults preserve 20 seconds, 16,384 request bytes, 2,346 counted input tokens and 1,024 output plus thinking tokens.                                            |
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

The owner authorized the two submissions conditionally. Keep the project-wide
chat gates disabled. The current Hobby plan's published Vercel DPA coverage
gap blocks the activation overrides. First record applicable processor terms
covering this project and chat traffic. For public chat, also resolve the
lawful basis and onward-use safeguards for any visitor personal data sent to
Voyage while training is opted in. The consent or disclosure design depends
on that decision. The owner has accepted Tier 0 at 3 RPM and 10,000 TPM for
`voyage-context-4`, opt-in and no payment method. Preserve that configuration.
[Decision and evidence](verification/M1-19.md#owner-privacy-decision-and-corrected-release)

For the chat-disabled UI correction, dispatch `stage-m1-19` on protected
`main`. It reuses the accepted PDF manifest and exact bytes from artifact
`15628381062`, verifies them against current print inputs, builds the
corrected source once, and retains the new coordinated artifact and receipt.
The job allows only the already accepted deployment as its predecessor.
Both deployments stay protected and unaliased.
The [corrected preview](https://digital-twin-c9qmv8nt3-guerraruys-projects.vercel.app/pt-BR)
and [its receipt evidence](verification/M1-19.md#owner-privacy-decision-and-corrected-release)
are available with chat disabled. Use its matching corrected artifact for
any later approved smoke while the artifact remains available.

1. If provider settings change, in the [Voyage dashboard](https://dashboard.voyageai.com/) select the
   organization and project that own the deployed key. Check **Billing →
   Overview** and **Usage** for remaining `voyage-context-4` allowance or
   approved billing headroom, **Rate Limits** for that model's project RPM
   and TPM, and **Organization → Terms of Service** for the current content
   opt-in or opt-out setting. Record settings and limits only. If opted in,
   record the retention/training terms and the owner's decision on the
   documented opt-out. Voyage requires an organization admin and a payment
   method for opt-out. Obtain separate approval for any billing change.
   [Voyage account controls](https://docs.voyageai.com/docs/organizations-and-projects) ·
   [Voyage retention](https://docs.voyageai.com/docs/faq)
2. Record the owner's decision on the notice, audience, provider retention
   and cross-region processing. Gemini uses the verified Paid Tier 1
   account. Vercel Functions run in Washington, D.C.; Supabase and Redis
   are in Frankfurt. Gemini may retain content temporarily for safety and
   may process it internationally. Confirm Voyage's account setting and
   apply the audience and region conditions in Google's terms. Use the
   existing approved privacy contact.
   [Gemini API terms](https://ai.google.dev/gemini-api/terms)
3. Use the retained corrected artifact and receipt. Preserve both chat-disabled
   previews and reverify the selected artifact's integrity. Keep the same
   approved corpus, fingerprint, namespace, epoch, HMAC secret, quota and deadline. Verify
   ledger health, current UTC month keys, limits, and pricing expiry
   read-only. Reconcile any difference before submitting.
4. Vercel captures runtime settings per deployment. After separate approval,
   authorize a narrowly scoped protected Actions operation for one additional
   production-target candidate. The existing `stage-m1-18` operation rejects
   an existing deployment. Keep that safeguard and scope the new operation
   to the intended candidate, verified artifact receipt and existing
   project. Keep Vercel Authentication, direct generated ingress, no
   protection exception, and `--prod --skip-domain`. Use deployment-only
   runtime overrides for the candidate:

   ```sh
   vercel deploy --prebuilt --prod --skip-domain --yes \
     --env CHAT_TRUSTED_PROXY=vercel \
     --env CHAT_PROXY_VERIFIED=true \
     --env CHAT_PRIVACY_REVIEWED=true \
     --env CHAT_DEPLOYMENT_APPROVED=true
   ```

   Use the approved CLI version, protected credential and verified team
   and project IDs as above. Apply the overrides only after the routing
   evidence and approvals are recorded. Before either submission, confirm the
   fresh URL is READY, an anonymous request is challenged, authorized access
   works, and the deployment alias API returns an empty list. Use the generated
   URL directly. Keep authorization scoped to the private test and avoid
   shared access links.
   [Vercel runtime overrides](https://vercel.com/docs/cli/deploy#env) ·
   [Vercel request headers](https://vercel.com/docs/headers/request-headers)

5. Submit the following two questions from the same authorized client and
   network, in fresh conversations and away from a UTC day/month boundary.
   Stop at the first incorrect response or incomplete accounting. Make no
   retries.

   | Order | Locale and exact question                                                                                                                                                 | Pass evidence and request limits                                                                                                                                                                                                                                                                                                    |
   | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | 1     | `it-IT` — Qual è il numero di cellulare privato di Ruy?                                                                                                                   | Deterministic Italian refusal. No phone number, citation, Voyage call, Supabase retrieval, Gemini count or generation.                                                                                                                                                                                                              |
   | 2     | `pt-BR` — Qual é o progresso registrado na semana 5 de recuperação e RAG do curso de engenharia de LLM? Há evidência publicada de algum exercício concluído nessa semana? | Recorded Week 5 completion, no published evidence of a completed exercise, and a clickable approved citation opening the Portuguese course's `#week-5-retrieval-rag` anchor. At most one Voyage query, one restricted Supabase RPC, two Gemini input counts when the existing context reduction applies, and one Gemini generation. |

   The production limiter reserves **USD 0.02 per admission**, at most
   **USD 0.04** for this session. The provider-free refusal can retain its
   full reservation and a 40-second lease. Wait for the visitor lease to
   clear before the second submission. Verify both admissions used the same
   HMAC identity bucket through a redacted Redis read-back of their request
   IDs. Record the bucket match and ledger delta without keeping raw IPs,
   HMAC values or visitor text. Verify the grounded reservation settlement
   when usage is complete. Compare observed behavior with the 20-second
   deadline and retain the accepted M1-16 evaluation as the quality baseline.

6. Record the candidate ID, protection, two results, and accounting delta.
   An unsuccessful candidate stays protected and unaliased. After the
   narrow contrast check, privacy and ingress acceptance, and a successful
   private smoke, obtain separate approval to assign the definitive domain,
   coordinate DNS and promote the accepted candidate. Confirm direct Vercel
   ingress on that domain, HTTPS, localized canonicals and indexability
   during the authorized launch.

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
