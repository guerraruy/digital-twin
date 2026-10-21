# M1-05 — H4 readiness and Stage D preparation

## Final owner acceptance and completion (D57)

October 21, 2026. **M1-05 Done.** The owner explicitly approved Stage D and final
completion; fresh mandatory offline gates pass (353 full / 104 focused pytest,
479 Vitest plus validators/contracts/security/preservation checks). See the
[consolidated final acceptance](M1-05.md) for exact commands, acceptance mapping,
limitations and the complete pending inventory. The approved embedding fingerprint
and original implementation/contracts are unchanged. No live request was rerun;
D56's two-request smoke is accepted historical evidence. No further provider use
or later task is authorized by this completion.

## Historical stage and preparation record

The dated approval boundaries, In progress states and commands below describe
their original stages; D57 supersedes pending-completion statements. Preserve the
corrected `.env` loader and spent-authorization guard as historical operator
guidance, not permission to rerun the smoke.

October 21, 2026. **Stages A–C explicitly approved by the owner (D54).
M1-05 remains In progress. Stage D execution is not authorized.** This checkpoint
records public-document research and local preflight only. No inference request,
account access, billing/privacy change, dependency installation or corpus indexing
occurred. Public documentation reads are distinct from the inference API.

## Subsequent authorized execution (D56)

The preparation/cleanup authorization boundaries below are historical. On
October 21, 2026 the owner separately authorized the exact two-request synthetic
smoke and accepted current data-processing settings for those texts. It was
executed once and passed; see the [Stage D verification](M1-05-stage-d.md).
No additional call or rerun is authorized by this completed execution. The prepared
command below remains documentation, not continuing permission. **M1-05 remains
In progress pending final owner acceptance.**

## Accepted baseline and scope

The owner accepted the framework-independent contract, standard-library REST
adapter, 1024D float vector space, grouping/mapping/security boundaries and all
reported deterministic evidence: 104 focused / 353 full Python tests and 479
TypeScript tests. Those test counts are prior-stage evidence, not fresh test runs
at this documentation-only checkpoint. Existing tooling suffices; no new tool,
service connection, dependency or setup is recommended.

Approved fingerprint, freshly rechecked offline:

`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`

All implementation, schemas, fixtures, dependencies, protected content and existing
normalization/chunk identities remain unchanged. D08 is unchanged, including its
five development-only findings and November 19, 2026 or M1-17 deadline, whichever
occurs first. No advisory waiver, audit refresh or later task is included.

## Official requirements reviewed now

| Area                | Public documentation finding                                                                                                                                                                         | Account-specific conclusion                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Model and output    | `voyage-context-4` is listed; 1024-dimensional float output is supported.                                                                                                                            | Entitlement/access is unverified.                                                       |
| Endpoint and inputs | HTTPS POST `https://api.voyageai.com/v1/contextualizedembeddings`; document chunks use nested groups, queries use singleton groups. Set explicit document/query mode and disable automatic chunking. | No request has tested this account or response schema.                                  |
| Limits              | Current guide specifies 32K total tokens with auto-chunking disabled. Older REST reference lists 1,000 groups, 16K chunks and 120K tokens with legacy model wording; use the stricter limit.         | Existing 30K local-token/64-chunk/100-group ceilings remain; this smoke uses 23 tokens. |
| Price/credits       | Published `voyage-context-4` price is US$0.12/million tokens, with first 200M free per account.                                                                                                      | Remaining credit and effective account terms are unknown; estimate at paid price.       |
| Authentication      | Secret API key in bearer authorization; existing project name is `VOYAGE_API_KEY`.                                                                                                                   | Owner reports an account and local key; authentication remains untested.                |
| Rate tier           | Published basic rates for this model are 2,000 RPM/3M TPM; Tier 1 requires a payment method.                                                                                                         | Effective organization/project limits and access without payment remain unknown.        |
| Data controls       | FAQ describes training/storage opt-out with zero-day retention; requires organization Admin and a payment method. Dashboard cannot reverse opt-out directly.                                         | Do not assume opted-out status or change anything automatically.                        |

Sources checked October 21, 2026:

- [Contextualized embedding guide](https://docs.voyageai.com/docs/contextualized-chunk-embeddings)
- [REST reference](https://docs.voyageai.com/reference/contextualized-embeddings-api)
- [Pricing](https://docs.voyageai.com/docs/pricing)
- [Credential instructions](https://docs.voyageai.com/docs/api-key-and-installation)
- [Rate limits and usage tiers](https://docs.voyageai.com/docs/rate-limits)
- [Data controls and billing FAQ](https://docs.voyageai.com/docs/faq)
- [Organization/project permissions](https://docs.voyageai.com/docs/organizations-and-projects)

Documentation does not prove live availability, regional entitlement, account
credit, billing controls or privacy status. We do not follow documentation examples
that print keys, install SDKs, enable auto-chunking or retry requests.

## Owner account and privacy decisions

Update under D55: the owner reports an existing Voyage account and
`VOYAGE_API_KEY` already stored in local ignored `.env`. Account creation and
retyping the key are unnecessary. Account existence is owner-confirmed; live
entitlement, quotas, billing/credits and privacy settings remain unverified.

Using the existing account, the owner should personally review the intended
organization/project's access, quotas, terms, remaining allowance and spending
controls. No account creation or new key entry is needed. No administrative API
or extra endpoint is part of the smoke. Do not add a payment method, buy credits
or change data controls merely for this checkpoint; any such action remains a
separate owner decision.

The owner must choose whether the actual data settings are acceptable for the
three synthetic texts. Opting out is the preferred privacy posture, but the docs'
payment/Admin prerequisites are a separate decision; no opt-out was requested or
performed. Any later real-corpus use needs its own authorization and appropriate
privacy review. Confirmation can be textual and non-sensitive; no key, billing
details, account screenshots or payment information should enter chat or Git.

## Fingerprint and local credential configuration (D55)

The current provider derives its fingerprint from `embedding-space-v1`; neither
imports, configuration models, tests nor the guarded smoke reads an
`EMBEDDING_FINGERPRINT` environment value. The smoke's existing `expected` digest
is an acceptance comparison against the computed fingerprint, not a replacement
configuration setting. Removed the unnecessary active placeholder from
`.env.example` and replaced it with explanatory comments. The technical
specification's future runtime/release-pinning variable remains untouched; it has
no implemented consumer in M1-05. Future release work must assess its own contract.

The original Python smoke did not load `.env`. It used only the calling process's
`VOYAGE_API_KEY` environment variable. The prepared command now reads the existing
local `.env` through the narrow standard-library helper below; if the file is
absent, it accepts an already-exported `VOYAGE_API_KEY`. An existing invalid file
fails rather than silently falling back to a potentially stale exported key.
No new dependency, credential prompt or account operation is needed.

The helper reads at most 64 KiB, rejects symlinks, requires exactly one key
assignment, supports optional `export`, quotes and trailing comments, and validates
only presence/basic syntax. `shlex` parses quoting as data; no shell, eval,
substitution, variable interpolation or dotenv execution occurs. Other assignments
are ignored and no file value is inserted into `os.environ`. In particular,
`M1_05_STAGE_D_AUTHORIZATION` cannot be loaded from `.env` to grant consent.
Multiline/ambiguous key syntax fails with a fixed diagnostic; no contents are
printed. The original local file is not modified.

Run the following presence-only check from the repository root. It does not
construct a provider or transport, and prints no credential value:

```sh
services/knowledge/.venv/bin/python -I -B - <<'PY'
def read_voyage_key():
    import os
    import shlex
    from pathlib import Path

    path = Path('.env')
    try:
        if path.is_symlink():
            raise ValueError()
        if path.exists():
            with path.open('rb') as stream:
                raw = stream.read(65537)
            if len(raw) > 65536:
                raise ValueError()
            values = []
            for line in raw.decode('utf-8-sig').splitlines():
                line = line.strip()
                if line.startswith('export '):
                    line = line[7:].lstrip()
                name, separator, value = line.partition('=')
                if separator and name.strip() == 'VOYAGE_API_KEY':
                    parts = shlex.split(value, comments=True, posix=True)
                    if len(parts) != 1:
                        raise ValueError()
                    values.append(parts[0])
            if len(values) != 1:
                raise ValueError()
            key = values[0]
        else:
            key = os.environ.get('VOYAGE_API_KEY', '')
        if not key or len(key) > 4096 or any(not 33 <= ord(c) <= 126 for c in key):
            raise ValueError()
        return key
    except (OSError, UnicodeError, ValueError):
        raise SystemExit('Credential missing or invalid; check local configuration') from None

key = read_voyage_key()
print('Credential configured locally; not authenticated')
key = None
PY
```

Do not shell-source `.env`, print it, echo the key, enable shell tracing, pass the
key as a process argument, or paste it into chat. `.env` is already ignored by
Git; keep the existing secret there and retain owner-only file permissions. No
credential needs to be copied to `.env.example`, a new file or a terminal prompt.
If an exported variable was already in use, `unset VOYAGE_API_KEY` removes that
session copy afterward; this file-loading approach creates no exported copy.

Fresh offline check confirms the existing `.env` contains one syntactically valid
`VOYAGE_API_KEY`, without displaying its value. This is not authentication,
entitlement or credit verification. The normal provider still does not load env
files or activate itself; only the explicitly guarded, prepared smoke uses this
helper, after checking separate owner authorization.

## Exact synthetic payloads and local preflight

Only the following endpoint is permitted:
`POST https://api.voyageai.com/v1/contextualizedembeddings`.
Headers: JSON content type and bearer authorization, supplied from the local
secret at execution time. No credential is included in the payloads below.

Document request:

```json
{
  "inputs": [
    [
      "Synthetic Cedar service stores blue widgets.",
      "Synthetic Cedar service supports nightly backups."
    ]
  ],
  "model": "voyage-context-4",
  "input_type": "document",
  "output_dimension": 1024,
  "output_dtype": "float",
  "enable_auto_chunking": false
}
```

Query request:

```json
{
  "inputs": [["What does Synthetic Cedar service support?"]],
  "model": "voyage-context-4",
  "input_type": "query",
  "output_dimension": 1024,
  "output_dtype": "float",
  "enable_auto_chunking": false
}
```

These are fictional service descriptions, not owner facts or corpus publication
inputs. No normalized-document/approved-source claims are fabricated for them.
Fresh socket-denied preflight with the pinned tokenizer counted document chunks
at **8 + 8 tokens**, query at **7 tokens**, **23 total**. The approved fingerprint
matches and document planning produces exactly one request. No source text or key
was sent anywhere. These three fixed texts need not be duplicated in a later
results report; refer to this approved payload revision.

Operational envelope: at most two POST attempts total, one document then one query,
no retries, 20 seconds per attempt, 128 total local tokens maximum and 128 KiB per
response. All preparation and fingerprint/token checks finish before opt-in. A
first-request error or ambiguous timeout stops the run; no retry or second request.
Direct HTTPS/certificate validation, no proxies, redirects or alternate origins
remain as implemented.

Planning reserve: 1,000 billed tokens at US$0.12/million = **US$0.00012**, below the
proposed **US$0.01** ceiling. At the public paid rate, 23 local tokens alone imply
US$0.00000276, excluding provider overhead. Both calculations are estimates;
reservation/local counting are not guaranteed billing caps. No free balance is
assumed. Owner confirmation of applicable terms/pricing and acceptable billing
exposure is required before proceeding; if compatibility cannot reasonably be
established, stop. Review returned document usage before permitting the query.

## Proposed entry point after separate written authorization

There is no installed `rag:smoke` or live CLI. Do not invent one or use curl to
bypass adapter validation. The following is a prepared, one-off shell/Python entry
point, **not executed here**. It uses the existing adapter's internal `_request`
and `_plan` boundaries for this narrow synthetic probe so no artificial approved
CV/course metadata or source files are needed. This is not a new provider contract
or production API; real publication remains through `embed_approved_sources`.

Do not set `M1_05_STAGE_D_AUTHORIZATION=explicit-owner-approved` until separate
written owner authorization is received and account/privacy/pricing preconditions
are confirmed. This local guard is an additional safeguard, not proof of consent.
Without it, the prepared command exits before constructing a live transport.

```sh
services/knowledge/.venv/bin/python -I -B - <<'PY'
import json
import os
import time
from knowledge.embedding_http import StandardHttpsTransport
from knowledge.embedding_models import EmbeddingError
from knowledge.embeddings import VoyageEmbeddingProvider

if os.environ.get('M1_05_STAGE_D_AUTHORIZATION') != 'explicit-owner-approved':
    raise SystemExit('Stage D requires separate explicit owner authorization')

def read_voyage_key():
    import os
    import shlex
    from pathlib import Path

    path = Path('.env')
    try:
        if path.is_symlink():
            raise ValueError()
        if path.exists():
            with path.open('rb') as stream:
                raw = stream.read(65537)
            if len(raw) > 65536:
                raise ValueError()
            values = []
            for line in raw.decode('utf-8-sig').splitlines():
                line = line.strip()
                if line.startswith('export '):
                    line = line[7:].lstrip()
                name, separator, value = line.partition('=')
                if separator and name.strip() == 'VOYAGE_API_KEY':
                    parts = shlex.split(value, comments=True, posix=True)
                    if len(parts) != 1:
                        raise ValueError()
                    values.append(parts[0])
            if len(values) != 1:
                raise ValueError()
            key = values[0]
        else:
            key = os.environ.get('VOYAGE_API_KEY', '')
        if not key or len(key) > 4096 or any(not 33 <= ord(c) <= 126 for c in key):
            raise ValueError()
        return key
    except (OSError, UnicodeError, ValueError):
        raise SystemExit('Credential missing or invalid; check local configuration') from None

expected = '107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c'
chunks = ['Synthetic Cedar service stores blue widgets.',
          'Synthetic Cedar service supports nightly backups.']
query = 'What does Synthetic Cedar service support?'
provider = VoyageEmbeddingProvider({'max_request_tokens': 128,
    'max_request_groups': 1, 'max_request_chunks': 2,
    'timeout_seconds': 20, 'max_response_bytes': 131072})
if provider.fingerprint != expected:
    raise SystemExit('Fingerprint mismatch; stopped')
local_tokens = sum(provider.tokenizer.count(t) for t in [*chunks, query])
if local_tokens > 128:
    raise SystemExit('Local token ceiling exceeded; stopped')
doc_plan = provider._plan([('smoke-document', chunks)])
query_plan = provider._plan([('smoke-query', [query])])
if len(doc_plan) != 1 or len(query_plan) != 1:
    raise SystemExit('Unexpected request plan; stopped')
key = read_voyage_key()

class TwoAttemptGate:
    def __init__(self, transport):
        self.transport = transport
        self.attempts = 0
    def post(self, body, **limits):
        if self.attempts >= 2:
            raise EmbeddingError('invalid_configuration')
        self.attempts += 1
        return self.transport.post(body, **limits)

# First live-capable construction: reached only after all preconditions above.
provider.transport = TwoAttemptGate(StandardHttpsTransport(api_key=key, allow_live=True))
rate = 0.12 / 1_000_000  # Reconfirm public/account price before authorized execution.
if 1000 * rate > 0.01:
    raise SystemExit('Planning reserve exceeds proposed spending ceiling')
used = 0
try:
    for mode, plan in [('document', doc_plan), ('query', query_plan)]:
        # Reserve 500 further billed tokens for the query after the first response.
        if mode == 'query' and (used + 500 > 1000 or (used + 500) * rate > 0.01):
            raise SystemExit('Observed usage exceeds remaining planning allowance; stopped')
        start = time.monotonic()
        vectors, tokens = provider._request(plan[0], mode)
        latency_ms = round((time.monotonic() - start) * 1000)
        used += tokens
        count = sum(len(group) for group in vectors)
        if count != (2 if mode == 'document' else 1):
            raise SystemExit('Unexpected validated vector count; stopped')
        del vectors
        print(json.dumps({'phase': mode, 'access': 'success',
            'model': provider.config.model, 'embedding_fingerprint': provider.fingerprint,
            'vector_count': count, 'dimensions': 1024, 'provider_tokens': tokens,
            'cumulative_provider_tokens': used, 'latency_ms': latency_ms,
            'estimated_cumulative_usd': round(used * rate, 8)}))
        if used > 1000 or used * rate > 0.01:
            raise SystemExit('Observed usage exceeds planning allowance; stopped')
except EmbeddingError as error:
    print(json.dumps({'access': 'failed', 'category': error.category,
                      'attempts': provider.transport.attempts}))
    raise SystemExit(1) from None
finally:
    key = None
PY
```

No retries or extra endpoints occur in this proposed command. Clearing a Python
reference is not a secure memory wipe; the process exits and the owner should
unset session variables afterward. The code prints only validated safe metadata,
never vectors, raw responses or secrets. A timeout could still have incurred
provider usage; preserve that ambiguity and stop. Stage D would test the actual
HTTPS/process boundary for the first time; offline tests used synthetic boundaries.

## Planned success criteria and evidence

Both authorized requests must pass existing adapter validation: exact response
model, outer group index 0, document chunk indices 0/1 and query index 0, complete
cardinality, 1024 finite numeric dimensions, no booleans/nonfinite elements,
matching optional text, valid usage and stable shared fingerprint. Record only
request count, model/fingerprint, per-phase success/error category, vector counts,
dimensions, local/provider token counts, latency and estimated charge from observed
usage. A successful request establishes only the account/model access exercised,
not account privacy, remaining credits, retrieval quality or full M1 completion.

On authorization/quota/billing/model/privacy/transport uncertainty, stop. Never
substitute another model/provider, retry, index the corpus or publish a release.
One successful request followed by failure remains partial evidence, not a pass.
No raw vectors or additional request contents belong in Git results.

## Decisions required before the first POST

1. Owner confirms the intended account/project/key is ready through a secure local
   mechanism; effective access/quotas and account pricing are acceptable.
2. Owner states whether actual retention/training settings are acceptable for this
   synthetic-only smoke, and separately decides any required payment/data-control
   setup. No account changes are implicit in smoke authorization.
3. Owner explicitly authorizes exactly these two payloads, the 128-local-token
   maximum, 1,000-billed-token planning reserve and US$0.01 proposed ceiling,
   acknowledging estimates and stop/no-retry behavior.

## Earlier H4 preparation checks and files changed (D54)

Fresh checks: official-document review, source/configuration/test inspection,
socket-denied local token/fingerprint/request-plan preflight, credential presence
boolean only, `.env.local` ignore/existence checks, protected-file hash comparison,
formatting and whitespace review. The prepared Python command parses successfully;
a local run with authorization/key variables removed exits at the authorization
guard before live transport construction. Comparing all 278 baseline files found
only the two intended existing documentation changes; D08 matches HEAD exactly.
Application suites were not rerun for these
three documentation edits; previously approved evidence is retained accurately.
A local credential is now confirmed present only; no authentication was attempted.

Files changed in this checkpoint only:

- `IMPLEMENTATION_PLAN.md`: D54 approval/preparation decision; In progress retained.
- `docs/verification/M1-05-stages-a-c.md`: owner-acceptance pointer; prior evidence retained.
- `docs/verification/M1-05-h4-readiness.md`: this readiness/runbook document.

Branch `main`, HEAD `56f483cf37250443fb2cf277aa299c6d20ac5e6a`. The prior 14-file
Stages A–C working tree remains unstaged; this checkpoint adds one readiness file
and updates the two existing documents. Nothing staged, committed, pushed or
deployed. **Stop before any API POST; M1-05 remains In progress.**

## Configuration cleanup checkpoint (D55)

The owner confirms account creation and an existing `.env` key. Stage D remains
unauthorized. This checkpoint changes only `.env.example`, this runbook and the
plan's D55 decision record. The loading helper exists only in the documented
commands; approved provider code/contracts and the shared fingerprint are unchanged.
Existing approved standard-library tools suffice; no installation or new connection
is proposed. No provider documentation/account endpoint is accessed in this cleanup.

Offline checks cover actual local credential presence/basic syntax with no value
output, narrow parsing on synthetic dotenv variants, rejection of duplicates and
malformed input, no shell substitution, no authorization loading from dotenv,
missing-authorization exit before credential access/live construction, unchanged
computed fingerprint, 23-token two-request planning, focused existing fingerprint/
configuration/import/disabled-transport tests, protected-file comparison, formatting
and `git diff --check`. Fresh results are recorded below.

Final preflight retains `voyage-context-4`, HTTPS
`api.voyageai.com/v1/contextualizedembeddings`, 1024D float output,
`document`/`query` paired modes, no automatic chunking, exactly the two proposed
synthetic requests, no retries, at most 128 local tokens and 20 seconds per request.
The US$0.01 operational ceiling and 1,000-billed-token reserve remain proposed,
not guaranteed provider billing limits. No real corpus or DB writes are involved.
Privacy/retention/training acceptance, account-specific access/quota/billing terms
and explicit authorization to send these requests remain required. No key is
requested again. M1-05 remains In progress; stop before live execution.

Fresh D55 results:

| Offline check                                                               | Result                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Current source/contract/test search for environment fingerprint consumption | No consumer; future specification references preserved                                                                                                                                                                                     |
| Existing ignored `.env` key presence/basic syntax                           | Pass; no value output or authentication                                                                                                                                                                                                    |
| Synthetic narrow-loader variants                                            | 13 pass: plain/quoted/export/comment forms, ignored unrelated and authorization assignments, literal substitution syntax, missing/empty/duplicate/malformed/multiline/space/oversize rejection, environment fallback and symlink rejection |
| Both documented command blocks parse                                        | Pass                                                                                                                                                                                                                                       |
| Guard without explicit authorization, with real `.env` present              | Exits before reading the credential or constructing live transport                                                                                                                                                                         |
| Focused existing configuration/fingerprint/import/disabled-transport tests  | 21 passed, 83 deselected in 3.08 s; inherited socket denial unchanged                                                                                                                                                                      |
| Computed approved fingerprint and planned local tokens                      | Unchanged fingerprint; 23 tokens; one document + one query request                                                                                                                                                                         |
| `.env` Git ignore rule                                                      | Pass                                                                                                                                                                                                                                       |
| Protected existing-file hash comparison                                     | Only the three authorized configuration/documentation files change                                                                                                                                                                         |
| Formatting and `git diff --check`                                           | Pass                                                                                                                                                                                                                                       |

Focused command executed:

```sh
fnm exec --using=22.23.3 env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_embeddings.py -k 'invalid_configuration or shared_space_golden_cross_runtime or live_transport_disabled or provider_import or query_canonical' -q
```

The local verification harness parsed the helper directly from this runbook,
ran its presence-only function against `.env` in memory, exercised 13 synthetic
variants in an isolated temporary directory, and ran the guarded command with the
authorization environment variable removed. Output contains only safe pass/fail
metadata. No permanent new test/dependency or source implementation was introduced;
full prior suites are accepted historical evidence, not rerun for this cleanup.
The 15-file working-tree inventory from prior stages is retained; this checkpoint
introduces no new path and changes only `.env.example`, this runbook and
`IMPLEMENTATION_PLAN.md`. Nothing staged, committed, pushed or deployed.
