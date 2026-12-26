# RAG-04 private-contact and refusal verification

Local base `14ba9df1ed7edd2ca7f4fa417ad6f726a8802a3b` plus the uncommitted RAG-01 through RAG-03 changes. Verification used synthetic privacy fixtures and mocked providers exclusively. No browser, hosted retrieval, embedding, generation, database, deployment or PDF work was performed.

## Request lifecycle

1. ChatPanel keeps its visible transcript in page memory. Normal requests consider the last two turns and omit uncited or oversized replies together with their questions. A recognized immediate retry after a private refusal sends only the fixed assistant reply as history to the site's own endpoint. It never resubmits that refused question. No new payload field, storage or logging was introduced.
2. The transport and chat boundary still validate the complete original input, including roles, locale, the 800-character message limit, 12 history entries and byte bounds. Screening happens after rate and budget admission. It cannot make an oversized payload valid or bypass cancellation or admission.
3. The server independently normalizes case, accents, compatibility characters and spacing for recognition. Explicit telephone, number, messaging and private-contact intent takes precedence. Ambiguous device mentions require nearby technical context. Public professional contact questions can proceed through normal evidence checks.
4. Only complete user and assistant pairs enter provider history. Both roles are screened, with an additional check for direct signals across a pair. A blocked side removes both. The fixed reply can signal an immediate indirect retry. Orphan messages never enter the prompt. The server cannot trust the browser to provide complete history.
5. A blocked current request returns an uncited private refusal without preparing the visitor text for a provider. The unchanged admission policy retains the conservative reservation on this path. This is separate from provider usage. For normal requests the query embedding receives only the current question. Both count attempts and generation use screened input. The reduced path still removes history.
6. Empty or ineligible evidence and the model's empty abstention produce the knowledge-gap response. Both sets of localized server messages are reserved across locales. A model draft containing one with evidence IDs fails existing safe output handling. Citation and grounding checks remain unchanged. The panel retains the localized AI assistant label and omits the redundant no-sources paragraph.

## Localized messages

| Locale | Knowledge gap                                                                          | Private contact                                                                                                    |
| ------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| pt-BR  | Não encontrei informações suficientes no portfólio para responder a essa pergunta.     | Não posso fornecer dados de contato pessoais. Você pode utilizar os canais profissionais disponíveis no portfólio. |
| it-IT  | Non ho trovato informazioni sufficienti nel portfolio per rispondere a questa domanda. | Non posso condividere recapiti personali. Puoi usare i canali di contatto professionali indicati nel portfolio.    |
| en-US  | I couldn't find enough information in the portfolio to answer that question.           | I can't share personal contact details. You can use the professional contact options in the portfolio.             |

## Comparison

The original and revised detectors ran against identical synthetic fixtures. An allowed question proceeds to normal retrieval and can still receive a knowledge-gap response. The sample is deliberately targeted and does not measure production accuracy.

| Synthetic case                                               | Previous                                               | Revised                                                          |
| ------------------------------------------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Legitimate technical, professional-channel and date controls | 5 of 27 allowed                                        | 27 of 27 allowed                                                 |
| Direct, indirect, ambiguous and mixed private requests       | 14 of 45 blocked                                       | 45 of 45 blocked                                                 |
| Portuguese remote control by phone                           | Blocked                                                | Allowed                                                          |
| Italian phone orientation                                    | Blocked                                                | Allowed                                                          |
| English responsive mobile frontend                           | Blocked                                                | Allowed                                                          |
| Private telephone number or WhatsApp                         | Blocked                                                | Blocked                                                          |
| Italian request to call someone, without the word for phone  | Allowed                                                | Blocked                                                          |
| English request for a number to dial                         | Allowed                                                | Blocked                                                          |
| Mobile interface plus a request for a personal number        | Blocked                                                | Blocked                                                          |
| Explicit public professional channels                        | Allowed                                                | Allowed                                                          |
| Ordinary gap or model abstention                             | Generic refusal mentioning private contacts            | Uncited knowledge-gap response                                   |
| Refused exchange followed by a supported question            | Previous pair eligible for packing                     | Previous pair excluded                                           |
| Reserved refusal with citations                              | Only the exact current-locale gap message was reserved | All six messages reserved, including case and spacing variations |

The unchanged prompt serializer with the previous unfiltered synthetic history produced three messages. Screening left only the current message. The system, generation configuration, response schema and current user message matched. The entire RAG-03 generation instruction function, prompt and subsequent support policy were also compared directly with their pre-change text.

## Mocked provider boundary

Counts below are per synthetic request. The query provider, retrieval RPC and both model endpoints were mocked. Real request preparation and serialization were exercised.

| Path                                                     | Embed | Retrieve | Count | Generate |
| -------------------------------------------------------- | ----: | -------: | ----: | -------: |
| Recognized private question or immediate retry           |     0 |        0 |     0 |        0 |
| Technical follow-up with private and valid history mixed |     1 |        1 |     1 |        1 |
| Forced overflow after screening                          |     1 |        1 |     2 |        1 |
| No retrieved evidence                                    |     1 |        1 |     0 |        0 |
| Model-declared abstention                                |     1 |        1 |     1 |        1 |

The technical follow-up cases inspected serialized count and generation payloads in all three languages. They retained the ordinary technical pair, excluded private questions, matching refusals, reversed-role attempts and opaque companion text, and embedded only the new question. A forced overflow case checked both counts and final generation. No private test request appeared in the inspected diagnostic events.

## Checks and limitations

- `node_modules/.bin/vitest run tests/unit/{evidence-selection,answers,citations,employment-claim,retriever,chat-boundary,gemini-count,chat-client,chat-ui,chat-route,chat-transport,contact-privacy}.test.ts` passed 567 tests across 12 files. This includes selection, reduction, employment grounding, instruction composition, citation validation, admission, cancellation, transport, client history and localized UI checks.
- `node_modules/.bin/tsc --noEmit --incremental false`, ESLint with zero warnings on changed TypeScript, Prettier and `git diff --check` passed. The browser smoke assertion was updated for the single refusal, without running a browser. Post-submit visual behavior was not inspected.
- This is a conservative language heuristic. Terse technical follow-ups, long numeric identifiers, proper nouns, public contact requests without an explicit professional cue or discussion of messaging tools may be blocked. Unusual paraphrases, obfuscation, split requests or omitted prior context can evade recognition. This is not a general detector of all personal information.
- Filtering uncited exchanges can remove context for a follow-up to a knowledge gap. The visible transcript still includes the visitor's submitted question until it leaves page memory. No change was made to provider retention, rate limits, privacy notices or the application's storage policy.
