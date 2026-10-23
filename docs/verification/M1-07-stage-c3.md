# M1-07 — Stage C3 immutable Trixie static qualification (D88)

October 22, 2026. **Authorized acquisition and static assessment completed; security qualification did not pass for derived-image construction. M1-07 remains In progress.** No image build, container execution, PostgreSQL or SQL operation occurred.

Owner accepts D87 and authorizes acquisition/static qualification of only the exact Trixie Linux/amd64 manifest below. Runtime/dependency rollover, candidate fingerprint activation, credential handoff, image construction and live Stage C remain separately gated. No new security exception is proposed or recorded.

## 1. Scope, preflight and guarded acquisition

Reviewed AGENTS, specification ingestion/storage/security/testing requirements, plan, D87 report/mapping, D86/C1/runtime/C0 evidence, indexing guide, Dockerfile/artifact manifests and authorization, ownership, recovery, membership and network-attestation guards. Existing approved Docker CLI, Python stdlib static TAR/ELF readers, project Python dependencies, Git/rg and Prettier suffice. No new Skill, tool, package or runtime was installed. Official registry and vendor metadata were consulted; no external inference/provider service was contacted.

Git preflight: **main**, HEAD **b10cda31b1272d3ffeef57ba988fdc7c69fdeac9**, **47 pending paths** (7 tracked modifications, 40 untracked), nothing staged. All 57 C1 operational bindings and accepted migration/code/artifact inputs match their preserved hashes. Source approvals, canonical content and D87 identity evidence were preserved.

Before acquisition:

- `desktop-linux` endpoint verified as `unix:///Users/ruyguerra/.docker/run/docker.sock`; already running Docker Desktop Linux/x86_64 daemon ID `a83a090f-8b22-490a-b924-ee2942685ca5`, matching historical local evidence. No Desktop startup or remote endpoint fallback.
- Existing `Process` executable/permission and inherited-environment rejection guards reused. **No `Harness` instance** was created, so no database credential generation or test lifecycle was activated. No credentials or general `.env` file were read by assessment code. Docker's own registry authentication is within the explicitly authorized acquisition boundary.
- Five retained ownership journals, all container/volume states `removed`, checked through existing private-file/checksum/schema readers. No pending ownership/publisher writes or unresolved publisher journals were found in the discovered private Digital Twin authorization scopes. No DB membership query was made.
- Project label/name-filtered container and volume metadata lists were empty. No unrelated resource contents were inspected. No cleanup, recovery, stop/remove/prune or network operation was invoked.
- **159,035,691,008 bytes** free locally before acquisition; required at least 4 GiB. Fresh mode-0700 inspection directory `/private/tmp/digital-twin-m1-07-c3-20261022`; no secret/authorization files created.
- Fresh official Docker Hub metadata plus independently SHA-256-verified index/platform manifest/config match D87 and the owner-approved digest. Linux/amd64 only. Registry mirrors list was empty. Exact candidate was missing; a second check confirmed the expected “No such image” condition before the one permitted pull.

Persisted a private nonsecret image-acquisition intent (scope, nonce, digest/platform, daemon/context, one attempt, no containers) before invoking the single acquisition:

```text
/Applications/Docker.app/Contents/Resources/bin/docker --context desktop-linux image pull --platform linux/amd64 pgvector/pgvector@sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4
```

It succeeded once, with no retry, alternative image, mutable-tag selection or build. The same fixed reference was then saved locally for bounded static inspection. Docker Hub registry/artifact delivery was handled by Docker; no arbitrary mirror configured. All content is cryptographically bound to the approved manifest. No additional image was requested.

| Verified image/export identity     | Actual value                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Repository / identifying tag       | `pgvector/pgvector`, `0.8.7-pg17-trixie`                                                                 |
| **Acquired Linux/amd64 manifest**  | **`sha256:c9f9997c9a711499b212133bc33ea05055d11dfb1e2ce243b516b1f55f0e5eb4`**                            |
| Registry index (distinct identity) | `sha256:7a7e9f22015b67edb4bef5c59daeebcd7e74bfa570df6ce60ae01237c8648a84`                                |
| Image configuration                | `sha256:36b64a4e0d781c545ab99c02ad35ec27169dd24a48a71d73a2bdfc604fe7f144`                                |
| CLI-reported ID                    | Same `c9f999…e5eb4` manifest digest, recorded as observed; not assumed to equal OCI configuration digest |
| Platform / size                    | Linux/amd64; 660,340,387 bytes reported image size                                                       |
| Export archive                     | `base-image.tar`, 166,383,616 bytes, mode 0600                                                           |
| Export SHA-256                     | `c47224ea4043304a3286b1ab372d55dad201e50a4db4dcd3a5447edb57b8bd55`                                       |
| Verified static reconstruction     | 16 layer blobs and uncompressed diff IDs; 3 whiteouts; 9,666 merged metadata entries                     |
| Inspection selection               | 158 primary paths; 15 additional ELF objects; pgvector LICENSE/README; 142 installed-package records     |

All OCI blobs, approved manifest, configuration, layer sizes and uncompressed diff IDs verified before package interpretation. Layer ordering, whiteouts, replacement and image-root symlink resolution were handled in metadata, without extracting image filesystem trees. Selected files are hash-named mode-0600 data in `selected-objects`; no selected executable received execute permission or was run. Traversal/unexpected entry types, excessive archive sizes and >64-MiB selected objects were rejected. Additional object bytes are bound to their exact final layer/path and the unchanged export SHA-256. No container, `ldd`, loader, shell/script, `postgres`, `psql`, OpenSSL or Python from the image was executed.

## 2. Actual packages and PostgreSQL/pgvector evidence

The actual merged filesystem reports **Debian GNU/Linux 13 (trixie), 13.7**. Installed dpkg records, file ownership lists and selected ELF bytes—not tag naming or available repository versions—provide these observations:

| Package                   | Actual installed version               | Source                            |
| ------------------------- | -------------------------------------- | --------------------------------- |
| `postgresql-17`           | `17.11-1.pgdg13+2`                     | `postgresql-17`                   |
| `postgresql-client-17`    | `17.11-1.pgdg13+2`                     | `postgresql-17`                   |
| `postgresql-common`       | `293.pgdg13+1`                         | `postgresql-common`               |
| `libpq5`                  | `18.6-1.pgdg13+2`                      | `postgresql-18`                   |
| `libssl3t64`              | `3.5.7-1~deb13u3`                      | `openssl`                         |
| `openssl`                 | `3.5.7-1~deb13u3`                      | `openssl`                         |
| `openssl-provider-legacy` | `3.5.7-1~deb13u3`                      | `openssl`                         |
| `libc6`                   | `2.41-12+deb13u4`                      | `glibc`                           |
| `libgcc-s1`               | `14.2.0-19`                            | `gcc-14`                          |
| `libstdc++6`              | `14.2.0-19`                            | `gcc-14`                          |
| `zlib1g`                  | `1:1.3.dfsg+really1.3.1-1+b1`          | `zlib (1:1.3.dfsg+really1.3.1-1)` |
| `liblzma5`                | `5.8.1-1+deb13u1`                      | `xz-utils`                        |
| `libxml2`                 | `2.12.7+dfsg+really2.9.14-2.1+deb13u3` | `libxml2`                         |
| `libxslt1.1`              | `1.1.35-1.2+deb13u3`                   | `libxslt`                         |
| `libsqlite3-0`            | `3.46.1-7+deb13u2`                     | `sqlite3`                         |
| `libgnutls30t64`          | `3.8.9-3+deb13u4`                      | `gnutls28`                        |
| `libkrb5-3`               | `1.21.3-5+deb13u1`                     | `krb5`                            |
| `libldap2`                | `2.6.10+dfsg-1`                        | `openldap`                        |

The complete nonsecret package database and final path/mode metadata are retained as `installed-packages.json` and `overlay-metadata.json` beside the verified export. This is an installed-package inventory, not proof that every package has been audited.

Actual extension evidence: `/usr/share/postgresql/17/extension/vector.control` declares `default_version = '0.8.7'`, `$libdir/vector`, relocatable true; versioned extension SQL files and `/usr/lib/postgresql/17/lib/vector.so` exist, owned root:root and non-writable by ordinary users. The ELF exports `Pg_magic_func`. These demonstrate installed extension artifacts for PostgreSQL 17, **not extension activation or a queried server version**. No SQL acceptance case was executed.

| Actual library                 | Linkage / SHA-256                                                  |
| ------------------------------ | ------------------------------------------------------------------ |
| `libpq.so.5` → `libpq.so.5.18` | `9cce9bfae9405a71e0d642457d9d8748093cea9fdc0f785b5d2ed9575aec168d` |
| `libssl.so.3`                  | `9592038e92d1f41affcbb625334d0b6e788714c889104fa6d5b107cf9fd657f2` |
| `libcrypto.so.3`               | `8ae56f0a9481280a68c19f59809cd242a07a91ad7142944d21a878221992244b` |
| `libc.so.6`                    | `9792e3cbb541c8f44c7acf5f14f4022ea62998ecc787d326bed4d8b6547dfd92` |
| PostgreSQL 17 `vector.so`      | `9925e84753e1ed736d297cb7f540183e1b57ef6b3fef0dee37b6d36557a3ee56` |

Libraries above resolve under `/usr/lib/x86_64-linux-gnu`, except `vector.so` in the PostgreSQL 17 library directory. libpq is independently packaged from source PostgreSQL 18; the PG17 server version does not imply libpq 17. libpq's actual DT_NEEDED includes SSL/crypto, Kerberos, libm, `libldap.so.2`, libc. Its **18-node transitive SONAME closure is statically present**, with no uninspected node in that selected graph; 14 representative parameter-query/result/error C API exports are present. OpenLDAP in this image uses OpenSSL in that graph, not GnuTLS. PostgreSQL's executable additionally links libxml2/PAM/ICU/systemd and other server libraries; no full server-library security clearance follows from the smaller libpq closure.

## 3. Security dispositions

**Decision: do not proceed to derived-image construction on the strength of this qualification.** The specific OpenSSL gate passes, but other affected bytes and unresolved applicability remain. No D08 extension, vulnerability waiver or isolation-based clearance is granted.

| Component / finding                                                           | Disposition using actual revision and official evidence                                                                                                                                                                                                                                                                                                                                                                         | Boundary / required action                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenSSL September set: CVE-2026-84782, -35189, -54872, -77696, -75805, -75806 | **Confirmed patched**: installed `3.5.7-1~deb13u3` equals Debian's fixed Trixie revision; [tracker](https://security-tracker.debian.org/tracker/source-package/openssl), [84782](https://security-tracker.debian.org/tracker/CVE-2026-84782), [35189](https://security-tracker.debian.org/tracker/CVE-2026-35189)                                                                                                               | Raw library still says OpenSSL 3.5.7; vendor backport metadata determines patch status. Do not replace with mixed-distribution libraries or require 3.5.9 solely from the upstream string.                                                                                                                  |
| PostgreSQL 17.11 / libpq 18.6                                                 | Reviewed upstream fixed releases and Debian trackers have no open entry in those source-package summaries; [17.11 notes](https://www.postgresql.org/docs/release/17.11/), [18.6 notes](https://www.postgresql.org/docs/release/18.6/), [17 tracker](https://security-tracker.debian.org/tracker/source-package/postgresql-17), [18 tracker](https://security-tracker.debian.org/tracker/source-package/postgresql-18)           | Installed packages are PGDG `+2`, not Debian's differently numbered packages. No blanket package-ecosystem or runtime security claim; real RLS/roles/transactions remain untested.                                                                                                                          |
| XZ/liblzma: **GHSA-5qpq-xqfv-j9pg**                                           | **Confirmed affected**: installed `5.8.1-1+deb13u1`; Debian fixes in `5.8.1-1+deb13u2`, upstream 5.8.4. [Upstream High advisory](https://github.com/tukaani-project/xz/security/advisories/GHSA-5qpq-xqfv-j9pg), [Debian source dispositions](https://security-tracker.debian.org/tracker/source-package/xz-utils)                                                                                                              | Decoder reinitialization after allocation failure; do not imply this path was exploited or invoked. Exact fixed vendor package exists remotely but is not installed here. Requires separately approved clean patched-image strategy; no apt operation performed.                                            |
| XZ CVE-2026-34743                                                             | **Confirmed patched by vendor backport** in installed `5.8.1-1+deb13u1`; [specific tracker](https://security-tracker.debian.org/tracker/CVE-2026-34743)                                                                                                                                                                                                                                                                         | Passing this older issue does not fix the distinct reinitialization advisory above.                                                                                                                                                                                                                         |
| libxml2 CVE-2026-86142 and other open findings                                | **Confirmed affected revision** `2.12.7+dfsg+really2.9.14-2.1+deb13u3`; [86142](https://security-tracker.debian.org/tracker/CVE-2026-86142), [source tracker](https://security-tracker.debian.org/tracker/source-package/libxml2)                                                                                                                                                                                               | Heap overflow/XPointer and other unresolved issues. libxml2 is a direct server dependency and relevant XML API strings are present. No exploit/reachability test was executed. No patched Trixie revision clearing this issue identified; cannot approve silently.                                          |
| glibc CVE-2026-95818 / -86805                                                 | Installed glibc revision listed affected; [95818](https://security-tracker.debian.org/tracker/CVE-2026-95818), [86805](https://security-tracker.debian.org/tracker/CVE-2026-86805). Debian minor/no-DSA classification is not a fix.                                                                                                                                                                                            | **Specific inspected executable prerequisite absent:** all 11 setuid/setgid ELF files have no `$ORIGIN` RPATH/RUNPATH. This narrows exposure for the immutable base, not the entire future image or every glibc issue. Added binaries must be rechecked.                                                    |
| glibc CVE-2026-97399                                                          | **Not applicable to selected x86-64 architecture**: Power8-specific code path; [tracker](https://security-tracker.debian.org/tracker/CVE-2026-97399)                                                                                                                                                                                                                                                                            | Do not present all-source vulnerable labels as amd64 exploitation proof. Other [open glibc issues](https://security-tracker.debian.org/tracker/source-package/glibc) remain unadjudicated for the future runtime.                                                                                           |
| zlib system 1.3.1 / CVE-2026-85091                                            | **Unresolved affected-range discrepancy**: [Debian](https://security-tracker.debian.org/tracker/CVE-2026-85091) labels Trixie vulnerable while its description says 1.3.1.2–1.3.2.                                                                                                                                                                                                                                              | Upstream issue discussion is not accepted vendor adjudication. Do not mark fixed or assert this earlier system package is exploitable solely from a generic source label. [Source tracker](https://security-tracker.debian.org/tracker/source-package/zlib) also lists CPU-consumption CVE-2026-27171 open. |
| libxslt, Kerberos, GnuTLS, OpenLDAP                                           | [libxslt](https://security-tracker.debian.org/tracker/source-package/libxslt) has unresolved UAF/no-DSA findings; [krb5](https://security-tracker.debian.org/tracker/source-package/krb5) minor/no-DSA issues; [GnuTLS](https://security-tracker.debian.org/tracker/source-package/gnutls28) and [OpenLDAP](https://security-tracker.debian.org/tracker/source-package/openldap) contain unimportant/source-component findings. | These libraries/packages are installed; not all source CVEs affect the installed client objects. GnuTLS is outside the selected libpq closure. Slapd/LMDB issues must not be blindly assigned to libldap. No comprehensive client/server reachability clearance is claimed.                                 |
| Base system SQLite 3.46.1-7+deb13u2                                           | Vendor fixes for CVE-2026-11822/-11824 present by [Debian revision](https://security-tracker.debian.org/tracker/source-package/sqlite3); other open SQLite source findings remain                                                                                                                                                                                                                                               | This does not patch the separately bundled Python SQLite below.                                                                                                                                                                                                                                             |

### Proposed Python artifact findings, distinct from base packages

The already acquired C2 Linux archive (`561e91c1…19f4064`) was inspected statically, not executed. It contains SQLite **3.53.1**, `ENABLE_FTS5` and `fts5ChunkIterate` markers in both Python executable and shared libpython, consistent with the pinned Astral native build metadata. [CVE-2026-11824](https://security-tracker.debian.org/tracker/CVE-2026-11824) and [CVE-2026-11822](https://security-tracker.debian.org/tracker/CVE-2026-11822) identify FTS5 memory corruption before 3.53.2. A bundled-patch provenance review was not completed; **unresolved affected-upstream-range/build-configuration finding**, not a tested exploit or proof of an absent vendor backport. Debian's fixed system SQLite package does not clear statically bundled libpython bytes. No SQLite database or query was executed.

The same archive's build metadata and bytes indicate zlib **1.3.2**, within the published CVE-2026-85091 upstream range. Its precise build/patch and retained gz-writer API exposure are **unresolved**; absence of an internal function name in stripped/static symbols is not proof of remediation. Python's ordinary compression API does not automatically expose the reported gzwrite/gzprintf path, but no waiver follows. Its bundled XZ 5.8.4 and OpenSSL 3.5.9 are distinct from the older affected base XZ and the backported base OpenSSL. Preserve the acquired runtime as evidence; no replacement or rebuild is authorized here.

The 25 historical wheels still include the separately documented vulnerable bundled OpenSSL in `psycopg-binary`. Static ABI compatibility is not approval to ship it. Plain Psycopg remains the preferred direction; the binary distribution must be absent from the clean future environment, wheelhouse, caches and all distributed image layers. No dependency, artifact or runtime was changed in this stage.

## 4. Native compatibility results

All required image objects are ELF64 little-endian x86-64. Existing C1 runtime plus **25/25 hash-verified wheel artifacts** (30 historical ELF objects) were compared against actual Trixie exported symbol/version sets, including glibc's compatibility DSO/transitive-libc behavior. **758 distinct library/symbol requirements match**; zlib's unversioned dependency is checked for presence, not complete API behavior.

Common prefix: `/usr/lib/x86_64-linux-gnu/` (loader also reached through the image's `/usr/lib64`/root aliases).

| Required SONAME        | Actual provider / resolved basename | Historical versioned requirements                               |
| ---------------------- | ----------------------------------- | --------------------------------------------------------------- |
| `ld-linux-x86-64.so.2` | glibc 2.41 loader                   | 1 matched                                                       |
| `libc.so.6`            | libc6 2.41-12+deb13u4               | 559 matched                                                     |
| `libdl.so.2`           | glibc compatibility DSO/libc        | 6 matched                                                       |
| `libgcc_s.so.1`        | GCC 14.2.0-19                       | 14 matched                                                      |
| `libm.so.6`            | glibc                               | 49 matched                                                      |
| `libpthread.so.0`      | glibc compatibility DSO/libc        | 102 matched                                                     |
| `libresolv.so.2`       | glibc                               | 3 matched                                                       |
| `librt.so.1`           | glibc compatibility DSO/libc        | 6 matched                                                       |
| `libstdc++.so.6`       | `libstdc++.so.6.0.33`, GCC 14       | 15 matched                                                      |
| `libutil.so.1`         | glibc compatibility DSO/libc        | 3 matched                                                       |
| `libz.so.1`            | `libz.so.1.3.1`, zlib1g             | Present; unversioned dependency, full API/runtime check pending |

Separately, the **nine new CPython 3.14.9 ELF objects** satisfy **637 distinct** system symbol/version requirements against this exact image (libc 477, pthread 95, libm 49, librt 6, libdl 6, libutil 3, loader 1). No new numerical fingerprint was derived: this checks binaries/libraries, not preparation identities.

Plain Psycopg 3.3.6 is a supported pure Python/libpq implementation under the accepted architecture. Actual system libpq 18.6 provides the inspected core API and compatible SONAME. Native parameter binding, JSONB, UUID and explicit transactions use the same Python interfaces; no ORM or pgvector Python package is needed. **ctypes discovery/loading, complete runtime imports, float32 vector/JSONB read-back and transaction behavior remain unexecuted.** Source availability or static export checks do not establish a working PostgreSQL adapter environment.

## 5. Actual users, permissions and isolation implications

- `postgres` exists as UID/GID **999:999**, home `/var/lib/postgresql`, shell `/bin/bash`; member of `ssl-cert`. UID/GID **39431 is unallocated**, compatible with the proposed separate nologin indexer. No user or permission was changed here.
- Base `/var/lib/postgresql` and `/var/lib/postgresql/data` are **999:999 mode 1777**, with no initialized cluster. They are not safe confidentiality boundaries in the uninitialized base. `/var/run` points to `/run`; `/run/postgresql` is **999:999 mode 3777**. The inherited volume remains `/var/lib/postgresql/data` for PG17, entrypoint `docker-entrypoint.sh`, command `postgres`, SIGINT; exposed 5432 is metadata, not a published host port.
- The actual root-owned mode-0755 entrypoint (`9c440299ae04a0a79d55b8bf03307036d890a40979d2fb698073c9050d4b20a5`) attempts `chmod 00700 "$PGDATA"` and ownership repair before `gosu postgres`, but **ignores chmod failure**. The future harness must independently prove initialized data ownership **999:999 / 0700** and no indexer traversal/read/write before starting the application; successful script intent alone is insufficient.
- Eleven installed set-ID ELF binaries were examined: chage, chfn, chsh, expiry, gpasswd, mount, newgrp, passwd, su, umount and unix_chkpwd. No `$ORIGIN` RPATH/RUNPATH found. This is evidence for the two specific loader prerequisites, not permission to retain unnecessary elevated helpers without final-image review. `/usr/local/bin/gosu` is root-owned 0755, not setuid.
- Future code/fixtures must be root-owned and non-writable by 39431. Keep controls `/run/digital-twin-indexer` root:39431 **0750**, authorization/runtime-plan root:39431 **0440**, only indexer pgpass **39431:39431 / 0600**, as existing validators require. Never place an administrative credential in that directory or runner environment. Upstream `_FILE` processing exports a password for initialization; file-only delivery does not itself prove absence from the server process environment. Prove distinct-UID/proc/ptrace and credential-file denial under future authorized execution.
- A derived Dockerfile must explicitly reference the newly reviewed base only after approval, create UID/GID 39431, retain fixed entry/exec/import paths, and keep runtime/native notice inputs immutable. Do not COPY the real corpus, `.env`, host secrets or an entire repository. Linux archive extraction must occur on a case-sensitive filesystem, preserving the C2 terminfo collision safeguard.
- The existing harness/runtime plan remains pinned to Bookworm and Python 3.14.5; it must not accept Trixie by tag or environment override. A separately approved M1-07 binding update must bind exact base/derived digest, migrations, adapter/indexer, fake/synthetic fixtures and recovery/attestation source. Preserve the M1-06 standalone image/authorization path unchanged.
- No conflict requires weakening network-none, no ports, no privileged execution/socket mount, restricted database login, receipt-bound ownership or verified membership cleanup. These are **future requirements**, not demonstrated runtime properties of an unexecuted image. Current metadata inspection cannot establish kernel routes, secret denial or actual roles/RLS.

## 6. Licenses, evidence retention and qualification outcome

Verified seven selected Debian copyright files and the actual pgvector PostgreSQL-style LICENSE (1,104 bytes, SHA-256 `6bba9ebeb73e27477463b05e5ef1bf303bccbddb3db9bbc95905d351604d6a87`). Retain full notices/attribution and applicable source/relink/replacement obligations for glibc LGPL, OpenSSL Apache, PostgreSQL/libpq/pgvector, OS libraries and plain Psycopg LGPL. Complete native component notice collection, package/source mapping and redistribution review remain pending; identifiers alone do not establish compliance. Actual application/runtime artifacts and their notices are not assembled.

The verified image export, nonsecret acquisition intent/log, registry/daemon metadata, package database, overlay modes, selected object hashes, static ELF readers and conclusions remain outside Git in the private C3 directory. The image itself and historical Bookworm image are retained. Concise findings and identifying hashes are retained here instead of committing a 166-MB archive or duplicating all package files.

**Qualification:** immutable provenance, installed OpenSSL backports and the bounded ABI checks pass. **Overall security/build suitability does not pass.** XZ's missing security revision and libxml2 affected package, plus unresolved native/application-artifact dispositions, block a recommendation to construct the derived image. No production or database security guarantee is inferred from static analysis.

**Recommended next bounded authorization:** native remediation/provenance assessment only: resolve a clean vendor-patched PG17/pgvector 0.8.7 image/package strategy for XZ and libxml2; adjudicate the exact glibc/zlib/client-library exposure and separately verify or replace the Python artifact's SQLite/zlib patch provenance. Prefer maintained vendor backports/rebuilds, with exact signed/published package identities and immutable resulting artifacts. Do not transplant sid/forky libraries into Trixie or assume unbounded apt upgrade makes a clean distributable image. A fixed package remotely available for one issue does not clear every dependency or erase affected lower layers. If no compatible fixed vendor artifacts exist, stop for a separate narrowly scoped clean-build/toolchain design decision rather than silently adding one.

CPython **3.14.9** and plain Psycopg **3.3.6** remain the recommended version/API direction, but the **specific acquired Python artifact is not security-cleared merely by its Python/OpenSSL versions**. No automatic replacement of it is authorized. Only after prerequisite security and notices are resolved should the owner approve coordinated runtime/dependency/identity rollover (including full regressions and versioned fixtures), exact derived input assembly/build, final image identity review and a fresh two-build Stage C H5 procedure. Credential handoff, member-grant recovery integration, independent isolation/ownership/cleanup verification remain required. Hosted access, real Voyage transmission/privacy/expense and first corpus publication remain separate gates.

## 7. Identity preservation, verification and Git inventory

Historical fingerprint remains `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`; separate unactivated C2 candidate remains `3bc7e3721dca33e104421317801906203271ec03b0a03c7a5ba0842e4250a964`. The D87 mapping, accepted formulas, canonical content, source approvals, migrations, dependency locks and Python defaults remain unchanged. The C2 candidate's **two historical-known-answer failures remain pending**, not passing tests. No application implementation or baseline correction was performed.

| Fresh verification                       | Actual result                                                                                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Official registry identity/platform      | Index, platform manifest, configuration and historical relationship reverified                                                                 |
| Authorized acquisition                   | Exactly one successful immutable Linux/amd64 image pull; no retries/substitutes                                                                |
| OCI/overlay/package inspection           | 16 blob/diff-ID layers, 3 whiteouts, 9,666 final entries, 142 installed packages verified                                                      |
| Historical ABI matrix                    | 11 SONAMEs present; 758 versioned library/symbol requirements matched                                                                          |
| Candidate Python ELF comparison          | 9 objects; 637 requirements matched actual Trixie providers                                                                                    |
| libpq / set-ID boundary                  | 18-node libpq closure present, 14 representative API exports; 11 set-ID ELF RPATHs checked                                                     |
| Focused existing offline readiness suite | **24 passed in 0.93 s**                                                                                                                        |
| Preservation / catalog parity            | **57/57** operational bindings unchanged; generated catalog equals historical catalog                                                          |
| Docker postflight                        | Same context/endpoint/daemon; Bookworm metadata unchanged; exact Trixie cache identity verified; project-filtered container/volume lists empty |
| Export preservation                      | Same archive SHA-256 after inspection                                                                                                          |

Command: `env PYTHONDONTWRITEBYTECODE=1 PYTEST_DISABLE_PLUGIN_AUTOLOAD=1
services/knowledge/.venv/bin/python -B -m pytest -c services/knowledge/pyproject.toml
services/knowledge/tests/test_stage_c_readiness.py -q`. Tests operate offline with
metadata/fakes and retain socket denial; they are not live Docker/DB evidence.
Static readers and postflight are one-shot scripts in the private C3 directory;
no implementation file or test expectation changed. No full application suite or
SQL test was rerun for this static-only stage.

Configured `npm run format:check` and `git diff --check` passed. Only
this report, the D88 plan insertion and indexing-guide link changed in the project.
SHA-256 comparison of every pre-existing known file confirms all other inputs and
historical reports unchanged. Removing only the two new insertions reproduces the
exact starting plan/guide hashes, including D08's original five development-only
findings and November 19, 2026 or M1-17 reassessment deadline.

No Docker resource cleanup was necessary: no container, volume or network was
created. Both images are intentionally retained, as authorized. No execution
authorization was issued/reused; the nonsecret image acquisition intent is not a
permission to run SQL, grant membership or execute a container. No secrets or
private corpus evidence are retained in this report.

Final branch **main**, HEAD **b10cda31b1272d3ffeef57ba988fdc7c69fdeac9**;
**48 pending paths: 7 tracked modifications, 41 untracked**; nothing staged or
committed. Previous pending implementation predates this assessment.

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
?? docs/verification/M1-07-stage-c3.md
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
