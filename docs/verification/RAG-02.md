# RAG-02 offline grounding verification

Local base `14ba9df1ed7edd2ca7f4fa417ad6f726a8802a3b` plus the uncommitted RAG-01 work. No model output was generated. All drafts were supplied offline.

## What changed

The final resolver still checks the model's IDs, approved release, source revisions, evidence, excerpt and locale anchors. Its verified snapshot supplies recognition labels for employers, projects and technologies. Labels can trigger checks. Only rows corresponding to the final resolved citations can satisfy them. No citations are added or replaced.

An explicit work claim needs a cited employment row. Each named employer needs its own match. Recognized role, seniority, dates and technical terms in the clause have to agree with the same row. This prevents combining a technology from one job with the employer from another. Named features and distinctive copied phrases can add requirements beyond a shared framework. The reverse check for borrowed details applies to an unambiguous single project. Project experience can stand alone with matching project evidence. The existing course, completion, exercise, quotation, safety and abstention checks remain in place.

## Acceptance comparison

An in-memory TypeScript harness used local approved descriptors and the real final citation and validation paths. It supplied the same drafts with RAG-01 selection to both versions. The earlier validator was also replayed from the base revision. Pass means a validated response. Reject means the existing safe output failure. These were deliberately chosen cases, so the counts do not estimate traffic quality.

| Draft claim                                         | Final evidence                 | Before | RAG-02 |
| --------------------------------------------------- | ------------------------------ | ------ | ------ |
| Chegg and Next.js                                   | Frontend skills                | Pass   | Reject |
| Chegg and Next.js                                   | Summary                        | Pass   | Reject |
| Chegg first, then Next.js                           | MuseumLens frontend            | Pass   | Reject |
| Chegg first, then Next.js                           | Chegg                          | Pass   | Pass   |
| Next.js App Router at Chegg                         | Chegg and MuseumLens frontend  | Pass   | Reject |
| Next.js at Chegg, App Router at MuseumLens          | Chegg and MuseumLens frontend  | Pass   | Pass   |
| MuseumLens plus insufficient evidence of employment | MuseumLens frontend            | Reject | Pass   |
| Chegg from 2020 to 2025                             | Chegg                          | Pass   | Reject |
| Product Manager at Chegg                            | Chegg                          | Pass   | Reject |
| Senior Software Engineer at Chegg from 2023 to 2025 | Chegg                          | Pass   | Pass   |
| Chegg and Next.js                                   | Help Lightning                 | Pass   | Reject |
| Help Lightning and Next.js                          | Chegg and Help Lightning       | Pass   | Reject |
| C# experience through independent AeroTest Lab work | AeroTest Lab flight            | Reject | Pass   |
| Never worked at Chegg                               | Chegg                          | Pass   | Reject |
| CV lists Next.js as a skill                         | Frontend skills                | Pass   | Pass   |
| Chegg and Next.js after reduction                   | Skills and MuseumLens frontend | Pass   | Reject |
| Chegg and Next.js after reduction                   | Chegg                          | Pass   | Pass   |

## Selection and checks

Replayed both saved rankings from [RAG-01](RAG-01.md) using local descriptors from `14ba9df1` and `84aeabad`. The ranking was previously measured. Packing and overflow were simulated offline. The current corpus also supplied the validation drafts above, with separate employer and flight fixtures where needed.

| Path    | Original ranks in request order | Serialized bytes | Prepared bytes |
| ------- | ------------------------------- | ---------------: | -------------: |
| Normal  | 4, 1, 2, 3                      |            5,399 |          7,413 |
| Reduced | 4, 1, 2                         |            4,520 |          5,787 |

Both orders and sizes match RAG-01. Chegg remained `e1` with employer, stack and responsibilities present. The prompt and answer schema were unchanged.

- `node_modules/.bin/vitest run tests/unit/{evidence-selection,answers,citations,employment-claim,retriever,chat-boundary,gemini-count}.test.ts` passed 377 tests in seven files, including multilingual corpus checks, invalid citations, abstention and simulated overflow.
- `node_modules/.bin/tsc --noEmit --incremental false` passed. ESLint with zero warnings and Prettier passed on the affected TypeScript files. `git diff --check` passed.

## Limits and follow-up

The flat answer and ID list cannot establish which ID the model intended for each sentence. Lexical matching can miss pronouns, aliases, translated or invented duties, implicit negative claims and unfamiliar titles. Two dates are interpreted as employment endpoints. Relative tenure, narrower assignments, mixed clauses, names shared with other terms, or mentions of collaborators' roles can yield incorrect decisions. A stack match alone cannot verify how a tool was used. Literal transfer checks can catch copied wording but cannot prove paraphrases. Project attribution checks do not verify every project fact. Actual model compliance and historical output remain unmeasured.

For RAG-03, request one explicitly named subject per claim, an employment example first when supported, separate stack and responsibility statements, independent work labeled separately and evidence gaps expressed without asserting absence. Request only supporting IDs. Review per-claim ID bindings and typed technology or responsibility fields separately if stronger guarantees become necessary. No prompt, contract, provider or indexing change was made here.
