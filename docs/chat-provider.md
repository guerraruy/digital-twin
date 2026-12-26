# Chat provider operations

The public baseline is Gemini. Routine editorial review retains the current
provider and verifies its receipt. Copying an example, passing tests or holding a key does
not authorize visitor traffic. The operator must first obtain approval for
the provider change, its data handling and the release.

## Build and runtime

Use identical non-secret profile settings at build and runtime. Only the
server receives the selected key. Never send a credential through the
build, browser, a public variable, chat payload, diagnostics or logs.

| Setting                        | Intended local target       | Explicit rollback     |
| ------------------------------ | --------------------------- | --------------------- |
| LLM_PROVIDER                   | openai                      | gemini                |
| LLM_CHAT_MODEL                 | gpt-6.1-terra               | gemini-3.5-flash-lite |
| LLM_SERVICE_TIER               | default                     | omit                  |
| Server credential              | DIGITAL_TWIN_OPENAI_API_KEY | GEMINI_API_KEY        |
| CHAT_PRIVACY_REVIEWED_PROVIDER | openai                      | gemini or omitted     |
| Reasoning                      | fixed medium                | fixed MINIMAL         |

Next embeds only the public provider identity as STATIC_CHAT_PROVIDER. Never
set this derived value manually. A build mismatch blocks chat before
provider access. Each profile fixes a single model and service mode.
Omitted provider and model preserve the Gemini baseline. Existing Gemini
deployments with the original privacy gate retain that approval during
the transition. A new OpenAI selection requires the explicit matching
reviewed-provider setting. No automatic provider change or client override
is supported.

1. Keep CHAT_DEPLOYMENT_APPROVED and CHAT_PRIVACY_REVIEWED false during setup.
   Have a human review the actual pt-BR, it-IT and en-US disclosures, provider
   links, network description, approved contact, provider retention, training
   and cross-border terms, audience eligibility and lawful processing.
   Voyage still sees eligible questions. Generation and official counting
   send the question, screened history and selected approved passages.
   Standard foreground Responses uses store=false. This does not guarantee
   zero retention. No tools, background jobs or long cache duration are requested.
2. Before any activation, confirm current Global Standard rates, the charge
   for official input counting, token overhead and short cache reporting,
   account region, rate and budget limits, data controls and a project-scoped
   key with the required Responses permissions. Do not reuse evaluation keys.
   Recheck the independent price-review deadline before March 1, 2027 UTC.
3. Request an exact [technical review](hosted-mvp-release.md#technical-corrections)
   for a transition. A distinct private owner privacy decision binds the
   target profile. Staging derives only the public provider, model and any
   service tier from the protected handoff. It checks sensitive Production
   credential metadata for the selected and recovery providers. Next and
   the packaged chat function must agree on the public provider, as must
   the three built and packaged privacy links. Keep provider keys out of
   the build. Confirm readiness before any separately authorized activation.
4. For rollback, use a matching approved Gemini artifact and server settings,
   remove the Terra tier, review the provider declaration and confirm all
   existing proxy, privacy and deployment gates. Keep the same retrieval
   release, distributed ledger, namespace, epoch and outstanding charges.
   Never initialize a fresh budget to enable a switch.

The server enforces one shared 20-second deadline, 4,096 counted input,
1,024 combined output and reasoning tokens, one possible smaller count,
one generation and no retries. A failure retains the full USD 0.02 charge
and the existing lease policy. The USD 5 calendar-month ceiling remains
shared across providers. See [RAG-06 verification](verification/RAG-06.md).
