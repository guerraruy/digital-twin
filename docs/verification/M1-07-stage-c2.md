# M1-07 — Stage C2 candidate runtime and shadow identity assessment (D87)

October 22, 2026. **Stage C2 acquisition and deterministic shadow assessment completed; coordinated rollover and Stage C execution remain gated. M1-07 remains In progress.**

Owner accepts D86, approves coordinated CPython 3.14.9 as the preferred direction conditional on identity/regression verification, and authorizes only exact candidate runtime acquisition, isolated shadow preparation, official Trixie metadata/security assessment and a rollover plan. This is not approval to change accepted runtimes, dependencies, fingerprints or database images.

## 1. Preflight, tools and preserved inputs

Branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`; starting inventory **45 paths: 7 tracked modifications and 38 untracked**. All 57 Stage C operational bindings match C1 evidence. All 65 content/contract/migration/Python-source/config/lock/specification paths match the D86 preflight snapshot. No unexpected source approval, canonical content, identity-formula or migration change was found. Prior pending implementation is preserved.

Reviewed AGENTS, specification Sections 8/8.1/8.3/9/18, plan, D84–D86/C1/runtime/C0 evidence, indexing guide, artifact/runtime catalogs, lock/project configuration, normalization/chunking/embedding/release code and M1-04/05/06 evidence. Existing Git, Python stdlib, approved project Python packages, Node 22.23.3, pytest/Vitest and Prettier suffice. Cataloged Skills/connectors add no relevant capability; no additional tool beyond the explicitly authorized candidate runtime was installed or activated.

| Tool/category                        | Official maintainer/source and scope                                                                                                 | Permissions/security/cost                                                                                                                  | Recommendation             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Astral candidate runtime             | [Astral immutable release](https://github.com/astral-sh/python-build-standalone/releases/tag/20261021); project-local candidate only | Exact owner-approved downloads, published hash verification, no default interpreter replacement; native notices remain reviewed separately | Approved, used             |
| Existing Python/Node verification    | Installed project tools and locked distribution copies                                                                               | Local approved/synthetic content; network denied during shadow and pytest; no new credentials or provider expense                          | Strongly recommended reuse |
| Registry/official security metadata  | pgvector maintainer registry, PostgreSQL/Debian sources                                                                              | Anonymous HTTPS metadata only; no daemon, image filesystem layers or database contact                                                      | Approved assessment only   |
| Additional SDK/ORM/scanner/installer | None needed                                                                                                                          | Would add dependencies/permissions without resolving exact-image evidence                                                                  | Not recommended here       |

The three unchanged migration SHA-256 values are:

| Migration                                     | SHA-256                                                            |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `20261021000100_vector_store.sql`             | `3b69c58de38c19f39f15dfeca3a0957503d58d0b6712b8286a2aa41e32837d1e` |
| `20261021000200_vector_store_permissions.sql` | `a29a337148109339e782e89c807623021ef37b34601490aedc50c6336ce16077` |
| `20261022000100_corpus_publication.sql`       | `2cf8d602b2bee6177e76d689c198a892d86aa57061f60c5eefb2a3877c188e41` |

## 2. Verified runtime artifacts and isolated environment

Official immutable release `20261021`, release ID **419936095**, source commit `0c5e581b54a4736cdbbe68bdd6d7e571a1dca11e`, published October 21, 2026. Standard-GIL `cp314` distributions; no `freethreaded`, musl, alternate version or mirror substitution. Each archive matches both the GitHub asset SHA-256 and the independently acquired release SHA256SUMS entry.

| Artifact                                                                        | Bytes      | SHA-256                                                            | Official URL                                                                                                                                                                               |
| ------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SHA256SUMS`                                                                    | 142,015    | `d91e341c028ad88a0c59fbeaa1ca866f07e8e114e96275c0b5e42728cf64a185` | [Immutable release asset](https://github.com/astral-sh/python-build-standalone/releases/download/20261021/SHA256SUMS)                                                                      |
| `cpython-3.14.9+20261021-x86_64-apple-darwin-install_only_stripped.tar.gz`      | 26,822,518 | `9957784870f6eb613ab82fa7ac3201627940f493e6643c749fb3f126930a4232` | [Immutable release asset](https://github.com/astral-sh/python-build-standalone/releases/download/20261021/cpython-3.14.9%2B20261021-x86_64-apple-darwin-install_only_stripped.tar.gz)      |
| `cpython-3.14.9+20261021-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz` | 36,657,566 | `561e91c1cadf30e84aec94d1917384ae3267e5f3e6e135e51fd1578bb19f4064` | [Immutable release asset](https://github.com/astral-sh/python-build-standalone/releases/download/20261021/cpython-3.14.9%2B20261021-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz) |

These **two runtime archives plus one checksum file were newly downloaded** to `/private/tmp/digital-twin-m1-07-c2-20261022`, mode-0700 staging; archive files mode 0600. Redirects were limited to official GitHub/release-assets HTTPS hosts, exact byte limits and hashes enforced. No candidate wheels were downloaded: all 25 Linux wheels remain hash-verified C1 artifacts, and the host candidate reuses byte-verified copies of installed locked distributions.

Candidate runtime/environment: `services/knowledge/.cache/stage-c2-candidate/macos/python` and `/venv`, ignored by Git. A separate `venv --without-pip` was created and **1,729** existing host distribution files copied and SHA-256 compared. No resolver, editable reinstall, project lock change or global installation. Existing source is referenced read-only via the existing editable `.pth`; accepted `.venv` and interpreter selection are unchanged.

Actual candidate execution reports CPython **3.14.9**, Clang 23.1.3, x86_64, standard GIL (`Py_GIL_DISABLED=0`), OpenSSL **3.5.9 29 Sep 2026**, Unicode **16.0.0**, macOS deployment target **10.15**. Package versions equal the original environment. This shadow retains the accepted binary extra for unchanged-package comparison; it is not the proposed clean production package set or a security-cleared image.

Archive preflight rejected absolute/parent paths, escaping links, unexpected types, setuid/setgid metadata and excessive sizes; extraction used Python’s data filter. Mac extraction succeeded. Linux extraction encountered normal upstream case-sensitive terminfo aliases (`N/NCR260VT300WPP → ../n/ncr260vt300wpp`) which collide on this host filesystem. The data filter stopped; the partial tree was renamed `linux-casefold-collision-not-usable` and was not executed. Linux is retained as its verified archive with static inspection only. There are **25 case-fold path collisions** in that archive; future extraction requires a case-sensitive Linux filesystem. No safety filter was weakened.

## 3. Linux ABI, package closure and notice findings

Non-executing archive review found **nine ELF64 little-endian x86-64 objects** in the new Linux runtime. Static sysconfig metadata confirms `Py_GIL_DISABLED=0`, SOABI `cpython-314-x86_64-linux-gnu`, shared libpython, optimization/BOLT/LTO and experimental JIT built disabled by default (`yes-off`). No JIT environment override was used. Actual bytes contain OpenSSL 3.5.9; runtime execution on Linux remains pending. GNU version requirements reach GLIBC 2.17. Beyond a version-floor comparison, **637 distinct library/symbol/version requirements** match the already inspected Bookworm exports: libc 477, pthread 95, libm 49, librt 6, libdl 6, libutil 3 and loader 1. This is compatibility evidence against that historical library set, not security approval or proof about Trixie exports.

Runtime DT_NEEDED includes its `$ORIGIN/../lib/libpython3.14.so.1.0` and system loader/libc/libdl/libm/libpthread/librt/libutil. Retained native wheels also need libgcc_s/libstdc++/libresolv/zlib as recorded in C1. Trixie’s expected glibc 2.41 is newer than the required floor, but actual SONAME/export closure, loader paths, ctypes libpq and extension imports must still be verified against the exact image. No `ldd`, acquired Linux executable or database operation was run.

All **25/25** previously locked Linux wheels match C1 SHA-256 values, accept Python 3.14.9 in Requires-Python, retain standard cp314/abi3/pure tag compatibility and satisfy active Linux dependency markers with unchanged versions. This is metadata/static compatibility, not Linux execution. The project’s own `requires-python ==3.14.5` intentionally rejects a normal 3.14.9 sync; the isolated copied-package environment does not claim otherwise. A later approved rollover must update the project constraint and regenerate the lock.

Pinned Astral build-source metadata at the release commit lists CPython 3.14.9; OpenSSL 3.5.9 (Apache-2.0); expat 2.9.0 (MIT); libffi 3.8.0 (MIT); bzip2 1.0.8; libedit 20240808-3.1 (BSD-3-Clause); mpdecimal 4.0.0 (BSD-2-Clause); ncurses 6.5 (X11); SQLite 3.53.1; xz 5.8.4 (0BSD); zlib 1.3.2 (Zlib). Build pins do not prove every component is linked on each target. Metadata acquisition, not native-source acquisition or execution, was performed.

Each runtime archive contains 45 license-named files, largely CPython and bundled bootstrap-package files; the CPython LICENSE alone is not a complete native notice bundle. Before redistribution, collect exact component license/NOTICE texts from pinned source commits/artifacts, map them to actual linked objects, retain copyright/attribution and OpenSSL notices, SQLite provenance and base/package licenses. Retain Psycopg LGPL-3.0 obligations/source and replacement rights. Remove unnecessary bootstrap tools from final app inputs only in a separately reviewed assembly. No comprehensive native security or license compliance clearance is claimed.

## 4. Actual shadow identities and deterministic comparison

Two fresh processes under each runtime prepared both the canonical approved local corpus and deterministic synthetic fixtures. Network socket connect/create_connection were denied; processes received a minimal environment, offline tokenizer configuration and no secret loading. No provider or persistence adapter was invoked. Prepared release schemas validated in all eight corpus preparations. Complete output bytes agree between repeated runs for each runtime/corpus.

The full [old/new identity mapping](M1-07-stage-c2-identities.json) records every document revision, group hash, ordered chunk key, chunk content hash, embedding-input hash, release descriptor hash, citation descriptor, source hash and release identity, without duplicating source text. It is **candidate evidence**, not a replacement baseline.

| Identity              | Historical 3.14.5                                                  | Candidate 3.14.9                                                   |
| --------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| embedding_fingerprint | `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c` | `3bc7e3721dca33e104421317801906203271ec03b0a03c7a5ba0842e4250a964` |
| parser                | `d443b7882de86aeabaed3ab77efde2f0b16bcffb601793cc6af0518e7ce80d5a` | `c05bb6301ba2d14333523ff5f76098fb64549522bd810d3a58d4b18a1e115f81` |
| preprocessing         | `bc1a2cee6af241eeec2f60a6cbc2d2222e416a75d1266f4a7c61345323790dcf` | `6d0236c56e0cdc8b09b67c74f024d74c4900df1398d833a96c1ecd9fbbdb48c4` |
| approved release      | `7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c` | `782120c1488b45d79e2a6c4581ad682a1d19bf79c7d05a4f61ed56c09e2e873f` |
| synthetic release     | `c1dca0cb36d0ff8d38a2e1e3848c27cd672bcb42848d5c3d2cd1d869c1321c00` | `f7619876320d5b1e807aa2f76e0d602b7b08c15e0c35775bcc3f1b9b41657b51` |

Approved corpus: **2 sources / 2 documents / 33 chunks / 25 groups** in both runtimes. Synthetic corpus: **2 / 2 / 9 / 8**. Across both corpora, four document revision identities, 33 contextual-group hashes, 42 embedding-input hashes and 42 release descriptor hashes change; counts and semantic chunk keys do not.

Actual normalized canonical bytes, raw-source hashes, normalized content identities, body/materialized text, token counts, semantic chunk content hashes, ordering, citation kind/anchor/slug and provenance pointers are identical. Recursive comparison of complete normalized/artifact/release outputs is equal after excluding only the enumerated derived identity fields in the mapping. Package versions, source/code/schema/tokenizer bytes and Unicode version are unchanged. The parser/preprocessing payloads explicitly include actual `platform.python_version()`, so the 3.14.5 → 3.14.9 tag is the changed causal input; dependent hashes change transitively. No semantic content drift was observed for these inputs.

Python-derived candidate embedding/release hashes were independently reconstructed with the actual TypeScript canonical serializer: **six hash comparisons passed** (two embedding spaces and four releases). Existing shared embedding fixture tests also remain applicable; they are generic known answers rather than the production 107f… identity. This Mac-generated candidate fingerprint still requires independent Linux reproduction after approved image work. No runtime-version override or old fingerprint hardcoding was used.

Existing schemas/formulas and five-table storage permit separate valid fingerprints/revisions; no schema/version or SQL migration change is inherently required. New revision rows imply new assigned document/chunk UUIDs later; no database UUIDs were assigned or persisted by shadow preparation. Citation anchors can remain stable while chunk-version UUID references differ. Old releases/vectors cannot be relabeled or mixed with the new fingerprint. There is no published production corpus requiring data migration.

## 5. Official Trixie registry metadata: verified limits

Candidate is the pgvector maintainer’s [published image](https://hub.docker.com/r/pgvector/pgvector), built using the [v0.8.7 recipe](https://github.com/pgvector/pgvector/blob/v0.8.7/Dockerfile). It is distinct from the accepted Bookworm identity. Anonymous registry metadata was read directly over HTTPS; no Docker CLI/daemon, filesystem layer download, pull or image execution occurred.

| Published identity                | Value                                                                                                |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Tag                               | `pgvector/pgvector:0.8.7-pg17-trixie`                                                                |
| OCI index digest                  | `sha256:7a7e9f22015b67edb4bef5c59daeebcd7e74bfa570df6ce60ae01237c8648a84`                            |
| **Linux/amd64 platform manifest** | **`sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`**                        |
| Configuration digest              | `sha256:36b64a4e0d781c545ab99c02ad35ec27169dd24a48a71d73a2bdfc604fe7f144`                            |
| Created                           | October 1, 2026, 17:46:38 UTC                                                                        |
| Published server configuration    | `PG_MAJOR=17`, `PG_VERSION=17.11-1.pgdg13+2`                                                         |
| pgvector provenance               | v0.8.7, commit `f37c13f68b57d2c3472b2214fbcff699d6d34876`                                            |
| Published parent manifest         | `postgres:17-trixie` amd64 `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f` |

Index, platform manifest and configuration bytes match their SHA-256 digests. Registry BuildKit in-toto provenance metadata binds that image subject, parent and pgvector commit. Digest integrity and publisher-hosted provenance are not independent signature verification or an SBOM. No complete installed-package inventory was found in the reviewed metadata.

Configuration/history specifies Debian Trixie lineage, PostgreSQL user/group 999, the inherited `docker-entrypoint.sh`, `postgres` command, `PGDATA=/var/lib/postgresql/data`, volume at that path, SIGINT, and `/usr/lib/postgresql/17/bin`. Exposed 5432 metadata is not authorization to publish a port. No PG18 data-directory change is implied for this PG17 image. Root remains the inherited bootstrap identity; a distinct 39431 indexer must be created and attested in a future derived image. Actual filesystem permissions/users, Debian point release, extension files/activation and package revisions remain uninspected.

Pure Psycopg is expected to load system `libpq.so.5` (normally `/usr/lib/x86_64-linux-gnu`), linked to system libssl/libcrypto. Exact PGDG libpq version is **unverified**, and must not be inferred from PG_VERSION. Debian currently publishes libpq5 17.11-0+deb13u1, but this image uses PGDG packages and may install a newer independently versioned client library. Trixie publishes libssl3t64 3.5.7-1~deb13u3; its presence in this exact manifest is **not established**. Neither current repository availability nor October build timing proves installation.

All three migrations target PostgreSQL 17/pgvector 0.8.7, so no SQL feature/extension-version incompatibility is identified statically. Same-major metadata supports reuse of the reviewed RLS/role design in principle. Actual restricted-logins, FORCE RLS, publisher ownership, vector casts, transactions and JSONB read-back still require two independently authorized fresh Stage C builds. No live acceptance case is reported as passed here.

## 6. Security comparison and preferred base direction

[Debian OpenSSL tracker](https://security-tracker.debian.org/tracker/source-package/openssl) still marks the cached Bookworm revision affected for CVE-2026-84782 (High, DTLS), CVE-2026-35189, CVE-2026-54872, CVE-2026-77696, CVE-2026-75805 and CVE-2026-75806. Its Trixie security revision **3.5.7-1~deb13u3** contains vendor fixes for these; a lower upstream number than 3.5.9 is not by itself vulnerable. The exact Trixie image’s installed revision is unknown, so those dispositions cannot yet clear its bytes.

Additional [glibc tracker](https://security-tracker.debian.org/tracker/source-package/glibc) review shows unresolved Bookworm and Trixie entries. [CVE-2026-95818](https://security-tracker.debian.org/tracker/CVE-2026-95818) involves AT_SECURE/$ORIGIN loader behavior; [CVE-2026-86805](https://security-tracker.debian.org/tracker/CVE-2026-86805) has setuid/setgid, hard-link and race prerequisites. Debian labels Trixie no-DSA/minor; this is not a patch or an owner waiver. Actual setuid files/RPATHs, hard-link protection and runner access need scoped evidence. [CVE-2026-97399](https://security-tracker.debian.org/tracker/CVE-2026-97399) is Power8-specific, so does not establish x86-64 exposure. Remaining tracker entries need package-specific applicability review; no blanket glibc or transitive-library clearance is claimed.

| Choice                                    | Security/reproducibility/maintenance conclusion                                                                                                                                                                                                                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A: retain Bookworm with patched libraries | Accepted layout and historical test evidence, but actual cached SSL remains affected. Requires a verifiably patched vendor package/base strategy; overlay apt upgrades do not erase vulnerable lower-layer bytes. Custom backports/toolchain or mixed-distro libraries add risk. No safe exact patched set selected. |
| B: official Trixie image                  | Preferred assessment/qualification direction: supported distribution, published PG17/pgvector 0.8.7 image, vendor SSL fixes available, minimal custom native assembly. Exact installed packages, open-CVE exposure and runtime behavior remain gates. Digest identified, **not approved for build/use**.             |

Neither current image is security-cleared by this stage. The safe next base action is separately authorized immutable Trixie acquisition and **non-executing package/ELF/license inspection**, followed by vendor-status review. If it lacks required patches or has material unresolved exposure, stop for a patched vendor rebuild or a separately reviewed reproducible clean base. Do not mix Trixie SSL into Bookworm, treat isolation as remediation, or expand D08.

## 7. Plain Psycopg plan

Prefer `psycopg==3.3.6` without binary/c extras. [Exact-version official source](https://raw.githubusercontent.com/psycopg/psycopg/3.3.6/docs/basic/install.rst) supports the pure Python implementation and requires local libpq. Existing bound parameters, JSONB/UUID adapters, persistent connection, transaction and structured SQLSTATE APIs remain the same. Pure Python has more CPU overhead than its C/binary implementation; the small offline corpus does not yet justify a new accelerator/toolchain. Measure only after real approved testing.

Future exact changes: remove `[binary]` from the direct declaration; update project Python to 3.14.9; regenerate uv.lock with unchanged remaining pins; remove psycopg optional binary activation and the now-unreachable psycopg-binary package/artifacts. Linux metadata projection has **24 remaining runtime wheels**, no new plain-Psycopg Linux dependency. This is a projection, not an actual lock resolution. Windows-specific lock markers may remain where applicable; unexpected dependency changes must stop for review.

Build a clean wheelhouse/environment without psycopg-binary directories, dist-info, native .so/.dylib, caches or layers. Do not copy the historical 25-wheel set wholesale or rely on PSYCOPG_IMPL to hide retained vulnerable binaries. Final filesystem/layer inventory must verify exclusion. Host development also needs a separately approved compatible patched libpq path before binary removal; candidate copy tests do not establish that prerequisite. No plain driver was installed or tested against PostgreSQL here.

## 8. Bounded coordinated rollover plan for separate approval

1. **Qualify native prerequisites first:** approve only immutable Trixie acquisition/static inspection at the identified amd64 digest, with no execution/build. Establish installed libpq/SSL/glibc packages, vendor patch status, exact ELF closure, setuid/exposure and licensing. Resolve host patched libpq availability. Stop on missing identity, unexpected packages or material unresolved vulnerabilities.
2. **Authorize runtime/dependency rollout:** update `services/knowledge/.python-version`, `pyproject.toml` and `uv.lock` for exact 3.14.9/plain Psycopg 3.3.6; retain all other pins. Use the verified Mac/Linux artifacts and isolated candidate until the default transition is separately approved. Verify host libpq/native imports and lock reproducibility before replacing accepted environment. No database connection.
3. **Version identity evidence:** retain original M1-04/05/06 reports and the historical 107f… fingerprint/manifest fixtures. Add runtime-labeled baseline files for the reviewed candidate. Update `tests/test_indexer.py`, runtime-generated storage expectations in `tests/test_storage_contract.py`, and version-aware fixture selection without weakening historical checks. Keep generic `tests/fixtures/embeddings/space-v1.json` and its TypeScript test unchanged if payload is unchanged; add actual new-space parity evidence. No formula/version removal or old/new equivalence override.
4. **Rebuild only approved preparation metadata:** regenerate current manifests and declarations in `docker/stage-c-artifacts.json`, `stage-c-runtime.json`, Dockerfile/comments, `stage_c_readiness.py`, `database_connection.py` and their tests/fixtures for the exact reviewed runtime/base/24-wheel inventory. Preserve C1 acquired catalogs as separate historical evidence. Prefer new versioned current catalogs rather than erasing old identities. Update guide/verification docs and package/license/build-input inventories. Code changes that alter hashed parser/preprocessor files require fresh derivation; this candidate value must not be assumed immutable across implementation changes.
5. **Keep one indexer and bounded harness:** update only M1-07 image/authorization/integrity handling needed for the new runtime/base; do not replace M1-06 `database_harness.py` constants globally or broaden accepted M1-06 execution. Require exact stage-specific image/runtime bindings and default denial of unknown images/args. Current harness remains pinned to Bookworm and cannot safely adopt Trixie by a tag/env override. Preserve receipt-bound cleanup, independent network-none attestation and durable membership recovery; add focused denial/regression cases for each new binding.
6. **Verify offline before activation:** regenerate approved and synthetic preparation twice from frozen inputs; compare all semantic/hash/citation mappings; validate schemas and cross-runtime parity. Run full Python and TypeScript regressions, content/translation validators, fingerprint fixtures, type/lint/format and locks. Candidate known-answer failures must be resolved through explicit versioned baseline approval, not silently reblessed. Stop on nondeterminism, unexplained semantic changes or unrelated dependency diffs. No technical-specification amendment is needed for an unchanged-formula parameter rollover; behavior/formula changes require separate review.
7. **Separate assembly/build and execution:** approve clean artifact assembly/notices and an exact network-disabled derived-image build only after prerequisite review. Inspect result image ID/digest/platform/packages/layers and exclusion of vulnerable binaries/real corpus/secrets. Requalify non-root UID 39431, admin-secret/data-directory denial, restricted SCRAM credential delivery, allowlisted runner/import paths and immutable inputs. Then request fresh H5 Stage C authorization for two builds, all SQL security cases and actual PostgresCorpusStore/fake-vector integration, failure injection, prior-ready preservation, verified membership revocation and exact cleanup. No old authorization reuse.
8. **Rollback before first publication:** preserve original runtime/environment/locks/fixtures and this shadow mapping. Revert only the newly approved configuration/input changes to the preserved baseline if rollover fails; never relabel new vectors as old or overwrite historical evidence. No production corpus exists; there is no production DB rollback/backfill here. Real Voyage, privacy/expense and first corpus readiness/publication remain separate Stage D approvals. Runtime retrieval and M2 concurrency/retention remain excluded.

## 9. Verification results and pending inventory

| Actual check                                                          | Outcome                                                                                                        |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Historical CPython 3.14.5 control selection                           | **51 passed**, 53.45 s                                                                                         |
| CPython 3.14.9 same selection                                         | **50 passed, 1 failed**, 57.42 s; unchanged 3.14.5 release-manifest known answer                               |
| Candidate `tests/test_embeddings.py`                                  | **103 passed, 1 failed**, 26.78 s; unchanged historical full-artifact hash known answer                        |
| Candidate actual approved-corpus fake-provider mapping                | **33/33 vectors**, 1024 dimensions, 25 groups, exact immutable chunk descriptor mapping validated locally      |
| TypeScript Vitest `embedding-fingerprint.test.ts`, `manifest.test.ts` | **26 passed / 2 files**, 2.46 s                                                                                |
| Independent actual shadow hashes via TypeScript                       | **6/6** embedding/release comparisons passed                                                                   |
| Determinism/schema/identity comparison                                | **8** valid corpus preparations; twice-per-runtime/corpus byte equality; normalized and semantic parity passed |
| Archive/locked-wheel SHA and compatibility                            | **2 runtimes**, release checksum file and **25 existing wheels** verified; no new wheels downloaded            |
| Operational catalog/preservation                                      | Generated catalog equals historical catalog; all 57 bindings and three migrations unchanged                    |

The 51-case control/candidate selection consists of all `test_postgres_store.py`
(29) and `test_publisher_membership.py` (15) cases, the Stage A manifest known
answer, `test_existing_normalization_bytes`, `test_schema_and_cross_runtime`, and
four `test_complete_payloads` cases. Tests use synthetic fake connections and
provider responses; they prove no real transactions, RLS or privileges. Network
socket denial stays active. `test_current_runtime_refuses_before_credentials_or_connection`
passes: the existing 3.14.5-only live gate correctly remains closed to the candidate.

The two candidate failures are real failures against intentionally unchanged
historical known answers, **not xfails or passing regressions**. One expects the
old synthetic release fixture; the other expects old canonical chunk artifact SHA
`ef30c3e7987405c149038805ad3a3fb993806992b4d00a58096f51ccf82cfef8`.
The candidate artifact SHA is
`f99e3b52e1a8b33a22900408775846f950799525353817a04e0c5072bed7e5fe`.
Add `services/knowledge/tests/test_embeddings.py` to the exact future rollover
baseline-update list in Section 8. Do not rewrite its historical expectation in
this stage. The separate fake mapping check exercised the assertions blocked by
that old known answer, without changing the test or using a real transport.

Two earlier broader old-runtime selections were interrupted at their **180-second
assessment bound** before completed results; the wrappers stopped before running
the candidate. No pass counts are claimed for those attempts. Completed focused
runs above are narrower evidence, not a replacement claim for full suites. An
initial dependency-build metadata parser assumed the older `downloads.py` layout;
the pinned release delegates to `downloads.json`, which was then read directly as
metadata. An interpreter diagnostic using a resolved venv symlink briefly ran the
base interpreter without packages and failed import discovery; correct venv-path
imports succeeded. None caused a dependency, source or baseline change.

Commands: direct approved interpreter `-B -m pytest -c
services/knowledge/pyproject.toml` with the selections above, a minimal environment,
`PYTEST_DISABLE_PLUGIN_AUTOLOAD=1`, `PYTHONDONTWRITEBYTECODE=1` and pinned
`NODE_BINARY`; `fnm exec --using=22.23.3 npm test --
tests/unit/embedding-fingerprint.test.ts tests/unit/manifest.test.ts`. One-shot
acquisition, extraction, static-reader, shadow, comparison and TypeScript parity
scripts, acquired metadata/artifacts and shadow outputs remain in the private temporary C2 directory. Full
application suites are reserved for the actual coordinated implementation.

Only documentation changes this stage: this report and its identity-map companion,
D87 insertion in `IMPLEMENTATION_PLAN.md`, and the new guide link. SHA comparison
against the C2 starting inventory confirms every other existing file unchanged.
Removing only the two new documentation insertions reproduces the exact initial
plan/guide hashes, preserving D08 and D78–D86 including their original deadlines.
Historical reports, source approvals, canonical content, accepted runtime/lock,
three SQL migrations and fingerprint fixtures are unchanged.

Configured `npm run format:check` and final `git diff --check` passed. The existing
whole-plan formatting exclusions and historical differences were preserved. No Docker, PostgreSQL, SQL, hosted service, external provider or publication
operation occurred. Candidate runtime acquisition is not Stage C execution
readiness. No Docker resources or execution authorizations were created.

**Exact next approvals:** (1) immutable Trixie acquisition/static package/ELF/license
qualification only, without execution, followed by a security decision; (2) bounded
coordinated 3.14.9/plain-Psycopg rollout with host native prerequisites and explicit
versioned candidate baselines, updated bindings and full offline regression checks.
Neither grants derived-image construction or H5 database execution. If native
security cannot be cleared, stop for a separate patched-base decision. Future
credential handoff/recovery integration, image build/result review, two Stage C
builds, Voyage privacy/expense and real corpus publication remain separate gates.

Final branch **main**, HEAD **b10cda31b1272d3ffeef57ba988fdc7c69fdeac9**.
Pending **47 paths: 7 tracked modifications, 40 untracked**, nothing staged; the
candidate cache is ignored and does not enter this inventory. M1-07 stays In progress.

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
?? docs/verification/M1-07-d84-security-assessment.md
?? docs/verification/M1-07-d85-follow-up.md
?? docs/verification/M1-07-runtime-readiness.md
?? docs/verification/M1-07-stage-a.md
?? docs/verification/M1-07-stage-b.md
?? docs/verification/M1-07-stage-c.md
?? docs/verification/M1-07-stage-c0.md
?? docs/verification/M1-07-stage-c1.md
?? docs/verification/M1-07-stage-c2-identities.json
?? docs/verification/M1-07-stage-c2.md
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
