# M1-07 — D84 security and runtime follow-up assessment (D85)

October 22, 2026. **Assessment complete; remediation and Stage C remain blocked
pending owner decisions. M1-07 In progress.** D84 acquisition evidence is accepted
as history. Owner rejects an image with unresolved vulnerable native libraries and
authorizes assessment/documentation only. D85 records that bounded authorization,
not approval of a replacement version, dependency, base image or security exception.

**Preferred architecture: Option A, conditional on a verified patched system libpq
chain and an explicit runtime/identity decision.** Newest verified candidate is
Astral CPython **3.14.9 / 20261021**, OpenSSL **3.5.9**, with plain `psycopg==3.3.6`.
It cannot be implemented under the current unchanged-fingerprint requirement:
Python patch versions participate in existing hashes. The exact base's OpenSSL
security status is also unverified. No option is declared build-ready.

Reviewed AGENTS, relevant specification Sections 8–9/18.2, plan, C0/C1/runtime reports,
indexing guide, both artifact catalogs, Dockerfile/locks, adapter, connection and
publication guards, membership/ownership/authorization modules. Existing Python,
packaging, ZIP/TAR/ELF metadata inspection, Git/rg and official documentation suffice;
no Skill, plugin, installer, driver or scanner was activated. No replacement archive,
wheel or OS package was downloaded. Only official release/source/advisory metadata
was read; acquired code was neither executed nor imported. No Docker/SQL/credential,
provider or hosted operation occurred.

## 1. Confirmed security findings and application exposure

D84 observed OpenSSL **3.5.6** in CPython 3.14.5 and **3.5.8** in Psycopg's binary
libcrypto. These upstream versions fall within `3.5.0 <= version < 3.5.9` for the
following September 29 advisories. Patched distro backports must be assessed by
package revision; the staged binary strings do not establish any backport.

| CVE                                                                            | Severity | Application relevance                                                         |
| ------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------- |
| CVE-2026-84782                                                                 | High     | DTLS retry path; PostgreSQL uses TCP/TLS, not DTLS.                           |
| CVE-2026-35189                                                                 | Low      | Certificate processing memory growth; relevant to later verified TLS clients. |
| CVE-2026-35191, CVE-2026-42772, CVE-2026-54873, CVE-2026-75804, CVE-2026-84784 | Low      | QUIC features absent from current indexer flow.                               |
| CVE-2026-54872, CVE-2026-77696                                                 | Low      | EC/SM2 timing paths depend on algorithms and keys used.                       |
| CVE-2026-54875                                                                 | Low      | Architecture-specific SM2 path; not the selected x86-64 target.               |
| CVE-2026-72897                                                                 | Low      | Context switching in a TLS server; no current indexer server.                 |
| CVE-2026-75805                                                                 | Low      | CMP client processing; not used by current indexer.                           |
| CVE-2026-75806                                                                 | Low      | DTLS record handling; not current PostgreSQL transport.                       |

CVE-2026-84783 (Moderate) affects OpenSSL 4.0, **not 3.5**; it must not be assigned
to these artifacts. Source: [official advisory](https://openssl-library.org/news/secadv/20260929.txt)
and [version ranges](https://www.openssl-library.org/news/vulnerabilities-3.5/index.html).

The older 3.5.6 runtime additionally matches 25 advisory entries fixed in 3.5.7/8.
These include CVE-2026-45447 (High, PKCS7 memory safety), seven Moderate issues
(CVE-2026-34182/34183/42764/45445/18798/63072/63076), and Low issues including
CVE-2026-42770 (DH parameter validation) and CVE-2026-34180 (ASN.1 parsing).
Their 3.5 affected ranges end at 3.5.7 or 3.5.8 respectively. The current indexer
does not implement PKCS7/CMS/QUIC/CMP services; TLS/DH/certificate paths need exposure
review. Psycopg's 3.5.8 already contains those earlier fixes but retains the September
issues. This is not a full native-package CVE audit.

Current fixed Stage C connection is loopback with `sslmode=disable`, synthetic input,
network none and no external peer. This limits reachable TLS paths; it does not
remove native bytes, eliminate non-network parsing/crypto exposure, or establish
future hosted safety. Future hosted TLS/certificate verification changes exposure.
The owner's rejection of unresolved vulnerable image contents remains binding.
No exception is proposed under D08. Prefer replacement over exceptions.

## 2. Patched Astral runtime candidates — metadata only

All candidates below are standard-GIL baseline `x86_64-unknown-linux-gnu`, not musl,
CP314t or x86_64_v2/v3. All use `install_only_stripped.tar.gz`. Hashes are published
GitHub asset SHA-256 values, **not downloaded-byte verification**.

| Fixed Astral release | Exact artifact                                                                      | Published SHA-256                                                      | Size           |
| -------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------- |
| 20260929             | `cpython-3.14.7+20260929-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`     | `da5357f47b1d9c8d4c439004d463d893ef688a44c27438a62b47073d26d1377e`     | 36,262,931     |
| 20261001             | `cpython-3.14.8+20261001-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`     | `b373a4a4e4e70fc05f368c9b53d7738bf37637682b650d96c742805d2da26c32`     | 36,292,523     |
| 20261020             | `cpython-3.14.8+20261020-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`     | `b88a4ac994ac55c35a03a3672103618d5c5d5bf342db7b2093b8d328b6516b42`     | 36,606,645     |
| **20261021**         | **`cpython-3.14.9+20261021-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`** | **`561e91c1cadf30e84aec94d1917384ae3267e5f3e6e135e51fd1578bb19f4064`** | **36,657,566** |

Official immutable release metadata: [20260929](https://github.com/astral-sh/python-build-standalone/releases/tag/20260929),
[20261001](https://github.com/astral-sh/python-build-standalone/releases/tag/20261001),
[20261020](https://github.com/astral-sh/python-build-standalone/releases/tag/20261020),
[20261021](https://github.com/astral-sh/python-build-standalone/releases/tag/20261021).
The API latest endpoint resolved to 20261021; selection above is pinned to that
immutable release, not a mutable latest URL. The releases-list endpoint returned
an empty list and 20261022 returned 404; neither substitutes for positive asset
metadata. No unseen later artifact is claimed.

September 29 updates OpenSSL to 3.5.9 but retains Python 3.14.7. October 1 brings
3.14.8's Python security fixes. Later metadata improves Expat, bundled pip and
notices. Pinned source metadata gives:

| Release             | OpenSSL | Expat | pip    | zlib / zlib-ng / zstd |
| ------------------- | ------- | ----- | ------ | --------------------- |
| 20260929 / 20261001 | 3.5.9   | 2.8.5 | 26.2.1 | 1.3.2 / 2.2.4 / 1.5.7 |
| 20261020 / 20261021 | 3.5.9   | 2.9.0 | 26.2.2 | 1.3.2 / 2.2.4 / 1.5.7 |

The recommended 20261021 release commit is
`0c5e581b54a4736cdbbe68bdd6d7e571a1dca11e`; its
[pinned native-source metadata](https://raw.githubusercontent.com/astral-sh/python-build-standalone/0c5e581b54a4736cdbbe68bdd6d7e571a1dca11e/pythonbuild/downloads.json)
was parsed as data, never executed. Component build pins are not complete evidence
of the final linked/archive inventory. October 20 notes contain contradictory pip
wording (23.2.2 versus its explicit 26.2.2 update); source metadata says 26.2.2.
Future acquired bytes must resolve that discrepancy.

[Python 3.14.9](https://www.python.org/downloads/release/python-3149/) was released
October 21 with an updated pip/certificate trust bundle. Thus 3.14.8/20261001 is a
useful compatibility candidate, but **3.14.9/20261021 is preferred** for new approval.
No pip/uv upgrade instructions on that page were executed.

Exact proposed acquisition URL:

`https://github.com/astral-sh/python-build-standalone/releases/download/20261021/cpython-3.14.9%2B20261021-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz`

Its release `SHA256SUMS` has published SHA-256
`d91e341c028ad88a0c59fbeaa1ca866f07e8e114e96275c0b5e42728cf64a185`.
If full native notice/PYTHON.json evidence cannot be recovered from install-only,
the same release's standard-GIL `pgo+lto-full.tar.zst` is a **separate proposed audit
artifact**, 114,487,355 bytes, published SHA-256
`92f6abbce0283ed317873615396b5c43ccdcdf13ae9c7d68c9a07651df527528`.
It is not approved for download or wholesale inclusion in the image.

[Astral runtime requirements](https://docs.astral.sh/python-build-standalone/running/)
state a usual glibc floor of 2.17 for this target. Bookworm's expected 2.36 is
plausible, but candidate ELF symbol requirements, RPATH, native imports and base
library availability still need acquired-byte/image verification. No replacement
was downloaded, extracted or executed. Default archive layout is `python/`;
exact notices/link safety must be inspected again after approval.

## 3. Dependency compatibility versus project/identity compatibility

Static METADATA checks on **all 25 already acquired wheels** pass their
Requires-Python constraints for **both 3.14.8 and 3.14.9**. Active marker projection
was checked without resolving/installing anything. The standard-GIL ABI stays
CP314; CP38/CP310 ABI3 and pure-Python wheels remain candidates. Native extensions
and tokenizer behavior must still run under the chosen runtime in a later approved
environment. Matching tags are not runtime proof.

The project itself is pinned to `requires-python ==3.14.5`, with `.python-version`
3.14.5 and lock metadata matching that environment. Both replacement versions fail
that exact project constraint. The image entry, connection authorization, runtime
plan and artifact generator also explicitly require 3.14.5. Replacing only a tarball
would fail closed and would not establish an approved environment.

**Material identity blocker:** `chunking.py` includes `platform.python_version()` in
both `parser_fingerprint()` and `preprocessing_fingerprint()`. The latter feeds
`embedding_space()` and the shared embedding-space digest. Parser identity feeds
document revisions; preprocessing feeds context-group/input hashes and release
membership commitments. A patch-version change therefore derives different
revision/group/input/embedding/release identities even with unchanged source facts.
Chunk content hashes could remain equal if text is identical; not every hash must
change. Version-specific citation UUIDs also follow revisions/fingerprints.

Consequently, a 3.14.8- or 3.14.9-only test image can technically coexist with the
unchanged host development environment, **but cannot run the current full indexer
and truthfully retain the approved derived fingerprint**
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
There is no approved hash-preserving image-only shortcut. Do not spoof Python's
version, monkeypatch fingerprints, strip patch versions from the formula, overwrite
fixtures or label persistence of precomputed evidence as full indexing verification.

Before implementation, owner must choose a reviewed runtime/identity migration
policy, or authorize separate synthetic test-space evidence while acknowledging
that it does not prove the existing production fingerprint end-to-end. Existing
accepted hashes/evidence remain unchanged in either case. Keeping development on
3.14.5 does not solve runtime hash divergence or its own security maintenance need.
No such migration/exception is authorized by this assessment.

## 4. Plain Psycopg 3.3.6 feasibility

The acquired `psycopg-3.3.6-py3-none-any.whl` already contains the pure-Python ctypes
implementation. It needs system libpq, not a compiler or a new Python driver.
The pinned [3.3.6 installation source](https://raw.githubusercontent.com/psycopg/psycopg/3.3.6/docs/basic/install.rst)
and installed source expose the same connection/cursor, bound parameters, Jsonb,
UUID, row factory, transaction and SQLSTATE exception interfaces. The adapter uses
these shared APIs; vector text with a fixed cast remains application validation.
Its explicit source synchronization, evidence transactions, rollback and uncertain
COMMIT handling do not require a binary-only feature.

Python 3.14 is supported by 3.3.6 metadata. No claim of actual 3.14.8/9 import,
ctypes loading or database execution is made. Pure Python has greater adaptation/
ctypes overhead than native speedups; no performance multiplier was measured. It
is a reasonable small offline-indexer choice, subject to later time-budget testing.
Standard libpq/TLS remains compatible in principle with later hosted PostgreSQL;
CA/hostname validation, provider connection mode and credentials need separate
hosted authorization. No hosted access was tested.

Proposed dependency change, **not performed**: root dependency
`psycopg[binary]==3.3.6` → `psycopg==3.3.6`; remove only the binary package/extra edges
from a separately reviewed regenerated lock. With unchanged other constraints, the
Linux runtime set would be **24** and the global lock approximately **38** rather
than 39; verify actual resolution and reject unrelated changes. Conditional Windows
tzdata remains required. A Python-range/runtime policy change could affect lock
metadata separately and must not cause unapproved upgrades. Do not sync/uninstall
host binaries without also resolving that host's libpq availability and permission.

To eliminate the wheel's OpenSSL, a fresh image input allowlist must omit the binary
wheel, `psycopg_binary`, its `.libs`/dist-info and installer caches **before COPY**.
Do not copy the old 25-wheel directory then delete it in a later layer. An environment
variable selecting Python does not remove vulnerable bytes. Require future package/
layer inventory and `psycopg.pq.__impl__ == 'python'` evidence. The fixed library name
is `pq`; ctypes discovery may use system ldconfig. Verify trusted loader/cache paths,
file permissions and actual loaded libpq path; no caller-controlled library path,
SQL, role or identifier is introduced. Dynamic-loading behavior needs real-image
checks. Do not infer libpq's TLS library from Python's SSL version.

## 5. Exact base libpq/OpenSSL status — unresolved

The exact [published image metadata](https://hub.docker.com/layers/pgvector/pgvector/0.8.7-pg17-bookworm/images/sha256-cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3)
confirms Linux/amd64, PostgreSQL `17.11-1.pgdg12+2` and manifest
`sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`.
It does **not** establish the installed libpq5/libssl3 package versions.
The [pgvector v0.8.7 Dockerfile](https://raw.githubusercontent.com/pgvector/pgvector/v0.8.7/Dockerfile)
extends Postgres Bookworm. PostgreSQL client packaging makes system libpq likely,
but actual paths, library version and exported symbols remain unverified. The server
version does not fix the independently packaged libpq client version.

Expected chain: `libpq.so.5` → `libssl.so.3` / `libcrypto.so.3`, provided by PGDG/
Debian libpq5 and Bookworm libssl3, plus libc, Kerberos/LDAP/etc as built. This is an
**expected chain**, not measured DT_NEEDED for this image. Bookworm's repository
[libpq5 metadata](https://packages.debian.org/bookworm/amd64/libpq5) is an example
from PostgreSQL 15, not proof that this PGDG 17 image contains that package revision.

Debian backports change security status without changing upstream version numbers.
For example [DSA-6531-1](https://lists.debian.org/debian-security-announce/2026/msg00444.html)
fixes Trixie with `3.5.7-1~deb13u3`; an upstream-only 3.5.9 comparison would misclassify
it. Conversely the current [Bookworm tracker](https://security-tracker.debian.org/tracker/source-package/openssl)
still lists relevant open issues, and [CVE-2026-35189](https://security-tracker.debian.org/tracker/CVE-2026-35189)
marks `3.0.22-1~deb12u1` vulnerable. No safe Bookworm revision is inferred. PGDG's
PostgreSQL packaging does not automatically patch Debian OpenSSL.

**Plain Psycopg does not itself establish remediation.** The exact installed
revision, changelog/backport and full dependency closure must be checked. If this
base has affected libraries, stop for separate patched-package/base/rootfs approval;
no unbounded apt upgrade, base substitution, distro mixing or new digest is approved.
An overlay update may leave old bytes in distributed lower layers: verify both final
filesystem and delivered layers before claiming complete removal. System OpenSSL
updates also cannot patch statically bundled Python OpenSSL.

## 6. Eleven system-library requirements

The following version-need information was read from `.gnu.version_r` of the **old
acquired** runtime/wheels without executing them. It refines C1's overall GLIBC check.
Requesters and exact per-object requirements are in the temporary
`/private/tmp/digital-twin-m1-07-d84-assessment-20261022/system-library-requirements.json`;
C1's retained catalog identifies every requesting object/hash. Candidate runtimes
and the system libpq add/alter requirements and must be inspected later.

| Required SONAME        | Observed requesting objects (representative where many)                                | Highest required version node / constraint            | Expected provider; current authority and remaining check                                                |
| ---------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `ld-linux-x86-64.so.2` | libpython, hf-xet, pydantic-core, tokenizers; binary com_err/SELinux                   | `GLIBC_2.3`; also validate executable PT_INTERP       | libc6; C1 requirements proven, exact loader path/provider/backport revision unverified                  |
| `libc.so.6`            | All 30 recorded ELF objects                                                            | `GLIBC_2.17`                                          | libc6 / glibc 2.36 expected; verify every version definition and installed security revision            |
| `libdl.so.2`           | Python/libpython/Tcl, hf-xet, pydantic-core, tokenizers, binary crypto/GSS/SASL/etc    | `GLIBC_2.3.3`                                         | libc6 compatibility DSO; verify file/symlink plus glibc package backports                               |
| `libgcc_s.so.1`        | hf-xet, pydantic-core, tokenizers                                                      | `GCC_4.2.0`                                           | libgcc-s1; provider/symbols/security revision unverified                                                |
| `libm.so.6`            | Python/libpython/Tcl, hf-xet, tokenizers, binary libpq                                 | `GLIBC_2.2.5`                                         | libc6; verify provider and package revision                                                             |
| `libpthread.so.0`      | Python/Tcl/dbm/tkinter, four non-Psycopg wheel extensions and binary subset (19 total) | `GLIBC_2.12`                                          | libc6 compatibility DSO; glibc merging does not excuse absent compatibility files                       |
| `libresolv.so.2`       | Seven binary Kerberos/LDAP/SASL libraries                                              | `GLIBC_2.2.5`                                         | libc6; these old wheel requesters disappear under A, but system libpq dependencies may still require it |
| `librt.so.1`           | Python/libpython, hf-xet, pydantic-core, tokenizers                                    | `GLIBC_2.2.5`                                         | libc6 compatibility DSO; verify presence/version definitions and package security revision              |
| `libstdc++.so.6`       | `tokenizers/tokenizers.abi3.so`                                                        | `GLIBCXX_3.4`, `CXXABI_1.3`                           | libstdc++6; expected GCC 12 family, exact installed ABI/backports not established                       |
| `libutil.so.1`         | Python executable and libpython                                                        | `GLIBC_2.2.5`                                         | libc6 compatibility DSO; verify paths/symbols and glibc revision                                        |
| `libz.so.1`            | Binary libcrypto/libssl                                                                | Unversioned dependency; no GNU version floor recorded | zlib1g; old requesters removed under A, system chain still requires review                              |

For every row, Debian package identity/security updates may include backports; none
has an independently verified installed revision in the exact cached image. Upstream
SONAME/symbol sufficiency alone is not a security assessment. Provider GNU version
definitions, RPATH/RUNPATH, architecture, symlink resolution, actual loader search and
new libpq/SSL transitive libraries are separate checks. No `ldd` or acquired binary
was run. Static existing artifacts prove requirements, not base availability.

## 7. Proposed read-only H5 base-image authorization

Smallest next evidence operation: **fresh private expiring read-only scope
`M1-07-base-image-static-inspection`**, explicitly limited to the one immutable
cached image above. This is a proposal; no authorization file was issued. Do not reuse
M1-06/M1-07 execution authorizations or weaken their existing schemas to accept it.
Authorize bounded manual commands or a separately reviewed fixed inspection helper;
this scope is not currently an executable harness mode.

Permitted operations, after local Desktop/desktop-linux endpoint/daemon identity
attestation, are only filtered cached-image inspect and image save. Proposed command
shapes, **not executed**:

```sh
docker --context desktop-linux image inspect --format '{{json .Id}} {{json .RepoDigests}} {{json .Architecture}} {{json .Os}} {{json .RootFS.Layers}}' pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3
docker --context desktop-linux image save --output /private/tmp/APPROVED-PRIVATE-DIRECTORY/base-image.tar pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3
```

Require local unix endpoint, no remote context, exact Linux/amd64 manifest/image
identity and layer list, at most one-hour TTL and fixed output with a reviewed disk
bound. Image ID, manifest digest and multiarch index digest are distinct identities;
verify relationships rather than equating them. Stop on cache miss/mismatch; **no
pull, build, run, create, exec, container/volume inspection or unrelated image access**.
Never read Docker credential configuration. No service/DB credential is needed.

Statically inspect the saved layers with path/link checks and correct whiteout/
symlink resolution, without general extraction or file execution. Read only image
package inventory, shlibs/symbols, relevant ELF/loader/configuration and notices:
`/var/lib/dpkg/status`, package lists, `/usr/share/doc/*/copyright`/changelogs,
libpq/SSL/eleven-provider paths and loader cache configuration. Hash actual files;
map each to installed package/version/origin; check Debian/PGDG changelogs and
advisories. Inspect psql's linkage without executing it. Source Dockerfiles and
repository package listings cannot replace this image evidence. Preserve concise
nonsecret findings; the large local export need not enter Git. Cleanup concerns only
the approved local export directory, never Docker resources or cached images.

If static inspection is inconclusive, report the gap; do not escalate to execution
under read-only permission. Import/loading checks belong to later authorized runtime
verification, and database behavior belongs to Stage C.

## 8. Licenses, notices and reproducible collection

This is a completeness assessment, not a redistribution-compliance claim. Existing
D84 catalog/archives and all hashes remain historical and unchanged.

| Component set                    | Obligations/evidence and exact next source                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Astral CPython/native runtime    | Preserve Python's historical/PSF notices and actual native-component notices; OpenSSL Apache-2.0, Expat/libffi MIT, compression/Tcl/libedit/ncurses/etc each retain their own terms. Resolve exact linked versions from approved candidate bytes/PYTHON.json. October 20 reports corrected zlib-ng/zstd notices, but actual archive completeness remains unverified. Build scripts' MPL is distinct from distributed components. |
| Psycopg 3.3.6                    | LGPL-3.0-only, [pinned license](https://raw.githubusercontent.com/psycopg/psycopg/3.3.6/LICENSE.txt). Preserve license/copyright/source and modification information, and applicable user replacement/relinking rights for the delivered form; plain Python simplifies native bundling but does not remove LGPL obligations. No proprietary-library restriction is invented.                                                     |
| Retained historical binary wheel | Existing top-level LGPL file is insufficient for bundled libpq, SSL, Kerberos, LDAP/SASL, crypt, SELinux, PCRE/etc. Audit exact upstream/package sources and notices if redistributed. Under A do not put this wheel or its contents in any final layer; retain D84 evidence outside image.                                                                                                                                      |
| 12 MIT project distributions     | annotated-types, anyio, filelock, h11, markdown-it-py, mdurl, pydantic, pydantic-core, pyyaml, ruamel-yaml, truststore, typing-inspection: retain actual notices. Native/Rust vendored components may have additional requirements.                                                                                                                                                                                              |
| Five BSD-3-Clause distributions  | click, fsspec, httpcore2, httpx2, idna: retain copyright/conditions/disclaimer.                                                                                                                                                                                                                                                                                                                                                  |
| Apache project distributions     | hf-xet, huggingface-hub, tokenizers: retain licenses and applicable NOTICE/attribution. Tokenizers wheel lacks a license member; [exact v0.23.3 source license](https://github.com/huggingface/tokenizers/blob/v0.23.3/LICENSE) exists, but matching Rust/vendor notice collection is still needed.                                                                                                                              |
| Remaining Python distributions   | packaging Apache-2.0 OR BSD-2-Clause, typing-extensions PSF-2.0, tqdm MPL-2.0 AND MIT, plus the two LGPL Psycopg distributions in the historical 25: preserve chosen/applicable terms and corresponding source obligations.                                                                                                                                                                                                      |
| PostgreSQL/libpq and pgvector    | [PostgreSQL license](https://www.postgresql.org/about/licence/) and [v0.8.7 pgvector license](https://raw.githubusercontent.com/pgvector/pgvector/v0.8.7/LICENSE); retain exact notices. PGDG/Debian package copyright files determine other installed contents.                                                                                                                                                                 |
| Base OS/runtime libraries        | Inventory all installed packages, not only eleven SONAME providers. glibc LGPL, libstdc++ GPL with runtime exception, zlib terms and other bundled executables' licenses need their actual notices and applicable source/exception records. Base Dockerfile license alone does not cover its payload.                                                                                                                            |

Proposed reproducible collection: after exact artifact/inspection approval, enumerate
all distributed files/packages; copy actual archive/wheel/package license and NOTICE
members into a deterministic component/version/source/hash map; acquire missing
notices/source only from approved exact upstream tags or signed distribution sources;
retain required source/offer/replacement materials for the chosen distribution method;
verify every native/vendored component has coverage. Hash and sort the notice bundle
and include it in the reviewed build inputs. Review actual layers and final filesystem
for both notice completeness and accidentally retained rejected binaries. Do not
replace license texts with an SPDX identifier or claim source-reference URLs alone
satisfy all obligations. No notices, source closure or extra full archive was acquired
as a replacement artifact in this assessment.

## 9. Remediation comparison and recommendation

| Dimension                     | A: patched Python + plain Psycopg/system libpq                                                   | B: patched Python + existing binary/exception                             | C: patched Python + `psycopg[c]==3.3.6` built against patched system libraries                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Security                      | Removes wheel-private old SSL if all binary inputs excluded; base chain must be proven patched   | Retains affected 3.5.8; conflicts with owner decision; not recommended    | Can avoid bundled old SSL but shares A's system-library gate                                          |
| Dependency/toolchain          | 24 Linux wheels, ctypes/system libpq; no compiler                                                | Existing 25 wheels; requires rejected exception and future wheel patching | Official supported method; new compiler/headers/C-extension build inputs, unnecessary complexity here |
| Native compatibility          | Loader/symbol/SSL coexistence checks required                                                    | Existing wheel ABI known statically; patched runtime still untested       | Same system linkage plus reproducible build verification                                              |
| Performance                   | More Python overhead; measure bounded indexer runtime                                            | Native speedups                                                           | Native speedups; no demonstrated M1-07 need                                                           |
| Reliability / reproducibility | Standard client path, exact wheel/runtime/system revisions required                              | Reproducible bytes but not acceptable security                            | Reproducible only after pinning full toolchain; not currently established                             |
| Licensing                     | Fewer private libraries; system/runtime notice bundle still required                             | Most bundled-library notice burden                                        | LGPL plus build/source materials; shared native obligations                                           |
| Hosted compatibility          | Standard libpq; later TLS verification/hosted approval needed                                    | Standard libpq but retained security issue                                | Standard libpq; same later TLS requirements                                                           |
| Contract impact               | Python patch still changes derived identities; explicit decision required                        | Same Python/identity issue                                                | Same Python/identity issue                                                                            |
| Permissions                   | Runtime/hash decision, base inspection, exact artifact/dependency changes, later build/execution | New exception owner has rejected                                          | New build dependencies/compiler/native-build approval in addition to A gates                          |

**Recommend A only.** C is supported by Psycopg, but fails the desired simplicity;
no additional source-build toolchain is justified. There is no currently verified,
approved simpler C that magically patches the existing system libraries. If A's
base is affected, assess a separately approved, security-patched prebuilt PostgreSQL/
pgvector base or clean rootfs/package set with exact hashes; do not assume such a
same-version artifact exists, mix distro libraries or silently broaden this task.
No option is currently proven to satisfy all security plus unchanged-hash constraints.

## 10. Exact affected files/artifacts and next bounded approval

**No implementation changed now.** A later approved remediation would need review of:

- Runtime archive, checksum record, native/notice inventory, assembled runtime hash;
  proposed 20261021 artifact above replaces 20260510 only in new build inputs.
  Keep both historical acquisition catalogs and old cache evidence unchanged.
- `services/knowledge/pyproject.toml` and `uv.lock`: plain Psycopg and explicit approved
  runtime policy. `.python-version` may remain 3.14.5 only if that host/image split is
  deliberately supported; do not claim the current exact project pin accepts it.
- `stage-c.Dockerfile`, `.dockerignore`, `stage-c-entry.py`, `stage-c-runtime.json`,
  `stage_c_readiness.py`, `database_connection.py`, current/new artifact catalogs and
  related readiness tests: explicit version/ABI/implementation identity, approved
  native chain, notice coverage and 24-wheel allowlist; no generic override.
- `publication_harness.py` integrity/handoff definitions and associated tests:
  rebind actual artifacts/implementation/image and preserve ownership/network gates.
  Newly generated manifests and expected identities need explicit policy approval;
  do not edit hash functions, historical SQL cases or approved fixtures to hide drift.
- Indexing setup, plan and verification documentation; source/content, SQL migrations,
  database privileges and publisher membership implementation require no broadening.

**Smallest next approval:** the read-only H5 cached-base inspection in Section 7,
plus an explicit owner runtime/identity policy decision. This should precede driver
removal or runtime acquisition because it determines whether A can meet the security
and contract requirements. Metadata-only runtime preference is 3.14.9/20261021;
its download/version adoption is still pending separate exact-artifact approval.
No new dependency or compiler is needed to obtain the missing base evidence.

After those decisions, authorize bounded offline dependency/runtime-guard/manifest
changes and exact runtime/notice acquisition, with no unrelated resolution or host
environment replacement. Stop for any unfixed base library, unexpected package,
missing notice/ABI, hash mismatch or unapproved identity change. Then separately
approve reproducible input assembly/Dockerfile and image build/inspection. Actual
image ID/digest and package contents are post-build evidence, not available now.

## 11. Remaining operational verification

Credential handoff, derived-image receipt/authorization support, bounded non-root
exec and cleanup integration are still missing as described by D83/D84. Retain root
0440 controls, runner 0600 SCRAM pgpass, no admin/data-directory access, network none,
no host ports/privilege/socket mounts, exact owned-resource cleanup and independent
attestation. Durable publisher journals/checked revocation remain unchanged; later
restricted phases must prove membership absence. Abrupt termination needs durable
recovery and fresh cleanup-only authorization where active permission cannot recover.
Artifact replacement does not complete those operations.

Later tests must verify pure implementation and actual loaded library identity,
Python/24-wheel imports, JSONB/UUID/vector float32 round-trip, bounded performance,
readiness/rollback/ambiguous-COMMIT behavior, revocation and previous-ready preservation,
real FORCE RLS/SQL cases and two independent disposable builds. Runtime-dependent
synthetic identities must follow the separately accepted policy; unchanged old fixtures
are historical evidence. Real PostgreSQL execution needs fresh H5 authorization.
Hosted TLS/Supabase and Stage D Voyage/privacy/cost/real publication remain closed.

## 12. Assessment verification and Git state

Only lightweight metadata/static and documentation checks were used. All 25 wheel
Requires-Python checks were evaluated for each candidate (50 checks); installed
3.3.6 source was read without invoking a different implementation or connecting.
ELF version-need tables were parsed from old archives; no replacement ELF bytes exist
locally from this assessment. Documentation formatting, exact preservation/catalog
checks and `git diff --check` results are recorded below. No full application suites
were rerun, as no implementation changed. D84's 1,021/68/479 results remain historical,
not fresh evidence for a patched runtime.

Lightweight results: current artifact generator/catalog equality passed; all **57
bound operational paths** remain unchanged; current derived embedding fingerprint
matches the approved value; all prior files except three documentation additions
are byte-identical (**335 files unchanged**). Removing only D85 plan additions and
new report/guide prefixes restores exact starting hashes, including D08 and D78–D84.
Configured Prettier and `git diff --check` passed. The plan's configured formatting
ignore and pre-existing whole-file differences remain unchanged; no broad reformat.
Dependency locks, the three migrations, C1 artifact catalog and acquired bytes were
not replaced. No application/test source changed and no full suites were rerun.

Git: branch `main`, HEAD `b10cda31b1272d3ffeef57ba988fdc7c69fdeac9`.
**44 pending paths: seven modified tracked and 37 untracked; nothing staged.**
This assessment changes only IMPLEMENTATION_PLAN.md, docs/indexing-setup.md and
docs/verification/M1-07-stage-c1.md, and adds this report. All remaining pending work
predates this assessment.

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

D08 retains its five development-only findings and reassessment deadline
**November 19, 2026 or M1-17, whichever occurs first**. M1-07 stays In progress.
Stop after this assessment; no dependency change or replacement acquisition follows
without separate owner approval.
