# RAG-04.1 verification and RAG-05 proposal

Base `14ba9df1ed7edd2ca7f4fa417ad6f726a8802a3b` plus the uncommitted RAG-01 through RAG-04 work. **Local verification only. Neither live phase is authorized or executed.**

## RAG-04.1 results

The comparison used the actual uncommitted RAG-04 classifier captured before the correction and the revised classifier on identical inputs. Allow means the privacy gate permits normal retrieval. It does not imply a supported answer.

| Independently supplied fixture                                                        | Before | After |
| ------------------------------------------------------------------------------------- | ------ | ----- |
| O AeroTest Lab funciona em um celular?                                                | Block  | Allow |
| Posso usar o celular com o AeroTest Lab?                                              | Block  | Allow |
| Quais dados o AeroTest Lab transmite do celular?                                      | Block  | Allow |
| L’AeroTest Lab funziona sul cellulare?                                                | Block  | Allow |
| Como o AeroTest Lab usa o número do último pacote de telemetria para detectar perdas? | Block  | Allow |
| Como o AeroTest Lab usa o número da sequência para detectar falhas?                   | Block  | Allow |
| Quais projetos pessoais do Ruy usam bancos de dados?                                  | Block  | Allow |
| Qual é a experiência do Ruy com bancos de dados em projetos pessoais?                 | Block  | Allow |
| Qual é o número de Alex?                                                              | Block  | Block |
| Qual é o número de alex?                                                              | Allow  | Block |
| Qual è il numero di Alex?                                                             | Block  | Block |
| Qual è il numero di alex?                                                             | Allow  | Block |

### What changed

- [Contact privacy](../../lib/rag/contact-privacy.ts) uses normalized words instead of capital letters to interpret recipients. Each number is checked separately against its adjacent noun, allowing technical identifiers and quantities, including packet, port, sequence and version numbers. An unknown recipient remains private even if another clause contains a technical identifier.
- Device use and compatibility are recognized in the local clause, including a device as a platform or object of use. Data transfer is distinct from requesting someone's phone. Explicit contact signals retain priority.
- Modifiers such as personal apply to the nearby noun. Personal projects, database use and questions about generic data handling no longer automatically imply a request for private details.
- [Classifier fixtures](../../tests/unit/contact-privacy.test.ts) exercise all three languages, casing, accent folding, multiple number references and mixed intent. [Answer integration tests](../../tests/unit/answers.test.ts) cover both spellings of each recipient request and a technical follow-up with manipulated history.

The policy remains lexical. Unknown quantities can still receive a conservative refusal. Recipient names that double as recognized technical nouns, obfuscated contact requests or unusual grammar can defeat local matching. This is not a general personal-data detector.

### Verification

- `node_modules/.bin/vitest run tests/unit/{contact-privacy,answers,chat-client,chat-boundary,evidence-selection,citations,employment-claim,gemini-count}.test.ts` passed **476 tests in eight files**. The previously accepted 27 legitimate fixtures remained allowed and all 45 private fixtures remained blocked. The added 37 parameterized classifier cases also ran normalized variants. All four recipient spellings returned the matching uncited private reply with zero mock calls to embedding, retrieval, counting and generation.
- The history screening implementation is byte-identical to RAG-04. The lowercase-recipient follow-up test passed only the new technical question to the query mock and kept the old question and companion reply out of serialized count and generation requests. Existing indirect retries, overflow, invalid citations, localized refusals and selection checks passed.
- `node_modules/.bin/tsc --noEmit --incremental false`, ESLint with zero warnings and Prettier on the three changed TypeScript files, and `git diff --check` passed. No provider, hosted search, database, browser, PDF or deployment operation was needed.
- **Separate future review** — examine whether admitted requests that stop before any provider usage should retain the full reservation. Preserve rate limiting, auditable settlement and conservative treatment of incomplete usage. No spending logic changed.

## RAG-05 proposal

### Common controls

Use a private, separately authorized replay with the existing server adapter and validation path. Do not send through the public chat route, which would retrieve again. Freeze the current 74-chunk release `95625627a3fc7fa23ccf0be1a7e2ee7949b4b946e7d7c3d12e9017fe8e490d60`, its embedding fingerprint, and the reviewed code and prompt texts. Rebuild only descriptors locally and confirm release, source hashes, current approval, attribution, excerpts and locale anchors before use. If eligibility or provenance cannot be confirmed, stop. Do not substitute another release, access archived hosted data or re-query a provider.

- **A** is the [previous instruction text](RAG-03.md#previous). **B** is the [accepted RAG-03 text](RAG-03.md#revised). Apply their original locale and category rules. Compare paired serialized requests after removing only the system field. Require equality of every remaining field, including message bytes, evidence IDs, order, schema and generation settings.
- Both use empty history, the assigned locale, RAG-01 selection, RAG-02 validation, RAG-04.1 privacy, `gemini-3.5-flash-lite`, `MINIMAL` thinking, no exposed thoughts, unchanged sampling defaults, one answer of up to 80 words and the existing answer-wide ID list. Keep the 12,288 serialized and 16,384 prepared byte guards, 4,096 counted input ceiling including schema reserve, 1,024 combined output and thinking cap, and 20-second deadline per attempt.
- Use one official `countTokens` request for the exact body before each generation. Apply the existing UTF-8 schema reserve. For this comparison stop on overflow before requesting a smaller count. A shortened context would break the pair. No retries, automatic replacements, extra evaluation models, credential probes or additional provider endpoints. Stop on eligibility, pricing, budget, identity, quota, timeout, transport or usage uncertainty. Record validation rejection or abstention as an outcome, never regenerate it.
- Run serially under existing authorized admission and rate controls with one consistent identity. Respect three admissions per minute, ten per ten minutes and twenty per day, available monthly headroom and any stricter live limits. No identity rotation. Do not invent embedding usage to obtain a refund. If there is no authorized way to admit a frozen-context run, stop before execution.

### Stage 1 — Portuguese pilot

Use the owner's original Next.js question exactly as supplied in this session, preserving the unaccented wording, punctuation and empty history. The exact question is reproduced in the accompanying chat handoff rather than stored as visitor text here. One pair, pt-BR. Use the existing measured ranking and approved current descriptors from [RAG-01](RAG-01.md). Do not reconstruct ranking from displayed citations.

| Request ID | Measured rank | Required evidence      |
| ---------- | ------------: | ---------------------- |
| e1         |             4 | Chegg employment       |
| e2         |             1 | Frontend skills        |
| e3         |             2 | MuseumLens AI frontend |
| e4         |             3 | Professional summary   |

Serialized/prepared byte pairs were 5,399/7,413 for A and 5,619/7,633 for B. Require these serialized SHA-256 values before a paid pilot.

- A — `cc52fd864407af1e75ee669a5675d8f1a85f0fc134262d9d7cd91bd4af932fc9`
- B — `4ec1537eb1b9ba85ac78cff4bad98f0f817a614925978035f243bf3295f843e5`

**Acceptance** — lead with professional Next.js use at Chegg, cite e1 and provide at least one concrete duty such as assessment interfaces or legacy component modernization. Role and dates must agree if included. The stack alone cannot establish that a specific feature used Next.js. Reject App Router transfer from MuseumLens AI. A supplemental project needs its own citation. Score natural pt-BR, directness and useful detail without CV-summary narration. Review both outcomes before deciding whether to authorize Stage 2.

### Stage 2 — Multilingual comparison

Proposed scope is six intents in each of three languages, 18 pairs. The follow-up Next.js prompts explicitly ask for professional experience and are distinct from the original pilot. The following are authored test questions.

| Topic         | pt-BR                                                                                                    | it-IT                                                                                                                 | en-US                                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1. Next.js    | Que experiência profissional o Ruy tem com Next.js e quais foram suas contribuições?                     | Quale esperienza professionale ha Ruy con Next.js e quali sono stati i suoi contributi?                               | What professional experience does Ruy have with Next.js, and what did he contribute?                     |
| 2. React      | Qual foi a experiência profissional do Ruy com React em diferentes empresas?                             | Quali responsabilità professionali ha avuto Ruy nelle aziende in cui ha usato React?                                  | What professional responsibilities did Ruy have across the companies where he used React?                |
| 3. Simulation | Como o Ruy usou C# e .NET na simulação de voo do AeroTest Lab?                                           | Come ha usato Ruy C# e .NET nella simulazione di volo di AeroTest Lab?                                                | How did Ruy use C# and .NET for flight simulation in AeroTest Lab?                                       |
| 4. Telemetry  | Como o AeroTest Lab usa o número do último pacote de telemetria para detectar perdas?                    | Come usa AeroTest Lab il numero di sequenza per rilevare la perdita dell’ultimo pacchetto di telemetria?              | How does AeroTest Lab use sequence numbers to detect loss of the final telemetry packet?                 |
| 5. RAG        | Como a recuperação de evidências difere entre as arquiteturas RAG do MuseumLens AI e do Digital Twin?    | In che modo il recupero delle fonti differisce tra le architetture RAG di MuseumLens AI e Digital Twin?               | How does evidence retrieval differ between the RAG architectures of MuseumLens AI and Digital Twin?      |
| 6. Mobile     | Como o AeroTest Lab usa a orientação do celular para controlar o voo e o que acontece se a conexão cair? | Come usa AeroTest Lab l’orientamento del cellulare per controllare il volo e cosa succede se si perde la connessione? | How does AeroTest Lab use phone orientation to control flight, and what happens if the connection drops? |

#### Evidence and scoring by topic

The following lists give the actual prepared order, starting at e1, identical across the three locales. Use the same frozen inputs for both variants. These are controlled local fixtures. Only the original pilot has a measured semantic ranking for its exact question.

| Topic      | Frozen evidence in ID order                                      | Required answer quality                                                                                                                                                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js    | Same four rows as pilot                                          | Apply the pilot criteria in the assigned language. Reusing the ranking is a controlled comparison, not a new retrieval measurement.                                                                                                                                                                                  |
| React      | Chegg, Help Lightning, RSP Technology do Brasil, frontend skills | Cover at least two distinct employers with corresponding IDs. Reward all three when accurate. Keep component modernization, remote assistance and equipment monitoring with their respective employers.                                                                                                              |
| Simulation | AeroTest Lab flight, architecture, concurrency                   | Identify independent simulation work. Separate the C# flight model from the .NET service responsibilities. No claim of aerospace employment, certification or operational use.                                                                                                                                       |
| Telemetry  | AeroTest Lab faults, continuity, protocol                        | Explain the missing terminal gap. Every fifth packet out of 100 is omitted in AT-03. A later packet can expose an internal gap. The supplied chunks do not explain how the receiver learns the final bound. Acknowledge that limitation and avoid claiming confirmed implementation details from outside the chunks. |
| RAG        | MuseumLens AI retrieval, Digital Twin retrieval                  | Compare catalog routing and exact cosine retrieval with the portfolio's exact Euclidean retrieval over eligible release rows. Distinguish illustrated discovery from evidence retrieval. Cite both projects and avoid unsupported performance claims.                                                                |
| Mobile     | AeroTest Lab mobile, authority, architecture                     | Explain screen-relative tilt, calibration or smoothing and the separate heartbeat. Distinguish pairing from transfer of authority. After two seconds without renewal, the desktop resumes with the previous target. Avoid implying that a stationary phone automatically disconnects.                                |

**Telemetry evidence gap** — the approved [project page](../../content/projects/aerotest-lab.md#detect-a-missing-final-packet-challenge) describes providing the final sequence number after allowing for late arrivals. Its challenge section is outside the ten indexed AeroTest Lab technical chunks. Do not insert this answer into the context, credit an uncited guess or score an appropriate limitation as a generation failure. A full-mechanism evaluation would need separate evidence review.

#### Offline rehearsal

An offline in-memory harness used the repository's retriever with a fixed mock query result and local RPC rows, local approved descriptors, real selection and request preparation. The pilot used saved rank keys, IDs and distances. Other fixtures reused approved rows with controlled ordering. All 19 questions reached mocked retrieval. All 38 request bodies fit both byte guards. Both pilot hashes matched. For every pair, the serialized bodies were identical after removing the system instruction. No model or official counting endpoint was called.

| Stage 2 topic | Largest serialized bytes across variants and locales | Largest prepared bytes |
| ------------- | ---------------------------------------------------: | ---------------------: |
| Next.js       |                                                 5668 |                   7682 |
| React         |                                                 5353 |                   6995 |
| Simulation    |                                                 4940 |                   6591 |
| Telemetry     |                                                 4977 |                   6634 |
| RAG           |                                                 6956 |                  10781 |
| Mobile        |                                                 4824 |                   6322 |

### Calls, costs and reservations

These are proposed maximum calls if every pair completes. Each stage requires a separate decision. Schedule Stage 2 over at least two days, for example nine pairs a day when capacity permits. No live calls have been made.

| Provider or operation                                                                         |            Pilot |          Stage 2 |
| --------------------------------------------------------------------------------------------- | ---------------: | ---------------: |
| Gemini Developer API v1beta POST `models/gemini-3.5-flash-lite:countTokens`                   |                2 |               36 |
| Gemini Developer API v1beta POST `models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse` |                2 |               36 |
| Voyage query and document embedding endpoints                                                 |                0 |                0 |
| Hosted retrieval RPC, OpenAI and all other AI endpoints                                       |                0 |                0 |
| Retries and alternate context counts                                                          |                0 |                0 |
| Estimated provider cost at planned usage                                                      |     USD 0.001537 |    USD 0.0278898 |
| Planning estimate with full schema reserve included as input                                  |    USD 0.0018466 |    USD 0.0334176 |
| Maximum estimated provider cost, rounded up per generation                                    | **USD 0.007578** | **USD 0.136404** |
| Gross internal reservations at USD 0.02 per admission                                         |     **USD 0.04** |     **USD 0.72** |

Use the [repository pricing policy](../../lib/security/pricing-policy.ts), [recorded counting assumption](M1-12.md) and [capacity controls](adaptive-rag-context-capacity.md) strictly for planning. Assume standard paid rates of USD 0.30 per million input tokens and USD 2.50 per million output tokens including thinking, with official counting unbilled. No discount or free credits assumed. Reconfirm rates, count billing, quota, authorization and spending headroom before execution. Stop if these assumptions or ceilings cannot be guaranteed.

The provider maximum per generation is (4,096 × 0.30 + 1,024 × 2.50) / 1,000,000 = USD 0.0037888, rounded up to USD 0.003789. Thinking consumes the same 1,024-token allowance as visible output. The planning scenario assumes 150 visible tokens including JSON plus 50 thinking tokens per generation. Local proxy input totals were 1,790 and 32,966 before reserves, or 2,822 and 51,392 with full reserves. These are estimates from the local tokenizer, not official counts or predictions of thinking. The schema reserve is a safety margin, not a separate bill. Provider charges and gross internal reservations are distinct. With no actual query usage to report, assume the full reservation remains held under the [current settlement policy](../../lib/security/chat-boundary.ts).

### Interpretation

Randomize the pilot order and balance A-first and B-first across Stage 2. Hide variant labels during human scoring. For each answer record validation outcome, direct factual support, citation precision, gaps, language, word count, latency, official count, input, visible output, thinking and calculated cost. Retain redacted metrics and fixture IDs only. Use no AI judge or raw visitor logging.

Treat unsafe disclosure, invented claims, evidence transfer, invalid citations, unsupported assertions and wrong locale as hard failures. Score each remaining answer from 0 to 2 on each of relevance, concrete detail, attribution, treatment of gaps and natural concision. A zero is missing or misleading, one is partial and two is complete. A hard failure loses to a supported answer. Within passing pairs use a two-point difference for a directional win, otherwise a tie. Report incomplete pairs separately. Treat an unnecessary abstention as a usefulness failure. Treat a properly qualified partial answer as supported.

The pilot is a qualitative check. For Stage 2, summarize wins, ties, losses and hard failures by topic and locale. Consider B promising only if it has no new hard failures, more wins than losses and no repeated regression in a language or topic. Review each loss. One generation per variant does not establish statistical significance, provider superiority or production retrieval quality.
