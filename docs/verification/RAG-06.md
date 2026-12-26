# RAG-06 local verification

Implemented locally for review on December 26, 2026. No activation, deployment,
live evaluation, credential access, hosted operations, content or indexing changes.
The original published 74-chunk release manifest and all 12 source hashes matched
the historical pin. All 18 previously fingerprinted private evaluation records,
locks and freeze files matched. Historical failures retain their original outcomes.
This report describes offline regression checks, not new model performance.

## Grounding changes

- **Q6** had no matching CV job among eight retrieved candidates. Retained the
  Q9 structured employer filter. An employer question cannot use course or
  project API details. Also rejected an unsupported API claim when the correct
  job and unrelated technical sources were cited together.
- **Q11** used technical completion language. A completed test or run in a
  project answer no longer requires course completion. Course and module
  completion need published learning progress at the claimed level. A named
  course must match the cited progress. Syllabus and project text cannot
  establish completion. Exercise claims retain their separate evidence gate.
- **Q13** contains a build question and a distinct question about paid work.
  With the recorded candidate order the only matching technical project passage
  was the second row, documenting .NET. A qualified statement that employment
  is unconfirmed may accompany supported project facts. The architecture
  citation alone cannot establish C# in a named project claim. The separate
  flight-model citation supplies that fact. An unrelated job cannot make the
  project paid work. A conjunction joining tools in a single paid-job question
  never suffices for the mixed exception in the tested English, Portuguese
  and Italian cases. The employment gate still applies.
- **Education and provenance** use final cited CV education sections. Two
  physics degrees have identical university text and different IDs and anchors.
  The tests resolve both independently, reject the wrong level and require both
  citations when claiming both. Selection, packing and reduction retain row
  identities. Source catalogs recognize subjects without supplying answer facts.
- **Instructions** retain the three locales and direct 80-word format, now
  enforcing length on output too. Guidance targets concrete contributions,
  explaining technology roles, separating jobs from projects and acknowledging
  unsupported parts. Overall experience does not establish tool-specific years.
  Recognized duration claims require direct job support. Category guidance is
  rebuilt for the actual retained evidence. No new personal facts or exceptions
  for a particular employer, project, question or technology.

The deterministic checks cannot prove arbitrary paraphrases or bind every
pronoun, date, translated course title or technology to a clause. Literal
checks can decline valid paraphrases. Comparisons still use answer-level
citations. Missing support means unknown. No private implementation or missing
terminal telemetry detail was inferred.

## Server and privacy

The production composition selects one fixed server profile. The local example
targets gpt-6.1-terra medium. Omitted settings preserve Gemini 3.5 Flash-Lite
MINIMAL, also available as explicit rollback. No client selection, failover,
retry or production imports from evaluation scripts. The shared Responses
wire code uses foreground Standard, store=false, default short cache, no tools
and a strict object with request-local evidence IDs. Only a complete terminal
draft with consistent usage can proceed to validation. Server resolution checks
the actual retained and cited rows before any answer is returned.

The static provider identity controls the provider link, localized privacy
notice and network explanation. A build/runtime mismatch fails closed. Existing
Gemini privacy approval remains compatible. Terra requires matching explicit
provider review as well as deployment and privacy approval. See
[operator guidance](../chat-provider.md) for both profiles. Human review of
the three rendered notices and actual processing terms is required before
future activation. Existing hosted automation still targets Gemini.

## Request and spending checks

- The selected provider's serialized generation body drives the 12,288-byte
  packing check for full and reduced candidates. The independent prepared
  request cap remains 16,384 bytes. Tested multibyte history at the exact
  limit where one provider fits and the other overflows. At most four complete
  chunks, 4,096 counted input tokens, one smaller recount, one generation and
  1,024 output tokens including reasoning share one 20-second deadline.
  Terra consumes a single-use count tied to the exact body and abort signal.
- Admission remains USD 0.02 with USD 5 per UTC calendar month in the same
  distributed ledger. Gemini retains its USD 0.018189 worst-case calculation.
  The 120,000-token Voyage maximum costs USD 0.0144. Terra requires a single
  valid actual embedding report before further paid steps.
- Owner-supplied Global Standard Terra rates per million tokens are USD 1
  ordinary input, 0.05 read, 1.25 short write and 5 output. Cache partitions
  are exclusive. Output already includes reasoning. Round up each operation
  to microdollars. Allow full write pricing for each count, including overflow.
  Initially hold for 12,288 count tokens. For a smaller recount allow the
  larger of 4,096 and the serialized count bytes. Stop on excess usage.
  Recheck affordability before every count and before generation using
  worst-case writes and output. One full count and full generation cost
  USD 0.01536 before Voyage. Two full counts and full generation would cost
  USD 0.02048 before Voyage and cannot proceed. The tested single-count
  boundary permits 38,666 Voyage tokens and blocks 38,667.
- Failed, incomplete or unaccounted operations retain the conservative
  reservation. Count allowances are planning assumptions, not verified
  invoices or tokenizer bounds. Confirm live tariffs, counting overhead,
  cache fields and account readiness separately before activation. Price
  review expires March 1, 2027 UTC.

## Offline verification

Reused installed TypeScript, Vitest, ESLint, Prettier, Python fixtures and T14
React guidance. No new dependencies. **726 distinct tests passed in 13 files.**

| Vitest scope under tests/unit                                                                                                            | Passed |
| ---------------------------------------------------------------------------------------------------------------------------------------- | -----: |
| evidence-selection, employment-claim, contact-privacy, rag-evaluation, chat-boundary, production-security, upstash, gemini-count, gemini |    495 |
| terra                                                                                                                                    |     19 |
| answers including 26 RAG-06 production composition cases                                                                                 |    141 |
| citations                                                                                                                                |     65 |
| portfolio filtered to RAG-06, both provider profiles in all locales                                                                      |      6 |

Used node_modules/.bin/vitest run on the listed suites and Vitest's startVitest
API for answers and citations. Slow local Python fixture preparation and the
anchor test received longer in-memory test timeouts only. No CI or application
timeout changes. Targeted reruns of affected assertions are counted once.
The actual production factory ran with synthetic environment and mocked
Upstash, Voyage, retrieval and generation transports. Checks covered screening
before provider calls, history privacy, localized refusals, cancellation,
counting and reduction, usage, ledger settlement, missing approval, mismatched
profiles, malformed answers, citations and validation before release.

Strict TypeScript used tsc --noEmit --incremental false. ESLint used
--max-warnings 0 on the affected TypeScript and TSX files. Formatting and
working-tree checks are local. No browser, PDF, full release build or live
provider tests. Production latency, provider access and answer quality remain
unmeasured for this revision.
