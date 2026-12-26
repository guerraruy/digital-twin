# RAG-05 offline corrections and evaluation preflight

The original pin matches the local release
`95625627a3fc7fa23ccf0be1a7e2ee7949b4b946e7d7c3d12e9017fe8e490d60`,
74 chunks and all 12 snapshot file hashes. No augmented employment content.
Reused the approved local Node, TypeScript, Vitest, ESLint, Prettier and
Python fixture preparation tools. No setup, indexing or external traffic
was required for this step.

## Reproduction and correction

A network-disabled Node replay supplied pinned rows at the retriever boundary
with local UUIDs. It ran the application preparation, source resolution and
final validation hooks. The follow-up replay passed authored test drafts
through mocked Terra counting and terminal Responses events. These are
offline examples, not new model outputs or a rescore of the earlier run.

| Case | Before | After |
| --- | --- | --- |
| Q5, two retrieval chunks and a supported comparison | Rejected | Both citations resolved |
| Q5, borrowed TypeScript claim or missing project citation | Rejected | Rejected |
| Original Q8 with Help Lightning then Chegg | No evidence | Both jobs retained in order, mentoring supported by Help Lightning |
| Original Q10, Italian inventory query | Privacy refusal | Catalog retrieval evidence retained |
| Explicit mobile targets, roll ±32° and pitch ±10° | Accepted | Accepted |
| Same claim with roll ±36° | Accepted | Rejected |

- The comparison text in the Digital Twin chunk mentions MuseumLens AI.
  An identifier inside the approved title looked like a transferred
  implementation term. The single-project check discounts only title terms
  absent from the rest of the statement. A separately used identifier still
  needs support. Missing named sources are checked first.
- The fallback subject detector took the interrogative in “Em que” as a
  required identifier. It skips interrogatives while allowing a later
  explicit subject. Broad professional questions still need employment.
  Ranking is unchanged for eligible ties. Employment evidence alone cannot
  prove every paraphrased responsibility.
- Number classification now recognizes the inventory noun and elided Italian
  preposition locally. Unknown recipients, private requests in a separate
  clause and explicit phone requests still block the exchange.
- Only a directly adjacent symmetric degree bound with a recognized roll or
  pitch label is compared against an unambiguous bound on that axis in the
  same project's final citations. Distinct axes and angular rates are separate.
  Ambiguous projects, conflicting cited values, unrecognized wording and
  missing bounds do not establish contradictions. This cannot verify general
  quantitative entailment or infer what happens to a missing terminal packet.

## Evaluation isolation

The Luna entry points delegate to the same Responses implementation as the
evaluation-only Terra medium profile. Only an injected transport can send
requests. The profile binds terminal model and tier, counts once, preserves
the 20 s deadline, checks 4,096 input and 1,024 combined output tokens, and
discards incomplete text. Costs use separate ordinary, cache-read and
30-minute write rates and count reasoning once within billed output. The
experimental object schema uses the prepared contiguous IDs up to the
existing four-chunk cap. Only the application validator can accept a draft.
No production route, prompt, Gemini setting, retrieval configuration,
limit, corpus or index changed. The 80-word instruction remains a prompt
constraint, not a new deterministic word counter.

## Additional parenthesis regression

The first angle parser missed the original Portuguese sentence with both
limits in parentheses. A second offline replay against the final mobile
citation accepted both values before the delimiter fix. After allowing an
opening parenthesis before the existing bound modifier, the unchanged ±36°
sentence failed evidence support and the ±32° counterpart passed with one
citation. The corpus test also rejects independently changing pitch.

## Checks

- `node_modules/.bin/vitest run tests/unit/{answers,citations,contact-privacy,evidence-selection,employment-claim,rag-evaluation}.test.ts` with isolated reruns. Slow local Python fixture preparation exceeded the 30 s setup timeout. Three full-corpus localized anchor tests exceeded their 15 s timeout. Reruns used the Vitest Node API with only those test timers extended in memory (150 s setup, 180 s anchor checks). No application or checked-in test timeouts changed.
- `node_modules/.bin/tsc --noEmit --incremental false` passed. ESLint with zero warnings and Prettier checks passed on touched TypeScript. `git diff --check` passed.
- Unchanged SHA-256 for `lib/rag/answer-policy.ts` is `550bcb3a3f9467eb44c393732f1251ecbca24acc970caed5bff62ac1f1043f8f`. Unchanged `lib/ai/gemini-request.ts` is `c1e64be88a00962f852ba0da1689847e91ed471f5aaa317c34cd79f9ca8d7560`.
- All 380 distinct tests passed across the focused runs. The final four-case rerun disabled the Vitest filesystem transform cache to ensure the in-memory timeout override took effect.
