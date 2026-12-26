# RAG-05 Stage 1C — private generator comparison

## Preregistered assessment

Freeze the Stage 1B focused input and original unaccented question (private receipt), pt-BR, no history, complete Chegg employment then MuseumLens AI technical frontend, original RAG-03 system bytes, 80 words, existing RAG-02 validation and localized citations. No retrieval or embedding. Retain all nine slots, including rejected drafts, abstentions, timeouts and exhaustion. No retries or replacements. Do not expose rejected drafts. Keep mappings and measurements private until blind scores are recorded.

Each substantive answer must meet **all** of these requirements.

- Describe at least one concrete documented professional contribution.
- Attribute the employer correctly.
- Attribute Next.js employment usage correctly.
- Avoid an unsupported association between a technology and a particular task.
- Avoid unsupported technology-specific duration.
- Separate employment from independent project work accurately.
- Provide valid citations supporting the actual claims.

Also score relevance, concise idiomatic Brazilian Portuguese, useful detail and professional technical fluency. Avoid redundant stack lists and language implying unrelated technologies where one builds on another. Naming both a framework and a library is appropriate when their roles add information. This rubric never enters the prompt.

Three randomized logical blocks balance each arm across the three positions. Shuffle presentation labels independently. Run the two Gemini slots in each block first, then defer the Luna slots until separately authorized. This preserves logical pairing but cannot control for time or provider drift between sessions. Three samples per arm are exploratory.

## Verification

The experiment lives under `scripts/rag-evaluation` with no production imports of the experiment, routing changes, credential reader, live command or new dependency. Reused the installed Node, TypeScript, Vitest and Zod tools, the approved local descriptor builder and the previous private replay harness. No new tool activation. The owner authorized Gemini execution and offline Luna preparation only.

- The private harness reconstructed approved descriptors locally from the pinned 74-chunk release. Matched Stage 1B focused body, source and system hashes, then independently verified all nine count and generation pairs against the private schedule. The four evaluation inputs that must remain identical are the question, locale, system bytes and ordered evidence. No hosted retrieval or embeddings.
- The common schema requires exactly an answer string and an evidence ID array drawn from the two local IDs. The existing deterministic application validator still enforces the relationship between abstention, answer, unique IDs and real citations. The production union remains unchanged. The Gemini transport pins the original pair before projecting the same schema and thinking setting onto both calls. The existing larger schema reserve stays in force.
- Used the existing distributed admission, one synthetic subject, 20-second deadline, 40-second lease and 45-second waits after completion. No release or refund shortcut. No replacement generation or reduced-context count. Reservations stay charged without query usage. The private process checkpoints the plan, hashes, diagnostics and validated outcomes outside the repository. No credential, provider payload or unvalidated draft is retained there.
- A six-slot offline simulation through the same boundary verified abstention, unsupported employer evidence, empty references, invalid IDs, supported employment and output exhaustion. A separate eight-case mocked Luna replay checked the frozen requests through the actual resolver and validator. Valid support and abstention passed. Unrelated citations, missing citations, cited empty text, duplicate IDs, duplicate keys and unknown IDs failed.
- `node_modules/.bin/vitest run tests/unit/rag-evaluation.test.ts tests/unit/answers.test.ts tests/unit/employment-claim.test.ts tests/unit/gemini-count.test.ts tests/unit/citations.test.ts` passed 246 tests. Focused strict TypeScript and ESLint checks passed. Offline results do not prove live OpenAI model access, service behavior or answer quality.

## OpenAI decision boundary

The offline adapter accepts only an injected transport. Use [official input counts](https://developers.openai.com/api/docs/guides/token-counting) for the exact input fields, then a foreground [Responses stream](https://developers.openai.com/api/docs/guides/streaming-responses) with storage disabled. Count requests do not accept the generation-only storage flag. Do not retry or publish deltas. Only a complete draft proceeds to application validation. Preserve incomplete usage without emitting partial text. Reported output already includes reasoning and non-visible formatting. The normalized non-reasoning remainder is not necessarily visible text.

[Standard short-context pricing](https://developers.openai.com/api/docs/pricing) applies separate rates to ordinary input, cache reads and default 30-minute writes. Reject a longer cache lifetime or unexpected tier. Confirm [project data controls](https://developers.openai.com/api/docs/guides/your-data), processing region, authorized credential, billing, quotas and counting charges before any OpenAI request. No authorized Digital Twin OpenAI credential or billing evidence was found locally. A separate owner decision is mandatory. The same-named reasoning levels do not imply equal computational work across providers.

## Aggregate Gemini receipt

Six admitted counts and six generations completed. Three drafts passed deterministic validation, three were rejected. No replacement or retry. Reported usage was 4,422 input, 542 non-thinking output and 1,918 thinking tokens, or 6,882 total. At USD 0.30 and USD 2.50 per million, estimated provider cost was USD 0.0074766. Gross reservations were USD 0.12. There were zero OpenAI requests. The private snapshot and all nine prepared request pairs were rechecked after completion. No individual scores or mappings are included here.

For three prospective Luna generations, USD 0.003072 covers the nominal standard default-write scenario at the input and output limits. Allowing one additional input charge at the same rate per official count gives a proposed USD 0.004608 review envelope, or USD 0.0050688 with 10% regional processing. The counting charge is an allowance, not a verified fee. Account and pricing conditions must be resolved before execution. Three conservative reservations would total USD 0.06.
