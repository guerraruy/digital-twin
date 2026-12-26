# RAG-08 · Local retrieval and answer review

December 26, 2026. Local changes only. No live services, credentials, database,
new vectors, publication, deployment or changes to editorial inputs, providers,
limiter, CI or the active release. RAG-07 remains the measured baseline.
Reused the installed TypeScript, Vitest, ESLint, Prettier, Python preparation
and pinned local tokenizer under the existing tooling approval.

## Q13 and the search boundary

The frozen release was
`95625627a3fc7fa23ccf0be1a7e2ee7949b4b946e7d7c3d12e9017fe8e490d60`.
All 12 registered input hashes matched. The actual first eight results, in
order, were RSP employment, AeroTest Lab architecture, Help Lightning, Avatria,
Chegg, the agentic engineering course's week 3, MuseumLens AI frontend and
Digital Twin architecture. Only rank 2 was selected. Its body establishes
.NET service responsibilities. The C# flight model is a separate indexed
passage outside the eight. Reordering those eight cannot supply it.

The existing restricted retrieve_chunks RPC accepts exact source_id and
evidence_kind filters and a limit of 1–20. It checks ready release, embedding
fingerprint and current approval. It has no technology search or section
filter. The initial search remains capped at eight as in specification §10.
The local RAG-08 extension permits **one** additional project-scoped read
beyond that initial window under the same admission and deadline.

1. Run existing selection on verified candidates. Only a nonempty selection
   from a single project qualifies. No job, comparison across selected
   projects or empty professional result is converted to a project search.
2. Identify directly requested tools using the matching approved stack,
   preserving identifier punctuation and ignoring trailing numeric versions.
   Match the tools against returned bodies. Keep the first passage and move
   rows that add missing coverage ahead of repeats.
3. Only for a full first window with remaining gaps, reuse the request-local
   query embedding and signal to ask for up to 20 project_technical rows
   from that one source. The maximum is 28 rows across two calls, including
   repeats. Revalidate each batch through the same retriever and citation
   checks. Reject mismatched document or conflicting identities. Ignore
   repeats and add only passages covering a missing tool. Supplemental
   rankSourceId distinguishes source-local rank from the initial rank.
4. Pack at most four complete chunks. An overflow can still drop the last
   passage. Only final selected IDs are eligible and cited rows undergo
   fresh authorization. Single-project claims about catalogued technologies
   also require cited body support when the project name is implicit.
   Catalog membership never provides implementation evidence.

The extra search can add latency and fails closed on invalid results. No
seed, no matching stack term, an alias, a project beyond 20 passages or a
tight context budget can still leave a gap. A tool and a task co-occurring
in separate passages do not establish that the task used that tool.

## Offline replay

Replayed the 16 original questions, locales and empty histories through
createServerAnswerGenerator with the pinned public descriptors, synthetic
admission and fully mocked transports including fixed counts. The primary
orders came from RAG-07 source, section and rank records. Local IDs,
distances, vector and secondary ordering were fixtures. Several course
sections have both syllabus and progress records. Checked all consistent
assignments for the initial selection ranks, including both alternatives at
Q13 rank 6. The server replay used one representative assignment per question.
This cannot reconstruct a unique historical course chunk from section alone.

- The other 15 questions retained the recorded primary selection ranks.
  Only Q13 used the extra read. Across the 16 cases the mocks observed
  16 query calls, 17 RPCs, 15 counts and 15 generations. Q6 returned the
  localized no-evidence response before counting or generation. No employer
  implementation was borrowed from course or project material.
- Q13 used initial rank 2 and a deliberately last-place flight passage
  (10 of 10 in the filtered fixture). The full Terra request measured
  4,130 bytes. A manually authored draft separating service and model
  responsibilities and acknowledging unknown paid status resolved both
  citations. An architecture-only citation cannot support C#.
  Forced count overflow in a separate test retained only architecture.
  Secondary rank and improved live recall remain unmeasured.
- Q1 retained ranks 4, 1, 2, 3 and Q9 retained 1, 2. Updated instructions
  prioritize distinct concrete contributions and direct contrasts, keeping
  stack use separate from inferred tasks. They limit caveats to material
  unanswered details and partial comparisons. The 80-word limit, attribution,
  privacy and refusal requirements remain. Three-locale illustrative drafts
  passed with both employers cited and failed with one omitted. The replay
  used mock abstentions for ordinary generation, not new model prose.
  Naturalness, actual contribution choice and provider latency need human
  review of fresh answers.

## Approved project audit

Checked every project section against the pinned chunks, claim status and
anchor. All 32 technical sections have one matching chunk each. For each
project the five presentation sections (overview, problem, functionality,
decision and challenge) stay outside the technical evidence set. Stack,
diagram, screenshots and other presentation metadata are not fallback facts.

| Project       | Sections | Technical chunks | Coverage review                                                                                                                                                                                                                 |
| ------------- | -------: | ---------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Digital Twin  |       17 |               12 | Localization, downloads, ingestion and retrieval have technical coverage. The course citation incident is detailed in technical-citation-fix.                                                                                   |
| MuseumLens AI |       15 |               10 | Source rights, illustrated and wider search, exhibitions and frontend have technical coverage. The replica attribution incident is explained in technical-data.                                                                 |
| AeroTest Lab  |       15 |               10 | The model, control, packets, gaps, test faults and storage are covered. The terminal boundary supplied by the test is missing. The presentation's explicit non-certification statement also has no direct technical equivalent. |

Coverage of a topic does not certify every presentation statement as supported.
No change to the technical-only ingestion or citation allowlists is proposed.

### Q16 disposable candidate

The original four passages were protocol, continuity, faults and testing.
They explain later packets, provisional gaps and stale readings. Silence
alone cannot confirm a missing last packet. The published challenge describes
an additional mechanism specific to the AT-03 test. It supplies the final
sequence number after the wait for late arrivals. This does not establish a
general end-of-stream protocol.

In a temporary copy only, appended the existing challenge paragraph verbatim
to technical-continuity in all three locales, refreshing just the two derived
field hashes. The presentation section stays intact. The candidate repeats
the paragraph on the expanded page, a trade-off for editorial review.
The existing Python preparation and citation checks passed. Holding the
original ranks fixed kept the technical passage at rank 2. The serialized
request grew from 6,118 to 6,351 bytes. The mock draft using that passage
resolved to the real technical-continuity anchor in every locale. The old
release rejected the new descriptor, and the candidate failed against the
old source. This tests eligibility and packing, not future ranking.

Both same-runtime preparations produced 74 chunks in 63 groups. Only
technical-continuity changed embedding input, from 218 to 273 local tokenizer
tokens. The installed Python reports 3.14.10 despite the repository pin of
3.14.5. The preprocessing digest includes the patch version. Recomputing the
digest inputs with the pinned version reproduced the original fingerprint.
All 74 unchanged control bodies and materialized texts matched the pin,
but all 63 local group hashes differ from the published baseline. **Do not
assume one billable vector or reuse across fingerprints.** Before considering
publication, reproduce the baseline in the pinned environment, review the
localized editorial change and exact candidate, verify actual store-backed
reuse and cost, and seek separate indexing and publication approval. Retain
the previous eligible artifact and corpus for rollback. No such work ran.

## Focused checks

517 distinct Vitest tests passed across seven files. Repeated checks counted
once. The five suites evidence-selection, employment-claim, retriever,
chat-boundary and contact-privacy passed 361 tests with Vitest run,
--maxWorkers=2 and --testTimeout=30000. Answers passed 141 existing tests
and three new locale cases. Twelve focused citations cases passed, filtered
to RAG, D135, multilingual claims and academic facts. Vitest startVitest
used longer in-memory fixture timers as in RAG-06. The application deadline
remained 20 seconds. Checks included scope and release mismatches, same
signal and vector, cancellation, invalid citations, packing and reduction,
both provider paths, privacy and spending. Strict tsc --noEmit --incremental
false, ESLint --max-warnings 0, Prettier and git diff --check passed.

## Smallest later live check, separate approval required

Use Q1, Q6, Q9 and Q13 once each with original wording, locale, empty
history, frozen code, current eligible release and the same private Terra
medium protocol. At most four query embeddings, four primary searches,
one permitted Q13 scoped search, four initial counts, one smaller recount
per overflow and four generations. No retries. Stop on any unplanned scope,
price or integrity change. Keep the existing per-request and aggregate
controls. Record search scope and rank, exact chunk identity and kind,
retention, validation, timing and costs privately. Compare with RAG-07
without labels. Require a concrete contribution without unsupported task
links or duration, distinct employer examples, Q6 abstention on unchanged
unsupported evidence, and separate documented service and flight-model
claims with explicit uncertainty on payment. One sample is directional.
Defer Q16 until an eligible reviewed revision contains the terminal fact.
