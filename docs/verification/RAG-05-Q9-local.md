# RAG-05 Q9 local selector correction

This offline follow-up preserves the original measurements. Q9 in the frozen
run remains `no_evidence`. Neither the frozen results nor the blind scores
were revised. There was no new retrieval, provider call or model answer.

## Diagnosis and change

The Italian question compared employment at two companies. The fallback
interpreted the company following “in” as an uncatalogued technology.
The first two retrieved employment records identify their companies in
structured attribution. Their bodies and roles do not repeat those names,
so the old subject filter dropped both records.

The selector recognizes normalized whole company names from the approved CV,
matching longer overlapping names first. It keeps company mentions separate
from technology extraction and recognizes comparison wording with an article.
An explicit tool can still match a role or body even if absent from the skills
catalog. For named employers the selector requires a retrieved employment
record with the corresponding company attribution and any applicable topic
match. A missing side gets no substitute. Each supported employer gets one
record in retrieval order before repeated roles. The same stable coverage
helper preserves project ordering.

The catalog supplies identity only. Technology matching remains lexical and
the existing multi-term matching policy is unchanged. The selector cannot
establish implicit aliases or prove how a technology was used. No change was
made to final citation checks, mixed paid-work policy, generation or limits.

## Offline evidence

The local release matched the original 74-chunk pin
`95625627a3fc7fa23ccf0be1a7e2ee7949b4b946e7d7c3d12e9017fe8e490d60`
and all 12 snapshot file hashes. An in-memory Node replay with network access
disabled for the harness used the exact recorded question and candidate order.
Rows were reconstructed from source and section with local UUIDs and ordinal
distances. The checkpoint omits original row UUIDs and distances. Q9 rank 6
maps to two course chunks, so both possibilities were tested. The employment
rows are unique.

| Recorded rank | Source and section                                                            |
| ------------- | ----------------------------------------------------------------------------- |
| 1             | canonical-cv / experience-chegg                                               |
| 2             | canonical-cv / experience-help-lightning                                      |
| 3             | canonical-cv / experience-avatria                                             |
| 4             | project-museumlens-ai / technical-verification                                |
| 5             | canonical-cv / experience-rsp-technology-do-brasil                            |
| 6             | course-ai-coder-from-vibe-coder-to-agentic-engineer / week-2-vibe-engineering |
| 7             | project-digital-twin / technical-generation                                   |
| 8             | project-museumlens-ai / technical-retrieval                                   |

Both Q9 reconstructions previously selected nothing. Both now select only
ranks 1 and 2, yielding e1 Chegg and e2 Help Lightning in a request within
the existing serialized byte limit. Both Italian citations resolved against
the pinned release. A manually authored assertion of employment at both
companies passed with both citations and failed with either one omitted.
Both Q13 reconstructions retained the original empty selection.

## Focused checks

- `node_modules/.bin/vitest run tests/unit/evidence-selection.test.ts tests/unit/employment-claim.test.ts` passed **79 of 79 tests**. The selector suite passed 60, including 17 new employer cases. The employment claim suite passed 19.
- Focused strict TypeScript with no emit, the project's ESNext and DOM libraries, ESLint with zero warnings and Prettier checks passed on the selector and its test file. `git diff --check` passed.
- Reused installed tools only. Checksums of the 18 private evaluation JSON, lock and freeze files matched before and after. Of 38 frozen application and evaluation inputs, only `lib/rag/evidence-selection.ts` changed locally.
