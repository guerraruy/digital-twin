# Digital Twin CV/Portfolio

M0-01 provides a minimal Next.js App Router page at `/`. The layout and page are
React Server Components; Next.js prerenders the static page into HTML. It contains
no résumé facts, contact details, or external integrations.

## Local development

Use the Node version in `.nvmrc` and the npm version recorded in `package.json`.
The approved runtime is Node 22.23.3 with bundled npm 10.9.9. With the existing
fnm installation, select it for the current shell (this does not change fnm's
default for unrelated projects):

```sh
fnm use
npm ci --ignore-scripts --engine-strict
npm run dev
```

Open <http://127.0.0.1:3000>. Stop the server with Ctrl+C. The development and
production startup scripts bind to loopback only. No environment file, API key,
database, external font download, or provider account is required.

Dependency lifecycle scripts are intentionally skipped: the platform-specific
native dependencies are supplied as ordinary optional npm packages. If a different
platform cannot load one, investigate that failure before enabling install scripts
or downloading other tools.

## Verification and production-mode preview

```sh
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run start
```

`typecheck` first generates Next.js route declarations so it works before the first
build. Lint runs separately because Next.js builds do not run ESLint. Use
`npm run format` to format owned application/configuration files; the supplied
governance documents and installed Skill files are excluded from bulk formatting.

All Next.js npm scripts set `NEXT_TELEMETRY_DISABLED=1`, including type generation.
When invoking the Next.js executable directly, set that variable explicitly.
`agentRules: false` prevents the development server from modifying root `AGENTS.md`.

Strict TypeScript, Next.js Core Web Vitals/TypeScript ESLint rules, and Prettier are
configured locally. Exact direct versions are in `package.json`; `package-lock.json`
pins the dependency graph for `npm ci`. Environment secrets, generated build output,
tool caches, and browser authentication state are excluded by `.gitignore`. Never
put personal telephone details in repository files, even ignored files.

## Verification results and scoped security acceptance

A clean locked install with strict engine validation, type checking, linting,
formatting, and the production build passed under Node 22.23.3/npm 10.9.9. Installed
Chrome 155.0.8059.80 completed a headless browser smoke using an isolated temporary
profile; the expected page was visible, with no blocking page error observed.
The project runtime pin is updated; fnm's unrelated default remains 22.12.0.

The full npm audit still reports five high-severity entries from one unresolved
braces advisory propagated through the Next.js lint dependency chain. Instrumented
current lint/build workflows did not call the affected glob/brace functionality;
a positive-control lint configuration did, demonstrating potential reachability
if glob configuration changes. This is a bounded assessment, not an exemption for
development dependencies. The production-only audit reports zero vulnerabilities.

No published compatible package fix was found. npm's suggested downgrade conflicts
with the approved ESLint version; no forced audit fix or unapproved dependency
change was applied. ESLint 9.39.5 also retains its upstream support notice.
M0-01 is Done with the owner's explicit temporary acceptance of
`GHSA-vfj7-8cjw-p6xm` for the exact locked development-only chain and current
configuration, limited to M0-01 local development/lint tooling. The full audit
remains failing; this acceptance adds no suppression, override or CI bypass.
Keep untrusted glob input out of the affected path and require clean production
audits. Reassess by **November 19, 2026** or **M1-17**, whichever comes first, and
sooner if exposure changes or a compatible fix appears. Remove the exception and
adopt a verified compatible fix through dependency approval when available. Any
future CI exception requires separate review. See the
[verification and security report](docs/verification/M0-01.md#scoped-owner-security-exception)
for the accepted versions/path, safeguards, evidence and remaining risk.

## Scope and agent guidance

This is the bootstrap page only. Localization and prefixed routing, portfolio
design/Tailwind, themes, content contracts, reviewed professional content, PDFs,
chat, authentication, CI, and deployment belong to later tasks. No release or
milestone acceptance is implied by a successful bootstrap build.

Read [AGENTS.md](AGENTS.md), [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md),
and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) before changes. Apply the
approved React Best Practices Skill for relevant work. Version-matched Next.js
documentation is installed at `node_modules/next/dist/docs/`; consult relevant
sections there without copying the documentation or replacing project policy.
