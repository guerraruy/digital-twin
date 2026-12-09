# Implementation Plan — Digital Twin CV/Portfolio

**Current roadmap:** December 7, 2026. [Technical Specification V1.12](TECHNICAL_SPECIFICATION.md). The public technical MVP was accepted December 2, 2026. [Release evidence and unresolved findings](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)

**Historical planning baseline:** V1.10, October 18, 2026. The checkpoint below records the status before final public acceptance. See the M1-19 task and the MVP checklist for the accepted outcome.
**Agent policy:** [AGENTS.md](AGENTS.md).
**Historical status snapshot:** M0-01 is `Done` with the explicit scoped temporary security acceptance recorded in D08. M0-02 is `Done` with approval/setup and verification recorded in D09/D10. M0-03 is `Done` with the reused-tooling checkpoint D11 and contract/CLI verification. M0-04 is `Done` with explicit Stage B editorial approval, two registered sources and verification recorded in D12 and its report; M0-05 is `Done` with dependency approval and verified locale/browser behavior recorded in D14; M0-06 is `Done` with explicit revision-bound owner approval and full verification recorded in D16; M0-07 is `Done` following explicit final owner visual approval and final verification (D22); M0-08 is `Done` after explicit final owner visual/editorial approval and fresh completion checks, including Italian Learning progress (D26); M0-09 is `Done` after explicit final owner visual approval and fresh Stage B acceptance checks (D29); M0-10 is `Done` following explicit final owner technical approval and fresh acceptance verification (D33), including the uv_build packaging correction; M1-04 is `Done` following explicit final owner technical approval and fresh acceptance verification, including B01 closure (D39); M1-01 is `Done` following explicit final owner visual/technical acceptance and fresh verification (D45); M1-02 is `Done` following explicit final owner visual/technical approval, PDF-B01 resolution and final acceptance checks (D49); M1-03 is `Done` following explicit final owner approval and acceptance verification (D52); M1-05 is `Done` under explicit final owner approval D57 after passing fresh offline acceptance and accepting D56 live evidence; M1-06 is `Done` under explicit final owner approval D77 after independent acceptance review, fresh offline regressions and the two successful D76 isolated builds (416 acceptance SQL cases); M1-07 is `Completed` under final owner acceptance D98: original acceptance criteria satisfied by D94 synthetic failure/idempotence evidence, D95 preparation, D96 persistent storage verification and D97 real publication/read-back; M1-08 is `Completed` under D102, combining accepted D101 real SQL acceptance with successful backup, persistent migration/retrieval and unchanged-corpus verification; M1-09 and M1-10 are `Completed` under D109/D111/D112; M1-11 is `Completed` under D118 after the successful authorized diagnostic smoke; M1-12 is `Completed` under D124: accepted D122 Redis evidence, D123 cost/production/privacy contracts and verified official Gemini whole-input counting with one successful synthetic count-only request; production activation settings remain separate; M1-13 is `Completed` under D126 after grounded answer/citation validation and 918 passing offline tests; M1-14 is `Completed` under D128 after safe POST/SSE transport, 971 passing offline tests and successful dynamic-route build; M1-15 is `Completed` under D163 with final owner acceptance; M1-16 is `Completed` under D166 with six of six evaluation cases accepted; M1-17 is `Completed` under D167 following the credential-free local validation rehearsal and D08 reassessment. Hosted Actions execution remains pending under H7. M1-18 is `Completed` under D168 with an independently verified protected release artifact and receipt. M1-19 is `In progress` under D169 with Production configuration and verified artifact staging preparation. MVP/V1 release checklists remain pending.

This document itself authorizes no implementation, installation, account connection,
paid API call, infrastructure provisioning, publication, or deployment. It records
future work for a separately authorized implementation phase. The specification
remains the source of truth; section references below refer to that document.

## 1. Tooling & Skills Assessment

The original assessment was performed before task decomposition, using read-only local
inspection, the exposed tool catalog, plugin catalog searches, and official
documentation. Recommendations select assistance for future work; they do not
assert that dependencies or external accounts are ready.
Sections 1.1–1.3 preserve the original assessment and its subsequent repository
review as **historical evidence**, not newly verified environment facts or owner
installation decisions. The October 19, 2026 policy update and limited fresh
research are recorded separately in Sections 1.4–1.6. Revalidate relevant findings
before implementation; neither catalog presence nor a recommendation proves access.

### 1.1. Historical verified starting state

- Read-only review found `AGENTS.md`, `TECHNICAL_SPECIFICATION.md`, and this plan,
  with no application, content corpus, package manifest, lockfile, test suite,
  migration, or CI workflow. The directory **is an initialized local Git repository**:
  `git rev-parse --is-inside-work-tree` returned `true`; `git status --short --branch`
  reported `No commits yet on main` and these three files as untracked. `git log -1`
  confirmed that `main` has no commits. Both `git remote` and `git remote -v` returned
  no entries, so no GitHub or other remote is configured. Git initialization is
  complete and requires no task. No repository, remote, commit, or push was created.
- Read-only version checks found Node `22.12.0`, npm `10.9.0`, uv `0.12.3`, Python
  `3.14.5`, Git `2.50.1`, ripgrep `15.2.0`, and Docker CLI `29.8.0`. A Docker CLI
  does not establish that its daemon is running or that a test database exists.
- `vercel`, `supabase`, `gh`, and `playwright` were not found on PATH. No project
  installation exists; no claim is made about unrelated global libraries or
  cached browsers. Verify compatible supported Node/Python versions before
  pinning them; an executable's presence is not a compatibility certification.
- Plugin catalog searches returned GitHub, Supabase, and Vercel entries, each
  with `installed: false`. Catalog availability is not account access. Their
  effective account scopes, dependency contents, licenses, and maintenance were
  not established; none is adopted for execution or connected by this plan.
- OpenAI Docs search/fetch, web documentation access, plugin discovery, local
  read/edit tools, and browser-control tools are exposed in this session. No
  callable authenticated GitHub, Supabase, or Vercel service connector was found
  in the exposed catalog. No credentials, private config, or secret values were
  inspected. Account entitlement, balances, quotas, region, and production
  configuration remain unverified.

### 1.2. Historical candidate recommendations

Assessment IDs below connect useful recommendations to task families; exact task
IDs are assigned in Section 4. “Adopt now” means adopt the planning recommendation,
not install software or grant permissions now. These are agent recommendations,
not owner decisions; even an “Adopt now” entry must pass Section 1.4 before setup.

| ID | Candidate / category / source | Verified availability and concrete use | Setup, trust, permissions, risk / cost | Recommendation and task families |
| --- | --- | --- | --- | --- |
| T01 | Repository `AGENTS.md` and specification; project instructions | Both read; authoritative constraints for all work. | Local reads only; preserve source documents and distinguish examples from owner facts. | **Adopt now** for every milestone. |
| T02 | `openai-docs` skill; OpenAI system skill at `/Users/ruyguerra/.codex/skills/.system/openai-docs/SKILL.md`; OpenAI Docs MCP | Skill contents read; search and official streaming-page fetch worked. Provides provider-contract guidance. | Read-only documentation access; no API key or API charges for research. Recheck SDK/model/account before use; documentation cannot prove entitlement. | **Adopt now** for LLM interface research and M2 OpenAI adapter. |
| T03 | `plugin-management:plugin-management` skill, version `0.1.0`, OpenAI-curated plugin | Skill read; catalog searches verified the three candidates below. | Discovery only. Connecting a tool requires separate owner consent and scope review. Catalog descriptions are not audited code or permission guarantees. | **Adopt now** for this assessment; **optional/later** for future integration discovery. |
| T04 | GitHub plugin, catalog ID `plugin_connector_1p_1a69035c238881919c4190932b2df699` | Discoverable, not installed. Potential repository/PR/CI diagnostics, unrelated to content ingestion. | Repository/workflow access must be reviewed and approved; prefer repository-scoped read access for diagnostics. Writes and workflow tokens can publish changes; hosting/CI limits unverified. | **Optional/later**, M1/M4 CI work; not a task prerequisite. Use normal Git/Actions workflow without this plugin. |
| T05 | Supabase plugin, catalog ID `plugin_asdk_app_69d3e5ee6a708191baa733f7b8931995` | Discoverable, not installed. Potential schema/log inspection. | SQL/project operations can mutate data and expose content. Require isolated-project access and explicit scope review before connection; no production access assumed. Service costs unverified. | **Optional/later**, M1/M2 database diagnostics; prefer tested versioned migrations and isolated CLI workflow. |
| T06 | Vercel plugin, catalog ID `plugin_connector_690a90ec05c881918afb6a55dc9bbaa1` | Discoverable, not installed. Potential deploy diagnostics. | Project/deploy access requires consent; can affect public releases and incur hosting costs. Must preserve GitHub Actions as coordinator. | **Optional/later**, M1/M4 deployment diagnostics; no connection required by this plan. |
| T07 | Existing Node/npm, uv/Python, Git/rg; local development tools | Versions verified above. npm for website, uv for offline pipeline; Git/rg for controlled changes and inspection. | Local execution in future authorized work; dependency install scripts execute code. Pin compatible runtimes and lockfiles, review licenses and dependencies at selection. No global installation planned. | **Adopt now**, M0 website and Python foundation; reuse throughout. [uv project guidance](https://docs.astral.sh/uv/guides/projects/). |
| T08 | Next.js, TypeScript, Vitest/Testing Library, pytest, Playwright; project quality tools | Required/recommended by specification, not installed in this workspace. Official Next.js and Playwright test guidance inspected. | Add only with real behavior; dependency/browser downloads and CI compute required later. Use isolated data and stub paid boundaries. Do not treat browser automation as authorization to deploy. | **Adopt now** as future project tooling: M0 schemas/UI, M1 PDF/chat, M3 auth. [Next.js testing](https://nextjs.org/docs/app/guides/testing), [Playwright practices](https://playwright.dev/docs/best-practices). |
| T09 | Supabase CLI + Docker / PostgreSQL/pgvector; database tools | Docker CLI present; daemon unverified, Supabase CLI absent. Official local-development guidance inspected. | Project-local/CI setup during database task; isolated DB only, never production tests. Pin CLI/image versions; local resource use and hosted costs to confirm. | **Adopt now** for M1 schema/RPC and M2 release integration tests. [Supabase local development](https://supabase.com/docs/guides/local-development). |
| T10 | LangChain Python/JS, Voyage SDK/REST, Google SDK, optional Vercel AI SDK; runtime libraries | No packages installed. Google model and Voyage contextual API docs inspected; generic LangChain retrieval URL redirected to Deep Agents guidance. | Prefer maintained narrow integrations; verify exact versions/APIs and licenses during implementation. Do not adopt autonomous agents because a docs URL redirects. Keys server-side; embedding/generation incur usage charges. | **Adopt now** for compatible LangChain helpers and thin contextual adapter; AI SDK only if transport is simpler. M1 normalization/embeddings/chat; M2 providers. |
| T11 | Auth.js, next-intl, Vercel CLI; official implementation guidance | Auth protection, locale middleware, and CLI docs inspected; project dependencies/CLI not installed. | Pin compatible versions later. OAuth and deployment need scoped credentials. Authorization is a server concern; docs/examples do not grant access. | **Adopt now** for M0 routing, M1 controlled deployment, M3 owner auth. [next-intl](https://next-intl.dev/docs/routing/middleware), [Auth.js](https://authjs.dev/getting-started/session-management/protecting), [Vercel CLI](https://vercel.com/docs/cli/deploy). |
| T12 | Browser-control surface; Lighthouse / accessibility audits | Browser tools exposed; no browser or application session opened. Lighthouse/axe installations not verified. WCAG reference inspected. | Inspect only authorized local/preview surfaces later. Prefer repeatable Playwright for regression evidence; audit tools supplement manual keyboard/screen-reader review. | **Optional/later** for visual debugging; **adopt now** WCAG-based review for M0/M4. [WCAG 2.2](https://www.w3.org/TR/WCAG22/). |
| T13 | Other advertised artifact, Sites, image, and pet skills/plugins | Catalog lists these capabilities; they are not required to plan this codebase. No framework-specific Next.js/Python/Supabase skill was listed in the session skill catalog. | No unrelated artifact skill applied, no remote third-party skill installed, no unreviewed instruction bundle imported. Sites hosting would change the approved deployment path. | **Reject for this plan** unrelated tooling and alternate hosting; use official stack documentation instead. |

Highest-value selection: T01, existing T07 tools, T08 behavioral tests, T09 real
isolated database checks, T10 narrow provider integrations, and T11 official
routing/auth/deployment guidance. T02 supports the mandatory OpenAI adapter. No
unconnected plugin is needed to execute this plan's core workflow; optional
catalog entries are recorded for later reconsideration, not proposed installations.

### 1.3. Historical model and documentation findings

- The official [Gemini model page](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash)
  documents the exact requested `gemini-3.8-flash` ID. This research does not verify
  project-account access, current pricing, quota, SDK compatibility, or regional
  terms. Revalidate in M1-11 before provider use; never silently substitute a model.
- The official [Voyage contextual embedding guide](https://docs.voyageai.com/docs/contextualized-chunk-embeddings)
  documents `voyage-context-4`, 1024 dimensions, ordered chunk groups, and separate
  query/document modes. Verify the chosen SDK and response mapping in M1-05.
  Keep section-aware chunks rather than introducing automatic provider chunking
  that could change stable identity and citation behavior.
- The fetched [OpenAI streaming guide](https://platform.openai.com/docs/guides/streaming-responses)
  describes typed SSE events. Evaluate a compatible implementation behind the
  shared provider interface; this plan intentionally selects no OpenAI model ID.
- The LangChain retrieval link in the specification redirected to
  `https://docs.langchain.com/oss/python/deepagents/retrieval` during review. The
  [LangChain overview](https://docs.langchain.com/oss/python/langchain/overview)
  was also inspected. Locate documentation for the exact helpers selected later;
  do not change architecture or add Deep Agents/LangGraph because of this redirect.
- A legacy Vercel documentation URL failed to load; the official CLI reference
  linked in T11 was accessible. Exact CI CLI flags remain implementation-time
  verification, not commands claimed to run today.

### 1.4. Continuing pre-implementation checkpoint

The [mandatory tooling policy in AGENTS.md](AGENTS.md#mandatory-implementation-tooling-policy)
governs every Codex session and all M0–M4 tasks. **This checkpoint is a prerequisite
to M0-01 and to starting each subsequent implementation task**, in addition to
existing task dependencies and separate owner authorization to implement. It adds
no task ID, deliverable scope, or estimate. If the existing approved tools
suffice within unchanged scope and permissions, record their reuse briefly
against the task and proceed under its existing authorization. No new owner
decision or full recommendation table is needed for routine reuse. Apply the
following steps proportionately:

1. **Discover/research:** Read applicable project documents and task requirements;
   inspect the current environment and research relevant official sources/trusted
   registries. Reuse still-valid evidence, checking relevant changes and new tools.
   Refresh at milestone entry or materially different needs. Record unavailable
   research capabilities and unresolved facts instead of guessing.
2. **Evaluate/recommend:** For materially new tool proposals, present the concise
   recommendation table required by AGENTS.md with benefits, task mappings, sources/publishers, installation scope,
   permissions, security/privacy, compatibility, maintenance/license, and costs.
   Separate usable existing tools, uninstalled/unconnected options, new installation
   recommendations, and rejected candidates. State when approved tools suffice.
3. **Decision gate:** Identify setup actions and wait for explicit owner approval/
   rejection before any new installation, connection, configuration, or activation.
   Pending proposals stay inactive. Optional proposals may be deferred explicitly
   while authorized work uses sufficient existing approved tools; silence never
   approves setup. Hold work dependent on essential unavailable/unapproved tools
   and propose a justified alternative.
4. **Approved setup/verification:** Follow reviewed instructions only for approved
   items, preferring project scope and least privilege. Record exact version/revision,
   source, scope, usage, Codex discovery and a safe functional check; report failures.
   Unexpected privileges, credentials, paid services, account access, materially
   risky scripts, or significantly changed dependencies require renewed approval
   before proceeding. Do not mark failed setup usable.
5. **Associate/reuse:** Record decisions/evidence below; reference assessment and
   decision IDs in the task's existing `Assistance` or `Done/evidence` field. Record
   date, reused/fresh sources, relevant changes, selected tools and approval/setup
   evidence, or “existing approved tools suffice.” Reuse verified approved tools
   within unchanged permissions, scope, and intended use. Retain assessment history
   and rejected decisions.

Tool approval never authorizes unrelated implementation, external deployment,
production changes, or paid API calls. Existing `Assistance: Txx` references are
candidate mappings, not setup permission; this checkpoint also applies to tasks
without Assistance. Broad groups such as T08 need an exact selected package/version/
scope recommendation before installation, not blanket approval of a tool family.

### 1.5. Initial M0 shortlist — research reviewed October 19, 2026

Initial research snapshot, before the owner decisions/setup recorded below: the
session exposes local read/edit/search, web research, browser
control, `openai-docs`, `plugin-management`, and the official OpenAI Docs MCP
(search/fetch used successfully). Both skills were read and used for this research.
No React/Next.js-specific skill or Next.js DevTools MCP is exposed. Plugin searches
again returned GitHub, Supabase, and Vercel as `installed: false`; effective account
permissions were not inspected. No private configuration/credentials were read,
packages executed, tools installed, or accounts connected. Historical runtime
versions in 1.1 were not rechecked. Catalog exposure does not verify every tool's use.

| ID / category / publisher / official source | Status, benefits and task mapping | Proposed scope, access, and review considerations | Recommendation / approval action |
| --- | --- | --- | --- |
| T02/T03/T07/T12 — existing research skills, Docs MCP, local/browser tools; OpenAI/session providers. [Codex Skills](https://developers.openai.com/codex/skills/) | Already exposed; skill reading and Docs search/fetch verified here. Sufficient for current research; local runtime/build/browser use needs task-specific verification. All milestones as relevant. | Existing environment scope; no setup proposed. Read only authorized local/public material; avoid authenticated browser/account state. No paid provider calls used. Runtime compatibility remains to be checked. | **Strongly recommended: reuse** within approved scope; no installation/connection requested. |
| T14 — `vercel-react-best-practices` Skill; Vercel. [Source/instructions](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices) | Approved and installed project-locally; verified enabled with repo scope by native Codex discovery (D02). RSC/data-flow, bundle and rendering guidance; M0-01/M0-05/M0-07–M0-09/M1-15. | Project `.agents/skills/` only; public GitHub downloads/local instruction reads, no account/key. MIT; publisher-maintained repository, Skill metadata 1.0.0; installed pinned revision and verification in D02. Apply compatible rules only: no automatic SWR dependency, private shared caching, broad inline scripts or hydration suppression. No service fee; agent usage costs remain. | **Approved by owner; installed and verified.** Use whenever relevant; only this individual Skill, not the collection. Project governance/specification take precedence. |
| T15 — version-matched Next.js documentation; Vercel. [Official agent guide](https://nextjs.org/docs/app/guides/ai-agents), [migration notice](https://github.com/vercel-labs/next-skills) | Approved future guidance; framework availability and actual use remain pending separately authorized setup. Prefer docs bundled with selected Next.js version; M0-01/M0-05 and later Next.js tasks. Former `next-best-practices` Skill is retired in favor of bundled docs. | Project-local with separately approved Next.js setup; no extra account/service fee or separate Skill needed. Guide describes bundled docs in 16.2+ and managed agent instructions: verify actual installed version/docs location, read only relevant sections, and preserve root AGENTS.md. Do not install a separate documentation Skill or copy/download the entire docs into the repository. No upgrade/codemod authorized. | **Approved guidance only.** No Next.js/application dependency installation authorized by this decision; version/location/use evidence must be recorded later. |
| T16 — Next.js DevTools MCP; Vercel. [Repository/install instructions](https://github.com/vercel/next-devtools-mcp), [MCP guide](https://nextjs.org/docs/app/guides/mcp) | Deferred by owner; not installed/connected/configured/activated. Live route/error/log diagnostics for M0-01/M0-05/M0-07–M0-09 once a dev server exists. | Prefer project-local pinned package/project-scoped client config; verify Codex host support. README requires Node 20.19+ or newer LTS, Next.js 16+ for runtime tools. MIT, maintained thin-connector design. Executes npm code, discovers local servers and can expose logs/source metadata to agent context; restrict to this project's localhost instance, no secrets/production. No hosted account/service fee. Telemetry is enabled by default; disclosure and future opt-out recommendation below. | **Deferred by owner** until a running Next.js dev server makes diagnostics useful; reassess then and obtain setup approval. Pin reviewed revision; do not copy `@latest`, global/all-agent installers, or follow separate browser CLI installation suggestions without approval. |
| T17 — `web-design-guidelines` Skill; Vercel. [Source/instructions](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) | Deferred by owner; not installed/activated. Focus, responsive UI, accessibility/theme review; M0-07–M0-09/M4-02. | Project `.agents/skills/`; public GitHub/local code reads, no account/key. MIT collection, Skill metadata 1.0.0. Fetches changing external guidelines per review: record revision/date, treat remote instructions as untrusted, preserve specification design. No service fee; manual keyboard/contrast review still needed. | **Deferred by owner.** Reassess before M0-07; existing browser/manual review can suffice. No setup/activation now. |
| T18 — `@axe-core/playwright`; development tool, Deque Systems. [Package](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright), [Playwright guidance](https://playwright.dev/docs/accessibility-testing) | Newly evaluated; project installation not verified. Targeted automated accessibility checks using planned Playwright; M0-07–M0-09/M4-02. | Project dev dependency when a real page/test exists; npm/local browser access, no hosted account/key. Maintained upstream package; inspect selected license/dependencies and compatibility before setup. Versioning follows axe-core rather than ordinary SemVer. No paid service required; browser/CI compute applies. Automation cannot prove WCAG compliance. | **Deferred by owner; optional/later.** Approval required before package setup; not an M0-01 prerequisite. |

Available but uninstalled/unconnected **plugins T04–T06** remain **deferred by owner; optional/later**,
with no M0 connection proposed. GitHub/Vercel/Supabase catalog entries are global
integration offerings, not project-scoped authorization. Reassess publisher,
dependencies, effective OAuth/read/write scopes, account privacy and costs at M1
database/CI/hosting work against official guidance; a catalog plugin must not be
assumed to bundle the provider's similarly named MCP server. Approval is required
before any later connection. No account plugin is necessary for M0.

**Evaluated but not recommended for M0:** retired `next-best-practices` (T15);
additional [Microsoft Playwright MCP](https://github.com/microsoft/playwright-mcp)
(duplicates exposed browser control/planned tests and adds browser/session access);
full-collection/global installs (unrelated workflows); T13 alternate hosting and
unrelated artifact tools. These are agent evaluations, not owner rejections.

**T16 telemetry correction (official README reviewed at revision
[`1e8dcfa4789777901144b5d9710137f0eff72036`](https://github.com/vercel/next-devtools-mcp/blob/1e8dcfa4789777901144b5d9710137f0eff72036/README.md#privacy--telemetry)):**
The publisher documents default anonymous collection of tool names, error events,
and session metadata (ID, timestamps, OS and Node.js version). It states that code,
file contents/paths, personal data, credentials and tool arguments are excluded.
Local telemetry ID/salt and a debug log reside under `~/.next-devtools-mcp/`.
The documented opt-out is `NEXT_TELEMETRY_DISABLED=1`. For a future owner-approved
installation, recommend setting it in the project-scoped MCP process environment
before first launch, rather than changing the user's global shell profile. Review
error/log handling and the selected revision before setup: anonymous metadata and
local logs still warrant privacy review, and the documentation is not an
independent audit of every error path. T16 was only researched, never installed,
launched or configured; no telemetry setting or local telemetry data was changed.

The original generic installation guidance remains a proposal for future tools.
T14 alone was installed with the reviewed bundled skill-installer helper using a
pinned public-GitHub download and explicit project destination (D02), without
Vercel's [Skills CLI](https://github.com/vercel-labs/skills), npm/pnpm, dependencies,
or upstream build scripts. Any future installer/executable needs scope-appropriate
review/approval. Maintenance observations are not a security audit or a guarantee
about future versions.

### 1.6. Owner decisions and setup evidence register

Keep assessment IDs stable; append dated decisions rather than interpreting
recommendations as consent. Future entries must record owner response/date/reference,
exact approved item/revision/action/scope/permissions/use, tasks, installed version/
source/path, discovery/function verification, usage, errors/limitations, and any
superseding approval. Record no secrets.

| Record | Owner decision / authorized scope | Tool/task association and setup evidence |
| --- | --- | --- |
| D01 — October 19, 2026 request | Documentation edits/read-only research/checks only; prohibits installations, connections/configuration, implementation, commits/pushes and deployments in this request. | Existing research tools used within scope. No new installation approved; M0-01 remains unauthorized and not started. |
| D02 — T14 | **Approved by owner**, October 19, 2026 follow-up, Section 1; supersedes the earlier pending proposal. Install only the individual project-local Skill; no unrelated dependencies/global installation. **Outcome: installed and verified.** | Source: `vercel-labs/agent-skills`, `skills/react-best-practices`, revision `063bee94c3f4df8453406c830b0a7df0f2860278`, Skill version `1.0.0`. Location: `.agents/skills/vercel-react-best-practices/`. All 76 upstream files match pinned Git blob hashes. Native Codex `skills/list` with repository cwd and `forceReload: true` returned its SKILL.md, `scope: repo`, `enabled: true`. Intended tasks: M0-01/M0-05/M0-07–M0-09/M1-15, plus other relevant React/Next.js/RSC/rendering/data-flow/bundle/performance work. |
| D03 — T16/T17 | **Deferred by owner**, October 19, 2026 follow-up, Section 3; neither rejected nor approved for setup. | T16 retains M0-01/M0-05/M0-07–M0-09 mapping; reassess after a dev server exists and diagnostics have concrete value. T17 retains M0-07–M0-09/M4-02 mapping; reassess before M0-07. Neither installed, connected, configured or activated. T16 telemetry correction is in Section 1.5. |
| D04 — T18 and T04–T06 | **Deferred by owner**, October 19, 2026 follow-up, Section 3; preserves prior optional/later disposition, without setup approval. T15 is now tracked separately in D05. | T18: M0-07–M0-09/M4-02 UI checks; account plugins: existing M1+ mappings. No setup evidence or new prerequisites. |
| D05 — T15 | **Approved guidance by owner**, October 19, 2026 follow-up, Section 2; no separate documentation Skill or full documentation download/copy. No framework/application dependency installation authorized now. | M0-01/M0-05 and later Next.js tasks. When independently approved compatible Next.js is installed, verify actual version and bundled docs path, consult relevant sections only, and preserve root AGENTS.md. Framework availability, version/location and real usage evidence remain pending; no Next.js installation exists in this project. |
| D06 — repository-state correction | Owner reports a configured GitHub remote; October 19, 2026 follow-up, Section 4 authorizes read-only verification only. | Git checks verified repository root `/Users/ruyguerra/__portfolio/digital-twin`, `origin` fetch/push URL `https://github.com/guerraruy/digital-twin.git`, local `main` at `9c3f3be` tracking cached `origin/main`. No fetch/push or live synchronization check was run. Actions permissions, secrets and hosted workflow readiness remain unverified; H7/AC-13 updated accordingly. |
| D07 — October 19, 2026 M0-01 checkpoint | Owner explicitly authorizes M0-01 implementation only, subject to separate tooling approval. **Approved by owner in the follow-up request:** install/configure the ten exact packages below and their ordinary transitive/platform dependencies, project-locally, with telemetry disabled. No unrelated packages, global setup, paid services or external accounts authorized. Prior metadata-only permission is superseded for this bounded setup. **Follow-up approval:** official Node 22.23.3 through existing fnm, project use only with no default change; installed and verified. No direct package changes authorized. | Fresh inspection: clean Git working tree; project contains governance documents, LICENSE, ignore rules and installed T14, but no application/package/lockfile or bundled Next.js docs. Node `22.12.0`, npm `10.9.0` verified. Reviewed T14 SKILL.md and serialization/third-party guidance; session catalog exposes local/web/browser tools and unrelated connectors, with no Next DevTools MCP. Reuse T07/T14 and T15 after approved setup; retain deferred tools inactive. Exact approved packages, sources and scope follow below; follow-up verification resolves the initial runtime/browser blockers. Security disposition is explicitly accepted under D08; see the verification report and its review deadline. |
| D08 — October 19, 2026 M0-01 security acceptance | **Explicitly approved by owner** after reviewing the report: temporary risk acceptance for `GHSA-vfj7-8cjw-p6xm`, M0-01 local development/lint tooling only. No blanket advisory waiver, dependency change, CI exception or audit bypass authorized. | Accepted installed chain: `eslint-config-next@16.4.2` → `@next/eslint-plugin-next@16.4.2` → `fast-glob@3.3.1` → `micromatch@4.0.8` → `braces@3.0.3`. Current reviewed configuration has no untrusted glob input; lint/build instrumentation recorded zero affected-path calls, while a controlled glob setting reached them. Justification: clean production audit, no compatible published fix found in the investigation, limited current exposure. Vulnerable code and full-audit findings remain. Preserve exact locked versions/configuration, keep production audit clean, and prohibit externally controlled glob patterns, forced fixes, incompatible downgrades, unapproved overrides, suppression, general bypasses and broad allowlists. **Reassess by November 19, 2026 or implementation of M1-17, whichever comes first; sooner on a compatible fix or exposure change.** Remove acceptance/adopt a verified compatible fix under dependency approval policy. Any CI exception requires separate advisory/chain-specific review. Full terms and evidence: [verification report](docs/verification/M0-01.md#scoped-owner-security-exception). |

| Record | Owner decision / authorized scope | Tool/task association and setup evidence |
| --- | --- | --- |
| D10 — October 19, 2026 M0-02 dependency approval/setup | **Explicitly approved by owner** after D09: project-local `zod@4.6.7`, `yaml@2.9.1`, `mdast-util-from-markdown@2.1.0`, `vitest@5.0.5`, `vite@8.3.4` and their ordinary required transitive/platform dependencies; lifecycle scripts disabled, pinned Node 22.23.3/npm 10.9.9. No additional dependency, external account, paid API or publication approval. | Installed exact runtime parser/schema dependencies and development-only Vitest/Vite; strict-engine clean locked install passed (409 packages). Full dependency-tree check passed; no existing locked versions/integrities/resolved URLs changed. The resolved graph adds 85 package paths including platform variants, with only dependency-classification changes to four existing entries. Reviewed scripts; lifecycle scripts remained disabled. Production audit: exit 0, zero findings. Full audit: exit 1, same five D08 development-only entries; **no new findings**, no waiver or expanded D08 scope. Existing lint/Next configuration unchanged. Actual minimal parser/CLI and 72 tests pass; type/lint/format/build and schema generation pass. See [M0-02 verification](docs/verification/M0-02.md) for exact commands, versions, review and limitations. T07/T08 reused; T15 bundled testing guidance consulted; no applicable Skill execution or new MCP/plugin. |
| D11 — October 19, 2026 M0-03 checkpoint | Owner authorizes M0-03 implementation only. Existing D07/D10-approved tools suffice within unchanged scope; no new setup or approval required. | T01/T07/T08 reused; T15 Next 16.4.2 bundled testing guidance consulted, T14 not applicable to non-React code. Runtime/direct versions verified; dependency lock and lint/Next configuration unchanged. Course/source contracts, template, schemas and CLI implemented and verified; [report](docs/verification/M0-03.md) and checkpoint below. Deferred tools remain inactive. |

### M3 visual and knowledge planning checkpoint

December 7, 2026. Reuse T14/T15 and T21 for the local homepage adjustment.
The installed Next.js 16.4.6 and Playwright Core 1.64.1 with existing Chrome
are sufficient. For later technical disclosures and screenshot enlargement,
reviewed native HTML disclosure and dialog guidance. Prefer built-in controls
with focused keyboard, focus and deep-link checks. The expanded knowledge
workflow still fits T19–T22 under their existing access and approval boundaries.
No new dependency, connection or activation is proposed. Recheck relevant
capabilities at implementation. [HTML disclosures](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element) · [W3C modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

### M3 Digital Twin case study review checkpoint

December 7, 2026. Reused T14/T15 for the existing React presentation,
T19 for the project Skill update, T20 for pinned evidence, and T21 for local
preview, browser checks, and offline workload planning (M3-04 through M3-08).
The illustration uses the existing icons and theme tokens. The owner requested
no AI provider calls, hosted migration, or publication during review.
No new tool, connection, credential, or activation was needed.

### M2-13 publication checkpoint

December 7, 2026. Reuse T19–T22 and the installed Git, Node 22.23.3,
uv 0.12.3, the accepted Python 3.14.5 runtime, and locked project packages.
Use existing GitHub Actions, Vercel and the owner-local Supabase profile.
Review official GitHub and Vercel operation contracts and Voyage pricing within
that scope. No new tool or connection was proposed or activated. This session
has no authorized hosted write scope. The next live capability check belongs
to a separately authorized operation. [Verification](docs/verification/M2-13.md)

December 9, 2026. For owner-authorized technical publications, reuse T19–T22,
the existing GitHub credential helper, locked Node/Python tools, and protected
Actions. Keep the existing owner profile, ready corpus, approved PDFs, chat
settings and rollback checks. The print-impact check uses PostCSS from the
locked Tailwind toolchain. No installation, new credential or service is needed.

### M2-12 maintenance rehearsal checkpoint

December 7, 2026. Reused T19 native session evidence, T20 isolated Git and
T22 GitHub, Vercel and restricted Supabase evidence. The closeout reuses
T21 verification results for the reviewed pages, PDFs and changed boundaries.
The three-file documentation update required no new tool, connection or
credential. [Integrated verification](docs/verification/M2-12.md)

### M2-11 repository Skills checkpoint

December 7, 2026. Reused T19 native Codex repository Skills and the bundled
`skill-creator` validator, T20 local Git, and T21 installed Node, Python and
local review tools. Checked the current client and tool catalog and reviewed
the official [Skill discovery](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)
and [App Server](https://learn.chatgpt.com/docs/app-server#skills) guidance.
Local authoring and native verification cover the task without a separate
Skill runner, plugin, connector or dependency. Existing release tooling is
referenced within its documented authority. [Verification](docs/verification/M2-11.md)

### M2-10 Session Pooler and public repository checkpoint

The owner selected Supabase Session Pooler for IPv4 and accepted the local
implementation, public-repository review and recovery archive retention on
December 7, 2026. Reused T21 and T22, the
existing Psycopg and pytest installation, Git, and read-only GitHub access
for the connector tests, repository review and authorized archive retention.
No new tool setup is required. Hosted writer validation, database changes,
repository visibility, protections and release execution have separate owner
approval gates. [Stage B checkpoint](docs/verification/M2-10.md#stage-b-operational-blocker-follow-up)

### M2-09 private PDF review tooling checkpoint

December 4, 2026. Reused the approved T14 React guidance, T15 bundled Next.js
16.4.6 routing documentation, T20 local Git and T21 verification tools. Node
22.23.3, npm 10.9.9, Playwright Core 1.64.1 and Chromium 156.0.8078.4 were
available. The checkout's PDF verifier environment resolves to Python 3.14.10.
The isolated rehearsal reused the retained M1-17 Python 3.14.5 environment and
verified pypdf 6.21.1 there before executing PDF inspection. The installed
macOS `sips` command supplied local pagination evidence. The available
Skills, plugins and MCP tools offered no additional prerequisite. No new tool,
installation, connection or credential decision was needed. [Verification](docs/verification/M2-09.md)

December 7, 2026 follow-up. Reused T14, T15, T20 and T21 for the private CV
download button, byte-for-byte PDF reuse and the production boundary check.
[Verification](docs/verification/M2-09.md#private-preview-download-follow-up)

The two-row print contact revision reused T14, T20, and T21 with the existing
Chromium, pypdf, and macOS rasterization tools. [Verification](docs/verification/M2-09.md#two-row-print-contact-layout)

### M2-08 private course review tooling checkpoint

December 4, 2026. Reused the approved T14 React guidance, T15 bundled Next.js
16.4.6 routing documentation, T20 Git and T21 verification tooling from
M2-04/M2-09. Verified Node 22.23.3, npm 10.9.9, Vitest 5.0.5 and Playwright
Core 1.64.1 with the previously installed Chromium 156.0.8078.4. Available
Skills, plugins and MCP tools added no requirement for this offline task.
Existing local tooling covers the preview, semantic validation and production
boundary checks. No new installation, connection, credential or service
decision was needed. [Verification](docs/verification/M2-08.md)

### M2-01 incremental embedding tooling checkpoint

December 4, 2026. Reused T20 Git and T21 verification tooling, the accepted
M1-17 Python 3.14.5 environment with locked pytest/Psycopg/tokenizers, and the
cached M1-07/D94 Docker PostgreSQL 17/pgvector profile. The checkout venv
symlink had moved to 3.14.10, so a temporary copy of the M1-17 venv selected the
current checkout's Python source. Reviewed the available Skills, plugins and MCP
tools and refreshed the official Voyage, pgvector and Astral references.
The owner's M2-01 request authorizes synthetic isolated verification. No new
installation, connection or credential decision was needed.
[Verification](docs/verification/M2-01.md)

### M2-02 release admission tooling checkpoint

December 4, 2026. Reused T20 Git, T21 verification tooling, the existing
M1-17 Python 3.14.5 environment with locked pytest 9.1.1 and Psycopg 3.3.6,
Node 22.23.3, and Docker Desktop 29.8.0 with the cached PostgreSQL 17.11 /
pgvector 0.8.7 image and existing loopback harness. Reviewed available Skills,
plugins and MCP capabilities and refreshed PostgreSQL advisory lock and Psycopg
transaction guidance for the changed boundary. Existing approved tools cover
the task. The isolated test authorization requires no new tool, connection,
credential or service decision. [Verification](docs/verification/M2-02.md) ·
[PostgreSQL advisory locks](https://www.postgresql.org/docs/17/explicit-locking.html#ADVISORY-LOCKS) ·
[Psycopg transactions](https://www.psycopg.org/psycopg3/docs/basic/transactions.html)

### M2-03 rollback and withdrawal tooling checkpoint

December 4, 2026. Reused T20 Git, T21 Python 3.14.5, pytest 9.1.1,
Psycopg 3.3.6 and the Docker Desktop 29.8.0 loopback harness with the
cached PostgreSQL 17.11 / pgvector 0.8.7 profile. Reused T22 Vercel
deployment and domain guidance for the owner-operated runbook. Reviewed
available Skills, plugins and MCP tools and checked current official
documentation for restrictive row policies, promotion, protection, rollback
and project domain removal. Existing tools cover the changed SQL, Python
and operational boundaries. The owner authorized isolated synthetic
verification. No new installation, service connection, credential or hosted
operation was needed. [Verification](docs/verification/M2-03.md) ·
[PostgreSQL policy semantics](https://www.postgresql.org/docs/17/sql-createpolicy.html) ·
[Vercel rollback](https://vercel.com/docs/instant-rollback)

### M1-16 targeted Week 5 acceptance (D164)

December 2, 2026. The owner authorized the two recorded Week 5 questions once
each, up to USD 0.04 in reservations, with reuse of D154/D155, focused offline
checks and a local commit. Existing approved tools sufficed.

| Approved tool and source | Scope and disposition |
| --- | --- |
| [Node.js](https://nodejs.org/) 22.23.3 and [Vitest](https://vitest.dev/) 5.0.5 | **Strongly recommended, reused.** Project-local locked test workflow and a loopback relay check. No credentials, account access, or provider cost for offline checks. |
| [PostgREST](https://github.com/PostgREST/postgrest/releases/tag/v16.5) 16.5 and the existing Python/Psycopg/Docker harness | **Strongly recommended, reused.** Same D155 checksum-verified temporary executable and restricted loopback corpus access. Reused the approved Gemini/Voyage/Redis connections solely for the two submissions. No new dependencies, tools or services. |

[Focused verification and measured results](docs/verification/M1-16.md#d164--targeted-week-5-acceptance).

### M1-16 single case 04 attempt (D165)

December 2, 2026. The owner authorized one exact case 04 submission after
focused checks, with up to USD 0.02 in additional reservation. Reused the
installed Node.js 22.23.3/Vitest 5.0.5 workflow and the checksum-verified
PostgREST 16.5/Python/Psycopg/Docker harness under D164's existing access and
tooling scope. No new tools or services were needed. The temporary diagnostics
compiled. The attempt met the existing admission and settlement controls and
stopped at the official input-count guard. [Verification and measured outcome](docs/verification/M1-16.md#d165--single-case-04-attempt).

### M1-16 context and citation reliability (D166)

December 2, 2026. The owner authorized a general correction to context fitting,
citation construction and partial answers, followed by one exact case 04
submission. The live envelope allows one Voyage embedding, one restricted
retrieval RPC, up to two Gemini counts, one generation and up to USD 0.02 in
additional reservation. No generation retries. Reused the installed Node.js
22.23.3, Vitest 5.0.5 and Zod workflow, the existing direct Gemini REST adapter
and the checksum-verified PostgREST 16.5/Python/Psycopg/Docker bridge under
D164's existing local and service scope. No new tools or services were needed.
Google's count and billing references were checked. [Verification and measured outcome](docs/verification/M1-16.md#d166--counted-context-and-server-built-citations).

### M1-19 Production configuration checkpoint (D169)

December 2, 2026. The owner authorized configuration of the existing Vercel
Production environment using the existing authenticated tools and local
credentials. Preview deployment, public chat activation and promotion require
separate approval. Existing approved tools suffice.

| Tool/scope | Assessment and M1-19 decision |
| --- | --- |
| T11 — [Vercel CLI](https://vercel.com/docs/cli/env) 68.2.0; Vercel | **Strongly recommended, reused.** Existing installed native CLI, Apache-2.0 and compatible Node 22. Existing authenticated scope, writes to the receipt-linked project and Production target only. Secret values via stdin, metadata read-back, no new installation or Vercel deployment. Hosting eligibility remains subject to plan terms. |
| T07 — [GitHub Actions artifact API](https://docs.github.com/en/rest/actions/artifacts); GitHub | **Strongly recommended, reused.** Existing credential helper and Python 3 HTTPS verifier, using authenticated read-only access to the private repository and the signed artifact download. No added dependency or service. Existing artifact retention and account allowances apply. |
| T08 — [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi); Upstash | **Strongly recommended, reused.** Existing direct adapter, instance and credential, with a separate stable Production key namespace. Scoped ledger checks within the Free command allowance. Confirm opening balances before initialization and verify account settings before chat. |

Recorded 22 Production settings and the three false chat gates. Initialized
the owner-confirmed Production ledger and verified both zero UTC balances
and historical accounting. Added the protected workflow stage operation. Reverified
artifact `15628381062` and documented the protected production-target staging
procedure. The owner authorized one deploy and confirmed the two opening
balances. [Run 46927728945](https://github.com/guerraruy/digital-twin/actions/runs/46927728945)
passed artifact and safety preflight. Vercel CLI rejected the protected
credential's user lookup before creating a deployment. The verified
Gemini Tier 1 quotas and Frankfurt Redis configuration are recorded in the
[M1-19 report](docs/verification/M1-19.md). The owner supplied a project-scoped
replacement and authorized one dispatch. [Run 46932158235](https://github.com/guerraruy/digital-twin/actions/runs/46932158235)
uploaded the accepted artifact once. The post-deploy check flagged the API
status field. A corrected read-only check verified that the protected READY
deployment has no assigned aliases. Authenticated locale routes, two
citation anchors, three receipt-matched PDFs and the disabled-chat fallback
passed. The owner accepted the protected preview and the Portuguese mobile
Slow 4G Lighthouse run. Performance 98, Accessibility 96, Best Practices
96, SEO 54, FCP 0.9 s, LCP 2.2 s, TBT 130 ms, CLS 0 and Speed Index 1.2 s.
The [focused review](docs/verification/M1-19.md#owner-acceptance-and-focused-lighthouse-review)
confirmed one scroll-entry link below WCAG AA contrast, to be corrected
before public launch. The favicon 404 and protected-host SEO score are
nonblocking. M1-19 remains In progress for the contrast correction,
provider/privacy approval, protected two-question chat smoke and final
launch authorization. The current deployment and all three false gates
were preserved.

The owner confirmed Voyage Tier 0 at 3 RPM and 10,000 TPM for the
`voyage-context-4` group, accepted the existing retention/model-improvement
opt-in for the owner's approved public content and declined a payment
method. The scoped correction updates the localized disclosure, scroll-entry
contrast and favicon. The protected `stage-m1-19` operation reuses the
accepted PDF bytes and corpus pins. The private chat authorization is
conditional. The verified Vercel Hobby plan is outside the stated scope of
the published Vercel processor DPA, so the chat gates remain false pending
applicable processor coverage. Public chat also requires a documented basis
and safeguards for any visitor personal data sent to opted-in Voyage.
[Run 46944781408](https://github.com/guerraruy/digital-twin/actions/runs/46944781408)
successfully staged artifact `15640369923` at
[the corrected protected preview](https://digital-twin-c9qmv8nt3-guerraruys-projects.vercel.app/pt-BR).
The localized notice and link, transform-only contrast correction, favicon,
receipt, authentication and absence of aliases passed focused checks.
The private smoke was held before either submission. Redis confirmed
unchanged balances and zero active leases. M1-19 remains In progress.
[Decision and evidence](docs/verification/M1-19.md#owner-privacy-decision-and-corrected-release)

The owner reaffirmed Vercel Hobby and Voyage Free Tier and accepted the
documented residual risks, subject to mandatory requirements. The owner-only
smoke remains held on evidence of binding GDPR Article 28(3) terms for the
hosted function's rate-limit IP processing. This is separate from platform
protection, vendor choice and discretionary safeguards. The deployment
and disabled gates remain in place.
[Final owner decision](docs/verification/M1-19.md#final-owner-decision-and-smoke-disposition)

The [owner-operated handoff](docs/verification/M1-19.md#owner-operated-release-handoff)
prepared protected artifact reuse, a read-only ledger check and sequential
instructions for the two private questions, rollback and separately approved
public launch. The owner will dispatch and perform the remaining operations.
The deployment and public acceptance checklist remain pending.

### M1-18 hosted release preparation checkpoint (D168)

December 2, 2026. Owner authorized local preparation and a commit from
`7b5a01fa7c540a11cc64c0a93b52154ad6b8cc96`. Existing T07/T08/T09 tools and T14
guidance suffice for the local changes and verification. T15 was used for the
Next.js 16.4.6 bundled output-file tracing guidance. Existing D97/M1-08 corpus,
M1-16 live evaluation and D167 validation evidence carry forward.

| Tool/scope | Assessment and M1-18 decision |
| --- | --- |
| T07/T08/T09 — installed project npm, uv/Python, Psycopg and Playwright; existing Actions setup | **Strongly recommended: reuse** the approved lockfiles, client and browser. Network access in CI is for locked dependency/browser acquisition and the scoped read-only Supabase API step. Local verification uses existing tools. No new service, library, model or subscription. |
| T11 — Vercel CLI 68.2.0; Vercel; [source](https://github.com/vercel/vercel/tree/main/packages/cli), [build docs](https://vercel.com/docs/cli/build), [registry](https://www.npmjs.com/package/vercel/v/68.2.0) | **Strongly recommended**, available upstream and uninstalled locally. Apache-2.0, Node ≥20, npm pin compatible with Node 22. Job-local install with lifecycle scripts disabled. Temporary minimum available scope token and project IDs for local Build Output API packaging. No runtime secrets pulled, no deploy command. Existing app dependencies are locked; CLI transitive resolution is separate. The owner approved this pin and scoped token use for one protected M1-18 preparation after the D168 security and compatibility review. Hosting plan terms apply separately. |
| GitHub upload-artifact v7.0.1; GitHub; [source and license](https://github.com/actions/upload-artifact/tree/043fb46d1a93c77aae656e7c1c64a875d1fc6a0a) | **Strongly recommended**, pinned upstream candidate, with hosted execution pending. MIT, maintained, Node 24 action runtime on GitHub-hosted runners. Job artifact access only, no extra token, 14-day retention. Artifact contains release metadata and deployable public application code. GitHub's visibility and storage allowance apply. The owner approved activation for one protected M1-18 preparation after the pinned action review. |
| Hosted account plugins and new service tooling | **Not recommended** for this checkpoint. Existing project tooling and owner consoles cover the required operations without granting an additional plugin account access. No installation or connection. |

D168 local authorization does not activate the proposed tools or hosted
credentials. The owner setup, terms, required decisions and exact steps are in
[the hosted release runbook](docs/hosted-mvp-release.md). Verification and
remaining gates are recorded in [the M1-18 report](docs/verification/M1-18.md).

### M1-17 CI validation and D08 reassessment (D167)

December 2, 2026. The owner authorized one minimal workflow, its local
rehearsal and a local commit. The starting revision had no Actions workflow.
Reuse the existing Node/npm, uv/Python, tokenizer and Playwright/PDF tooling.
The workflow uses official SHA-pinned GitHub checkout and Node setup and
Astral uv setup, with read-only repository access. H7 remains pending for
hosted runs. T14 was consulted for the corrected responsive navigation tests.

GitHub withdrew the original D08 advisory. D167 closes that historical
exception and resolves the three active lint-tree advisories found in the
reassessment with a targeted lockfile refresh. No production dependency
or direct tooling version changed. [Security and workflow evidence](docs/verification/M1-17.md).

### M1-15 wider network and locale navigation (D162)

December 2, 2026. Reused T14, the installed Next.js build and approved
Playwright/Chromium workflow. Verified the wider panel and locale position
restoration in the local preview. Existing tools sufficed.
[Verification and screenshot locations](docs/verification/M1-15.md#d162--wider-network-and-locale-navigation).

### M1-15 network node label fit (D161)

December 2, 2026. Reused T14, the installed Next.js build and approved
Playwright/Chromium workflow. Verified all three locales at desktop and mobile
widths and at native 200% page zoom. Existing tooling sufficed.
[Focused verification](docs/verification/M1-15.md#d161--network-node-label-fit).

### M1-15 network navigation and chat switching (D160)

December 2, 2026. Reused the approved T14, Next.js and Playwright/Chromium
workflow from D159. Native links serve the three Knowledge destinations.
Intelligence buttons retain their explanations. The chat stays mounted while
the network is visible. No new tool or service setup.
[Focused verification](docs/verification/M1-15.md#d160--network-navigation-and-chat-switching).

### M1-15 interactive visual signature (D159)

December 2, 2026. The owner approved the overall visual direction and requested
the interactive Digital Twin network for the MVP. Reused T14, the installed
Next.js 16.4.6 build tools, and Playwright Core 1.64.1 with the approved
Chromium 156.0.8078.4. Native buttons and authored SVG/CSS suffice within
existing project permissions. No new dependency, account, external asset or
service. [Interaction evidence and owner preview](docs/verification/M1-15.md#d159--interactive-visual-signature).

### M1-15 final visual polish (D158)

December 2, 2026. The owner requested final visual refinement and approved the
conceptual Digital Twin graphic. Reused the installed T14 guidance, Next.js
16.4.6 local font assets, and the approved Chromium/Playwright loopback demo.
Native markup and authored CSS/SVG suffice. No new tool, asset host, account,
permissions, or service. [Measurements and final preview](docs/verification/M1-15.md#d158--final-visual-polish).

### M1-15 editorial portfolio review (D157)

December 2, 2026. The owner requested a second presentation-only round from the
uncommitted D156 redesign. Reused T14, the bundled Next.js 16.4.6 font guidance
and Playwright Core 1.64.1 with the approved Chromium 156.0.8078.4. The
[HTML disclosure model](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element)
guided the mobile controls. Local fonts, locked tools and the isolated demo
sufficed within their existing permissions. No new setup, account or service.

[Editorial review and evidence](docs/verification/M1-15.md#d157--editorial-portfolio-review).

### M1-15 portfolio visual refinement (D156)

December 2, 2026. The owner requested a presentation-only redesign and kept
visual approval open. Existing project tooling sufficed, with no tool setup,
account connection or dependency installation.

| Approved tool and source | Scope and disposition |
| --- | --- |
| T14 Vercel React guidance and T15 bundled Next.js 16.4.6 [font documentation](https://nextjs.org/docs/app/getting-started/fonts) | **Strongly recommended, reused.** Project-local server rendering, lazy chat, and `next/font/local`. Manrope and Inter are checked-in SIL OFL assets with their licenses. Font retrieval used public upstream files, and page loads use the same origin. No account or font subscription. |
| [Playwright Core](https://playwright.dev/) 1.64.1 and approved Chromium 156.0.8078.4 | **Strongly recommended, reused.** Project-local screenshot and keyboard inspection, with loopback navigation and mocked chat. Reused the browser license and maintenance assessment and the guarded demo. No new credentials, external account, or provider charge. |

[Visual review and focused evidence](docs/verification/M1-15.md#d156--portfolio-visual-refinement).

### M1-15 and M1-16 consolidated acceptance (D155)

December 1, 2026. The owner approved five single submissions with a maximum
USD 0.10 reservation, reuse of D154, local accessibility preparation and a
local verification commit. Existing approved tooling sufficed.

| Approved tool and source | Scope and disposition |
| --- | --- |
| [Node.js](https://nodejs.org/), [Vitest](https://vitest.dev/), [PostgREST](https://github.com/PostgREST/postgrest/releases/tag/v16.5), and the existing Python/Psycopg/Docker harness | **Strongly recommended, reused for M1-16.** Installed local tooling and the checksum-verified, previously approved temporary PostgREST binary. Retained existing license, maintenance and compatibility assessments. Loopback restricted corpus access and existing scoped Gemini/Voyage/Redis connections only. Provider usage and the ledger reservation are recorded in the report. |
| [Next.js](https://nextjs.org/) and [Playwright Core](https://playwright.dev/) with the existing Chromium demo | **Strongly recommended, reused for M1-15.** Project-local locked tools, existing license and maintenance assessments, loopback only. The demo intercepts chat and blocks external traffic. No provider fee or new dependency. Lighthouse remains a single manual pre-release review in M1-19. |

[M1-15 manual review and acceptance](docs/verification/M1-15.md#d155--consolidated-local-acceptance)
and [M1-16 baseline](docs/verification/M1-16.md).

### M1-15 answer-level citations and grounded acceptance (D154)

December 1, 2026. Reused the approved project-local Vitest and ESLint, the
existing restricted integration harness, and the locked Playwright/Chromium
tooling. The owner authorized one React CV attempt after focused checks, followed
by local browser verification and a local commit. Existing approvals covered
tooling and service access. No new tool setup was needed.

The validator now associates citations with the answer as a whole. It still
checks source approval, retrieved membership, exact citation data, public
destinations, evidence categories, quotations and safe text. All 26 focused
tests passed. The one live request returned an approved and supported CV answer
in 3,688 ms at an estimated provider cost of USD 0.002147. A local Chromium
replay followed the employment citation and verified both CV anchors. M1-15 remains
**In progress** pending live refusal and manual accessibility acceptance.
[Verification and M1-16 reuse](docs/verification/M1-15.md#d154--answer-level-citations-and-grounded-acceptance)

### M1-15 native Gemini structured outputs (D153)

December 1, 2026. Reused the approved Gemini REST adapter, project-local Zod
and Vitest, and the private integration harness with the existing PostgREST
and Redis controls. The owner authorized one React CV submission after focused
checks passed. Counting and streaming used the same schema-bearing request.
A 899-token schema reserve brought the official 1,430-token count to 2,329
against the existing 2,346-token ceiling. The single response passed JSON,
contract, request metadata and citation resolution checks, then failed at
`paragraph_support`. No response was accepted. No retry or follow-up
investigation occurred. M1-15 remains **In progress**.
[Verification and bounded live result](docs/verification/M1-15.md#d153--native-gemini-structured-outputs)

### M1-15 grounded acceptance after the validation fix (D152)

December 1, 2026. One owner-authorized React CV submission with Flash-Lite
completed Gemini SSE with `STOP`, then failed at `json_syntax` in `JSON.parse`.
No answer or citation was accepted. The request took 3,200 ms and used 1,429
Gemini input, 760 output, zero thinking, and 14 Voyage tokens. Estimated cost
was USD 0.002331 with application rounding. Reused the 160 passing D151 tests
and existing approved tooling. Removed the private diagnostic and temporary
bridge resources. No retry or follow-up investigation. M1-15 remains **In
progress**. Next task is offline verification of a strict JSON generation
contract using synthetic fixtures, preserving counted request identity and
existing validation rules. [Attempt evidence](docs/verification/M1-15.md#d152--one-grounded-attempt-after-the-validation-fix)

### M1-15 grounded response validation review (D151)

December 1, 2026. The retained D150 receipt confirms Gemini reached `STOP`
and completed adapter validation. The downstream rejection stage is unknown.
Fixed rejection of valid escaped JSON while preserving duplicate-key and
citation checks, and shortened the answer instructions. Reused the approved
project-local T07/T08 Node, Zod, Vitest, ESLint and Prettier tooling within
its existing scope. No new tool decision or setup was needed. Focused offline
verification passed. See [findings and next-attempt diagnostic](docs/verification/M1-15.md#d151--offline-grounded-response-validation-review).
M1-15 remains **In progress**. A real submission requires separate authorization.

### M1-15 final session attempt and handoff (D150)

December 1, 2026. The owner accepted ledger and bridge preflight and authorized
one React CV question with the corrected private runner. Admission, Voyage,
restricted retrieval, Gemini counting and Flash-Lite generation each reached
HTTP 200. The application returned a safe `provider_failure` in 3,996 ms.
No answer or citation was accepted. The December ledger retained the USD 0.02
reservation. No retry or follow-up investigation was performed.

M1-15 remains **In progress**. The next session should review response
validation offline using the accepted answer contract and synthetic fixtures.
Preserve the deadline, accounting and citation rules. Schedule the next
grounded question only after a focused review and explicit authorization.
Browser citation navigation, live refusal and the manual accessibility review
remain pending. See [final session evidence](docs/verification/M1-15.md#d150--final-grounded-attempt-and-session-handoff).

### M1-15 recovered ledger and restricted bridge (D149)

December 1, 2026. The owner confirmed December and January opening balances
of USD 0.00. The existing namespace and epoch were recovered and read back.
The standalone Flash-Lite synthetic diagnostic remains recorded separately.
The retained corpus and temporary restricted bridge passed preflight using
the available pinned Python 3.14.5 and PostgREST 16.5. No dependencies or
infrastructure were added.

The one local submission returned `unavailable` before Redis admission
because the private runner compared the configured endpoint with a
normalized URL. The runner comparison was corrected offline. The bridge
and credentials were cleaned up, the recovered ledger remained unchanged,
and no second question was submitted. M1-15 remains **In progress**.
See [verification](docs/verification/M1-15.md#d149--ledger-recovery-and-grounded-submission).

### M1-15 monthly ledger recovery and rollover correction (D148)

December 1, 2026. The owner approves in-place recovery in the existing Redis
namespace and epoch, conditional on confirmed opening balances, plus one
grounded question after preflight. Existing Node, Vitest and the approved
Upstash REST adapter suffice. The admission script can now advance across a
gap using both reconciled counters. Adjacent rollovers keep their existing
behavior, and missing or invalid balances fail closed.

The available records do not establish December spending or January
reservations. No opening balance was set and no question was submitted.
See [focused verification and recovery requirements](docs/verification/M1-15.md#d148--monthly-ledger-recovery-and-rollover).
M1-15 remains **In progress**.

### M1-15 restored Redis ledger preflight (D147)

December 1, 2026. The owner restored the prior backup to the replacement
Upstash database and authorized one grounded question conditional on preflight.
Reused the approved local Node runtime and read-only ledger preflight. Redis
returned HTTP 200 and the restored namespace and epoch matched. Redis confirmed
December UTC while the ledger still recorded October with November as its next
month. The December and January budgets were absent. The existing admission
code cannot advance across that gap. The run stopped before opening the
PostgreSQL bridge, submitting a question, or reserving funds. M1-15 remains
**In progress**. See [verification](docs/verification/M1-15.md#d147--restored-redis-ledger-preflight).

### M1-15 Next.js security patch and grounded preflight (D146)

December 1, 2026. The owner accepts the Flash-Lite change and authorizes the
Next.js patch and one bounded grounded attempt. Use the existing project npm
and Vitest tools, Vercel's installed T14 guidance, and the 16.4.6 bundled T15
route-handler/upgrade documentation. The previously approved PostgREST,
Psycopg and Upstash path remains the grounded-test path. No new tool or
infrastructure is needed for the completed framework work.

Pin Next.js 16.4.6, the latest stable 16.x release checked in npm and Vercel's
release listing. It includes the fixes documented in Vercel's 16.4.5 security
release. The matching environment and SWC packages are the only transitive
changes. Typecheck, focused route and CSP checks, the production build and the
loopback CSP HTTP verification passed. The strict CSP version pin was updated
after review of the actual framework output.

The configured Upstash hostname returned `ENOTFOUND` within and outside the
sandbox. Its ledger and month continuity could not be verified. The recorded
private bridge and credential handoff were also unavailable. No question,
provider or retrieval calls, reservation or ledger writes occurred. M1-15
remains **In progress**. See [verification](docs/verification/M1-15.md#d146--nextjs-security-patch-and-grounded-preflight).

### M1-15 Flash-Lite model switch (D145)

December 1, 2026. The owner approves `gemini-3.5-flash-lite` and one bounded
synthetic generation on the existing Gemini Developer API. The owner confirms
the dedicated Digital Twin project has paid billing and credits. The scope
preserves the existing infrastructure and accounting. M1-15 remains In progress.

| Tool | Decision for M1-15 |
| --- | --- |
| Installed [Node](https://nodejs.org/) and [Vitest](https://vitest.dev/), OpenJS and Vitest maintainers | Reuse the pinned local runtime and test runner for scoped verification. Stubs require no credentials. The one live operator run uses the ignored Gemini key only for the existing Google REST endpoint. |
| [Gemini REST](https://aistudio.google.com/api-reference/generate-content) and [token counting](https://aistudio.google.com/api-reference/tokens/count-tokens), Google | Reuse the installed project adapter. Google's [model and price reference](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [thinking guide](https://aistudio.google.com/docs/thinking#thinking-levels) document the stable ID, standard paid pricing and minimal thinking. |
| [Google Gen AI SDK](https://github.com/googleapis/js-genai), Google, Apache-2.0 | Leave uninstalled. No SDK, new Skill, plugin, dependency, or account connection is needed for this REST configuration change. |

Standard paid pricing is USD 0.30 per million input tokens and USD 2.50 per
million output tokens including thinking. The existing 2,346 total counted-input
and 1,024 output-plus-thinking caps fit the USD 0.02 request allowance with the
full existing Voyage reserve. Keep the USD 5 monthly ceiling and 20-second
production deadline. Revalidate the price table before March 1, 2027, the
internal fail-closed review deadline.

The single synthetic Flash-Lite generation passed within the production
deadline. Typecheck and 208 focused tests passed. The production build
compiled and generated pages, then stopped at the Next.js security advisory
for 16.4.2. Upgrade to a verified patched version before release. See
[verification and the next grounded acceptance step](docs/verification/M1-15.md#d145--flash-lite-synthetic-generation).

### MVP completion and verification decision (D144)

December 1, 2026. The owner approves a focused path to the public MVP at
`https://ruyguerra.dev`. Apply AGENTS.md's risk-based testing policy, use one
concise manual accessibility review, and run Lighthouse once manually before
public release. Address meaningful findings and recheck affected behavior.
Use six representative M1-16 cases within the approved 6–10 range and count
applicable M1-15 evidence toward that baseline. Keep GitHub Actions and Vercel
delivery minimal while preserving approved content, privacy, spending, access,
artifact consistency, and rollback protections. Keep M2–M4 functionality for
after public MVP release. This decision changes acceptance scope, and task
statuses remain unchanged.

### M1-15 provider blocker review and safe checkpoint (D143)

October 27, 2026. Owner stops repeated live tests and explicitly authorizes one
scoped checkpoint commit, `feat(chat): add accessible chat UI and local acceptance tooling`,
after offline scope/integrity/secrets and production-isolation review. No provider,
database or Redis contact, model/configuration/budget/timeout change, push or deploy.
Existing approved Git/Node/Vitest/Python tools suffice; T14 React Best Practices
is reused for UI review. No installation, new tool/service or online research.

Reviewed all 48 pending files: completed UI/localization/fallback and synthetic
browser tooling, approved-source corpus release metadata, prepared-context sizing,
Gemini compatibility/sanitized diagnostics, and explicit private acceptance policy
with focused regressions. Credential-value/pattern/artifact scans find no secrets;
`.env` stays ignored, no temporary credentials/logs/binaries/screenshots included.
Offline reconstruction matches accepted D97 release and fingerprint. Public route,
ingress gates, pricing/Redis Lua, canonical sources, dependencies and migrations
are unchanged. Public factory cannot mint/pass the private capability; production
remains **20-second deadline / 40-second lease**.

D142 confirms generation **HTTP 503**, 14,191 ms (total 15,274 ms), after official
count 1,419 and valid retrieval/context. No additional Google code/status was
retained; Retry-After and request-ID headers were absent. Suspected provider
availability/overload is consistent with owner-reported Google guidance, **not a
proven root cause**. No valid answer/citations or successful real grounded acceptance.
Current accounting is not queried; D142's last verified USD 0.10 history is preserved.

[Offline review, verification and checkpoint scope](docs/verification/M1-15.md#d143--provider-blocker-review-and-safe-checkpoint).
**M1-15 remains In progress**. Future minimum diagnostic starts with Google
status/support review for the recorded UTC/model/account context; any new minimal
synthetic generation diagnostic requires separate explicit authorization, retained
controls and no automatic retry. No new RAG attempt is authorized by this checkpoint.

### M1-15 isolated 60-second acceptance policy (D142)

October 26–27, 2026. Owner explicitly authorizes the minimal private test policy,
offline checks and, only after mandatory checks pass, one React question with a
60-second overall deadline, 80-second lease and at most USD 0.02 additional reserve.
Production remains 20/40 seconds. Reuse approved Node/Vitest, Python/Psycopg,
PostgREST 16.5 bridge and existing provider/ledger infrastructure; no new tool,
SDK, dependency, service, model or deployment. Native Codex tools inspected;
no applicable frontend Skill or newly activated plugin is needed.

| Tool/category | Existing approval, source and scope | Decision / permissions |
| --- | --- | --- |
| Node/Vitest; OpenJS/Vitest maintainers | Installed project runtime/offline tests; [Node](https://nodejs.org/), [Vitest](https://vitest.dev/) | Reuse approved pinned versions, synthetic tests only before execution; no installation |
| Python/Psycopg/PostgREST; respective maintainers | Existing private operator harness and restricted bridge; [Psycopg](https://www.psycopg.org/), [PostgREST](https://github.com/PostgREST/postgrest) | Reuse existing permissions; approved binary reacquisition only with recorded publisher/archive/binary integrity checks and cleanup |
| Redis integration tooling | Existing REST adapter and persistent approved Upstash account | No new SDK/server/image; local Redis binaries unavailable, real local Lua suite remains skipped; synthetic adapter tests exercise changed lease arguments/expiry/settlement; live ledger must pass identity/continuity checks |

Opaque frozen in-process capability, minted and checked only in a test process,
must match at boundary and distributed limiter; transport receives the same
capability explicitly. No HTTP/header/query/body/env-only activation. Public route
and production factory never mint/pass it. Strict public/configuration schemas
still reject deadlines over 20 seconds. Private boundary additionally requires
exact counting, cost envelope, embedding limit, settlement and final validation.
Existing Redis Lua applies the 80-second argument to active leases, receipts,
expiration and cross-month reservation without changing scripts or namespaces.

Offline: 19 new policy tests; full suite **1,125 passed, 11 opt-in skipped**;
focused security/provider/answer suites **415 passed**; typecheck, lint, formatting
and production build pass. Test-only provider construction uses a private config
copy; global environment and production timeout remain unchanged. Live result and
cleanup are recorded in [D142 verification](docs/verification/M1-15.md#d142--isolated-60-second-local-acceptance).
Real result: official count **1,419**, two approved chunks, 6,644 prepared bytes;
Gemini generation **HTTP 503** in 14,191 ms (total 15,274 ms), no timeout/answer.
Voyage/RPC/count/generation each once. Prior USD 0.08 retained plus USD 0.02
conservative charge, **USD 0.10** reconciled; all bridge/credential cleanup and
corpus/security postchecks pass. No retry. Longer deadline success is unproven.
**M1-15 remains In progress**; this authorization does not approve production
activation or a production timeout change.

### M1-15 offline 60-second eligibility review (D141)

October 26, 2026. Owner conditionally authorizes one 60-second real test only if
safe isolation preserves all production/security/accounting limits; otherwise
explicitly requires stop before external access and a minimal-change report.
Reused installed local search/Node/Vitest; no new tool/dependency, documentation
network request, provider/database/Redis call, model/timeout/budget change or commit.

Offline checks: transport, boundary (including test environment) and distributed
admission reject >20,000 ms; Gemini alone permits 60,000. Redis adapter fixes the
concurrency/settlement lease at **40,000 ms**, shorter than the proposed 60 seconds.
One synthetic Vitest check passes, confirming all rejections, provider construction
without calls, and the lease argument using one fake in-process evaluation.
**Conditional real test not executed**: zero questions/calls/reservations, existing
last-verified USD 0.08 ledger untouched, no bridge credentials/resources created.

Smallest required change is an explicit non-production deadline policy consistently
accepted by transport/boundary/admission, with lease/receipt lifetime covering 60
seconds plus settlement headroom (e.g. 80 seconds), while production caps/lease and
all money/token/rate/concurrency limits stay unchanged. Requires offline isolation,
expiry/accounting tests and a fresh live execution decision; no bypass, fake clock
or memory limiter was used. Proposal not implemented under the stop instruction.
[Exact chain, eligibility evidence, proposed change and hosting review](docs/verification/M1-15.md#d141--offline-60-second-eligibility-review-execution-stopped).
**M1-15 remains In progress**. No 60-second success or justification for production
activation; hosting duration/idle/cancellation constraints remain to be reviewed
against actual account/runtime settings. Only plan/report modified; no next task.

### M1-15 corrected-serializer bounded attempt (D140)

October 25, 2026 (UTC). Owner authorizes one approved React/CV question, empty
history, maximum one Voyage/RPC/count/generation each, USD 0.02 additional hold,
preserved USD 0.06 history and unchanged limits. Reused approved private tooling,
verified PostgREST 16.5 bridge and D139 diagnostics; no dependency/infrastructure,
production route/gate change, corpus mutation, retry, commit or deployment.

D97 release/fingerprint, ready approved corpus/security and existing Redis
**USD 0.06** passed preflight. Corrected request omits candidateCount: 8 retrieved /
2 selected, **6,644 prepared / 5,689 canonical bytes**. Official Gemini count
**1,417 <= 2,346**, identical counted generation verified. One generation attempt
received **no HTTP response headers before the overall 20-second deadline**;
18,009 ms generation wait, 20,031 ms total, parent deadline abort (lower-level
`cancelled` code). No Google HTTP status/code/Retry-After/ID or completed usage
available; no invented 503/504. No answer/final citations or retry.
Voyage 14 tokens; Redis admission + settlement + two read-only audits reconciled
USD 0.02 retained addition, total **USD 0.08**, old USD 0.06 preserved. Temporary
credentials/bridge/binary cleaned up; corpus/security unchanged. [Full timed result,
diagnostic limitation and accounting](docs/verification/M1-15.md#d140--one-corrected-serializer-real-attempt-deadline-reached).
**M1-15 remains In progress**; real grounded-answer criterion not passed and
successful generation within 20 seconds remains unverified. No configuration
adjustment or next task. Only plan/report updated this turn.

### M1-15 Gemini 3.8 compatibility correction (D139)

October 25, 2026. Owner authorizes offline shared-serializer correction, safe
HTTP diagnostics and focused tests/typecheck/lint/format/build. Existing approved
Node/Vitest, Python fixture preparation, TypeScript/ESLint/Prettier/Next and public
official-documentation tools suffice. No dependency, SDK, Interactions migration,
provider/database/Redis request, live question, context-policy/budget/deadline
change, ingress change, commit or deployment.

Removed unsupported `candidateCount: 1`; documented default and parser still
limit responses to one. Reviewed absent sampling/penalty/thinking-budget fields;
LOW, includeThoughts false, output cap, model and REST endpoints unchanged.
Same single serializer feeds count and generation; identity/body/expiry/single-use
proof untouched. Only historical wire-byte expectation drops by 19; no context
target or token estimate changes. Added an opt-in server-only safe HTTP observer:
allowlisted code/status, validated Retry-After and UUID IDs, 4 KiB JSON bound,
existing deadline, no messages/raw bodies/PII or public diagnostics. Disabled by
default, no auto logging/retry, observer failure cannot alter request accounting.
[Parameter review, exact file inventory, diagnostics limits and checks](docs/verification/M1-15.md#d139--gemini-38-request-compatibility-and-safe-http-diagnostics).
478 focused tests pass (13 new diagnostic cases); typecheck/lint/format/production
build and whitespace checks pass; Git status in report. One fresh bounded real attempt is now
technically justified only with explicit authorization and unchanged preflight/
caps. It was not executed; last-verified USD 0.06 ledger untouched. **M1-15 remains
In progress**; no claim that this field caused D137's 503 or production readiness.

### M1-15 provider review and conditional stop (D138)

October 25, 2026. Owner authorizes official-documentation/configuration review
before a conditional one-question retry and explicitly requires stopping if a
permanent configuration/authorization issue is indicated. Reused approved local
inspection and web tools; public Google documentation only, no account/provider,
database or Redis access, new tooling, dependency or infrastructure.

D137's recorded 503 is consistent with Google's transient-service guidance, but
Google's model-specific Gemini 3.8 migration checklist explicitly marks
`candidate_count` unsupported. Existing `lib/ai/gemini-request.ts:28` sends
`candidateCount: 1`. Generic API reference/examples conflict with that restriction;
model-specific compatibility must be resolved before another paid inference.
No claim that this parameter caused the previous 503: upstream error body/status/
headers/request ID were not retained. Stable model ID, endpoint and LOW thinking
checked against official docs. [Sources, uncertainty and exact decision](docs/verification/M1-15.md#d138--provider-review-conditional-retry-withheld).

**Conditional retry withheld under the owner's stop condition**. Zero new question,
Voyage/RPC/count/generation/Redis operations or reservations. Existing last-verified
USD 0.06 ledger left untouched; no new bridge/credentials or cleanup required.
Only plan/report updated, no code/context/budget/model/timeout/security changes.
Recommend a separately scoped offline candidate-count compatibility correction/
verification, preserving default single-candidate behavior and same-payload proof,
before any newly authorized live attempt. **M1-15 remains In progress**; no next
milestone, support message, commit, push or deployment.

### M1-15 final bounded React attempt (D137)

October 25, 2026. Owner authorizes one exact React question, empty history, one
Voyage/RPC/count each, at most one identical-request generation, USD 0.02 additional
reservation and mandatory stop/no retries. Reused approved private harness and
installed tools; restored PostgREST 16.5 official binary with pinned integrity
checks. No dependency/infrastructure, corpus change, ingress bypass or deployment.

D97 artifact/corpus/approvals/security and the existing **USD 0.04** ledger passed
preflight without reset/namespace change. D136 policy selected **2 of 8** chunks:
**6,644 prepared / 5,708 canonical bytes**. Official Gemini count HTTP 200:
**1,420 <= 2,346 tokens**, 926-token headroom for this request. Generation body
identical to counted body; one generation then returned **upstream HTTP 503** in
978 ms. Total 2,130 ms, no timeout. Mandatory stop: no answer/final citations or
retry. Voyage 14 tokens; generation usage unknown. Redis admission, settlement
and two read-only checks reconciled USD 0.02 retained addition, total **USD 0.06**,
preserving the previous USD 0.04. Credentials/bridge/binary cleaned up, corpus and
security unchanged. [Exact results, accounting and acceptance](docs/verification/M1-15.md#d137--final-authorized-bounded-react-integration-attempt).
**M1-15 remains In progress**: input sizing works but actual grounded-answer
acceptance did not pass. No additional live call, milestone, commit, push or deploy.
Only plan/report updated; prior D136 application verification remains historical.

### M1-15 conservative offline context sizing (D136)

October 25, 2026. Owner authorizes offline canonical prompt measurements, a simple
conservative selection policy, focused tests/typecheck/lint/format/build. Reused
existing approved Node/Vitest, offline Python preparation and installed build
tooling; no new dependency/provider/tokenizer, database or Redis access, live
question, reindexing, budget/timeout increase, commit or deployment.

One four-chunk set uniquely matches both D135 recorded byte totals; its original
ranking was not retained. Explicit offline order: canonical bodies **2,903 /
6,202 / 9,492 / 12,297 bytes** for 1/2/3/4 complete chunks; fixed no-evidence body
1,785 bytes for the short English question. No local Gemini token prediction.
New planning target: **at most two complete ranked chunks, at most 7,000 canonical
Gemini body bytes**, including instructions/history/citations/provider framing,
plus the unchanged 16,384 prepared-byte guard. All 24 orders of the size-matched
set select 1–2 chunks with maximum 6,202 wire / 7,414 prepared bytes. All current
chunks fit individually for this short input; source excerpts not introduced.
Byte margin is not a token bound; official final count remains authoritative at
2,346, with immutable same-payload proof and no count/generation retry. Provenance,
approval, discarded-citation rejection, spending and production gates unchanged.
[Detailed measurements, uncertainties, regressions and checks](docs/verification/M1-15.md#d136--conservative-context-sizing-offline-only).
327 focused tests pass (10 new cases); typecheck/lint/format/production build and
whitespace checks pass. Final Git status in report. **M1-15 remains In progress**; separately authorized real
counting is still needed to measure token headroom. No subsequent milestone.

### M1-15 single bounded live React retry (D135)

October 25, 2026. Owner authorizes one exact React question with empty history,
one Voyage query, one restricted retrieval, one countTokens and at most one
generation, USD 0.02 additional reservation, unchanged limits and mandatory stop.
Reused the approved D133 private operator and installed tools with D134 correction;
PostgREST 16.5 official release/archive/binary/native hashes reverified before the
temporary restricted bridge. No new dependency/infrastructure, production gate
bypass, corpus mutation, ledger reset/new namespace, commit or deployment.

D97 artifact, retained ready corpus/approvals/security and existing Redis balance
passed preflight. One submission: 8 retrieved / 4 selected chunks, **15,517 prepared
bytes** (within 16,384), official countTokens HTTP 200 / **2,982 tokens** (above
2,346). Mandatory stop before generation; **0 generation calls**, no validated
answer/citations, no retry. 47 ms RPC, 242 ms count, 1,108 ms overall, no timeout.
Voyage 1 / 14 tokens; RPC 1; count 1. Redis 1 admission + 1 settlement + 2 read-only
audits; USD 0.02 additional reservation retained, existing ledger **USD 0.04**,
reconciled with no reset. Credentials/bridge/binary cleaned up; corpus/security
unchanged. [Exact evidence and pending acceptance](docs/verification/M1-15.md#d135--one-authorized-bounded-live-react-retry).
**M1-15 remains In progress**; input byte fix works, independent token cap blocks
this attempt. Any further correction is an offline follow-up, not authorization
for another live call or the next milestone. Only plan/report updated this turn.

### M1-15 offline prepared-input correction (D134)

October 25, 2026. Owner authorizes offline diagnosis, minimal correction and
focused tests/typecheck/lint/format/build only. Reused installed Node/Vitest,
Python/Psycopg's offline corpus preparer, TypeScript/ESLint/Prettier and current
Next build tooling; no new tool/dependency, external service/database access,
ledger change or live question replay. Prior tooling/source/permission assessments
remain valid for this unchanged local scope; no React/frontend Skill application
is needed for this server preparation fix.

Confirmed unbudgeted full evidence assembly before `createChatBoundary`'s existing
prepared byte/schema guard. An eight-chunk offline reconstruction is 50,482 bytes
against 16,384; D133's exact candidate IDs/byte count were not retained. Preparation
now validates all candidates, then selects the largest complete ranked prefix
passing unchanged byte/schema limits. Boundary passes its effective byte ceiling
to trusted preparation; final exact Gemini counting/proof, spending, deadlines,
citations and production gates unchanged. No retrieval ranking/RPC/database change.
Representative approved-source React reconstruction: 2 chunks, 12,431 bytes,
valid schema, one mocked counter. [Exact diagnosis, limitations, correction and
verification](docs/verification/M1-15.md#d134--offline-prepared-input-diagnosis-and-correction).
263 focused tests pass (9 new regressions), typecheck/lint/production build pass;
final formatting/Git checks recorded in the report. **M1-15 remains In progress**.
One bounded React retry is technically prepared but still needs explicit live
authorization and fresh preflight; no next task, commit, push or deployment.

### M1-15 bounded real local acceptance (D133)

October 25, 2026. Owner explicitly authorizes three fixed questions, approved
public evidence in Gemini, existing Voyage/PostgreSQL/Upstash, temporary restricted
retrieval bridge and guarded fresh-ledger bootstrap if necessary. No production
gate bypass, new infrastructure, corpus mutation, retries, deployment or commit.
Caps: 3 submissions, 2 each Voyage/RPC/countTokens/generation, 6 admission/settlement
and 3 additional Redis operations, USD 0.06 reservations, 65-second pacing and
unchanged 20-second timeout. Stop on the first mandatory failure.

| Tools / source / maintainer | Availability, scope and decision |
| --- | --- |
| Existing Node/Vitest, Python/Psycopg, Docker/PostgreSQL and project direct adapters | Approved installed local tooling suffices. Read-only ownership/corpus/security audits and a private test harness; provider/privacy/accounting scope explicitly approved in this request. No dependency or infrastructure installation. |
| [PostgREST 16.5](https://github.com/PostgREST/postgrest/releases/tag/v16.5) / PostgREST contributors | Previously approved MIT executable reacquisition explicitly authorized if necessary. Official release asset/archive/binary and existing native-library integrity verified; temporary loopback-only JWT/TLS bridge, child-only CA trust, no anonymous/admin retrieval. Downloaded executable and bridge credentials removed afterward. |

D97 release/fingerprint reconstructed offline; retained ready corpus and approvals
matched D109. Empty existing Redis namespace initialized without resetting prior
balances. Initial local URL-guard preparation defect corrected before any mutation
or question/provider request, with cleanup; no external request replay. Case 1:
one Voyage query (14 tokens), one restricted RPC (8 rows), then boundary
`invalid_input` before Gemini, 1,380 ms. Mandatory stop: cases 2/3 not submitted,
zero Gemini calls, USD 0.02 reservation retained; 2 admission/settlement + 3
additional Redis operations, final accounting reconciled. Temporary credentials,
gateway and TLS removed; security/corpus unchanged. Exact prepared-input subcheck
requires offline diagnosis before a separately authorized continuation.
[Full results, limits, cleanup and remaining acceptance](docs/verification/M1-15.md#d133--bounded-real-local-rag-acceptance-attempt).
**M1-15 remains In progress**; no actual grounded answer/refusal acceptance or
production readiness. Existing M1-15 source changes preserved; no next task.

### M1-15 interactive local simulation (D132)

October 24, 2026. Owner explicitly authorizes a visible, interactive local browser
demo using the existing approved Playwright infrastructure, synthetic SSE and
browser-only interception. No production backend correction, security bypass,
provider/database/Redis request, dependency, commit or deployment. M1-15 remains
**In progress**; this is manual UI preparation, not live grounded-answer acceptance.

Checkpoint: reread applicable AGENTS/specification/plan/report sections and current
browser helper/runner, fixture contracts and local dev setup. Prior official
Playwright network/API/source/license/maintenance assessments reused; installed
Playwright types verify context init scripts, request and WebSocket routing.
Existing approved tools suffice. No new installation, connection or account scope.

| Tool / publisher | Status / permissions / cost | Recommendation and owner decision |
| --- | --- | --- |
| Playwright Core 1.64.1 / Microsoft; Chromium 156.0.8078.4 (1248) / Chromium | Installed, project-local, existing Apache/Chromium licenses and pinned browser; same sandbox, isolated context and loopback control endpoint. No credential, paid service or download. | Strongly recommended: reuse. Owner explicitly approves visible GUI launch and browser-only interception in this task; environment process approval also obtained. |
| Node, Vitest, TypeScript, ESLint, Prettier / existing project maintainers | Approved unchanged versions/permissions; local synthetic fixtures and tooling checks, no additional dependencies or service fees. | Reuse for M1-15. No new tool proposal or activation. |

Added `--demo` (visible, persistent) and `--demo --check` (headless bounded smoke)
to the existing browser runner, with optional `--locale` and `--mobile`. A dedicated
tooling helper supplies localized explicitly simulated fixtures, statuses, public
navigation destinations, safe failures, cancellation and manual resubmission.
Real `/api/` and external-origin traffic blocked; only local Next HMR WebSocket
traffic allowed. No normal-browser/demo server flag or production route changes.
The shared browser launcher keeps its existing headless default; demo opts out.
[Commands, scenario guide, verification and exact scope](docs/verification/M1-15.md#d132--interactive-local-demo).

### M1-15 offline acceptance follow-up (D131)

October 24, 2026. Owner authorizes localized 404 correction, approved-tool browser
and accessibility review, and preparation (not execution) of two real endpoint
scenarios. Existing uncommitted D130 work preserved; M1-15 remains **In progress**.
Re-read AGENTS.md, applicable plan/specification and M1-15 report, public routes,
UI/locales/theme/tests and actual server privacy/budget/ingress/corpus contracts.
Existing approved tools suffice; no new setup, account or dependency. T14 applied.

| Tools / source / maintainer | Availability, scope and considerations | Recommendation / decision |
| --- | --- | --- |
| Installed T14; bundled Next.js 16.4.2 proxy/config docs / Vercel; next-intl [error guidance](https://next-intl.dev/docs/environments/error-files) / next-intl | Approved project guidance/runtime; local/public documentation reads, MIT, no credentials/fees. Static error documents and manifest-derived proxy path metadata preserve finalized CSP and current architecture. | Strongly recommended; reuse for M1-15. |
| Playwright Core 1.64.1 / Microsoft; Chromium 156.0.8078.4 (1248) / Chromium; existing Node/Vitest/TypeScript/ESLint/Prettier | Approved project tools, same existing license/maintenance/security assessments and loopback-only scope. Mocked chat, blocked external traffic; no credentials or service cost. Browser process execution requires environment approval, not installation. | Strongly recommended; preserve 15 groups and add 404/AX checks. |
| [Lighthouse](https://developer.chrome.com/docs/lighthouse/accessibility/scoring) / Google | No installed CLI/package found; headless Playwright/CDP is not a Lighthouse runner. No score claimed. | Optional later only if existing DevTools surface is available or owner separately approves tooling. No installation proposed. |
| axe-core 4.14.0 / Deque | Present only as eslint-plugin-jsx-a11y transitive dependency; direct browser-audit activation is not approved; T18 remains deferred. Existing lint accessibility rules remain active. | Do not activate a new direct audit path or install packages. |

Outcome: three static locale error pages and actual HTTP 404 rewrites, no unrelated
CV/course body, no-store/noindex, correct HTML language/headings/recovery/theme.
Use documented skipProxyUrlNormalize to preserve original loopback origin; no
trusted host/header invention. CSP inventory extends to the three explicit static
pages without dynamic fallback or policy relaxation. Browser run: **19 groups
passed**, including all prior 15, 18 localized unknown-path checks, both palettes,
keyboard recovery and polite/atomic AX status semantics. Final contract review
also corrects raw chunk-marker display to source-list numbers without changing
response/history/contracts; upgraded fixtures cover the real marker form. Lighthouse unavailable;
human spoken screen-reader/visual acceptance pending. [Detailed outcomes, manual
URLs/checklist, exact bounded live proposal and final Git/check evidence](docs/verification/M1-15.md#d131--finish-offline-ui-acceptance-and-prepare-live-validation).
Live proposal: two fresh English POSTs, no history/retries, ordinary approved CV
question and deterministic private-mobile refusal. Explicit consent for actual
approved excerpts in Gemini countTokens/generation is required. Maximum one
Voyage query, one retrieval RPC, two Gemini HTTP calls, four Redis EVALs and USD
0.04 ledger reservations; unchanged caps/20-second deadline and D124/D128 gates.
Final checks: 1,055 tests passed / 11 existing skips, 19 browser groups and
171 HTTP/CSP checks passed; typecheck/lint/format/production build passed.
Owned local test processes stopped; no staged changes or Git publication.
No external service connection/configuration, private number, source/contract/model/
budget/migration change, commit, push, deployment or next task.

### M1-15 accessible public chat checkpoint (D130)

October 24, 2026. Owner authorizes UI implementation and offline verification from
`49a6c48d0b00a9db4dbb29281ab759bc42dad70a`; clean baseline confirmed. **In progress**.
Read AGENTS.md, applicable specification/plan sections, M1-10/13/14 contracts and
reports, current public components/localization/themes/tests and build gates.
Inspected session Skill/plugin/MCP catalog and installed tools. Existing approved
tools suffice; no setup approval or new dependency is needed. T14 guidance applied;
Next.js 16.4.2 bundled lazy-loading/error docs and installed Zod CSP/JIT source
consulted. Fresh official [Playwright network guidance](https://playwright.dev/docs/network)
and [Web reader cancellation reference](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStreamDefaultReader/cancel)
checked. Prior provenance/license/maintenance/security assessments remain valid.

| Tools / source / maintainer | Status, scope, permissions and considerations | Recommendation / task mapping |
| --- | --- | --- |
| T14 / Vercel; bundled Next.js docs / Vercel | Approved project Skill, pinned revision D02; installed Next.js 16.4.2. MIT, local reads, no credentials/fees/new external access. Small client boundary and conditional loading within current architecture. | Strongly recommended; reuse for M1-15. |
| Playwright Core 1.64.1, Chromium 156.0.8078.4 / 1248 / Microsoft/Chromium | Installed, project-local, previously approved D46 setup. Apache-2.0/Chromium bundled notices; unchanged maintenance/compatibility scope. Headless loopback-only testing, external traffic blocked, synthetic chat, no credentials or service fees. Browser execution requires the environment's process approval. No installation. | Strongly recommended; M1-15 keyboard, AX, contrast, reflow and lifecycle checks. |
| Node 22.23.3, Zod 4.6.7, Vitest 5.0.5, TypeScript 5.9.3, ESLint 9.39.5, Prettier 3.9.10 / existing maintainers | Installed approved project stack. Existing license/security/dependency assessments and D08 disposition unchanged. Offline fixtures, no account access or paid services. Browser-only interpreted Zod validation preserves CSP without changing schemas. | Strongly recommended; M1-15 contract/quality checks. |
| Additional chat SDK, new browser/testing dependencies | Not installed/activated. Available catalog integrations do not improve this local task enough to justify new permissions or infrastructure. Existing native Fetch/Streams and approved browser tools suffice. | Not recommended for this task; no installation proposed. |

[Implementation, actual commands/results, acceptance gaps and exact file inventory](docs/verification/M1-15.md).
No live Gemini/Voyage/Upstash/database/corpus operation, timeout/budget/contract/
migration change, commit, push, deployment or public activation is authorized.
Final offline results: 1,012 tests passed / 11 existing skips, 15 grouped
production-browser journeys passed, typecheck/lint/format/build/CSP/PDF gates
passed. No runtime/hydration exceptions or CSP violations in those journeys.
M1-11's 28.851-second response versus the unchanged 20-second timeout remains an
M1-16 end-to-end evaluation risk; D124/D128 activation/privacy/hosting gates remain.

### M1-14 final owner acceptance and scoped commit (D129)

October 24, 2026. Owner authorizes one commit after the complete 31-file review,
without push or service/database access. Original transport criteria and D128
971-pass / 53-new / 11-justified-skip evidence confirmed; typecheck/lint/build
passes reused. All 19 existing-module changes are official server-only marker
corrections, with unchanged business logic and preserved client-import rejection.
Existing approved tools suffice; no setup or further infrastructure research.
[Final acceptance, import-boundary/scope/secret checks and production gates](docs/verification/M1-14.md#d129--final-owner-acceptance-and-scoped-commit).
Message: `feat(chat): implement validated SSE response transport`. M1-14 remains
**Completed**. M1-15 is next, Not started; prerequisites M0-09/M1-03/M1-14 are
satisfied. Keep 28.851-second latency versus the unchanged 20-second timeout,
privacy/H6/hosted-disconnect deployment gates and integrated release checks pending.
No next task or activation performed.

### M1-14 safe response transport checkpoint (D128)

October 24, 2026. Owner authorizes offline implementation/verification only from
clean M1-13 commit `95eda3b376fa0f32a69a50a132ec8f62345f10dc`. Read applicable
AGENTS/specification/plan, M1-13 evidence and actual orchestration/schema/security
contracts; inspected tool catalog and reused valid prior tooling assessments.
Existing Node/Web Streams/Next 16.4.2, Zod/Vitest/TypeScript/ESLint/Prettier and T14
server/security/file-tracing guidance suffice. Bundled Next route docs consulted.
No additional tool/SDK, external research, installation, account or infrastructure
needed. [Tooling assessment and exact wire binding](docs/verification/M1-14.md).

| Record | Scope / implementation | Status |
| --- | --- | --- |
| D128 — safe validated POST transport | Standard SSE binds the specification's canonical ChatResponse and the plan's safe status/validated answer/terminal failure semantics; no byte framing was previously prescribed. Dynamic Node route, bounded JSON preflight, one M1-13 call, propagated request/reader cancellation and unchanged 20-second deadline. Fixed offline release artifact handoff; no remote fetch/bootstrap or activation. | **Completed**: 971 tests passed / 11 justified skips, 53 new cases; typecheck/lint/format/build and client-import rejection verified. No live AI/Redis/database/corpus change, UI, commit or deployment. All existing production gates/limits preserved. Route build additionally required Next-supported server-only marker imports (19 one-line existing-module corrections and matching test alias/assertions), with no business/security contract or dependency change. |

### M1-13 final owner acceptance and scoped commit (D127)

October 24, 2026. Owner authorizes exactly one commit after reviewing all eight
M1-13 files, with no push or service/database requests. Original acceptance and
unchanged-source D126 evidence confirmed: 918 passing tests including 62 new
answer cases, 11 justified conditional skips, typecheck/lint/format/build passed.
Existing approved tools suffice; no new setup. [Final review, integrity/secret
checks and preserved production gates](docs/verification/M1-13.md#d127--final-owner-acceptance-and-scoped-commit).
Message: `feat(rag): implement grounded chat answer generation`. M1-13 remains
**Completed**; M1-14 is next, Not started, prerequisite M1-13 satisfied. Semantic
quality remains M1-16; 28.851-second observed latency versus unchanged 20-second
timeout remains a risk. No subsequent task or integrated release completion.

### M1-13 grounded answer generation checkpoint (D126)

October 24, 2026. Owner authorizes offline M1-13 implementation and verification
from clean M1-12 commit `80605445e24e66e8fcadbe67399a635c4f89a0d7`.
Read specification/plan/AGENTS, M1-09–M1-12 reports and actual contracts. Reused
approved Node/Zod/Vitest/TypeScript/ESLint/Prettier/Next and T14 server-only guidance;
existing tool catalog/prior provenance/license/security assessments reviewed.
Existing approved tools suffice: no new dependency, service, permission or research
needed. [Tooling checkpoint, scope and evidence](docs/verification/M1-13.md).

| Record | Scope / implementation | Status |
| --- | --- | --- |
| D126 — offline grounded answer workflow | Existing retriever/resolver/Gemini behind M1-12; canonical ChatResponse validation, rechecked current approval, literal excerpts and paragraph references; bounded validation before settlement and safe no-generation refusals. No external provider/Redis/database request, UI/transport, infrastructure, corpus edit, commit or deploy. | **Completed**: 62 focused answer cases; final full suite 918 passed / 11 justified gated skips; typecheck/lint/format/build and integrity/privacy checks passed. No perfect semantic-entailment claim; real quality evaluation remains M1-16. Production gates unchanged; no next task started. |

### M1-12 final owner acceptance and scoped commit (D125)

October 24, 2026. Owner authorizes one commit after final review; no push or
external requests. All original M1-12 criteria satisfied. Reviewed all 24 files;
unchanged-source evidence is 856 passed / 11 justified conditional skips,
accepted D122 real Redis and D124 HTTP 200 / 79-token count. Fresh formatting,
whitespace, protected-source, build-input integrity and secret checks passed.
Existing approved tools suffice; no new setup. [Final acceptance, skip reasons,
exact scope and production-only gates](docs/verification/M1-12.md#d125--final-owner-acceptance-and-scoped-commit).
Single authorized message: `feat: enforce chat request privacy and spending boundaries`.
M1-12 remains **Completed**; deployment readiness and release checklists remain
pending. M1-13 is next, Not started; no subsequent task performed here.

### M1-12 verified Gemini counting and final acceptance (D124)

October 24, 2026. Owner accepts D122/D123, authorizes official countTokens runtime
integration and exactly one synthetic count-only request, plus offline regression
verification. No generation, Voyage, Redis replay, new dependency or deployment.
Reused approved Node fetch/Zod/Vitest/TypeScript/ESLint/Prettier and T14 server-only
guidance; tool catalog inspected and official Google token/billing contracts checked.
Existing tools suffice; no local tokenizer, SDK or new tool proposed/installed.

| Decision / scope | Implementation and evidence | Outcome |
| --- | --- | --- |
| D124 — official full-input counting and acceptance | Shared strict count/generation serializer; complete system/history/RAG generateContentRequest; positive integral <=2,346, fixed <=1,024 output/thinking; immutable single-use proof; atomic admission and USD 0.02 reservation before counting; whole-input stricter context ceiling; safe unknown-usage settlement. One synthetic count: HTTP 200, 79 tokens, 322 ms, one request, zero retries/generation/Voyage/Redis. Full offline suite 856 passed / 11 gated tests skipped; typecheck/lint/build passed. [Exact evidence and acceptance](docs/verification/M1-12.md#d124--verified-gemini-counting-and-final-acceptance) | **M1-12 Completed**; original boundary criteria satisfied, accepted D122 reused without repeat. Production ledger/namespace/epoch, HMAC/ingress, explicit deployment/privacy review and notice display remain activation gates; no production readiness or integrated release completion. Scoped commit proposed only, not performed. |

### M1-12 token/cost/privacy contract acceptance review (D123)

October 24, 2026. Owner accepts D122's five real Redis cases and prohibits repeat
without regression evidence. Remaining M1-12 offline contracts only; no service
API calls, new tools, provider/model change, UI, PostgreSQL/corpus edit, commit,
push or deployment. Existing approved tools suffice.

| Tool / official source / maintainer | Assessment, scope and access | Recommendation / decision |
| --- | --- | --- |
| Existing Node/Zod/Vitest/TypeScript/ESLint/Prettier and server-only guidance | Approved pinned project tools; unchanged dependency/license/permission scope; no relevant connected tokenizer tool found | **Strongly recommended: reuse**, no installation |
| [Google JS local loader](https://github.com/googleapis/js-genai/blob/main/src/cross/tokenizer/_loader.ts), [Python loader](https://github.com/googleapis/python-genai/blob/main/google/genai/_local_tokenizer_loader.py); Google | Apache-2.0 sources inspected. Neither maps gemini-3.8-flash; SDK/model downloads would not establish supported counting | **Not recommended for installation to close this gap**, no model/tokenizer substitution |
| Existing Voyage tokenizer / [official limits](https://docs.voyageai.com/docs/contextualized-chunk-embeddings); MongoDB/Voyage | Local approved metadata inspected; no online Python or second tokenizer needed. Published 120K total envelope conservatively covers fixed singleton query | **Reuse source evidence**, no download/provider call |
| [Gemini countTokens REST](https://ai.google.dev/api/tokens); Google | Minimum documented alternative for exact assembled request; extra authenticated operation, quota/pricing/data-handling verification and explicit owner authority required | **Pending decision only**, no implementation/activation/request |

| Record | Verification / implementation | Acceptance |
| --- | --- | --- |
| D123 — accept D122; independent offline contracts | Lazy production factory validates explicit deployment/privacy decisions, production ledger scope, HMAC/drained rotation, trusted ingress and approved CV contact. One scoped query and complete-usage-only reconciliation. Integer money derivation: Voyage 120K plus Gemini 2,346 input / 1,024 output+thinking within USD 0.02; UTC USD 5 month and Redis scripts unchanged. [Proof, configuration, exact counter decision and checks](docs/verification/M1-12.md#d123--offline-token-cost-identity-and-privacy-acceptance-review) | **M1-12 In progress**: no verified selected-model counter to enforce input/context caps. This implementation/authorization gap is distinct from deployment-only settings. No bytes approximation/default stub, production activation or completion commit proposed. D122 accepted, not repeated; no new milestone |

### M1-12 one authorized Upstash integration execution (D122)

October 24, 2026. Owner supplies test namespace `digital-twin-m1-12-test` / epoch
`v1`, attests Free/selected region/eviction off/automatic paid upgrades off, and
authorizes **one bounded** synthetic Upstash run plus exact independently verified
owned-key cleanup. No infrastructure/billing change, provider call, production
counter/traffic, commit, push or deployment. Stop on mandatory failure; no retries.

Existing approved Node/Vitest/Zod and native REST/EVAL adapter suffice. Reused
current source/license/permission assessments and existing Upstash documentation;
no install or new tool/service. Added only an opt-in hosted test harness and
sanitized evidence. Actual adapter/scripts/policy/provider/corpus unchanged.

| Record | Authorized scope / verification | Result / remaining gate |
| --- | --- | --- |
| D122 — one real test execution | Silent .env load and schema/root/epoch checks; .env ignored/untracked/unstaged. One-use private ledger; nonce-scoped child namespaces; exact absence/ownership/type/member checks; maximum 160 requests, three-minute test deadline, reserved cleanup. Five real scenarios use actual Redis scripts | **5/5 passed, 42.93 s, 56 HTTP requests, 0 retries, 0 Gemini/Voyage**. Atomic ceiling, visitor/global concurrency, complete-cost reconciliation, real 40-second expiry/recovery, quotas and missing-ledger fail closed. Cleanup deleted **36 remaining owned keys**; every manifest key verified absent. [Full evidence and test limits](docs/verification/M1-12.md#d122--one-authorized-upstash-integration-passed). Authorization consumed; no further external requests. **M1-12 In progress** for verified token/cost envelope, production metering/ledger/ingress/HMAC/privacy setup; no production readiness or untested failover/rollover claims |

### M1-12 approved H6 policy and offline distributed adapter (D121)

October 24, 2026. Owner explicitly selects **Upstash Redis Free**, preferably
**EU Central/Frankfurt** subject to runtime compatibility; approves **3 requests
per minute and 20 per day**, **1 per-visitor / 2 global concurrent requests**,
**USD 0.02 per request**, **USD 5 per calendar month** across Gemini/applicable
Voyage query embeddings, **1,024 generated tokens including thinking**, fail-closed
production behavior and preservation of stricter bounds. Existing 10/10-minute
guard remains. UTC defines calendar days/months. These decisions supersede D120's
pending service/plan/numeric budget/concurrency choices, without authorizing cloud
provisioning, billing, production credential connection, provider calls or traffic.

| Tool / official source / maintainer | Status / benefits / scope | Permissions, maintenance, privacy and cost | Recommendation / decision |
| --- | --- | --- | --- |
| Existing T07/T08/T14/T15: Node fetch, Zod, Vitest, TypeScript/ESLint/Prettier, local Vercel guidance; respective project maintainers | Approved/installed project tools; existing source/version/license assessments reused. Narrow M1-12 REST/EVAL adapter, synthetic tests and relevant Next documentation | Unchanged permissions, no dependency or credential setup; no new fees. Available tool catalog inspected; no connected Redis service | **Strongly recommended: reuse. Existing tools suffice for offline implementation** |
| [Upstash Redis REST/EVAL](https://upstash.com/docs/redis/features/restapi); Upstash | Owner-selected external service, unprovisioned/unconnected. Server-only atomic quota/concurrency/budget operations | Free plan approved; region/eviction/durability/account/data-term verification pending. Store HMAC identifiers and bounded counters only; no raw IPs/chat. Hosted service terms apply | **Selected and approved; adapter only. No account creation, cloud database, billing or production credential connection** |
| [Official @upstash/redis](https://github.com/upstash/redis-js); Upstash | Conditional installation approval if needed; MIT official client | Existing fetch supports the documented command path. No SDK dependency changes or install required; no additional framework | **Not needed; not installed. Exact dependency changes: none** |
| Existing Docker / local Redis integration; Docker Inc. / Redis maintainers | Docker reused only for read-only cache inventory; no redis-server/redis-cli on PATH and no cached Redis image | No image download, install or server activation. Isolated Unix-socket test harness prepared but skipped, not passing evidence | **No new tooling setup. Real Lua acceptance remains pending approved local binaries/image or separately authorized isolated service** |

| Record | Owner decision / scope | Evidence / remaining gate |
| --- | --- | --- |
| D121 — H6 MVP approval and adapter increment | Offline code/tests approved; official client allowed only if necessary after dependency verification. Selected Free service and values above. No production traffic until notice/region/retention/contact are complete; preserve M1-11 latency/timeout | [Current M1-12 report](docs/verification/M1-12.md): atomic scripts, lazy native REST adapter, conservative unknown-usage handling, complete usage reconciliation, UTC budget rollover, expiring HMAC quotas/leases, trusted Vercel-only ingress and request-local Voyage metering. Remaining: real exact-Lua/distributed acceptance, verified input/context/query token caps/counter and cost envelope, actual account/region/eviction/credentials/proxy/rotation/privacy setup. Approved CV email available for privacy contact. No production activation or subsequent task; **M1-12 In progress** |

### M1-12 offline boundary checkpoint and H6 handoff (D120)

October 24, 2026. Owner authorizes offline M1-12 implementation and synthetic
verification with existing approved tools. No service provisioning, new tool
setup, production budget selection, provider request, database/corpus change,
subsequent task, commit, push or deployment. **M1-12 In progress**; H6 remains open.

| Tool / official source / maintainer | Status, task benefit and scope | Access, privacy, maintenance, compatibility and cost | Recommendation / decision |
| --- | --- | --- | --- |
| T07/T08: [Node](https://nodejs.org/api/), [Zod](https://zod.dev/), [Vitest](https://vitest.dev/), TypeScript/ESLint/Prettier; respective established project maintainers | Installed/approved project tools; Node 22.23.3/npm 10.9.9, Zod 4.6.7, Vitest 5.0.5. M1-12 validation, synthetic admission/concurrency/cancellation/privacy tests and quality checks | Existing pinned local tools; no installation, credentials, service access or extra service fee. Existing package/lockfile unchanged; licenses/maintenance assessments reused within unchanged scope | **Strongly recommended: reuse. Existing approved tools suffice for offline work.** |
| T14/T15: installed [Vercel React guidance](https://github.com/vercel-labs/agent-skills) and Next 16.4.2 bundled documentation; Vercel | Approved local guidance; server/client isolation, environment and headers. Read task-relevant installed docs; no React UI added | Existing MIT guidance/framework; no external account, new dependency or full documentation download | **Strongly recommended: reuse.** Deferred MCPs remain inactive |
| [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi), [pricing](https://upstash.com/pricing/redis); Upstash | External service candidate, unconnected; atomic cross-worker quota/concurrency/cost reservation for H6/M1-12. Recommend one regional database and trusted server-only credentials | TLS hosted API; sends HMAC identifiers, timestamps/counters and aggregate usage only. Requires account/region, data terms, least privilege, TTLs and cost approval. Listed Free 500K commands/month; PAYG USD 0.20/100K commands; managed service terms apply. Actual account readiness unverified | **Strongly recommended candidate; setup pending explicit owner decision.** No provisioning/connection/configuration/activation |
| [Upstash rate-limit SDK](https://github.com/upstash/ratelimit-js); Upstash | Evaluated uninstalled option; serverless HTTP limiter, MIT, maintained official repository | Adds npm dependencies; combined cost/concurrency reservation still needs atomic store behavior. Documented default timeout behavior can allow requests; must not be used fail-open. No installation necessary here | **Not recommended for installation in this increment.** No new framework/SDK; injectable contract suffices |

| Record | Authorized scope / decision | Evidence / remaining gate |
| --- | --- | --- |
| D120 — offline M1-12 | Reuse approved tools only under the owner's current explicit offline authorization. Original specification provides initial 800-character/approximately six-turn/eight-chunk/10-IP-per-10-minute policy, locale sharing, distributed production enforcement, cancellation and privacy. It does not approve new accounts, retention durations or numeric production spending/token/concurrency caps | [M1-12 verification and operator handoff](docs/verification/M1-12.md). Independently testable boundary implemented; production construction fails closed without a distributed limiter. H6 needs service/account/region/credentials/cost plan; explicit concurrency/byte/token limits and verified token counter; per-request worst-case cost allowance plus aggregate spending ceiling/window; trusted IP and secret rotation policy; retention/privacy-contact configuration. No new service or production values selected. M1-11's 28.851-second success versus unchanged 20-second production timeout retained |

### M1-11 final owner acceptance and scoped commit (D119)

October 23, 2026. Owner accepts Completed M1-11 and D118, and authorizes exactly
one commit `feat(ai): implement configured Gemini streaming provider`, containing
only the six reviewed M1-11 files. No push, deployment, provider calls, timeout
change or next-task implementation. Reuse existing approved Git/Node/Prettier and
accepted unchanged-code test/type/lint/build evidence; no tool setup required.

| Decision / task mapping | Authorized review and evidence | Status / follow-up |
| --- | --- | --- |
| D119 — final acceptance and one scoped commit | Review `.env.example`, plan/report, provider/interface and tests; compare original criteria with D118's sanitized local result: exact model/OK, HTTP 200/STOP, 18 input + 1 output + 0 thinking = 19, USD 0.00001725, 28.851 seconds under authorized 60 seconds. Check Completed status, exact file set, source integrity, secret-free staged contents, `.env` ignore/untracked status, formatting and whitespace before committing. [Final review record](docs/verification/M1-11.md#d119--final-owner-acceptance-and-scoped-commit). | **M1-11 remains Completed.** Preserve latency follow-up risk: 28.851 seconds exceeds production's unchanged 20-second timeout. Assess it in end-to-end chat integration/testing (M1-13/M1-14/M1-15/M1-16), with M1-12 retaining bounded safe failures; any timeout adjustment needs a separate owner decision. No reopening M1-11 or automatic retry. Commit hash/final status reported from Git after the single authorized commit. |

Next task, not started here: **M1-12 — Enforce request, privacy, and spending
boundaries**. Listed prerequisites M0-05 and M1-11 are satisfied. H6 still requires
approved distributed-limiter account/configuration and cost budget; no account or
limiter is provisioned by this commit. Follow Section 1.4 before separately
authorized implementation. Integrated MVP/V1 acceptance remains pending.

### M1-11 final bounded diagnostic passed; Completed (D118)

October 23, 2026. Owner authorizes a final offline conformance diagnostic and,
only if no concrete defect is found, exactly one fresh synthetic request with a
diagnostic-only 60-second timeout. All other original model/prompt/thinking/output/
budget/privacy/no-retry limits preserved. No production change, provider switch,
dependency/account setup, commit, deployment or next-task work authorized.

Existing approved tools and D113/D115 assessment reused. Official model/API/key/
thinking/generation/pricing documentation reviewed. Exact endpoint, API version,
payload/SSE, LOW enum, key/header handling and absence of deprecated sampling
parameters verified. No project/process proxy configuration or startup injection
found. **72/72 provider tests plus 3/3 offline diagnostic tests passed**; fake-clock
checks verify unchanged 20-second default and supported 60-second override, with
timeout/abort at both deadlines. No concrete implementation defect found; no code
change. Only private diagnostic config/runner use the 60-second override.

| Decision / task mapping | Actual execution and evidence | Acceptance / authority |
| --- | --- | --- |
| D118 — final conformance diagnostic and one live request | **HTTP 200**, exact **OK**, actual model **gemini-3.8-flash**, one text event/one done, finish **STOP**; **18 input / 1 output / 0 thinking / 19 total tokens**, estimated **USD 0.00001725**, **28,851 ms**, diagnostic deadline **60,000 ms**. **1 new request / 0 automatic retries**, cumulative three separately authorized requests; D116/D117 evidence preserved. [Offline findings, full sanitized result and original acceptance matrix](docs/verification/M1-11.md#d118--final-offline-diagnostic-and-60-second-live-smoke-passed). | **M1-11 Completed** under the owner's conditional completion instruction. Original provider contract, config/keyless-build and actual-access/stream/usage criteria satisfied. Production default remains 20 seconds: this measured slow response would exceed it, so no production latency/readiness guarantee. No further live authority. Six-file scoped commit proposed only, not staged/committed; no M1-12 or integrated release completion. |

### M1-11 separately authorized single retry timed out (D117)

October 23, 2026. Owner accepts D116's HTTP 503 evidence and grants a fresh,
separate authorization for exactly one further synthetic request. Same provider,
model/endpoint, LOW thinking, prompts, server key/loading, 128 input-token bound,
256 total-output-token/20-second/USD 0.002 limits; no automatic retries, production
edits, model/account/plan/dependency changes or infrastructure investigation.
Existing approved tools and D113/D115 assessment suffice; no new setup.

| Decision / task mapping | Actual execution and evidence | Acceptance / authority |
| --- | --- | --- |
| D117 — exactly one new attempt | Preserved D116 ledger/result and production file digests; separate private one-attempt ledger. Actual unchanged provider invoked once, start `2026-10-23T20:04:46.205Z`. **Timeout before HTTP headers**, safe `timeout`, runner elapsed **20,017 ms**, configured deadline **20,000 ms**. **1 new request / 0 automatic retries**, cumulative **2 requests** (D116 503 + D117 timeout). No response/model/usage/cost measurement; previous evidence unchanged. [Sanitized diagnostics and classification](docs/verification/M1-11.md#d117--separately-authorized-retry-timed-out-no-further-request). | **M1-11 In progress**. Remaining blocker: actual provider response/completion unavailable within configured deadline; successful access/stream/usage acceptance unmet, root cause unproven. Fresh authorization consumed; stop without further retry or investigation. Actual cost unknown; USD 0.001056 is only the per-request planning estimate. No completed-task commit proposal, implementation/model/dependency change, commit/push/deployment or next-task work. |

### M1-11 one authorized live smoke failed safely (D116)

October 23, 2026. Owner explicitly permits the existing key's current Free or Paid
tier and accepts applicable synthetic-only data terms, including Free Tier product
improvement. Active billing/absolute remaining-quota proof no longer prerequisites;
the single request may establish actual model access. Input limit is clarified as
a **128-token planning allowance**. All other exact model/prompt/LOW thinking,
256-output-token/20-second/USD 0.002/no-retry restrictions preserved. This decision
supersedes D114/D115's account/tier/input-count preflight blockers; no billing/plan
change or additional provider probe authorized or performed.

| Decision / task mapping | Actual execution and evidence | Acceptance / authority |
| --- | --- | --- |
| D116 — one synthetic live attempt | Existing server provider and `@next/env`, same fixed synthetic instructions, per-process smoke limits. **1 request / 0 retries**, started `2026-10-23T20:00:08.751Z`; **HTTP 503 Service Unavailable**, safe `provider_failure`, **7,236 ms**. No streamed answer/model identity/usage returned. Error body cancelled and not logged. Tier/remaining quota inaccessible and not inferred; no auxiliary API call. Production/provider/test/config/dependency digests unchanged. [Sanitized result and acceptance mapping](docs/verification/M1-11.md#d116--single-live-smoke-returned-http-503-no-retry). | **M1-11 In progress**: original successful live-model access criterion remains unmet. Actual token usage and resulting token-based cost unavailable; USD 0.001056 remains only the planning estimate, not a measured charge. Single-request authorization **consumed**; no retry or substitution. No completed-task commit proposed, commit/push/deployment/M1-12. |

### M1-11 environment-key handoff and resumed preflight (D115)

October 23, 2026. Owner supplies `GEMINI_API_KEY` through project `.env` and asks to
resume the unchanged single synthetic smoke, retaining D114's limits/privacy
authorization. Existing approved tools/D113 assessment reused; no tool setup,
new dependency, additional provider request or production implementation change.

| Decision / task mapping | Actual action and result | Status / prerequisite |
| --- | --- | --- |
| D115 — key handoff; no transmission pending account readiness | Git confirms `.env` ignored by `.gitignore:2` and absent from tracked files. Existing `@next/env` loads a present, format-valid server key; only booleans/safe classifications output, never a key value. Exact model/provider and 20-second timeout confirmed; existing documented output/input-byte defaults recognized. A private temporary runner uses the actual server provider with smoke-only 256-output-token/128-input-byte overrides: **one offline dry-run passed**, plus **72/72 fresh provider tests**. Official model/pricing/terms/token docs rechecked. **0 live requests / 0 retries**. | **M1-11 In progress.** Key blocker resolved. No account-specific eligibility, active billing or quota evidence established; concise owner confirmation requested and pending. Existing one-request authorization unused. Prior exact input-token measurement limitation remains documented; no countTokens/model-list/account API request made. [D115 evidence](docs/verification/M1-11.md#d115--ignored-env-key-loaded-account-readiness-pending). |

### M1-11 single-smoke authorization and stopped preflight (D114)

October 23, 2026. Owner accepts the offline M1-11 implementation and explicitly
authorizes exactly one synthetic Gemini generation request: the fixed D113 system
and user text, exact `gemini-3.8-flash`, low thinking, maximum 128 input / 256
output tokens including thinking, USD 0.002 estimated cost, 20 seconds, no retries,
tools, grounding or real portfolio/visitor data. Applicable synthetic-only
data-processing/safety-retention terms accepted. No production implementation
change, dependency/account setup, database/Voyage access, commit or downstream work.

Existing approved local read/check tools and public documentation access suffice;
reuse D113's tooling assessment. No new tool installed, connected or activated.
Read-only preflight uses existing `@next/env` to inspect process and normal Next.js
environment loading, printing only availability/validation booleans and safe
configuration classifications. **GEMINI_API_KEY unavailable**; no public-prefixed
Gemini key detected and all inspected LLM settings unset (documented defaults).
No account-specific eligibility, active billing or quota evidence established.
Stopped before provider construction/transmission, as required by the owner.

| Decision / task mapping | Actual action and result | Status / next prerequisite |
| --- | --- | --- |
| D114 — authorize one synthetic smoke; preflight stop | Official model/pricing docs revisited; provider source confirms exact model and `LOW` wire enum. Existing Next environment loader found no server key. No account/API probe or generation request made; **0 Gemini requests, 0 retries**, no actual usage/cost incurred by this attempt. Privacy approval recorded; prior offline acceptance preserved. | **M1-11 In progress.** Single-request allowance unused. Needs server-only key availability and established account/billing/quota readiness; the exact 128-input-token ceiling remains unmeasured (D113 only estimated it). No completion or commit proposal justified. [Sanitized preflight evidence](docs/verification/M1-11.md#d114--owner-authorized-single-smoke-preflight-stopped). |

### M1-11 configured Gemini provider checkpoint (D113)

October 23, 2026. Owner authorizes focused M1-11 server implementation and offline
verification, plus preparation of one minimal live-smoke proposal. Live Gemini /
Voyage requests, new dependencies, database/corpus changes, downstream tasks,
commit, push and deployment remain unauthorized. Starting HEAD verified as
`9317bdab84c7dec96844a22deaef51528383a153`, with a clean working tree.

Section 1.4 checkpoint: inspected session Skills/plugins/MCP capabilities, actual
dependencies, existing embedding transport/configuration/tests, specification
Sections 10/10.1/16/17/18 and original M1-11 criteria. Reuse approved T07/T08,
Zod and native fetch/Web Streams; apply installed T14 to server boundaries and
T15's actual Next 16.4.2 bundled environment/server-only guidance. Official Google
model/API/thinking/SDK/region/quota/price/terms documentation and LangChain's Google
integration/source reviewed. No LLM interface previously existed: M1-11 introduces
the planned narrow contract. Exact model `gemini-3.8-flash` is documented; actual
account entitlement, quota and privacy acceptance remain H4 smoke prerequisites.

| Candidate / maintainer / source | State, task benefit and scope | Permissions, security, compatibility, maintenance and cost | Recommendation / decision |
| --- | --- | --- | --- |
| T07/T08 existing Node fetch, Zod, TypeScript, Vitest, ESLint, Prettier; Node/project package maintainers; [Node](https://nodejs.org/api/globals.html), [Zod](https://zod.dev/), [Vitest](https://vitest.dev/) | Installed/approved, project scope; bounded REST/SSE and offline contract checks for M1-11. Node 22.23.3/npm 10.9.9, Zod 4.6.7/Vitest 5.0.5 verified. | No setup, new permissions, credentials or paid calls for offline work. Existing pinned MIT project packages; lockfile unchanged. Provider key only at explicit runtime construction; synthetic injected transport in tests. | **Strongly recommended: reuse.** Existing approved tools suffice; no setup approval needed. |
| T10 Google GenAI SDK; Google; [official source](https://github.com/googleapis/js-genai), [library guidance](https://ai.google.dev/gemini-api/docs/libraries) | Available but absent; optional project dependency for broader future API support. Current official SDK is `@google/genai`; no SDK version installed or claimed tested. | Maintained Apache-2.0 SDK, server key/external generation costs during live use, extra dependency surface. Official REST supports the required streaming path on existing Node. | **Optional; not adopted.** Any installation requires separate exact-version approval. |
| T10 LangChain Google integration; LangChain; [official integration](https://docs.langchain.com/oss/javascript/integrations/chat/google_generative_ai), [source](https://github.com/langchain-ai/langchainjs/tree/main/libs/providers/langchain-google-genai) | Evaluated, uninstalled; needs `@langchain/google-genai` and `@langchain/core`. No orchestration needed in this bounded provider task. | Maintained MIT framework; additional dependencies/provider wrappers, same live key/privacy/cost obligations. No tracing connection or SDK setup authorized. | **Not recommended for M1-11.** Direct REST is one implementation path with explicit bounds; no tool activated. |

Other advertised artifact/hosting/account plugins offer no task-specific benefit;
none connected or activated. Prior deferred tools remain deferred. No new
installation/connection/configuration/activation is proposed. [Implementation,
verification and live-smoke proposal](docs/verification/M1-11.md).

| Decision / task mapping | Authorized action | Evidence / status |
| --- | --- | --- |
| D113 — M1-11 offline implementation | Use exact requested Gemini model with existing approved tools; add narrow server-only stream/cancel/error/usage contract and focused offline tests. Prepare, but do not execute, one synthetic smoke proposal. | M1-11 **In progress**. Actual checks and limitations recorded in [verification report](docs/verification/M1-11.md). H4 account/privacy/budget authorization and successful actual-model access smoke remain pending; integrated checklists unchanged. No SDK installation or live access authorized. |

### M1-10 final owner acceptance and scoped commit (D112)

October 23, 2026. Owner accepts M1-10 Completed and authorizes exactly one commit
`feat(rag): complete M1-10 verified citation anchors`, containing only the ten
reviewed M1-10 files. No push, deployment, provider/database access or next-task
implementation. Existing approved Git, Python standard library and Prettier
suffice; no tool setup or implementation change. Reuse D111 test/build/browser
evidence rather than rerunning expensive checks.

| Decision / task mapping | Authorized action | Evidence / status |
| --- | --- | --- |
| D112 — final acceptance and scoped commit | Review ten-file inventory, documentation consistency, canonical-source/retrieval-contract integrity, secrets, staged-file contents, formatting and whitespace; then one exact-message commit if checks pass. | M1-10 remains **Completed**; original acceptance and D111 evidence retained: **612 tests, 54 citation cases, 99 real-content resolutions, three locale browser groups**, passing typecheck/lint/format/build. [Final review and commit authorization](docs/verification/M1-10.md#d112--final-owner-acceptance-and-scoped-commit). Commit identity and final Git status are reported from Git after the authorized commit. M1-11 remains Not started; integrated release checklists unchanged. |

### M1-10 verified citation resolution (D111)

October 23, 2026. Owner authorizes M1-10 implementation and offline verification
only; no providers, embeddings/reindex/publication, persistent database/migration
changes, dependencies, commit, push or deployment. Section 1.4 checkpoint reuses
approved pinned TypeScript/Zod/Vitest/ESLint/Prettier, T14 and local Playwright /
Chromium plus the existing offline Python parser/tokenizer. Tool catalogs and
current official Zod/Node URL references checked. Existing approved tools suffice;
additional citation/RAG frameworks are not recommended, and none are activated.
The bounded local browser command received outside-sandbox execution approval
after sandbox Chromium aborted; no new tool setup or external service access.

| Decision / task mapping | Authorized action | Evidence / status |
| --- | --- | --- |
| D111 — M1-10 offline citation implementation | Reuse existing retrieval/provenance and immutable release contracts, current manifest approval and rendered anchors; focused offline tests and local browser flow. | Server-only resolver, versioned output schema, shared anchor lookup, source hashes and tests. [Architecture, tooling, exact checks and original acceptance](docs/verification/M1-10.md). **612 tests pass**, including 54 citation cases; typecheck/lint/format/whitespace checks, production build and three locale browser groups pass. All original M1-10 criteria verified; **Completed**. No unrelated task or integrated-release completion claimed. |

### M1-09 final owner acceptance and commit (D110)

October 23, 2026. Owner accepts M1-09 Completed and authorizes exactly one commit
`feat(rag): implement validated TypeScript evidence retrieval`, staging only the
14 reviewed M1-09 files, without push/deployment or next-task implementation.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D110 — final acceptance and scoped commit | Final local acceptance/inventory/secret/source-integrity/documentation/format/whitespace review, then one exact-message commit if checks pass; no provider, database, infrastructure or live test rerun. | Existing Git, Python standard library and Prettier only; no new setup. Plan/report confirm Completed and original acceptance. The fixed evidence retains **9/9 hits, Recall@8 1.0, 10 attempts including one 429, 185 reported tokens, USD 0.00002220 estimated**; actual account charge remains unknown/null. Exact 14-file inventory includes runtime, tests, fixture, configuration and sanitized evidence; no secrets/temporary artifacts. [Final review record](docs/verification/M1-09.md#d110--final-owner-acceptance-and-scoped-commit-authorization). Commit identity/final status are reported from Git after the single authorized commit. M1-10 remains Not started; integrated release checklists unchanged. |

### M1-09 paced continuation and completion (D109)

October 23, 2026. Owner accepts D108 and authorizes only the six unmeasured questions,
at most six additional/ten cumulative attempts, 1,024 continuation reported tokens,
USD 0.01 additional estimated cost, at least 65 seconds between sequential attempts,
no automatic retries/account changes/repetition of successful employment queries.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D109 — complete multilingual measurements; M1-09 Completed | Same six texts/IDs/K=8/model/fingerprint and restricted gateway procedure; preserve applicable D108 privacy attestation, original corpus/permissions and accepted three results. | Six real HTTP 200 responses, **0 new 429 / 0 automatic retries**; attempt intervals **1140.974** seconds from previous response then **65.004/65.003/65.004/65.002/65.004**. Six Recall@8 values **1.0**; expected ranks **1/1/1/1/1/2**. Continuation **152 reported tokens / USD 0.00001824 estimated**; cumulative **10 attempts (9 successes, 1 earlier 429), 185 reported tokens / USD 0.00002220 estimated**. All nine measured: **macro Recall@8 1.0**, satisfying original qualitative acceptance without a new numeric threshold. Prior three result objects preserved exactly; runtime/migration/fixture/dependency code unchanged. Independent role/session/credential/process cleanup, retired authorization and identical corpus/vector/original-security hashes verified. [Final acceptance matrix and scoped commit proposal](docs/verification/M1-09.md#d109--six-paced-queries-passed-m1-09-completed), [complete evidence](docs/verification/M1-09-semantic-results.json). **M1-09 Completed**; integrated MVP/V1 checklists unchanged, no commit/push/deploy/M1-10. |

### M1-09 real semantic evaluation and HTTP 429 stop (D108)

October 23, 2026. Owner accepts D106, explicitly attests current Voyage retention/
training acceptance for the nine fixed questions, authorizes temporary restricted
persistent authentication and measured Recall@8 without a retroactive threshold.
Limits: nine requests, 1,024 reported input tokens, USD 0.01; no retry/publication.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D108 — real multilingual attempt, partial measurements | One guarded nine-question run through existing Voyage/TypeScript/PostgREST against the accepted persistent ready release, temporary runtime-only login and complete cleanup. | No package/runtime/fixture/migration change. Actual **4 attempts**: three HTTP 200 employment queries recover the exact expected CV chunk at **rank 1**, each Recall@8 **1.0**; fourth (`syllabus-pt`) returns **HTTP 429**, then stop/no retry; five later questions not attempted. **33 reported tokens, USD 0.00000396 estimated** on successful usage; rejected-request usage/account billing unknown. Full-nine Recall@8 unmeasured; three-query subset 1.0 is not full acceptance. Temporary login/membership/CONNECT, credentials, child processes, downloads and authority removed/retired; independent role/session absence plus identical corpus/vector and original security hashes verified. **80 focused tests pass**; accepted integration/SQL suites not repeated. [Measured rankings, usage and cleanup](docs/verification/M1-09.md#d108--real-multilingual-evaluation-stopped-at-provider-http-429) and [sanitized result evidence](docs/verification/M1-09-semantic-results.json). M1-09 **In progress** for six unmeasured course cases; a paced six-request continuation needs fresh authority because 4+6 exceeds the existing nine-attempt ceiling. |

### M1-09 bounded semantic evaluation preflight (D107)

October 23, 2026. Owner accepts D106 and authorizes only the nine fixed Voyage
questions, at most nine calls/1,024 estimated input tokens/USD 0.01, no retries,
reindex or publication. No provider call occurred; required preflight gates remain.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D107 — semantic evaluation authorized; preflight pending | Fixed nine-question query-only Voyage evaluation through the existing TypeScript retriever against the persistent ready release; no corpus changes. | Fixture SHA-256 `0d0536bd2536614c3fcb333d4bde70cd1455a07de258d42b9fbbc001cac4fbcf`, K=8, 194 local tokens and all nine expected UUIDs verified; local prepared identity matches actual ready release/fingerprint. Current official price USD 0.12/million; 1,024-token estimate USD 0.00012288. All five tables and binary vectors unchanged across read-only preflight. Current privacy acceptance cannot be inspected (no account/browser connection); only postgres can SET runtime, so a temporary restricted-login provisioning decision is required. Plan/specification contains no numeric Recall threshold; requested an explicit all-nine-at-K8 or baseline-only decision. **0 requests/0 tokens/USD 0 incurred**; no tool install, role/grant, key copy, authority or resource created. [Exact findings and pending owner questions](docs/verification/M1-09.md#d107--authorized-semantic-evaluation-preflight-gates-remain-open). M1-09 In progress; D106 acceptance retained. |

### M1-09 libpq reuse and real gateway acceptance (D106)

October 23, 2026. Owner accepts D105 and authorizes compatible existing-libpq reuse
or bounded Homebrew dependency setup after inspection, then one guarded synthetic
integration. No Voyage, persistent change, migration edit, live retry or deployment.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D106 — native dependency resolved; real TypeScript integration passed | Reuse compatible existing libraries application-locally; verify official PostgREST 16.5, then one disposable integration with restricted runtime credentials and real gateway. | Homebrew dry-run inspected; no packages installed/upgraded. Existing approved Psycopg-binary 3.3.6 supplies native libpq 18.6 with matching ABI; all 10 library hashes verified. Process-only DYLD configuration yields `PostgREST 16.5` and successful startup. One hash/expiry/receipt-bound execution applies four unchanged migrations: **15/15 actual TypeScript→HTTPS relay→PostgREST→restricted RPC tests pass**, including exact evidence/L2/citations, JWT/role denials, ready/release/space isolation, current revocation and outage. Owned Docker resources, child processes, secrets/downloads cleaned; permission retired; protected Docker identity preserved, no persistent SQL. Fresh **558 full / 80 focused** offline tests and type/lint/format checks pass. [Detailed acceptance and cleanup](docs/verification/M1-09.md#d106--libpq-resolved-actual-typescriptpostgrest-integration-passed). M1-09 In progress only for actual multilingual semantic verification; nine cases unchanged, Voyage remains unauthorized. |

### M1-09 approved native gateway setup (D105)

October 23, 2026. Owner approves isolated official native PostgREST v16.5 and one
bounded disposable integration run; Node HTTPS relay only if unchanged client
requires it. No global service, extra dependency, Voyage, persistent changes or
retry authorized.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D105 — temporary PostgREST approval and setup failure | Install/verify official macOS x86-64 v16.5 in private temporary storage; real restricted gateway run on existing disposable profile, with conditional built-in Node TLS relay. | Existing client rejects all HTTP and requires `/rest/v1`, so a relay would be necessary without changing production code. Official archive checksum/architecture verified; `--version` aborts exit 134 because `/usr/local/opt/libpq/lib/libpq.5.dylib` is absent. Stopped without retry, dependency install or library override. No integration/database/gateway/credentials/authority created. Exact downloaded files removed after ownership/hash checks; private textual evidence retained. M1-09 In progress: compatible libpq setup requires explicit review/approval before real integration; multilingual semantic verification remains separately unauthorized. [Actual setup and acceptance limits](docs/verification/M1-09.md#d105--approved-native-gateway-setup-stopped-on-missing-libpq). |

### M1-09 real-gateway preflight (D104)

October 23, 2026. Owner accepts D103 and authorizes one bounded local synthetic
integration through the actual gateway, plus offline regressions; no Voyage,
persistent corpus/migration/dependency changes, commit or deployment.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D104 — M1-09 bounded integration preflight | Existing disposable PostgreSQL profile, four unchanged migrations, real runtime gateway, stub embeddings; stop on mandatory live failure. | Original 11 pending files verified. Actual transport requires HTTPS/PostgREST, absent locally. No live attempt/resource/credential/authorization created. Official native macOS x86-64 PostgREST v16.5 asset and SHA-256 reviewed; temporary install/activation decision explicitly requested and pending, superseding container suggestion. No tool installed/activated. Nine multilingual known-answer cases prepared and checked against approved chunks (194 local query tokens). Fresh 558 full / 80 focused offline tests and type/lint/format checks pass. [Exact preflight, setup proposal and remaining acceptance](docs/verification/M1-09.md#d104--accepted-offline-work-bounded-real-integration-preflight). |

### M1-09 offline runtime retrieval (D103)

October 23, 2026. Owner authorizes M1-09 implementation and offline verification
only; no providers, embeddings, database/infrastructure changes, dependency setup,
commit, push or deployment. Existing D07/D10-approved TypeScript/Zod/Vitest/lint/
format tools and built-in fetch suffice; session catalog and relevant official
Voyage/Supabase sources checked. T14 server guidance applied. No new tool installed,
connected, configured or activated; SDKs/LangChain JS remain unnecessary here.

| Record | Owner decision / authorized scope | Tool/task association and evidence |
| --- | --- | --- |
| D103 — M1-09 offline implementation | Implement one TypeScript retriever around the accepted RPC with mockable query embeddings and focused synthetic tests; keep In progress until full acceptance. | Existing approved project tools reused; no setup approval needed. Shared schema/fingerprint checks, bounded server-only Voyage/RPC adapters, safe typed evidence and offline tests implemented. Restricted runtime credential/gateway provisioning and real seeded-RPC verification remain pending. [Implementation, actual commands and acceptance limits](docs/verification/M1-09.md). |

### M1-08 Phase B accepted and completed (D102)

October 23, 2026. Owner accepts D101 and its **92/92 Phase A SQL cases**, explicitly
prohibits repeating Phase A, and authorizes a minimal backup credential correction,
focused tests and one fresh guarded Phase B execution. Owner instructs marking
Completed if all acceptance criteria pass. **M1-08 Completed**: all required
backup, migration, retrieval/security and corpus-preservation checks passed.

| Record | Owner decision / authorized scope | Tool/task association and actual evidence |
| --- | --- | --- |
| D102 — M1-08 backup handoff and Phase B completion | Reuse accepted Phase A; correct PGPASSFILE using the existing administrator, private 0600 file, exact endpoint, no inherited overrides, no secret arguments/logs or backup privilege changes. Run focused tests, then one fresh Phase B; complete on passing acceptance. No Phase A repeat, providers, reindex, dependencies, accepted migration edits, M1-09 or commit/deployment. | Existing approved tools only; no new setup. Diagnosis confirms prior container passfile **absent**. New stdin-fed 0600 memory-backed passfile removed after use. **95** focused tests and final **18** credential tests passed. One Phase B exit **0**: complete private **247,959-byte** archive, `pg_restore` list/full decode, exact **2/2/33/1/2** exported counts and SHA-256; no full restore claimed. Only migration four committed. Eight exact citations with stable order; mismatch **55000**, unauthorized/vector read **42501**. All corpus/table and binary-vector hashes, existing security and release identities unchanged; temporary migration membership absent; authorization revoked. [D102 full acceptance evidence](docs/verification/M1-08-D102.md). |

Accepted D101 supplies real current-approval/revocation, retained-release,
input/limit, citation/provenance, RLS and rollback/disposable-cleanup evidence.
D102 supplies the remaining persistent target/backup/migration/query/preservation
evidence. No M1-08 acceptance item remains. The owner-only backup stays outside Git
under `corpus-admin/backups/m1-08-d102/`; retention and full-restore limitations
are explicit in the report. Original M1-07 receipt/comment/corpus/history remain
unchanged; separate private administrative evidence records migration four.
M1-09 stays Not started; integrated MVP/V1 checklist boxes remain pending.
No staging, commit, push or deployment authorized/performed.

### M1-08 inventory correction and real SQL acceptance (D101)

October 23, 2026. Owner accepts D100 and authorizes a narrow inventory correction,
focused offline tests and one fresh guarded A/B execution. **M1-08 In progress**:
Phase A passed completely; Phase B stopped on the required backup failure.

| Record | Owner decision / authorized scope | Tool/task association and actual evidence |
| --- | --- | --- |
| D101 — M1-08 inventory correction and fresh execution | Correct/read-only diagnose the preflight, add focused tests, execute one fresh synthetic run; apply persistent migration only after Phase A success and a verified backup. Stop on first mandatory live failure; no automatic retry, dependency/corpus/provider/M1-09 or publication work. | Existing D99-approved tools and validated Docker/PostgreSQL profile reused; no new tool setup or architecture research. Confirmed `label!` invalid for container/network/volume list commands; positive queries plus exact client-side protected-identity checks replace it. **342 focused tests passed**, final **17** handoff checks passed. **92/92 actual SQL cases passed**, rollback/membership/owned cleanup verified. Persistent identity, permissions, ready release and **2/2/33/1/2** counts passed; container-side `pg_dump` failed authentication. Stopped before backup completion or migration, without correction/retry. [D101 evidence and precise remaining blocker](docs/verification/M1-08-D101.md). |

The 92 cases verify original RPC/RLS security and filtering on actual PostgreSQL
17.11/pgvector 0.8.7; the disposable instance is removed and permission revoked.
Persistent migration/retrieval/preservation remain pending a corrected verified
backup handoff and newly authorized execution. Historical D99/D100 evidence remains
preserved. No existing persistent corpus, accepted migration, dependency, receipt,
role grant or source approval changed. No staging, commit, push or deployment.

### M1-08 bounded integration preflight failure (D100)

October 23, 2026. Owner accepts D99 and authorizes one synthetic integration,
then conditional persistent backup/migration/read-only verification only after
all mandatory synthetic checks pass. **M1-08 remains In progress.**

| Record | Owner decision / authorized scope | Tool/task association and actual evidence |
| --- | --- | --- |
| D100 — M1-08 bounded integration | One two-phase attempt using the existing profile; stop on first mandatory failure, no code correction/automatic retry; no paid provider, corpus change, dependency change, M1-09 or commit/publication. | Existing D99-approved tools reused; no new setup. Fresh focused offline tests: **200 passed in 29.38 s**. Temporary read-only preflight verified preceding identity checks, then a Docker inventory command using a negative-label filter returned nonzero. Stderr/loop kind were not retained. Execution stopped; no SQL, disposable creation, cleanup need or Phase B. **0/92 SQL cases executed; all 92 not reached.** [Actual D100 results and diagnostic limitation](docs/verification/M1-08-integration.md). |

No accepted implementation, migration, dependency, publication or persistent
receipt was changed. A corrected, diagnostically complete inventory handoff and
new execution authorization are required before the real acceptance can proceed.
The D99 implementation and historical evidence remain preserved below.

### M1-08 offline implementation checkpoint (D99)

October 23, 2026. Owner explicitly authorizes M1-08 implementation and offline
verification after accepted M1-07 commit `befed0a4b66627edb0befaf12cfcc161a4046f84`.
**M1-08 In progress**. Separate approval remains mandatory for any live database
migration or Docker integration execution. No staging, commit, push, deployment,
paid provider request, real corpus change, dependency/Python change or M1-09 work.

| Record | Owner decision / authorized scope | Tool/task association and setup evidence |
| --- | --- | --- |
| D99 — M1-08 offline implementation | Implement additive restricted retrieval SQL and synthetic positive/negative tests; run offline regressions. Live migration/Docker integration expressly excluded pending separate approval. | Existing approved PostgreSQL 17/pgvector 0.8.7 architecture, Python 3.14.5/pytest, Git/rg and project Prettier reused. Skills/plugin/tool catalog reviewed; no relevant new connector or Skill needed for SQL. Official PostgreSQL function-security documentation and pgvector 0.8.7 SQL source checked; existing exact L2 lookup reused. No tool installed, connected, configured or activated; no permission/cost expansion. [RPC and runtime credential contract](docs/retrieval-rpc.md); [verification and limitations](docs/verification/M1-08.md). |

Existing approved tools suffice; no new setup recommendation or approval request.
The [PostgreSQL 17 function reference](https://www.postgresql.org/docs/17/sql-createfunction.html)
and [pgvector 0.8.7 SQL source](https://raw.githubusercontent.com/pgvector/pgvector/v0.8.7/sql/vector.sql)
support the function/search-path and extension interfaces used. Reuse is strongly
recommended within existing project scope; no additional database plugin, framework,
SQL parser or testing dependency is justified for this bounded task. Existing
source/maintainer/license/maintenance assessments remain applicable; the GitHub
tag HTML fetch failed, and the exact official raw SQL source was inspected instead.
No executable remote content was downloaded/run. T14 React guidance is inapplicable
to this SQL/Python-only change; deferred tools remain inactive.

The fourth migration adds `public.retrieve_chunks(vector,text,text,integer,jsonb)`
with runtime-only EXECUTE, existing publisher definer/FORCE RLS, ready membership,
current source approval, fingerprint isolation, exact qualified L2 ordering,
closed filters and bounded inputs. Three accepted migrations remain unchanged.
Synthetic SQL cases are prepared; offline tests do not establish SQL/RLS behavior.
Offline verification: **1,246 full Python regressions passed** and **200 final
focused tests passed**; the [report](docs/verification/M1-08.md) records collection
timing, corrected fixture assertions and the 92 unexecuted SQL expectations.
All original task acceptance and integrated MVP/V1 checklists remain pending
real isolated verification. Persistent receipt/connection attestations and existing
execution capabilities stay pinned to the accepted three migrations.

### M1-07 final owner acceptance and completion (D98)

October 23, 2026. Owner accepts the successful first real publication and explicitly
authorizes final acceptance review, documentation-only closure and one commit
`docs: complete M1-07 real corpus publication`, without push. **M1-07 is Completed.**
This review compares the original task objective, steps/bounds, acceptance,
verification and evidence requirements below against accepted D94–D97 records;
it adds no new product criterion. No original mandatory criterion remains unsatisfied.

| Original requirement / final review item | Accepted evidence and conclusion |
| --- | --- |
| Python-delegated full rebuild publishes a queryable, validated ready release | [D95](docs/verification/M1-07-publication-readiness.md) documents the npm/Python delegation and guarded CLI; [D97](docs/verification/M1-07-first-real-publication.md) records successful execution of that unchanged CLI and ready promotion. Satisfied. |
| Approved source selection, normalization, contextual embeddings and complete persisted membership | D95 exact manifest-bound snapshot matches D97: two public/approved CV/course documents, 33 chunks and finite 1024D embeddings, 25 ordered contextual groups, two memberships; exact revision/hash/provenance/anchor/completeness validation passed. Real Voyage HTTP 200, one request and 5,744 provider tokens. Satisfied. |
| Release/fingerprint isolation and bounded retrieval | D97 independent read-only lookup returned three member citation IDs; wrong-release and wrong-fingerprint lookups returned zero. [D94](docs/verification/M1-07-stage-c.md#completed-real-indexer-scenarios) additionally proves synthetic release coexistence and isolation on actual PostgreSQL. Satisfied. |
| Repeat run cannot duplicate or change published evidence | D94 repeated identical indexing resolved the same ready release with `reused_ready=True` and zero embedding requests; existing UUID/vector/citation evidence retained. No repeat real publication was needed. Satisfied. |
| Mid-run failure cannot publish partial evidence or remove the last ready release | D94 persistence, pre-readiness and post-completeness revocation injections all rolled back preparation, retained independent revocation and preserved both prior ready releases. Actual PostgreSQL/role/RLS checks, not mock-only evidence. Satisfied. |
| Authorized real indexing smoke and required identity/count/failure records | D94 real-DB integration with fake vectors plus D97 explicitly authorized real-content/provider smoke match the original verification split. Release ID, fingerprint, counts and failure outcomes are recorded below and in those reports. Satisfied. |
| Preserved persistent storage and temporary-authority cleanup | [D96](docs/verification/M1-07-persistent-database.md) proves retained-volume stop/start persistence, SCRAM/RLS and publisher-membership revocation; D97 verifies the same receipt-bound target and committed corpus, expired/rejected execution capability and removed task-created provider-key copy. Required persistent database/admin credentials and receipts are deliberately retained outside Git. Satisfied. |

Accepted immutable release:
`7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c` (`ready`).
Unchanged embedding fingerprint:
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
D97 cost is **USD 0.00068928 estimated from 5,744 returned usage tokens**;
**the final account charge remains unverified**. Owner privacy-settings attestation
and one-request/10,000-local-token/USD-0.01 limits remain documented in D97.

Closure uses existing local Git, text review and installed Prettier only; no new
tool/Skill setup, provider request, DB connection, Stage C rerun, reindex, publication
or resource operation. Original D94–D97 reports (including D97's pre-acceptance
status) remain unchanged historical evidence. Current status here supersedes them.
Closure checks passed: full working-tree/path review; 184 local documentation
link targets; original requirement/status/release/fingerprint consistency;
byte-identical D94–D97 reports and unchanged MVP/V1 checklists; installed Prettier
checks on the setup guide and D96/D97 reports; and `git diff --check`. The plan
retains its configured formatting exclusion. Protected application/content/migration/
dependency/specification paths have no diff. Application tests are not rerun for
documentation-only work. The same whitespace check also gates the staged commit.
Only the expected plan, setup guide and existing uncommitted D96/D97 reports belong
in this commit; no secrets, generated binary artifacts or application changes.
MVP/V1 checkboxes remain pending; no integrated release readiness is inferred.
**Next task: M1-08**, still Not started; this closure authorizes no work on it.

### M1-07 first real corpus publication (D97)

October 23, 2026. Owner explicitly authorizes exactly the two approved documents,
existing Voyage model/fingerprint and persistent target, one request, 10,000 local
tokens and USD 0.01 estimated cost. Transmission waited for separate explicit owner
confirmation of review/acceptance of Voyage organization retention/training settings.
Existing approved tooling reused; no new setup, dependency or architecture change.
[Actual publication evidence](docs/verification/M1-07-first-real-publication.md):
fresh snapshot/code/receipt/security preflight matched D95/D96; initially stopped
receipt-bound container verified and started without recreation or migration replay.
One guarded CLI publication returned HTTP 200, 5,744 provider tokens, USD 0.00068928
estimated from returned usage (actual account charge unverified), zero retries.
Expected release `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c`
committed ready; fresh read-only verification confirmed 2 sources/documents,
33 chunks/finite 1024D vectors, 25 groups and 2 memberships, exact completeness,
three valid lookup results and zero wrong-release/fingerprint results. Capability
expired/rejection verified and temporary key copy removed; retained volume/data,
credentials and receipts preserved. D94 acceptance reused without another Stage C
run or publication. M1-07 **In progress pending final owner review**, not Done.
No staging/commit/push/deploy; D96 documentation and D08/deferred tasks preserved.

### M1-07 checkpoint and persistent initialization (D96)

October 23, 2026. Owner accepts D95 and authorizes one reviewed checkpoint through
D95 and persistent localhost creation/bootstrap/verification only. Existing tools,
image/runtime/dependencies and migrations retained; no provider expense, real
content transmission/publication, hosted operation, push or deployment approval.
Checkpoint `79cc83c972dd7610bac32fddba01c51be68da54a` contains 56 reviewed files;
only one trailing blank line was corrected during staged whitespace validation.
Focused 37 tests / formatting / validators passed. No push.
[Actual persistent verification](docs/verification/M1-07-persistent-database.md):
PostgreSQL 17.11/vector 0.8.7, three unchanged migrations, restricted SCRAM
connectivity/RLS/publication checks and private synthetic stop/start persistence
passed; probe removed and all five corpus tables empty. Original final inventory
assertion stopped at an observed built-in bridge ID replacement; evidence preserved,
then read-only reconciliation and exact-owned-container verification/start completed
without recreation, migration replay, privilege or data changes. Persistent volume
retained, service running at `127.0.0.1:55474`, publisher membership absent and both
execution permissions revoked. Real provider key availability confirmed without
exposure/authentication; private handoff and processing/cost/publication approval
remain pending. M1-07 **In progress**, not Done; D08/D78–D95 preserved.

### M1-07 first-real-publication offline preparation (D95)

October 23, 2026. Owner accepts D94 Stage C and authorizes minimum offline CLI,
dry-run and persistent-local target preparation using the existing indexer/store,
Voyage adapter, Python 3.14.5, dependencies and fingerprint. Existing approved tools
suffice; no new tool, image/runtime research, migration or deployment work.
Real corpus transmission, expense, persistent resources/migrations and publication
remain separately gated. Proposed persistent endpoint `127.0.0.1:55474`, distinct
owned volume and restricted SCRAM login require explicit execution approval.
The persistent connector has no resource cleanup/removal operation; Stage C's
disposable profile remains unchanged. [Preparation evidence and next approvals](docs/verification/M1-07-publication-readiness.md).
Fresh offline verification: **1,239 Python**, **479 TypeScript** (unchanged isolated
rerun after four initial timing failures), focused **149**, types/lint/content/
translation/format checks passed; final assertion correction and target-preflight
hardening are included. Dry-run: two documents, 33 chunks, 25 groups, 5,744 tokens,
one request, USD 0.00068928 estimate / USD 0.0036 conservative envelope; no charge.
No staging/commit authorized; preserve the accepted 52-file Stage C checkpoint
separately from D95 changes. M1-07 **In progress**, not Done; D08/D78–D94 preserved.

### M1-07 qualified test vector lookup and fresh run (D94)

October 23, 2026. Owner accepts D93 and authorizes minimal test-only vector
operator qualification, focused offline regressions and one conditional fresh
localhost synthetic run. Existing approved tools suffice; no new infrastructure,
dependency, grant, migration, global search-path, indexing logic or fingerprint change.
The legacy suite retains its empty-schema migration rollback tests; a read-only,
rolled-back restricted-role smoke runs immediately after migration two's existing
grants and repeats after migration three. Historical 208 checks remain intact.
Fresh authority, first-failure stop and exact cleanup remain mandatory.
[Actual Stage C evidence](docs/verification/M1-07-stage-c.md): focused **272 passed**;
both live operator smokes, original **208 SQL invocations**, **60 publication
cases**, five role probes and complete real adapter integration passed. Initial
ready/repeat, lookup/isolation, revision coexistence and all three failure/rollback/
revocation/previous-ready scenarios passed. All owned resources removed, temporary
memberships and authority revoked, port free; inventories unchanged. **Stage C
local synthetic acceptance complete** (one authorized fresh build). Real-corpus
provider/privacy/expense/publication remain separately gated. M1-07 **In progress**,
not Done; historical D08/D78–D93 preserved.

### M1-07 publication fixture role correction and fresh run (D93)

October 23, 2026. Owner accepts D92 and authorizes narrow fixture corrections,
preventive role-context review of all 60 publication definitions, full applicable
offline regressions and one conditional fresh localhost synthetic Stage C run.
No grants, migrations, RLS, dependencies, fingerprints or canonical content may
change. Existing approved tools suffice; no new tooling or infrastructure research.
Fresh authority must replace all revoked attempts; first mandatory live failure
stops execution without retry or code changes. Exact cleanup remains mandatory.
[Actual results](docs/verification/M1-07-stage-c.md): 1,198 Python / 479 TypeScript
passed. All 60 publication definitions, five role probes and 208 legacy SQL
invocations passed. Real adapter initial persistence/readiness and idempotent
repeat passed; the first test vector lookup failed with 42883 (unqualified
extension operator). Later revision/failure-injection phases not reached. Exact
cleanup and revocations verified; no retry. Separate narrow query correction and
fresh execution approval required. Historical D08/D78–D92 remain unchanged. M1-07 **In progress**, not Done.

### M1-07 lifecycle-aware stopped-container correction (D92)

October 22, 2026. Owner authorizes a narrow stopped-container NetworkID correction,
focused/full offline verification and one conditional fresh synthetic execution
on `127.0.0.1:55473:5432` with the cached immutable Trixie image. Earlier permissions
remain revoked. Existing approved tools suffice; no new infrastructure research,
dependency, runtime, migration, content or fingerprint change.

Stopped configuration/ownership is verified without requiring an assigned runtime
endpoint. Running attachment must correlate the full network ID, endpoint ID,
IPv4 address and independent network membership; contradictory state fails closed.
[Actual Stage C outcome](docs/verification/M1-07-stage-c.md) records the fresh
execution and cleanup after offline gates. Historical D08/D78–D91 and M1-06 remain
unchanged. Final offline evidence: 1,128 Python / 479 TypeScript passed. The one
October 23 execution started PostgreSQL 17.11/pgvector 0.8.7, applied three
migrations and completed the 208-invocation legacy suite. It stopped on publication
case 10 (`unknown-release`: expected 55000, actual 42501; missing restricted-role
selection in the test). Nine of 60 new definitions completed; real indexer phase
not reached. All owned resources removed and authority revoked; no retry or live
correction. Separate bounded test correction/execution approval required.
M1-07 remains **In progress**, not Done.

### M1-07 orphan recovery and bounded localhost correction (D91)

October 22, 2026. Owner authorizes exact D90 orphan-network recovery, strict
acceptance of Docker's verified IPv4 option, durable creation identity before
configuration validation, focused/full offline checks and one conditional fresh
synthetic run on `127.0.0.1:55473:5432`. D90 permission stays revoked. Existing
approved tools suffice; no architecture, dependency, migration or fingerprint change.

[Current recovery and Stage C evidence](docs/verification/M1-07-stage-c.md).
The exact orphan was independently verified, removed once, absence confirmed and
its receipt reconciled. A built-in bridge ID change was observed and retained;
no command targeted that bridge. Strict option validation and private fsynced
creation acknowledgement now permit empty, identity-verified cleanup even after
configuration failure; missing/corrupt identity or foreign endpoints still block.
Final offline verification: 1,100 Python tests, 479 TypeScript tests, 79 focused
local and 264 legacy security tests pass. One fresh run passed network validation
but stopped before startup because the existing attestation rejects Docker's empty
`NetworkID` on a stopped container. Zero SQL/migrations/indexer tests executed;
no retry or live implementation edits. All exact owned resources were independently
verified and removed under cleanup authority; both permissions revoked, port free,
cached images and fresh-run unrelated inventory preserved. A small stopped-state
attestation/test correction and fresh execution approval remain required. M1-06/D08
and historical evidence preserved. M1-07 remains **In progress**, not Done.

### M1-07 one local synthetic execution stopped (D90)

October 22, 2026. Owner accepts D89 and authorizes one local synthetic execution,
exact `127.0.0.1:55473:5432`, cached immutable Trixie image, restricted SCRAM
credentials, three migrations, fixed tests and exact-resource cleanup. The scoped
native-library residual risk is accepted only for this test; no general clearance,
production permission or change to M1-06/D08. Existing tools suffice.

[Actual Stage C results and recovery identity](docs/verification/M1-07-stage-c.md):
local Docker Desktop Engine 29.8.0/image/port preflight passed. One bridge created;
mandatory validation rejected Docker-added `com.docker.network.enable_ipv4=true`.
Stopped without retry: no container/volume/DB, zero migrations/SQL/indexer tests.
Cleanup refused the unrecorded network identity; one empty, precisely identified
network remains for separately approved guarded recovery. Execution permission
revoked; unrelated resource inventories and cached images preserved. No code,
expectation, dependency, migration or fingerprint correction made during execution.
A bounded offline validator/creation-recording correction and fresh live approval
are needed. M1-07 remains **In progress**, not Done; no real corpus publication.

### M1-07 simplified localhost integration (D89)

October 22, 2026. Owner explicitly authorizes offline implementation of the Mac
Python 3.14.5/Psycopg 3.3.6 synthetic test path using the cached immutable Trixie
image and one separately authorized IPv4 localhost mapping. This narrowly
supersedes custom-image/container-Python/network-none/zero-port/3.14.9-rollover and
comprehensive native-clearance prerequisites for M1-07 local synthetic testing
only. Historical D78–D88, M1-06, production protections and D08 remain unchanged.

[Offline implementation and execution gates](docs/verification/M1-07-local-integration.md):
fixed loopback connection/identity/SCRAM guards, dedicated private bridge and independent
socket observation, existing SQL cases plus real shared-indexer wiring, durable
ownership/membership cleanup and separate cleanup-only recovery. Existing tools
suffice; no dependency, runtime, migration or fingerprint change. No Docker,
PostgreSQL or provider contact authorized this turn. Fresh operational approval
must bind exact daemon, image, port, hashes and expiry before one disposable run.
M1-07 remains **In progress**, not Done; real corpus/provider/publication separate.

### M1-07 Stage C3 immutable Trixie qualification (D88)

October 22, 2026. Owner accepts D87 and authorizes one exact Linux/amd64 Trixie
image acquisition plus local metadata/static package/ELF/security assessment only.
No build, container/SQL execution, dependency/runtime change, identity activation or
publication is approved. M1-07 remains **In progress**; D08 and D78–D87 preserved.

[Stage C3 qualification](docs/verification/M1-07-stage-c3.md): local daemon and
resolved ownership preflight passed; exact manifest
`sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`
acquired once and retained, with the Bookworm image unchanged. Debian 13.7,
PostgreSQL 17.11/pgvector 0.8.7 artifacts, libpq 18.6 and patched OpenSSL
3.5.7-1~deb13u3 verified statically. Eleven SONAMEs and historical/new-runtime
symbol checks pass. **Overall security/build qualification withheld:** affected
XZ/libxml2 and unresolved glibc/client-library and Python-bundled SQLite/zlib
findings need bounded native remediation/provenance review. No new waiver.
CPython 3.14.9/plain Psycopg 3.3.6 remain conditional version/API directions;
specific artifact approval and coordinated rollover remain separate from builds
and fresh Stage C H5 execution. Existing approved tools suffice.

### M1-07 Stage C2 candidate acquisition and shadow assessment (D87)

October 22, 2026. Owner accepts D86, approves coordinated CPython 3.14.9 as the
preferred direction subject to deterministic verification/regressions, and authorizes
only exact official candidate artifacts, isolated shadow preparation, Trixie registry/
security assessment and a rollover plan. No accepted runtime/lock/fingerprint/base
replacement, Docker/SQL execution or publication is authorized. M1-07 remains
**In progress**; D08 and historical D78–D86 evidence remain unchanged.

[Stage C2 evidence and bounded rollover plan](docs/verification/M1-07-stage-c2.md)
records verified Astral 20261021 Mac/Linux 3.14.9 archives, the isolated Mac candidate,
twice-per-runtime deterministic approved/synthetic preparation and an explicit
[old/new identity mapping](docs/verification/M1-07-stage-c2-identities.json).
Normalized content/citations are unchanged; the candidate embedding fingerprint is
`3bc7e3721dca33e104421317801906203271ec03b0a03c7a5ba0842e4250a964`, not a
replacement accepted baseline. Trixie amd64 manifest metadata is verified, but its
installed packages/security and actual runtime are not cleared. Plain Psycopg remains
a conditional plan. Exact dependency/runtime rollover, patched native prerequisites,
image acquisition/build, credential handoff, recovery and fresh H5 execution remain
separate gates. Existing approved tools suffice; no additional tool or dependency version introduced.

### M1-07 cached-base and runtime identity follow-up (D86)

October 22, 2026. Owner accepts D85 and authorizes only verified cached local
Docker context/daemon/image metadata and static export inspection, offline identity
analysis and documentation. No containers, registry access, SQL, replacements or
status change authorized. M1-07 remains **In progress**; D08 and D78–D85 preserved.

[Read-only findings and rollover proposal](docs/verification/M1-07-d85-follow-up.md):
exact approved base verified; Debian 12.15, libpq 18.6 and OpenSSL
3.0.22-1~deb12u1. Debian identifies affected SSL revisions; all eleven old unresolved
SONAMEs are statically present, but this does not clear security or prove runtime
execution. Recommend coordinated CPython 3.14.9 with newly derived, versioned
identities and plain Psycopg 3.3.6, conditional on separately approved patched base,
runtime/dependency/artifact and identity rollover work. Preserve the original
fingerprint and evidence; no new fingerprint calculated or contract formula changed.
Existing tools suffice; static checks only, no full application rerun. Image assembly,
credential handoff, membership recovery and fresh Stage C execution remain gated.

### M1-07 D84 security/runtime assessment (D85)

October 22, 2026. Owner accepts D84 as historical acquisition evidence, rejects an
image with unresolved vulnerable native libraries, and authorizes bounded metadata,
static compatibility/security/license assessment and documentation only. No runtime,
dependency/base replacement, installation, Docker/SQL action or new waiver approved.
M1-07 remains **In progress**; D08 and D78–D84 are preserved.

[Assessment and proposed remediation](docs/verification/M1-07-d84-security-assessment.md)
recommends Option A conditionally: newest verified Astral CPython 3.14.9/20261021
(OpenSSL 3.5.9), plain Psycopg 3.3.6 and verified patched system libpq. System SSL
status in the exact cached base is unverified; relevant Bookworm advisories remain
open. Python patch versions participate in parser/preprocessing/embedding identities,
so a patched image-only runtime cannot silently retain the approved fingerprint.
Read-only scoped H5 base-image inventory plus explicit runtime/identity decisions
must precede replacement approval. All existing artifacts/hashes remain unchanged.
Only lightweight metadata/static/documentation checks; no full application rerun.

### M1-07 Stage C1 artifact acquisition and verification (D84)

October 22, 2026. Owner accepts D83 and authorizes only exact Linux runtime/wheel
artifact acquisition, hash/provenance/static compatibility review and local staging.
Existing approved tools suffice; no tool installation, dependency upgrade, remote
installer, host package installation, Linux executable, Docker or database action.
M1-07 remains **In progress**.

Acquired Astral's immutable 20260510 standard-GIL CPython 3.14.5 Linux x86_64 stripped
archive and 25 exact lock/catalog wheels; all hashes and active metadata dependencies
match. Downloaded SHA256SUMS also matches its published digest. A private local
80-file input set and supplementary verification catalog preserve the unchanged
57 operational bindings, three migrations and dependency locks. No active runtime
approval or execution permission is enabled.

**Stopped before final build readiness:** observed runtime OpenSSL 3.5.6 and Psycopg
OpenSSL 3.5.8 fall in a published affected range; Python 3.14.5 predates later security
fixes. Native-library availability in the exact base and complete redistribution
notices are unverified. No version substitution or risk waiver. Runtime assembly,
package installation, revised Dockerfile/derived-image handoff, image build and fresh
H5 execution require separate decisions/approval. [Acquisition, exact hashes and
verification](docs/verification/M1-07-stage-c1.md). Fresh offline checks: **1,021
Python**, **68 focused**, **479 Vitest / 16 files**; types/lint/content/format/lock/
artifact-preservation checks pass. D78–D83 and D08 remain unchanged.

### M1-07 offline Stage C runtime readiness (D83)

October 22, 2026. Owner accepts D82 and authorizes narrowly scoped offline runtime,
security/test and documentation preparation only. Existing approved tools suffice;
no tool activation, installation, artifact acquisition, Docker/SQL/provider access,
authorization issuance or publication. M1-07 remains **In progress**.

Root-owned runtime controls, repository-relative schema/tokenizer layout and fresh
synthetic first-run persistence are corrected. A deterministic artifact catalog
records 25 locked Linux wheels, 45 application files, two synthetic source fixtures,
the verified local tokenizer and CPython's published source checksum. All application
paths are included in 57 fixed harness test bindings; three migrations remain exact.
Linux runtime/toolchain/shared libraries, assembled artifact hashes and final image
identity remain unresolved. The harness continues to refuse resource creation;
derived-image receipt/credential/cleanup handoff still needs bounded implementation
once exact artifacts are approved. No static/fake check proves real isolation/RLS.

[Runtime readiness, verification and next approval](docs/verification/M1-07-runtime-readiness.md).
D78–D82 evidence, approved migrations, canonical content/source approvals, upstream
hashes/fingerprint and D08's five findings/deadline are preserved. Fresh offline verification: **1,021 Python**, **71 final focused**, **479 Vitest /
16 files**; types/lint/content/schema/format/lock and preservation checks pass.
No build or Stage C execution is authorized by this record.

### M1-07 Stage C0 Psycopg architecture and implementation (D82)

October 22, 2026. Owner approves Psycopg 3, project-local exact
`psycopg[binary]==3.3.6` installation and bounded offline adapter/orchestration,
membership security remediation, integrity bindings, synthetic tests and an unbuilt
derived-image definition. No custom psql transport. M1-07 remains **In progress**.

Official PyPI metadata/artifact hashes reviewed before installation. Only Psycopg,
matching binary and expected Windows-only tzdata 2026.5 enter the lock; existing
package records remain unchanged. No new ORM/pool/SDK/formatter. Local import:
3.3.6 binary, libpq 180006. No database connection or credential inspection.
The actual adapter uses fixed bound SQL/native transactions; shared indexing retains
default-deny CLI and stops on uncertain COMMIT without retries/failure marking.
Publisher membership now has durable receipt-bound intent, checked grant/revoke,
failure blocking and separately authorized exact-resource disposal recovery.

[Implementation and evidence](docs/verification/M1-07-stage-c0.md) preserves D81
history. Derived runtime artifacts/result digest are unapproved and absent; no image
build/pull/start or Docker/SQL/provider/hosted call. Stage C execution remains closed
until image review and matching authorization/receipt/handoff preparation. Stage D
remains separately gated. D78–D81, SQL migrations, canonical inputs/fingerprint and
D08's five findings/deadline are preserved. Final offline verification: **997 full
Python**, **44 focused C0**, **479 Vitest / 16 files**; types/lint/content/schema/
format/lock and protected-history checks pass. Static/fake tests do not prove real
PostgreSQL transactions, RLS or runtime isolation.

### M1-07 Stage C0 offline authorization and transport gate (D81)

October 22, 2026. Owner accepts D80 and authorizes bounded offline adapter/indexer
integration, publisher-membership security remediation and test/hash expansion,
conditional on an approved executable parameterized PostgreSQL transport.
**Stopped at that feasibility gate:** no installed/approved Python driver or
persistent parameterized connector exists. The existing fixed-suite psql SQL-text
API creates a new session per call and is not a production adapter.

The [C0 feasibility report](docs/verification/M1-07-stage-c0.md) proposes a separately
reviewed fixed-operation persistent container-local psql transport, retaining real
parameter binding and network-none isolation, with no dependency installation.
Psycopg 3.3.6/binary 3.3.6 is an unapproved optional alternative; host installation
alone does not solve container isolation/connection placement. No adapter, indexer,
membership or harness changes were made. New transport-design approval is required
before continuing implementation; no operational authorization was issued.
M1-07 remains **In progress** and Stage C is not ready. D80 and D08 are unchanged.

### M1-07 Stage B acceptance and guarded Stage C preflight (D80)

October 22, 2026. Owner accepts Stage B under D79 and authorizes two independent
synthetic PostgreSQL builds, conditional on the mandatory integration/security
preflight. **Stopped before Docker contact or resource creation:** no PostgreSQL
`CorpusStore` adapter exists and `rehearse_index` permits only the memory double.
The prepared SQL fixture runner cannot prove end-to-end indexer persistence.
No authorization file/receipt was created, SQL executed or operational retry made.
M1-07 remains **In progress**; Stage C is not complete or database-verified.

The [Stage C preflight report](docs/verification/M1-07-stage-c.md) records the missing
adapter/transaction/orchestration/test work requiring separate offline approval.
It also identifies that unexpected failure before the harness's successful
publisher-membership revoke has no guaranteed failure-finally revocation; this
needs review before execution. No accepted migration or implementation was changed.
Existing approved tools suffice for this documentation/offline review; no tool,
dependency, image, provider or hosted connection was added. D78/D79 evidence and
D08's exact findings/deadline remain unchanged. Stage D remains separately gated.

### M1-07 Stage A acceptance and Stage B offline authorization (D79)

October 22, 2026. Owner accepts D78 Stage A and authorizes Stage B only: one
additive publication-permission migration, strict synthetic SQL acceptance cases,
and a separately scoped M1-07 harness/authorization extension, all offline.
**M1-07 remains In progress.** D78 and historical evidence remain unchanged.
Reviewed the complete 14-path Stage A inventory and actual contracts; no material
Stage A defect invalidating the SQL design was found. Existing T07/T08/T09 tools
suffice, with official PostgreSQL 17 RLS/function/ownership/hash documentation;
no dependency, tool installation or new connection is needed.

No Docker inspection/lifecycle, PostgreSQL/SQL/migration execution, Voyage request,
hosted Supabase, actual publication, CI/deployment or later task is authorized.
Stage C requires fresh, separately scoped expiring permission and real restricted-role
verification. Stage D processing/expense/publication approval remains outstanding.
See [Stage B verification](docs/verification/M1-07-stage-b.md).
Offline Stage B is complete: final 953 Python, 516 focused (subset), 479 Vitest,
validators/types/lint/format/schema/hash/lock/preservation checks pass. Sixty new
SQL cases (42 expected-error definitions) are prepared, none executed. A setup-order
correction defers temporary publisher membership until after the unchanged legacy
suite. Ready for separately authorized Stage C; real PostgreSQL behavior is unverified.

### M1-07 Stage A offline integration authorization (D78)

October 22, 2026. Owner accepts the completed read-only M1-07 assessment and
explicitly authorizes Stage A only: deterministic release contracts, approved
source/snapshot preparation, fake-provider orchestration, persistence interfaces,
guarded Python/npm delegation, offline tests and documentation. **M1-07 In progress**.
Existing approved T07/T08/T10 tools suffice; no dependencies or tools added.
Stage A delivers the deterministic manifest/schema and fake lifecycle implementation.
Verification: 900 full Python, 78 focused plus seven final schema checks (one
overlap), 479 Vitest; validators/types/lint/format/lock/preservation gates pass.
No real database/provider behavior is claimed; Python autoformatting is unavailable
without an unapproved tool, so syntax/indentation/manual style were checked.
The assessment's two sources / 33 chunks / 25 groups / 5,744 local tokens and
unchanged derived embedding fingerprint are the preparation baseline, not live
indexing evidence. D77 and all historical evidence remain intact.

No Stage B permission migration, Docker/PostgreSQL/SQL, real Voyage transmission,
real publication, hosted Supabase, CI/deployment or later task is authorized.
The proposed narrow publication permission design requires separate owner approval.
See [Stage A implementation and verification](docs/verification/M1-07-stage-a.md).
D08 and the MVP/V1 acceptance checklists remain unchanged.

### M1-06 final owner approval and completion (D77)

October 22, 2026. Owner explicitly approves Stage B2 and authorizes final M1-06
completion conditional on independent confirmation of every mandatory criterion.
The exact task definition and all 20 requested acceptance checks are satisfied;
[consolidated acceptance report](docs/verification/M1-06.md) maps implementation
and evidence. **M1-06 is Done.** No live Docker/PostgreSQL/provider operation was
performed during this final review. Historical D58–D76 decisions and incidents
remain intact; D76 is retained real execution evidence, not a fresh integration run.

Fresh offline verification: **822 Python tests**, **469 focused tests** (a subset,
not additional coverage), **479 TypeScript tests / 16 files**, validators, schema
parity, deterministic normalization/chunking and shared fingerprint, typecheck,
ESLint, Prettier, Python AST and lock consistency passed. Six previously documented
optional npm WASM/platform diagnostics remain; no missing/invalid dependencies,
installation or lock changes. No Python formatter is installed/approved; existing
style was reviewed manually and syntax parsed, not represented as formatter output.
D08 and its five development-only findings/deadline remain unchanged.

D76 independently retained evidence confirms PostgreSQL 17.11 / pgvector 0.8.7,
two fresh builds each 208 passed / zero failed/skipped/not reached, both migrations
per build, case 188 SQLSTATE 23503, actual restricted-login/FORCE RLS, rollback,
failure safety, network/ownership attestation and exact-resource cleanup. Execution
permission was revoked; cached image preserved. Local H5 scope is complete; hosted
Supabase provisioning/credentials/platform parity still require separate approval.
Complete image vulnerability analysis remains unavailable. These bounded limitations
do not waive the isolated task's acceptance criteria. Runtime RPC, real corpus
publication and incremental/concurrency protocols remain downstream.

M1-07 prerequisites are satisfied and it is eligible for a separately authorized
start; it remains Not started. No commit, deployment, live execution or later task
is authorized by this completion. Only finalization documentation changes.

### M1-06 complete two-build B2 verification and final acceptance gate (D76)

October 22, 2026. Owner approves D75 and authorizes one new bounded attempt with
two fresh builds. Fresh local daemon/context/cached digest/no-old-resources preflight
and **469 focused tests** passed. Both real PostgreSQL **17.11** / activated pgvector
**0.8.7** builds committed both unchanged migrations and completed **208/208 SQL
acceptance cases each**: **416 passed, 0 failed, 0 skipped, 0 not reached**.
Ten bootstrap calls and 78 result comparisons separately passed. Corrected case
188 returned **23503 in both builds**; JSONB states also matched in both.

Actual restricted logins, FORCE RLS, fingerprint/revocation policy checks, immutable
writes/DELETE/TRUNCATE/promotion denials, constraints, injected-failure/seed/final
transaction rollback and full fresh-build repeatability passed. Real per-container
network/credential/ownership attestation passed. Both exact container/volume pairs
were gracefully stopped and removed under existing guards; protected receipts at
generation 8 retain removed identities/no failure. Postflight confirms zero containers/
volumes, approved cached image retained, permission revoked/removed. No unrelated
resource mutation or image download. No code/schema/contract/hash/lock/D08 change.
[Complete D76 per-build counts, identities, SQLSTATEs and limitations](docs/verification/M1-06-stage-b2.md#current-stage-b2-completion-two-complete-isolated-builds-passed-d76).

**M1-06 technically ready for separate final owner acceptance; remains In progress.**
Local H5 verification complete for approved standalone scope. Hosted Supabase auth/
PostgREST/platform parity and future M1-07/M1-08 behavior remain unverified; application
architecture unchanged. Accepted image-security uncertainty stays scoped to synthetic
local testing. Only four documentation files changed, no commit/push/deployment.
No continuing B2 execution authorization or later-task authority.

### M1-06 offline FK fixture isolation and systematic audit (D75)

October 22, 2026. Owner authorizes offline correction/audit only. Case 188 now uses
a deterministic absent document UUID and an existing unoccupied release/source pair
(second release + course-synthetic). Both unique keys and the release parent are
valid; only the composite document/source FK is invalid. Expectation **23503**
preserved. Helper rejects identity collisions/exhausted pairs and never mutates seed.

Audited **208 prepared cases**, all **166 expected rejections**, including the **20
unreached cases**. Only case 188 SQL changed; all first 187 passing statements and
all expected states unchanged. Retained permission/uniqueness overlaps and actual
state/order dependencies are explicitly recorded, not treated as offline proof of
PostgreSQL precedence. No additional definite fixture defect found. New regressions
cover FK isolation, key collisions, compatible parents, ordering and both-build
construction. **469 focused tests passed**; full Python: **822 passed in 188.23 s**.
[Complete D75 negative-case ledger, correction and limitations](docs/verification/M1-06-stage-b2.md#current-offline-fk-fixture-correction-and-complete-case-audit-d75).

No Docker/PostgreSQL/SQL, operational authorization, download or provider access.
D74 real results, failure and cleanup/cache evidence unchanged; no fresh daemon
inspection. Schema/RLS/contracts/hashes/fingerprints/runner/locks/D08 preserved.
**M1-06 In progress; prepared for separately authorized full B2 retry**, not final
acceptance. Corrected FK, later policy cases and two real fresh builds remain pending.

### M1-06 guarded B2 execution and membership-fixture stop (D74)

October 22, 2026. Owner approves D73 and authorizes one new B2 attempt, including
two planned builds. Fresh local context/daemon/cached digest/no-old-resources
preflight and **459 focused tests** passed. Existing approved tools reused; no
installation, image download or provider/hosted access. New private expiring
permission and durable receipt used. PostgreSQL **17.11**, activated pgvector
**0.8.7**, both unchanged migrations, actual network/credential isolation passed.

Corrected JSONB string/number/array/object shapes returned **23514**, SQL NULL
**23502**, malformed JSON **22P02**. **187 acceptance SQL cases passed, 1 failed,
0 skipped**; 20 remaining first-build cases and all 208 second-build cases blocked.
Five bootstrap calls and 38 result comparisons separately passed. Real restricted
logins, owner FORCE RLS, provenance/group/bigint checks and injected/seed rollback
passed. No claim of complete suite or two-build repeatability.

Failure at `database_cases.py:183`: missing-document membership expected **23503**,
received **23505**. Static reconstruction confirms that fixture also duplicates
an existing release/source unique key. No code/schema/expectation changed or retry;
isolating the FK fixture needs separate offline approval. Guarded exact cleanup
passed; receipt generation 9 retains failure and removed IDs. Postflight: no test
resources remain, approved image cached; new permission revoked. No unrelated mutation.
[Full D74 counts, SQLSTATE evidence, identities and limitations](docs/verification/M1-06-stage-b2.md#current-b2-attempt-jsonb-verified-membership-fixture-blocked-acceptance-d74).
**M1-06 In progress, not ready for acceptance.** Complete suite and two fresh builds
require a new B2 decision after fixture correction. Hosted Supabase parity and
accepted image-security uncertainty remain. Only four documentation files changed;
all protected implementation/contract/hash/lock bytes and D08 unchanged.

### M1-06 offline JSON fixture correction and retry preparation (D73)

October 22, 2026. Owner accepts D72 evidence and authorizes only offline fixture
correction/tests/documentation. The builder now JSON-encodes known JSONB columns
explicitly, including scalar strings/numbers, and preserves SQL NULL and non-JSON
handling. Original metadata-shape negatives still expect **23514**, required SQL
NULL expects **23502**; a separate malformed-JSON parser case expects **22P02**.
No migration, contract, RLS, ownership/auth/network, source/hash/fingerprint or
lock change. No Docker/PostgreSQL contact, SQL, authorization or B2 retry.

**459 focused tests passed** (65 new fixture cases); full Python: **812 passed in 156.46 s**.
These prove offline serialization/construction, not real SQLSTATE or RLS behavior.
[Full D73 correction, review, commands and limitations](docs/verification/M1-06-stage-b2.md#current-offline-fixture-correction-and-retry-preparation-d73).
D72's 146 real passing cases/two migrations/versions/rollback remain historical;
its failure is not rewritten as a pass. Its verified cleanup/cache state was not
reinspected now. Corrected and subsequent cases plus two fresh complete builds
require new B2 permission and fresh preflight. **M1-06 In progress; prepared for
separately authorized retry, not final acceptance.** D08 unchanged.

### M1-06 guarded B2 execution and fixture-encoding stop (D72)

October 22, 2026. Owner accepts D71 and authorizes one bounded new B2 attempt,
including two planned fresh builds. Fresh local context/daemon/image/no-old-resource
preflight and **394 focused offline tests** passed. Existing approved tools reused;
no dependency, image pull or hosted/provider access. New private 45-minute permission
and protected receipt used; corrected network attestation passed on the new running
container. Authenticated PostgreSQL **17.11**, available/activated pgvector **0.8.7**.
Both unchanged migrations committed in order; injected-failure rollback and duplicate
migration detection passed. Real restricted-login anonymous/authenticated/runtime
table reads/writes denied; indexer seed/read/rollback and vector/revision checks passed.

Acceptance reached **146 passing SQL cases, 1 failed, 0 explicitly skipped**;
5 separate bootstrap SQL calls and 37 returned-result comparisons passed.
Later cases and second build **blocked**. Mandatory metadata-scalar test expected
23514 but received 22P02: unchanged SQL builder emits raw `scalar` text as JSONB,
instead of encoding a valid JSON string. No schema defect established by this test;
no code/migration fix or retry was attempted. Proposed column-aware JSONB fixture
serialization/regressions need separate approval. Full RLS/constraint suite and two
fresh builds remain incomplete; **M1-06 In progress, not ready for acceptance**.

Same-instance guarded cleanup passed under still-valid execution permission:
normal stop, exact receipt-bound container/volume removal, both absent, cached image
preserved. Receipt generation 9 retains original execution failure and removed
identities; permission revoked/removed. No remaining resources or unrelated mutation.
[Complete D72 evidence, counts, exact identities and correction proposal](docs/verification/M1-06-stage-b2.md#current-b2-attempt-migrations-passed-acceptance-stopped-on-fixture-encoding-d72).
Hosted Supabase parity and accepted residual image-security limitations remain.
Only four documentation files changed; implementation/schema/contracts/locks/D08
unchanged. Separate offline-fix approval and a new B2 permission are required.

### M1-06 isolated network evidence and conditional correction (D71)

Owner authorizes one isolated network-only probe and conditional correction;
**probe completed and cleaned up, narrow offline predicate implemented.** No B2,
PostgreSQL startup, SQL, bootstrap or migration. Cached exact approved image,
local desktop-linux/expected daemon, pre-creation protected probe receipt and
private expiring probe-only permission were independently checked. One cap-drop-ALL,
read-only, UID-65534, no-network/no-ports Perl collector exited 0 and was removed;
no disk volume/network created, unrelated inventory unchanged, cached image retained,
permission consumed/removed. No new dependencies or tools installed.

Complete rtnetlink dumps establish actual kinds `ipip`, `gre`, `gretap`, `erspan`,
`vti`, `vti6`, `sit`, `ip6tnl`, `ip6gre` on the nine exact observed default names.
All extras DOWN, UP/RUNNING/LOWER_UP clear, no addresses/routes/master/namespace;
virtual carrier is 1. Only lo has 127.0.0.1/8 and ::1/128, four local routes and
five default rules. The fixed collector/strict decoder now replace runtime proc-file
inventory attestation. Both startup/running cleanup require the same complete
profile; unknown/active links, addresses/routes/rules or missing evidence fail
closed. Stopped cleanup-only scope and ownership/auth/privilege guards unchanged.
Fixed safe phase/category/property diagnostics preserve original failure evidence.

[Full D71 evidence, exact resource identity, test commands and limitations](docs/verification/M1-06-stage-b2.md#authoritative-network-probe-and-conditional-offline-correction-d71)
records the actual probe separately from mocked regressions. Focused tests: **394
passed**; full regression: **747 passed in 142.46 s**. New B2 postgres-user collection,
real two-migration/constraint/restricted-login RLS/rollback/two-build testing and
hosted Supabase parity remain unverified. No automatic B2 retry is authorized.
M1-06 In progress; D08 unchanged. Separate fresh B2 owner permission and full
preflight/receipt/isolation checks remain mandatory.

### M1-06 offline network correction evidence checkpoint (D70)

Owner accepts D69 recovery and conditionally authorizes offline narrow network
hardening, explicitly requiring a stop if observations cannot support classification.
Reviewed actual retained evidence: nine named down links/flags/hardware types, but
only summary address/route findings, no independent link kinds/per-interface address
lists. ARPHRD 1 alone does not identify GRE TAP/ERSPAN; FIB data must not be promoted
into a complete assigned-address inventory or filled with safe defaults.

**No implementation or regression-test change**. Existing approved Python/filesystem
tools suffice for this assessment; no Docker/process, new tool/install/dependency,
private permission, SQL/provider/hosted access or resource operation. Documentation
format/diff and evidence/source review only. [D70 report](docs/verification/M1-06-stage-b2.md#offline-correction-assessment-stopped-on-evidence-gaps-d70)
records concrete gaps and separately approved sanitized link/address/route capture/
collector options; do not assume an image-bundled address utility exists. No broad
interface exception, guard weakening or ownership/auth change.

M1-06 In progress. Close evidence/collector gaps, implement/test strict network policy
and safe diagnostics, then separately authorize real verification/B2. No new passing
implementation evidence or Done/commit. D08's five findings and original deadline
unchanged; D69 cleanup success preserved.

### M1-06 startup diagnosis and receipt-bound recovery (D69)

Owner authorizes read-only diagnosis, exact-ID graceful stop after independent
checks and fresh cleanup-only permission for only D68 resources; no B2 retry or
implementation correction. Existing approved Docker/Python tools suffice.

Actual network file replay confirms `devices != [lo]` rejects nine extra down
interfaces, despite no nonloopback UP/address/route observation. Current structural,
receipt/nonce/image/timestamp/mount/capability/port, route and credential stat checks
pass. Startup and running cleanup share this predicate; original D68 inner trace
was not retained. [D69 report](docs/verification/M1-06-stage-b2.md#startup-network-attestation-diagnosis-and-receipt-bound-recovery-d69)
records exact evidence, dormant profile and proposed separately approved policy/
regression/diagnostic correction. No guard, source or authorization code changed.

One graceful stop succeeded; a temporary stdout assertion stopped its audit, then
independent exited/code-0 verification established success without retry. New private
20-minute cleanup-only authorization then enabled unchanged receipt-bound Recovery:
**exact container/volume removed, both absent, image preserved**. Receipt generation
9/both removed/original execution failure retained, cleanup permission consumed,
revoked B2 permission absent. Unrelated inventories/events unchanged apart from the
expected exact-container `none` disconnect. No SQL, provider/hosted access or B2 run.
M1-06 In progress; separate policy/diagnostic correction approval and future new B2
permission/preflight required. D08's five findings and original deadline unchanged.

### M1-06 durable guarded B2 execution and startup stop (D68)

Owner accepts D67 recovery implementation and authorizes one bounded B2 execution,
cached approved image, synthetic tests/two planned fresh builds and guarded cleanup.
Fresh local desktop-linux/expected daemon, exact cached amd64 image, source/migration
pins, no prior test resources, executable/helper/environment/capability/resource
checks and **322 security tests** passed. No download or new tool/dependency.

New private expiring execution permission and durable pre-creation ownership receipt
were used. First resource creation/initial attestation passed; `start` then failed
runtime attestation with IsolationError. Same-instance guarded cleanup under still
valid permission also failed attestation before stop/removal. Permission removed,
original failure and receipt retained, **one running no-network/no-host-port container
and its volume remain**. No retry/second build/SQL/bootstrap/migration/acceptance test.
PostgreSQL startup log reports 17.11; live SQL/pgvector verification unperformed.
[D68 report](docs/verification/M1-06-stage-b2.md#current-guarded-b2-attempt-stopped-during-startup-attestation-d68)
records exact IDs, receipt/modes/states, cleanup result and unresolved inner guard.

M1-06 **In progress**, not ready for acceptance. Separate diagnosis/exact-container
stop approval, then fresh receipt-bound cleanup-only permission required; none was
created. Future B2 needs another owner decision. No schema/guard workaround, source
hash/fingerprint/dependency change, hosted/provider access or commit. D08's five
findings and original November 19, 2026 or M1-17 deadline unchanged.

### M1-06 durable ownership and cleanup-only recovery (D67)

Owner accepts D66 cleanup and authorizes bounded offline harness recovery hardening
and tests only. No Docker contact/mutation, real authorization/credential creation,
SQL, dependency, hosted/provider request or schema change. Existing approved Python
stdlib/pytest/Node tools suffice; no new Skill/plugin/tool setup.

Private exclusive creation-intent receipts now precede disposable creation, pin
nonce/context/independently observed daemon/image/names/labels/isolation and original
permission scope/expiry, then atomically record actual inspected identities and
lifecycle/failure states. Fsync, checksums, canonical private files, inode checks and
exclusive locking protect crash evidence. New `M1-06-cleanup` permission is restricted
to the exact receipt/nonce/intent hash/recorded IDs/context/daemon/digest, at most one
hour, with no create/start/stop/pull/exec/SQL commands. Fresh stopped/isolation/consumer
checks precede nonforced exact removal; consumed permission, partial removal intent
and repeat/no-op checks support bounded recovery. Missing observed identities never
authorize adoption. Original errors survive recovery/journal errors.

[B1 D67 verification](docs/verification/M1-06-stage-b1.md#durable-ownership-and-cleanup-only-recovery-d67)
records files and receipt/authorization lifecycle. **Focused suite: 322 passed; full
Python regression: 675 passed in 200.41 s**; syntax, full formatting and diff checks
pass. Mock observations are not actual Docker/SQL evidence. Explicit
limits: no Docker/filesystem transaction, hard-kill revocation guarantee, global
Docker-administrator lock or hostile-same-UID defense. Real recovery/B2 still require
separate approval and fresh verification. M1-06 In progress; no real SQL/RLS evidence,
Done or commit. D08's five findings and original deadline unchanged.

### M1-06 explicit one-time orphan-resource cleanup (D66)

Owner accepts the missing original independent nonce receipt for only the named
D64 container/full ID and volume, then explicitly authorizes exceptional exact-resource
removal conditional on fresh checks. No standard runner authorization change or B2
resumption. Existing approved tools suffice; no dependency/tool/credential setup.

At 17:09 UTC October 21, repeated local desktop-linux/approved daemon ID, exact
resource/image/timestamp/label/nonce-hash, corrected guard, isolation and consumer
checks passed. Container removed by full immutable ID without force or automatic
volume removal; exact volume metadata rechecked unchanged with zero consumers before
nonforced named removal. **Both absent, approved pinned image retained**. Unrelated
inventories unchanged and bounded event window contains only expected removals.
No start/create/download/SQL/migration, revoked authorization reuse or guard change.
[D66 verification](docs/verification/M1-06-stage-b2.md#one-time-exact-resource-recovery-completed-d66)
records accepted attribution uncertainty, actual IDs/checks/actions and results.

Future protected creation-intent receipt, atomic created-identity recording and
separate short-lived cleanup-only authorization are documented, not implemented;
require separate approval. One-time recovery creates no general adoption permission.
M1-06 **In progress**, not final acceptance. New B2 authorization/fresh preflight and
real migration/RLS/constraint/rollback/two-rebuild results remain required. D08's
five findings and original November 19, 2026 or M1-17 deadline unchanged.

### M1-06 capability normalization and conditional cleanup review (D65)

Owner authorizes targeted offline capability spelling correction/security tests,
exact-resource read-only Docker inspection and cleanup only if the existing guarded
mechanism supports fresh cleanup-only permission and independent ownership proof.
No B2 retry, pull, start, SQL or migration. Existing approved tools suffice.

Docker inspect `.HostConfig.CapAdd` returns Linux `CAP_` names. New strict
normalization accepts only the original five exact capabilities in unprefixed or
single uppercase `CAP_` spelling, rejects duplicate semantic entries, malformed,
unknown/excessive names and nonlist/nonstring data. Complete-set and all other
security/ownership checks remain. Focused offline runner/storage suite: **255 passed**;
full Python regression: **608 passed in 144.25 s**.

Read-only local exact-ID inspection confirms the stopped/never-started D64 container,
matching volume labels/nonce, approved cached image, unchanged recorded host fields,
no unexpected mounts or consumers, and corrected structural guard success. Prior
private audit has no independent saved nonce. **No cleanup performed**: authorization
requires full B2 operations and no cross-run owned-resource adoption exists. No new
permission created, revoked file reused or direct removal attempted. Exact resource
IDs and proposed separately approved cleanup-only recovery requirements are in
[D65 verification](docs/verification/M1-06-stage-b2.md#capability-normalization-and-conditional-cleanup-review-d65).
M1-06 remains In progress; no real SQL/RLS/rollback/rebuild results or final acceptance.
D08's five development-only findings and November 19, 2026 or M1-17 deadline unchanged.

### M1-06 reauthorized B2 pull and guarded stop (D64)

Owner accepted D63's helper fix and authorized one new exact-digest pull followed
by guarded synthetic B2 only while all checks pass. Personal/free Docker Desktop
acknowledgment remains true; owner explicitly accepts documented incomplete image
vulnerability analysis for this bounded environment. Existing approved tools suffice;
no new dependency, installation or architecture exception. Fresh private expiring
permission was created, validated and removed on failure; old revoked permission
was not reused.

The single approved amd64 image pull **succeeded**. Fresh local Desktop 4.92.0 /
CLI/Engine 29.8.0 / desktop-linux, executable/helper and exact-image preflight
passed. First stopped container/volume creation then hit `IsolationError`: Docker
reports added capabilities as `CAP_CHOWN` etc., while the unchanged guard expects
unprefixed names. **Zero startup, bootstrap, SQL statements, migrations or real
constraint/RLS/rollback/rebuild tests**. No guard/runner/migration correction or
retry during execution. Cleanup re-attestation failed; one stopped container and
one volume remain untouched. Exact IDs and evidence are in the
[B2 execution report](docs/verification/M1-06-stage-b2.md#current-reauthorized-attempt-pull-succeeded-isolation-guard-stopped-execution-d64).

**M1-06 remains In progress, not ready for final acceptance.** Separate owner
authorization is needed for targeted capability compatibility hardening, verified
cleanup and any later execution attempt. Full image vulnerability analysis and
hosted Supabase parity remain unverified. D08's five development-only findings and
November 19, 2026 or M1-17 deadline remain unchanged. No commit or deployment.

### M1-06 bounded local pull diagnosis and offline correction (D63)

October 21, 2026: owner authorizes local read-only config/executable diagnosis,
minimal correction only for an established defect, offline tests and docs.
**No further pull or B2 execution authorized; revoked file stays revoked.**
Structural config selects desktop credential store without registry overrides;
existing executable helper is outside the original fixed child PATH. Interactive
and guarded config/executable selection match. Installed CLI static call/error
flow confirms helper resolution precedes pull. Original stderr/network trace is
unavailable; no historical raw error invented. See [B2 diagnosis/evidence](docs/verification/M1-06-stage-b2.md).

Minimal correction adds only the reviewed Docker.app Resources/bin to the fixed
child PATH and validates exact executable/helper files/permissions. No shell,
arbitrary PATH/config inheritance, helper invocation, credential-store change or
new tool. Offline synthetic regression verifies discovery and fail-closed paths;
all original authorization/digest/context/isolation/ownership/SQL controls stay.
Read-only exact-digest cache query confirms image absent. No download, lifecycle
or SQL retry occurred. A new explicit B2 decision/private file is required to
validate the corrected prerequisite. **M1-06 In progress**, not final acceptance.
D08's five findings and original November 19, 2026 or M1-17 deadline unchanged.

### M1-06 owner Docker license acknowledgment and B2 attempt (D62)

October 21, 2026: owner confirms individual personal-portfolio use on their own Mac,
not on behalf of an employer/organization, and eligibility for the free Docker
Desktop license. Explicitly instructs setting `docker_desktop_license_confirmed:
true` through the existing private B2 gate and resuming without expiry/guard bypass.
Initial four-hour private authorization validated; none existed before this owner
acknowledgment. Same local daemon/resources and reviewed B1 hashes reverified.

One exact digest-pinned pull through the existing fixed process boundary returned
exit 1 immediately. Stop condition honored: no retry, image substitution, guard
relaxation, resource creation, SQL or database test. Read-only checks confirm daemon
reachable, approved image not verifiable locally, zero containers/volumes. Native
pull failure reason is unconfirmed; bundled credential helper is outside the
fixed PATH, a possible compatibility gap only. No helper/account/credential-store
access or code/config correction attempted. Private approval file revoked/removed
while still unexpired; unrelated resources/cache untouched.

[Stage B2 evidence](docs/verification/M1-06-stage-b2.md) records actual zero migration,
constraint/RLS/rollback/rebuild execution, sanitized failure and remaining work.
**M1-06 remains In progress, not ready for acceptance.** Download diagnostics and
all real DB evidence remain pending. D08/deadline and all protected files unchanged.

### M1-06 Stage B2 local verification authorization (D61)

October 21, 2026: owner accepts completed B1 and explicitly authorizes local B2
inspection, exact pinned image download, fresh disposable resources, synthetic
credentials/bootstrap, migrations, real restricted-login SQL/RLS/failure tests,
two fresh builds and independently verified owned cleanup. **M1-06 remains In
progress pending final owner technical review.** No hosted Supabase, production
DB, real corpus/provider, dependency install, Docker auto-start, downstream work,
commit or deployment is authorized. If daemon is unreachable, owner starts it.

[Stage B2 report](docs/verification/M1-06-stage-b2.md) records actual preflight,
official metadata/provenance/advisory review, execution status and limitations.
Docker is already reachable locally, Desktop 4.92.0 / Engine 29.8.0, Linux/amd64,
12 CPUs/~7.75 GiB VM RAM, ~148 GiB host free disk. Reviewed implementation and
both migration hashes match B1; all fourteen initial pending paths belong to
M1-06. Whole-image vulnerability analysis is unavailable, not a clean-image claim.
Initial license confirmation wait was resolved by D62; see its failed download
attempt and stop record. No resource/SQL operation was performed. No D08 scope/finding/deadline change.

### M1-06 Stage B1 harness preparation (D60)

October 21, 2026: owner accepts offline hardening and authorizes **B1 preparation
only**: an offline-testable guarded runner, bootstrap, actual SQL/security test
definitions, regression verification and documentation. **M1-06 remains In
progress. B2 execution remains unauthorized.** No Docker/DB contact, activation,
download, software install, hosted service, real corpus/provider, publication or
later task is authorized. Existing approved Python stdlib/pytest and Node tools
suffice; no new dependency, driver, Skill or connector.

Accepted planning candidate: official `pgvector/pgvector:0.8.7-pg17-bookworm`,
Linux/amd64 manifest
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`,
PG 17.11 / vector 0.8.7, context `desktop-linux`. This is not image security
clearance or complete Supabase parity. Supabase PostgreSQL architecture remains.
The prepared runner requires an external private expiring B2 approval file,
independently inspects fresh owned resource IDs/effective state and uses container
loopback with **network none/no published host ports**. No Supabase CLI, arbitrary
SQL/shell/config target, remote fallback or adoption of existing resources.

[Stage B1 report](docs/verification/M1-06-stage-b1.md) records exact files, bootstrap
role/grant requirements, real SQL definitions, offline evidence and remaining
image/Docker/Supabase limitations. Static/fake-transport tests establish no real
SQL/RLS behavior. Separate B2 approval must cover integrity/security review,
Desktop activation if needed, pinned download, owned lifecycle/credentials,
bootstrap/migrations/restricted-role synthetic tests/rebuilds and exact cleanup.
D08's five findings and November 19, 2026 or M1-17 deadline are unchanged.

### M1-06 Stage A acceptance and H5 offline corrections (D59)

October 21, 2026: owner accepts Stage A offline completion and the conversational
H5/security findings, authorizing only targeted SQL/provenance/group-shape and
cast-safety corrections, offline isolation hardening, official patch-version
research, tests and documentation. **M1-06 remains In progress.** No Stage B
installation, Docker access/activation, database connection/SQL, hosted service,
new dependency, publication or implementation of downstream tasks is authorized.

Existing approved Python/Node tools suffice. No new Skill/plugin/connector is
needed. [H5 hardening and readiness](docs/verification/M1-06-h5-readiness.md)
records corrections, actual checks, preserved prior Docker evidence, CLI checksum,
registry digests and approval boundaries. The CLI 2.121.0 pinned image and newer
Supabase PostgreSQL 17.11.0.006 source still use pgvector 0.8.2; no supported
patched pairing was established. Official pgvector 0.8.7 / PostgreSQL 17.11 amd64
image is a bounded alternative A candidate for separate owner approval, not a
supported CLI replacement. Default is postponed startup; no older-version waiver.
The execution gate denies even caller-supplied matching attestations until an
independent Stage B runner is implemented and verified. Static/fixture tests do
not establish PostgreSQL constraint/RLS enforcement. D08's exact five findings,
scope and November 19, 2026 or M1-17 deadline remain unchanged.

### M1-06 Stage A authorization and tooling checkpoint (D58)

October 21, 2026: explicit owner authorization covers offline storage design,
versioned SQL migrations, synthetic fixtures, isolation safeguards, setup guidance
and verification only. **M1-06 In progress.** The preceding read-only technical
assessment was reviewed and accepted in the owner's authorization message; it
exists in the conversation, not as a separately committed repository report.

Reused the applicable specification/plan, M0-10/M1-04/M1-05 acceptance evidence,
source/chunk/group/embedding contracts and current tool inventory. Existing
approved T07/T08 Python/Node tools suffice for Stage A; no Skill/MCP activation,
dependency, package download or external account connection is needed. T09 remains
a Stage B recommendation, not setup permission. No database client/SQL parser is
available on PATH. Static text checks do not prove PostgreSQL syntax or RLS.

The [database guide](docs/database-setup.md) records the read-only H5 proposal:
project-scoped pinned Supabase CLI with existing Docker if compatible, reviewed
image digests/extension versions and synthetic data only. CLI 2.121.0, PostgreSQL
17.11 and pgvector 0.8.7 remain candidates; exact CLI checksum and full image
closure were unverified at this initial checkpoint; D59 records subsequent findings.
Explicit owner approval is required before installation,
Docker daemon inspection/activation, image download, local credentials/roles/DB,
SQL execution or external connection. No such action is performed in Stage A.

[Stage A verification](docs/verification/M1-06-stage-a.md) records actual offline
results and deferred real-DB requirements. Protected content/contracts/hashes and
D08's five development-only findings, scope and November 19, 2026 / M1-17 deadline
remain unchanged. No other task or release checklist is completed; no staging,
commit, push, CI, deployment, live embeddings or account changes.

### M1-05 explicit final owner approval and completion (D57)

October 21, 2026: the owner explicitly approves Stage D and authorizes final
M1-05 completion subject to mandatory acceptance verification. Fresh review and
offline gates pass: **M1-05 Done.** D54, D55 and D56 remain historical decisions.
No additional provider request is authorized or performed in finalization.

Fresh verification: 353 full pytest (175.29 s), 104 focused embedding pytest
(42.15 s), 479 Vitest / 16 files (88.27 s), schemas/cross-runtime fixtures,
normalization/chunk/group regressions, source/translation validators, typecheck,
lint/format, Python syntax/indentation, offline lock/dependency consistency,
actual-key scan and protected-input/whitespace checks pass. Existing approved
T07/T08 tools suffice; no new setup, dependency, service or exception. All 16
pre-finalization pending files belong to M1-05; the consolidated report makes 17.
Only five documentation files change during this finalization.

Accepted historical D56 evidence, not rerun: HTTP 200/200; 2 document and 1 query
vectors, 1024 finite float dimensions with correct mapping/model; 16/6 reported
tokens, 600/511 ms adapter latency, 2 requests without retry/substitution. Estimated
cost US$0.00000264 at the documented rate; actual charge/credits/account-wide
privacy settings remain unverified. No real corpus transmission or DB publication.

Computed embedding fingerprint remains
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
Canonical content/translation/manifest, original knowledge contracts/code, source/
group/input hashes and D08's exact five-finding scope/deadline remain unchanged.
[Consolidated acceptance](docs/verification/M1-05.md) maps all mandatory criteria,
commands, limitations, complete inventory and downstream prerequisites. Other
task statuses and MVP/V1 checklists remain unchanged. No staging/commit/push,
deployment or next task. Ready for a separate M1-05 commit; none created here.

### M1-05 authorized minimal live Stage D smoke (D56)

October 21, 2026: the owner explicitly authorizes only the runbook's two synthetic
Voyage contextualized requests and accepts current account data-processing settings
for those texts. Limits: model/endpoint fixed, <=128 local tokens, <=20 seconds per
request, <=2 attempts, no retries/fallback, US$0.01 expected-usage spending ceiling.
No real corpus, account changes, database/indexing/publication or later work.

Existing approved standard-library transport and bounded local `.env` loader used;
no dependency/setup change. The guarded command was executed once at 11:22:02 UTC.
Both requests returned HTTP 200; document 2 vectors, query 1, all validated at
1024 finite float dimensions with correct indexed mapping and expected model.
Shared fingerprint remains
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
Observed usage: 16 document + 6 query = 22 provider tokens (23 local). Adapter
latency: 600 ms / 511 ms. Estimated paid-rate charge US$0.00000264 at freshly
confirmed US$0.12/million; actual invoice/credit/privacy settings not inspected.
No raw vectors, keys, headers or provider bodies retained in Git evidence.

[Stage D report](docs/verification/M1-05-stage-d.md) records exact bounds/results,
counting difference, limitations and preservation checks. Live smoke passed;
**M1-05 remains In progress pending final owner acceptance**, as explicitly
requested. This authorization is consumed; no further request/retry is implied.
Protected code/contracts/content, D08/five findings/deadline, other task states and
release checklists remain unchanged. No staging, commit, push or deployment.

### M1-05 H4 local configuration cleanup (D55)

October 21, 2026: the owner confirms an existing Voyage account and local ignored `.env` containing
`VOYAGE_API_KEY`; no key is requested again. Authorized cleanup removes the unused
active `EMBEDDING_FINGERPRINT` example setting and documents automatic derivation.
Repository search confirms no current implementation/contract/test consumes that
environment variable. The specification's future runtime/release-pinning setting
is preserved; no implemented compatibility guard is removed.

The existing guarded command previously read process environment only. The H4
runbook now provides a narrow standard-library `.env` reader for its documented
presence check and future smoke: only the named key, bounded input, no shell
execution/interpolation, no logs, no authorization flag loaded from the file.
It reads the existing credential without retyping or modifying the local file.
Account/model authentication, quotas, billing and privacy settings remain
unverified. **M1-05 In progress; Stage D execution remains unauthorized.**

Offline verification: existing local key presence/basic syntax passes without value
output; 13 synthetic dotenv parsing cases and the authorization guard pass;
21 focused existing tests pass. Derived fingerprint is unchanged and the proposed
two-request payload still totals 23 local tokens. Protected files, formatting and
whitespace checks pass. No live authentication or provider request occurs.

Existing T07/T08 tools suffice; no Skill, connection, dependency, download or live
transport activation. See [H4 cleanup evidence](docs/verification/M1-05-h4-readiness.md#configuration-cleanup-checkpoint-d55).
Approved provider implementation/contracts, fingerprint, content, M1-04 identities,
D08's exact scope/five findings/deadline, other tasks and release checklists remain
unchanged. No external requests, indexing, database work, staging, commit or deploy.

### M1-05 offline acceptance and H4/Stage D preparation (D54)

October 21, 2026: the owner explicitly approves completed M1-05 Stages A–C and
reported deterministic evidence (104 focused / 353 full pytest; 479 Vitest),
including the 33-chunk/25-group integration and shared fingerprint
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
**M1-05 remains In progress.** This accepts offline work, not live access or Done.

Authorized scope now: Stage D preparation and read-only H4 readiness assessment,
public official documentation research and secure owner setup instructions only.
No inference requests (including free-tier/synthetic), key transmission, account
creation, payment/privacy/billing changes, installations/downloads, indexing,
external activation or later work is authorized. A separate explicit owner decision
is required before the first Voyage POST. Existing T07/T08/T10 tooling suffices;
no new setup or permission is proposed. Code/contracts/dependencies, content,
M1-04 identities, approved fingerprint and D08/deadline remain unchanged.

[H4 readiness and prepared smoke](docs/verification/M1-05-h4-readiness.md) records
current official requirements, 23-token local preflight, credential-presence-only
check, unresolved account/privacy/billing facts and a guarded two-request proposal.
No model entitlement, credits, actual account privacy or live smoke result is
claimed. This checkpoint changes documentation only; earlier test evidence is
accepted/reused, not represented as newly executed.

### M1-05 offline Stages A–C authorization and tooling checkpoint (D53)

October 21, 2026: the owner explicitly authorized deterministic offline M1-05
Stages A, B and C using a framework-independent Python contract, existing standard
library Voyage REST transport, contextual document/query modes and 1024D vectors.
Stage D, real provider access, new dependencies/downloads, external setup, paid
requests, indexing, database publication and later tasks remain unauthorized.
**M1-05 In progress; no Done or release-acceptance claim.**

Reused the completed read-only assessment in the owner conversation, applicable
specification/plan, M0-10/M1-04 reports and installed code/tests. Existing approved
T07/T08 tools suffice; T10 maps to the narrow direct REST implementation. No new
Skill/plugin/MCP/dependency is required or activated. The prior assessment's
standard-library recommendation is approved by this instruction; Voyage SDK and
LangChain wrapper remain uninstalled/unneeded for this task. Exact existing pins,
M1-04 identities, protected content, D08 and its deadline remain unchanged.

Implementation, commands, outcomes and pending Stage D decisions are recorded in
[the Stages A–C report](docs/verification/M1-05-stages-a-c.md). No live access or
provider verification is inferred from successful synthetic tests.

Offline verification passes: 104 focused / 353 full pytest cases, 479 Vitest cases,
shared fingerprint fixtures, content/translation validators, types/lint/format,
locked environment checks and protected-input comparisons. Current source artifact
remains 33 chunks / 25 groups with unchanged normalization/chunk hashes. Stage D
account/usage/privacy evidence remains pending; M1-05 stays In progress.

### M1-03 final owner acceptance and completion (D52)

October 20, 2026: the owner explicitly approves Stage B and authorizes final task
completion provided mandatory acceptance remains satisfied. Final review passes;
**M1-03 is Done.** This supersedes the earlier pending states under D50/D51.

Every original changed/untracked file was reviewed: all 34 belong to M1-03, with no
unrelated implementation, secrets, binary evidence, tracked generated artifacts,
dependency change or approved-content/translation change. Fresh read-only PDF and
final-build gates, 30 focused delivery tests, 19 production HTTP checks and 17-document
CSP verification pass. Stage B's 478 Vitest / 249 pytest, 7 browser / 144 production
CSP / 21 print-route results and security audits are retained historical evidence,
not rerun full-suite/browser/audit claims. PDF/manifest identities/bytes/mtimes,
print-template 4, PDF-B01 correction and exact D08/deadline remain unchanged.

Finalization changes only plan/README/stage-report documentation and adds
[final acceptance](docs/verification/M1-03.md), including complete inventory and
operator instructions. Linux CI/hosted CDN and integrated release acceptance remain
pending in their existing tasks. Unrelated task states and release checklists are
preserved. No staging, commit, push, deployment, regeneration or later-task work.

### M1-03 Stage B authorization and tooling checkpoint (D51)

October 20, 2026: the owner approves Stage A and explicitly authorizes Stage B:
manifest-backed ordinary-CV downloads, explicit preparation/final build separation,
mandatory final verification, exact asset caching and HTTP/browser/accessibility
regression checks. **M1-03 remains In progress pending final owner acceptance.**
No homepage downloads, content/translation/template/contract changes, dependencies,
browser downloads, external services/accounts, CI, deployment or Git publication.

Existing approved T07/T08/T14/T15 tools suffice. Reused the accepted assessment,
project React guidance and installed Next.js 16.4.2 bundled docs; refreshed official
Next.js header/distDir and Playwright Download documentation. Existing pinned
Playwright Core/Chromium and Python/pypdf are reused within approved scope; no setup.
See [Stage B verification](docs/verification/M1-03-stage-b.md) for actual results,
implementation details and limitations. Preserve D08's exact decision and deadline.

### M1-03 Stage A authorization and tooling checkpoint (D50)

October 20, 2026: the owner explicitly accepts the completed read-only technical
assessment and authorizes Stage A only: standalone `pdf:verify`, shared current
input/evidence extraction, focused tests and verification evidence. **M1-03 is
In progress.** Stage B requires separate owner authorization; no download UI,
cache headers, build hooks/bypasses, CI, deployment or dependency changes.

Existing approved T07/T08 tools suffice: pinned Node 22.23.3/npm 10.9.9,
Vitest 5.0.5, Zod 4.6.7 and the existing Python 3.14.5/pypdf 6.21.1 inspector.
Reuse the accepted assessment's official-source/license/privacy/cost findings and
current local verification; no installation, browser download, service, plugin or
account activation. No browser launch is needed. Preserve M1-02 contracts,
template 4, PDF-B01 correction, D08 and its deadline, and all release checklists.
See [Stage A verification](docs/verification/M1-03-stage-a.md) for actual results
and remaining Stage B preparation-build/final-build dependency-cycle requirements.

### M1-02 final owner acceptance and completion (D49)

October 20, 2026: the owner explicitly approves all three actual automatically
generated PDFs after comparison with the accepted M1-01 Chrome exports, including
three A4 pages, matching boundaries, near-identical typography/spacing/blue accents,
complete Help Lightning on page 2 and skills/education/languages on page 3. The
owner accepts PDF-B01's resolution and authorizes completion after the final
technical gate. **M1-02 is Done.** No further visual review is required unless
content/layout changes.

The gate passes: Stage B records 63 focused / 397 full Vitest / 249 pytest cases,
real forced rendering, bounded readiness/cancellation and owned-process cleanup,
failure-safe manifest-last publication and public-only three-locale verification.
Finalization freshly validates/reuses all three current artifacts without rendering,
independently checks all nine A4 pages and byte hashes, verifies 17 CSP documents,
and confirms a zero-finding production audit. Full audit retains only D08's five
existing development findings; D08 and its original deadline/triggers are unchanged.
All published identities, artifact bytes and manifest remain unchanged at template 4.

Accepted non-blocking limitations: Linux/future CI unverified; older PID 47069 lacks
conclusive ownership and remains untouched; Chromium publisher-signature verification
is unavailable despite documented official-source and archive integrity evidence;
PDF date metadata need not be byte-reproducible. No additional security exception
or tooling approval is introduced. [Final acceptance report](docs/verification/M1-02.md)
records artifacts, exact evidence and scope. Earlier D46–D48 pending/blocked states
are historical. M1-03, unrelated task states and release checklists remain unchanged.
No staging, commit, push, CI configuration, deployment or later-task implementation.

### M1-02 PDF-B01 corrective authorization and verification (D48)

October 20, 2026: the owner authorizes narrowly scoped readiness timeout and native
browser-cleanup investigation/correction, without new tooling, content/layout,
contract, template/browser version or unrelated changes. **M1-02 remains In progress.**

PDF-B01 is technically resolved: explicit 15s font/layout deadline, failed-face
checks, bounded render/context work and supported owned-browser process cleanup.
A temporary loopback-only Playwright control endpoint supplies an owning process
handle; no existing/user process is attached to or killed. Older PID 47069 lacks
sufficient invocation attribution and is preserved. Exact pinned tooling is reused;
no installation, download or architecture expansion beyond local lifecycle control.

Real immediate/delayed/failed/pending/closed-page probes pass; actual render timeout
reaches context/browser/server cleanup. Owned native process exit is confirmed.
`pdf:generate -- --verify-render` renders/inspects all three real three-page A4 PDFs
without replacing existing immutable files. Normal reuse passes. Names, input hashes,
manifest and original artifact integrity remain unchanged; a separate rerender
comparison proves date-metadata-only byte differences. 397 Vitest / 249 pytest,
validators/types/lint/build, 17 CSP documents, 144 production CSP / 21 print HTTP
cases pass. Production audit clean; full audit retains only D08's original five
findings; exact Python/Playwright OSV checks report none. See [current Stage B evidence](docs/verification/M1-02-stage-b.md).

D08/deadline and release/task states are unchanged. Visual review, Linux verification
and final owner acceptance remain pending. No M1-03, staging, commit, push or deploy.

### M1-02 Stage B authorization and blocked technical verification (D47)

October 20, 2026: the owner authorizes Stage B technical verification, focused
regression testing and owner-facing artifacts, without new dependencies, browser
downloads, redesign, M1-03 or publication. Final owner acceptance remains required.
**M1-02 stays In progress, not Done.**

Fresh current-artifact reuse, strict PDF/integrity/contact checks and extracted
heading-page locations pass for the three three-page A4 files. A real Chromium
synthetic unresolved-font probe reproduces **PDF-B01**: `assertPrintPage` still
awaits font readiness after 16566ms despite a 15000ms page default timeout. The
unbounded evaluation prevents the generator reaching its cleanup path while pending.
The external test watchdog closed the page/context/browser; no fix was made.
An older project-local browser process also remains visible; attribution and
native-process cleanup certification are pending. See [Stage B report](docs/verification/M1-02-stage-b.md).

Per the owner's instruction to stop on a blocker, remaining full tests, audits,
fresh rendering and visual review are not claimed complete. Current PDFs are
preserved for owner review. D08, its deadline, task/release checklists, approved
content/translations/template 4 and dependencies remain unchanged. No staging,
commit, push or deployment. Await owner direction for the bounded corrective work.

### M1-02 Stage A authorization and tooling checkpoint (D46)

October 20, 2026: the owner explicitly authorizes M1-02 Stage A using the existing
three print routes, template version 4, controlled offline production rendering,
four-field canonical input fingerprints and atomic manifest-last publication.
**M1-02 is In progress, not Done.** Stage B and explicit final owner approval remain
required. M1-03, CI configuration, deployment, content/translation changes and Git
publication are excluded.

Approved project-local tools: exact development-only `playwright-core@1.64.1`,
Chromium 156.0.8078.4 / revision 1248 (full unified headless, `--no-shell`), and
`pypdf==6.21.1` through uv as a development dependency. FFmpeg revision 1013 is
conditionally approved only as the standard installer companion after provenance,
license and artifact review. No OS packages, other browsers/frameworks, external
accounts or paid services. The preceding conversation assessment is the approved
architecture/tooling proposal. Setup gates and actual outcomes are recorded in
[Stage A verification](docs/verification/M1-02-stage-a.md).

Setup and Stage A verification completed with the exact approved additions only:
Playwright Core 1.64.1, project-local Chromium 156.0.8078.4 / 1248 and standard
FFmpeg 1013 companion (reviewed LGPL-2.1 notice), development-only pypdf 6.21.1.
Published three three-page A4 artifacts with matching full input hashes/manifest;
repeat reuse preserves bytes and mtimes. 379 Vitest tests, 249 pytest tests,
validators/types/lint/build, 17-document CSP verification, 144 production CSP HTTP
checks and 21 print HTTP checks pass. Production npm audit clean; full audit only
D08's existing five entries; 35 locked Python registry packages have no OSV findings.
No visual equivalence, Linux execution, Stage B or completion approval is claimed.

Reused T08/T14/T15 and existing Node/Python tooling; no new Skill or MCP connection.
D08's exact five development findings, scope/restrictions and November 19, 2026 /
M1-17 deadline remain unchanged. Unrelated tasks and release checklists remain pending.

### M1-01 final owner visual/technical acceptance and completion (D45)

October 20, 2026: the owner explicitly approves final M1-01 design and pagination
following manual review of all three A4 exports, including corrected English:
Italian three pages, Portuguese three pages, English three pages. Complete English
Help Lightning now occupies page 2. Owner accepts single-column A4, 15 mm margins,
#1F4E79 accents, readable complete approved facts, boundaries and no visible
clipping/overlap; no further visual change requested. Fresh scoped checks pass.
**M1-01 is Done.** Final print-template version is 4; its documented bump policy
remains in force. This completes the task, not MVP/V1 release acceptance.

Fresh results: all content/translation validators, 334 Vitest tests, TypeScript,
lint/format/build/whitespace, 21 print-route checks, 17 CSP documents and 144
production CSP checks pass. Production audit clean; full audit exits 1 with only
D08's same five high development entries and exact chain/advisory. D08 scope and
November 19, 2026 / M1-17 deadline are unchanged; no new waiver or dependency change.
The existing approved assessment/tools suffice; no new setup or activation.

[Final verification](docs/verification/M1-01.md) distinguishes fresh automated
results from owner-provided native visual evidence. Browser inventory/CDP remains
unavailable; automated viewport/theme/no-JS/client-navigation shell restoration
was not rerun and remains a documented non-blocking verification limitation. No
application, layout, content, translation, contract, dependency, specification or
security-policy edit was made during finalization. Unrelated task statuses and
release checklists remain unchanged. No PDF generation, M1-02/M1-03, staging,
commit, push or deployment. Earlier D40–D44 entries are historical checkpoints.

### M1-01 final English pagination adjustment (D44)

October 20, 2026: the owner reports reviewing all three template-3 A4 exports and
visually approves Italian/Portuguese, with one remaining English Help Lightning
pagination adjustment. Authorizes a semantic locale-independent preference to
keep employment entries together when they fit one page, while oversized entries
may split. Reuse existing approved tools/T14/T15 guidance; no new setup.

Changed only the dedicated employment `break-inside` preference to `avoid-page`,
retaining template-3 opening-content and skills safeguards. Template version is 4.
No forced company/locale/page-number breaks, text compression or content changes.
Other locales should retain breaks where jobs already occupy one page; split
entries may move, so unchanged native pagination is not claimed without review.
Browser inventory/CDP remains unavailable. [Stage B evidence](docs/verification/M1-01-stage-b.md)
records results and review URLs. **M1-01 remains In progress pending final revised
English visual approval.** Prior Italian/Portuguese approval applies to reviewed
template 3. D08/deadline, CSP, dependencies and unrelated task/release states remain
unchanged. No PDFs, M1-02, staging, commit, push or deployment.

### M1-01 final pagination refinement authorization (D43)

October 20, 2026: the owner reports reviewing the Italian template-2 Chrome A4
export, approving the visual direction in principle and requesting two bounded
pagination fixes: connect each employment opening to a meaningful first
responsibility and prefer keeping the full skills section together. Reuse the
approved existing tooling assessment and T14/T15 guidance; no new setup is needed.

Added locale-independent break controls for the employment introduction and first
list item, preserving naturally splittable job entries, and a soft section-wide
skills break-avoidance rule. No markup, professional content, typography, palette,
margins or ordinary-page appearance changed. Template version advances to 3.
[Stage B report](docs/verification/M1-01-stage-b.md) records exact rules, fresh
verification and owner-operated review. Browser inventory/CDP remains unavailable;
revised native page counts and visual acceptance are pending. **M1-01 remains
In progress pending explicit final owner approval.** D08, CSP, dependencies,
approved facts/translations and unrelated task/release states remain unchanged.
No PDF generation, M1-02, staging, commit, push or deployment.

### M1-01 owner-reviewed print refinements (D42)

October 20, 2026: the owner reports reviewing an actual three-page Italian A4
Chrome export and authorizes restrained #1F4E79 heading accents, improved employment
fragmentation/page fill and removal of the isolated page-three divider. This is
owner-reported visual evidence, not an agent-inspected PDF. Complete facts,
readable typography, single-column A4 and 15 mm margins remain mandatory; no
forced two-page target or redesign is authorized. Existing approved tooling and
T14/T15 guidance suffice; no new installation, connection or activation.

Implemented dedicated-print heading tokens/rules, natural employment splitting
with heading/opening-content safeguards, and removal of decorative section/job
borders only in the dedicated print view. Template version advances from 1 to 2;
checks follow that identity. See [Stage B refinement evidence](docs/verification/M1-01-stage-b.md)
for fresh results and remaining native review. Browser inventory/CDP remains
unavailable; no new visual/page-count claim is made. **M1-01 remains In progress
pending explicit final owner visual approval.** D08, dependencies, approved
content/translations, CSP policy and unrelated task/release states are unchanged.
No PDFs, later-task implementation, staging, commit, push or deployment.

### M1-01 Stage B authorization and browser-access checkpoint (D41)

October 20, 2026: the owner explicitly authorizes Stage B visual verification and
only necessary layout corrections, preserving complete approved content, existing
margins/design/security and the print-template version policy. **M1-01 remains
In progress; explicit final owner visual and technical approval is still required.**

Reused the approved Stage A tooling assessment and existing tools without new
installation, connection or activation. Fresh browser inventory exposes no apps
or browser surfaces; existing CDP ports 9239/9237/9222 refuse connections. The
local production preview is available. Browser smoke exits before output because
no existing session is reachable; native preview, computed layout/overflow,
accents and client-navigation appearance remain unverified. No layout correction
is justified by current visual evidence; implementation and template version 1
remain unchanged. [Stage B report](docs/verification/M1-01-stage-b.md) records
fresh regression results and exact owner-operated review URLs/settings. Await
owner review results or screenshots before requesting final task acceptance.
D08's five findings, restrictions and November 19, 2026 / M1-17 deadline, unrelated
tasks and release checklists are unchanged. No new tooling, fonts, PDFs, later
implementation, staging, commit, push or deployment.

### M1-01 Stage A implementation authorization (D40)

October 20, 2026: the owner explicitly authorizes M1-01 Stage A using the reviewed
assessment: shared server-rendered CV components, all three approved locales,
single-column A4 portrait (210 × 297 mm), existing 15 mm margins/system fonts,
complete unchanged facts, visible approved LinkedIn URL, light appearance independent
of preferences, isolated print CSS, template version 1 and a bounded CSP inventory
update. **M1-01 is In progress; not Done.** Stage B and explicit final owner visual
approval remain required. No M1-02/M1-03, PDF generation/download, deployment,
dependency installation, external fonts, staging, commit or push is authorized.

The pre-implementation assessment and current checkpoint reuse approved T08/T14/T15,
existing Node/npm validators/types/lint/build and installed Chrome tooling. T14
server caching/serialization/analyzable paths and Next 16.4.2 bundled CSS/font/metadata
guidance apply. No new tool, connection, credential, privilege, cost or setup is
needed. Deferred tooling remains inactive. See [Stage A verification](docs/verification/M1-01-stage-a.md)
for current outcomes and browser-access limitations. D08's five development findings,
accepted chain/restrictions and November 19, 2026 or M1-17 deadline remain unchanged.
All unrelated task and release-checklist states are preserved.

### M1-04 explicit final technical approval and completion (D39)

October 20, 2026: the owner explicitly approves the final M1-04 implementation
and B01 correction, subject to confirming mandatory acceptance checks. Fresh
verification passes: 249 pytest (all 11 B01 cases), 323 Vitest, locked environment,
real deterministic offline output, exact tokenizer integrity/counting, normalization
regression, schemas/canonicalization/group invalidation, 99 citation anchors,
content/translation validators, type/lint/format/build/CSP and whitespace checks.
Approved output remains 33 chunks / 25 groups, tokens 38 / 194 / 285
(minimum/median/maximum). Approval is effective; **M1-04 is Done**. B01 is closed.

Existing approved tools and prior assessments suffice; no new tool, dependency or
artifact is added. D08 retains its five existing development findings and original
deadline; production audit remains clean, no new Python advisory is reported.
Exhaustive fallback performance remains non-blocking for the bounded offline task.
See [final verification](docs/verification/M1-04.md) for exact evidence and remaining
limitations. Only completion/operator documentation changes. Unrelated task and
release/checklist statuses remain unchanged. No staging, commit, push, deployment,
embeddings or M1-05 work. D34–D38 below retain historical checkpoint states.

### M1-04 bounded B01 correction and verification (D38)

October 20, 2026: the owner explicitly authorizes correcting fallback splitting
only, preserving the preferred 350–600 target and hard 800 maximum, exact tokenizer,
Unicode/text coverage, attribution, existing contracts and hashing formulas.
Existing approved T07/T08 tooling and prior assessments suffice; no new Skill,
plugin, MCP, dependency, artifact or external service is installed/activated.

The fallback now checks all safe candidate boundaries without assuming monotonic
counts and retains a valid hard-limit candidate when no preferred-size fragment
fits. B01 fails against the old code and passes after correction; 11 new cases,
249 pytest and 323 Vitest tests pass. Current approved output remains 33 chunks /
25 groups, tokens 38 / 194 / 285 (minimum/median/maximum). All named validators,
canonicalization/hash/citation checks, type/lint/format/build/CSP and applicable
security checks pass except the unchanged five D08 full-audit findings. See
[correction verification](docs/verification/M1-04.md). **M1-04 remains In progress
pending explicit final approval of the B01 resolution.** D08/deadline, protected
content and unrelated statuses/checklists remain unchanged. No staging, commit,
push, deployment, embeddings or M1-05 work. D37 below is historical evidence.

### M1-04 Stage B conditional review — acceptance blocked (D37)

October 20, 2026: the owner authorizes final verification and completion only if
all mandatory criteria pass. No new functionality or architecture is requested.
Existing approved tools suffice; no dependency or tokenizer artifact is added.
Fresh actual output remains 33 chunks / 25 groups; 238 pytest and 323 Vitest tests,
validators/types/lint/build/CSP pass. Independent hashing, 99 generated-HTML anchor
checks, exact counts and prepared-cache candidate-source bootstrap also pass.

**Mandatory blocker B01:** a valid synthetic employment attribution uses 682 tokens;
its unbroken body has a lossless 12-fragment partition at 732 tokens per complete
chunk, yet fallback splitting wrongly requires the 600-token target and rejects it.
The real CLI exits 1 with empty stdout. The current approved corpus is unaffected,
but passing existing tests does not satisfy this missing edge criterion.
**M1-04 remains In progress. Conditional final approval is not effective.** No
source/test/dependency fix or Done transition occurs. See [Stage B verification](docs/verification/M1-04.md)
for reproduction, distribution, exact commands/results and limitations. D08 and
unrelated task/milestone/release states remain unchanged. No staging, commit, push,
deployment, embeddings or M1-05 work.

### M1-04 conditional-lock approval and Stage A implementation (D36)

October 20, 2026: the owner explicitly approves httpx2-jsfetch 1.0 solely as the
Emscripten-conditional transitive universal-lock entry, with no host installation,
import, execution or artifact download. Resume the previously approved Stage A
once the conditional edge and unchanged graph are verified. No additional package,
platform restriction, tool, service or provider call is authorized.

Verified the exact marker, no declared jsfetch dependencies, matching published
identity/hashes and unchanged existing external records. All fourteen approved
host additions have compatible wheel hashes verified before installation, no
startup hooks and no reported PyPI/OSV advisories across the exact 34-version
external lock graph. Normal locked offline synchronization checks 33 installed
packages; jsfetch is absent. Its approval is not a complete source-code audit.
The approved tokenizer artifact matches size/Git blob/SHA-256, loads locally and
matches the reviewed official SDK encoding operations with network access denied.
No Voyage SDK, Transformers, LangChain, model weights or account/key was added.

Stage A adds semantic extraction/splitting, strict versioned chunk/group/artifact
contracts, separate revision/content/context/input hash domains and the additive
offline chunk CLI. Existing normalization behavior and protected sources/contracts
remain unchanged. Actual verification (238 pytest / 323 Vitest tests, all required validators,
types/lint/format/build/CSP), commands, limitations and owner review are recorded
in [M1-04 Stage A](docs/verification/M1-04-stage-a.md).
**M1-04 In progress pending final owner technical approval; not Done.** D08's scope,
five findings and November 19, 2026 / M1-17 deadline remain unchanged. No later-task
implementation, staging, commit, push, deployment or release acceptance.

### M1-04 Stage A authorization and dependency-resolution stop (D35)

October 20, 2026: the owner explicitly approves D34's chunking/group/hash design,
tokenizers 0.23.3, thirteen exact required dependency versions and the pinned
tokenizer.json. Proceed to implementation after successful tokenizer verification;
stop for unexpected packages/deviations. Final owner technical approval is still
required. M1-04 remains **In progress**.

Candidate pyproject/uv.lock preparation preserves every existing external lock
record and resolves all fourteen approved additions, but universal uv resolution
also adds **httpx2-jsfetch 1.0**, required by httpx2 only on Emscripten. It was absent
from the host-only assessment and is not approved. **Stopped before installation,
tokenizer download or chunk implementation.** No platform restriction, exclusion
or override was applied to avoid the approval gate. Metadata/advisory research and
the exact proposed lock-only approval are in the [Stage A checkpoint report](docs/verification/M1-04-stage-a.md).
Existing approved code/content/contracts, D08 and release checklists are unchanged.
No installation, service activation, paid API, commit, push or deployment.

### M1-04 task identity and bounded technical design checkpoint (D34)

October 20, 2026: the owner confirms **M1-04 — Produce section-aware chunks and
ordered context groups** as the next offline knowledge task. There is no M0-11;
none is created or renamed. Authorization covers technical design and tokenizer
assessment only. M1-04 is **In progress** and requires implementation, verification
and explicit final owner technical approval before Done.

Existing approved T07/T08 tools and Python adapters/contracts supply the design
foundation. Public documentation, SDK source and registry/model metadata were
reviewed without downloading tokenizer artifacts or packages. The proposed local
tokenizer is tokenizers 0.23.3 with the official voyage-context-4 tokenizer.json at
repository revision 8ca946072a18e398cd61f2ad0243b56d0350b1db; the official voyageai
alias resolves to MongoDB/voyage-context-4. Its package dependency closure and
artifact setup remain **proposed, not approved or installed**. Exact artifact
bytes, load compatibility, special-token behavior and boundary counts remain
unverified pending explicit setup approval. No new Skill/MCP/service activation,
paid API, provider call or owner-content transmission is authorized.

The checkpoint proposes separate versioned chunk/group contracts, semantic-unit
groups, no text overlap, whole-group input invalidation, separate stable keys and
revision/content identities, and an additive offline CLI operation preserving
normalized-document v1 and normalize output. These are proposals awaiting owner
decision, not implemented contracts or acceptance evidence. Source content,
manifest approvals, translations, existing contracts/dependencies, D08 and release
checklists remain unchanged. D08 retains its five development findings and
November 19, 2026 or M1-17 review deadline, whichever comes first. No implementation,
installation, commit, push, deployment or task-completion claim.

### M0-10 explicit final technical approval and completion (D33)

October 20, 2026: the owner explicitly approves the complete M0-10 technical
implementation and uv_build 0.12.3 packaging solution, and authorizes marking Done
once final acceptance passes. No additional functionality or architectural change
is requested. Prior D30–D32 decisions/evidence remain historical records.

Existing approved T07/T08 tools and prior T10/backend assessment suffice; no new
Skill, MCP, dependency, account or service setup. Fresh locked offline uv sync and
lock/inventory checks, exact CLI twice with PYTHONPATH unset, all **168 pytest
cases** (including seven packaging regressions), independent TS serialization/hash
comparison, validators, **323 Vitest tests**, types/lint/format/build and 14-policy
CSP verification pass. Both approved sources normalize with unchanged payloads,
hashes and deterministic bytes. All-or-nothing/publication/privacy cases pass.

Fresh npm production audit is clean; full audit reports only D08's same five high
development entries. The unchanged exact Python/build graph retains the prior
zero-known-advisory PyPI/OSV evidence, explicitly identified as preserved rather
than newly queried. D08 scope/chain/restrictions and November 19, 2026 / M1-17
review deadline remain unchanged. No suppression, new exception or CI bypass.

**M0-10 Done.** [Final verification](docs/verification/M0-10.md) records actual
fresh versus preserved evidence, final owner approval, versions and limitations.
Finalization changes documentation/status only; code/content/contracts/dependencies,
all unrelated task states and release checklists are preserved. No staging,
commit, push, deployment, integrated milestone acceptance or later task.

### M0-10 approved packaging correction and verification (D32)

October 20, 2026: the owner explicitly approves **uv_build==0.12.3** solely as the
services/knowledge build backend. Remove package=false, declare the exact backend,
module-name knowledge/module-root src, preserve distribution name and external
dependency versions, install locally and verify without manual PYTHONPATH. No
other tool/dependency/architecture change or task completion is authorized.

Pre-approval research reviewed official Astral uv project/backend guidance,
uv_build 0.12.3 artifact metadata/source/license (MIT OR Apache-2.0), Python >=3.8,
compatible macOS wheel SHA-256 and zero declared/runtime/hook dependencies. PyPI
and OSV reported no advisories; fresh post-fix checks cover all 20 external/build
versions. T07/T08 and existing tooling suffice; no Skill/MCP/service activation.

The exact approved configuration is applied. Offline uv lock/sync succeeds using
uv 0.12.3's **bundled uv_build backend**, confirmed by verbose build diagnostics;
only digital-twin-knowledge 0.1.0 is newly installed editable. All external lock
records remain identical; backend pin is in build-system.requires, not a new
runtime/dev dependency. No separate uv_build distribution or compiler installed.
No pytest src insertion or subprocess PYTHONPATH injection remains. Seven new
packaging/uv smoke cases pass; **168 pytest and 323 Vitest tests** plus all required
validators/types/lint/format/build/CSP checks pass. Exact command without PYTHONPATH
returns the two approved documents with unchanged TS-equivalent payloads/hashes.

Production npm audit clean; full audit only the same five D08 development entries.
D08 exact scope/chain/restrictions and November 19, 2026 / M1-17 deadline unchanged.
[Current final verification](docs/verification/M0-10.md) and updated Stage A report
record provenance, setup, regressions and limitations. **M0-10 remains In progress,
pending final owner authorization to mark Done; no technical blocker remains.**
No unrelated task/checklist/content/contract change, staging, commit, push or deploy.

### M0-10 Stage B conditional technical approval and final verification (D31)

October 20, 2026: the owner explicitly approves the implemented M0-10 technical
approach **subject to successful final acceptance verification**, requesting no
architectural or functional changes and no additional dependency installation.
The exact requested `uv run --locked --project services/knowledge python -m
knowledge.cli normalize`, without PYTHONPATH, exits 1 before normalization with
`ModuleNotFoundError: No module named 'knowledge'` (zero documents). Stage A
explicitly documented a virtual uv project requiring `PYTHONPATH=services/knowledge/src`.
That documented configured form exits 0 for both approved sources; no import-path
workaround was silently applied to the exact-command check.

Fresh 161 pytest cases, 323 Vitest tests, validators, typecheck/lint, format,
production build/CSP, locked environment/dependency checks, full TS payload and
independent serialization/SHA-256 comparisons pass. Production npm audit clean;
full audit retains only D08's same five high development findings. Exact Python
graph rechecked with PyPI/OSV: no reported advisories. D08 scope, restrictions,
chain and November 19, 2026 / M1-17 review deadline are unchanged.

Existing approved T07/T08 tools and prior T10 assessment suffice; no new Skill,
MCP, connection, dependency, packaging change or interpreter setup. The conditional
approval does not convert the failed command gate to a pass. **M0-10 remains In
progress**, with blocker and successful evidence in [Stage B final acceptance
report](docs/verification/M0-10.md). No source/application/dependency or unrelated
task/checklist changes; no staging, commit, push, deployment or next task.

### M0-10 Stage A dependency approval and implementation checkpoint (D30)

October 19, 2026: the owner explicitly authorizes M0-10 Stage A and only the
project-local Python pin/environment/configuration plus runtime
`pydantic==2.14.1`, `ruamel.yaml==0.19.1`, `markdown-it-py==4.2.0`, development
`pytest==9.1.1`, `jsonschema==4.26.0`, and reviewed normal required transitives.
No additional library, interpreter, LangChain, external account, paid service or
publication action is approved. M0-10 stays In progress until final technical
review and explicit owner approval.

T07/T08/T10 assessment reused/refreshed for the actual offline task. Session
Skills/plugins/MCP catalog inspected; no new Skill/connector activation needed.
T14 is available but not applicable to these non-React changes; deferred tools
remain inactive. Exact official registry artifacts, SHA-256, Python requirements,
macOS x86-64 CPython 3.14 native wheels, licenses, dependency graph and known
advisories reviewed before installation. All 19 external locked packages reviewed;
18 apply on macOS, with colorama conditional on Windows. PyPI and OSV reported no
known advisories for these versions. No wheel startup `.pth` or wheel install
scripts found. Existing Python 3.14.5 and uv 0.12.3 reused; wheel-only installation
and approved import checks passed. No source builds, build backend, interpreter
download or global configuration. An explicit `PYTHONPATH` supplies the src layout.

Real adapters, strict contracts, safe CLI and 161 Python checks pass, including
live unchanged TypeScript parser/resolver comparisons, real approved inputs,
known-answer hashes, publication failures and synthetic privacy checks. Existing
323 Vitest tests, validators, typecheck/lint/format and normal build/CSP pass.
Production npm audit clean; full audit retains only D08's five high development
entries. D08 scope, exact chain/configuration, restrictions and **November 19,
2026 / M1-17** review deadline are unchanged; no new waiver or CI exception.
[Stage A technical report](docs/verification/M0-10-stage-a.md) records exact setup,
commands, versions, hashes, safeguards and limitations. MVP/V1 checklists and all
other task statuses remain unchanged. No staging, commit, push, deployment or
later task.

### M0-09 final owner visual approval and completion (D29)

October 19, 2026: owner explicitly approves the complete M0-09 visual design,
including desktop System/Light/Dark, English desktop and all three mobile locales,
combined controls and both palettes; no refinement requested. Stage B authorizes
final verification and task-completion documentation only. Existing approved
T07/T08/T12/T14/T15 and Chrome/CDP suffice; no new tools/dependencies or setup.

Fresh validators, 323 tests, typecheck/lint, normal production build with automatic
CSP finalization, 14-policy verification, 115 HTTP cases and 15 real Chrome groups
pass. Explicit reduced-motion check, first-paint/hydration sampling, persistence,
fallbacks, localization, narrow/reflow/contrast/keyboard/no-JS/print checks pass.
First-pass finalization and repeat snapshots preserve all non-HTML server artifacts;
nine negative artifact/manifest cases reject with test mutations fully restored.
Approved Option A, exact provider configuration/version and static/cache behavior
remain unchanged. Production audit clean; full audit only the same five D08
findings, unchanged scope and November 19, 2026 / M1-17 deadline.

[Final verification](docs/verification/M0-09.md). Original Stage A evidence/gallery
preserved; Stage B raw output stays in /private/tmp. Only completion documentation
changes in Stage B; application, dependency, content, translation and specification
bytes unchanged. **M0-09 Done.** Other task states and M0/MVP/V1 release checklists
unchanged. No staging, commit, push, deployment or M0-10/later work. D28 below is
historical; its pending-visual state is superseded by this explicit approval.

### Historical M0-09 approved Option A implementation and Stage A verification (D28)

October 19, 2026: owner explicitly approves a bounded per-document SHA-256 CSP
meta finalizer for production HTML only, preserving static rendering/caching and
requiring a stop if output cannot be finalized safely. No nonce, dynamic rendering,
unsafe-inline/eval, extra dependency, publication or deployment approval.
Implemented exact approved next-themes configuration, fixed first-paint preference
validation/API fallback, localized native accessible selector, responsive shared
header, cross-tab/clear normalization, no-JS system fallback and print precedence.
Central palette remains in theme.css; README documents rebranding and maintenance.

Normal npm build automatically finalizes 14 static HTML documents; prestart and
verify:csp reject missing/stale/incomplete output. Required locale/course inventory,
static/no-revalidation/no-fallback metadata, pinned output/transition-style and
bounded HTML structures are checked before writing; RSC/bundles/manifests unchanged.
Owner-approved Option A is feasible: 115 actual production HTTP cases pass, all
12 public HTML responses match finalized bytes, RSC/prefetch remains unchanged,
and real client navigation, hydration, localization and enforced-CSP negative
control pass. Nine artifact/manifest failure cases reject; repeat finalization
preserves all server artifact bytes. Meta/header limitations documented.

27 focused / 323 full tests, validators, typecheck, lint, normal production build
and static CSP verification pass. Fourteen real Chrome groups pass with ten
actual local screenshots; measured text/control/focus contrast exceeds required
thresholds. 320/390px mobile and 720px/DPR-2 (200%-equivalent) reflow pass; no
native zoom/screen-reader/cross-browser certification claimed. Production audit
clean; full audit only the unchanged D08 findings, scope and deadline. Reused
T07/T08/T12/T14/T15 and installed Chrome/CDP; no new package beyond the approved
next-themes, new Skill/MCP/plugin, paid service or external account.

[Stage A report](docs/verification/M0-09-stage-a.md), ignored local gallery
`browser-output/M0-09/index.html`. **M0-09 remains In progress pending explicit
owner visual approval; not Done.** Other task states, M0/MVP/V1 acceptance and
release checklists unchanged. No commit, push or deployment. D27 below is historical.

### Historical M0-09 Stage A dependency setup and CSP architecture checkpoint (D27)

October 19, 2026: owner authorizes M0-09 Stage A and exactly
`next-themes@0.4.6`, conditional on artifact/provenance, compatibility, dependency,
script/license and security verification. Conditions pass: npm integrity and
registry signature verified, official tagged metadata matched, MIT, no runtime
dependencies or install hooks, React 19 peer compatibility and published-provider
SSR smoke with installed React 19.3.1. Installed project-locally with lifecycle
scripts disabled; one package added, every pre-existing lock entry unchanged.
Production audit clean; full audit retains only the same five D08 findings with
unchanged deadline/scope. T14/T15 and existing local/Chrome tools reused; no new
Skill/MCP/browser/testing package, account or service.

Actual production responses have no CSP and retain static prerendering/caching.
An isolated enforced-CSP Chrome probe confirms hash feasibility for the published
theme script and transition style; framework inline hashes also vary by document.
**Mandatory owner architecture checkpoint:** a new static-artifact finalization/
policy-delivery mechanism needs approval before integration. Recommended bounded
postbuild CSP meta finalization and alternatives are documented in the
[Stage A report](docs/verification/M0-09-stage-a.md). No application/theme/CSP
integration yet; Stage A incomplete, no gallery or visual approval. **M0-09 In
progress**, pending architecture decision, implementation, verification and final
visual approval. Other task states and all release checklists unchanged. No
commit, push or deployment.

### M0-08 final owner approval and completion (D26)

The owner's “Final Owner Approval and Task Completion” instruction explicitly
approves the final localized listing/detail design, desktop/mobile light/dark
appearance, exact canonical revision and final refinements. Portuguese progress
and Italian overview are accepted; no further design/editorial change requested.
The remaining Italian progress check is satisfied: exact localized heading,
“8 moduli completati su 8” and full clarification render visibly without clipping
at 320/390/720/1440px in both themes, with fresh screenshots visually inspected.

Fresh CV/course/source/translation validators, 296 tests, typecheck, lint,
formatting, normal production build, 34 HTTP/build cases and 17 Chrome groups
pass. Approved source revision and protected content/application/dependencies
are unchanged in finalization. Fresh production audit is clean; full audit has
only D08's same five high development findings, unchanged scope and November 19,
2026 / M1-17 deadline. No new exception. [Final verification](docs/verification/M0-08.md)
records exact checks, approval, routes, acceptance and non-blocking limitations.

**M0-08 Done.** Only this task status changes; milestone/release acceptance
checklists and all other tasks are preserved. No source/UI/dependency refinement,
installation, commit, staging, push, deployment or M0-09 work during finalization.
D23–D25 below retain historical checkpoint states, superseded by this completion.

### M0-08 approved canonical revision and final refinements (D25)

The owner explicitly approves D24's exact canonical Overview diff, including
removal of its repeated independent-work paragraph. Applied only that source
revision; current course byte SHA-256 is
`2744690b718f8d1cf1f064f6ef222ad0f9aa2ee507a0cb4f038b050ba66d4918`.
Metadata, modules/IDs, progress/evidence, exercises, manifest, CV/translations,
dependencies and approved design are unchanged. No separate persisted course
approval-hash record exists; exact approval/revision evidence is in the
[editorial review](docs/review/M0-08-editorial-refinements.md).

Empty exercises and their anchor permission are omitted; non-empty approved
exercise output remains supported. Localized progress counts derive from parsed
module states and use one short clarification. Existing T14/T15 and D23-approved
local tools suffice; no setup/install/account/cost or permission changes. Fresh
validators, 31 focused/296 full tests, types/lint/format/build, 34 production HTTP/
build cases and 14 real Chrome groups pass. Protected bytes/exact parsed-source
preservation verified. Twelve targeted viewport screenshots and directly verified
local gallery prepared: `browser-output/M0-08/refinements.html`. [Full evidence](docs/verification/M0-08-stage-a.md#approved-editorial-refinements-applied-d25).
D08's scope/deadline is unchanged; prior audit evidence reused, not newly claimed.

**M0-08 remains In progress pending final owner confirmation.** Overall visual and
source editorial approvals are resolved, but no final Done approval is inferred.
No other task/checklist changes, new dependencies, commit, push or deployment.
D24 below is the historical pending-source checkpoint, superseded by this approval.

### M0-08 final editorial review checkpoint (D24)

The owner approves the overall localized desktop/mobile light/dark visual design
and three editorial objectives: omit empty exercises, remove internal public
wording, and simplify Learning progress. No further general design iteration is
requested. Exact canonical Markdown changes still require separate approval.
Inspection found the completion sentence and repeated independence explanation
in approved Overview prose; UI progress/empty-section behavior is presentation.
Specification 7.2 permits omission of empty exercise output while preserving the
required canonical data section and factual distinctions.

[Exact source proposal and ownership review](docs/review/M0-08-editorial-refinements.md)
prepares a two-paragraph Overview revision; **not applied or approved**. Stop for
that required editorial decision before the queued implementation, full checks
and targeted screenshots. Only documentation changed in this follow-up; original
Stage A evidence remains historical. Existing D23 tools suffice for inspection;
no new setup, Skill, connection, dependency, cost or D08 exception change. M0-08
remains In progress, pending exact source approval and final confirmation. No
other task status or release checklist changes; no commit/push/deployment.

### M0-08 Stage A checkpoint — October 19, 2026 (D23)

The owner explicitly authorizes course listing/detail implementation, technical
validation and a local visual-review gallery only. **M0-08 remains In progress
until explicit owner visual approval.** No Stage B, installation, publication,
commit, push or deployment authority is inferred.

Read AGENTS.md, relevant specification Sections 7.2, 12, 14 and 16, task/plan and
M0-03/M0-04/M0-05/M0-07 evidence and existing contracts, source, routing and UI.
Existing approved tools suffice with unchanged permissions/scope: T14's installed
MIT Vercel Skill (per-request caching/Server Components), T15's version-matched
Next 16.4.2 bundled `generate-static-params.md` and `not-found.md`, existing
mdast-util-from-markdown 2.1.0/YAML 2.9.1/Zod 4.6.7, next-intl 4.14.9,
Tailwind 4.3.3, Vitest 5.0.5, and installed Chrome/CDP through Node's WebSocket.
Reviewed available Skills/plugins/MCP capabilities; no new activation is needed.
Official syntax-tree and react-markdown repositories were researched. Existing
validated Markdown AST plus an explicit React element/URL allowlist safely handles
the supported content, so no Markdown/HTML sanitization dependency is proposed.
T17 remains deferred. No tool setup/connection or paid API is requested or used.
Chrome required and received runtime permission to execute outside the sandbox;
that is existing local browser use, not a new tooling installation.

[Stage A report](docs/verification/M0-08-stage-a.md) records assessment/source URLs,
exact files, publication/security tests, 290 passing tests, 34 production HTTP/build
cases, 35 Chrome check groups, production build, and local 24-image gallery.
Protected content/specification/dependencies are unchanged. Full audit retains
only D08's five existing development findings; no expanded exception. Release
checklists and all other task statuses remain unchanged. **Owner visual review
is outstanding; technical checks are not visual approval.**

### Historical M0-07 Stage A tooling checkpoint — October 19, 2026 (D17)

The pending setup decision below was subsequently resolved by explicit owner
approval D18. This historical assessment is not the current task status.

The owner authorizes M0-07 implementation/testing and visual review preparation,
but requires explicit visual approval before Done. M0-07 is In progress; all
other task states and release checklist states are preserved. The overview's
historical statement that every post-M0-06 task is Not started is superseded for
M0-07 by this checkpoint.

Read the applicable repository guidance, specification UI/content/i18n contracts,
plan and M0-04/M0-05/M0-06 evidence; inspect their content, routing and translation
implementations. Verified Node 22.23.3, Next 16.4.2 and absent Tailwind installation.
T14's approved Skill and server-serialization/analyzable-path guidance were read;
T15 bundled CSS, server/client component and metadata documentation was consulted.
Existing session Skills and callable tools were inspected. Browser inventory
returns no connected browsers; the previously used local Chrome binary exists.

The grouped assessment, official sources, reviewed T17 revisions, permissions,
costs and proposed setup are in [the Stage A checkpoint](docs/verification/M0-07-stage-a.md).
Existing approved guidance/testing/browser tools suffice, but Tailwind build
dependencies required by the architecture are missing. Recommend project-local
`tailwindcss@4.3.3` and `@tailwindcss/postcss@4.3.3`, ordinary transitive/platform
dependencies, disabled lifecycle scripts, lockfile changes and bounded PostCSS
configuration. **Owner installation/configuration decision pending.** T17 has
meaningful supplemental review value but is optional; recommend retaining its
deferred/inactive state unless the owner elects to approve it. No package/Skill,
MCP/plugin/service was installed, connected, configured or activated. No source
content or application behavior changed; technical/browser/visual verification
remains pending. No new security acceptance or expansion of D08 is granted.

### M0-07 explicit final visual approval and completion — October 19, 2026 (D22)

The owner explicitly approves the final multilingual portfolio/CV design,
responsive desktop/mobile light/dark presentation, Senior Software Engineer
positioning, typography/hierarchy, secure LinkedIn new-tab behavior and compact
mobile/full desktop/full accessible language names. No further visual changes
requested. Authorization covers final verification and M0-07 completion only.

Reviewed current instructions/specification/plan and final Stage A/browser evidence.
Existing approved tools suffice; no installation or new account/service/Skill.
Fresh CV/course/source-manifest/translation validators, all 265 tests, typecheck,
lint, formatting, normal six-route production build (no warnings), 17 production
HTTP checks and whitespace checks pass. Exact approved bundle hashes, protected
content and dependencies remain unchanged. Prior 49 full production browser groups
and latest 38 mobile-refinement groups are retained/reviewed; no app change makes
another browser matrix necessary. Actual screenshot galleries remain ignored.

Fresh production audit exits 0 with zero findings; full audit exits 1 with only
D08's same five development entries/advisory chain. No new vulnerability, waiver
or broadened exception. Deadline stays November 19, 2026 or M1-17, whichever
comes first, sooner on fix/exposure change; original restrictions remain intact.

M0-07 is **Done**. [Final report](docs/verification/M0-07.md) records approval,
acceptance, exact results, files, security, browser/gallery references, Git state
and non-blocking limits. M0-08/later tasks and all release checklist lines remain
unchanged. No M0 milestone or integrated MVP/V1 release completion, staging,
commit/push or deployment. Stop after reporting as explicitly requested.

### Historical M0-07 final mobile language-label refinement — October 19, 2026 (D21)

Owner accepts overall visual direction and authorizes only compact mobile labels
EN / IT / PT-BR, preserving full desktop/accessibility names and existing locale
behavior. Reused approved T14/T15/test/browser tools within unchanged scope;
existing tooling suffices, no new setup, T17 deferred. CSS alone selects labels
at the existing mobile breakpoint; one set of native links/event handlers remains.
Mobile language targets fill equal columns with at least 44×44px dimensions.

53 focused switcher/routing tests and all 265 tests pass; typecheck/lint/format,
normal gated production build and whitespace checks pass. Actual Chrome: 38 groups
pass across all locales, 320/375/390px, both appearances, home/CV headers, full AX
names, touch/cookie/path/anchor and keyboard/no-JS/print behavior. Byte-for-byte
protected-input checks confirm no content/bundle/hash/approval/course/manifest,
SEO, message or dependency changes. D08 unchanged, no new exception/audit claim.

Updated ignored local gallery: `browser-output/M0-07/mobile-language-switcher.html`
with 18 labelled actual headers; main gallery mobile captures refreshed. Exact
files and limitations: [Stage A report](docs/verification/M0-07-stage-a.md).
**In progress pending final owner confirmation**; no other task/checklist,
commit/push or deployment change.

### M0-07 Checkpoint B editorial approval and final review package — October 19, 2026 (D20)

**Owner decision:** Explicitly approve the exact revised pt-BR/it-IT bundles and
the four headline/summary/SEO fields, reaffirming canonical “Senior Software
Engineer” positioning and frontend specialization. Authorize normal regeneration,
full production verification and actual multilingual screenshots/gallery under
ignored `browser-output/M0-07/`. Final visual approval is separate; task stays
In progress. No deployment, commit/push, new dependency/tool or later task.

Before recording approval, actual Node parser/digest calculations and independent
Python canonical JSON/NFC/LF/SHA-256 both verified sourceHash
`b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f`,
pt-BR translationHash
`71aef7267706d7ec893a34f21e0090bdcd9a2ad977caad3e964fa3f7b905e93d`,
and it-IT translationHash
`6ffaf6402bca31fb31b506a5eeb8989cec258cb690f8a1af7287e9b8afe161f7`.
Existing mechanisms recorded 8 exact field reviews and 2 owner bundle approvals,
bound to the verified hashes and genuine conversation evidence; 70 unchanged
field review objects preserved. Each locale has 39 reviewed fields; English
remains canonical-copy/null root approval. Normal regeneration/review passed,
with identical professional text/content hashes and deterministic bundle objects.

Read current instructions/specification/plan and M0-06/M0-07 evidence. Current
catalog inspected; reused approved T14/T15/T07/T08/T12 within unchanged scope.
Existing approved tools suffice, no new setup; T17 remains deferred. Current
source/application/contracts/dependencies/lockfile are unchanged. D08 scope,
exact chain, safeguards and November 19, 2026/M1-17 deadline are unchanged; no
fresh audit, waiver, new security acceptance or expanded authority is claimed.

CV/course/manifest/translation validation, 262 tests, typecheck/lint/format,
normal gated production build and whitespace checks pass. All six localized
routes prerender without build warnings. Production HTTP: 11 cases pass.
Actual production Chrome: 49 groups pass, including six actual LinkedIn new-tab
opens, all locale/page/viewport/appearance layouts, keyboard/touch/anchor/no-JS,
reflow, contrast and print checks. A standalone file:// gallery loads 24 real
PNG previews, references 48 distinct viewport/full-page images plus three print
captures, and fits mobile width. Artifacts remain ignored/local, not Git evidence.

Final review: `browser-output/M0-07/index.html`. Source/translation approval
reference: [Checkpoint B editorial evidence](docs/verification/M0-07-stage-a.md#checkpoint-b-owner-editorial-approval).
[Full report](docs/verification/M0-07-stage-a.md) records exact commands, files,
limitations and live URLs. Historical M0-04/M0-06 reports remain intact; D19's
pending state below is historical. **M0-07 remains In progress pending final
owner visual approval.** No release checklist or other task was completed.

### Historical M0-07 controlled positioning iteration — October 19, 2026 (D19)

**Owner decision:** Explicitly authorize canonical headline “Senior Software
Engineer” and consistent personal summary/SEO positioning; natural target
translations are drafts requiring renewed editorial approval. Authorize shared
LinkedIn new-tab semantics/accessibility and conservative visual refinements.
Overall existing design direction accepted, not final visual approval. Reuse
approved tools only; T17 stays deferred. Stop at Checkpoint A before recording
new translation approvals, production build and final multilingual visual review.

Pre-edit approved sourceHash exactly matched
`82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`;
all three previous bundles passed strict approval validation. Existing working-tree
changes were the known M0-07 session work. Four canonical fields changed:
`meta.headline`, `meta.seo.title`, `meta.seo.description`, `summary.body`.
Employment facts, skills, education, languages, contacts, locations, course,
manifest and specification preserved. No validator/schema or dependency change.

Current sourceHash:
`b903200ab18f32a1fbdb989f36209e55ee11c117e7e2c9c99c0eab44b3d1204f`.
Pending pt-BR translationHash:
`71aef7267706d7ec893a34f21e0090bdcd9a2ad977caad3e964fa3f7b905e93d`.
Pending it-IT translationHash:
`6ffaf6402bca31fb31b506a5eeb8989cec258cb690f8a1af7287e9b8afe161f7`.
Used existing generation/edit/review workflow: exactly four needs-review/null
field reviews per target; 35 unchanged field reviews/evidence objects retained;
both root approvals invalidated. No new editorial approval recorded. Independent
Python hashes and exact before/after preservation/determinism assertions pass.

Existing T14/T15 and T07/T08/T12 suffice within unchanged local scope; current
catalogs inspected, prior assessment reused and Next RSC/CSS guidance consulted.
No installation or external service. A sandboxed Next dev FSEvent failure was
resolved by explicit runtime escalation for the same command, not a tool change.
D08 is unchanged; no fresh audit or expanded exception is claimed.

Canonical/draft validators, 262 tests, typecheck/lint/format/whitespace pass.
Production translation validator **correctly rejects both target drafts**;
production build is not run. English-only existing development routes pass 15
Chrome desktop/mobile/light/dark/reflow/focus/no-JS/print groups. Four translated
home/CV requests fail closed (500, no draft headline); unsupported locale is 404.
New screenshots/gallery are workspace-local and ignored under
`browser-output/m0-07-checkpoint-a/`; no draft is exposed or mock-approved.
Final multilingual screenshots/build deferred until editorial approval, followed
by separate owner visual review. Other task/release-checklist states unchanged.

Review: [exact revised text and pending hashes](docs/review/M0-07-positioning-review.md).
Evidence/file inventory: [updated Stage A report](docs/verification/M0-07-stage-a.md).
M0-07 remains **In progress**, stopped at Checkpoint A. Historical M0-06 completion
and D18 results are not rewritten as approval of these new revisions. No commit,
push, deployment or new paid/external account access.

### M0-07 Stage A dependency approval and delivery — October 19, 2026 (D18)

**Owner decision:** Explicit project-local approval of exact `tailwindcss@4.3.3`
and `@tailwindcss/postcss@4.3.3`, ordinary transitive/platform dependencies,
package/lock changes, disabled lifecycle scripts and bounded PostCSS integration.
Continue M0-07 Stage A implementation/testing/actual visual review preparation;
T17 explicitly remains deferred. No other new tool/dependency/service, later task,
commit/push or deployment authorized. Explicit owner visual approval is still
required before Done or Stage B.

Installed exactly the approved pair with `--ignore-scripts --engine-strict`:
17 installed packages, 34 new lock entries, no pre-existing non-root lock entry
changed. Verified existing Node 22.23.3, Next 16.4.2, React 19.3.1 and TypeScript
5.9.3 compatibility through metadata and actual build/checks. `npm ls --all`
exits 0 without missing/invalid dependencies; six optional extraneous WASM/platform
entries are documented in the report. New lock licenses: MIT/ISC/MPL-2.0.
Production audit exits 0 with zero findings; full audit exits 1 with only the same
five development findings for D08's exact chain/advisory. No new security finding,
exception, suppression or scope/deadline change. D08 stays due November 19, 2026
or M1-17, whichever comes first, sooner on fix/exposure change.

T14 guidance and version-matched T15 bundled CSS/RSC/metadata docs reused; existing
Vitest/type/lint/format/validation and approved Chrome/Node local-browser tools
suffice. Runtime permission granted for isolated headless Chrome launch. No extra
Skill, MCP, plugin, test/axe/font/icon/UI library, external account or paid API.

Delivered six static localized home/CV routes from existing approved bundles,
manifest/editorial gates, semantic server components, complete four-job CV,
stable anchors, existing locale switching, localized metadata, semantic Tailwind
4 tokens, responsive light/dark system appearance and ordinary print CSS.
No approved CV/translation/course/manifest/specification content changed.
No future PDF/chat/course control is shown. Themes preference controls remain
M0-09. A literal-path reader fix preserves symlink checks while removing a broad
Next output-tracing warning; final build has no warning.

CV/translation validation, 258 tests (8 new), focused 56-case post-reader-change
regression, typecheck, lint, format, normal production build and whitespace checks
pass. Production HTTP: 11 cases pass. Actual Chrome tests cover all six routes,
light/dark desktop/mobile, narrow/tablet/zoom-equivalent reflow, focus/skip/locale
keyboard paths, touch anchor preservation, no-JS reading/navigation, print CSS,
AX landmarks and contrast. Screenshots reviewed by the agent and provided outside
Git; this is **not owner approval**. Local production server remains available
for review. Full commands/results, temporary evidence paths, file inventory and
limitations: [M0-07 Stage A report](docs/verification/M0-07-stage-a.md).
M0-07 stays **In progress pending explicit owner visual approval**; no release
acceptance checkbox or other implementation task was completed.

### M0-06 Stage B approval and completion — October 19, 2026 (D16)

**Owner decision:** Explicit approval of complete pt-BR and it-IT translations,
including professional content, SEO, terminology and final Stage A refinements,
restricted to sourceHash
`82c51d2f69b861e4f8958a8ed5195b7a3f80546181d3429f8d40026239005a09`,
pt-BR translationHash
`aea13fb89afb5a7f44c696416fe726c01f91cab073a1d750d9109ca0597be700`,
and it-IT translationHash
`c2f721d9d2f8836e5e3c361a5794cf95300b887a796d789d41a579bbf64d57a1`.
Existing Node validation and an independent Python standard-library canonical
JSON/SHA-256 recomputation matched all hashes before any approval was recorded.
No different revision was approved, no text/source was changed, and no earlier
review date/signature/independent reviewer was inferred.

**Tooling checkpoint:** Existing D15-approved tools and assessment suffice within
unchanged local permissions/scope. Reviewed the complete Stage A implementation,
schema/CLI/tests and editorial package; verified actual installed versions and
current session tool/Skill availability. Reused T01/T07/T08, Node crypto/Zod/Markdown
contracts and Python standard library for independent hashes. No React change
requiring T14, new Skill/dependency/MCP/service, paid API or external account.
D08's exact chain/scope/restrictions and November 19, 2026/M1-17 deadline remain
unchanged. No audit rerun, new exception, dependency/lockfile or lint configuration
change. Full grouped sources/permissions/tool evidence is in the final report.

**Outcome:** Recorded 78 genuine source/text-bound owner field reviews and two
exact source/translation-bound bundle approvals, with evidence at
[owner editorial approval](docs/verification/M0-06.md#owner-editorial-approval).
Regenerated all three bundles; repeated generation is byte-for-byte deterministic
and preserves every approval. English retains exact-source behavior/null
translation approval. Approved translated text, content, stable IDs, order and
fingerprints are unchanged. Source CV, course, manifest, schema, validator/test
code, dependencies and existing public pages remain unchanged.

**Verification:** `validate:cv`, `validate:courses`, `validate:translations`, full
250-test suite (including 48 translation/CLI boundary tests), strict typecheck,
lint, full formatting, normal gated production build and whitespace checks pass.
Release validation rejects missing, stale, modified and unapproved revisions in
the unchanged existing tests. All three reviewed bundles and their readable
presentations are valid; no public CV renderer was added (M0-07 remains separate).
**M0-06: Done.** Exact commands, provenance, artifact changes and limitations:
[final verification](docs/verification/M0-06.md). D15 below remains historical
Stage A evidence. All other task statuses and release checklist rows remain
unchanged; no M0-07, commit/push, deployment or publication.

### M0-06 Stage A checkpoint and progress — October 19, 2026 (D15)

**Owner authorization:** Infrastructure and complete pt-BR/it-IT draft preparation
only; no final translation approval or M0-06 completion. M0-02/M0-04/M0-05
prerequisites are Done and their implementation/evidence was reviewed. The approved
canonical CV raw/normalized hashes match M0-04, including Chegg ending 2025-12,
approved contacts/location and the three specified proficiency levels. CV,
manifest, course and specification remain unchanged.

**Tooling decision: existing approved tools suffice.** Reused D09–D14's assessment
and local Node 22.23.3/npm 10.9.9, Zod 4.6.7, Markdown parser 2.1.0, existing
YAML/manifest resolver, Vitest 5.0.5/Vite 8.3.4, TypeScript, ESLint and Prettier
(T01/T07/T08). Current session catalogs and installed versions inspected; no new
candidate warranted setup. T15 Next 16.4.2 bundled Vitest guidance was read; T14
is available/approved but not applicable to non-React contract/CLI code. No new
dependency, Skill/MCP/plugin, external account/service or paid translation API was
installed, configured or called. No package-lock/dependency change or audit rerun;
D08's scope, exact chain, restrictions and November 19, 2026/M1-17 deadline remain
unchanged. The grouped sources/permissions/license/cost review is in
[Stage A verification](docs/verification/M0-06-stage-a.md#tooling-checkpoint-d15).

**Stage A outcome:** Deterministic canonical English and complete Portuguese/
Italian draft bundles, 39 stable fields each; source/field/translation hashes;
strict schema/protected-fact/Markdown/coverage checks; incremental synchronization
and explicit edits that invalidate reviews; revision-bound field and owner
approval records; offline generation/validation/schema/review commands. Readable
full CV/SEO copies and terminology choices are linked in the
[owner review package](docs/review/M0-06-editorial-review.md). Translation provenance
is assistant-draft, not owner review. Both target locales retain all 39 fields as
needs-review, null field reviews and null bundle approval; canonical English
passes by exact approved-source derivation without claiming new translation
approval. Existing pages/messages are not changed or made to consume drafts.

**Verification:** 250 tests pass (48 new translation/CLI cases); typecheck, lint,
full formatting, schema/draft checks, deterministic generation and whitespace
checks pass. `validate:translations` intentionally exits 1 for the two unreviewed
locales. `npm run build` also intentionally exits 1 in the new `prebuild` release
gate; Next compilation was not bypassed and remains pending owner approval.
Exact commands, initial corrected verification issues, test isolation, lexical/
semantic limitations and evidence are in the Stage A report. **Status: In
progress**, never Done in Stage A. Pending: explicit owner approval of both exact
translation revisions for the recorded sourceHash, actual review evidence, then
successful release validation and gated build. No other task/status or release
checklist changes; no M0-07, commit/push, deployment or publication.

**Final Stage A editorial refinements (October 19, 2026):** Owner-requested
Italian summary/RSP/qualification wording and Portuguese Chegg introduction
applied to actual source fields with the existing `translate:cv -- --edits`
pipeline, then regenerated readable copies. The qualification name in the Italian
summary matches the canonical English Education title. Existing approved tools
and D15 assessment remain sufficient; no installation or implementation change.
Four Italian fields and one Portuguese field changed; all protected facts,
source hashes, IDs/order, English bundle, canonical inputs and approval gate
preserved. 48 focused translation/schema/CLI tests, draft validation, formatting
and whitespace checks pass; release validation still intentionally exits 1 for
both unreviewed targets. Updated exact draft hashes and wording are in the
[editorial review package](docs/review/M0-06-editorial-review.md); commands and
preservation evidence are appended to the Stage A report. All target fields
remain needs-review with null approval. **M0-06 remains In progress pending final
owner approval; no Stage B completion or later task is authorized.**

### M0-05 approval and completion — October 19, 2026 (D14)

**Owner decision:** Explicitly approves project-local `next-intl@4.14.9`, ordinary
required transitive/platform dependencies, package/lock updates, disabled lifecycle
scripts and configuration only for M0-05. This supersedes D13's pending dependency
request; D13 below is historical pre-approval evidence. No other direct dependency,
upgrade, external service, paid call, commit, push or deployment is authorized.

**Setup/verification:** Confirmed compatibility with installed Node 22.23.3,
Next 16.4.2, React 19.3.1 and TypeScript 5.9.3 before installation. Engine-strict,
exact-version `npm install` with `--ignore-scripts` succeeded. Reviewed the actual
resolved graph/licenses/install declarations: 26 installed packages, 48 new lock
entries including platform variants; no existing locked version/integrity/URL
changed. `npm ls --all --json` exited 0 without missing/invalid dependencies;
only the same two previously documented optional extraneous platform entries
remain. Native SWC/watcher scripts stayed disabled; extraction features inactive.
Production audit exited 0 with zero findings; full audit exited 1 with only the
same five D08 development findings. D08's scope and November 19, 2026/M1-17 review
deadline are preserved, with no suppression, new acceptance or expanded exposure.

**Assistance:** Reused T07/T08/T11, installed T14 (server serialization/event
handlers), T15 Next 16.4.2 bundled internationalization/proxy docs and inspected
installed next-intl source/types. Existing Chrome headless and Node WebSocket
provided local browser verification; runtime launch approval used an isolated
profile. No additional tool/Skill/MCP/plugin or external account was needed.

**Outcome:** Three static locale bootstrap routes, server negotiation with tested
regional-weight mapping, unsupported-locale 404s, secure 180-day preference,
private/no-store preference responses and accessible page/fragment-preserving
language links. Query allowlist is empty until a product feature defines safe
parameters. `npm test`: 202 passed (50 routing tests); typecheck, lint, full
formatting, production build and whitespace checks passed. Production HTTP checks
and Chrome desktop keyboard/mobile touch/persistence/print/no-JS smoke passed;
temporary screenshot visually reviewed outside Git. M0-05 is Done; no later task
or release checklist is completed. Exact commands, resolved security disposition,
initial corrected failures, route/query policy and limitations are recorded in
[M0-05 verification](docs/verification/M0-05.md). Next task: M0-06.

### M0-05 historical pre-approval checkpoint — October 19, 2026 (D13)

**Owner authorization:** Implement M0-05 only, subject to tooling approval.
**Historical status: Blocked pending dependency approval (resolved by D14).** M0-01 is Done; its build/browser
and scoped D08 evidence were reviewed. The initial working tree was clean.
Read AGENTS.md, specification V1.10 (especially Section 7.1), this plan and the
current bootstrap/configuration. Next 16.4.2 and React 19.3.1 are installed;
`next-intl` is absent. T11's historical recommendation is not installation approval.
No application implementation or dependency setup has been performed.

| Tools/status and official source/maintainer | M0-05 purpose and recommendation | Scope, permissions, compatibility, privacy and cost |
| --- | --- | --- |
| Existing D07/D10-approved Node 22.23.3/npm 10.9.9, Next 16.4.2, React 19.3.1, Vitest 5.0.5/Vite 8.3.4, TypeScript/ESLint/Prettier; official sources retained in earlier assessments | **Strongly recommended/reuse:** local routing tests, type/lint/format/build and existing local browser verification. | Existing project/local permissions and versions; no new account or paid API. D08 remains unchanged; no audit waiver or configuration change proposed. |
| Installed T14, [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices); T15 bundled Next documentation, Vercel | **Strongly recommended/reused guidance:** reviewed Skill plus server serialization and event-handler rules; read installed `node_modules/next/dist/docs/01-app/02-guides/internationalization.md` and `01-app/01-getting-started/16-proxy.md`. | Project-local read-only guidance, no new Skill or full documentation download; MIT, no account/service fee. Preserve server components, narrow client props and URL-driven initial locale. |
| Available but uninstalled `next-intl@4.14.9`, [official repository](https://github.com/amannn/next-intl), Jan Amann; [routing setup](https://next-intl.dev/docs/routing/setup), [configuration](https://next-intl.dev/docs/routing/configuration), [proxy guidance](https://next-intl.dev/docs/routing/middleware) | **Strongly recommended; pending explicit approval:** specification-required locale routing, request configuration, navigation and localized messages (T11/M0-05). | Proposed project runtime dependency, MIT; registry peer ranges accept installed Next/React/types. Public npm downloads/local execution, no credentials or hosted/paid service. Includes `use-intl`, ICU/FormatJS matching, native SWC/watcher and extraction/config packages. Keep lifecycle scripts disabled and optional extraction/remote translation features inactive. Review resolved graph, licenses, scripts and audits before use; unexpected privileges or materially different dependencies require renewed approval. |
| Deferred T16/T17/T18 and other session Skills/plugins/MCP connectors | **Not recommended for new setup in this task:** existing test/local browser tools suffice alongside the required dependency. | Session Skill/callable tool catalogs inspected; no Next DevTools MCP exposed. No connector, account, browser package or extra Skill activated. Prior deferred decisions preserved. |

**Exact pending request:** Approve project-local installation of
`next-intl@4.14.9` and its ordinary required transitive/platform dependencies,
with lifecycle scripts disabled; approve its normal Next plugin/request/routing
configuration and M0-05 integration only. Preserve existing direct versions and
telemetry-disabled commands. No global setup, optional extraction feature, new
external account, paid API, publication, commit, push or deployment is proposed.

**Research/checks actually performed:** `git status --short` was clean;
`fnm exec --using=22.23.3 npm ls --depth=0` confirmed existing direct versions
and the previously documented optional platform extraneous entries. Read-only
`npm view` queries using `--cache /private/tmp/digital-twin-npm-cache` verified
exact package metadata/peers/dependencies, MIT license and maintainer; registry
modification date October 2, 2026. `use-intl@4.14.9` metadata was reviewed;
`@swc/core@1.16.0` declares an Apache-2.0 license and postinstall script;
`@parcel/watcher@2.5.6` declares MIT and an install script. These scripts are
not authorized to run. The final resolved graph is not yet available/reviewed.
An initial metadata query used npm's unwritable default cache and failed EPERM;
the established temporary-cache query succeeded without changing permissions.
Official docs/repository were read via web; attempted raw `v4.14.9` source URLs
returned 404, so no pinned implementation-source review is claimed.
No installation, build, application test, browser flow or audit was run at this
pre-approval checkpoint. Required acceptance checks remain pending. After approval,
implement only M0-05, verify locale precedence/weights/denials/cache/cookies and
page/query/anchor preservation, run the existing checks and one browser flow,
then record results. M0-06 is the next task after M0-05 is completed.

### M0-04 checkpoint — October 19, 2026 (D12)

**Owner decision:** Explicit Stage B approval authorizes the final revised canonical
CV and first completed course as public/approved sources, including professional
email, LinkedIn, broad location and certificate URL. No deployment, Git commit,
push, paid service or release operation is authorized.

**Tooling decision: existing approved tools suffice.** Reused D09–D11's assessments
and approved local tools with unchanged permissions/scope; installed Node 22.23.3
and direct dependency versions were verified. Reviewed current Skill/tool
availability; no new Skill, plugin, MCP connection, dependency or configuration
was needed. T01/T07/T08 support content/manifest validation and existing checks;
T14 is not applicable to this non-React change. Deferred tools remain inactive.
No new security acceptance or account access was introduced.

The final on-disk CV was checked against the owner's revised facts and wording;
no older draft was reconstructed. Both source files were preserved byte-for-byte.
Registered exactly `canonical-cv` and
`course-ai-engineer-core-track-llm-engineering`. Validators, resolver checks,
152 tests, lint, typecheck, formatting and production build passed. Approval
scope, content revision hashes, privacy/editorial review, exact commands, outcomes
and limitations are recorded in [M0-04 verification](docs/verification/M0-04.md).
M0-04 is Done; all other task statuses and release checklists are preserved.

### M0-03 checkpoint — October 19, 2026 (D11)

**Owner authorization:** Implement M0-03 only, subject to the tooling policy.
**Decision: existing approved tools suffice.** No new installation, connection,
configuration or activation was recommended or performed. Reviewed AGENTS.md,
V1.10's course/publication, privacy and testing requirements, task boundaries and
M0-02 completion/evidence; prerequisite is satisfied. Initial working tree was
clean. Existing files/runtime were inspected rather than assumed from the plan.

| Tools/status and official source/maintainer | M0-03 benefit and recommendation | Scope, permissions, trust/compatibility and cost |
| --- | --- | --- |
| Installed D10-approved Zod 4.6.7, YAML 2.9.1, mdast-util-from-markdown 2.1.0; [Zod maintainers](https://github.com/colinhacks/zod), [Eemeli Aro](https://github.com/eemeli/yaml), [syntax-tree](https://github.com/syntax-tree/mdast-util-from-markdown) | **Strongly recommended/reused:** strict course/source schemas, data-only YAML and AST parsing. No extra parser/converter benefits this task. | Existing project-local runtime dependencies; MIT/ISC, existing TypeScript/Node-compatible versions verified. Local input processing only; no credentials, external content fetch or service fees. Reused D09/D10 provenance, maintenance and dependency review. |
| Installed approved Vitest 5.0.5/Vite 8.3.4, TypeScript/ESLint/Prettier; [Vitest](https://github.com/vitest-dev/vitest), [Vite](https://github.com/vitejs/vite), [Microsoft](https://github.com/microsoft/TypeScript), [ESLint](https://github.com/eslint/eslint), [Prettier](https://github.com/prettier/prettier) | **Strongly recommended/reused:** publication/progress/privacy contract tests, CLI/filesystem checks, types/lint/format/build. T07/T08 mapping. | Existing project-local development scope, pinned Node 22.23.3/npm 10.9.9; permissive licenses and prior setup review retained. Local execution/compute; registry audit queries only, no account or paid API. D08's existing lint chain remains unchanged; no expanded acceptance. |
| Installed T15 Next 16.4.2 bundled docs; Vercel, [official guidance](https://nextjs.org/docs/app/guides/ai-agents) | **Reused approved guidance:** read `node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`. T14 is available/approved but not applicable to non-React code. | Read-only installed documentation; no documentation download or separate Skill. No credentials or service fee. |
| Additional tools/Skills/plugins/MCP integrations | **Not recommended for this task:** no concrete benefit beyond the sufficient existing tools. | Current session Skills and callable tool catalogs reviewed; prior assessments reused proportionately. T16/T17/T18 remain deferred/inactive; no external account or new installation candidate proposed. |

Verified runtime/direct versions using `fnm exec --using=22.23.3 node --version`
and `npm ls --depth=0`; the previously noted optional platform extraneous entries
remain. T01/T07/T08 research and D09/D10 approvals remain valid for unchanged
permissions/scope. No applicable Skill execution, remote connector or additional
approval was needed. Final behavior, actual commands, privacy/date decisions,
known full-audit findings and limitations are recorded in
[the M0-03 verification report](docs/verification/M0-03.md). Real CV/course input,
publication, routes and indexing remain excluded from this task.

### M0-02 checkpoint — October 19, 2026 (D09)

**Owner authorization:** Implement M0-02 only, subject to separate tooling approval.
**Initial decision:** Setup pending after the first request; implementation waited
for the owner decision. **Resolved:** The subsequent explicit approval and completed
setup are recorded in D10. M0-01 remains Done with its original D08 scope; that
temporary acceptance is not extended to new dependency findings or CI.

Read AGENTS.md, the plan and relevant specification Sections 3–7.1, 16.1, 18 and
22–23. Reviewed M0-01 completion and `docs/verification/M0-01.md`; prerequisite is
satisfied. Initial `git status --short` was clean. File inventory confirms no CV
content, parser, contract, validation command or test suite exists. Node 22.23.3
and the ten approved direct package versions were verified using `fnm exec` and
`npm ls --depth=0`. npm also reports two extraneous platform packages
(`@emnapi/runtime`, `@img/sharp-wasm32`); no dependency files were changed.

Reviewed the current session Skill and callable tool catalogs: local execution,
web research, browser control, documentation MCP and plugin management are exposed;
no specialized connected service is needed for this local contract task. Reuse
T01/T07/T08 assessment and T15 guidance. Next 16.4.2 bundled documentation was read
at `node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`; its React/jsdom
example dependencies are unnecessary for parser-only Node tests. T14 is installed
and approved but not applicable to this task's non-React code. T16/T17/T18 and
account plugins remain deferred/inactive. No new Skill, MCP, browser or external
account is proposed. Existing tools suffice for research, but the required
validation/testing dependencies need approval before implementation.

**Proposed exact project-local additions (all strongly recommended for M0-02):**

| Package / official source / maintainer | Purpose and proposed scope | Access, trust, compatibility and cost review |
| --- | --- | --- |
| `zod@4.6.7`; [Zod](https://github.com/colinhacks/zod), Colin McDonnell/Zod maintainers | Runtime dependency: strict CV schemas and built-in JSON Schema export, avoiding a separate converter. | MIT; no runtime dependencies reported. Compatible with existing TypeScript 5.9.3. Public npm download/local execution; no account/key/service fee. |
| `yaml@2.9.1`; [YAML](https://github.com/eemeli/yaml), Eemeli Aro | Runtime dependency: YAML frontmatter with positional diagnostics and duplicate-key validation. | ISC; Node >=14.6, no runtime dependencies reported. Parse data only; disable aliases/custom tags as appropriate. Public npm/local execution, no credentials/service fee. |
| `mdast-util-from-markdown@2.1.0`; [syntax-tree](https://github.com/syntax-tree/mdast-util-from-markdown), unified/syntax-tree maintainers | Runtime dependency: Markdown AST and heading positions without a plugin pipeline or HTML renderer. | MIT, ESM, documented Node 16+ support; ordinary micromark/mdast transitive graph. Parse untrusted content as data, never execute embedded markup. Public npm/local execution; no service fee. |
| `vitest@5.0.5`, `vite@8.3.4`; [Vitest](https://github.com/vitest-dev/vitest), Vitest team; [Vite](https://github.com/vitejs/vite), Vite team | Development dependencies: task-required synthetic schema/hash unit tests; Vite is Vitest's nonoptional peer. Node test environment only, no browser server. | MIT; registry engines accept Node 22.23.3 and peers accept installed Node types. Includes native build tooling through ordinary transitive/platform packages. Public npm/local execution, no credentials/service fee; local compute cost only. No optional UI/coverage/browser tooling proposed. |

Read official package documentation and npm metadata (version, engines, license,
maintainers, dependencies, peers and scripts). Sources additionally consulted:
[Zod JSON Schema](https://zod.dev/json-schema), [YAML API](https://eemeli.org/yaml/),
[Vitest guide](https://vitest.dev/guide/), [Vite guide](https://vite.dev/guide/), and
[version-matched Node TypeScript execution](https://nodejs.org/docs/latest-v22.x/api/typescript.html).
Node's built-in type stripping can run the CLI without adding `tsx`. Direct mdast
parsing is recommended by remark's own documentation when no plugin pipeline is
needed; `unified`/`remark-parse`, `gray-matter` and a JSON Schema conversion package
are not recommended as additional dependencies here. DOM/testing-library packages
and browser tooling provide no benefit for the requested tests. Maintained official
repositories and permissive licenses support selection, but are not a security audit.

**Historical approval request (granted in D10):** Install/configure only these five exact packages and their
ordinary required transitive/platform dependencies, project-locally; add the
validation/test commands and focused Node test configuration. Preserve existing
direct versions and reviewed lint/Next configuration; keep telemetry disabled and
lifecycle scripts disabled. Inspect the resolved graph, install scripts and audits
before execution; unexpected privileges, materially different dependencies or new
security decisions require renewed approval. No global installation, account access,
paid API, publication, commit, push or deployment is proposed. No setup was run.

**Pre-approval verification:** Read-only repository/runtime/package/documentation checks
and successful npm metadata queries only. No implementation tests, build or audit
were run for this checkpoint. After approval, implement parser/schema/normalizer,
versioned JSON contract, synthetic fixtures and CLI; verify duplicate/missing IDs,
real calendar/date ordering, hash determinism and sourceHash convention, private
structured contact rejection and actionable redacted diagnostics. Then run Vitest,
CLI success/failure smoke, typecheck, lint, format and build. Do not create real CV
facts, translations, source publication rules or subsequent-task functionality.

**D07 approved dependency selection — M0-01 only:**

| Proposed item / publisher / official source | Purpose and recommendation | Scope, permissions, costs and review |
| --- | --- | --- |
| `next@16.4.2`, `react@19.3.1`, `react-dom@19.3.1`; Vercel / React team ([Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react)) | **Strongly recommended**, required App Router/server-rendered page. Registry engines/peers accept installed Node 22.12.0 and React 19.3.1. | Project-local runtime dependencies and lockfile; npm registry downloads plus normal transitive/platform-native dependencies. MIT, maintained upstreams; install/build executes third-party code. No account, key or service fee. Disable Next telemetry per command using `NEXT_TELEMETRY_DISABLED=1`; no global configuration. Inspect resolved dependency graph and install scripts before execution; materially different requirements need renewed approval. |
| `typescript@5.9.3`, `@types/node@22.12.0`, `@types/react@19.3.0`, `@types/react-dom@19.3.0`; Microsoft / DefinitelyTyped ([TypeScript](https://github.com/microsoft/TypeScript), [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped)) | **Strongly recommended**, strict type checking and matching runtime declarations. Prefer TypeScript 5.9.3 over registry latest 7.0.2: checked `typescript-eslint@8.56.0` declares TypeScript `<6`. | Project-local dev dependencies/configuration; Apache-2.0 TypeScript, MIT declarations. Public downloads, no credentials/service fee. Runtime remains existing Node/npm; no runtime manager/global installation proposed. |
| `eslint@9.39.5`, `eslint-config-next@16.4.2`, `prettier@3.9.10`; ESLint / Vercel / Prettier ([ESLint](https://github.com/eslint/eslint), [Next.js](https://github.com/vercel/next.js), [Prettier](https://github.com/prettier/prettier)) | **Strongly recommended**, task-required repeatable lint/format commands. ESLint 9 accepts existing Node; latest ESLint 10.13.0 requires Node 22.13+ on the 22 line. | Project-local dev dependencies/configuration and ordinary transitive lint plugins; MIT, maintained upstreams. Public downloads/local source access and code execution, no credentials/service fee. Resolve/pin transitive versions in npm lockfile and check actual engine/peer compatibility before setup. |
| Existing T07/T14/T15 and browser-control surface; no new installation | **Strongly recommended: reuse** approved guidance/local tools; use version-matched bundled docs once installed, and existing browser control for local smoke. | Existing permissions only. No paid API calls, external account connection, new test framework, browser download or deployment. T16/T17/T18 and T04–T06 remain deferred; alternate hosting and unrelated plugins remain unnecessary. |

**D07 historical pre-approval checks and limitations:** Read AGENTS.md, M0-01/adjacent task boundaries,
Section 1 checkpoint/decision history and relevant specification architecture,
layout, privacy and quality sections. `git status --short` returned no changes
before this plan update; `rg --files`/`ls -la` verified no application exists.
`node --version`, `npm --version`, `fnm list` verified the existing runtime.
`npm view` checked exact versions, engines, peers, licenses and framework/lint
dependencies. The initial sandboxed metadata query failed with cache EPERM;
the approved metadata-only retry succeeded. No cache ownership changes were made.
Official Next installation, AI-agent/bundled documentation and telemetry guidance,
Node release information and public npm metadata were consulted. Actual bundled
docs, transitive graph/scripts, security audit, clean install, build, type/lint and
browser smoke remain pending. No packages were installed or configured, no
application files were created, and no AI/provider/database/deployment operations
were performed. Existing tools suffice for research; required application
dependencies do not yet have setup approval.

**D07 approved setup/use results — October 19, 2026:** All ten direct package
versions match the explicit owner approval; install/configuration is project-local.
The sole resolved lifecycle-script package was `unrs-resolver` (postinstall delegates
to `napi-postinstall`); its script/helper were inspected, and all lifecycle scripts
were skipped. Normal npm platform dependencies sufficed for actual build/lint use.
`npm ls --depth=0` confirmed every approved version and reported `@img/sharp-wasm32`
and `@emnapi/runtime` as extraneous optional-platform entries even after `npm ci`;
both have locked entries in the ordinary sharp dependency tree, not added direct
tools. No global setup, account access or paid operations occurred.

T15 was actually used at `node_modules/next/dist/docs/` in installed Next 16.4.2:
`01-app/01-getting-started/01-installation.md`, `03-layouts-and-pages.md`,
`01-app/03-api-reference/05-config/02-typescript.md`, `03-eslint.md`, and
`01-next-config-js/agentRules.md`. Used their manual layout/page, generated route
types, flat ESLint and agentRules guidance. T14 informed keeping page/layout as
Server Components with no client state, third-party scripts or shared mutable
request state. No extra Skill/MCP/browser tooling was installed or activated.

**Historical compatibility finding (resolved by the follow-up below):** The ordinary transitive
`@typescript-eslint/visitor-keys` requires `eslint-visitor-keys@^5.0.0`; checked 5.0.0
and resolved 5.0.1 both exclude installed Node 22.12.0. This corrects the initial
metadata-only compatibility assessment; direct engine checks were insufficient.
All CLI checks pass but supported-runtime acceptance is not proven. An asynchronous
owner question proposes official Node 22.23.3 with bundled npm 10.9.9 via existing
fnm, user-local install with no default change; permission is pending. Release
metadata was read from `https://nodejs.org/dist/index.json`. This runtime is not an
approved additional package or an installed tool. Browser smoke is separately
blocked by the unavailable browser-control surface. Full-audit development-chain
findings and ESLint support notice are retained without an unauthorized downgrade;
production-only audit is clean. Actual command results are recorded on M0-01.

**D07 follow-up resolution — October 19, 2026:** The owner explicitly approved
Node 22.23.3 installation/use through existing fnm, without changing unrelated
projects' default, and authorized investigation of audit and browser blockers.
Existing `fnm 1.39.0` installed only official Node 22.23.3/npm 10.9.9 from
`https://nodejs.org/dist`; release notes/index and SHA-256 were verified and the
installed executable matched the verified archive's binary. Used
`fnm exec --using=22.23.3` for project commands. `fnm list` before/after retained
`v22.12.0 default`; no shell configuration/default alias changed. `.nvmrc`,
package engines/packageManager and lockfile root metadata now match the approved
runtime; every resolved dependency entry and all ten direct package versions
remain unchanged. Final verification confirmed all 43 task blocks retained,
all 42 subsequent task blocks and all MVP/V1 checklist text unchanged, matching
AGENTS.md/specification bytes, consistent runtime pins, and existing evidence
artifacts. Final formatting and `git diff --check` passed. A fresh `npm ci --ignore-scripts --no-audit --no-fund
--engine-strict --cache /private/tmp/digital-twin-npm-cache` succeeded without
engine warnings; build/type/lint/format checks all passed under that runtime.

Reused T14 to review the unchanged Server Components and T15's installed
Next 16.4.2 ESLint/agentRules docs. Browser-control inventory remained empty, but
installed Chrome 155.0.8059.80 was found in `/Applications`; its existing headless
CLI completed the required local production-page smoke with an isolated temporary
profile. DOM, screenshot and logs were inspected; visible expected content and no
blocking page errors, with nonblocking host/browser-background diagnostics noted.
No browser package/binary, extension, service or external account was installed or
connected. The test browser and task-owned server exited after verification.
This resolves the earlier tool-surface blocker without adding another test stack.

Full audit still returns five high-severity entries from one braces advisory;
production-only audit returns zero. Installed source and instrumented actual
lint/build runs observed zero fast-glob/brace calls; an in-memory rootDir glob
positive control observed both calls. No upstream braces patch exists in the
checked advisory/registry. Transitive refreshes do not fix it; npm's suggested
`eslint-config-next@14.2.35` downgrade requires ESLint 7/8 and conflicts with the
approved ESLint 9. No forced fix, direct dependency change, or custom patch was
applied. **Historical pending decision, now resolved by D08:** the owner explicitly
accepted the documented, bounded temporary local lint-tool risk while retaining
locked versions and the required safeguards/deadline. No package remediation or
CI exception was authorized. The full five-package/range/reachability/fix
analysis, exact commands/results and textual browser verification are in
[the M0-01 verification report](docs/verification/M0-01.md). Runtime/browser
verification is complete; D08 resolves the final security disposition. No other
M0-01 blocker remains.

**D08 closure verification — October 19, 2026:** Existing approved tools suffice;
no new setup or application changes. Reviewed the recorded successful locked
installation, build/type/lint/format and actual Chrome smoke evidence, including
the screenshot inspected during verification (now documented textually). Rechecked Node 22.23.3/npm 10.9.9, project pins, installed direct
versions against the lockfile and unchanged approved lint/Next configuration.
Refreshed production audit returned zero findings (exit 0); full audit retained
exactly five high entries for the accepted advisory/chain (exit 1), with no
suppression. D08 resolves the final blocker and M0-01 is Done. Closure changes are
limited to this plan, the verification report and README status/exception links;
no dependencies/configuration, source code, other tasks or release criteria change.
Final document-formatting, whitespace and exact preservation checks passed.

**T14 setup/use evidence:** Reviewed official Skill/install instructions and the
bundled installer's download/copy behavior, then installed only the selected
Skill at the pinned revision. Its 76 regular Markdown/JSON files contain no
executables or symlinks. No upstream README authoring/build commands were run.
The first sandboxed native discovery probe exited before initialization; the
approved retry outside the sandbox verified discovery without starting a model
turn or implementation task. Loaded installed SKILL.md and representative
`server-no-shared-module-state`, `server-serialization` and
`bundle-defer-third-party` rules: a read-only usage check identified request-local
state and minimal client props as relevant guidance, while optional analytics and
private shared caching remain constrained by the specification. No application
code was written. Use `$vercel-react-best-practices` explicitly or select it when
relevant; [Codex discovery guidance](https://developers.openai.com/codex/skills/)
loads project `.agents/skills/`. It will be available on the next turn; refresh or
restart Codex if a particular UI's cached list does not update. SKILL.md SHA-256:
`71ed7794962fa6e803ee83030517b5b93a9f70fbfeb431ec4535c5480a8d8355`.

Current checkpoint: T14 setup verified; T15 guidance approved; T16/T17/T18
and T04–T06 deferred. D07 authorizes M0-01 implementation and the exact project-local dependency
setup recorded above; implementation checks are recorded on M0-01. Runtime
compatibility and browser verification are complete; the investigated lint-tool
security disposition is accepted under D08 for M0-01 local tooling only. No paid API calls, external connections or deployment
are authorized.

### Adaptive RAG context maintenance tooling checkpoint

December 8, 2026. Reuse the approved Node and Vitest environment, pinned local
Python and tokenizer for corpus preparation, existing GitHub validation, and
the project review and M2-13 publication tools. Reviewed the Gemini and Voyage
pricing references against the approved configuration, and the protected GitHub
status-check procedure against the existing workflow. Existing tools suffice
within their established permissions. See [focused verification](docs/verification/adaptive-rag-context-capacity.md)
for M1-12, M1-13 and M2-13 evidence.

December 9, 2026. For the grounded draft correction, verify the existing
Gemini model and streaming endpoint against the official Gemini Developer API
documentation. Reuse the approved Node and Vitest fixture environment and the
existing M2-13 review tools. The same tools and permissions suffice.
[Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) ·
[Streaming endpoint](https://aistudio.google.com/api-reference/generate-content/stream-generate-content) ·
[Structured output constraints](https://aistudio.google.com/docs/structured-output#schema-support)

### 1.7. Post-MVP Tooling & Skills Assessment

Reviewed December 4, 2026 before defining M2–M4. Inspected the session's exposed
Skills, plugin/MCP tool catalog, repository tooling, prior setup evidence and
official sources. Official documentation access is available. The catalog
exposes no connected GitHub, Supabase or Vercel execution tools for this task.
Existing Git, Node/npm and uv report Apple Git 2.50.1, Node 22.23.3,
npm 10.9.9 and uv 0.12.3. The locked Next.js docs, `playwright-core` and Python
environment are present locally. Historical evidence verifies the scoped hosted
Actions/Vercel path and selected tools. It does not show current remote
entitlements, credential validity or available retention. This planning review
used no account or provider credentials. GitHub CLI, standalone Vercel CLI and
`psql` were not on the inspected PATH. Vercel CLI is pinned in the verified job.

| Tool / availability | Purpose and task mapping | Scope, permissions, risk and cost | Recommendation |
| --- | --- | --- | --- |
| T19 · Native project Skills, OpenAI. Codex CLI 0.174.0 present. `update-cv`, `manage-courses`, `publish-content`, `manage-projects` are planned. [Codex Skill discovery](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) · [Codex CLI source and Apache-2.0 license](https://github.com/openai/codex) | M2-04, M2-11, M2-12, M3-08. Turn short owner requests into guarded, repeatable workflows. | Repo scope. Native discovery loads `.agents/skills/<name>/SKILL.md` from the cwd up to the repo root. First-party mechanism with no additional install, connector or separate service fee. Instructions run under the session's existing permissions and data rules. Author workflow Skills locally and keep them English, small, reviewed and script-backed. Preserve existing approval gates. | **Strongly recommended** after implementation authorization. |
| T14/T15 · React Skill and bundled Next.js 16.4.6 docs, Vercel. Installed and previously approved. [Vercel agent-skills](https://github.com/vercel-labs/agent-skills) · [Next.js source](https://github.com/vercel/next.js) · [Next metadata routes](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) | M2-04, M2-08, M3-06, M4-01, M4-02. Real components, localized routing and crawler files. | Project scope. MIT upstreams. Read relevant pinned rules/docs and actual code. The version-matched docs govern implementation with existing permissions and tools. | **Strongly recommended** reuse. |
| T20 · Local Git review/isolation, Git project. Git and existing diff/read tools available. [Git worktree](https://git-scm.com/docs/git-worktree) · [Git source and GPL-2.0 terms](https://git-scm.com/about/free-and-open-source) | M2-04, M2-08, M2-12, M3-04–M3-06, M3-08. Compare small changes, isolate review inputs and pin a selected source revision. | Local repo scope. No credential/fee for local Git, no new install. Worktrees share Git metadata. Use private directories and control transfers. GitHub reading needs owner-authorized repository access and scope; Prefer an existing checkout with current permissions. | **Strongly recommended** reuse. |
| T21 · Locked application and verification tools. Microsoft Playwright, Astral uv, Vitest/pytest and existing project TypeScript/Python entry points. [Playwright](https://github.com/microsoft/playwright) · [uv](https://github.com/astral-sh/uv) · [Vitest](https://github.com/vitest-dev/vitest) · [pytest](https://github.com/pytest-dev/pytest) | M2-01–M2-03 and M2-09/M2-10, M3-05–M3-07, M4-01–M4-06. Reuse local PDF checks, contextual Python tests, isolated database fixtures and browser smoke. | Project-local locked paths. Playwright uses Apache-2.0, uv MIT/Apache-2.0, and Vitest and pytest MIT. No new framework. Use existing browser/prepared isolated database only in the approved test scope. Do not incur provider calls in baseline checks. Future setup or network use follows Section 1.4. | **Strongly recommended** reuse. |
| T22 · Existing protected Actions, Vercel release tools and restricted Supabase/Voyage/Gemini/Upstash paths. GitHub, Vercel and existing providers. [Actions manual dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) · [Vercel staged promotion](https://vercel.com/docs/deployments/promoting-a-deployment) · [Approved service constraints](docs/hosted-mvp-release.md#free-tier-fit-and-optional-changes) | M2-03, M2-10, M2-12, M3-07 and M4 operations. Real artifact/rollback evidence, read-only RPC verification, current credential and provider limits. | Existing project/account scope. Managed terms and existing pinned tooling. Restricted credentials with owner-operated actions where required. Recheck account allowances, expiry, retention, privacy and spending before related execution. Provider calls, hosted rehearsal, promotion and operational changes each require applicable authorization. | **Strongly recommended** reuse within existing authority. No upgrade or new plan. |
| Optional candidates · GitHub CLI or GitHub MCP, GitHub. CLI absent from PATH. Official MCP source reviewed, with no active connection in this session. [GitHub CLI source](https://github.com/cli/cli) · [GitHub MCP server](https://github.com/github/github-mcp-server) | Possible M3-04 repository inspection or M2-10 workflow convenience if a concrete access gap arises. | MIT, maintained upstreams. Local CLI install and repo access, or local/container/remote MCP setup plus GitHub authentication. Read-only MCP mode still exposes selected private data through network tools. Adds credential scope, remote processing and maintenance. Review service eligibility/payment requirements if reconsidered. | CLI **optional** if needed. MCP **not recommended** for current scope. Neither approved for setup. |
| Optional candidates · Additional SEO, test automation, CMS or diagnostics integrations. Built-in creator/installer and Sites/Pages capabilities are visible in this session. | No unmet tooling need for M2–M4. | Extra hosted services, publication paths or generated assets would add accounts, permissions, maintenance or data flows. Local code-backed workflows and existing checks already cover the planned work. | **Not recommended** for current scope. |

The current session lists the existing repository Skill
`vercel-react-best-practices` at its project path. Section 1.6 records its
previous native discovery as enabled with repository scope. Official discovery
documentation agrees with the existing layout. In implementation, verify
native listing and invocation for the new names in a fresh session in the
owner's supported Codex client, including non-English requests. Keep the four
Skills free of embedded credentials and use deterministic project scripts for
validation, indexing and publication. Skill discovery or invocation provides no
extra permission. No new Skill was created or activated for this plan.

**Decision register:** D170 records the owner's December 4 roadmap direction and
documentation-only authorization. Existing approved tooling suffices for the
proposed work. T19 plans four repo-authored Skills and requests no installation.
T20–T22 recommend existing paths within prior scopes. The assessment grants no
new tool, service, credential, hosted operation or provider authorization.
Record exact future decisions and setup evidence here under Section 1.4. The recommended first implementation task uses available local tools.

**D171 approval with refinements:** The owner approved the V1.11 scope, roadmap
mapping and four planned repository Skills. The owner directed CV page and PDF
review first, an early publication feasibility check, lightweight tooling and
approval handoffs, and a documentation-only commit and push. Implementation and
hosted release operations remain for separate authorization.

### 1.8. Reusable implementation and remaining gaps

| Area | Verified in repository or accepted evidence | Planned delta |
| --- | --- | --- |
| CV and translations | Canonical parser/Zod and stable IDs, three Git-versioned bundles, `translate:cv` field synchronization, draft and release validators, readable `review:translations`, exact field and bundle review hashes. [Editorial workflow](README.md#cv-locale-bundles-and-editorial-review) | Scope natural-language edits and show actual local draft views. Public `getPublicCv` requires approved current bundles. The existing derived Markdown review is text-only. |
| Courses | Manifest gate, authoring template, structured modules and real progress/completion/exercise evidence, optional approved certificate, localized course pages and anchors. [Course authoring](README.md#course-validation-and-publication-contracts-m0-03) · [M0-08 evidence](docs/verification/M0-08.md) | Private visual review for unapproved additions and changes, managed withdrawals and Skills. |
| PDF and preview | Shared CV print component, local/CI Playwright A4 generation, fingerprinted files, exact manifest and final-build delivery check. Protected accepted staging. `reuse_pdfs` in the MVP stage script verifies bytes from a specific accepted artifact. [PDF verification](docs/verification/M1-03.md) · [Hosted preparation](docs/verification/M1-18.md#accepted-standalone-release) | Local candidate PDFs, reusable inputs and generalized per-locale verified reuse across routine revisions. Current public print/PDF paths require approved translations. |
| Ingestion and releases | Canonical CV/course Python normalization, ordered contextual groups, Voyage `voyage-context-4`/1024, PostgreSQL/pgvector with immutable versions/ready releases and guarded publication/read-back. `index_corpus` reuses an identical ready release. Changed releases currently plan all groups. [First real publication](docs/verification/M1-07-first-real-publication.md) · [Indexing operations](docs/indexing-setup.md) | Complete group-aware incremental reuse, bounded publication plan, safe multi-attempt lifecycle and approved project adapter. |
| Runtime retrieval and citations | Restricted release/fingerprint-scoped RPC, current publication filtering, server-resolved localized CV/course citations with actual anchors, Gemini and six accepted multilingual cases. [RPC](docs/retrieval-rpc.md) · [Citations](docs/verification/M1-10.md) · [Evaluation](docs/verification/M1-16.md#live-result-and-final-acceptance) | Project evidence kind/anchors and focused changed-case evaluation. Hosted fixed-vector RPC/grant read-back and TypeScript integration are reusable diagnostics. No supported general-purpose semantic inspection CLI or online Inspector. |
| Release and recovery | Protected Actions path, exact D97 corpus read-back, verified prebuilt upload, staging with no custom alias, owner-operated promotion, protected chat-disabled fallback. Hosted scripts pin specific corpus IDs, revisions and artifacts for M1, with 14-day Actions artifacts. [Accepted production evidence](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance) · [Recovery runbook](docs/hosted-mvp-release.md#5-stop-revert-or-deactivate-chat) | Generalize receipt-bound preparation/reuse, protection, promotion and rollback eligibility. Establish recovery when retained artifacts have expired or an old deployment contains revoked content. |
| Spending and credentials | Request and provider ceilings, counted Gemini input, shared Upstash admission and persistent spending ledger, fail-closed paths, JWT renewal and safe owner read-back. [Spending evidence](docs/verification/M1-12.md) · [Runtime JWT renewal](docs/hosted-mvp-release.md#issue-and-renew-the-restricted-runtime-jwt) | Document routine credential and quota maintenance and address observed diagnostic gaps. Preserve open terms and provider-audience findings. |
| Portfolio and tooling | Existing home/CV/course presentation, locale/theme navigation, `TwinNetwork` visualization and native project Skill. [Lighthouse and owner acceptance](docs/verification/M1-19.md#owner-acceptance-and-focused-lighthouse-review) | Conditional approved projects, project preview and source contract, four workflow Skills, and sitemap/robots. |

## 2. Scope, ownership, and execution rules

### 2.1. Product boundary

M0–M1 are the accepted technical MVP baseline. The new V1 scope prioritizes
revision-bound CV/course maintenance and coordinated publishing, generic
approved projects from selected local/GitHub repositories, and essential
operations. Gemini remains the configured provider. Publication requires
editorial approval and distinct release authorization. No real project is
preapproved or needed for technical acceptance.

Outside V1: raw repository ingestion and synchronization, automatic Udemy
access, arbitrary file/URL ingestion, PDF/DOCX source adapters, online Python,
visitor registration, durable chat history, browser reindexing and private
exports. See Section 3.2 for the optional backlog and owner decisions.

### 2.2. Non-negotiable rules

- English engineering artifacts; localized product data in `pt-BR`, `it-IT`,
  `en-US`; one canonical CV; reviewed derived translations.
- Only `sources.yaml` authorizes source publication. `learningStatus` describes learning.
  The authoring template never enters registration, routing, translation, or RAG.
  Isolate draft previews and verify the exact approved revision before release.
- No invented professional/course facts, completion dates, certificates, metrics,
  or project evidence. Specification examples are not approved content.
- Exclude personal telephone information at the source, in outputs, logs, and
  metadata. No hidden/private phone field in the public CV. Use synthetic privacy
  fixtures, approved professional channels, and real-content editorial review.
- TypeScript serves requests; Python owns offline ingestion/evaluation. LangChain
  is preferred only where it preserves contracts and reduces work.
- Build/render never calls external AI or mutates the corpus. PDFs are static CI
  assets; production functions never run Chromium. Course changes alone do not
  change CV PDF fingerprints.
- Published revisions stay immutable; ready-release and current-public-approval
  filtering apply server-side. No public release selector or model selector.

### 2.3. Human inputs and external dependencies

| Dependency | Needed by | Owner input or operational evidence |
| --- | --- | --- |
| H1 — CV facts and professional contacts | M0-04, M2-04 | Existing accepted baseline. New facts or contact changes need explicit owner evidence and review. Use synthetic data for technical cases. |
| H2 — Course facts, rights and actual progress | M0-04, M2-08 | Existing approved course. New courses or updates need copyright-safe summaries and actual learning/exercise evidence and approved links. |
| H3 — Localized content | M0-06, M2-04, M3-05 | Review affected locale fields on the exact candidate. Keep labeled original-language syllabi. |
| H4 — Provider access and cost | M1-05, M1-11, M1-16, M2-01, M4-03 | Existing Gemini/Voyage architecture. Check current availability, terms, audience, quotas, pricing, bounds and authorization before any changed live operation. |
| H5 — Isolated and hosted database | M1-06–M1-08, M2-01–M2-03, M3-07 | Existing least-privilege hosted path and prior isolated PostgreSQL/pgvector evidence. Verify authorized isolated access and restricted roles before affected integration. |
| H6 — Distributed limits and ledger | M1-12, M2-10, M4-03, M4-06 | Preserve the accepted Upstash controls and ledger. Fail closed or use the eligible chat-disabled fallback if critical limits cannot be enforced. |
| H7 — Protected Actions | M1-17–M1-19, M2-10 | Protected hosted runs and artifacts were verified for M1-18/M1-19. Recheck exact remote revision, repository protection, access, artifact retention and job allowances before authorized execution. |
| H8 — Web Inspector owner identity | Optional former M3-01–M3-03 | Historical dependency. Owner OAuth/allowlist and protected server authentication are deferred with the Inspector. |
| H9 — Vercel project/domain | M1-19, M2-03, M2-10, M4-06 | Preserve the accepted project, domain and protection. Verify existing scope and account conditions before authorized staging, promotion and rollback. Keep owner-operated steps. |
| H10 — Selected project access and disclosure | M3-04–M3-08 | Only the owner selects real projects and authorizes repository access, material sent to Codex, public recruiter and technical content, provenance, assets and links. CV inclusion is a separate owner decision. Technical rehearsals use synthetic fixtures. |

Local design, fixtures and deterministic checks can proceed independently
when implementation is authorized. Do not copy credentials into prompts,
logs or evidence. Address a material change in privacy, cost, architecture or
access before the affected action.

### 2.4. Task conventions and definition of done

Each task below has an epic, milestone, priority, direct prerequisite IDs, effort,
bounded steps, exclusions, output/acceptance, verification rationale, and completion
signal. Dependencies are a directed acyclic graph; transitive prerequisites need
not be repeated. `None` means no implementation prerequisite, not unrestricted
execution authority. Txx references select assessed assistance only where useful;
Section 1.4 applies to every task and requires decision/setup evidence before
using proposed new tools. Update Assistance/evidence with approved tool IDs without
adding artificial installation tasks or changing product acceptance criteria.

All revised M2–M4 tasks start `Not started`. Preserve the historical M0–M1 statuses. In an authorized phase use `In progress`,
`Blocked` with a concrete missing dependency, and `Done` only with recorded evidence.
For every task, done means its stated observable criteria pass, affected checks
pass, no unrelated scope is added, engineering text is English, and any new user
or operator behavior is documented where indicated. Record actual command/test
paths, outputs or CI links, and limitations in the task's evidence field when
implemented. Evidence for the revised tasks is **pending**. Planned paths are not
existing files or claims of executed checks.

Apply the mandatory [test evidence retention policy](AGENTS.md#test-evidence-retention-policy)
when recording task completion: verification normally needs concise textual
records, not committed screenshots. Follow Section 5 for evidence references.

Effort estimates are focused engineering hours including the task's checks and
necessary documentation, excluding editorial/account waiting and paid-provider
approval. Re-estimate after initial tool compatibility checks; they are not dates
or delivery commitments. P0 is required for MVP; P1 completes V1. No P2 backlog
implementation is included.

### 2.5. Estimate basis and integration contingency

The revised estimates cover focused engineering, the named verification and
necessary documentation. They exclude owner/editorial waiting, acquisition
of access, or optional backlog work. They total **100–161 engineering hours**.
If a separate 10–15% integration contingency is used, apply it once to the
remaining scope. Re-estimate after the first preview, isolated release checks
and authorized hosted rehearsal. These ranges are estimates for planning.

## 3. Epics, milestones, and dependency order

| Epic | Responsibility | Milestones and tasks |
| --- | --- | --- |
| E1 — Foundation and editorial workflow | Factual source contracts, localization, exact-revision review and maintenance | M0-01–M0-06, M2-04, M2-08, M2-11, M2-12, M3-05 |
| E2 — Public presentation | Portfolio/CV, courses, approved projects, preferences, accessibility and crawlability | M0-07–M0-09, M3-06, M4-01, M4-02 |
| E3 — Static PDF delivery | A4 print, verified immutable artifacts, candidate review and reuse | M1-01–M1-03, M2-09 |
| E4 — Offline knowledge and corpus | Approved-source adapters, ordered context groups, storage, immutable releases and recovery | M0-10, M1-04–M1-08, M2-01–M2-03, M3-07, M4-05 |
| E5 — Runtime retrieval and assistant | Restricted retrieval, citations, provider/limits, transport/UI and quality evidence | M1-09–M1-16, M3-07 |
| E6 — Curated project portfolio | Owner-selected repository evidence, localized presentation and review | M3-04–M3-06, M3-08 |
| E7 — Delivery and operations | CI, protected promotion, recovery and operational maintenance | M1-17–M1-19, M2-10–M2-13, M4-03, M4-05, M4-06 |

| Milestone | Exit behavior and boundary evidence | Estimated engineering effort |
| --- | --- | --- |
| M0 — Usable foundation | Accepted localized portfolio/CV, real course and anchors, themes and offline normalization. Evidence remains on M0 tasks. | Completed |
| M1 — Functional MVP | Public website, PDFs and grounded Gemini chat accepted December 2, 2026. Preserve the MVP checklist and unresolved findings. | Technically completed |
| M2 — Content Management & Publishing | Original scope and [integrated rehearsal](docs/verification/M2-12.md) accepted. The owner accepted [M2-13 routine operations](docs/verification/M2-13.md#operational-acceptance-for-routine-publication). | Completed |
| M3 — Projects & GitHub Integration | Pinned review, curated localized projects, project publication and maintenance, and verified multilingual citations. [Owner acceptance](docs/verification/M3.md#owner-acceptance-and-m3-completion). | Completed |
| M4 — Maintenance & Operational Improvements | Basic crawler routes and the [owner guide](docs/owner-guide.md) implement the accepted [remaining scope](#remaining-v1-scope-review). | Complete. [V1 technical release verified](docs/verification/M4.md#production-publication-and-v1-technical-completion). |

Recommended order:

1. Start **M2-04** with the read-only publication feasibility review in
   Section 3.3, then prove local CV preview with strict public approval.
   Prefer **M2-09 immediately next** so the CV page and PDF handoff is complete
   before **M2-08** course review. The dependency chain for corpus work remains
   M2-01 → M2-02 → M2-03. Both lines join at M2-10 for protected publication,
   then M2-11 for integrated Skill discovery and M2-12 for the joined rehearsal.
   Review the owner-requested M2-13 extension before starting M3.
2. Follow M3-04 pinned repository inspection → M3-05 contract/locales → M3-06
   actual page and conditional discovery → M3-07 retrieval/citations →
   M3-08 Skill/handoff. A real project decision is optional and separate.
3. The [M4 scope review](#remaining-v1-scope-review) recommends M4-01 followed
   by M4-06. Reuse accepted usability, spending and diagnostics evidence.

### 3.1. Prior-to-revised roadmap mapping

M0-01–M1-19 and their task evidence are preserved. For the prior task
definitions, see `git show b9e2650:IMPLEMENTATION_PLAN.md`. Retired IDs stay
reserved. Optional backlog items require separate authorization.

| Former task | Revised disposition |
| --- | --- |
| M2-01 — Context fingerprints and embedding reuse | Retained as M2-01. |
| M2-02 — Atomic, concurrent release preparation/promotion | Retained as M2-02 for corpus admission. Hosted staging and promotion go to M2-10. |
| M2-03 — Rollback, retention and cleanup | Retained as M2-03 for eligibility, retention and withdrawal. Automatic destructive cleanup is deferred. |
| M2-04 — Editorial translation automation | Retained as M2-04 and expanded to exact CV review. New M2-08 adds course review and M2-09 covers candidate PDFs. |
| M2-05 — OpenAI alternative | Optional backlog, superseded as a V1 requirement (AC-07). |
| M2-06 — Expanded multilingual evaluation | No standalone expansion. Keep the baseline and fold affected cases into M2-12, M3-07 and provider maintenance in M4-03. |
| M2-07 — CLI retrieval inspection | M4-05 starts with existing-tool sufficiency. A new arbitrary-query CLI needs a demonstrated gap. |
| M3-01 owner web authentication, M3-02 inspection API, M3-03 Inspector UI | All optional backlog, superseded as V1 requirements. AC-09 now covers the generic project capability, M3-04–M3-08. |
| M4-01 SEO, M4-02 accessibility and cross-browser usability, M4-03 observability and failure limits | IDs retained with basic crawlability, changed-flow improvements and practical provider and log maintenance. |
| M4-04 — Coordinated release and rollback | Operational controls move forward to M2-02/M2-03/M2-10 and their M2-12 rehearsal. Concise renewal/recovery documentation and integrated V1 evidence go to M4-06. |
| New owner workflow tasks | M2-09 completes CV/PDF review before M2-08 extends review to courses. M2-11 verifies the three M2 Skills together and M2-12 covers the end-to-end handoff. M3-04–M3-08 add the generic project capability and fourth Skill. |

### 3.2. Optional backlog and decisions still open

Optional backlog: the OpenAI alternative behind `LLMProvider`, authenticated
read-only online RAG Inspector, online CMS/admin editor, automatic GitHub
synchronization/webhooks, advanced or hybrid retrieval and reranking without a
demonstrated need, speculative infrastructure, and automatic destructive
cleanup. No related features are implied by tool availability or counted toward
V1 delivery. The earlier web Inspector security requirements and OpenAI
provider contract still apply if either is later authorized.

- **Owner review and implementation** — Begin only with separately authorized
  implementation. Confirm factual changes and progress with the owner. One clear
  owner message can approve and authorize publication of the exact reviewed
  revision. Select real projects and their disclosure/asset scope
  only when ready. Work with synthetic evidence can proceed when implementation
  is authorized without selecting a real project.
- **Preview/approval binding** — Confirm the simplest nondeployable loopback
  entry and isolated workspace in M2-04, and the candidate PDF retention and
  verification handoff in M2-09. Packaging must prove draft exclusion and must
  keep the current approval/hash contract. Resolve any proposed change to
  authority, permissions, privacy or retention with the owner before adopting it.
- **Hosted continuity and withdrawals** — M2-02/M2-03/M2-10 must establish how
  the restricted publisher, ready release, live approval snapshot and static
  deployment move together under the existing plan. Verify the available
  same-artifact staging/promotion/rollback path, recovery if retained inputs
  expire, and urgent removal when the old static artifact is ineligible. A
  complete synthetic rehearsal needs no public deployment. Owner action and
  separate authorization are required for hosted/provider work.
- **Commercial, privacy and provider audience** — Keep the Vercel Hobby
  eligibility and processor-terms finding, Voyage opted-in visitor-text
  retention/use and applicable safeguards, and Gemini public-audience/billing
  conditions open. Retain the owner's recorded operational acceptance and its
  evidence limits. Validate applicable terms, free-tier/allowances, billing
  method/subscription, recurring and variable costs, data handling, credentials,
  scope and maintenance before activating any material integration or change.
  There is no default paid upgrade. Keep distributed spending controls and
  preserve owner-operated execution. [M1-19 findings](docs/verification/M1-19.md#final-owner-decision-and-smoke-disposition) ·
  [Public acceptance](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)

### 3.3. Early M2 publication feasibility

M2-04 begins with a short, read-only review of this proposed path against the
repository and hosted runbook. Record the intended owner actions and any
material gap before substantial preview implementation. Reuse the existing
accounts and release infrastructure. This is part of M2-04, with the release
preflight and execution checks owned by M2-10. No hosted action is needed to
review the path.

1. **Owner-operated corpus update.** Reuse the guarded Python indexing and
   publication logic with an authorized, owner-controlled PostgreSQL connection
   and existing scoped indexer/publisher roles. Keep database write credentials
   out of the web runtime and Actions deployment job. The runtime JWT and
   publishable key are for read-back only. The existing hosted transfer was
   specific to D97. Confirm how to use the scoped writer for a new approved
   revision before treating routine publication as available. M2-02 rehearsed
   exact corpus admission and recovery on the isolated database. Hosted
   migration and writer authorization remain pending. [Admission evidence](docs/verification/M2-02.md)
2. **Receipt-bound Actions and Vercel.** Replace the D97 and MVP-specific
   revision and artifact constants with an exact approved revision and a
   receipt containing the ready corpus ID, embedding fingerprint, PDF identity
   and prebuilt artifact digest. Reuse protected manual dispatch and protected
   unaliased staging. Keep the existing authenticated owner promotion path
   and confirm the same deployment will be promoted. No independent deploy.
3. **PDF artifact availability.** The current Actions artifact retention is
   14 days. Prefer verified approved candidate or retained PDF bytes. Confirm
   the owner-controlled location for the matching approved artifacts and
   receipts. M2-09 documents an owner-only archive outside the checkout with
   the matching PDFs, manifest and final receipt grouped by exact release
   revision. Check current inputs, paths, manifest and digests before reuse.
   If a required artifact cannot be verified or recovered after expiry, render
   from the exact approved inputs. Repeat visual review only where presentation
   inputs materially change or visual equivalence cannot be established.
4. **Credential and limits readiness.** In M2, account for the scoped expiring
   Vercel token and owner scope, the trusted Supabase signer and restricted JWT
   renewal path, indexing scope, and existing Voyage/Gemini/Upstash access and
   limits relevant to the operation. Check planned embedding requests/tokens
   against the authorized bound and current pricing. Check the runtime pricing
   table and its validity deadline before a chat-enabled release. Confirm
   required credentials and pricing stay valid through cutover, or use the
   documented renewal path, in M2-10 under an authorized scope. M4-06
   consolidates recurring renewal guidance.
5. **Current restrictions.** Preserve documented owner-operated steps and
   unresolved privacy, contractual and provider-audience findings. Reuse the
   existing decisions and evidence. Revisit only a concrete change in terms,
   eligibility, scope or risk affecting the operation. No general privacy
   investigation, provider switch or paid upgrade is needed for the plan.

[Hosted operator runbook](docs/hosted-mvp-release.md) ·
[Accepted production record](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)

This order describes prerequisites. It grants no implementation, release,
provider, account or delegation authority.

The M2-03 isolated rehearsal verifies durable whole-source and partial
withdrawal, retained corpus preservation and a fail-closed eligibility check
for one exact artifact. Before hosted use, authorize and apply the admission
and revision-withdrawal migrations in order, establish the scoped writer and
the target-bound read-back path, and recheck current protection, aliases,
artifact availability and credential validity. Static withdrawal uses the
owner-operated Vercel procedure. M2-10 owns coordinated integration.
[Rollback evidence](docs/verification/M2-03.md) ·
[Urgent withdrawal runbook](docs/hosted-mvp-release.md#withdrawal-and-retained-deployment-eligibility-m2-03)

## 4. Implementation tasks

### M0 — Usable foundation

#### M0-01 — Run a minimal server-rendered website

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** None · **Effort:** 3–5 h.

- **Governance prerequisite:** Complete Section 1.4's tooling checkpoint and obtain separate owner authorization for M0-01; `None` above refers only to implementation task dependencies.

- **Objective/output:** A real Next.js page and repeatable local build/type/lint commands.
- **Files:** `package.json`, npm lockfile, runtime pin, `app/layout.tsx`, `app/page.tsx`, TypeScript/ESLint/Prettier config, `.gitignore`, `README.md`.
- **Steps/bounds:** Select compatible supported Node/Next/React/strict TypeScript versions; configure only used dependencies; serve a semantic page. Document startup and protect env/generated private files. No provider, DB, auth, or speculative directories.
- **Acceptance:** Fresh locked install can run the page and build without AI credentials; no fabricated biography appears.
- **Verification/rationale:** CLI build/type/lint plus browser smoke detects bootstrap/render errors; no trivial component test.
- **Done/evidence:** October 19, 2026: bootstrap implementation and approved ten-package setup retained; follow-up resolves Node/browser blockers. Official Node 22.23.3/npm 10.9.9 installed through existing fnm and pinned project-locally, with official archive checksum/binary match; unrelated default remains 22.12.0. All resolved dependencies unchanged. `fnm exec --using=22.23.3 npm ci --ignore-scripts --no-audit --no-fund --engine-strict --cache /private/tmp/digital-twin-npm-cache` exited 0 (348 packages, no engine warnings). Under that runtime, `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build` exited 0; `/` statically prerendered. Existing Chrome 155.0.8059.80 headless smoke against `npm run start -- --port 3101` exited 0; DOM and visually inspected 1280×800 screenshot show expected page, no blocking browser error; host diagnostics documented. No browser installation. Full audit exits 1 with five high entries for one unresolved braces advisory; production audit exits 0 with zero findings. Source inspection and actual lint/build instrumentation recorded zero vulnerable-path calls; positive-control rootDir glob recorded both. No compatible published fix; suggested direct downgrade conflicts with approved ESLint. **Completed with explicit owner risk acceptance D08:** `GHSA-vfj7-8cjw-p6xm` and the exact documented development-only chain accepted for M0-01 local tooling only, with unchanged lock/configuration and no audit suppression or CI bypass. Review by November 19, 2026 or M1-17 implementation, whichever comes first; earlier on a compatible fix/exposure change. Remove the exception and adopt an approved verified compatible fix when available. Closure reviewed prior successful locked-install/build/type/lint/format/Chrome evidence and reconfirmed runtime pins, installed versions and configuration; refreshed production audit exited 0 (zero findings), full audit exited 1 (same five high entries). No other acceptance/verification blocker remains. See D07 and [verification report](docs/verification/M0-01.md) for exact sources/ranges/commands and the textual browser verification record. Prior HTTP/privacy-ignore checks remain historical evidence. No acceptance checklist is completed and no later task is changed. **Assistance:** T07/T08/T14/T15 and existing Chrome headless CLI.

#### M0-02 — Validate and normalize the canonical CV

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-01 · **Effort:** 4–7 h.

- **Objective/output:** `validate:cv` accepts a valid CV and reports actionable field/heading/line errors for invalid sources.
- **Files:** `lib/cv/{parse,schema,normalize}.ts`, validation script, `contracts/cv.schema.json`, focused synthetic fixtures/unit tests.
- **Steps/bounds:** Parse frontmatter/Markdown AST, required metadata, explicit stable IDs, employment/date structures, uniqueness, normalized SHA-256. Reject structured private-contact fields; preserve factual text and documented allowed sections. No real editorial claims or translations here.
- **Acceptance:** Duplicate/missing identifiers and malformed dates fail; canonical `contentHash` equals bundle `sourceHash` convention; a synthetic private phone field fails before generation.
- **Verification/rationale:** Vitest schema/hash behavior and CLI failure smoke catch publication-input corruption cheaply.
- **Done/evidence:** October 19, 2026: Done after explicit dependency approval D10 and checkpoint D09. Implemented strict YAML/Markdown AST parsing, required metadata, unique stable IDs/sections and public URLs, explicit employment/date structures, redacted field/line diagnostics, deterministic canonical JSON/SHA-256, normalized JSON Schema and `validate:cv`/`schema:cv` commands. No real CV or publication/translation functionality created. Clean strict-engine locked install with lifecycle scripts disabled passed under Node 22.23.3/npm 10.9.9; exact approved versions and full dependency graph verified. `npm test`: 72 passed; `npm run typecheck`, `lint`, `format:check`, `build` and `schema:cv`: exit 0. Synthetic valid CLI input exits 0; private field, malformed month, duplicate ID, missing metadata and absent default input exit 1 with safe diagnostics. Independent Python standard-library serialization/SHA-256 matched the known-answer fixture; bundle `sourceHash` convention documented/tested without implementing bundles. Production audit clean; full audit retains only the same five D08 entries, no new findings or expanded acceptance. Source contract and semantic/privacy limitations documented in README and [verification report](docs/verification/M0-02.md). Other tasks and all milestone/release checklists remain unchanged. **Assistance:** T01/T07/T08; T15 Next 16.4.2 bundled testing documentation; T14 not applicable to non-React code. No new Skill/MCP/plugin, external connection, paid call, commit or deployment.

#### M0-03 — Enforce course and source publication contracts

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-02 · **Effort:** 5–8 h.

- **Objective/output:** `validate:courses` and manifest resolution identify exactly eligible public sources; copyable English course template exists.
- **Files:** `lib/courses/{parse,schema}.ts`, `lib/rag/manifest.ts`, source/course JSON Schemas, `content/courses/_template.md`, contract tests.
- **Steps/bounds:** Validate IDs/path matches, safe unique slugs/module anchors, publication enums, learning/module progress and coherent known dates. Reject duplicate course approval fields and template registration. Discovery is manifest-driven. No real course creation, routing, or indexing.
- **Acceptance:** Only explicit `public/approved` entries qualify; private/draft/revoked/missing/template inputs never qualify; completion claims need supplied evidence/date under the documented contract, never invented dates.
- **Verification/rationale:** Unit tests of publication/progress boundaries and CLI rejection fixtures prevent accidental data exposure.
- **Done/evidence:** October 19, 2026: Done; D11 checkpoint reuses approved dependencies/tools with no setup changes. Implemented strict course metadata/AST/module/progress/exercise validation, explicit completion confirmation/evidence with optional unknown dates, coherent known dates, manifest-only public/approved resolution with matching IDs/paths/slugs and template/symlink exclusion, versioned course/source JSON Schemas, copyable English template and `validate:courses`/`schema:sources` commands. README documents template copying, progress/evidence syntax, canonical CV identity and manifest-only approval. `npm test`: 152 passed (72 existing CV + 80 new course/manifest/CLI cases); `typecheck`, `lint`, `format:check`, `build`, `schema:sources`: exit 0. Synthetic filesystem/CLI success and denial checks pass, including safe private-contact rejection. Default `validate:courses`: expected exit 1 because M0-04 has not created the real manifest; no real source or approval fabricated. Production audit: zero findings; full audit: same five D08 development-only findings, no new findings or expanded acceptance. Editorial truth/privacy in prose and future page/Python/RAG behavior remain outside this contract task. See [verification report](docs/verification/M0-03.md). No later task or release checkbox changed. **Assistance:** T01/T07/T08, T15 bundled testing documentation; no applicable Skill execution or new plugin/MCP/dependency.

#### M0-04 — Register the real public CV and first course

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-02, M0-03 · **Effort:** 2–4 h plus editorial input.

- **Objective/output:** Owner-reviewed `content/cv.md`, `content/sources.yaml`, and at least one real `content/courses/{slug}.md` validate successfully.
- **Files:** `content/cv.md`, `content/sources.yaml`, and the real `content/courses/{slug}.md` source.
- **Steps/bounds:** Populate only H1/H2 facts, original copyright-safe summaries, accurate module progress/exercises and approved professional contacts. Register CV and course explicitly. No sample course or implied certificates/skills as owner facts; no private telephone value anywhere.
- **Acceptance:** Real content passes validators; review distinguishes syllabus/study/exercises/work; selected source IDs and module anchors are stable.
- **Verification/rationale:** Existing validators plus manual editorial/privacy/copyright review catch issues schemas cannot establish. Do not add content-mirroring tests.
- **Done/evidence:** October 19, 2026: Done under explicit owner Stage B editorial approval. Final revised CV and completed course preserved; exactly two public/approved sources registered with stable IDs/paths and eight real course module anchors. Both validators and resolver/contact/certificate/privacy consistency checks pass; `npm test`: 152 passed; lint, typecheck, full formatting, production build and whitespace checks pass. D12 records reuse of approved tooling without setup changes. Content revision hashes, approval scope and limitations: [verification report](docs/verification/M0-04.md). No deployment, ingestion, commit, push or release acceptance claimed. **Dependencies:** H1/H2 supplied and approved; no fixtures registered.

#### M0-05 — Resolve locale routes and persist language choice

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-01 · **Effort:** 4–6 h.

- **Objective/output:** Three allowlisted, always-prefixed locale routes with a functioning accessible language switcher.
- **Files:** `i18n/{routing,request,navigation}.ts`, version-appropriate `proxy.ts`/`middleware.ts`, locale layout/messages, `LanguageSwitcher.tsx`, routing tests.
- **Steps/bounds:** Implement URL → valid cookie → weighted Accept-Language → `en-US`; regional mapping, `q=0`, API/assets exclusion, invalid-locale handling. Preserve page/anchor/approved query parameters. Set 180-day secure production preference cookie; preference-dependent redirects are private/no-store. No browser-after-mount locale guessing.
- **Acceptance:** Explicit URL wins; unsupported page locale returns 404; switcher works on mobile/keyboard without resetting the page.
- **Verification/rationale:** Targeted locale units and one browser navigation flow catch precedence, cache, and persistence defects. **Done/evidence:** October 19, 2026: Done under exact dependency approval D14 after D13's checkpoint. Installed/configured only next-intl 4.14.9 and ordinary dependencies with scripts disabled; existing locked versions preserved. Implemented three static locale bootstrap routes, strict URL/cookie/weighted-language precedence with regional mapping and q=0 handling, exclusions/404s, accessible language links, page/fragment preservation, explicit query allowlist, production-secure 180-day cookie and private/no-store preference responses. `npm test`: 202 passed including 50 locale cases; typecheck, lint, full format, build and whitespace checks pass. Production HTTP and Chrome desktop keyboard/mobile touch/persistence/print/no-JS checks pass. Production audit clean; full audit retains only the same five D08 findings, without expanded scope/deadline. Query allowlist currently empty; nested destination behavior tested without creating later-task pages. See [verification report](docs/verification/M0-05.md) for actual commands, browser evidence and limitations. No later task or release checkbox changed. **Assistance:** T07/T08/T11/T14/T15 and existing Chrome/Node browser diagnostics.

#### M0-06 — Generate and validate reviewed CV locale bundles

**Epic:** E1 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-02, M0-04, M0-05 · **Effort:** 4–7 h plus translation review.

- **Objective/output:** Three complete `content/generated/cv.<locale>.json` bundles consumed without runtime translation; `validate:translations` blocks stale/unreviewed releases.
- **Files:** `lib/cv/{localize,translation-schema}.ts`, bundle-generation/validation scripts, generated bundles, UI messages, focused tests.
- **Steps/bounds:** Derive base locale deterministically; enumerate stable translatable fields; accept owner-reviewed translations; record source/field/translation hashes, schema, locale, and review state. Protect names/URLs/numbers/dates/order. Keep factual content out of UI messages. No AI translation dependency yet; M2-04 automates editorial assistance.
- **Acceptance:** Source edits invalidate affected reviews; missing/extra/stale/protected-value changes fail; valid approved bundles render all three locales.
- **Verification/rationale:** Unit/CLI contract checks detect factual drift and stale approval; manual H3 linguistic review verifies fluency.
- **Done/evidence:** October 19, 2026: Done under explicit exact-revision owner approval D16 after Stage A implementation/refinement D15. Independently verified canonical sourceHash and both authorized translationHashes with Node plus Python canonical JSON/SHA-256 before recording 78 source/text-bound field reviews and two exact bundle approvals. Three complete bundles regenerate deterministically without text/fact/ID/order/hash changes; English retains canonical-copy/null translation approval. `validate:cv`, `validate:courses`, `validate:translations`, all 250 tests (including 48 translation/CLI failure-boundary cases), typecheck, lint, full formatting, normal gated production build and whitespace checks pass. Real release validation passes without bypasses; unchanged tests reject missing/stale/modified/unapproved revisions. Reviewed materialized bundles/readable presentations exist in all three locales; public CV rendering remains M0-07. Canonical CV/course/manifest, schema/validation/tests, dependencies and other task/checklist states preserved. See [final verification](docs/verification/M0-06.md), [approved review package](docs/review/M0-06-editorial-review.md) and historical [Stage A report](docs/verification/M0-06-stage-a.md). **Dependencies:** H3 supplied and explicitly approved for the verified revisions. **Assistance:** T01/T07/T08, existing Node/Python standard-library hashing; D15/T15 guidance reused; T14 not applicable. No new tools/dependencies, paid APIs, commit/push or deployment.

#### M0-07 — Render the professional portfolio and CV

**Epic:** E2 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-05, M0-06 · **Effort:** 5–8 h.

- **Objective/output:** Recruiter-usable `/{locale}` and `/{locale}/cv` from reviewed bundles, readable without JavaScript or AI/DB availability.
- **Files:** public page routes, `components/{portfolio,cv,ui}/`, `styles/{globals,theme}.css`, local font assets if licensed, route metadata.
- **Steps/bounds:** Implement editorial hierarchy, hero/CV/contact navigation, explicit section anchors, semantic headings, mobile widths and basic localized metadata. Use semantic tokens and Inter/fallback strategy. Do not show a broken PDF/chat control before its feature exists; no invented projects or metrics.
- **Acceptance:** All locales display the same approved facts, correct `html lang`, usable links and legible mobile/desktop content.
- **Verification/rationale:** Small Playwright no-JS/browser smoke plus manual real-content layout review catches server-rendering and presentation failures.
- **Done/evidence (D22):** Explicit final owner visual approval received for the complete M0-07 result. Fresh canonical/course/manifest/translation validation, 265 tests, typecheck/lint/format, normal six-route build without warnings, 17 production HTTP cases and whitespace checks pass. Approved content/hash/dependencies unchanged; reviewed 49 prior production and 38 latest mobile browser groups and retained actual galleries. Production audit clean; full audit only the unchanged D08 findings/deadline. [Final verification](docs/verification/M0-07.md). **M0-07 Done; no subsequent task or release-checklist change.**
- **Historical final mobile refinement (D21):** Mobile EN/IT/PT-BR with full accessible names, unchanged full desktop labels, CSS-only presentation and 44×44px language targets. 53 focused tests, all 265 tests, types/lint/format/normal build and 38 real-browser groups pass. All protected content/bundle/hash/SEO/dependency bytes unchanged. [Updated evidence](docs/verification/M0-07-stage-a.md); ignored gallery `browser-output/M0-07/mobile-language-switcher.html`. **In progress, awaiting final owner confirmation.**
- **Checkpoint B (D20):** Exact-revision owner editorial approval independently verified and recorded through existing mechanisms; eight field reviews and two roots added, 70 unchanged reviews preserved. All locales pass normal production validation/regeneration. CV/course/manifest checks, 262 tests, typecheck/lint/format, normal six-route production build without warnings, 11 HTTP cases, 49 production Chrome groups and direct local-gallery checks pass. Final actual multilingual gallery: `browser-output/M0-07/index.html`, with viewport/full-page and print screenshots outside Git. [Current report and limitations](docs/verification/M0-07-stage-a.md). **In progress pending explicit final visual approval; not Done.** No later task or deployment.
- **Historical Checkpoint A (D19):** Canonical software-engineer positioning, controlled four-field translation drafts, secure accessible new-tab LinkedIn links and conservative visual refinements implemented. Exactly 35 field reviews per target retained; four fields and both whole-bundle approvals pending. Canonical/draft checks, 262 tests, typecheck/lint/format and 15 English-only browser groups pass. Target public routes and production translation validation reject pending drafts; no production build or final multilingual screenshots. See [editorial review](docs/review/M0-07-positioning-review.md) and [current evidence](docs/verification/M0-07-stage-a.md). **In progress pending renewed editorial approval, then separate final visual approval.**
- **Historical initial Stage A evidence:** October 19, 2026: implemented and technically verified under explicit dependency approval D18, following assessment D17. Six static localized home/CV pages consume manifest-approved, editorially validated bundles, preserving all four jobs, contacts, skills, education, languages and stable anchors. Semantic server components, token-based Tailwind 4, responsive automatic light/dark appearance, metadata and ordinary print CSS delivered. CV/translation validation, 258 tests, typecheck/lint/format/production build, 11 HTTP cases and real Chrome desktop/mobile/keyboard/touch/no-JS/contrast/reflow checks pass. Actual screenshots are outside Git and local preview is prepared. **In progress pending explicit owner visual approval; not Done.** See [Stage A verification and review](docs/verification/M0-07-stage-a.md) for commands, file inventory and limitations. **Assistance:** T14/T15 and existing T07/T08/T12; T17 remains deferred/inactive. No later feature, commit/push or deployment.

#### M0-08 — Publish approved course pages and real anchors

**Epic:** E2 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-03, M0-04, M0-05, M0-07 · **Effort:** 4–7 h.

- **Objective/output:** `/{locale}/courses` and `/{locale}/courses/{slug}` show approved syllabus, progress, exercises and authorized links with reachable module anchors.
- **Files:** course routes/components, shared safe Markdown rendering, course page tests.
- **Steps/bounds:** Resolve via manifest; sanitize Markdown/HTML; render explicit heading IDs, localized status/UI labels and honest original-language labels. Exclude unauthorized sources from route/static params. No LMS/progress inference or proprietary lesson display.
- **Acceptance:** First real course/module URL works; missing/draft/private/revoked/template routes return 404; malicious HTML is not executed.
- **Verification/rationale:** Route integration boundary for eligibility/sanitization plus one browser anchor flow verifies citations will land on actual evidence.
- **Done/evidence (D26):** Explicit final owner visual/editorial approval received; fresh Italian progress verification at 320/390/720/1440px in both themes passes, screenshots visually inspected. All validators, 296 tests, typecheck/lint/format/build, 34 HTTP/build cases, 17 Chrome groups and whitespace checks pass. Approved source/application/dependency bytes unchanged during finalization. Fresh production audit clean; full audit only D08's same five findings/deadline. [Final report](docs/verification/M0-08.md). **M0-08 Done; all other task states, milestones and release checklists unchanged.** Earlier evidence below is historical. No M0-09, staging/commit/push/deployment.
- **Stage A evidence (D23):** Implemented six localized static course routes from the existing manifest resolver, safe React Markdown rendering, eight canonical module anchors, localized UI/dates, source-owned certificate links and functional shell navigation. Validators, 290 tests, types/lint/format, normal production build, 34 HTTP/build cases and 35 real-Chrome groups pass. Actual 24-image local gallery prepared under ignored `browser-output/M0-08/`. [Stage A report](docs/verification/M0-08-stage-a.md). **In progress pending explicit owner visual approval; not Done.** No protected content/dependency changes, commit/push or deployment. **Assistance:** T08/T14/T15 and existing Chrome/CDP.

- **Editorial follow-up (D24):** Overall visual design and refinement objectives explicitly approved; exact two-paragraph canonical Overview diff prepared but unapplied. [Review proposal](docs/review/M0-08-editorial-refinements.md); [checkpoint report](docs/verification/M0-08-stage-a.md). **In progress pending exact source editorial approval, refinement implementation/verification and final confirmation.** Earlier pending-general-visual wording is historical.

- **Final refinements (D25):** Exact source editorial revision explicitly approved/applied; conditional empty-exercise omission and dynamic localized module counts delivered with one clarification. Fresh validators, 31 focused/296 full tests, types/lint/format/build, 34 HTTP/build cases and 14 Chrome groups pass; twelve targeted local screenshots in `browser-output/M0-08/refinements.html`. [Current report](docs/verification/M0-08-stage-a.md#approved-editorial-refinements-applied-d25). **In progress pending final owner confirmation; not Done.** D24's pending-source state above is historical. No later task/checklist, commit/push/deployment or dependency change.

#### M0-09 — Complete persistent themes and header controls

**Epic:** E2 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-07, M0-08 · **Effort:** 3–5 h.

- **Objective/output:** Accessible System/Light/Dark controls beside language selection across public pages.
- **Files:** `ThemeProvider.tsx`, `ThemeSwitcher.tsx`, shared header, `styles/theme.css`, preference smoke tests.
- **Steps/bounds:** Configure next-themes with `data-theme`, System default and `digital-twin-theme`; persist actual preference, follow system only in System mode, handle unavailable/invalid storage and tab sync. Supply no-JS CSS fallback and print aliases; avoid hydration/theme flash. No alternate theme URLs or AI requests.
- **Acceptance:** Choice survives reload/navigation/locale change; reduced motion, focus and rendered contrast remain usable in both palettes.
- **Verification/rationale:** One browser preference journey and focused manual contrast/mobile/200% zoom review; no exhaustive theme matrix.
- **Done/evidence (D29):** Explicit final owner visual approval recorded. Fresh validators, 323 tests, typecheck/lint/format, normal production build with automatic 14-document CSP finalization, 115 HTTP cases, 15 Chrome groups and whitespace checks pass. First-pass/idempotence snapshots preserve RSC/bundle/other server bytes; nine artifact failure cases reject. Exact next-themes 0.4.6 configuration, all preference/accessibility/print/no-JS behavior and static/cache rules preserved. Production audit clean; full audit unchanged D08 findings/scope/deadline. [Final report](docs/verification/M0-09.md). **M0-09 Done; no unrelated task/checklist or application/content/dependency change during Stage B.** No staging, commit/push/deployment or later work. **Assistance:** T07/T08/T12/T14/T15 and existing Chrome/CDP.
- **Historical Stage A checkpoint (D27):** Exact authorized `next-themes@0.4.6` verified/installed with no transitive additions or changed existing lock entries; production audit clean and full audit unchanged D08. Reused T14/T15 and existing Chrome tooling. Actual production CSP/rendering and bounded enforced-hash probe documented. **In progress; stopped before application integration at mandatory owner approval for a new static-artifact CSP finalization/delivery mechanism.** No completed theme behavior, gallery, visual approval or Done claim. [Checkpoint report](docs/verification/M0-09-stage-a.md).

- **Historical Stage A evidence (D28):** Owner-approved Option A implemented with automatic per-document static HTML finalization and prestart verification; all 12 public documents and two generated errors covered without RSC/bundle/manifest mutation. Exact theme controls/fallbacks, localized responsive header and print/no-JS behavior delivered. 27 focused/323 full tests, validators, types/lint/build, 115 production HTTP cases, 14 Chrome groups, nine negative artifact checks and measured contrast pass. Production audit clean; full audit unchanged D08. [Current verification](docs/verification/M0-09-stage-a.md); ten actual screenshots at ignored `browser-output/M0-09/index.html`. **In progress pending explicit owner visual approval; not Done.** No later task, release acceptance, commit/push/deployment. **Assistance:** T07/T08/T12/T14/T15, existing Chrome/CDP.

#### M0-10 — Normalize approved sources with real Python adapters

**Epic:** E4 · **Milestone:** M0 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-02, M0-03 · **Effort:** 5–8 h.

- **Objective/output:** An offline uv-managed CLI validates/normalizes manifest-approved CV/course inputs using real adapters and shared contracts.
- **Files:** `services/knowledge/pyproject.toml`, Python pin/uv lockfile, `cli.py`, `sources/{cv,courses}.py`, normalization code, contracts/fixtures.
- **Steps/bounds:** Select compatible Python/Pydantic/LangChain helpers; implement CLI normalization output with provenance/IDs/hash conventions, public-source filtering and actionable errors. Cross-check representative TS/Python fixtures. No Python server, future adapters, or DB writes yet.
- **Acceptance:** Approved inputs normalize consistently; templates/private/draft/missing/revoked entries are excluded; schema/hash disagreement fails visibly.
- **Verification/rationale:** pytest adapter integration with actual fixture files and cross-runtime contract checks catch parser divergence without provider calls.
- **Historical Stage A evidence (D30):** Approved project-local Python 3.14.5/uv setup, real CV/course adapters, manifest-only all-or-nothing normalization, versioned envelope, 161 pytest cases and live TypeScript payload/hash comparisons delivered. Existing 323 Vitest tests, validators, types/lint/format/build and CSP finalization pass. See [Stage A report](docs/verification/M0-10-stage-a.md). **In progress pending final technical review and explicit owner approval; not Done.** No later task, release completion, staging, commit, push or deployment. **Assistance:** T07/T08/T10.

- **Historical Stage B review (D31):** Conditional owner technical approval received October 20, 2026. All implemented adapter/contract/privacy and regression checks pass, but the exact unprefixed CLI invocation exits 1 (module not importable). Documented PYTHONPATH-prefixed CLI exits 0 for two approved sources. **In progress; not Done.** See [final acceptance report](docs/verification/M0-10.md). No functional/packaging/dependency changes made.

- **Historical packaging correction (D32):** Exact uv_build 0.12.3 approved and used through bundled uv; local package installed editable, external lock records unchanged. All src-path workarounds removed. Exact CLI without PYTHONPATH, seven new packaging checks, 168 pytest cases, 323 Vitest tests and required regression/security gates pass. [Current verification](docs/verification/M0-10.md). **In progress pending final owner authorization to mark Done; no remaining technical blocker.** No later work or Git/publication actions.

- **Done/evidence (D33):** Explicit final owner approval received October 20, 2026 for the full implementation and uv_build packaging solution. Fresh locked environment/exact no-PYTHONPATH CLI, two approved sources, 168 pytest cases, 323 Vitest tests, complete TS payload/canonical SHA-256 parity, validators/types/lint/format/build/CSP and security/preservation checks pass. [Final report](docs/verification/M0-10.md). **M0-10 Done; no remaining mandatory blocker.** D08 and unrelated task/release checklists unchanged. No source/dependency change, staging, commit, push, deployment or later work during finalization.

### M1 — Functional MVP

#### M1-01 — Render a shared A4 print view

**Epic:** E3 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-07, M0-09 · **Effort:** 3–5 h.

- **Objective/output:** `/{locale}/cv/print` reuses reviewed CV data/components and renders light A4 output in each locale.
- **Files:** print route, `styles/CvPrint.module.css`, print tokens/version definition, reused CV components.
- **Steps/bounds:** Configure margins, page breaks, links, local font readiness and accented glyphs; omit controls and mark print routes noindex. No PDF API or generation during requests.
- **Acceptance:** All three print routes show matching public CV facts, readable pagination and approved contacts only, regardless of theme/cookie.
- **Verification/rationale:** Focused browser print-preview/manual pagination review catches clipping better than broad snapshots.
- **Done/evidence (D45):** Explicit final owner visual/technical acceptance after manual three-page A4 review in all three locales; English Help Lightning fits completely on page 2. Template version 4 and bump policy recorded. Fresh validators, 334 Vitest, types/lint/format/build/whitespace, 21 print-route checks, 17 CSP documents and 144 production CSP checks pass. Production audit clean; full audit only unchanged D08 development findings/deadline. [Final verification](docs/verification/M1-01.md) records criteria, source/privacy guarantees and non-blocking automated-browser limitations. **M1-01 Done; no unrelated task/release-checklist change. Assistance:** existing T08/T14/T15, Node/project tools; no new setup.
- **Stage A evidence (D40):** Shared static print routes, explicit print presentation variant, consolidated CSS, template version 1 and bounded CSP inventory are implemented. Content validators, 334 Vitest tests, types/lint/build and 17-document CSP checks pass; production route/CSS checks (21) and production CSP checks (144) pass. No dependencies or approved facts changed. [Stage A report](docs/verification/M1-01-stage-a.md) records actual results and limits. Existing Chrome CDP session unavailable; computed viewport/theme/client-navigation checks and native A4 preview remain unverified. **In progress pending separately authorized Stage B and explicit final owner visual approval; not Done.** D08 and unrelated task/release states unchanged. **Assistance:** existing T08/T14/T15 and Node tools; no new setup.

- **Stage B checkpoint (D41):** Visual verification authorized; current browser inventory/CDP unavailable. No implementation/layout/content changes or template bump. Fresh regression results and owner-operated review instructions are in [Stage B verification](docs/verification/M1-01-stage-b.md). Native print-preview page counts and visual acceptance remain pending owner review results/screenshots; do not request final acceptance yet. **M1-01 remains In progress, not Done.**

#### M1-02 — Generate fingerprinted PDFs and a locale manifest

**Epic:** E3 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M1-01 · **Effort:** 4–6 h.

- **Objective/output:** `pdf:generate` creates three static hash-named A4 PDFs and `content/generated/pdf-manifest.json` locally/in CI.
- **Files:** `scripts/generate-pdfs.ts`, manifest schema, `public/cv/` output, fingerprint unit tests.
- **Steps/bounds:** Canonically hash sourceHash + locale + translationHash + printTemplateVersion; retain full digest and safe filename prefix. Wait for fonts, generate explicit locales, reuse current valid artifacts; clean only owned output patterns. No PDF-byte cache key, runtime Chromium, or private variant.
- **Acceptance:** Identical reviewed inputs yield identical URLs; relevant changes change affected URLs; course-only changes do not. Manifest contains exactly three required locale entries.
- **Verification/rationale:** Fingerprint units plus real local generation smoke verify deterministic identity and viable artifacts.
- **Done/evidence (D49):** October 20, 2026: explicit final owner visual/technical acceptance, PDF-B01 correction and final technical gate passed. Three current three-page A4 artifacts and strict manifest at `content/generated/pdf-manifest.json`; identities/bytes unchanged at template 4. 63 focused / 397 full Vitest / 249 pytest cases, real forced-render/reuse and failure-safety evidence; fresh final reuse, integrity/CSP/security checks pass. Production audit clean; full audit only unchanged D08 findings/deadline. [Final acceptance report](docs/verification/M1-02.md). Linux/CI and publisher-signature limitations accepted; unowned PID 47069 untouched. No M1-03 or release-checklist change. **Assistance:** existing T08/T14/T15 and exact approved Playwright Core/pypdf tools.

#### M1-03 — Verify PDF artifacts and link downloads through the manifest

**Epic:** E3 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M1-02 · **Effort:** 3–5 h.

- **Objective/output:** `pdf:verify` rejects inconsistent assets; public controls download the current locale's manifest-selected PDF directly.
- **Files:** `scripts/verify-pdfs.ts`, manifest reader/download component, focused artifact integration test.
- **Steps/bounds:** Check exact locale coverage, safe paths, existing valid A4 PDFs, current full input fingerprints and representative text; link hashed files; immutable caching only for those files. No fixed guessed filename or redirect API.
- **Acceptance:** Missing/stale/wrong-locale/unsafe manifest artifacts fail; all three direct links open the correct PDFs; public HTML/manifest do not receive immutable caching.
- **Verification/rationale:** Artifact integration and a browser download smoke detect build/link mismatch; reuse M1-01 visual evidence unless content/layout changes.
- **Done/evidence (D52):** Explicit final owner approval and passing mandatory acceptance review. Fresh current PDF/build/CSP gates, 30 focused cases and 19 HTTP cases pass; retained Stage B evidence is 478 Vitest / 249 pytest / 7 browser / 144 production CSP / 21 print checks. Original artifacts, template 4, contracts and D08 remain unchanged. [Final report](docs/verification/M1-03.md) includes full working-tree inventory and operator instructions; [Stage A](docs/verification/M1-03-stage-a.md) and [Stage B](docs/verification/M1-03-stage-b.md) retain implementation evidence. Linux/hosted delivery and integrated release remain later work. **Assistance:** existing T07/T08/T14/T15 and approved inspector/browser tools; no new setup.

#### M1-04 — Produce section-aware chunks and ordered context groups

**Epic:** E4 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M0-10 · **Effort:** 4–7 h.

- **Objective/output:** CLI normalization produces stable CV-section/course-module chunks with complete evidence metadata and contextual group hashes.
- **Files:** Python `chunker.py`, hash/group helpers, chunk JSON Schema and fixtures.
- **Steps/bounds:** Target 350–600 tokens, max 800; split oversized units without losing attribution. Compute stable keys, revision/content/group/input hashes and ordered groups; retain learning-status/exercise distinctions. Use LangChain splitting only where semantic boundaries survive. No fabricated metadata or locale filtering.
- **Acceptance:** Repeated inputs produce the same keys/order/hashes; a group input change invalidates every dependent embedding input; each chunk maps to an actual section/module.
- **Verification/rationale:** pytest boundary/group tests catch unstable chunk identity and stale-vector reuse.
- **Done/evidence:** Record chunking CLI output summary and contract policy. **Assistance:** T08/T10.

- **Final technical approval/completion (D39):** Explicit owner approval is effective following fresh mandatory checks. **Done; B01 resolved.** [Final verification](docs/verification/M1-04.md) records 249 pytest, 323 Vitest, 33 chunks / 25 groups and all remaining gates/limitations.

The following checkpoint states are historical and superseded by D39.

- **B01 correction (D38):** Narrow fallback fix and full verification pass; 33 chunks / 25 groups unchanged. [Current verification](docs/verification/M1-04.md). **In progress pending final owner approval of B01.**

- **Stage B acceptance (D37):** Current-corpus and regression gates pass, but valid long-attribution/unbroken-text input is rejected despite feasible <=800-token chunks. [Final technical review](docs/verification/M1-04.md) records B01. **In progress; conditional completion approval not effective.**

- **Stage A implementation (D36):** Conditional lock entry explicitly approved; approved tokenizer setup and offline chunk/group contracts implemented. [Stage A report](docs/verification/M1-04-stage-a.md) records actual checks and limitations. **In progress pending final owner technical approval; no Done or release-acceptance claim.**

- **Stage A checkpoint (D35):** Architecture and bounded setup explicitly approved;
  candidate universal resolution adds unapproved Emscripten-only httpx2-jsfetch 1.0.
  Stopped before installation/artifact download/implementation; [checkpoint report](docs/verification/M1-04-stage-a.md).
  **In progress; no acceptance or completion claim.**

#### M1-05 — Embed document groups and queries with Voyage

**Epic:** E4 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M1-04 · **Effort:** 6–10 h.

- **Objective/output:** A real `EmbeddingProvider` implements contextual document groups and query mode with one explicit fingerprint.
- **Files:** Python `embeddings.py`, provider config/contracts and HTTP-boundary tests; safe env placeholders.
- **Steps/bounds:** Verify current API/SDK for `voyage-context-4`/1024; preserve ordered nested groups and output-to-chunk mapping; validate shape/dimensions, timeouts and usage. Use a thin direct adapter when LangChain lacks the group API. No alternate vector space or automatic chunking substitution.
- **Acceptance:** Stubbed success/error/shape cases pass; one authorized low-cost group/query smoke establishes real account access before live indexing. Missing access stays pending rather than faked.
- **Verification/rationale:** Provider contract integration plus separately authorized H4 smoke verifies the external boundary, not model quality.
- **Done/evidence:** Record SDK/fingerprint/access outcome and cost summary, never keys. **Assistance:** T10.
- **Final acceptance/completion (D57):** Explicit final owner approval effective after all mandatory checks passed. 353 full / 104 focused pytest and 479 Vitest pass; accepted D56 smoke establishes model/account access with 22 provider tokens and US$0.00000264 estimated cost, not a confirmed charge. Fingerprint/content/contracts unchanged. [Consolidated report](docs/verification/M1-05.md) includes exact evidence and complete pending inventory. **Done; no further provider request or next task.**

The following checkpoint states are historical and superseded by D57.

- **Offline checkpoint (D53):** Authorized Stages A–C only; see [verification](docs/verification/M1-05-stages-a-c.md). Stage D/live account access remains unauthorized and pending. **In progress; not Done.**
- **Owner acceptance/preparation (D54):** Stages A–C and deterministic evidence explicitly approved; H4 readiness/prepared smoke documented. Execution remains unauthorized. **In progress; not Done.**
- **Live smoke (D56):** Explicitly authorized two-request synthetic Stage D passed: HTTP 200/200, 3 validated 1024D vectors, 22 provider tokens, US$0.00000264 estimated cost. [Evidence](docs/verification/M1-05-stage-d.md). **In progress pending final owner acceptance; not Done.**

#### M1-06 — Migrate an isolated versioned vector store

**Epic:** E4 · **Milestone:** M1 · **Priority:** P0 · **Status:** Done · **Prerequisites:** M1-04 · **Effort:** 8–14 h.

- **Objective/output:** Versioned migrations create sources, document revisions/chunks, corpus releases and membership tables with 1024D vectors.
- **Files:** `supabase/migrations/`, isolated test setup/seeds, DB integration tests, DB setup guide.
- **Steps/bounds:** Preserve version-specific chunk IDs and per-document/fingerprint uniqueness; define RLS/grants denying direct anonymous reads; separate indexer/runtime roles. Use exact vector search initially. No project/LMS tables or approximate indexes without evidence.
- **Acceptance:** Fresh isolated DB migrates; distinct revisions coexist; anonymous access fails; writer credentials stay outside runtime/browser contracts.
- **Verification/rationale:** Real isolated PostgreSQL/pgvector migration/RLS tests are required because SQL authorization cannot be validated by mocks.
- **Done/evidence:** Record DB/image/CLI versions and migration/access results. **Dependencies:** H5. **Assistance:** T09.
- **Final acceptance (D77):** Owner explicitly approves completion; all mandatory criteria mapped and verified in [M1-06 acceptance](docs/verification/M1-06.md), fresh offline checks passed, D76 real evidence independently confirmed. Done; hosted H5 and downstream task boundaries preserved.
- **Historical checkpoint (D76):** PostgreSQL 17.11/pgvector 0.8.7; both migrations and complete 208-case suite passed on each of two fresh builds (416 passed, zero failed/skipped/not reached). Corrected FK 23503, RLS/rollback/repeatability/isolation and guarded cleanup verified. Authorization revoked. Technically ready for separate final owner acceptance; In progress, not Done.
- **Historical checkpoint (D75):** Missing-document membership fixture now has only its intended FK defect; 208 cases/166 negatives audited, all prior 187 passing statements preserved. Focused 469 passed; full Python 822 passed in 188.23 s. No Docker/SQL; corrected FK/later cases/two fresh builds need separate B2 authorization.
- **Historical checkpoint (D74):** Real PostgreSQL 17.11/pgvector 0.8.7 and corrected JSONB states passed; 187 acceptance SQL cases passed, 1 mixed-invalid FK fixture failed (23505 vs 23503). Cleanup passed, authorization revoked. No code change/retry; separately approve fixture isolation then complete two-build verification.
- **Historical checkpoint (D73):** JSONB scalar fixture encoding corrected offline; CHECK expectation 23514 preserved, malformed JSON tested separately as 22P02. Focused 459 passed; full Python 812 passed in 156.46 s. No Docker/SQL or new authorization; complete real suite/two fresh builds require a separately authorized retry.
- **Historical checkpoint (D72):** Real PostgreSQL 17.11/pgvector 0.8.7, both migrations and 146 acceptance SQL cases passed; 1 mandatory fixture-serialization case failed. Cleanup passed, authorization revoked. Separate fixture correction and complete two-build verification required; not ready for acceptance.
- **Historical checkpoint (D71):** Authoritative rtnetlink network-only probe completed and removed; exact dormant-kind policy/collector/diagnostics corrected offline, focused 394 passed. Full regression 747 passed in 142.46 s. Real B2/migration/RLS/two-build checks await separate authorization.
- **Historical checkpoint (D70):** Offline correction stopped before code on incomplete independent link/address evidence; no guard/test change. Separate bounded evidence/collector decision needed before implementation; B2 remains unauthorized.
- **Historical recovery (D69):** Reproduced dormant-interface inventory rejection; exact container stopped and unchanged receipt-bound cleanup succeeded. Both resources absent, image retained. No code/B2/SQL; separately approve policy/diagnostic correction and later B2 execution.
- **Historical B2 result (D68):** Preflight/creation/receipt persistence passed; startup runtime attestation and guarded cleanup blocked with IsolationError. Running owned container/volume retained; zero SQL/migrations/tests. Separate diagnosis/stop/cleanup-only recovery approval required; not ready for acceptance.
- **Historical preparation (D67):** Protected durable creation receipts and strictly separate cleanup-only recovery implemented/tested offline. No Docker/SQL operations; real recovery/B2 need new owner authorization. See B1 D67 evidence.
- **Historical recovery (D66):** Explicit one-time owner exception completed after fresh checks: exact stopped container and unused volume removed without force; approved image retained, unrelated inventories unchanged. No general recovery or B2 execution permission; real DB verification still pending.
- **Historical hardening (D65):** Strict capability spelling normalization and offline tests; exact stopped resources inspected, guard passes. Cleanup blocked by unsupported cleanup-only authorization/adoption and missing independent nonce receipt; resources retained. Separate recovery and B2 retry decisions required.
- **Historical B2 outcome (D64):** One pinned pull succeeded; first stopped-container attestation rejected capability-name representation. Zero migrations/SQL/RLS tests; cleanup blocked, exact resources reported. Fresh authorization removed. Separate correction/cleanup/retry approval required; not ready for acceptance.
- **Stage B2 (D61):** Owner authorizes bounded isolated verification under mandatory preflight/stop conditions; [B2 report](docs/verification/M1-06-stage-b2.md). M1-06 remains In progress pending technical acceptance.
- **Stage B1 (D60):** Owner authorizes offline harness/bootstrap/test preparation only; [B1 report](docs/verification/M1-06-stage-b1.md). No B2 Docker or PostgreSQL execution.
- **H5 corrections (D59):** Owner accepts offline Stage A and authorizes only targeted offline hardening/research; [readiness report](docs/verification/M1-06-h5-readiness.md). No Stage B access or execution.
- **Stage A (D58):** Owner authorizes offline schema/migrations, synthetic fixtures, isolation guards and documentation only. No installation, Docker/DB access, SQL execution, real corpus indexing, M1-07/M1-08 or deployment. [Stage A report](docs/verification/M1-06-stage-a.md). M1-06 remains In progress; real migration/RLS acceptance awaits separately approved H5/Stages B–C.

#### M1-07 — Index and publish the first coherent corpus release

**Epic:** E4 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-04, M1-05, M1-06 · **Effort:** 8–14 h.

- **Objective/output:** `npm run rag:index` delegates to Python and publishes a validated full-rebuild `ready` release without changing prior published evidence.
- **Files:** Python `indexer.py`/CLI, release manifest contract, npm delegate, index integration tests.
- **Steps/bounds:** Sync source publication state, normalize/chunk/embed approved sources, persist revisions and release membership, validate counts/dimensions/anchors before ready. Use simple full embedding rebuild initially; preserve idempotent IDs/release scope, record failed preparation safely, never upsert published rows. M2 adds efficient reuse/retention automation.
- **Acceptance:** Real approved CV/course release is queryable; repeat run cannot duplicate/change published evidence; forced mid-run failure cannot publish partial data or remove the last ready release.
- **Verification/rationale:** Real DB state-before/after failure integration with provider stubs, then authorized H4/H5 content indexing smoke.
- **Done/evidence:** Record actual release ID/fingerprint, approved-source counts, and failure results. **Assistance:** T09/T10.
- **Stage A (D78):** Owner authorizes offline integration only; [verification/design](docs/verification/M1-07-stage-a.md). No live provider/database/publication permission; Stage B/C/D remain separately gated. Not Done.
- **Stage B (D79):** Owner accepts Stage A and authorizes additive publication permissions, synthetic SQL cases and a new scoped harness, offline only. [Verification](docs/verification/M1-07-stage-b.md). No SQL/Docker/provider execution; Stage C/D remain separately gated. In progress, not Done.
- **Stage C preflight (D80):** Owner accepts Stage B and conditionally authorizes two synthetic builds. Stopped before resources: real PostgreSQL persistence adapter/orchestration absent. [Blocker and bounded offline work](docs/verification/M1-07-stage-c.md). No SQL executed; separate integration-work approval required. In progress, not Done.
- **Stage C0 (D81):** Offline integration/security work authorized conditionally; stopped at the parameterized-transport feasibility gate. [Transport review and required approval](docs/verification/M1-07-stage-c0.md). No implementation or database execution; In progress, not Done.
- **Stage C0 implementation (D82):** Owner approves Psycopg 3.3.6/binary installation and offline adapter/shared indexing/security remediation. [Current evidence](docs/verification/M1-07-stage-c0.md). No image or database execution; runtime artifacts and final Stage C handoff remain separately gated. In progress, not Done.
- **Offline runtime readiness (D83):** Owner accepts D82; fixed control permissions/layout/first-run fixture and cataloged exact offline inputs. [Readiness and blockers](docs/verification/M1-07-runtime-readiness.md). Runtime artifacts, derived-image handoff, build and fresh H5 execution remain gated; In progress, not Done.
- **Artifact acquisition (D84):** Exact Astral CPython 3.14.5 archive and 25 locked wheels verified; [Stage C1 evidence](docs/verification/M1-07-stage-c1.md). Security/license/base-library gates prevent final build readiness. No Docker/SQL execution; In progress, not Done.
- **D84 security follow-up (D85):** Assessment only; [conditional pure-Psycopg/patched-runtime recommendation](docs/verification/M1-07-d84-security-assessment.md). Base SSL and runtime-dependent identity decisions block implementation; no version/dependency approval or status change.
- **Simplified local integration (D89):** Owner explicitly replaces earlier local synthetic isolation/runtime/build prerequisites. [Offline implementation](docs/verification/M1-07-local-integration.md) retains accepted Python/fingerprint and prepares one guarded localhost database run using the existing adapter/indexer; live execution and real publication remain separately gated. In progress, not Done.
- **One local synthetic execution (D90):** [Actual Stage C evidence](docs/verification/M1-07-stage-c.md). First mandatory failure at new bridge validation (Docker-added IPv4 option); zero DB/migration/SQL/indexer execution. One empty network requires guarded recovery; authorization revoked. No retry or code correction; In progress, not Done.
- **Recovery/correction and fresh run (D91):** [Actual results](docs/verification/M1-07-stage-c.md). D90 orphan removed; strict IPv4/durable network identity corrections verified offline (1,100 Python / 479 TypeScript). One fresh attempt stopped before startup at empty stopped-container NetworkID; zero SQL/migrations/indexer execution. All owned resources removed, permissions revoked; no retry. Narrow stopped-state correction and another fresh approval required; In progress, not Done.
- **Lifecycle-aware attestation and fresh run (D92):** [Actual results](docs/verification/M1-07-stage-c.md). Offline 1,128 Python / 479 TypeScript passed; startup, three migrations and legacy 208-invocation SQL suite passed. Stopped at publication case 10 (missing SET ROLE; expected 55000, actual 42501), nine of 60 new definitions completed; indexer not reached. Exact cleanup/authorization revocation verified. Separate narrow test correction and fresh execution approval required; In progress, not Done.
- **Publication fixture correction and fresh run (D93):** [Actual results](docs/verification/M1-07-stage-c.md). Offline 1,198 Python / 479 TypeScript passed; all 60 publication cases, five caller probes and legacy 208 SQL invocations passed. Real indexer persisted/promoted a synthetic release and reused it idempotently, then test vector lookup failed (42883; unqualified extension operator). Later scenarios pending. Cleanup/privilege and authorization revocations verified; separate bounded query correction and fresh run approval required. In progress, not Done.
- **Qualified vector lookup and completed Stage C (D94):** [Actual results](docs/verification/M1-07-stage-c.md). Focused 272 passed; two real restricted L2 smokes, all original 208 SQL invocations, 60 publication cases, five role probes and complete PostgresCorpusStore integration passed. Ready/repeat, vector isolation/read-back, revision coexistence and three adapter rollback/revocation/previous-ready injections verified. Exact cleanup, membership/authority revocation, free port and unchanged inventories verified. Stage C local synthetic acceptance completed for one authorized fresh build; M1-07 remains In progress pending real approved-corpus processing/publication.
- **First real publication preparation (D95):** [Offline evidence, exact corpus/cost and target plan](docs/verification/M1-07-publication-readiness.md). Guarded Python/ npm mode, credential-free dry-run, private bounded capability and persistent-only connection prepared. No Docker/SQL/provider execution or real release; persistent target and content/provider/cost/publication approvals remain required. Accepted 52-file Stage C checkpoint preserved separately for optional owner-approved commit; no staging. In progress, not Done.
- **Checkpoint / persistent target (D96):** [Actual evidence](docs/verification/M1-07-persistent-database.md). Reviewed 56-file D95 checkpoint committed (`79cc83c`), not pushed. Persistent `127.0.0.1:55474/digital_twin_corpus` initialized with three unchanged migrations; restricted SCRAM/RLS/publication checks and normal stop/start persistence passed; synthetic probe removed, corpus empty. Built-in bridge ID inventory assertion documented and reconciled non-destructively; owned service running, retained volume/receipts, membership and temporary authority revoked. Real content/provider/cost/publication approval remains pending; In progress, not Done.

- **First real publication (D97):** [Actual authorized publication and read-only verification](docs/verification/M1-07-first-real-publication.md). Explicit privacy-settings attestation received; one Voyage HTTP 200 request, 5,744 provider tokens, USD 0.00068928 usage-based estimate, no retry. Expected release committed ready; 2 documents, 33 finite 1024D vectors, 25 groups, exact membership/completeness and bounded positive/negative vector lookups passed. Capability revoked/key handoff removed; existing volume/runtime/migrations/fingerprint preserved. Proposed final acceptance; In progress pending owner review, not Done.

- **Final acceptance (D98):** Owner accepts D97; the Section 1 D98 review maps every original M1-07 acceptance criterion to D94–D97 evidence with no remaining gap. Real ready corpus/queryability, synthetic idempotence/failure safety, retained storage and temporary-authority cleanup are accepted. **Completed**; D97 report/release/fingerprint unchanged; final account charge unverified. Documentation-only closure commit authorized; no push or M1-08 work.

#### M1-08 — Restrict retrieval to ready releases and current approval

**Epic:** E4 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-07 · **Effort:** 6–10 h.

- **Objective/output:** A least-privilege RPC returns only release-member chunks with matching fingerprint and currently public/approved sources.
- **Files:** retrieval SQL migration, runtime role grants, isolated DB query tests.
- **Steps/bounds:** Accept bounded query vector/match count and server-controlled release/fingerprint/filters; join release/document/source state; pin privileged search path if applicable. Reject invalid dimensions/not-ready/mismatched releases. No visitor-controlled release override or locale-only retrieval.
- **Acceptance:** Cross-release, private/draft/revoked and wrong-fingerprint rows never leak; revoking a source excludes it even from a retained historical release.
- **Verification/rationale:** Real DB RPC/RLS negative tests catch the actual security boundary; do not mock filters.
- **Done/evidence:** Record access matrix results and runtime credential contract. **Assistance:** T09.
- **Offline implementation (D99):** Additive migration and focused synthetic SQL cases authored; [RPC/access contract](docs/retrieval-rpc.md) and [offline verification](docs/verification/M1-08.md). Three accepted migrations and real corpus unchanged. **Acceptance pending:** separately authorized real PostgreSQL RPC/RLS/access-matrix execution, migration rollback and membership cleanup. No live migration or Docker execution authorized/performed; existing execution capabilities unchanged. M1-09 remains Not started.
- **Bounded attempt (D100):** Owner accepts offline work and authorizes conditional synthetic/persistent verification. Fresh offline regressions **200 passed**; read-only Docker inventory preflight failed before SQL or resource creation. Stopped without code change/retry; **92 SQL cases not reached**, Phase B not entered. No persistent database access/mutation. [Failure and remaining blocker](docs/verification/M1-08-integration.md). Status remains In progress.
- **Fresh corrected execution (D101):** Exact invalid `label!` filter corrected with positive inventory and verified client-side ownership; **342** focused tests and final **17** handoff checks passed. **92/92 real SQL cases passed**, migration rollback, role cleanup and disposable removal verified. Persistent identity/permissions/release/counts passed; required backup failed authentication before any migration or corpus write. Stopped without retry; persistent migration/retrieval/preservation pending. [Actual results](docs/verification/M1-08-D101.md). **In progress**.
- **Final completion (D102):** Owner accepts D101 Phase A; not repeated. Missing old passfile diagnosed and replaced with private temporary 0600 PGPASSFILE for the existing administrator; cleanup verified. **95** focused tests and final **18** credential checks passed. One fresh Phase B produced/validated a complete restricted backup, committed only migration four, verified eight exact citation results plus EXECUTE/input-isolation denials, and confirmed all corpus records, binary vectors, fingerprint/release identities and existing security unchanged. Temporary migration membership absent; authorization revoked. [Acceptance and backup evidence](docs/verification/M1-08-D102.md). **Completed** under the owner's conditional completion instruction; no commit, push or M1-09 work.

#### M1-09 — Retrieve matching evidence in the TypeScript runtime

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-05, M1-08 · **Effort:** 6–10 h.

- **Objective/output:** One server-only retriever embeds a question and queries the configured ready release with safe typed results.
- **Files:** `lib/ai/{embedding-provider,voyage}.ts`, `lib/rag/{retriever,types}.ts`, `lib/supabase/server.ts`, focused integration tests.
- **Steps/bounds:** Consume shared fingerprint/config, validate metadata and vector shape, select bounded useful chunks (initially 5–8), expose safe ranks/scores and provenance. Preserve multilingual recall and category distinctions. No second indexer, arbitrary SQL, or live provider requirement in ordinary tests.
- **Acceptance:** Queries in supported languages can retrieve original-language sources; DB outage/mismatch yields safe failure; server sets release/fingerprint regardless of visitor input.
- **Verification/rationale:** TS retrieval integration with a real seeded RPC and stub query embeddings verifies runtime/DB mapping.
- **Done/evidence:** **Completed under D109** after the owner-authorized paced six-query continuation. D106's **15/15** real restricted gateway/RPC integration tests and D103/D108 offline contracts/security/error checks remain accepted. D108/D109 measured all nine fixed real multilingual CV/course queries: **macro Recall@8 1.0**, exact expected evidence at ranks 1 for eight questions and rank 2 for English progress. Six continuation requests all HTTP 200, each separated by ≥65 seconds; **0 new 429 / 0 automatic retries**, no successful employment query repeated. Cumulative **10 attempts (9 successes, 1 earlier 429), 185 reported tokens, USD 0.00002220 estimated**. Prior results preserved; temporary access/processes/secrets/authority cleaned and corpus/vector/original-security hashes unchanged, independently verified. [Final original-criteria acceptance matrix](docs/verification/M1-09.md#d109--six-paced-queries-passed-m1-09-completed) and [full ranked/usage evidence](docs/verification/M1-09-semantic-results.json). No numeric threshold invented or original acceptance gap remains. No M1-10, reindex, commit, push or deployment; integrated release checklists remain pending. **Assistance:** approved existing T08/T14, temporary PostgREST/libpq path; no new dependency/tool setup.

#### M1-10 — Resolve citations to verified public anchors

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-08, M1-09 · **Effort:** 3–5 h.

- **Objective/output:** Retrieved chunk-version IDs resolve to safe locale-preserving CV/course links and literal excerpts.
- **Files:** `lib/rag/citations.ts`, shared citation schema, anchor lookup, citation tests.
- **Steps/bounds:** Allow only retrieved IDs and current approved metadata; validate actual CV-section/course-module HTML anchors. Reject fabricated IDs/URLs; use approved course detail fallback when module anchor cannot be used, or fail validation. Keep official external course URL separate.
- **Acceptance:** A real cited module opens at its heading; revoked/missing/nonretrieved citations and unsafe hrefs never display; quotation text matches evidence literally.
- **Verification/rationale:** Citation unit boundary cases and reuse the existing course anchor browser flow; no third-party Udemy UI checks.
- **Done/evidence:** **Completed under D111**: retrieved membership, existing release/revision/chunk descriptor hashes, fresh source approval/hash checks, shared rendered anchors, literal excerpts and safe locale paths. **612 tests / 54 citation cases**, typecheck/lint/format/whitespace checks and production build pass; all 33 real local chunks resolve to rendered HTML anchors in each locale and three fresh Chromium locale groups reach the cited module heading. All original task acceptance verified offline; no live provider/database integration required. Integrated release checklists remain pending. [Verification and original-criteria matrix](docs/verification/M1-10.md). **Assistance:** approved existing T08 tooling and T14; no new setup.

#### M1-11 — Implement the configured Gemini provider

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-01 · **Effort:** 6–10 h.

- **Objective/output:** A working Gemini adapter implements a narrow shared `LLMProvider` streaming/cancellation/error/usage contract.
- **Files:** `lib/ai/{llm-provider,gemini}.ts`, phase-aware server config, `.env.example`, provider contract tests.
- **Steps/bounds:** Verify the approved model ID, reasoning settings, account/region access, quota and pricing. Configure time/token limits and safe streaming through one implementation path. D145 records the MVP switch to `gemini-3.5-flash-lite`; the original M1-11 evidence is retained below.
- **Acceptance:** Deterministic stream/error/cancel contract passes; an authorized H4 minimal live smoke verifies actual model access. Missing OpenAI/auth keys do not block a Gemini-only runtime or static build.
- **Verification/rationale:** Stubbed provider integration plus one bounded authorized API smoke, distinct from RAG evaluation.
- **Done/evidence:** Record verified model/SDK/limits and smoke result; document phase-specific env requirements. **Assistance:** T02/T10.
- **D113 progress:** Implemented the narrow server-only provider contract and exact-model REST/SSE adapter with existing approved tools, lazy Gemini-only configuration and deterministic offline tests. No SDK dependency or model substitution. [Actual verification, limits and proposed single synthetic live smoke](docs/verification/M1-11.md). **In progress:** authorized H4 live model-access acceptance remains pending; no downstream workflow/UI, paid request, database/corpus change, commit, push or deployment.
- **D114 preflight:** Owner accepts offline work and authorizes one exact synthetic smoke plus applicable data terms. No server Gemini key available through process/normal project environment loading; account/billing/quota not established. **Stopped before transmission: 0 requests, no retry**, allowance unused. Actual smoke and original live-access acceptance remain pending; production implementation unchanged. [Preflight record](docs/verification/M1-11.md#d114--owner-authorized-single-smoke-preflight-stopped).
- **D115 continuation:** `.env` verified ignored/untracked; server key now loads securely through existing `@next/env`. Actual-provider smoke runner passed one offline dry-run and 72 provider tests passed again. Account/billing/quota confirmation remains pending; **0 live requests**, no retry or implementation change. **In progress**, unchanged single-request allowance unused. [Evidence](docs/verification/M1-11.md#d115--ignored-env-key-loaded-account-readiness-pending).
- **D116 live result:** Owner resolves Free/Paid tier/privacy/quota/input-planning preflight decisions and authorizes the one fixed request. Actual provider returns **HTTP 503**, safe `provider_failure`, after **7,236 ms**. **1 attempt / 0 retries**; no answer, returned model identity or token usage. **In progress** for successful actual access/streaming/usage acceptance; authorization consumed, no further request or model change. Production implementation unchanged. [Evidence](docs/verification/M1-11.md#d116--single-live-smoke-returned-http-503-no-retry).
- **D117 fresh authorization/result:** Exactly one separately authorized new request with identical implementation/configuration times out before HTTP headers: safe `timeout`, **20,017 ms** elapsed with **20,000 ms** deadline. **1 new attempt / 0 automatic retries**, cumulative two requests. No answer, returned identity, usage or measured cost; no investigation/model change. **In progress**; fresh allowance consumed and successful original live acceptance still pending. [Evidence](docs/verification/M1-11.md#d117--separately-authorized-retry-timed-out-no-further-request).
- **D118 final acceptance:** Offline official-API conformance/proxy/deadline review found no concrete defect; **72 provider + 3 diagnostic tests passed**. One newly authorized 60-second diagnostic request returns **HTTP 200 / exact OK / gemini-3.8-flash / STOP**, valid **18 input + 1 output + 0 thinking = 19 tokens**, estimated **USD 0.00001725**, elapsed **28,851 ms**, no automatic retry. Original criteria satisfied; **Completed**. Production default remains 20 seconds, whose latency limitation is documented; no production behavior changed or integrated release claimed. [Full acceptance and proposed six-file commit](docs/verification/M1-11.md#d118--final-offline-diagnostic-and-60-second-live-smoke-passed). No commit/push/deploy or M1-12.

#### M1-12 — Enforce request, privacy, and spending boundaries

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-05, M1-11 · **Effort:** 6–10 h.

- **Objective/output:** Reusable validation and distributed production usage controls reject unsafe/excessive requests before costly work.
- **Files:** `lib/security/rate-limit.ts`, chat payload schema, security headers/server config, request-boundary tests, privacy notice/messages.
- **Steps/bounds:** Start with 800-character messages, about six local history turns, bounded chunks/context/output, roughly 10 requests/IP/10 minutes subject to calibration, shared quota across locales, concurrency/timeout limits and budget ceiling. Use distributed storage in production; dev-only memory fallback. Add CSP compatible with theme scripts, other specified headers, safe localized errors/request IDs, no raw question/secret logs. No visitor accounts or challenge without abuse evidence.
- **Acceptance:** Invalid/overquota/cost-cap paths fail before provider calls; locale switching cannot reset quota; missing production limiter cannot enable unlimited chat; secrets never enter client config.
- **Verification/rationale:** Route-boundary integration with deterministic limiter/provider boundaries catches bypasses, not vendor uptime.
- **Done/evidence:** Record enforcement checks and operator-configured limits/retention instructions. **Dependencies:** H6. **Assistance:** T08.
- **D120 offline progress:** Reusable strict payload/token/context boundary; atomic request/concurrency/spending reservation interface; development-only memory policy; fail-closed production construction/storage failures; cancellation/deadline/cleanup; safe request IDs, allowlist logs, localized errors/privacy notices and baseline headers preserving existing hash CSP/PDF caching. [Verification, exact H6 decisions and operator handoff](docs/verification/M1-12.md). No production budgets, distributed service, live provider requests or subsequent task implemented. Original acceptance remains pending real approved distributed configuration, token/cost envelope and retained operator policy. **In progress**; no release checklist changed.
- **D121 distributed progress:** Owner approves H6 service/Free plan and explicit limits. Implemented native REST/EVAL adapter, atomic admission/settlement scripts, UTC monthly integer money accounting, safe unknown/crashed reservations, daily HMAC aliases, verified-proxy-only extraction and optional request-local Voyage usage observer. Existing retrieval/citation contracts and Gemini 20-second timeout unchanged. [Verification, approved policy, precise token gap and deployment handoff](docs/verification/M1-12.md). No new dependency, Redis provisioning/production connection or paid provider call. Real Lua/distributed acceptance and remaining runtime/privacy/token configuration are pending; **In progress**.
- **D122 real integration:** One newly authorized run passes **all five real Upstash cases**, 56 HTTP requests/0 retries/0 AI calls; exact owned-key cleanup and absence verified. [Results and limits](docs/verification/M1-12.md#d122--one-authorized-upstash-integration-passed). Test account/configuration gate resolved within the authorized test scope. Verified production token bounds/cost envelope, production metering/ledger/proxy/HMAC and final privacy/deployment gates remain; **In progress**. No production activation, subsequent task or integrated release acceptance.

- **D123 offline acceptance review:** Owner accepts/reuses D122. Production configuration, one-query scope, usage provenance, safe refunds, approved-source privacy contact and monetary envelope now have offline enforcement/tests. [Proof and remaining counter decision](docs/verification/M1-12.md#d123--offline-token-cost-identity-and-privacy-acceptance-review). Voyage 120K reservation plus 2,346 Gemini input / 1,024 generated tokens fits USD 0.02; no budget increase. Missing verified Gemini input/context counting keeps the factory fail-closed and **M1-12 In progress**. Deployment values remain separate activation gates; no service API calls or Redis replay.

- **D124 completed:** Owner accepts D122/D123 and authorizes official countTokens. Implemented exact whole-input counting after reservation, same-payload single-use generation proof, strict count/error/timeout/privacy validation and conservative usage handling. One authorized synthetic count passes (79 tokens / HTTP 200 / 322 ms); no generation/Voyage/Redis calls. All 856 offline tests pass, 11 gated cases skipped; typecheck, lint and production build pass. [Final original acceptance and deployment-only handoff](docs/verification/M1-12.md#d124--verified-gemini-counting-and-final-acceptance). **Completed**; no deployment, subsequent task, commit or release-checklist change.

#### M1-13 — Generate grounded answers and validate the response contract

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-09, M1-10, M1-11, M1-12 · **Effort:** 6–10 h.

- **Objective/output:** The existing runtime retrieval/provider path produces a validated typed answer or refusal for the later chat route, independently callable in integration tests.
- **Files:** English prompt/policy, a small server-side answer orchestration module, existing response/citation schemas, focused integration tests.
- **Steps/bounds:** Delimit untrusted evidence, distinguish work/syllabus/progress/exercises, identify the AI assistant without impersonation, apply unsupported/private-phone/out-of-scope refusal and locale policy. Invoke the existing provider once; validate response shape, retrieved citation IDs, literal excerpts and current-approved links before returning an accepted answer. Empty evidence bypasses factual generation; invalid results become a safe refusal/error. Accept the existing cancellation signal, but leave HTTP framing, disconnect handling and UI to M1-14/M1-15. No second LLM verifier, autonomous agent, parallel generation pipeline or general orchestration framework.
- **Acceptance:** Controlled grounded and refusal cases return the expected contract; fake/nonretrieved citations and injection fixtures cannot produce an accepted unsupported answer or disclose context/secrets. A valid citation ID alone is not proof of semantic support: real grounding quality remains subject to M1-16 evaluation.
- **Verification/rationale:** Deterministic integration of real retrieval/policy/citation logic with a stub paid provider isolates answer-policy defects from transport; reuse M1-10 citation cases rather than duplicate them.
- **Done/evidence:** Record answer/refusal contract, acceptance/rejection results and the validation boundary. **Assistance:** T08/T10.

- **D126 implementation:** Server-only canonical answer workflow reuses existing retrieval, citation resolution, counted Gemini generation and M1-12 admission/settlement. Empty/private/course-only-experience paths decline without inference; output is buffered and validated inside the deadline before return/refund. [Acceptance matrix, privacy, semantic limitations and checks](docs/verification/M1-13.md). **Completed**: 62 focused answer cases, final 918-test offline suite (11 justified live/local skips), typecheck/lint/format/build and integrity/privacy checks passed; no live services, UI/transport, next task, commit or deployment.

#### M1-14 — Transport validated chat responses with cancellation and safe failures

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-13 · **Effort:** 5–8 h.

- **Objective/output:** `/api/chat` exposes the verified response contract through one streaming transport with bounded cancellation and failure behavior.
- **Files:** `app/api/chat/route.ts`, minimal shared stream event/response types, existing provider abort integration, transport-focused route tests.
- **Steps/bounds:** Apply M1-12 guards before retrieval/provider work; call the M1-13 answer path once. For the MVP, stream safe status events while buffering provider text server-side; release answer text/citations only after the complete result passes M1-13 validation. The validated result may travel progressively without artificial delays. This chooses a simple validation boundary over speculative per-token verification. Propagate request cancellation/disconnect and timeout to in-flight provider/retrieval calls where supported, stop emission, and map pre-stream vs mid-stream errors to safe responses. No raw draft deltas or provider errors reach visitors, and no extra generation call is used for delivery.
- **Acceptance:** Unvalidated/provisional text never appears in answer events or as a sourced fact. Rejected output cannot be converted into an accepted final response. Cancel, disconnect, timeout, malformed provider events and failure after status emission produce no late answer/citation events or internal error disclosure. Final text/citations/release/request IDs match M1-13's validated result.
- **Verification/rationale:** Route integration with controllable provider streams exercises framing, cancellation and terminal-state behavior; retain policy assertions in M1-13 and reserve browser UX for M1-15. Include invalid draft output followed by a failure to prove no factual leakage before validation.
- **Done/evidence:** Record stream contract/state outcomes and cancellation/timeout limits. Document the MVP tradeoff that answer text waits for full validation; safe status feedback remains progressive. **Assistance:** T08/T10; use AI SDK only if compatible transport is simpler.

- **D128 implementation:** POST SSE sends only safe processing status before the unchanged M1-13 validated ChatResponse or existing sanitized error. Bounded input/config/overall deadline, request and reader cancellation, late-output suppression and no retries; existing accounting remains authoritative. [Wire/acceptance/deployment handoff and checks](docs/verification/M1-14.md). **Completed**: 971 tests passed (53 new, 11 justified skips), typecheck/lint/format/build, client import rejection and integrity/privacy checks passed. Next-supported server-only imports fix the new Node route without changing business/security contracts; no services, corpus, UI, next task, commit or deployment.

#### M1-15 — Expose an accessible chat and resilient public UI

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-09, M1-03, M1-14 · **Effort:** 4–7 h.

- **Objective/output:** Visitors ask questions, see progressive responses and verified source links, cancel requests, and continue using CV/course/PDF during outages.
- **Files:** `components/chat/`, public entry controls, localized messages, `error.tsx`/`not-found.tsx`, critical browser flows.
- **Steps/bounds:** Label AI/data notice and input, use accessible streaming status/focus, Enter/Shift+Enter, cancellation, source-language labels, visible refusal/retryable error states. Render only M1-14 accepted answer/citation events as factual output; status/progress is not evidence. Ignore late events after cancellation or replacement of a request. Keep chat noncritical/lazy where appropriate; bound ephemeral local conversation. No visitor login or exact-wording provider assertions.
- **Acceptance:** One grounded question leads to an actual course/CV anchor; unsupported question declines; provider failure leaves navigation and all three manifest downloads available.
- **Verification/rationale:** Reuse accepted synthetic browser evidence for outage resilience and UI behavior. Verify the real answer's citation link and perform one concise manual accessibility review covering keyboard, focus, screen-reader announcements, zoom and contrast. Reuse these findings at the release boundary where applicable.
- **Done/evidence:** Record browser results and manual keyboard review. **Assistance:** T08/T12.
- **D130 implementation:** Localized lazy chat, exact M1-14 SSE consumer, contract-checked response/citation rendering, bounded ephemeral history, cancellation/late-response protection and localized page fallbacks. Offline verification and original acceptance mapping are in [M1-15 report](docs/verification/M1-15.md). D131 closes localized static 404 behavior and expands browser checks; see its manual checklist and exact live proposal in the report. Keep **In progress** pending real grounded/refusal and owner manual accessibility acceptance; Lighthouse unavailable, no live services or activation. Reused T08/T14/T15 and approved project-local Playwright/Chromium; no new tools.
- **D133 authorized local attempt:** D97 artifact restored and ready corpus/security verified; first fixed question embedded/retrieved successfully but failed prepared-input validation before Gemini. Stopped without retries; remaining two questions unsubmitted. Real grounded/refusal/browser acceptance remains pending; see D133 evidence above and report. No production activation.
- **D134 offline correction:** Budget-aware complete evidence-prefix preparation fixes the oversized-input defect without raising limits or changing ranking/citation/counting/security contracts. Focused regressions and typecheck/lint/build pass. No external service/database calls; a live React retry remains separately authorized. **In progress**.
- **D135 single authorized React retry:** Prepared bytes pass (15,517); official Gemini count is 2,982 > 2,346, so generation is correctly blocked. Exactly one submission, no retry, ledger reconciliation and bridge cleanup pass. Actual grounded/refusal/citation/browser acceptance still pending. **In progress**; no production activation.
- **D136 offline sizing:** Two complete chunks maximum and a 7,000-byte canonical-provider-body planning target leave byte headroom while accounting for all fixed/history/citation overhead. 327 focused tests and typecheck/lint/format/build pass; Git evidence in report. No external service or ledger operation. Official Gemini counting remains necessary; **In progress**.
- **D137 final authorized React attempt:** Official count 1,420 passes; 2 chunks, 6,644 prepared bytes, identical counted generation. One generation returns upstream HTTP 503; no answer/citations, no retry, no timeout. Ledger USD 0.04 history preserved, USD 0.02 addition retained and reconciled; bridge cleanup passes. Grounded-answer criterion not passed; **In progress**.
- **D138 provider review:** Prior 503 consistent with transient failure, but official Gemini 3.8 guidance flags the serializer's explicit `candidateCount: 1` as unsupported. Generic docs conflict; this is a compatibility concern, not a proven cause of 503. Conditional retry withheld under owner stop condition. Zero provider/database/Redis calls or reservations, USD 0.06 history untouched, no code changes; **In progress**.
- **D139 compatibility fix:** Unsupported candidate count removed from shared count/generation serialization; LOW/output limits and single-use exact-payload proof retained. Opt-in bounded server-private diagnostics redact messages/details/unknown headers and never retry or expose metadata publicly. 478 focused tests and typecheck/lint/format/build pass. No live calls, context/spending/deadline/ingress or ledger changes; fresh bounded retry requires authorization. **In progress**.
- **D140 one authorized corrected attempt:** Official count 1,417 and byte/compatibility/proof checks pass; generation receives no HTTP headers before the existing overall 20-second deadline. No answer/citations, no retry; HTTP diagnostics unavailable, lower-level cancellation traced to parent deadline. Ledger USD 0.06 preserved plus USD 0.02 retained/reconciled, total USD 0.08; bridge cleanup passes. Grounded criterion not passed; **In progress**.
- **D141 offline 60-second review:** Existing transport/boundary/admission caps reject 60 seconds; fixed 40-second Redis lease cannot safely cover it. Synthetic check passes; conditional real test stopped before external calls/reservation. Minimal explicit test-only deadline plus matching lease/receipt change proposed, not implemented. Production remains 20 seconds, last-verified USD 0.08 untouched; **In progress**.
- **D142 private 60/80-second policy:** Explicit opaque capability isolates the authorized local test; production remains 20/40. Offline verification passes; one real attempt returns Gemini 503 in 14.191 seconds, no timeout or validated answer. Count 1,419; ledger USD 0.08 preserved plus USD 0.02 retained/reconciled, total USD 0.10. Cleanup passes, no retries. **In progress**.
- **D143 checkpoint:** Offline provider evidence, all 48 pending files, secrets/integrity and public/test isolation reviewed for the explicitly authorized scoped commit. No new live calls; HTTP 503 availability cause remains unconfirmed. Completed implementation is preserved separately from pending actual grounded-answer/refusal/human accessibility acceptance. **In progress**.
- **D153 structured outputs:** Focused checks passed. The single authorized React CV submission reached `paragraph_support` and produced no accepted response. Grounded answer, browser citation navigation, live refusal and manual accessibility acceptance remain open. **In progress**. [D153 verification](docs/verification/M1-15.md#d153--native-gemini-structured-outputs)

- **D154 grounded acceptance:** The English React CV question returned a validated answer with two approved CV citations. Local Chromium followed the employment link and verified both anchors. Reuse it as the professional-experience case in M1-16 for the same configuration. Live refusal and manual accessibility acceptance remain open. **In progress**. [D154 verification](docs/verification/M1-15.md#d154--answer-level-citations-and-grounded-acceptance)
- **D155 consolidated acceptance:** The English unsupported salary question returned a validated refusal with no citations. D154 covers grounded browser navigation, and D130/D131 cover outage resilience. The loopback demo and owner checklist are ready. **In progress** pending owner visual, keyboard and screen-reader sign-off. [D155 acceptance](docs/verification/M1-15.md#d155--consolidated-local-acceptance)
- **D156 visual refinement:** Refined the public homepage, CV, courses, preferences and simulated chat for owner review. **In progress** pending approval of the redesigned interface and human accessibility review. [D156 evidence and preview](docs/verification/M1-15.md#d156--portfolio-visual-refinement)
- **D157 editorial review:** Added the single-row mobile header, editorial experience and course timelines, source disclosures, and compact chat composer. **In progress** pending owner visual and human accessibility approval. [D157 preview and evidence](docs/verification/M1-15.md#d157--editorial-portfolio-review)
- **D158 final visual polish:** Added the localized Digital Twin network, anchored the professional intro with a bounded desktop transcript, and refined typography, source excerpts, and navigation feedback. **In progress** pending owner visual and human accessibility approval. [D158 preview and evidence](docs/verification/M1-15.md#d158--final-visual-polish)
- **D159 interactive visual signature:** Enlarged the six-node diagram, added localized interactive explanations and explicit navigation, and sourced readable citation labels from approved page headings. **In progress** pending owner visual and human accessibility approval. [D159 preview and evidence](docs/verification/M1-15.md#d159--interactive-visual-signature)
- **D160 network refinement:** Knowledge links navigate on first activation. Intelligence buttons still explain their topics. Switching views preserves the draft, transcript and any active request. **In progress** pending owner acceptance. [D160 preview and evidence](docs/verification/M1-15.md#d160--network-navigation-and-chat-switching)
- **D161–D162 final refinements:** All six network labels fit in the three locales. The wider desktop panel preserves the mobile stack. Language switching preserves the reading position, localized route, citation fragment and keyboard focus. [D161 label fit](docs/verification/M1-15.md#d161--network-node-label-fit), [D162 layout and navigation](docs/verification/M1-15.md#d162--wider-network-and-locale-navigation)
- **D163 owner acceptance:** The owner approved the complete redesign and concise manual accessibility review on December 2, 2026. D154 grounded citation navigation, D155 unsupported refusal, and D130/D131 outage resilience meet the remaining acceptance criteria. **Completed**. The single manual pre-release Lighthouse check remains in M1-19. [Final acceptance](docs/verification/M1-15.md#d163--final-owner-acceptance)

#### M1-16 — Measure the initial multilingual RAG baseline

**Epic:** E5 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-07, M1-13, M1-15 · **Effort:** 4–7 h plus authorized evaluation.

- **Objective/output:** A compact MVP report from six representative questions within the approved 6–10 range across Brazilian Portuguese, Italian, and US English. Preserve the `rag:eval` Python CLI interface if automation is needed.
- **Files:** Evaluation questions and report. Use the existing harness and add only the Python CLI support needed for a reproducible run.
- **Steps/bounds:** Cover professional experience, education, course content, unsupported questions and privacy refusals. Check answer language, evidence category and citation accuracy for grounded cases, including real anchors. Record latency and cost. Reuse applicable historical live evidence for the same case, corpus and model when focused regressions verify the affected behavior. Consolidate the remaining questions in one bounded session where practical. Repeat only failed or affected cases.
- **Acceptance:** Real approved sources ground results; weak cases and limitations are explicit; API failures/incomplete runs remain reported as pending, not passes.
- **Verification/rationale:** Keep the bounded provider-backed baseline separate from PR checks. Validate only the changed dataset or CLI behavior offline.
- **Done/evidence:** Record release/fingerprint/model/prompt versions, measured report and disposition of MVP-blocking failures. **Assistance:** T07/T10.
- **M1-15 evidence for the baseline:** Count the successful D154 English React CV question as historical live evidence from the same release, embedding fingerprint and model. Its recorded grounding, citations, 3,688 ms latency and USD 0.002147 estimated provider cost apply to the D154 prompt. Keep D153 as historical evidence for the superseded prompt. [D154 evidence](docs/verification/M1-15.md#d154--answer-level-citations-and-grounded-acceptance)
- **D155 baseline:** All six cases have recorded outcomes. The two course cases remain pending after a loopback relay rejection and a schema-inclusive input count above the existing token ceiling. Resume with only the affected course cases after targeted correction and separate live authorization. [Measured baseline](docs/verification/M1-16.md)
- **D164 targeted acceptance:** Case 03 passed after the bounded relay fix. Case 04 packed its relevant Week 5 progress evidence within the existing ceiling at 2,240 of 2,346 tokens including schema overhead, but the live response failed citation validation. Four earlier passes were reused. **In progress, five of six accepted.** Two authorized submissions used USD 0.04 gross reservation and USD 0.003159 estimated provider spend, with zero retries. [Verification and blocker](docs/verification/M1-16.md#d164--targeted-week-5-acceptance)
- **D165 single attempt:** Case 04 stopped before generation at the 2,346-token guard after packing two Week 5 chunks and counting 2,672 tokens including schema overhead. The candidate was removed. The single submission retained USD 0.02 in reservation, incurred an estimated USD 0.000005 in Voyage usage and had zero retries. **In progress, five of six accepted.** [Verification and exact rejection rule](docs/verification/M1-16.md#d165--single-case-04-attempt)
- **D166 completed:** Official count with one bounded context reduction, compact model draft and server-built citations passed focused offline verification. Case 04 passed in 1,598 ms with a verified Week 5 progress citation and an explicit lack of published exercise evidence. The first count was 430 + 255 = 685 of 2,346, and generation matched that request. Estimated provider cost USD 0.000349, one USD 0.02 reservation, zero retries. Five accepted results carried forward. **Completed, six of six accepted.** [Verification and final acceptance](docs/verification/M1-16.md#d166--counted-context-and-server-built-citations)

#### M1-17 — Run reproducible CI validation without production secrets

**Epic:** E7 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M0-09, M0-10, M1-03 · **Effort:** 6–10 h.

- **Objective/output:** A GitHub Actions validation workflow and equivalent documented local commands can install locked dependencies, validate content and build/test without deployment or paid-provider secrets.
- **Files:** validation workflow in `.github/workflows/`, existing npm/uv test/build commands, controlled fixture configuration, README CI prerequisites.
- **Steps/bounds:** Use locked dependencies, lint/types, source and reviewed-translation validation, and existing checks selected by risk. Use controlled PDF inputs for the build check. Exercise real isolated PostgreSQL/pgvector when the affected boundary requires it and use fixtures at paid service boundaries. Use one validation workflow and the existing tools. Live indexing and deployment belong to M1-18 and M1-19.
- **Acceptance:** A clean runner/local environment executes the commands without provider/deploy credentials; invalid source/translation or missing PDF artifacts fail the appropriate step. The produced validation artifact is clearly a fixture/test artifact and cannot be used as the real MVP release. Workflow execution requires H7, but authoring/local verification does not.
- **Verification/rationale:** One clean-environment deterministic workflow/local run proves reproducible prerequisites. Reuse existing tests and their meaningful failure cases; do not add tests of YAML text or rerun unrelated suites for each later task.
- **Done/evidence:** Record exact commands/runtime versions and hosted Actions result when H7 exists; hosted verification stays pending until then. **Dependencies:** H7 for hosted execution only; local isolated DB prerequisites apply where its tests are included. **Assistance:** T07/T08/T09.
- **D167 completion:** One read-only, SHA-pinned validation workflow and matching local command. D08 closed after advisory withdrawal and targeted remediation of the three active lint-tree advisories. The corrected local rehearsal covered immutable dependency installation, zero npm findings, source and translation validation, lint, types, 1,133 Vitest passes, 1,282 offline pytest passes across the rehearsal and Git-history correction, and three verified A4 PDFs plus the final Next.js build and CSP. The release gate rejects its validation-only output. **Completed locally.** Hosted Actions remains pending under H7. [Verification](docs/verification/M1-17.md).

#### M1-18 — Prepare one consistent corpus, PDF and website build artifact

**Epic:** E7 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed · **Prerequisites:** M1-08, M1-17 · **Effort:** 8–14 h.

- **Objective/output:** A protected GitHub Actions preparation job produces a deployable website artifact containing the verified PDFs/manifest and configured for its matching approved ready corpus release.
- **Files:** coordinated preparation steps in the existing workflow, minimal artifact validation/build configuration, README preparation instructions.
- **Steps/bounds:** Validate approved content and reviewed bundles on one source revision. Prefer a validated hosted ready release when its identities match. If preparation is required, use the authorized offline pipeline outside the website build. Record source revision, release ID and embedding fingerprint. Generate and verify all three hashed PDFs and their manifest using the existing print scripts, then build with those exact inputs. Reject stale, missing or mismatched inputs and serialize the protected preparation/deploy workflow. Full DB concurrency and retention automation remain M2 work. Deployment belongs to M1-19.
- **Acceptance:** The final artifact references existing current PDF URLs and the recorded ready release/fingerprint; fixture-only validation artifacts cannot pass as real release inputs. Interrupted indexing, failed PDF verification, source-revision or fingerprint mismatch prevents a deployable output and leaves the previous live deployment intact. Reuse validated unchanged inputs only when identities match; never mix artifacts from different source revisions by filename alone.
- **Verification/rationale:** Controlled artifact integration/rehearsal uses the existing indexer/RPC/PDF validators with representative failure injection and real isolated DB semantics; stub paid boundaries for deterministic checks. One authorized real preparation run validates H4/H5 integration before the MVP deployment, without repeating broad provider evaluations.
- **Done/evidence:** Record Actions run or local rehearsal, source revision, ready release/fingerprint, PDF manifest hashes and final artifact identity; hosted/real-provider evidence stays pending until authorized. **Dependencies:** H4/H5 for real corpus preparation; H7 for hosted Actions, not local rehearsal. **Assistance:** T07/T08/T09/T11.

- **D168 preparation:** Manual protected `main` job verifies hosted D97, builds and checks the matching PDFs and Vercel production-target archive, and retains the receipt and digests. The one-time transfer preserves original UUIDs and binary vectors and uses the existing readiness transaction. The Next.js chat trace includes manifest-approved Markdown, and the final PDF gate explicitly rejects the validation marker. Owner-authorized Frankfurt Supabase transfer completed with matching D97 rows and all 33 binary vectors. Hosted role/RLS and SQL RPC checks passed. The restricted JWT passed HTTPS retrieval of all 33 descriptors and both access denials. The first protected preparation stopped at the GitHub runtime JWT syntax gate. The authorized retry passed hosted retrieval, PDFs, and the Vercel build, but the final gate could not verify the chat function corpus files in the prebuilt layout. No artifact or receipt was produced. The owner approved a targeted standalone packaging correction and one fresh preparation. The CLI and artifact action pins are unchanged. The package gate now logs only allowlisted tracing and package diagnostics if corpus files fail verification. [Runbook](docs/hosted-mvp-release.md) · [Verification](docs/verification/M1-18.md).

- **D168 acceptance:** [Protected run 46921519949](https://github.com/guerraruy/digital-twin/actions/runs/46921519949) and [artifact 15628381062](https://github.com/guerraruy/digital-twin/actions/runs/46921519949/artifacts/15628381062) passed. Download verification confirmed the artifact and receipt digests, the ready D97 identity, all three current PDFs, and the standalone chat function with all seven matching inputs. See the [accepted release evidence](docs/verification/M1-18.md#accepted-standalone-release). M1-19 remains Not started.

#### M1-19 — Deploy the prepared preview and verify the integrated MVP

**Epic:** E7 · **Milestone:** M1 · **Priority:** P0 · **Status:** Completed (technical MVP) · **Prerequisites:** M1-15, M1-16, M1-18 · **Effort:** 6–10 h plus account setup waiting.

- **Objective/output:** The same protected GitHub Actions workflow deploys the prepared artifact to a reachable Vercel preview and supplies integrated MVP acceptance evidence.
- **Files:** controlled deploy/smoke steps in the existing workflow, Vercel project configuration, README preview/publish instructions, MVP checklist evidence in this plan.
- **Steps/bounds:** Use scoped H7/H9 credentials and active server-side H4/H5/H6 configuration; deploy only the successful M1-18 artifact with the recorded source/release/fingerprint/PDF identities. It must include the completed chat work and match the evaluated corpus/model/prompt; if inputs change, rerun affected checks and preparation before deployment rather than silently rebuilding here. Verify current publication approval before releasing the artifact. Gate independent Vercel auto-deploys, including previews that could bypass preparation; do not rebuild from a different revision, reindex in Vercel, or invent an alternate local CLI publication path. Use the prepared production-target Vercel artifact for a staged deployment with domain assignment disabled. Smoke its unique URL before any separately approved promotion of that same deployment. Keep previous live deployment on failure. Production promotion remains separately authorized and uses this same coordinated path.
- **Acceptance:** Preview URL serves the matching CV/course/module pages, three manifest-linked PDFs and functional limited Gemini chat/refusals; source/phone/content review and outage fallback pass. Missing/stale artifacts cannot be deployed. Verify all MVP checklist items together before declaring the milestone ready; Inspector/OpenAI/M2 release hardening are not prerequisites.
- **Verification/rationale:** Reuse M1-15 browser and manual accessibility evidence, the matching M1-16 report, and M1-18 artifact evidence. Run a concise deployed smoke and runtime configuration/content review. Run Lighthouse once manually on a representative preview page before public release. Fix meaningful accessibility, performance and SEO findings and recheck only affected behavior. Automated Lighthouse integration and score thresholds are outside acceptance.
- **Public launch:** After preview acceptance and separate owner authorization, promote the matching artifact through the same protected path. Use `SITE_URL=https://ruyguerra.dev` for the public build metadata, verify HTTPS and localized canonicals, and preserve unrelated DNS records and subdomains. Keep the prior website/corpus/PDF release available for rollback.
- **Done/evidence:** [D169](docs/verification/M1-19.md) records Production configuration, initialized ledger and protected artifact staging. Record Actions/deploy URL, deployed source/artifact/release IDs and PDF manifest hashes, active baseline limits and MVP checklist evidence. **Dependencies:** H7/H9 for Actions/preview publication and H4/H5/H6 for real runtime; no remote/account changes are authorized by this plan. **Assistance:** T07/T08/T11; optional plugins not required.
- **Owner-operated smoke accepted:** The owner accepted [both protected smoke results and the Production ledger reconciliation](docs/verification/M1-19.md#owner-executed-hosted-smoke-and-reconciliation). Redis matched both admissions to one visitor bucket, with zero active leases and a USD 0.020330 final delta against the USD 0.04 reservation ceiling. The owner accepted the documented limits on browser timing, citation click-through, UUID correlation and refusal telemetry.
- **Public release accepted:** The owner promoted and accepted `dpl_2wpiG2XkULhvPkjFjLtc2ijHHrA4` (artifact `15640369923`) at `https://ruyguerra.dev` on December 2, 2026. [Read-only verification](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance) confirmed the Current deployment, DNS/TLS, direct ingress, localized canonicals, basic indexability, and protected fallback. Sitemap and robots coverage remain open in M4-01. The privacy, contractual and provider audience findings remain unresolved.

### M2 — Content Management & Publishing

#### M2-04 — Prepare and visually review exact CV revisions

**Epic:** E1 · **Milestone:** M2 · **Priority:** P1 (first) · **Status:** Completed · **Prerequisites:** M0-02, M0-06, M0-07, M1-01, M1-19 · **Effort:** 8–12 h.

- **Objective and reuse** — Target canonical edits, synchronize changed translation fields, and open the three actual CV pages locally. Reuse `lib/cv`, the existing translation draft/review scripts and `CvDocument`.
- **Scope** — First record the intended publication path and any blocker from Section 3.3 using local evidence. Use the smallest safe loopback review entry within existing application tooling and a private input snapshot without provider credentials. Keep public validation strict. Present the summary, diff, direct local links, expected translation/PDF/corpus impact and exact candidate revision. Reuse reviewed fields and keep the candidate and approval reference in files. Candidate PDF links or paths are added in M2-09. Publication belongs to M2-10. No separate preview app, CMS, approval database or session management.
- **Acceptance** — A factual add/update/correction/removal affects only the intended canonical scope and related locale text. All three pages are inspectable before approval. Incomplete translations are labeled during preparation and block the approval candidate. A changed input invalidates the affected approval. A normal public build cannot select the draft loader or include its outputs.
- **Verification and done** — Compare a synthetic narrow edit and preserved field reviews, open the real three locale views, and test that the public loader rejects the same unreviewed inputs and that the review entry is absent from deployable output. Document the short review handoff. **Assistance:** T14, T15, T19, T20.
- **Publication feasibility and tooling** — The owner accepted the read-only Section 3.3 review at `dc1d7d4`. Existing guarded Python components, restricted hosted retrieval, verified PDF receipts and protected Actions/Vercel staging provide the path. Scoped hosted writer authorization and admission, durable receipt/PDF recovery, credential and limits preflight, and routine release coordination remain in their assigned M2 tasks. The existing operational findings remain open. Local implementation reused T14, T15, T20 and locked T21 verification tools. No setup decision, dependency installation or service connection was needed.
- **Implementation evidence** — The private Next.js review reuses the real locale shell, CV document and translation contracts, with an exact snapshot receipt and separate decision file. See [the operator workflow](README.md#private-cv-revision-review-m2-04) and [focused verification](docs/verification/M2-04.md).
- **Owner acceptance** — The owner manually reviewed the synthetic candidate in `en-US`, `it-IT` and `pt-BR` and accepted the technical implementation and visual review experience. Editorial approval and publication authorization were not granted for the synthetic content. M2-04 is complete and its prerequisite for M2-09 is satisfied.

#### M2-09 — Review and reuse candidate CV PDFs

**Epic:** E3 · **Milestone:** M2 · **Priority:** P1 · **Status:** Done · **Prerequisites:** M1-02, M1-03, M2-04 · **Effort:** 6–10 h.

- **Objective and reuse** — Use the existing print components, Playwright generator/verifier and PDF manifest contracts to deliver three actual private review PDFs and reusable verified artifacts.
- **Scope** — Reuse the actual print path in the private review workspace and add links or paths for all three candidate PDFs to the handoff. Preserve the existing source/locale/translation/template fingerprint and record verified file digests. Reuse existing verified bytes per locale. Render only where a current, verified file is unavailable. Course- and project-only updates reuse unchanged CV files. Keep the matching approved files and receipt available beyond the temporary Actions window as needed. Verify the final artifact in M2-10 even when no PDF rendering was needed. No runtime PDF API.
- **Acceptance** — The owner can inspect all three candidate A4 files. A translation-only change invalidates only locales whose verified inputs change. Course-only input reuses all three files. Approval metadata alone does not force regeneration. Stale or tampered candidates cannot enter a release manifest.
- **Verification and done** — Compare one changed and one unchanged fingerprint scenario, exercise a tampered candidate, and review pagination and localized text when changed. Record the before/after manifest and reusable bytes for the affected candidates. **Assistance:** T20, T21.
- **Local evidence** — The integrated M2-04 handoff contains the exact snapshot, three private website URLs and three verified A4 files. The unchanged and Italian-only rehearsals exercised byte reuse and selective rendering. The approved artifacts and production gates were preserved. [Verification and review instructions](docs/verification/M2-09.md)
- **Owner acceptance** — On December 4, 2026, the owner accepted the technical implementation and visual review of all three localized CV pages and candidate PDFs. The synthetic review carried neither editorial approval nor publication authorization. M2-09 is complete. M2-08 is next when separately authorized.

#### M2-08 — Prepare and visually review course changes

**Epic:** E1 · **Milestone:** M2 · **Priority:** P1 · **Status:** Complete · **Prerequisites:** M0-03, M0-08, M2-04, M2-09 · **Effort:** 4–6 h.

- **Objective and reuse** — Reuse `content/courses/_template.md`, `lib/courses`, current completion/exercise validators and `CoursePages` for owner-directed course additions, edits and withdrawals.
- **Scope** — Prepare revised description/syllabus, recorded module/week progress, actual course completion, approved certificates and genuinely completed exercises, plus correction/removal/revocation. Preserve stable IDs, labeled original-language syllabi, authorized links and the separation between education and employment. Show a short diff/summary and actual detail preview, or listing and unavailable detail after removal. Preserve the approval boundary and report the anticipated corpus change. Excludes automatic Udemy access, proprietary materials and inferred facts.
- **Acceptance** — A synthetic progress edit remains separate from syllabus and exercises, a new unapproved course previews only locally, and a removal preview shows the correct result. The public route rejects an unapproved source. Course-only edits leave every CV PDF input unchanged. The existing Udemy contract supports manual entry. Consider other providers only when a specific owner-selected course requires it.
- **Verification and done** — Use existing course semantic checks and a focused real-page preview for the affected states. Record the exact reviewed candidate and document the completion/certificate evidence expectations. **Assistance:** T14, T15, T20.
- **Local evidence** — Three synthetic reviews cover a single-module progress update, a draft addition and a proposed withdrawal. The handoffs identify the exact snapshots, local routes and corpus impact. The approved content and all three CV PDF fingerprints are unchanged. [Verification and handoffs](docs/verification/M2-08.md)
- **Owner acceptance** — On December 4, 2026, the owner accepted the technical implementation and visual review of all three synthetic scenarios. That acceptance grants no editorial approval, withdrawal authorization or publication authorization for any candidate. The private previews were stopped and M2-08 is complete.

#### M2-01 — Reuse embeddings with complete context fingerprints

**Epic:** E4 · **Milestone:** M2 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M1-05, M1-07, M1-08 · **Effort:** 8–12 h.

- **Objective and reuse** — Extend Python corpus preparation, existing release manifests, contextual grouping, store and provider adapters. Preserve the zero-request path for an identical ready release. Before M2-01, a changed release planned embeddings for every group.
- **Scope** — Classify sources and groups against the current ready release, including changes to inputs, paths, policy or vector space. Report reused/recomputed/removed groups and bounded request/token workload before any provider transmission. Reuse vectors from compatible stored groups in PostgreSQL. Reuse is allowed only where ordered effective input, mapping and the embedding fingerprint match. Keep immutable source/document/chunk identity, provenance and release membership. Recompute every dependent vector in a changed ordered group. Excludes provider changes, reranking, a new indexer, extra cache services, workers or schedulers.
- **Acceptance** — Identical input uses zero embedding requests. Partial edits reuse compatible vectors and embed only affected groups. Reordering/replacing a group member, or a changed fingerprint, invalidates the applicable reuse. Removed sources do not enter the new release.
- **Verification and done** — Use deterministic provider requests and persisted release comparisons in isolated PostgreSQL/pgvector. Document the workload summary and incompatibility reasons. Any later live embedding has a separate bound and authorization. **Assistance:** T21.
- **Implementation evidence** — The existing Python preparation, store and provider now compare complete ordered groups against a ready baseline. The guarded path uses the resulting request plan, and a new release persists reused values under the current metadata and membership. See the [tooling checkpoint](#m2-01-incremental-embedding-tooling-checkpoint) and [verification](docs/verification/M2-01.md). Hosted writer authorization in Section 3.3 and M2-02 admission remain separate.
- **Owner acceptance** — On December 4, 2026, the owner accepted contextual-group reuse, full fingerprint compatibility, candidate metadata handling and the isolated PostgreSQL results. The owner accepted the single-ready-baseline strategy and the distinction between credential-free full-corpus estimates and store-backed incremental plans. M2-01 satisfies the prerequisite for M2-02.

#### M2-02 — Prepare and admit immutable releases safely

**Epic:** E4 · **Milestone:** M2 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M2-01 · **Effort:** 6–10 h.

- **Objective and reuse** — Extend existing guarded Python publication, PostgreSQL transition/RLS, persisted validation and runtime read-back. The single-release transition already locks the target row and validates before marking ready.
- **Scope** — Use serialized owner operations and existing PostgreSQL safeguards and Actions concurrency controls. Pin the approved source snapshot and previous authority, reconcile uncertain commits by exact release/attempt ID, and make retries safe. Add no new concurrency services or cross-system orchestration. Keep candidate additions isolated until admitted. Protect previous live eligibility during ordinary preparation. Keep explicit revocation durable across failure and prevent stale jobs from restoring it. Keep owner-operated indexing/transfers when the documented constraints require them. No automatic provider retries, schema rewrite or separate hosted worker.
- **Acceptance** — Concurrent/stale attempts cannot promote mixed inputs or overwrite ready evidence. Wrong fingerprints, drift, failed writes or uncertain outcomes cannot produce a promotable receipt. Uncertain outcomes require read-back before retry. Authorized revocation remains effective after failed preparation.
- **Verification and done** — Exercise a stale or duplicate attempt and failure or unknown outcome in the real isolated DB. Record what existing safeguards were reused and how release admission hands off to Actions. **Assistance:** T21.
- **Implementation evidence** — The guarded Python modes reuse exact editorial decision records, incremental request validation, the restricted writer, and the existing SQL release transition. The additive admission migration provides a serialized attempt journal and durable source revocation. A fresh authorized reconciliation verifies a committed handoff or closes an unadmitted attempt after read-back. See the [tooling checkpoint](#m2-02-release-admission-tooling-checkpoint), [operator runbook](docs/indexing-setup.md#guarded-release-admission-m2-02), and [isolated verification](docs/verification/M2-02.md). Hosted writer setup and coordinated release remain separate under [Section 3.3](#33-early-m2-publication-feasibility).
- **Owner acceptance** — On December 4, 2026, the owner accepted exact release authorization, transactional admission, attempt reconciliation, immutable release preservation, and durable source withdrawal. Final review reused the passing focused tests and isolated PostgreSQL rehearsal. M2-02 satisfies the prerequisite for M2-03, which remains not started and requires separate authorization. [Acceptance and final review](docs/verification/M2-02.md#owner-acceptance-and-final-review)

#### M2-03 — Verify rollback eligibility and revocation

**Epic:** E4 · **Milestone:** M2 · **Priority:** P1 · **Status:** Done · **Prerequisites:** M2-02, M1-19 · **Effort:** 5–8 h.

- **Objective and reuse** — Generalize the existing rollback, protected deployments and chat-disabled fallback into an exact, currently eligible recovery procedure.
- **Scope** — For ordinary corrections, keep the previous approved deployment and corpus eligible while preparing the replacement. For an explicit withdrawal, suspend eligibility immediately for any target that exposes the withdrawn material. Use existing retained deployments and record enough identity and artifact evidence to verify an eligible fallback before cutover. Check current status and exact artifact content, including static HTML, assets/PDFs, generated URLs and aliases. Rehearse durable RAG revocation, including withdrawal of evidence within a source that will stay published. Use an owner-operated urgent withdrawal route or clean replacement if the previous deployment still exposes removed material. Document what to do when no eligible target exists and how to verify the result. No new retention or cleanup automation and no restoration of revoked approval.
- **Acceptance** — Ordinary preparation failure preserves the previous eligible release. Withdrawn evidence cannot appear through retained retrieval or a rollback target. An object needed by a retained release remains available. A stale chat-disabled fallback is rejected if it carries withdrawn content. Approving a clean revision cannot re-enable a withdrawn one.
- **Verification and done** — Rehearse a failed update and removal/rollback against isolated data and candidate artifact inventory. Use protected staging only with separate authorization. Establish the exact operational withdrawal path on existing plan features before enabling routine revocation. **Assistance:** T21, T22.
- **Technical evidence** — A disposable PostgreSQL/pgvector database and controlled artifact inventory demonstrated ordinary failure recovery, independent partial withdrawal, source retrieval after clean replacement only, rejection of stale admission and rollback, whole-source revocation, and preservation of two retained ready corpora. Hosted execution remains gated. [Verification and commands](docs/verification/M2-03.md)
- **Owner acceptance** — On December 4, 2026, the owner accepted the technical implementation and focused verification and authorized the scoped commit. M2-03 is complete and its prerequisite for M2-10 is satisfied. Hosted migration, scoped writer authorization, target-bound runtime read-back and coordinated deployment remain prerequisites for hosted operation. [Acceptance and final review](docs/verification/M2-03.md#owner-acceptance-and-final-review)

#### M2-10 — Coordinate protected publishing of approved revisions

**Epic:** E7 · **Milestone:** M2 · **Priority:** P1 · **Status:** Completed · Stage B accepted December 7, 2026 · **Prerequisites:** M2-03, M2-08, M2-09, M1-17, M1-18, M1-19 · **Effort:** 8–14 h.

- **Objective and reuse** — Generalize the revision-pinned scripts, protected Actions dispatch and verified prebuilt Vercel artifact path. Keep GitHub Actions as coordinator and preserve owner-operated steps wherever required.
- **Scope** — Apply the feasibility path in Section 3.3 and confirm release credential readiness, artifact availability, provider bounds and pricing-table validity before execution. With editorial approval and release authorization, bind the reviewed revision, manifest, ready corpus/fingerprint, verified PDFs and prebuilt site to one release receipt. Replay checks against exact inputs before protected, unaliased staging and promotion of the same deployment. Verify current approvals, changed routes, aliases, protection and expected chat state. Keep validation-only artifacts and ordinary pushes outside the deployment path. Reuse executed MVP safeguards rather than automating its launch-specific DNS or chat testing. No new hosted system, default paid upgrade or delegation of restricted owner actions.
- **Acceptance** — An authorized revision can move through one coherent operation with a clear handoff. Stale approval, artifact/corpus/PDF mismatch, missing protection or failed preflight prevents promotion. The previous eligible production deployment remains usable. A separately authorized protected rehearsal can prove exact-artifact promotion/rollback readiness without changing the public alias.
- **Verification and done** — Rehearse mismatched and coherent receipts offline. Verify exact release artifacts even for unchanged PDFs, without rerendering verified files or repeating unrelated tests. If authorized, verify protected staging using the existing service and owner scope. Reuse M2-03 rollback evidence and record any remaining hosted limit. **Assistance:** T21, T22.

- **Stage A evidence and tooling checkpoint** — Reused T21 and T22, the locked Node/npm and retained Python 3.14.5 environment, the existing owner capabilities, protected Actions job and pinned Vercel CLI. Reviewed the documented deploy metadata, alias API and Supabase direct TLS connection against the changed boundary. No new tool or connection was proposed or activated. The local rehearsal exercises exact bindings, PDF reuse, staging denials and continued withdrawal enforcement. The required hosted gates and operational rehearsal remain pending. [Verification and Stage B checklist](docs/verification/M2-10.md)
- **Stage A owner acceptance** — On December 4, 2026, the owner accepted the local implementation and offline verification and authorized the scoped commit and ordinary validation push. This accepts the technical checkpoint only. Preserve the 20-row filtered read-back limit and check exact partition coverage in the separately authorized Stage B preflight. All hosted prerequisites and M2-10 release acceptance remain open. [Acceptance and pre-push review](docs/verification/M2-10.md#owner-acceptance-and-pre-push-review)
- **Stage B local checkpoint acceptance** — On December 7, 2026, the owner accepted the Session Pooler implementation, the focused public-repository review and the retained release archives. The checkpoint documented public repository configuration and the exact-revision PR handoff. Hosted writer verification and the protected release rehearsal were pending at that point. [Stage B checkpoint](docs/verification/M2-10.md#stage-b-operational-blocker-follow-up)
- **Stage B completion and owner acceptance** — On December 7, 2026, the owner accepted the exact protected rehearsal for `d5f55e4043abbd719382f6c17a77c67e71c4c962` subject to the disabled-chat check. The one authorized request returned HTTP 503 before provider or ledger operations. The receipt-bound artifact, three reused PDFs, fresh M2-03 eligibility and owner-controlled recovery archive were verified. The public apex stayed on its existing deployment. The documented privacy, contractual and provider-audience findings remain open. [Final verification](docs/verification/M2-10.md#stage-b-completion-and-owner-acceptance)

#### M2-11 — Integrate and verify the CV, course and publishing Skills

**Epic:** E1/E7 · **Milestone:** M2 · **Priority:** P1 · **Status:** Complete, owner-accepted · **Prerequisites:** M2-10 · **Effort:** 5–8 h.

- **Objective and reuse** — Keep concise `.agents/skills/<name>/SKILL.md` instructions for `update-cv`, `manage-courses` and `publish-content`. Draft individual instructions alongside their relevant workflows if useful. Finish integration and verify discovery here.
- **Scope** — `update-cv` prepares the canonical diff, changed translations, three page/PDF previews and impact report. `manage-courses` prepares syllabus/progress/exercise/certificate or withdrawal changes and actual page review. Both stop for exact editorial approval. `publish-content` verifies the approved identity and distinct release authorization, then hands off exact staged and rollback operations to the owner where required. A single owner message can express both decisions for a clearly identified reviewed revision. Reference shared scripts and runbooks for deterministic logic and approval rules. No plugin, connector or global setup.
- **Acceptance** — A fresh Codex session started in the repo discovers all three Skills and can invoke them from short English, Italian or Portuguese requests, with an explicit Skill name available when routing is ambiguous. Missing facts and missing authority stop the affected action. Engineering and review records remain in English.
- **Verification and done** — Check native discovery, routing and approval handoff in the owner's supported client. Record version and observed results. Reuse workflow checks and leave the full journey to M2-12. **Assistance:** T19.
- **Evidence** — On December 7, 2026, the owner accepted the three repository Skills, native fresh-session discovery and explicit invocation with short English, Italian and Brazilian Portuguese requests. The explicit invocation path and the local command handoffs satisfy the M2-11 acceptance checks. Automatic selection was outside that checkpoint and was subsequently observed for both CV and publishing in [M2-12](docs/verification/M2-12.md#skill-selection-from-plain-portuguese). [Verification and owner acceptance](docs/verification/M2-11.md)

#### M2-12 — Rehearse the maintenance workflow end to end

**Epic:** E1/E7 · **Milestone:** M2 · **Priority:** P1 · **Status:** Completed, owner-accepted December 7, 2026 · **Prerequisites:** M2-11 · **Effort:** 4–6 h.

- **Objective and reuse** — Demonstrate one practical change from a fresh owner request through visual review, exact approval, bounded release preparation and authorized promotion/rollback handoff.
- **Scope** — Use an independently requested real correction if available. Otherwise rehearse with clearly synthetic local CV/course fixtures, never published as owner facts or shipped to the live site. Show one joined owner-request, review and release handoff. Reference the focused course-only PDF reuse and stale approval checks from M2-09 and M2-04. A protected or real publication needs its own owner authorization and the relevant service conditions.
- **Acceptance** — The owner can see real page presentation and the three CV candidate PDFs, read the expected translation/PDF/corpus impact, and identify the exact revision handed to release. The exact revision is approved and authorized in one clear message.
- **Verification and done** — Keep one concise end-to-end record, include any hosted step not exercised and distinguish technical rehearsal from public promotion. Reuse [M2-11 discovery and explicit invocation](docs/verification/M2-11.md#fresh-codex-sessions). Start the integrated rehearsal with an unprefixed owner request in a fresh session and record whether Codex selects the intended Skill before using the explicit fallback. Keep automatic selection unverified if the check cannot run. Reference earlier failure, withdrawal and reuse checks without rerunning them. **Assistance:** T19–T22.
- **Evidence** — The session log shows implicit selection of `update-cv` and `publish-content` from plain Portuguese. The owner reviewed and approved the exact three-locale CV revision, including the permanent private preview download and two-row PDF header. Admission reused all 33 embeddings with zero recalculations, zero AI provider calls, zero new provider tokens and US$0.00. The protected PR passed, the owner dispatched staging and promoted the same artifact, and public read-back verified the CV, all three approved PDFs, the enabled chat interface and prior deployment recovery eligibility. No live LLM response was requested. M2 is complete and the existing privacy, contractual and provider-audience findings remain open. [Integrated verification](docs/verification/M2-12.md)

#### M2-13 — Automate approved content publication

**Epic** E1/E7 · **Milestone** M2 extension · **Priority** P1 · **Status** Operationally accepted for demonstrated routine releases, December 8, 2026. · **Prerequisites** M2-12 · **Effort** 8–14 h.

- **Objective** — Reduce routine maintenance to a content request and one exact
  visual approval with bounded operational work. Reuse the accepted protected
  release path and coordinate owner-local execution.
- **Scope** — Carry review identities, verified PDF bytes, store-backed
  workload, explicit decisions and existing eligibility through admission,
  protected PR, mandatory CI, exact staging, promotion and public read-back.
  Reuse artifacts and retain safe continuation. Keep emergency withdrawals on
  their existing owner-operated path. No new hosted system, credential or
  provider account, or live release within the implementation scope.
- **Acceptance** — A fixture exercises one approval through public read-back.
  A stale candidate, excess bounds, incomplete authority, failed check or
  ambiguous result stops safely. Successful work can be resumed. A fresh
  withdrawal check and exact previous-release eligibility gate precede
  routing. CI retains generator coverage and reuses matching artifacts for
  eligible diffs.
- **Verification and done** — Use controlled fixtures and accepted archives.
  Record remaining account or platform requirements. Stop for technical
  review before committing, and require separate authorization for hosted
  activation. [M2-13 evidence](docs/verification/M2-13.md)
- **Automatic cutover follow-up** — Reuse the protected Actions Vercel token for
  inspection and exact-deployment promotion. Permit single-field restoration of
  automatic assignment only on verified flag drift after successful promotion.
  Keep the owner-local writer and active cutover fence. Verify token permissions
  and real Vercel behavior during the next genuine authorized publication.
- **Technical acceptance and integration** — On December 7, 2026, the owner
  accepted the local implementation and focused offline verification. The
  owner authorized the protected implementation PR, mandatory validation,
  merge after passing checks, and read-only operational inspection. This
  checkpoint preceded the hosted publications recorded below.
  [Acceptance record](docs/verification/M2-13.md#technical-acceptance-and-integration)
- **First hosted promotion** — On December 8, 2026, the coordinator promoted
  the exact approved Digital Twin/CV artifact and verified public read-back.
  The owner accepted the publication. Routine pacing, bounded retry reserve,
  actual token permissions, 429 reconciliation and final Vercel state are
  recorded in the [hosted evidence](docs/verification/M2-13.md#first-successful-protected-promotion).
  Later corrective publications also completed exact admission, protected
  promotion and public read-back. The owner accepted the employment-validator
  publication, then accepted M2-13 operationally within the demonstrated
  routine conditions. Exceptional paths retain their existing evidence and
  owner-operated procedure.
  [Operational acceptance](docs/verification/M2-13.md#operational-acceptance-for-routine-publication)

### M3 — Projects & GitHub Integration

**Status: Completed, owner-accepted December 8, 2026.**

**Owner visual decision, December 7, 2026.** The owner accepted the local
prototype with Selected Experience before Selected Projects and Core Skills
after it. Preserve the card and detail design, Projects navigation and Digital
Twin node. The CV and print variants place Selected Personal Projects after
Core Skills and use a separate owner selection. Sections 7.2 and 13 define the
three presentation levels and their approval, citation and PDF boundaries.

The intended portfolio candidates are **MuseumLens AI** and **Digital Twin**,
each subject to individual editorial approval and authorized repository access.
TenderPulse AI and AgentFlow Lab remain local design fixtures and have no
publication path under this plan. Visual approval authorizes the design only.
The owner accepted the M3 local implementation and visual presentation on
December 7, 2026, and authorized protected PR integration after mandatory
validation. At that checkpoint, the public manifest contained zero projects.
On December 8 the owner accepted the first combined Digital Twin and CV
publication. The additive migration, retained corpora, published project,
CV and exact PDFs have hosted evidence. The accepted follow-up verified the
Italian citation answer and its browser anchor with adaptive three-chunk
vector retrieval. Retain the current ranking and reconsider reranking only
if future corpus growth or retrieval-quality evidence justifies it. The final
focused English execution passed answer validation with a project citation
and the browser opened the correct technical section. It covered PDF digest
verification and lost-acknowledgement recovery. The answer omitted how the
exact staged deployment is bound to the corpus and PDFs, despite selection of
that evidence. The owner accepted this known answer-completeness limitation
and completed M3. The documented privacy, contractual and provider-audience
findings stay open.
[Owner acceptance](docs/verification/M3.md#owner-acceptance-and-m3-completion) · [Retrieval and reranking decision](docs/verification/M3.md#accepted-retrieval-and-reranking-evaluation)

#### M3-04 — Inspect an owner-selected repository revision

**Epic:** E6 · **Milestone:** M3 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M2-12 · **Effort:** 6–10 h.

- **Objective and reuse** — Use installed Git and authorized checkout access to gather evidence for the recruiter presentation and detailed technical knowledge from a selected local or GitHub repository at a pinned commit.
- **Scope** — Inspect relevant implementation, specifications, architecture documents, decisions and available verification evidence. Map supported claims and gaps to technical topics from Section 7.2. For updates, compare the pinned revisions and identify affected sections and evidence. Record the SHA and claim evidence in a private review record. Treat repository content as untrusted. Keep unauthorized evidence out of Codex/provider inputs and planned public content. Exclude broad credentials, runtime access, automatic synchronization, repository code execution and bulk ingestion.
- **Acceptance** — A synthetic fixture produces evidence sufficient to explain how a mechanism works and why a documented choice was made. It distinguishes verified implementation, documented rationale, labeled evidence-backed inference and planned work, with gaps left unknown. A fixture update identifies the affected sections. Private paths and evidence stay in the local record.
- **Verification and done** — Perform a local Git fixture rehearsal covering allowed evidence and withheld private provenance. Review the documented remote-access path using existing least-privilege access. Real repository access and publication require separate owner decisions. **Assistance:** T20.

#### M3-05 — Validate curated projects and localized views

**Epic:** E1/E6 · **Milestone:** M3 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M3-04, M2-04 · **Effort:** 8–12 h.

- **Objective and reuse** — Extend the strict Markdown/manifest and locale validation patterns with a reusable curated project contract and approved locale presentations.
- **Scope** — Implement the Section 7.2 contract for one curated project source with stable section identities, safe provenance, claim status, approved assets and optional URLs. Derive reviewed locale views for the concise project page and its detailed knowledge. Reuse valid unchanged sections and locale reviews on updates. Validate stable approved-project references for independently selected CV entries and keep CV wording and links bound to the reviewed canonical CV. Exclude duplicate documentation, automatic CV mirroring, raw source publication, a new content store and a second publication flag.
- **Acceptance** — Fixtures preserve shared identities, facts and claim status across locales and verify authorized media/links. The manifest excludes missing, draft, private and revoked sources and their assets. An approved portfolio project is absent from the CV until explicitly selected. An ordinary edit to a selected project leaves the CV snapshot, locale hashes and PDF inputs unchanged.
- **Verification and done** — Use focused manifest, locale, media and CV-reference fixtures, including withheld provenance and unchanged CV fingerprints after a project-only edit. Document the contract using synthetic evidence. **Assistance:** T20, T21.

#### M3-06 — Show approved projects in the existing portfolio

**Epic:** E2/E6 · **Milestone:** M3 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M3-05, M2-08, M2-09 · **Effort:** 12–16 h.

- **Objective and reuse** — Reuse locale routing, server rendering, portfolio and `TwinNetwork` components for project detail pages and conditional discovery.
- **Scope** — Render `/{locale}/projects/{slug}` with the accepted card and detail design. Put Selected Projects after Selected Experience and before Core Skills. Retain the Projects navigation and Digital Twin node. Place authorized, available Live Demo and Source Code actions prominently. Use accessible screenshot enlargement and implementation-grounded architecture diagrams with text equivalents. Put the full approved technical material behind expandable, stable section anchors and show it alongside the three rendered locale views during private review. Render independently selected CV entries after Core Skills in the screen and print components, omitting the section when empty.
- **Acceptance** — A synthetic approved project is discoverable in all three locales and zero approved projects hides discovery. Private, draft and revoked routes return 404. Keyboard/touch users can enlarge and exit screenshots. A direct citation reveals a closed technical section and locale switching preserves its anchor. CV selections render separately from employment and remain readable on screen and A4. Three pages is the preferred outcome, with professional content and legibility preserved.
- **Verification and done** — Check zero/one-approved cases, one localized keyboard journey, opening a technical anchor and expanding a screenshot, and the actual private CV/print preview when a selection changes. Use existing components, theme and reduced-motion behavior. No real project is required. **Assistance:** T14, T15, T20, T21.

#### M3-07 — Index curated projects and resolve approved citations

**Epic:** E4/E5 · **Milestone:** M3 · **Priority:** P1 · **Status:** Completed with accepted live verification and documented answer-completeness limitation · **Prerequisites:** M3-05, M3-06, M2-10 · **Effort:** 10–14 h.

- **Objective and reuse** — Extend the Python source adapters and section chunking, existing shared contracts, M2 contextual reuse, restricted RPC and the TypeScript citation resolver.
- **Scope** — Normalize and semantically chunk approved technical sections with stable identities, claim status and safe provenance. Compare changed sections and reuse vectors only for identical effective inputs and ordered context groups under the matching fingerprint. Resolve real localized section anchors and preserve independent project attribution. Apply M2 publication and withdrawal across retrieval, pages and affected CV artifacts. Extend current kind/filter constraints only where needed. Exclude raw source code, whole-repository embeddings, a new deployment pipeline and provider changes.
- **Acceptance** — A ready synthetic release retrieves deeper evidence for how a mechanism works and why a documented choice was made, with citations that reveal supporting text. Unsupported/private details are declined. Revocation overrides retained release membership, and missing, draft, private or revoked material stays out of current output. A project-only update reuses verified CV PDFs and compatible vectors, and recalculates dependent vectors for changed contextual groups.
- **Verification and done** — Check the shared normalizer/citation contract and an isolated database approval/release negative. Use a small set of interview questions on a mechanism, documented rationale and a challenge or limitation, with an unsupported/withheld-detail case and a cross-locale case. Assert relevant section retrieval and citation support, not exact generated prose. Reuse M1-16 baseline evidence. Live calls require separate authorization and bounds. **Assistance:** T21, T22.

#### M3-08 — Add the manage-projects Skill and rehearse its handoff

**Epic:** E6 · **Milestone:** M3 · **Priority:** P1 · **Status:** Completed · **Prerequisites:** M3-07, M2-11 · **Effort:** 6–10 h.

- **Objective and reuse** — Plan a repository-local `manage-projects` Skill that invokes M3 analysis/review and the M2 publication path for an exact approved revision.
- **Scope** — For a short add/update request in Portuguese, Italian or English, automatically prepare a technically grounded draft from the authorized pinned evidence and the Section 7.2 topic list. The owner supplies selection and access scope. The Skill performs evidence synthesis, locale preparation and, on updates, a section diff with reuse of verified unchanged material. Show the complete proposed technical knowledge and actual localized page previews for exact approval. Offer a separate `update-cv` handoff only when the owner requests CV inclusion or a change to it. Keep indexing and release gated through `publish-content` and preserve existing authority boundaries.
- **Acceptance** — In a fresh session a short synthetic add request yields recruiter views and a complete technical candidate from existing evidence without asking the owner to prepare documentation. A follow-up update identifies affected technical sections and preserves valid unchanged content. The handoff shows exactly what is being approved, including CV/PDF impact and context-group workload, and stops before indexing/publication without the applicable exact approval and release authorization.
- **Verification and done** — Record native discovery and a bounded synthetic add/update journey through review and authority boundaries. Confirm the CV selection remains a separate decision and that technical acceptance allows zero real projects. **Assistance:** T19, T20.

### M4 — Maintenance & Operational Improvements

#### M4-01 — Provide basic sitemap and robots support

**Epic:** E2 · **Milestone:** M4 · **Priority:** P1 · **Status:** Complete and verified in production · **Prerequisites:** M3-06, M1-19 · **Effort:** 3–5 h.

- **Objective and reuse** — Use existing localized canonicals, source filtering and Next metadata routes to provide the crawler files missing in the accepted MVP.
- **Scope and acceptance** — `sitemap.xml` lists localized public home, CV, course and approved project URLs, with the established production origin. Exclude draft/private/revoked or absent sources, print and preview URLs. `robots.txt` references the sitemap and preserves the current public crawl behavior. No general SEO program, analytics or new marketing content.
- **Verification and done** — Check two crawler responses, locale coverage and a representative unpublished negative. Reuse M1-19 canonical and publicly crawlable evidence for unchanged behavior. **Assistance:** T15, T21.

#### M4-02 — Correct accessibility and usability issues in changed flows

**Epic:** E2 · **Milestone:** M4 · **Priority:** P1 · **Status:** Existing evidence satisfies the reviewed flows; no separate work proposed · **Prerequisites:** M2-12, M3-06 · **Effort:** 3–6 h.

- **Objective and reuse** — Preserve the accepted visual system and Lighthouse evidence while addressing verified issues in new or changed interactions.
- **Scope and acceptance** — Check affected locale switching, keyboard access/focus, small-screen layout and reduced motion where applicable. Fix concrete findings in project navigation, actual preview or other changed flows. No general portfolio redesign or exhaustive device/browser rerun.
- **Verification and done** — Use targeted manual browser checks and rerun relevant audit measurements only where necessary. Record inherited evidence and new findings or confirmed outcomes. **Assistance:** T14, T15, T21.

#### M4-03 — Maintain safe diagnostics, provider availability and budgets

**Epic:** E7 · **Milestone:** M4 · **Priority:** P1 · **Status:** Existing implementation satisfies the baseline; routine checklist consolidation in M4-06 · **Prerequisites:** M2-10, M1-12, M1-19 · **Effort:** 4–7 h.

- **Objective and reuse** — Build on current fail-closed chat settings, Gemini counting, Upstash admission and ledgers, provider bounds and safe logs.
- **Scope and acceptance** — Document and address verified gaps in safe failure events, provider health/quota/pricing checks, published limits and ledger continuity. Maintain bounded usage checks and record when owner review is required for terms, pricing or provider-access changes. Public pages/PDFs remain useful during provider failure. No raw prompts, credentials, new observability service, paid upgrades or new provider.
- **Verification and done** — Use a representative changed failure case or existing equivalent evidence, redacted diagnostic output and runbook review. Reuse account and availability history and record evidence date and unresolved terms separately. **Assistance:** T21, T22.

#### M4-05 — Assess existing read-only retrieval diagnostics

**Epic:** E4/E7 · **Milestone:** M4 · **Priority:** P1 · **Status:** Existing implementation satisfies the baseline; new tooling deferred · **Prerequisites:** M2-10, M3-07 · **Effort:** 2–4 h.

- **Objective and reuse** — Determine whether offline corpus commands, the hosted fixed-vector RPC/grant read-back and TypeScript retrieval integration answer routine operator questions.
- **Scope and acceptance** — Verify the operator can diagnose release/fingerprint mismatch, missing evidence and permission failures with safe output and restricted credentials. Record the difference between fixed-vector read-back and arbitrary semantic queries. Document existing checks if sufficient. Propose a narrowly scoped local read-only query path only for a demonstrated unresolved need. That work needs its own scope and estimate.
- **Verification and done** — Use one controlled diagnostic example and record the gap/sufficiency decision, supported commands and limits. No web Inspector, new credentials or paid request by default. **Assistance:** T21, T22.

#### M4-06 — Document credential renewal and close the scoped V1 review

**Epic:** E7 · **Milestone:** M4 · **Priority:** P1 · **Status:** Complete with V1 technical release recorded · **Prerequisites:** M3-08, M4-01, M4-02, M4-03, M4-05 · **Effort:** 4–7 h.

- **Objective and reuse** — Consolidate the existing restricted JWT renewal, hosted recovery/fallback and new M2/M3 workflow instructions into concise routine operating documentation.
- **Scope and acceptance** — Consolidate the M2 readiness and renewal steps for the restricted Supabase JWT, protected Actions/Vercel access and applicable provider/Redis credentials into routine guidance. Include minimal access checks, staged verification, rollback, ledger preservation and safe old-credential revocation. Use test or expiring dummy credentials if a changed renewal step needs rehearsal. Live rotation requires authorization. Resolve only changed operational gaps. Complete the V1 checklist from existing and new evidence, preserving open legal/contractual and audience findings.
- **Verification and done** — Review the written renewal/recovery sequence and reuse accepted M2 release and readiness evidence. Rehearse only changed or undocumented steps and keep the open findings visible. Any public deployment or chat activation remains separately authorized. **Assistance:** T21, T22.

#### Remaining V1 scope review

This review records the baseline used to authorize M4. The resulting
implementation and evidence disposition are recorded in the [M4 verification
report](docs/verification/M4.md) and the [V1 checklist](#7-v1-release-acceptance-checklist).

| Task | Classification | Evidence and remaining work |
| --- | --- | --- |
| M4-01 · Basic sitemap and robots support | Still necessary for V1 completion | Canonicals and print `noindex` exist. The accepted checkout has neither crawler route. Add manifest-filtered localized URLs and the sitemap reference, then check the two responses and a representative excluded route. [MVP baseline](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance) |
| M4-02 · Changed-flow accessibility and usability | Already satisfied by existing implementation | Accepted Lighthouse and project review evidence cover the relevant baseline, including keyboard opening and dismissal, focus return, mobile, reduced motion and deep links. Corrected browser citation navigation covers the known changed interaction. Reuse the evidence and address any new concrete finding during final review. [MVP accessibility](docs/verification/M1-19.md#owner-acceptance-and-focused-lighthouse-review) · [Project review](docs/verification/M3.md#review-and-extraction) · [Citation verification](docs/verification/M3.md#owner-acceptance-and-m3-completion) |
| M4-03 · Safe diagnostics, provider availability and budgets | Already satisfied by existing implementation | Fail-closed chat, official counting, distributed spending and lease controls, fixed-category output diagnostics and `scripts/check-mvp-ledger.mjs` have accepted evidence. The runbook covers quota, pricing and terms checks. Carry their recurring checklist into M4-06 and reuse the observed 429, safe failure and ledger reconciliation evidence. [Runbook](docs/hosted-mvp-release.md#1-check-the-release-and-take-a-ledger-baseline) · [Publication evidence](docs/verification/M2-13.md#first-successful-protected-promotion) · [Output diagnostics](docs/verification/M3.md#adaptive-evidence-packing-and-output-diagnostics) |
| M4-04 · Coordinated release and rollback (historical ID) | Already satisfied by existing implementation | The roadmap mapping moved the implemented controls to M2-02, M2-03 and M2-10. M2-12 and M2-13 provide promotion and recovery-eligibility evidence. The remaining renewal and recovery documentation belongs to M4-06. Preserve the distinction between rehearsal and hosted exceptional paths. [Task mapping](#31-prior-to-revised-roadmap-mapping) · [M2-13 acceptance](docs/verification/M2-13.md#operational-acceptance-for-routine-publication) |
| M4-05 · Read-only retrieval diagnostics | Already satisfied by existing implementation | `npm run rag:index -- --mode prepare` inspects candidate identity and approved evidence offline. Protected staging's `verify_rpc` uses a fixed synthetic vector to check complete eligible evidence, wrong pins, anonymous RPC denial and runtime table denial. The hosted M3 compatibility evidence supplies the controlled example. These checks cover routine pin, membership and grant diagnosis. Arbitrary semantic-query tooling is optional and suitable for deferral. [Offline commands](docs/indexing-setup.md#commands) · [Hosted verification](docs/hosted-mvp-release.md#issue-and-renew-the-restricted-runtime-jwt) · [M3 compatibility](docs/verification/M3.md#first-hosted-project-and-owner-publication-acceptance) |
| M4-06 · Credential renewal, recovery and V1 review | Still necessary for V1 completion | Consolidate the existing restricted JWT, Vercel/Actions, owner-local writer, provider and Redis procedures into one short renewal and recovery checklist. Include expiry, narrow permissions, protected verification, rollback, ledger preservation and old-credential revocation. Map accepted evidence to AC-01–AC-14 and verify only residual gaps. [Existing runbook](docs/hosted-mvp-release.md#routine-publication-m2-13) · [V1 checklist](#7-v1-release-acceptance-checklist) |

**Minimum recommended scope.** Implement and verify the two crawler routes
under M4-01. Consolidate operating guidance and complete the integrated V1
review under M4-06. Reuse accepted accessibility, provider, publication,
retrieval, privacy-boundary and multilingual evidence. Defer wider SEO or
accessibility work, a new semantic-query CLI, a web Inspector, new monitoring
infrastructure and provider changes. Keep actual credential rotation,
hosted recovery actions and any public release subject to separate authority.
The unresolved privacy, contractual and provider-audience findings carry into
the final V1 record.

## 5. Verification and release policy

- **Reuse evidence.** Preserve M0–M1 reports, six approved multilingual cases
  and Lighthouse/production evidence for unchanged behavior. Keep verification
  textual and focused. Reference task evidence in Skill verification and the
  final rehearsal without repeating equivalent checks. Keep temporary browser
  artifacts outside Git per
  [AGENTS.md](AGENTS.md#test-evidence-retention-policy).
- **Deterministic checks.** Reuse Vitest and pytest for changed draft/approval,
  translation, fingerprint, citation and attribution contracts. Verify actual
  migrations/RLS, immutable releases, concurrency and revocation against
  isolated PostgreSQL/pgvector. Stub paid provider boundaries.
- **User-visible checks.** Use Playwright or manual review for actual localized
  candidate pages, three CV PDFs, conditional project views and real anchors.
  Reuse M2/M3 rehearsal evidence at M4. Avoid a full locale/theme/browser matrix.
- **Changed quality and privacy.** Keep paid evaluations out of CI and run only
  affected cases when separately authorized. Preserve synthetic private-contact
  regression. Check edited public source and artifacts against actual owner
  approval and confirm private project data does not cross boundaries.
- **Release.** Keep validation-only artifacts nondeployable. Follow M2 receipt,
  current authority, protected staging and exact rollback checks. Build/render
  consumes verified assets and pins. Make live writes, AI calls, secret changes
  and public promotion separately authorized and owner-operated where required.
  Always check release receipts, PDF fingerprints, manifests and artifact digests.
  Matching verified files can be reused without rendering or unrelated regression
  work. Failure leaves the previous eligible website/corpus/PDF combination. An
  expressly authorized withdrawal still applies.

## 6. MVP Acceptance Checklist

Derived from the specification and D144. Reuse accepted task evidence and
leave each checkbox pending until its remaining integrated requirement is
verified. The online Inspector and OpenAI alternative are optional backlog items.

- [x] **Localized usable portfolio/CV, themes, navigation and basic SEO.** Tasks: M0-05, M0-06, M0-07, M0-09, M1-15, M1-19. Reuse accepted M0 and D163 evidence. On the definitive domain all three homepages returned 200 with matching language and canonicals and no indexing directive blocking them. The V1 crawler implementation is verified separately in [M4-01](docs/verification/M4.md). [Public checks](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)
- [x] **At least one real manifest-approved course with accurate progress and a reachable module link.** Tasks: M0-03, M0-04, M0-08, M1-19. Editorial and browser evidence matched the deployed approved course and Week 5 link. [Hosted verification](docs/verification/M1-19.md#project-scoped-deployment-and-hosted-checks)
- [x] **Three current downloadable A4 PDFs with immutable URLs and matching manifest in the same deployment.** Tasks: M1-01, M1-02, M1-03, M1-18, M1-19. The three authenticated hosted downloads matched their accepted M1-18 receipt hashes. [Hosted verification](docs/verification/M1-19.md#project-scoped-deployment-and-hosted-checks)
- [x] **Real CV/course ingestion and semantic retrieval with consistent embedding fingerprint.** Tasks: M0-10, M1-04–M1-09, M1-18, M1-19. M1-18 verified the hosted ready release and restricted retrieval path. The protected owner smoke used the pinned release and retrieved Week 5 evidence through the restricted RPC.
- [x] **Working Gemini chat with clickable, validated evidence links and truthful evidence categories.** Tasks: M1-10, M1-11, M1-13–M1-16, M1-19. D154 verified browser citation navigation, and D155/D164/D166 verified evidence categories. The protected owner smoke supplied a grounded Gemini answer and the correct course citation target.
- [x] **Unsupported/private-phone questions decline and AI outages leave CV/course/PDF useful.** Tasks: M1-13–M1-16, M1-19. D155 measured both local live-path refusals. D130/D131 verified synthetic outage recovery and all three PDFs. The protected owner smoke returned a correct Italian private-phone refusal without a phone number or citations.
- [x] **No private telephone exposure; only approved professional contact channels.** Tasks: M0-02, M0-03, M0-04, M0-06, M0-08, M0-10, M1-03, M1-13, M1-14, M1-19. Reuse the [approved source review](docs/verification/M0-04.md#final-factual-editorial-and-privacy-review), verified bundles and PDF privacy checks, accepted retrieval and transport evidence, and owner-accepted hosted refusal. The public alias serves the same accepted build.
- [x] **Minimum credentials, source authorization, distributed usage limits and spending/time/input controls are active.** Tasks: M1-06, M1-08, M1-11–M1-14, M1-19. Reuse accepted security and configuration checks, including shared distributed admission and reconciled persistent accounting on the promoted deployment. Direct public Vercel ingress is verified.
- [x] **A reachable coherent preview/deployment demonstrates the integrated MVP.** Tasks: M1-15, M1-16, M1-17, M1-18, M1-19. The owner accepted public operation on the exact deployment verified against the corpus, artifact and PDF receipt. [Public verification](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)
- [ ] **Public privacy, contractual and provider audience requirements.** Task: M1-19. The documented processor terms, onward use of visitor text and provider audience findings remain unresolved. The technical checklist and owner's acceptance do not establish legal compliance. [Findings and release evidence](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)

## 7. V1 Release Acceptance Checklist

[Specification Section 21](TECHNICAL_SPECIFICATION.md#21-full-v1-acceptance-criteria-distinct-from-mvp)
defines these criteria. The checklist records integrated technical evidence
and identifies the remaining public-chat and release decisions.

- [x] **AC-01 — Canonical sources and approval boundary.** M0-02, M0-03, M0-10, M2-08, M3-05, M3-07, M4-01. Approved CV and courses, template exclusion, approved project publication, withdrawn retrieval and manifest-driven crawler coverage. [M3 boundaries](docs/verification/M3.md#retrieval-and-release-boundaries) · [M4](docs/verification/M4.md)
- [x] **AC-02 — Actual CV/course review and exact revision approval.** M0-06, M0-08, M2-04, M2-08, M2-12. Rendered localized previews, review binding, stale approval rejection, private drafts and exact production CV read-back. [M2-12](docs/verification/M2-12.md#reused-acceptance-evidence)
- [x] **AC-03 — Changed usability and basic crawlability.** M0-05, M0-07–M0-09, M3-06, M4-01, M4-02. Accepted locale, mobile and keyboard evidence plus local and public production checks of both metadata routes. [Lighthouse](docs/verification/M1-19.md#owner-acceptance-and-focused-lighthouse-review) · [M3 changed flows](docs/verification/M3.md#review-and-extraction) · [M4](docs/verification/M4.md)
- [x] **AC-04 — Candidate PDFs and verified artifact reuse.** M1-01–M1-03, M1-18, M2-09, M2-10, M2-12, M3-05–M3-07. Independent localized CV project selection, verified three-locale A4 review, unchanged course/project PDF inputs, and exact file reuse through protected delivery. The M4 build reused all three. [M3 selection and reuse](docs/verification/M3.md#review-and-extraction) · [Protected production reuse](docs/verification/M2-13.md#accepted-employment-validator-publication)
- [x] **AC-05 — Incremental contextual indexing.** M1-04–M1-08, M2-01, M3-07. Ordered group invalidation and compatible reuse verified in isolation and in M3 admission, followed by exact ready-corpus reuse. [M2-01](docs/verification/M2-01.md) · [M2-13](docs/verification/M2-13.md#accepted-combined-corrective-publication)
- [x] **AC-06 — Coherent protected publication and safe recovery.** M1-18, M1-19, M2-02, M2-03, M2-10, M2-12, M2-13. Exact production promotion, current rollback eligibility and isolated withdrawal/retained-surface behavior are accepted. Hosted rollback, urgent withdrawal and conditional settings repair remain unexercised. [M2-03](docs/verification/M2-03.md#owner-acceptance-and-final-review) · [M2-13](docs/verification/M2-13.md#operational-acceptance-for-routine-publication)
- [ ] **AC-07 — Gemini, limits and grounded citations.** M1-10–M1-16, M3-07, M4-03, M4-06. Technical Gemini, budget/streaming, safe failure and multilingual citation evidence is accepted. The recorded public-chat processing, terms and audience requirements remain open. [M3 acceptance](docs/verification/M3.md#owner-acceptance-and-m3-completion) · [Owner guide](docs/owner-guide.md#v1-acceptance-and-open-findings)
- [x] **AC-08 — Supported work, learning and project attribution.** M0-03, M1-13, M1-16, M2-12, M3-07. Reuse the six accepted MVP cases and the focused project/employment attribution regression and production evidence, including the accepted English completeness limitation. [M1-16](docs/verification/M1-16.md#live-result-and-final-acceptance) · [M3 correction](docs/verification/M3.md#focused-english-verification-after-the-employment-correction)
- [x] **AC-09 — Generic approved project capability.** M3-04–M3-08. Pinned private evidence, localized presentation, conditional discovery, anchored citations, separate CV selection, PDF reuse and real protected maintenance are accepted. [M3](docs/verification/M3.md#owner-acceptance-and-m3-completion)
- [x] **AC-10 — Focused changed-boundary and fresh-session evidence.** M1-17–M1-19, M2-02, M2-03, M2-10–M2-13, M3-07, M3-08, M4-06. Reuse isolated database and safe stopping evidence, fresh-session Skill evidence, the real CV rehearsal and scoped project operations. [M2-11](docs/verification/M2-11.md#fresh-codex-sessions) · [M2-12](docs/verification/M2-12.md) · [M3](docs/verification/M3.md#review-and-extraction) · [M4](docs/verification/M4.md)
- [x] **AC-11 — Accepted MVP precedes V1.** M1-19, M4-06. Public technical MVP accepted December 2, 2026. Preserve the open terms, audience and privacy findings. [M1-19](docs/verification/M1-19.md#public-release-verification-and-owner-acceptance)
- [x] **AC-12 — English engineering and intentional localization.** M2-11, M2-12, M3-08, M4-06. English engineering artifacts and Skills, localized presentation, and accepted English, Brazilian Portuguese and Italian requests. [M2-11](docs/verification/M2-11.md#fresh-codex-sessions) · [M2-12](docs/verification/M2-12.md#skill-selection-from-plain-portuguese)
- [x] **AC-13 — Actual tool and Skill traceability.** Sections 1.4 and 1.7, M2-11, M3-08, M4-06. Approved tool register, M2 native Skill discovery and fresh App Server discovery of the project Skill. M4 uses the pinned Next.js metadata documentation, installed React Skill, existing commands and protected CI. [M2-11 checkpoint](#m2-11-repository-skills-checkpoint) · [M3](docs/verification/M3.md#review-and-extraction)
- [x] **AC-14 — Private contact and repository evidence exclusion.** M0-02, M0-03, M1-03, M1-13, M2-04, M2-09, M2-10, M3-05, M3-07, M4-01, M4-03. Reuse synthetic private-number tests, project provenance and preview boundaries, diagnostics redaction and exact PDF evidence. M4 emits only authorized route identifiers and the configured origin. [M2-12](docs/verification/M2-12.md#public-verification) · [M3 diagnostics](docs/verification/M3.md#adaptive-evidence-packing-and-output-diagnostics) · [M4](docs/verification/M4.md)

**V1 technical completion is recorded.** The owner authorized the exact M2-13
publication and public read-back confirmed the two crawler routes, the same
ready corpus and PDFs, and the preserved chat configuration. The public-chat
requirements under AC-07 remain open.
[Production evidence](docs/verification/M4.md#production-publication-and-v1-technical-completion)

## 8. Planning deliverable verification

Review dependency order and task references, bounded scope and verification,
AC-01–AC-14 mappings, separate MVP/V1 gates, optional backlog and V1.12
alignment. Check that the M0/M1 task blocks, decisions and release evidence
remain intact. This roadmap requires documentation checks only. Planned
implementation, accounts/access, tests and deployments need separate evidence.

**Historical planning checks performed:** A read-only Python consistency check confirmed 43
unique sequential task IDs, prerequisite references to earlier tasks only, all
required task fields and explicit `Not started` statuses, all 14 AC mappings, 23
unchecked release items with task / verification / pending references, and valid
local document links. No M0/M1 task depends on M2–M4. Content review checked the
split-task boundaries, updated estimates/contingency, epic/checklist mappings,
coherent Actions-only deployment, current-approval-safe rollback and prevention
of provisional factual output. Read-only Git inspection verified local initialization,
no commits on `main`, and no configured remote; the specification and agent
instructions were checked unchanged. These are checks of the plan, not evidence
that any application behavior is implemented. No Git remote/configuration,
staging, commit, push, deployment or feature implementation was performed.

**Historical October 19, 2026 initial policy-update checks:** Read-only consistency checks confirmed
43 unique sequential task IDs, all required task fields and `Not started`
statuses, earlier-only prerequisite references, all AC-01–AC-14 mappings, 23
unchecked release items, valid T01–T18 references, local document/policy-anchor
links, and no trailing whitespace. Content review checked agreement between the
AGENTS.md policy and this workflow, historical-evidence labeling, pending owner
decisions, unchanged task scope/estimates/acceptance and release checklists, and
the explicit M0-01 governance prerequisite. Only AGENTS.md and this plan were
edited; the specification was not edited. No application tests, installs,
connections/configuration, paid API calls, implementation, commits, pushes, or
deployments were performed.

**October 19, 2026 approved-tooling follow-up checks:** Official source/revision
review, installation and Git-blob verification confirmed only T14's 76 upstream
files were added under `.agents/skills/vercel-react-best-practices/`. Native Codex
discovery returned the expected Skill enabled with repository scope; installed
instructions and representative rules were loaded for read-only use. Hash-based
comparison with the pre-change documents confirmed the specification and all 43
task blocks unchanged, including dependencies, estimates and acceptance criteria;
historical Sections 1.1–1.3 are unchanged. All 23 MVP/V1 items remain pending;
only AC-13's authorized verification/pending description changed. Local links,
policy anchors, whitespace and `git diff --check` passed. Read-only Git checks
verified origin configuration and local tracking metadata, not live remote
synchronization or Actions readiness. T16 telemetry documentation was reviewed
at the pinned source revision without installing/configuring it. AGENTS.md and
this plan were updated; no application dependencies/features, deferred tool setup,
Git configuration changes, commits, pushes, paid API calls or deployments occurred.

**December 4, 2026 roadmap review.** Read-only repository and official source
inspection established the reusable baseline. Documentation checks covered
48 unique task IDs with ordered prerequisites, all 14 former post-MVP IDs,
19 revised tasks, all AC-01–AC-14 mappings, estimate totals, 23 new local
document references and Git whitespace. Comparison against `b9e2650` verified
the preserved M0/M1 task blocks, historical decision/evidence sections and
MVP checklist. Only the four planning/guidance documents changed. No
application checks, hosted operations, provider calls, tool setup, commit
or push were performed.

**Final V1.11 consistency review (D171).** The review confirmed the CV-first
order, valid task dependencies, unchanged estimate ranges, complete V1
criteria mapping, and early M2 publication and credential readiness. M0/M1
task records, historical decisions and MVP checkbox evidence were preserved.
Only the four roadmap documents changed. No application tests, builds,
provider requests, hosted release operations or implementation were performed.
