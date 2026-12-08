# Digital Twin owner guide

## Maintain the portfolio

Start Codex in the Digital Twin checkout and describe the facts and requested
change in English, Italian or Brazilian Portuguese. You can name the
repository Skill explicitly.

| Skill              | Example                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `$update-cv`       | “Update my CV with the role and dates below. Prepare the three localized pages and A4 PDFs for review.”                |
| `$manage-courses`  | “Marque o módulo 5 deste curso como concluído. Registre apenas o exercício que descrevi.”                              |
| `$manage-projects` | “Prepara una scheda per questo repository e commit. Includi solo le sezioni, i link e le immagini che ho autorizzato.” |

Review the change summary and actual localized pages privately. For a CV
change, inspect all three candidate A4 PDFs. For a course, check that syllabus
coverage, learning progress and completed exercises remain distinct. For a
project, review the pinned source revision, complete technical knowledge,
localized pages and exact media. CV inclusion is a separate editorial choice.
Keep private contacts and raw repository evidence outside publication inputs.
[Editing commands and examples](../README.md#maintain-content-with-codex)

## Review and publish once

The private M2-13 handoff ties the exact candidate and protected main revision
to the store-backed corpus estimate, maximum requests, tokens and cost, chat
mode, three PDF identities and the previous eligible deployment. Inspect the
actual preview and handoff before saying **“I approve this revision. Publish
it.”** The coordinator records editorial approval and release authorization
from the same message. A material change requires a new review. Routine
publication then handles bounded admission, required GitHub checks, protected
staging, exact-artifact promotion and public read-back. Keep the durable
recovery archive and the original private review directory.
[M2-13 publication and continuation](hosted-mvp-release.md#routine-publication-m2-13)

The existing Mac launcher loads the approved GitHub identity from the Git
credential helper, checks the restricted Supabase runtime file, and supplies
the pinned runtimes and owner-local profile. The Vercel token stays in the
protected `mvp-release` environment. In a fresh Codex session, reuse the same
launcher and private directory. Ask Codex to run `check` to verify local
access, then `review` to prepare a new handoff or `publish` to continue an
already approved one. Access is loaded for that process each time.

```sh
publication_launcher="$HOME/Library/Application Support/digital-twin/hosted-m2/publish-content-local.py"
python3 -B "$publication_launcher" check
python3 -B "$publication_launcher" review "$REVIEW_DIR"
# After the exact approval has been recorded, or to resume it:
python3 -B "$publication_launcher" publish "$REVIEW_DIR"
```

`REVIEW_DIR` is the canonical path of the existing private review. Keep the
selected profile's current-archive pointer on durable owner storage. The
launcher uses that pointer when present, with the original CV release as its
initial fallback. A successful `check` confirms local access and files.
The M2-13 review confirms the selected archive still matches the live apex.
If a previous run used a different authorized profile, use its recorded
archive through the runbook. Preserve credentials and review files outside Git
and conversation messages.
[Owner-local access and archive selection](hosted-mvp-release.md#routine-publication-m2-13)

## Renew credentials and check limits

| Check                                                          | Owner action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Restricted Supabase runtime JWT                                | The recorded expiry is **March 2, 2027 at 14:32:28 UTC**. Start renewal at least 14 days earlier. Mint the same restricted role from the trusted owner-held signer, verify hosted RPC and denial checks, replace the owner-local runtime value and protected GitHub and Vercel Production secrets, then verify the coordinated deployment before expiry. The deployed token has no automatic refresh. [JWT procedure](hosted-mvp-release.md#issue-and-renew-the-restricted-runtime-jwt) · [Verified expiry](verification/M1-18.md#hosted-https-retrieval)                                                                                                                                              |
| Protected Vercel token, owner GitHub identity and local writer | Check actual expiry and scope in the existing account and credential helper. The accepted record gives no calendar expiry for these credentials. Replace the Vercel token in `mvp-release` with equivalent project scope, refresh the existing owner GitHub identity through the credential helper, and renew scoped writer access in the existing owner-only profile. Verify the protected path and recovery eligibility before revoking a predecessor where supported. [Protected access](hosted-mvp-release.md#routine-publication-m2-13) · [Vercel secret replacement](hosted-mvp-release.md#1-check-the-release-and-take-a-ledger-baseline)                                                       |
| Gemini, Voyage, Upstash and pricing                            | Check account access, actual key expiry, current quotas, pricing, processing terms and region before relevant releases. Replace provider and Redis credentials in their existing secret stores and verify them in protected staging. Keep the same Redis ledger, namespace, epoch and no-eviction setting. The internal pricing table expires **March 1, 2027 at 00:00 UTC** and fails closed at expiry. A nonzero Voyage indexing plan also needs current private readiness evidence with its own `valid_until`. [Limits and ledger runbook](hosted-mvp-release.md#1-check-the-release-and-take-a-ledger-baseline) · [Pricing evidence](verification/M1-19.md#accounting-provider-and-privacy-checks) |

The accepted chat limits include a 20-second deadline, 3 requests per minute
and 20 per UTC day per visitor, concurrency of one per visitor and two
globally, a US$0.02 request reservation and a US$5 monthly ceiling. The
recorded provider tiers are Gemini Paid Tier 1 and Voyage Free Trial Tier 0.
Use the read-only ledger helper and reconcile charges, leases and remaining
headroom on provider failures. A rate limit, expired pricing or unavailable
security control can make chat unavailable while the portfolio pages and PDFs
continue serving. An indexing failure preserves the previous eligible release.
Retry only within the reviewed bounds and reconcile uncertain submissions
first. Use fixed-vector restricted RPC read-back for grants and pins and
offline corpus preparation for source membership.
[Failure and accounting checks](hosted-mvp-release.md#4-reconcile-admission-usage-and-spending) · [Offline diagnostics](indexing-setup.md#commands)

## Recover or withdraw

- **Interrupted publication.** Resume the same approved directory with
  `publish`. The coordinator reuses verified progress and reconciles the
  original attempt. Leave any pending cutover record in place until the exact
  Actions and Vercel outcome is known. [Continuation](hosted-mvp-release.md#routine-publication-m2-13)
- **Ordinary failure or rollback.** Keep serving the previous eligible deployment
  during preparation. Before routing to any retained build, verify current
  publication authority, the exact deployment and archive, packaged corpus and
  PDFs, aliases and generated-host protection, and runtime validity for its
  recorded chat mode. Use an eligible chat-disabled fallback when needed.
  [Eligibility and rollback](hosted-mvp-release.md#assess-a-candidate-before-routing) · [Chat deactivation](hosted-mvp-release.md#5-stop-revert-or-deactivate-chat)
- **Explicit withdrawal.** Pause competing releases, record the exact owner
  authorization, revoke retrieval and contain every reachable affected static
  surface, including sitemap entries, retained URLs and PDFs. Withdrawal stays
  in force even if replacement fails. Route only to a currently eligible
  clean deployment, or take affected public routing offline. Previously
  downloaded files and third-party caches can persist.
  [Urgent withdrawal procedure](hosted-mvp-release.md#owner-operated-urgent-withdrawal)
- **Owner intervention.** Handle expired or missing credentials, a protected
  environment reviewer gate, permission failures, ambiguous routing or an
  unsuccessful settings repair, out-of-bounds spend, lost recovery evidence,
  explicit withdrawal and emergency routing in the existing owner-operated
  path. A changed candidate or workload needs fresh approval.
  [Operator fallback](hosted-mvp-release.md#routine-coordinated-publishing-m2-10)

## V1 acceptance and open findings

**Mandatory unresolved requirements for public chat.** Establish binding
processor coverage for application request and visitor IP processing on the
Vercel Hobby project. Document the lawful basis, safeguards and final
disclosures for Voyage's opted-in onward use of visitor text and applicable
transfers. Record and enforce the permitted Gemini audience and regions,
including the terms covering under-18 access and paid service requirements
in the EEA, Switzerland and the UK. Owner acceptance of the technical release
and of processing the owner's published content leaves these requirements
open. [MVP findings](verification/M1-19.md#public-release-verification-and-owner-acceptance) · [Vercel DPA](https://vercel.com/legal/dpa) · [Voyage terms](https://www.voyageai.com/tos) · [Gemini API terms](https://ai.google.dev/gemini-api/terms)

**Accepted limitations and residual risks.** Provider capacity and answer
completeness vary. The accepted English project answer omitted the explicit
deployment binding. Provider processing can cross regions, safety logging
and provider retention remain relevant, and uncertain requests can retain a
spending reservation pending reconciliation. The protected M2-13 path was
demonstrated for routine releases. Hosted production rollback, urgent
withdrawal and conditional Vercel settings repair remain outside that
demonstration. [M3 acceptance](verification/M3.md#owner-acceptance-and-m3-completion) · [M2-13 acceptance](verification/M2-13.md#operational-acceptance-for-routine-publication)

**Deferred improvements.** Reranking, an online Inspector or additional
semantic diagnostics, new monitoring, broader audits and expanded SEO are
outside the scoped V1 work. The release checklist tracks the technical evidence
and the final approved cutover separately from the open requirements above.
[V1 acceptance checklist](../IMPLEMENTATION_PLAN.md#7-v1-release-acceptance-checklist)
