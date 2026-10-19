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

The website is the bootstrap page only. M0-02 adds the offline CV validator described
below. Localization and prefixed routing, portfolio
design/Tailwind, themes, course/publication contracts, reviewed professional content, PDFs,
chat, authentication, CI, and deployment belong to later tasks. No release or
milestone acceptance is implied by a successful bootstrap build.

Read [AGENTS.md](AGENTS.md), [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md),
and [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) before changes. Apply the
approved React Best Practices Skill for relevant work. Version-matched Next.js
documentation is installed at `node_modules/next/dist/docs/`; consult relevant
sections there without copying the documentation or replacing project policy.

## Canonical CV validation (M0-02)

```sh
npm test
npm run validate:cv -- tests/fixtures/cv/valid.md
npm run validate:cv -- tests/fixtures/cv/invalid-private.md
```

The valid synthetic fixture exits 0 and reports the section count and SHA-256;
the private-contact fixture intentionally exits 1. With no argument the command
reads `content/cv.md`. That real source is not created by M0-02: owner-reviewed
content belongs to M0-04. Missing input exits 1. Validation writes no CV, locale
bundle, publication entry or generated artifact, and calls no external service.
Diagnostics report field paths and one-based source lines without quoting source
values. A missing field points to its containing object (frontmatter start when
no more precise node exists). The tool neither grants publication approval nor
verifies whether professional claims are true.

### Source contract v1

Use a UTF-8 Markdown file with opening and closing `---` YAML frontmatter
delimiters. Required metadata: `schemaVersion: 1`, nonblank `name`, `headline`,
`sourceLocale` (`en-US`, `it-IT` or `pt-BR`), a real `updatedAt` calendar date
(`YYYY-MM-DD`), `links` (an array, which may be empty) and `seo` with nonblank
`title` and `description`. Optional fields are `slug`, `location`, professional
`email`, `siteUrl` and `availability`. Each link has exactly `label` and `url`.
Only these fields are allowed; every nested object is strict. A slug, when
provided, uses lowercase kebab case. YAML duplicate keys, aliases and unknown tags
fail validation. Dates remain strings rather than implicit YAML timestamp objects.

Top-level headings use levels 1 or 2 with an explicit `{#id}` suffix. Allowed IDs
are `summary`, `skills`, `experience`, `education`, `projects`, `certifications`,
`languages` and `contact`. Sections are optional, but at least one must exist;
content cannot precede the first identified heading. Unknown top-level IDs are
errors. Level 3/4 indexed headings also require unique lowercase kebab-case IDs
prefixed by their root section ID, such as `skills-example` or
`experience-example-impact`. Do not skip parent levels. Display titles can be
localized; IDs determine structure. A fourth-level display heading may omit its
ID and remain in the preceding indexed section's body. Levels 5/6 are unsupported.
Code-fenced heading examples do not create identifiers. Raw HTML is rejected.
The `projects` section is permitted CV prose, not a project page or source adapter.

Every employment entry is a level 3 heading under `experience` and starts with
exactly one explicit data block. The following is **synthetic authoring syntax**,
not owner information:

````md
### Synthetic Company {#experience-example}

```yaml cv-experience
company: Synthetic Company
role: Synthetic Role
start: 2024-02
end: Present
```

Synthetic factual body for testing only.
````

`company`, `role`, `start` and `end` are required; `location` is optional. Months
use `YYYY-MM` with a real month and nonzero four-digit year. `end` is a month or
the exact canonical value `Present`; a closed period cannot end before it starts.
A nonempty body is required. No role/date guessing from prose is performed.
Nested display/identified headings remain part of the employment body. Duplicate,
misplaced or incomplete employment blocks fail instead of silently losing facts.

Only approved professional contact channels belong in a real source. Unknown
fields, including `phone`, `mobile`, `telephone`, `whatsapp` and private/hidden
contact overlays, fail before normalized output is returned. Structured phone
labels in Markdown/code are also rejected. Public metadata URLs must be unique
(including `siteUrl`) and use HTTPS without embedded credentials or WhatsApp phone
links. Markdown destinations allow those HTTPS URLs, local kebab-case anchors and
simple professional `mailto:` links; unsafe schemes such as `tel:` fail. Anchor
existence/publication approval is a later consumer responsibility. This is not a
universal private-number detector: editorial review must exclude numbers or other
private information embedded in prose. Never use the owner's real number in tests.

### Normalized data and hashes

`parseCv` returns `meta`, source-ordered `sections`, structured `experiences`,
`skills`, `projects` and `contentHash`. Each section contains its own body up to
the next indexed heading, plus title, level, order and derived plain text.
Unindexed display headings stay in that body. Employment metadata is extracted
into `experiences` and removed from the section body; the employment body includes
its nested headings. Skills/project groups are level 3 sections of their
respective roots. Empty arrays mean no such entries were supplied.

Hash convention v1: remove a leading BOM; normalize strings to Unicode NFC and LF;
parse YAML into typed metadata; remove boundary blank lines from section bodies;
serialize the normalized document with lexically sorted object keys and
source-ordered arrays, without `contentHash`; hash its UTF-8 bytes with SHA-256.
Markdown formatting and hard breaks within bodies remain significant. Frontmatter
and employment YAML key order, comments and quoting do not change the hash.
Changes to factual fields, section titles/IDs, body text, URLs or order do.
Future locale bundles must copy this exact `contentHash` into `sourceHash`, not
hash the translated bundle or entire corpus. No locale bundle is created here.

[contracts/cv.schema.json](contracts/cv.schema.json) is the versioned JSON Schema
for the normalized document. It is generated from the exported Zod schemas:

```sh
npm run schema:cv
```

Unit tests check that it matches the source schema. JSON Schema expresses the
structural contract; the canonical validator additionally checks real calendar
dates, chronological periods, section hierarchy, uniqueness, URL/privacy policy
and hash construction. Consumers must use those semantic checks too. Future
build/indexing paths that consume CV content must fail on invalid data; the current
bootstrap build consumes no CV. Python ingestion and cross-runtime normalization
are outside M0-02.

The CLI uses pinned Node's built-in TypeScript stripping with explicit `.ts`
imports, plus strict TypeScript checks; no additional runner is installed. The
package is explicitly ESM. Vitest runs in Node without React/DOM/browser plugins.
See [M0-02 verification](docs/verification/M0-02.md) for actual results.
