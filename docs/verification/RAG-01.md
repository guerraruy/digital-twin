# RAG-01 offline selection verification

Base revision `14ba9df1ed7edd2ca7f4fa417ad6f726a8802a3b`. This is local implementation evidence only.

## Replay

The session baseline supplied the measured eight candidate keys, identities, ranks and distances. For each of `14ba9df1` and `84aeabad`, the offline replay used the publication Python 3.14.5 interpreter and local tokenizer to reconstruct approved descriptors. Both corpus IDs matched their Git manifests. The in-memory retriever supplied the measured rows directly to the answer policy. The original code reproduced both previously measured serialized request digests. The changed code produced identical results across the two releases. No provider, database or hosted retrieval was used.

The question concerned experience with Next.js, in pt-BR with empty history. Ranks 1–4 were frontend skills, MuseumLens AI frontend, professional summary and Chegg employment. Each row below lists semantic ranks in request ID order, starting at `e1`.

| Policy and path  | Ranks      | Serialized bytes | Prepared bytes | Schema reserve |
| ---------------- | ---------- | ---------------: | -------------: | -------------: |
| Original normal  | 1, 2, 3, 4 |            5,399 |          7,413 |            516 |
| Original reduced | 1, 2, 3    |            4,273 |          5,451 |            511 |
| RAG-01 normal    | 4, 1, 2, 3 |            5,399 |          7,413 |            516 |
| RAG-01 reduced   | 4, 1, 2    |            4,520 |          5,787 |            511 |

Both new requests retain the employer attribution, Next.js stack, assessment workflows and modernization responsibilities. Reduction was simulated. Official counts, generated answer quality and the original historical response remain unverified.

## Focused regression

- `node_modules/.bin/vitest run tests/unit/{evidence-selection,answers,citations,employment-claim,retriever,chat-boundary,gemini-count}.test.ts` passed 372 tests across seven files.
- `node_modules/.bin/tsc --noEmit --incremental false`, ESLint with zero warnings and Prettier on the affected TypeScript files, and `git diff --check` passed.
- The D135 fixture still checks four complete bodies against both byte limits. Its three relevant React employment records now precede the skills section in semantic order. Simulated overflow exercises the three-body request too.
- Project comparison checks cover both sufficient and insufficient space. With two requested projects and only one slot after reduction, only the first prioritized source survives. Missing or excluded candidates cannot be added by selection.

Selection uses lexical matches against approved terms and retrieved text. Ambiguous phrases and unlisted aliases can be missed. General experience can use independent work alone. Explicit employment requires work evidence. The unchanged output checks can still reject project-only experience wording or accept insufficient generic CV support for an employer claim. These require separate RAG-02 evaluation.
