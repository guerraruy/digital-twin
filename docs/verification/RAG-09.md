# RAG-09 · Local technical and project review

December 26, 2026. Offline review complete. The RAG-08 live receipts remain
the last measured results. No credentials, external services, paid calls,
indexing, PDF generation, approval, activation or release operations.

## Answers and evidence

- **Q9.** The recorded Italian comparison repeated the remote-assistance
  product description as the second example. In `lib/rag/answer-policy.ts`,
  distinct companies in the retained CV employment metadata now trigger
  comparison guidance. Ask for a documented action per employer, what changed
  or was built, or whom the person helped. Skip product summaries and repeated
  templates. Keep technology use separate from unproven task links. Only
  fixed text enters the instructions. The rule is recomputed after reduction.
  Q9 instructions grew from 1,478 to 1,502 UTF-8 bytes.
- **Q16.** The measured answer explained age and sequence gaps but lacked
  the test's end condition. The existing public challenge states that AT-03
  supplies the final sequence after a wait. The proposal adds one sentence
  per locale to the implemented `technical-continuity` section. It makes no
  general protocol guarantee. The challenge itself remains outside retrieval.

Replayed the five recorded RAG-08 source, section and rank orders through the
integrated Terra server factory with synthetic IDs, distances, usage, ledger,
vector, RPC and generation. Where a repeated section allowed multiple row
assignments, all compatible primary orders gave the same selected ranks.
These are offline packing and validation observations.

| Case          | Retained ranks | Generation bytes | Observation                                                                                                                                                        |
| ------------- | -------------- | ---------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1            | 4, 1, 2, 3     |            5,804 | Employment first. Recorded text with reconstructed IDs resolved to the CV and project.                                                                             |
| Q6            | none           |                0 | Unsupported API detail stopped before counting or generation. No citations.                                                                                        |
| Q9            | 1, 2           |            4,502 | Illustrative draft contrasts assessment interfaces with component optimization and mentoring. Both employment citations resolved. Missing employer support failed. |
| Q13           | 2, scoped 3    |            4,130 | One vector, two reads. The project-only draft retained explicit paid-work uncertainty.                                                                             |
| Q16 published | 1, 2, 3, 4     |            6,118 | Recorded text replayed. The closing signal was missing from the packed evidence.                                                                                   |
| Q16 proposed  | 1, 2, 3, 4     |            6,298 | The complete added sentence appeared in e2. An illustrative answer using it resolved to the continuity anchor.                                                     |

The candidate replay holds order fixed. It cannot measure future recall,
generator behavior or naturalness. Structural checks cannot guarantee
semantic entailment, a useful comparison or the absence of every implied
technology-to-task link.

## Private editorial review

The candidate identifier stays in the private review.
Both decisions are null. The normal project review workspace holds the
complete proposal, assets, evidence mapping and localized technical review.
Use the private status file for paths and URLs. The workspace is temporary.

Used `project:review` fields, prepare, status and open. Fixed two review
defects. The presentation snapshot now includes the public chat profile
imported by the homepage. Preparation preserves identical manifest bytes
when the registration is unchanged. Re-derived the ID and compared 121
presentation hashes, the baseline, proposed source, manifest, two images
and three current CV/PDF input hashes. Only the continuity text and its two
translation source hashes differ. All nine loopback home, detail and CV pages
returned 200 with the review ID. Each detail page contained its exact addition
once and both anchors. Invalid host and cross-site fetch returned 403.
All three candidate citations resolved. Six wrong-release or wrong-source
checks failed closed. No approved checkout content changed.

## Integrated controls

- Unconfigured and hosted staging paths still select Gemini 3.5 Flash-Lite
  MINIMAL. The example targets gpt-6.1-terra medium, Standard foreground,
  store disabled, no tools. The compiled public profile, server model, tier
  and privacy gate must agree. Tested both sets of localized provider links,
  notices and network descriptions. No client switch or automatic failover.
- Screen current input and history before embedding. Keep only clean paired
  history for both counts and generation. Preserve private refusals and
  indirect retry handling. Test synthetic inputs only.
- One shared 20-second deadline and abort signal, one embedding, eight
  primary rows and at most one 20-row technical read for the selected project
  when explicit coverage is missing. Both reads enforce release, fingerprint,
  filters and authorization. Only returned complete evidence can support
  claims. Recheck final cited IDs, excerpts, approved sources and anchors.
- At most four chunks, 12,288 serialized provider bytes, 16,384 request bytes,
  4,096 counted input tokens, 1,024 combined output tokens and 80 words.
  One bounded reduction. Terra budgets each count after actual Voyage usage,
  prices cache reads and writes separately and counts reasoning once.
  Gemini accounting is unchanged. A missing settlement retains the full
  USD 0.02 reservation. The monthly limit remains USD 5. Counting allowances
  remain conservative estimates.

## Verification and release gates

795 focused Vitest checks passed across 15 files. The 12 suites for selection,
employment claims, retrieval, boundary, privacy, both adapters, Gemini counts,
production security, Upstash, client and projects passed 630. The full answers
suite passed 144, selected citation checks passed 15 and the six provider
notice checks passed. Used the existing offline fixture timer allowance for
Python setup, with no change to application or CI limits. Strict TypeScript
(`tsc --noEmit --incremental false`), focused ESLint, Prettier and
`git diff --check` passed. No browser, full build or live test.

1. Verified 12 pinned inputs against release
   `95625627a3fc7fa23ccf0be1a7e2ee7949b4b946e7d7c3d12e9017fe8e490d60`.
   Installed interpreter checks and offline uv discovery found no Python
   3.14.5. Both actual 3.14.10 preparations yielded 63 groups and 74 chunks.
   All control bodies and materialized texts matched the pin. One group
   changed locally, with continuity increasing from 218 to 253 local tokens.
   The runtime affects the fingerprint. All 63 group hashes and 74 input
   hashes differ from the pin even for the control. Reproduce in the pinned
   runtime and verify store-backed workload and cost before M2-13 approval.
2. The ignored checkout PDF set is stale in all three locales. Verify and
   reuse the matching receipt-bound archive set in release preparation.
   This finding says nothing about deployed PDF validity. Recheck candidate
   identity against the integrated revision and retain an eligible previous
   artifact, corpus and PDFs for rollback. Editorial and release decisions
   remain separate and pending.
3. Terra activation requires separate release configuration review, matching
   build and runtime, human privacy review, current pricing, counting terms,
   account and quota checks and explicit authorization. For Gemini rollback
   use a matching approved build and profile without the Terra tier. Preserve
   ledger namespace and epoch. No hosted readiness or rollback was exercised.
