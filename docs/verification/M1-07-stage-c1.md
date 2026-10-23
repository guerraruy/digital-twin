# M1-07 — Stage C1 artifact acquisition and verification (D84)

**D84 security follow-up (D85, assessment only):** [Remediation options and
runtime/identity blockers](M1-07-d84-security-assessment.md). Preferred candidate is Astral 3.14.9 with plain
Psycopg 3.3.6, conditional on verified patched system libraries and explicit identity
policy approval. No replacement artifact or dependency change is authorized.
The earlier acquisition findings and hashes below remain historical evidence.

October 22, 2026. **Exact artifact acquisition and static verification succeeded;
final build readiness stopped at security, redistribution and base-library gates.
M1-07 In progress.** Owner accepts D83 and authorizes C1 acquisition/staging only.
No Linux artifact execution, package installation, source compilation, Docker
operation, database/SQL/provider connection or publication occurred. No actual database credentials or operational execution authorizations were
created/read. Offline tests use synthetic private fixtures only. No version substitution or risk
acceptance is inferred from artifact availability.

## Preflight and tooling

Verified branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9` and all 41
D83 pending paths against the expanded D83 report. Independently recomputed the
catalog, 57 bound path hashes, 45 application identities, two synthetic fixtures,
tokenizer, dependency lock and three migrations **before downloading**. All matched.
Psycopg/binary remain 3.3.6; the approved target remains Linux/amd64, PostgreSQL
17.11/pgvector 0.8.7 on bookworm. These database versions are historical target
requirements, not freshly executed measurements.

| Migration                                     | Exact preserved SHA-256                                            |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `20261021000100_vector_store.sql`             | `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e` |
| `20261021000200_vector_store_permissions.sql` | `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077` |
| `20261022000100_corpus_publication.sql`       | `2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41` |

Reviewed AGENTS, specification Sections 8–9/18.2 and verification requirements,
M1-07 plan and Stage C0/C/D83 reports, indexing guide, Dockerfile/runtime definitions,
locks and guarded ownership/authorization/harness implementations. Skills/catalog
inspection revealed no applicable artifact-specific Skill or connector needed.

| Tool / candidate                                                                  | Status, purpose and scope                                  | Permission/security/source                                                                                                  | Recommendation                                                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Existing Python stdlib, packaging, Git/rg, curl, uv, pytest, Node/Vitest/Prettier | Installed/approved, project/local static review and checks | No new executable/dependency/global setup; fixed official artifact URLs, bounded downloads, native archives treated as data | Reuse existing approved tools; sufficient                                                           |
| Astral python-build-standalone `20260510` CPython 3.14.5 stripped install-only    | Newly acquired runtime **data**, not installed/activated   | Official immutable release, explicit SHA-256; native/notice/security review below; no service fee                           | Preferred reproducible prebuilt candidate over compilation, but **not cleared for build/execution** |
| New compiler, installer, scanner, Docker donor image                              | Not installed/downloaded/activated                         | Unnecessary for static C1; any future action requires review/approval                                                       | Not recommended for this stage                                                                      |

Checked `/private/tmp/digital-twin-m1-04/uv-cache`, `~/.cache/uv` and
`~/Library/Caches/uv` for wheel/runtime archive candidates. The last directory was
absent. Available wheel files were unrelated local/editable/macOS artifacts; **zero
of the 25 approved wheel archives and no matching Linux runtime archive** were
available. No unrelated cache contents were copied or ingested. All 26 required
artifacts were newly downloaded; tokenizer/application/fixtures were local copies.

## Runtime selection and provenance

Selected candidate:
`cpython-3.14.5+20260510-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`
from [Astral's immutable release 20260510](https://github.com/astral-sh/python-build-standalone/releases/tag/20260510).
Release commit `f0ae464f527498d6c4b13f19977447d603cd5edd`.

- Runtime archive: **35,955,046 bytes**; SHA-256
  `dc10977b0db3bef1ee2275107fde6fe9c148135b556fa352e83c6baa67d17ed6`.
- Release `SHA256SUMS`: **121,896 bytes**; SHA-256
  `52933bb25b684e4b241cc67748b183c125187447cf258293bc82a2177809a4b6`.
- Runtime digest agrees independently with the GitHub immutable-release API asset
  digest and the verified SHA256SUMS entry. API metadata and checksum list are
  separate published records from the same publisher, not independent trust roots.
  No Sigstore/attestation verification is claimed or new verifier installed.

The exact canonical download URLs, artifact IDs, sizes and hashes are in the
[supplementary verification catalog](../../services/knowledge/docker/stage-c1-verification.json).
The 27 artifact/checksum payloads total **54,882,524 bytes**; official release/source
metadata records are separate. Only GitHub's reviewed Astral release asset redirect to
`release-assets.githubusercontent.com` and exact `files.pythonhosted.org` wheel
URLs were followed. Redirects were constrained to HTTPS and approved hosts; final
bytes/size/hash and wheel identity were checked. Temporary signed redirect query
strings are not retained in the verification catalog. No arbitrary mirror or remote
installation script was used. The pinned Astral source metadata was read as text;
it was not executed and no third-party source dependency was downloaded.

Astral [documents](https://docs.astral.sh/python-build-standalone/running/) the GNU
Linux target, baseline x86-64 portability, stripped install-only flavor and minimal
glibc dependencies. Standard-GIL headers confirm `PY_VERSION "3.14.5"` and
`Py_GIL_DISABLED` undefined. This is neither musl nor free-threaded CP314t nor an
x86_64_v2/v3/v4 artifact. The runtime archive is complete as distributed; its actual
operation in the exact target image remains unverified.

Static archive review found **4,557 members**, **3,510 regular files** and **1,047
symlink/hardlink entries**, all with the expected `python/` prefix and safe internal
link destinations. Duplicate/path traversal/absolute link/special-device/set-id
inputs were rejected by inspection. **Nothing was extracted.** Expected binaries,
standard library and headers are present; pip 26.1.1 is bundled by the distribution
as documented by Astral, not a newly resolved project dependency. It was not run.
The archive also carries a bundled ensurepip wheel and native components; these
belong to the distribution provenance review, not the 25-project-wheel closure.

## Wheel identities, closure and static native review

All **25 exact wheels**, totaling **18,805,582 bytes**, were downloaded from their
existing lock/catalog official URLs. Downloaded names, METADATA distribution/version,
Requires-Python and active Requires-Dist markers/specifiers were checked against the
existing CPython 3.14.5 Linux environment and exact pinned dependency set. No newer
resolution, additional active dependency or incompatibility was found. CP314 CP314,
CP38 ABI3, CP310 ABI3 and pure Python tags were selected by the existing catalog;
matching standard-GIL CP314 is essential. Psycopg and its binary remain matched.

The supplementary catalog contains every URL/hash, ABI/platform tag, active
dependency edge, metadata digest, license-file digest and native-object requirements.
Wheel archives were inspected as ZIP data, not imported/extracted/installed.
The following hashes are the actual acquired bytes and match the approved lock:

| Distribution        | Version    | Verified SHA-256                                                   |
| ------------------- | ---------- | ------------------------------------------------------------------ |
| `annotated-types`   | `0.8.0`    | `f072f4d804ea359e4eaf198b1af7a8b0943881a87f31bb764f8bf219bb9419e0` |
| `anyio`             | `4.15.1`   | `6152fdbbf9a77fdec97731721bebf7c4c44f7c29b424b0065826173efc7ed101` |
| `click`             | `8.5.0`    | `255bc9599cf7748b4b1a446ccc735421bd08a2ae529a8b88597d3de5664ee360` |
| `filelock`          | `4.2.4`    | `301241438c57936ef93f4243a94f2559022268bfcf9b375a9a72eb0f8db8358e` |
| `fsspec`            | `2026.9.0` | `8dd6e646e99ea382bd85f97a45e6b526a442d79423a7dc673f1e2756d05fcb5f` |
| `h11`               | `0.16.0`   | `63cf8bbe7522de3bf65932fda1d9c2772064ffb3dae62d55932da54b31cb6c86` |
| `hf-xet`            | `1.7.0`    | `2814a6e999d13464c4d679b788cc5d784eb5a4edfc638a31f10e9a11ab531ef8` |
| `httpcore2`         | `2.15.1`   | `730f603058c260a3288378217b464713350c23e3b8fe8bba753701054032d98a` |
| `httpx2`            | `2.15.1`   | `75841cd83d16b417f7d6da8f2089ce8120806efdbf96af37d46c5129c49015be` |
| `huggingface-hub`   | `2.2.0`    | `1667f145dc56dc210d60966069397df9ecfca9607a5d43db88b308c89dae56b3` |
| `idna`              | `3.20`     | `ab7ae7122974553370f0bdb919e1a960b2cd1bc1ef0276416d896db81c14582c` |
| `markdown-it-py`    | `4.2.0`    | `9f7ebbcd14fe59494226453aed97c1070d83f8d24b6fc3a3bcf9a38092641c4a` |
| `mdurl`             | `0.1.2`    | `84008a41e51615a49fc9966191ff91509e3c40b939176e643fd50a5c2196b8f8` |
| `packaging`         | `26.3`     | `d7193f7c8e4e93f444fde0262bf90af30e16fa0ad0ad44cb553c87339b23cd1c` |
| `psycopg`           | `3.3.6`    | `a1db9f7148b06a28606767efaca51fa6f9398c5c0a3810519be69d7000bdb631` |
| `psycopg-binary`    | `3.3.6`    | `31cd942c23f613276b81a6e6598cefa12960058b0f46e1e874b540c793f6aca5` |
| `pydantic`          | `2.14.1`   | `9195d967ec791692a04438115466764fb8b9a27b31f14a760437694f40d6b454` |
| `pydantic-core`     | `2.50.1`   | `42b54c2c90ad348b5e3a85e03e715d572c1fde357ef104cdfe3b03b697a404ea` |
| `pyyaml`            | `6.0.3`    | `c458b6d084f9b935061bc36216e8a69a7e293a2f1e68bf956dcd9e6cbcd143f5` |
| `ruamel-yaml`       | `0.19.1`   | `27592957fedf6e0b62f281e96effd28043345e0e66001f97683aa9a40c667c93` |
| `tokenizers`        | `0.23.3`   | `376851d22bcf9d650a5c3090bb83e6cf9e895fbf0595369fa4cd43c1f69b5f87` |
| `tqdm`              | `4.70.1`   | `c293e525e6fef9c20e8728fd4612df02a0aa31bb5fe91ecd93e123b1b7bffa73` |
| `truststore`        | `0.10.5`   | `9aaaedaefaf06d8b206278cf8b5012bc897f485a874503501e12d776df78951c` |
| `typing-extensions` | `4.16.0`   | `481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8` |
| `typing-inspection` | `0.4.4`    | `65b8397ba37ccbce054456aaccddfc91e6e3083c92824df348d96ca832f3f147` |

Total native inspection: **30 ELF64 little-endian x86-64 objects** (nine runtime,
21 wheel objects). The greatest observed referenced GLIBC version is **2.17**,
below Debian Bookworm's 2.36. The tokenizer extension references `GLIBCXX_3.4`.
This static check supports ABI plausibility; it is not proof that symbols resolve,
extensions import or vector encoding works in the approved base.

After recognizing archive-provided library names and relative libpython linkage,
**11 system SONAMEs remain to be verified in the exact base**:
`ld-linux-x86-64.so.2`, `libc.so.6`, `libdl.so.2`, `libgcc_s.so.1`, `libm.so.6`,
`libpthread.so.0`, `libresolv.so.2`, `librt.so.1`, `libstdc++.so.6`, `libutil.so.1`
and `libz.so.1`. Most belong to glibc; libgcc/libstdc++/zlib still require explicit
base inventory. No base filesystem, image or daemon was inspected and no OS library
was fetched. The runtime supplies libpython/Tcl libraries; wheel-private libpq,
OpenSSL, Kerberos, LDAP/SASL and related libraries were inventoried. SONAME presence
alone cannot establish correct RPATH/search-order resolution; real-image linking
checks remain pending.

## Security and redistribution stop gate

Observed **OpenSSL 3.5.6** in the runtime's interpreter/libpython bytes and **3.5.8**
in the Psycopg binary wheel's libcrypto. OpenSSL's [official 3.5 advisory list](https://www.openssl-library.org/news/vulnerabilities-3.5/index.html)
identifies, for example, **CVE-2026-35189**, affected `3.5.0` before `3.5.9`, involving
memory growth when processing crafted certificates. Both observed versions are in
that published range. No claim is made that every advisory is exploitable in the
network-none, synthetic, non-TLS test workflow; applicability and bounded exposure
need explicit review rather than an implied waiver. A host/system OpenSSL upgrade
would not replace these bundled native bytes.

Python's [3.14.8 security release](https://www.python.org/downloads/release/python-3148/)
records fixes involving SSLContext, archive processing and other library behavior.
The selected 3.14.5 runtime predates those fixes. This is a security review gate,
not an instruction to change the approved pin. No substitute runtime, patched build,
new compiler or package upgrade was acquired. Further runtime acquisition stopped
after identifying this gate. All requested exact artifacts had already been verified.

Runtime archive notices include Python's historical license and pip/vendor notices,
but the stripped install-only archive does **not** contain a complete native-component
notice bundle/PYTHON.json. Astral's pinned build source lists component versions and
licenses (not proof of every linked component): OpenSSL 3.5.6 Apache-2.0, libffi 3.4.6
MIT, libedit 20240808-3.1 BSD-3-Clause, ncurses 6.5 X11, bzip2 1.0.8, xz 5.8.1 0BSD,
zlib 1.3.1 Zlib, zstd 1.5.7 BSD-3-Clause, Tcl/Tk 9.0.3 TCL, SQLite 3500400 and
Expat 2.6.3 MIT. Native license/component completeness remains unresolved; no extra
full/debug archive or source closure was fetched after the gate. Build-script MPL
licensing is distinct from runtime/component licensing.

Every project wheel except tokenizers contains at least one license-named member;
tokenizers' metadata declares Apache licensing but its wheel has no license file.
Psycopg declares LGPL-3.0-only, while bundled libpq/OpenSSL/Kerberos/LDAP/etc require
individual notice/security maintenance review; a single top-level LICENSE is not
complete evidence. Preserve MIT/BSD/Apache/PSF, tqdm MPL/MIT and applicable LGPL
notices/source/relinking obligations before redistribution. No vulnerability scanner
was installed, no comprehensive CVE scan or legal clearance is claimed, and D08 is
not expanded to cover these components.

**Owner decision required before build:** assess whether exact 3.14.5/locked wheels
can receive a documented, narrowly bounded isolated-test disposition, or separately
authorize a reviewed patched runtime/version/dependency alternative and its contract
impact. Do not silently upgrade Python (which is project-pinned), change fingerprints,
compile a new runtime or claim current bytes are security-cleared. Production use
requires a separate maintenance/security review even if isolated testing is accepted.

## Local staging and build-input inventory

Private staging directory:
`/private/tmp/digital-twin-m1-07-c1-20261022` (mode 0700). It contains verified raw
runtime/wheel archives, nonsecret inspection/download records and one-shot local
review scripts. The whole directory is **not** a Docker context. No executable or
package was installed on the host. Official metadata text was never executed.

`build-inputs/` contains **80 read-only, non-executable regular files**, totaling
**62,285,692 bytes**, copied only from verified artifacts and allowlisted local files:

- 45 application files at the preserved `application/` repository-relative layout.
- Two approved synthetic fixture originals under `fixtures/`.
- One already-approved local tokenizer at its exact cache path.
- The unchanged Dockerfile, fixed entry script and `.dockerignore`.
- 25 raw wheels under `artifacts/wheels/`.
- One runtime archive and SHA256SUMS under `artifacts/runtime/`.
- A deterministic 25-line, version/hash-pinned `requirements-linux-stage-c.txt`.
- A metadata copy of the unchanged D83 artifact catalog.

The external `build-inputs-inventory.json` records every relative path, SHA-256,
size and mode. Its file-map identity is SHA-256 of existing `canonical_json(files)`:
**`a930ecd08a0ca69f97f91b5ab5de931c0426104018861de3490788cd684089ad`**.
An independent second read verified all 80 copied hashes and all 27 downloaded files
(26 required artifacts plus checksum list). No timestamps affect the file-map
identity. No `.env`, private overlay, real CV/course content, credentials, Git data,
private report or general repository discovery entered the staged input set.

The supplementary evidence record references its parent D83 catalog SHA-256 and
build-input inventory identity; it grants no runtime authorization. The operational
`stage-c-artifacts.json`, generator, runtime-plan and **all 57 bound paths remain
byte-identical**: a security-blocked candidate is deliberately not adopted as an
approved runtime. The new supplementary catalog updates acquisition evidence while
preserving the accepted D83 checkpoint and existing schema/parity tests. A future
Stage C authorization must explicitly bind the new evidence plus final assembled
artifacts/image; it cannot rely on the previous snapshot alone.

## Reproducibility and next build procedure boundary

Artifact acquisition is reproducible from the recorded immutable official sources
and hashes. Compilation/toolchain acquisition is unnecessary for this candidate.
The current Dockerfile expects an assembled `runtime/` containing dependencies;
C1 has raw artifacts only. Its current `.dockerignore` excludes `artifacts/`.
**The staged input set cannot be passed unchanged to the current Dockerfile.**
No misleading ready-to-build claim or guessed derived-image digest is recorded.

After the security/license/base-library decisions, approve one bounded build-input
assembly/Dockerfile revision. A viable proposed offline procedure would retain the
immutable pgvector base, safely extract the reviewed runtime into its final prefix,
copy the exact wheelhouse/hash requirements and use the bundled runtime's pip via
`python3.14 -I -m pip` with `--no-index --require-hashes --only-binary=:all:
--no-deps --find-links=FIXED-WHEELHOUSE`. Only the validated complete 25-package closure
would be installed **inside the later authorized build**, not on the host now.
Retain notices, remove installer caches from final layers if reviewed, then preserve
root-owned immutable application/fixtures and dedicated UID/GID 39431 controls.
Exact commands, permissions and hashes require review before that build; no custom
wheel installer or additional Linux uv download is needed for this proposal.

With resolved base-library/notice requirements, all currently selected Python inputs
are locally present and could support a network-disabled build after assembly.
No unconditional network-free/build compatibility claim is made. `--network=none`
does not prevent BuildKit/daemon pulls; the approved base/backend must already be
local and any unexpected fetch/cache miss must stop. Actual image ID/digest,
architecture, package/filesystem inventory and runtime linking are later evidence.
No Docker inspection was performed to establish cache availability in C1.

## Operational isolation and remaining handoff work

Artifact availability does not complete the D83 operational gaps. Keep network none,
no host ports, privilege/socket mounts or external DB/provider connections, non-root
UID/GID 39431, immutable application inputs, root-owned control files, runner-only
0600 SCRAM pgpass and denial of admin credentials/data-directory access. All real
permissions/access denials remain to be measured in an authorized image.

`publication_harness.main` remains closed. Derived-image authorization/receipt binding,
protected credential delivery, fixed bounded indexer exec supervision and exact
cleanup/recovery attestation still need bounded offline implementation/tests once
final artifacts are approved. M1-06's base-image execution path is unchanged.
No generic Docker/SQL runner is introduced.

D82 membership intent/grant/revoke verification and durable unresolved-state blocking
remain implemented and pass offline regressions. Abrupt termination cannot rely on
finally: verify unresolved journals and ownership inventory, retain durable recovery
metadata, and require fresh exact-resource cleanup-only permission when active
permission cannot safely recover. Verify actual membership absence before restricted
phases; exact resource disposal is not SQL revocation evidence. A new permission
directory must not bypass unresolved resources. Two independent Stage C database
builds, all real SQL/RLS/transaction checks and image execution remain unperformed.

## Fresh offline verification

| Check                                                                 | Fresh outcome                                                                                                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Full Python regression suite                                          | **1,021 passed**, 384.27 s.                                                                                                                                              |
| Focused runtime-readiness / PostgreSQL adapter / publisher membership | **68 passed**, 75.93 s.                                                                                                                                                  |
| Full TypeScript Vitest                                                | **479 passed / 16 files**, 85.58 s.                                                                                                                                      |
| Typecheck / ESLint                                                    | Passed; zero lint warnings.                                                                                                                                              |
| Source/content/translation validators                                 | Passed: 17 CV sections, two eligible sources/one course, all three reviewed locales.                                                                                     |
| Lock consistency                                                      | `uv lock --check --offline` passed, 39 packages; dependency and lock bytes unchanged.                                                                                    |
| Operational artifact catalog                                          | Existing generator/catalog equality and 57-path membership checks passed; no source/schema changes.                                                                      |
| Acquired artifact verification                                        | Independent hash/size reread passes for 26 exact artifacts plus checksum list; 25 wheel metadata dependency closures validated.                                          |
| Supplementary verification catalog                                    | JSON parsed; parent/lock hashes, 25 names/versions/official URLs, verification flags and file identities independently checked. No execution permission.                 |
| Staged input integrity                                                | All 80 file sizes/hashes reread successfully; deterministic file-map hash reproduced.                                                                                    |
| Configured formatting / whitespace                                    | Prettier and `git diff --check` passed.                                                                                                                                  |
| Preservation                                                          | 87 protected baseline files unchanged; all 57 operational bindings and three migrations unchanged; D08/D78–D83 historical plan/report bodies preserved. Git index empty. |

Commands actually run included:

```sh
env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml -q
env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1 services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml services/knowledge/tests/test_stage_c_readiness.py services/knowledge/tests/test_postgres_store.py services/knowledge/tests/test_publisher_membership.py -q
fnm exec --using=22.23.3 npm test
fnm exec --using=22.23.3 npm run typecheck
fnm exec --using=22.23.3 npm run lint
fnm exec --using=22.23.3 npm run validate:cv
fnm exec --using=22.23.3 npm run validate:courses
fnm exec --using=22.23.3 npm run validate:translations
fnm exec --using=22.23.3 npm run format:check
env UV_PYTHON_DOWNLOADS=never UV_CACHE_DIR=/private/tmp/digital-twin-m1-04/uv-cache uv lock --check --offline --project services/knowledge
git diff --check
```

No source/test Python files changed in C1. Artifact-only static scripts ran with
existing approved Python/stdlib/packaging and were retained outside Git. Existing
Python tests deny network sockets; Docker paths use fakes. Normalization, chunking,
shared fingerprint, release/storage/SQL-definition tests remain in full regressions.
No mock/static result establishes real RLS, transactions, SQLSTATE outcomes, pgvector
read-back, container linking or cleanup success. Zero SQL cases executed in C1.
The configured Prettier ignore preserves IMPLEMENTATION_PLAN.md; the historical
whole-file formatting difference remains documented under D81–D83. Removing only
D84 additions/top status/task note restores the exact starting-plan hash, so no
unrelated historical formatting was altered.

## Git inventory and preservation

Branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`.
**43 pending paths: seven modified tracked files, 36 untracked files; nothing staged.**
No staging/commit/push/deploy. Exact expanded inventory:

```text
 M IMPLEMENTATION_PLAN.md
 M package.json
 M services/knowledge/pyproject.toml
 M services/knowledge/src/knowledge/database_harness.py
 M services/knowledge/src/knowledge/database_ownership.py
 M services/knowledge/tests/test_storage_contract.py
 M services/knowledge/uv.lock
?? contracts/corpus-release.schema.json
?? docs/indexing-setup.md
?? docs/verification/M1-07-runtime-readiness.md
?? docs/verification/M1-07-stage-a.md
?? docs/verification/M1-07-stage-b.md
?? docs/verification/M1-07-stage-c.md
?? docs/verification/M1-07-stage-c0.md
?? docs/verification/M1-07-stage-c1.md
?? scripts/rag-index.mjs
?? services/knowledge/docker/.dockerignore
?? services/knowledge/docker/stage-c-artifacts.json
?? services/knowledge/docker/stage-c-entry.py
?? services/knowledge/docker/stage-c-runtime.json
?? services/knowledge/docker/stage-c.Dockerfile
?? services/knowledge/docker/stage-c1-verification.json
?? services/knowledge/src/knowledge/corpus_preparation.py
?? services/knowledge/src/knowledge/corpus_store.py
?? services/knowledge/src/knowledge/database_connection.py
?? services/knowledge/src/knowledge/fake_embeddings.py
?? services/knowledge/src/knowledge/index_cli.py
?? services/knowledge/src/knowledge/indexer.py
?? services/knowledge/src/knowledge/postgres_store.py
?? services/knowledge/src/knowledge/publication_contract.py
?? services/knowledge/src/knowledge/publication_harness.py
?? services/knowledge/src/knowledge/publication_integration.py
?? services/knowledge/src/knowledge/publisher_membership.py
?? services/knowledge/src/knowledge/releases.py
?? services/knowledge/src/knowledge/stage_c_readiness.py
?? services/knowledge/tests/test_indexer.py
?? services/knowledge/tests/test_postgres_store.py
?? services/knowledge/tests/test_publication.py
?? services/knowledge/tests/test_publisher_membership.py
?? services/knowledge/tests/test_stage_c_readiness.py
?? supabase/migrations/20261022000100_corpus_publication.sql
?? supabase/tests/publication_cases.py
?? tests/fixtures/releases/manifest-v1.json
```

This C1 request changes only IMPLEMENTATION_PLAN.md, docs/indexing-setup.md and
docs/verification/M1-07-runtime-readiness.md, and adds this report plus
services/knowledge/docker/stage-c1-verification.json. All other pending paths
predate C1. Raw Linux binaries, wheels, logs and large archive-member inventories
remain outside Git in the explicit private staging directory. That cache is local
and may expire; the retained verification catalog preserves official artifact
sources, identities and provenance sufficient to reacquire under future approval.

D08's five development-only findings and deadline **November 19, 2026 or M1-17,
whichever occurs first** are unchanged. No new security exception is granted.
M1-07 stays In progress. No real Stage C build/execution or Stage D begins.
