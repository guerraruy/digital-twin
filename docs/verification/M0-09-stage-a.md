# M0-09 Stage A — persistent themes and static CSP verification

**Completion update (D29, October 19, 2026):** The owner explicitly approved the
final visual design. Fresh Stage B checks pass and **M0-09 is Done**. See the
[final verification report](M0-09.md). The remaining Stage A record and original
gallery are preserved as historical evidence; their pending-approval wording is
superseded by this final approval/completion record.

Date: October 19, 2026. **Stage A implemented and technically verified. M0-09 is
In progress pending explicit owner visual approval; not Done.** Option A is
implemented within the approved static-artifact boundary. No remaining mandatory
architecture/dependency decision, new package request, commit, push or deployment.

## Tooling assessment and authorization

Read `AGENTS.md`, the relevant specification and plan sections, and M0-07/M0-08
completion reports. Initial working tree before Stage A was clean; HEAD remains `04c0cd2` (M0-08).
The owner explicitly approved Option A after the D27 checkpoint. D28 records
implementation and technical verification; final owner visual approval is pending.

| Tool / source / maintainer                                                                                            | Status and M0-09 use                                                                                                     | Scope, access, risks and recommendation                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [next-themes 0.4.6](https://github.com/pacocoursey/next-themes/tree/v0.4.6), Paco Coursey and maintainers             | Exact owner-approved dependency; verified and installed                                                                  | Project runtime dependency; MIT; browser DOM/storage/media access; no services, keys or fees; no runtime/transitive dependencies or install hooks. Strongly recommended; no further dependency approval needed for this exact artifact. |
| T14 [React Best Practices](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices), Vercel | Existing approved project Skill 1.0.0 read; unchanged D02 pinned revision                                                | Local instruction reads; MIT; no installation, connection or service fee. Strongly recommended. Project policy overrides generic guidance.                                                                                              |
| T15 [Next.js](https://github.com/vercel/next.js), Vercel                                                              | Installed 16.4.2 bundled docs read: providers, preventing flash, CSP                                                     | Local reads under `node_modules/next/dist/docs/`; no downloaded documentation Skill. Strongly recommended.                                                                                                                              |
| Existing Node/npm, Vitest, lint/type/build tools; Chrome/CDP                                                          | Reused project runtime Node 22.23.3/npm 10.9.9; Chrome 155.0.8059.80; dependency checks, production journeys and gallery | Existing approved scope; loopback production server and temporary files only; no authenticated account data. Strongly recommended; no new browser/driver dependency.                                                                    |
| Playwright packages, axe, T16/T17 and account plugins                                                                 | Not installed/activated for this task; prior deferred decisions preserved                                                | Existing approved tools suffice for Stage A. No new MCP/Skill/plugin, account, external service or additional dependency proposed.                                                                                                      |

## Published dependency verification

Registry: `https://registry.npmjs.org/next-themes/0.4.6`.
Artifact: `https://registry.npmjs.org/next-themes/-/next-themes-0.4.6.tgz`.
Official tagged package metadata and source were inspected at
`https://github.com/pacocoursey/next-themes/tree/v0.4.6`.

- Downloaded the seven-file tarball into `/private/tmp`, without executing it.
- Independently verified SHA-1 `8d7e92d03b8fea6582892a50a928c9b23502e8b6` and
  SHA-512 integrity:
  `sha512-pZvgD5L0IEvX5/9GWyHMf3m8BKiVQwsCMHfoFosXtXBMnaS0ZnIJ9ST4b4NqLVKDEm8QBxoNNGNaBv2JNF6XNA==`.
- Verified the npm registry ECDSA signature using its published public key
  `SHA256:DhQ8wR5APBvFHLF/+Tc+AYvPOdTpcIDqOhxsBHRwC7U`. Registry signing is
  not a claim of an npm build-provenance attestation or a reproducible upstream build.
- Published name/version/license/repository/dependency/peer/script metadata match
  the official v0.4.6 tag. Package license text is MIT, copyright Paco Coursey.
- No direct runtime, optional or transitive dependencies. React and React DOM
  peers support `^19`; installed versions are both 19.3.1. No Next.js version peer
  restriction. The published provider renders successfully with installed React
  19.3.1 and React DOM server rendering; production Next integration is verified below.
- No `preinstall`, `install` or `postinstall`. Build/dev/test/prepublish commands
  are publisher workflows, not required installation actions. Scripts were disabled.
- Candidate-only npm bulk advisory lookup returned `{}` before installation.
  No external account, key, service, subscription or extra permissions required.

Actual install command, exit 0 (one package added):

```sh
fnm exec --using=22.23.3 npm install --save-exact next-themes@0.4.6 --ignore-scripts --no-audit --no-fund --engine-strict --cache /private/tmp/digital-twin-npm-cache
```

Independent lockfile comparison confirms every pre-existing package entry is
unchanged and only `node_modules/next-themes` was added. Installed distribution
files match the independently verified tarball byte-for-byte.

## Implementation and preference behavior

- `components/ThemeProvider.tsx` wraps server-rendered children using the exact
  specified `next-themes` options: `data-theme`, System default, system/color-scheme
  support, `digital-twin-theme`, and transition suppression. Most content remains
  Server Components. Only `<html>` has application hydration-warning suppression;
  the package retains its own internal script handling.
- A fixed, self-contained script in `lib/theme/bootstrap.ts` runs before the
  provider initializer and professional content. No stored value is interpolated
  into executable source. It validates the three preferences, attempts to repair
  invalid values, resolves System, and applies the first-paint palette. A literal
  script string prevents server/client bundler differences from changing hydration
  text. The initializer and provider scripts are independently hashed.
- Working native `matchMedia` is unchanged. Missing, throwing or unusable required
  media/listener APIs receive a minimal light-resolving compatibility shim because
  the pinned provider calls them unconditionally. System then resolves Light;
  explicit Light/Dark controls still work. CSS reduced-motion preferences remain
  native and unaffected.
- Storage reads/writes are guarded. Denied storage still permits in-memory
  selection and client navigation; full document reload/locale navigation cannot
  persist that choice without usable storage. No cookie/database replacement was
  introduced. With available storage, reloads, navigation and locale changes retain
  the actual selected preference. The resolved color is never stored as System's
  preference.
- Provider events synchronize tabs; a safety component normalizes invalid event
  values and handles localStorage clear events. Invalid readable/unwritable startup
  data still resolves System. Unknown theme attributes use safe System CSS rather
  than bypassing the preference contract.
- Native labeled selectors provide localized System/Light/Dark text, keyboard
  operation and selected-value announcements. Server output reserves the same
  disabled selector dimensions until hydration. Mobile language links remain
  EN/IT/PT-BR with their existing full accessible names and current-state semantics.
  Existing language-link code and query allowlist are unchanged.
- Shared header navigation uses Next Link for real client transitions/prefetch,
  retaining native hrefs without JavaScript. Locale switching retains the real
  course fragment and preference cookie. `dynamicParams = false` on the locale
  layout prevents ungenerated locale fallbacks; existing course restrictions remain.
- Public light tokens and one private dark palette live in `styles/theme.css`.
  Explicit selections override OS preferences; screen-only no-JS fallback reuses
  the same private dark values. Later print aliases override explicit themes and
  force the light print color scheme. README documents rebranding and checks.

## Approved Option A: deterministic production finalization

`npm run build` runs `next build` followed automatically by `postbuild`:
`node --experimental-strip-types scripts/finalize-csp.ts`. `prestart` independently
runs verification before the normal local production server can start. No manual
finalization step is needed in the standard npm workflow. No nonce, dynamic page
rendering, external service or dependency was added.

The finalizer:

1. Checks exact Next 16.4.2 / next-themes 0.4.6 versions, manifest v4 and the
   provider's exact temporary style. Upgrades require explicit contract review.
2. Derives required locale/course paths from the approved source resolver, checks
   every intended public family and both generated error routes, and requires
   complete static output, no revalidation and no dynamic fallback. Unknown routes,
   missing documents, symlinks and disagreement with the emitted HTML inventory fail.
3. Scans the entire set before writing. Its bounded, explicit element allowlist
   accepts reviewed React HTML, quoted/boolean attributes, ordinary comments,
   script/style/title/textarea raw text and the inert SVG/path framework error icon.
   Unsupported embedding/foreign structures, event attributes, nonces, duplicate
   attributes, unknown entities and malformed shells fail. It is not a general HTML
   reserializer and does not guess at unsupported output.
4. Calculates SHA-256 from exact inline script/style UTF-8 text. Framework error
   style attributes are decoded using the reviewed HTML entity set before hashing
   their DOM values. The exact pinned temporary transition style is also allowed.
5. Inserts one canonical CSP meta element immediately after `<head>`, before all
   generated resource links and scripts. All other HTML bytes remain unchanged.
   RSC payloads, JS bundles, JSON manifests and unrelated artifacts are never edited.
6. On repeat runs, verifies canonical placement/content and returns identical
   bytes. Existing stale, incomplete, duplicate or malformed policies fail rather
   than silently being replaced. `verify:csp` also rejects a missing policy.

Current inventory: **12 public HTML documents plus `_not-found.html` and
`_global-error.html`**. A failed check exits nonzero and leaves the build unsuitable
for starting/publishing. Partial disk failures must likewise block release; this
local build workflow does not publish or replace any deployed artifact.

### Exact directives and scope

| Directive         | Applied sources / purpose                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default-src`     | `'self'`: required same-origin assets/connections by default                                                                                          |
| `script-src`      | `'self'` plus per-document exact SHA-256 hashes for all generated inline scripts, including Next hydration and both theme initializers                |
| `script-src-attr` | `'none'`: no raw inline event handlers                                                                                                                |
| `style-src`       | `'self'` plus exact document style hashes and the provider transition-style hash                                                                      |
| `style-src-attr`  | `'none'` on public pages; only `'unsafe-hashes'` plus exact required style-attribute hashes on framework error pages; no broad inline style allowance |
| `object-src`      | `'none'`                                                                                                                                              |
| `base-uri`        | `'none'`                                                                                                                                              |
| `form-action`     | `'self'`                                                                                                                                              |

No wildcard script source, `unsafe-inline`, `unsafe-eval`, request nonce or
Report-Only shortcut. The current complete `/en-US` policy is:

```text
default-src 'self'; script-src 'self' 'sha256-1jaAHJExyycokkpepTH/9zwhUyaj9hqkwh7NDzmAzFA=' 'sha256-5NsfbQX/7AmtZNvV5aMJZDYNdSiNbmdt3+0x5z5S9s0=' 'sha256-Delsc2CUK+4mTkDHdO5UgPs63MbOb/iPWQ0AkY3NKaM=' 'sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=' 'sha256-P0v+Jsndfn5zxNU9pxu96G/axXP9AY9wIHcAh2dlIBA=' 'sha256-jKxdH7Vdh0cYsFFX629y9T3g7pSc+LsQWymtJLtK1+U=' 'sha256-jQ9NCUvsSSTpXr9ir0w9knndHdP/v5aG5lGOEjwMRsA='; script-src-attr 'none'; style-src 'self' 'sha256-skqujXORqzxt1aE0NNXxujEanPTX6raoqSscTV/Ww/Y='; style-src-attr 'none'; object-src 'none'; base-uri 'none'; form-action 'self'
```

All 14 current policies are recorded in ignored
`browser-output/M0-09/csp-policies.json`; verification regenerates this inventory.
Hashes change with final artifact bytes and are never manually copied into runtime
configuration. Header `Content-Type: text/html; charset=utf-8` supplies encoding.

**Meta CSP limits:** it cannot supply `frame-ancestors`, CSP reporting/Report-Only,
`sandbox` or all HTTP-header protections. It cannot govern resources parsed or
initiated before the meta, including possible future HTTP-header preloads. This is
not complete production security hardening. No deployed/hosting policy is claimed.

## Actual production and browser evidence

A fresh normal production build and server on loopback port 3109 were used.
`verify:csp:production` passes **115 HTTP cases**:

- All 12 public documents in en-US/it-IT/pt-BR exactly equal finalized file bytes.
  Direct GETs, reload-equivalent GETs, prefetch headers, Googlebot/Twitterbot,
  action/content-type header variants and query variants retain the policy.
- RSC and RSC-prefetch requests on every public route return unchanged
  `text/x-component` payloads, not alternate unprotected HTML. Finalization never
  modifies these payloads. Real client navigation/prefetch also passes in Chrome.
- Unknown course/template/locale/page cases return finalized static 404 HTML.
  Matching locale cookies retain `s-maxage`; preference-setting responses and
  negotiated redirects retain private/no-store behavior. Existing cookies remain
  production-secure. No dynamic public HTML path was observed in these checks.

`test:themes:browser` passes **14 focused groups** using installed Chrome
155.0.8059.80 and Node WebSocket/CDP, with no driver/testing package. The previous
headless session ended; final verification launched the same installed Chrome in
an isolated temporary profile at `/private/tmp/digital-twin-M0-09-chrome`, CDP port 9239. Host allocator/display-link diagnostics did not produce page runtime errors.
The harness creates/closes its own tabs; no authenticated browser profile is used.

Verified selections/persistence/OS overrides, actual client transitions/prefetch,
keyboard language activation with retained course/fragment/cookie, cross-tab valid
and invalid changes/clear, denied storage, missing and throwing media APIs, invalid
startup preferences, keyboard Tab/typeahead/Enter and AX selected-value semantics,
no-JS CV reading in all locales, print precedence, temporary provider styles and
an unauthorized-inline-script negative control. Invalid storage leaves CSP unchanged.
Normal operation has zero observed CSP violations, uncaught exceptions or hydration
console warnings. The intentional unauthorized script triggers `script-src-elem`
and its sentinel does not execute. Static 404 styles also pass real-browser CSP.

First-paint/FCP observations on cold, throttled opposite-OS loads show the correct
light/dark theme and actual body background at both paint entries, no observed
subsequent theme flip and zero observed layout-shift entries. These are sampled
browser observations, not a claim covering every device/network.

Responsive checks cover all four public families in each locale and both palettes;
320/390px narrow layouts and 720px at DPR 2 pass overflow/44px target checks. The
720px case is **200%-equivalent reflow**, not native browser zoom certification.
Reduced-motion media is enabled during normal appearance checks. The selector has
no decorative animation; the actual provider transition-suppression style is
observed and authorized under the effective CSP.

### Rendered contrast

Computed rendered foreground/background pairs match across all three locales:

| Sample                    | Light   | Dark    | Required minimum |
| ------------------------- | ------- | ------- | ---------------- |
| Professional body text    | 17.06:1 | 17.09:1 | 4.5:1            |
| Accent eyebrow text       | 5.23:1  | 12.66:1 | 4.5:1            |
| Muted control label       | 7.24:1  | 10.69:1 | 4.5:1            |
| Large heading             | 17.06:1 | 17.09:1 | 3:1              |
| Essential selector border | 4.76:1  | 5.44:1  | 3:1              |
| Hover selector border     | 4.26:1  | 4.67:1  | 3:1              |
| Visible focus ring        | 6.41:1  | 10.38:1 | 3:1              |

Native controls expose the localized name/value and selected option through the
Chrome accessibility tree. Focus outline is 3px. Full real screen-reader,
Safari/Firefox and physical-device certification remain outside this focused run.

## Commands and security gates

Npm/Node commands use `fnm exec --using=22.23.3`.

| Actual command / check                                                                     | Outcome                                                                                                                                           |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run validate:cv`                                                                      | Exit 0; approved 17-section CV hash unchanged                                                                                                     |
| `npm run validate:courses`                                                                 | Exit 0; two eligible sources, one course                                                                                                          |
| `npm run validate:translations`                                                            | Exit 0; all three reviewed bundles pass                                                                                                           |
| `npm test -- tests/unit/themes.test.ts tests/unit/csp.test.ts`                             | Exit 0; 27 focused cases                                                                                                                          |
| `npm test`                                                                                 | Exit 0; 323 tests across ten files                                                                                                                |
| `npm run lint`, `npm run typecheck`                                                        | Exit 0; zero lint warnings                                                                                                                        |
| `npm run build`                                                                            | Exit 0 through translation prebuild and automatic CSP postbuild; 12 localized public pages remain static                                          |
| `npm run verify:csp`, prestart verification                                                | Exit 0; all 14 policies validated                                                                                                                 |
| `npm run verify:csp:production`                                                            | Exit 0; 115 HTTP checks                                                                                                                           |
| `npm run test:themes:browser`                                                              | Exit 0; 14 browser groups, ten screenshots, local gallery decoded                                                                                 |
| `/private/tmp/digital-twin-M0-09-artifact-check.mjs`                                       | Exit 0; repeat finalization preserves all server artifact bytes; nine negative artifact/manifest cases rejected; mutations restored byte-for-byte |
| `npm run format:check`, `git diff --check`                                                 | Exit 0 after final documentation formatting                                                                                                       |
| `npm audit --omit=dev --json --ignore-scripts --cache /private/tmp/digital-twin-npm-cache` | Exit 0; zero vulnerabilities                                                                                                                      |
| `npm audit --json --ignore-scripts --cache /private/tmp/digital-twin-npm-cache`            | Exit 1; same five high D08 findings; advisory objects unchanged                                                                                   |

D08 remains unchanged: `GHSA-vfj7-8cjw-p6xm`, exactly the existing development
chain, no suppression/override/CI bypass or broadened acceptance. Review by
**November 19, 2026 or M1-17 implementation**, whichever comes first, sooner on a
compatible fix or exposure change. Only next-themes was added; every other
lockfile package entry remains identical. Audits/registry evidence remain in
`/private/tmp/digital-twin-M0-09-*`, outside Git.

## Gallery and owner checkpoint

Ten actual local production captures include desktop System/Light/Dark, mobile
headers in all locales, Italian light/dark and Portuguese light/dark course views,
and Italian/Portuguese desktop CVs. Gallery and PNG decoding were verified through
macOS `file://`. Agent visually inspected representative English desktop light,
System-dark, Italian mobile light, Portuguese mobile dark and Portuguese desktop
CV dark captures; header/content are readable without clipping in those views.
All images/results remain ignored; no binary evidence is proposed for Git.

```sh
open "/Users/ruyguerra/__portfolio/digital-twin/browser-output/M0-09/index.html"
```

Browser results: `browser-output/M0-09/results.json`. The gallery/results are
local temporary artifacts and can disappear during workspace cleanup. These
captures support owner review, not an automatic final visual approval.

## Files, boundaries and maintenance

Created: `components/ThemeProvider.tsx`, `components/ThemeSwitcher.tsx`,
`components/ThemeSwitcher.module.css`, `lib/theme/bootstrap.ts`,
`scripts/finalize-csp.ts`, `scripts/lib/csp.ts`,
`scripts/verify-csp-production.mjs`, `scripts/verify-themes-browser.mjs`,
`tests/unit/csp.test.ts`, `tests/unit/themes.test.ts`, this report.

Modified: `package.json`, `package-lock.json`, `app/[locale]/layout.tsx`,
`messages/{en-US,it-IT,pt-BR}.json`, `styles/{globals,theme}.css`, README and plan.
The UI message changes add theme labels only. The approved CV, course facts,
manifest/publication rules, generated bundles and translation approvals,
`TECHNICAL_SPECIFICATION.md`, unrelated task statuses and release checklists are
preserved. No M0-10/later implementation, commit, push or deployment.

Revisit the pinned output checks, scanner allowlist and served-byte verification on
framework/provider upgrades, new routes/page types, inline scripts/styles or runtime
HTML sources. Hosting selection must prove the adapter serves these finalized bytes;
stop if it regenerates unprotected documents. Future HTTP-header CSP work must
explicitly replace/reconcile this mechanism rather than stacking a second independent
policy. Production response-header hardening and coordinated deployment remain later
scope. M0-09 remains **In progress pending final owner visual approval**.
