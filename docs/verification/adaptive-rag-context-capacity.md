# Adaptive RAG context capacity verification

## Spending envelope

Before implementation, the approved pricing configuration matched the retained
production release receipt. Gemini 3.5 Flash-Lite input is US$0.30 per million
tokens and generation, including thinking, is US$2.50 per million tokens.
Voyage Context 4 is US$0.12 per million tokens. The existing production check
requires the default chat limits, and the retained release receipt had no
overrides for these limits.
[Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) ·
[Voyage pricing](https://docs.voyageai.com/docs/pricing)

| Maximum usage reserved                                                | Cost in micro-USD |
| --------------------------------------------------------------------- | ----------------: |
| 4,096 counted Gemini input tokens, including the schema reserve       |             1,229 |
| 1,024 Gemini output and thinking tokens combined                      |             2,560 |
| 120,000 Voyage query tokens under the existing conservative allowance |            14,400 |
| Total after rounding per provider                                     |            18,189 |
| Remaining under the 20,000 micro-USD reservation                      |             1,811 |

The per-request reservation remains US$0.02 and the calendar-month limit
remains US$5. The 20-second deadline covers the same provider call limits.
The implementation retains the official count, including the 255-token schema
reserve, and permits one smaller count on overflow. Only the exact request
that passed counting can generate an answer.

## MuseumLens comparison replay

The replay used the eight recorded ranks and distances for the English
comparison from revision `620eccd8ac052ba182ef85e74fbd0a731debecc8` and corpus
`408dd4499d7d43fad7a6f7b1deb7f187625520eb82a71e0b9da8ad7ee521c1ae`.
It reconstructed the exact source descriptors with the publication
interpreter and local tokenizer and matched the original three-chunk
serialized body digest
`57b06b3eb680d38a67ddf4c0c5533e32fd562bd98b19db75b2ef180cd05876c8`.
The original request measured 7,133 serialized bytes and counted 1,187
tokens before the schema reserve. The revised packer accepted ranks 1–4 in
the original order, with all four evidence bodies intact.

| Rank | Project       | Section                  |
| ---- | ------------- | ------------------------ |
| 1    | Digital Twin  | `technical-architecture` |
| 2    | Digital Twin  | `technical-decisions`    |
| 3    | MuseumLens AI | `technical-architecture` |
| 4    | MuseumLens AI | `technical-evaluation`   |

The four-chunk body was 9,056 serialized bytes, below the 12,288-byte
planning target. The prepared request was 15,097 bytes, below the separate
16,384-byte guard. With two 800-character history messages, the serialized
request was 10,733 bytes and the prepared request was 16,754 bytes. The
prepared-request guard dropped the history and retained the four chunks.
A mocked count and generation exercised the exact request and verified
that `e4` resolved to the fixture chunk version, its literal excerpt, and
`/en-US/projects/museumlens-ai#technical-evaluation`. The rank-four version ID
was supplied by the replay fixture because the original run did not cite it.

Live Gemini counts for the larger prompt, answer quality and latency remain
unverified. The replay used recorded retrieval and made no provider calls.

## Focused regression verification

All 225 focused context, count, citation and spending checks passed with
`npm test -- tests/unit/answers.test.ts tests/unit/gemini-count.test.ts tests/unit/production-security.test.ts tests/unit/citations.test.ts`.
The tests exercise the production ceiling and schema reserve, the four-to-three
fallback with mandatory CV evidence, rejection of references removed by
fallback, rejection before generation on repeated overflow, the approved
spending envelope, and citation identity and localized destinations.
