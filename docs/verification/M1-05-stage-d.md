# M1-05 — Authorized minimal live Voyage smoke

## Final owner acceptance and completion (D57)

October 21, 2026. **M1-05 Done.** The owner explicitly approved Stage D and final
completion; fresh mandatory offline gates pass (353 full / 104 focused pytest,
479 Vitest plus validators/contracts/security/preservation checks). See the
[consolidated final acceptance](M1-05.md) for exact commands, acceptance mapping,
limitations and the complete pending inventory. The approved embedding fingerprint
and original implementation/contracts are unchanged. No live request was rerun;
D56's two-request smoke is accepted historical evidence. No further provider use
or later task is authorized by this completion.

## Historical stage and preparation record

The dated approval boundaries, In progress states and commands below describe
their original stages; D57 supersedes pending-completion statements. Preserve the
corrected `.env` loader and spent-authorization guard as historical operator
guidance, not permission to rerun the smoke.

October 21, 2026. **Stage D minimal smoke passed. M1-05 remains In progress,
pending final owner acceptance.** No subsequent task or integrated milestone is
completed by this report.

## Authorization and bounded execution (D56)

The owner explicitly authorized exactly the two synthetic contextualized requests
in the approved H4 runbook and accepted sending those texts under the account's
current data-processing settings. Authorization allowed at most 128 locally
measured tokens, 20 seconds per request, no retries/fallback and a US$0.01 spending
ceiling based on expected consumption. No real corpus, account changes, database
writes, indexing or publication were authorized.

Read applicable AGENTS.md/specification/plan, accepted offline evidence, H4
runbook, adapter/configuration and guarded command. Reused existing approved
Python standard library and local environment. No new Skill, dependency,
connection setup, installation or download was needed. Public pricing was
reconfirmed before execution; no account/billing/quota API was queried.

The existing bounded loader read `VOYAGE_API_KEY` from ignored `.env` in memory.
The key was not printed, logged, copied into the harness/report or supplied as a
process argument. No manual `EMBEDDING_FINGERPRINT` setting was consumed. Neither
`.env` nor account settings were modified.

## Preflight and command

Preflight confirmed the exact endpoint/model, existing computed fingerprint,
local 8 + 8 document tokens and 7 query tokens, one planned request per mode,
and 1,000 billed-token reserve priced at US$0.00012, below US$0.01.

Endpoint: `POST https://api.voyageai.com/v1/contextualizedembeddings`.
Model: `voyage-context-4`; requested 1024 dimensions, float output,
`enable_auto_chunking=false`; explicit `document` then `query` modes.

The exact fixed synthetic texts and payloads are retained once in the
[H4 runbook](M1-05-h4-readiness.md#exact-synthetic-payloads-and-local-preflight).
No CV, course material, personal information, unpublished source or visitor query
was sent. No additional inference endpoint was used.

A temporary harness extracted the documented guarded command and added only a
safe HTTP-status/latency observer with an additional two-attempt limit. Adapter
source and response validation were unchanged. The local authorization flag was
set inside that one authorized process, not in `.env` or persistent configuration.
The worker's verified HTTPS/direct-connection, no-redirect/no-proxy, 20-second
process/socket bounds and 128 KiB response limit remained in effect.

Actual command, executed **once**, from the repository root:

```sh
services/knowledge/.venv/bin/python -I -B /private/tmp/digital-twin-m1-05-stage-d-once.py
```

Started at **2026-10-21 11:22:02 UTC**. Exit status **0**. The temporary harness
contains code/synthetic constants only; no credential, vector or response body.
It is not a new repository CLI and must not be rerun under this spent authorization.

## Actual results

| Measurement                             | Document request | Query request |
| --------------------------------------- | ---------------- | ------------- |
| Attempt number                          | 1                | 2             |
| HTTP status                             | 200              | 200           |
| Authentication/model access exercised   | Success          | Success       |
| Contextual groups                       | 1                | 1 singleton   |
| Validated vectors                       | 2                | 1             |
| Validated dimensions per vector         | 1024             | 1024          |
| Local input tokens                      | 16               | 7             |
| Provider-reported tokens                | 16               | 6             |
| Transport latency                       | 598 ms           | 510 ms        |
| End-to-end adapter latency              | 600 ms           | 511 ms        |
| Estimated charge at published paid rate | US$0.00000192    | US$0.00000072 |

Totals: **2 HTTP requests**, **23 local tokens**, **22 reported provider tokens**,
**3 validated vectors**, **0 retries**, **US$0.00000264 estimated charge**.
Each request remained below 20 seconds. The observed charge estimate is well
below the authorized US$0.01 ceiling.

Both responses passed the unchanged adapter's exact model, JSON/usage shape,
complete cardinality, unique/in-range group/chunk indices, numeric finiteness and
1024-dimensional checks. Mapping was restored by indices: outer group 0,
document chunks 0/1, query chunk 0. If optional text is returned, the existing
validator requires exact correspondence. Returned numeric vectors were converted
to finite Python floats by the existing adapter. No provisional/partial result,
raw vector, response body or header was retained in Git documentation.

Both operations used the same computed embedding-space-v1 fingerprint:

`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`

The first successful response stayed within the runbook's remaining usage
allowance before the query was permitted. No failure, fallback or contract
relaxation occurred.

## Cost, privacy and provider observations

Official [Voyage pricing](https://docs.voyageai.com/docs/pricing), checked before
execution, lists US$0.12 per million tokens for this model. Estimate:
`22 / 1,000,000 × US$0.12 = US$0.00000264`. Free-credit eligibility and remaining
balances were not assumed or investigated. This is an estimate from observed API
usage, not an invoice or verified account debit. The monetary authorization is not
a provider-enforced hard billing cap.

**Observed counting difference:** local query count was 7, while the API reported 6. Document counts matched at 16. Local tokenizer estimates and billed/server
accounting are therefore not interchangeable; retain the conservative preflight
margin and report provider usage separately. This did not require a schema,
vector-space or token-limit change.

No other provider-contract difference was detected: both requested modes/model
and the existing response/usage/index validation succeeded. This small smoke does
not establish all error schemas, quota behavior, throughput, deterministic vector
bytes, retrieval quality or multilingual relevance.

The owner accepted current data-processing settings for these synthetic texts.
Their actual retention/training configuration, remaining credits, broader quotas,
region and future production access remain unverified. No account/private
settings, payment method or billing controls were read or changed. Success proves
only account/model access exercised by these two requests at this time.

## Preservation and evidence checks

Source code/contracts, dependencies, approved content, publication manifest,
translations, M1-04 identities and computed fingerprint were preserved. No corpus
embedding generation, vector database write, ready release, external artifact
publication, CI, deployment or later milestone implementation occurred.

Only three repository documents change during this Stage D checkpoint:

- `docs/verification/M1-05-stage-d.md`: this safe live-result report.
- `IMPLEMENTATION_PLAN.md`: D56 authorization/results and pending acceptance.
- `docs/verification/M1-05-h4-readiness.md`: pointer distinguishing earlier
  unauthorized preparation from this subsequently authorized completed smoke.

Fresh offline preservation comparison, formatting and whitespace checks accompany
this report. No broad application suite was rerun for documentation-only evidence;
accepted deterministic evidence remains 104 focused / 353 full pytest and 479
Vitest from Stages A–C, plus D55's later focused configuration checks. Those are
historical results, not new live-smoke test counts.

D08 remains unchanged: five development-only findings and reassessment by
**November 19, 2026 or M1-17, whichever occurs first**, with its existing scope and
restrictions. No security exception, suppression or dependency change was added.

Branch `main`, HEAD `56f483cf37250443fb2cf277aa299c6d20ac5e6a`; all changes remain
local and unstaged, with no commit/push/deployment. **Stop after these two requests.
M1-05 remains In progress for final owner acceptance.**
