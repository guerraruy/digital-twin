# M1-07 — Cached base inspection and runtime identity review (D86)

October 22, 2026. **Read-only cached-base inspection and offline identity analysis
completed. M1-07 remains In progress.** Owner accepts D85 and explicitly authorizes
local context/daemon/image metadata plus static export inspection, identity analysis
and documentation. No runtime/dependency/fingerprint replacement, image construction,
container/volume/network creation, PostgreSQL/SQL, provider or publication operation.
Historical D84/D85 acquisition/assessment evidence is preserved unchanged.

**Findings:** the exact cached base contains system libpq **18.6** and OpenSSL
**3.0.22-1~deb12u1**, which Debian marks affected by relevant advisories. All eleven
previously unresolved SONAMEs exist and support the reviewed old artifacts' versioned
symbol requirements, but the base is **not security-cleared for a derived image**.
Prefer coordinated CPython **3.14.9** adoption with an explicit new derived identity
baseline, plain Psycopg **3.3.6**, and a separately verified patched system-library/
base strategy. No new fingerprint was defined or approved here.

## 1. Authorization, preflight and exact image evidence

Reviewed AGENTS, specification ingestion/storage/versioning requirements, plan,
D85/C1/runtime/C0 reports, indexing guide, both artifact catalogs, normalization,
chunking/revision/release/fingerprint and persistence code, M0-10/M1-04/M1-05/M1-06
acceptance evidence and existing guarded process/ownership/authorization code.
Existing approved tools suffice: pinned Docker CLI for the explicitly authorized
read operations, Python stdlib static TAR/ELF/package inspection, Git/rg and official
Debian/GNU metadata. No new Skill, tool, package, account or installer was activated.
The current owner instruction is the authority; no previous execution authorization
was reused and no database execution authorization or credential file was issued.

Before daemon contact, rejected inherited Docker/Compose/database target overrides,
verified approved executable metadata through the existing `Process` helper and
confirmed over **147 GiB** available locally (required at least 4 GiB). Used a fresh
mode-0700 directory `/private/tmp/digital-twin-m1-07-d85-followup-20261022`.

| Observation                   | Actual verified value                                                                                                       |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Context                       | `desktop-linux`                                                                                                             |
| Endpoint                      | `unix:///Users/ruyguerra/.docker/run/docker.sock`                                                                           |
| Daemon                        | `a83a090f-8b22-490a-b924-ee2942685ca5`, Docker Desktop, Linux x86_64; matches historical approved daemon                    |
| Cached reference              | `pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`                                 |
| Platform                      | `linux/amd64`                                                                                                               |
| CLI-reported image ID         | `sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3`                                                   |
| Exported OCI manifest         | Same approved `cd4ccf…85b3` digest; content bytes independently verified                                                    |
| Exported configuration digest | `sha256:151aa1c2e849e7828ed8aef2183ae15f692cbe887d2f28921d8b44b26e154d7e`                                                   |
| Reported image size           | 636,900,560 bytes                                                                                                           |
| Local saved archive           | 160,586,240 bytes; SHA-256 `62007023cab2d24f2644ed50c286b52d8466cb04c634202ebc4149d97101b015`                               |
| Static reconstruction         | 16 layers, verified compressed blob digests and uncompressed diff IDs; three whiteout entries, 10,325 final overlay entries |
| Selected static evidence      | 94 allowlisted paths, 144 installed package records; content-addressed non-executable local objects                         |

The OCI configuration digest and manifest digest are distinct; both are recorded
rather than assumed interchangeable. The CLI's reported ID is retained as observed.
Only fixed context metadata, filtered daemon info, filtered inspection of this image
and saving this cached reference were invoked. No registry operation/pull, Docker
Desktop startup, container/volume/network inspection or resource mutation occurred.
The export completed within the 60-second bound and stayed below its 1-GiB limit.
Read-only postflight rechecked the same endpoint, daemon, image identity/platform/
RepoDigests/layer metadata and found them unchanged. No Docker cleanup operation
was needed or invoked.

The saved image was not imported, loaded or executed. Static reconstruction handled
layer order, whiteouts, directory replacement and image-root symlinks without
creating those paths on the host. Selected contents were stored by SHA-256 as mode
0600 data, not extracted executable trees. No application credentials, DB contents
or host secrets were read. Raw export/metadata/scripts remain outside Git; concise
identities and findings are retained here.

Two analysis-tool corrections are retained transparently: an initial overbroad
library selector hit the existing 64-MiB per-object limit on unrelated
`libLLVM.so.19.1` (129,271,672 bytes); selection was narrowed to the requested
libraries/dependency closure without raising that limit. A first per-DSO symbol
check treated glibc compatibility stubs as self-contained; it was corrected to check
actual transitive libc providers, as described below. Neither was a database test,
image execution, isolation mismatch or reason to weaken a runtime guard.

## 2. Actual package and library findings

Debian identity is **GNU/Linux 12 (bookworm), `/etc/debian_version` 12.15**.
Installed package records, package file lists and actual ELF contents were read
from the verified merged image filesystem, not inferred from a repository tag.

| Package                                 | Installed version / source                         |
| --------------------------------------- | -------------------------------------------------- |
| `postgresql-17`, `postgresql-client-17` | `17.11-1.pgdg12+2` / postgresql-17                 |
| `libpq5`                                | **`18.6-1.pgdg12+2`**, source postgresql-18, amd64 |
| `libssl3`, `openssl`                    | **`3.0.22-1~deb12u1`**, source openssl, amd64      |
| `libc6`                                 | `2.36-9+deb12u14`, source glibc                    |
| `libgcc-s1`, `libstdc++6`               | `12.2.0-14+deb12u1`, source gcc-12                 |
| `zlib1g`                                | `1:1.2.13.dfsg-1`, source zlib                     |

Package file lists confirm libpq5 owns `/usr/lib/x86_64-linux-gnu/libpq.so.5.18`
and libssl3 owns the actual crypto library. The server/client package version does
not determine the independently packaged libpq version. No `postgres --version`,
`psql`, `openssl version`, PQlibVersion or PostgreSQL connection was executed.
Package/ELF evidence is not a freshly queried server/extension activation result.

| Actual library                                                   | ELF SONAME and linkage                                                                                              | Verified SHA-256                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `/usr/lib/x86_64-linux-gnu/libpq.so.5.18` (`libpq.so.5` symlink) | `libpq.so.5` → `libssl.so.3`, `libcrypto.so.3`, `libgssapi_krb5.so.2`, `libm.so.6`, `libldap-2.5.so.0`, `libc.so.6` | `9d4cc38691c249a7a32017a03bfafeee93b3a67759df8a7e55c09470085302b1` |
| `/usr/lib/x86_64-linux-gnu/libssl.so.3`                          | `libssl.so.3` → `libcrypto.so.3`, `libc.so.6`                                                                       | `df53c8f504722cacd8035111fdaed5151ce17b79fd380efcf28b3b4a1ca70cd5` |
| `/usr/lib/x86_64-linux-gnu/libcrypto.so.3`                       | `libcrypto.so.3` → `libc.so.6`; bytes contain `OpenSSL 3.0.22 25 Aug 2026`                                          | `76dd3d93e5ee48950a92a58d59b94de8143847f91a80d9682c938767b991577d` |

All reviewed objects are ELF64 little-endian x86-64. Fourteen representative core
libpq exports needed by the driver path are present, including parameterized query,
connection, result and error APIs. The library's transitive SONAME graph has **25
nodes**, all represented in the selected static evidence, including the LDAP/GnuTLS,
Kerberos and crypto dependencies. No missing SONAME was found in that graph. This
is not proof that ctypes imports, loader search, TLS or SQL operations succeed.
No complete security audit of all 144 OS packages or all transitive libraries is
claimed.

## 3. CVEs and vendor backports: confirmed versus unresolved

The installed OpenSSL revision is exactly the Bookworm security revision listed
as affected in Debian's [source tracker](https://security-tracker.debian.org/tracker/source-package/openssl).
Specific [CVE-2026-35189](https://security-tracker.debian.org/tracker/CVE-2026-35189)
and [CVE-2026-84782](https://security-tracker.debian.org/tracker/CVE-2026-84782)
entries match that revision. This conclusion uses installed package bytes/version
plus official vendor status, not only an upstream version string.

| CVE                            | Official severity / disposition for reviewed OpenSSL | Exposure boundary                                                |
| ------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------- |
| CVE-2026-84782                 | High; affected Bookworm revision                     | DTLS path, not the fixed PostgreSQL TCP connection               |
| CVE-2026-35189                 | Low; affected Bookworm revision                      | Certificate-processing pressure; important for later TLS clients |
| CVE-2026-54872, CVE-2026-77696 | Low; Bookworm open                                   | Algorithm/key-dependent EC/SM2 timing paths                      |
| CVE-2026-75805                 | Low; Bookworm open                                   | CMP path, not used by current indexer                            |
| CVE-2026-75806                 | Low; Bookworm open                                   | DTLS path, not used by current indexer                           |

The [September advisory](https://openssl-library.org/news/secadv/20260929.txt)
requires upstream 3.0.23 for the affected 3.0 branch. QUIC-only 3.5 advisories and
the 4.0-only CVE-2026-84783 must not be assigned indiscriminately to 3.0.22.
[Distro backports matter](https://lists.debian.org/debian-security-announce/2026/msg00444.html):
Trixie's `3.5.7-1~deb13u3` is fixed despite its lower upstream number, but that is
not the installed Bookworm package and is not permission to mix distributions.
No installed backport clearing these six open findings was demonstrated. The image
omits the selected package changelogs, so no contrary local changelog evidence was
available; seven selected copyright files are present. Missing changelogs alone are
not the basis of the vulnerability conclusion.

Current intended Stage C is isolated loopback with TLS disabled; that narrows
reachable paths but does not remove affected native bytes or satisfy the owner's
no-unresolved-vulnerable-library image requirement. The old Python 3.14.5 runtime
and Psycopg binary have their separate D84/D85 bundled-SSL findings too. Plain
Psycopg alone therefore **does not remediate the exact base**. No security waiver,
D08 expansion or base approval was granted. PGDG libpq/PostgreSQL version and other
library security status require their own review before a replacement image is
cleared; SONAME compatibility is not a security clearance.

Safest alternatives, requiring separate approval: a fresh vendor-provided immutable
pgvector/PostgreSQL base with demonstrated patched native packages; or a reviewed
clean rebuilt base using signed/pinned patched vendor packages. If no safe Bookworm
revision is available, evaluate a separately approved supported distro/base change
and requalify it. No suitable replacement digest/package set is selected here.
Do not transplant Trixie libraries into Bookworm, perform unbounded apt upgrades or
claim an overlay update removes old bytes from distributed lower layers. Preserve
the accepted M1-06 base/evidence as history rather than modifying it silently.

## 4. Eleven SONAME compatibility conclusions

All paths below are present under `/usr/lib/x86_64-linux-gnu/` (loader also resolves
through `/usr/lib64/`). Package revisions are in Section 2. Static GNU version nodes
and exact imported symbol/version pairs from the **old acquired 30 ELF objects**
were checked against actual providers and their transitive scope: **758 distinct
library/symbol requirements** across the ten versioned cases matched. Zlib has an
unversioned dependency, so no version-node/API completeness claim is made for it.

| SONAME                 | Actual resolved file / provider    | Old requirement and static conclusion                                                          |
| ---------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ld-linux-x86-64.so.2` | same basename / libc6              | `GLIBC_2.3`, one referenced symbol matched; loader alias present                               |
| `libc.so.6`            | same basename / libc6              | up to `GLIBC_2.17`, 559 symbols matched                                                        |
| `libdl.so.2`           | same basename / libc6              | up to `GLIBC_2.3.3`, six symbols matched through libc compatibility scope                      |
| `libgcc_s.so.1`        | same basename / libgcc-s1          | up to `GCC_4.2.0`, 14 symbols matched                                                          |
| `libm.so.6`            | same basename / libc6              | `GLIBC_2.2.5`, 49 symbols matched                                                              |
| `libpthread.so.0`      | same basename / libc6              | up to `GLIBC_2.12`, 102 symbols matched through libc compatibility scope                       |
| `libresolv.so.2`       | same basename / libc6              | `GLIBC_2.2.5`, three symbols matched                                                           |
| `librt.so.1`           | same basename / libc6              | `GLIBC_2.2.5`, six symbols matched through provider scope                                      |
| `libstdc++.so.6`       | `libstdc++.so.6.0.30` / libstdc++6 | `GLIBCXX_3.4`, `CXXABI_1.3`, 15 symbols matched                                                |
| `libutil.so.1`         | same basename / libc6              | `GLIBC_2.2.5`, three symbols matched through libc compatibility scope                          |
| `libz.so.1`            | `libz.so.1.2.13` / zlib1g          | SONAME/architecture present; old requests have no GNU version floor; runtime/API check pending |

glibc 2.34+ [integrates several old libraries into libc](https://sourceware.org/pipermail/libc-announce/2021/000032.html)
while retaining compatibility DSOs/version nodes. A symbol such as sem_destroy can
be supplied by libc rather than exported from the libpthread stub itself. That
actual dependency/export relationship was checked, not merely inferred from the
maximum GLIBC string. Static files do not prove dynamic loading, search-order or
functional execution. No `ldd` was used. New 3.14.9 ELF bytes are unacquired, so their
requirements still need separate static and later execution checks. Replacement
base libraries must be rechecked even if all these old requirements passed.

## 5. Exact runtime-dependent identity graph

Let `J` be existing canonical JSON v1 (NFC/newline normalization, UTF-16 key ordering,
UTF-8 encoding) and `H_d(P) = SHA256(UTF8(J({domain:d,payload:P})))`.
No formula, domain or schema was changed for this assessment.

```mermaid
flowchart TD
  V[Actual Python patch version] --> P[parser-v1 fingerprint]
  V --> Q[preprocessing-v1 fingerprint]
  U[Unicode database and canonical serialization behavior] --> P
  U --> Q
  U --> N[Normalized content and canonical bytes]
  S[Approved source bytes and manifest] --> R[Raw source hash and stable source IDs]
  S --> N
  F[Parser files, schemas and eight package versions] --> P
  C[Chunker files and policy] --> Q
  N --> D[document-revision-v1]
  P --> D
  R --> D
  N --> T[Semantic units, bodies, chunk keys and citations]
  K[Pinned tokenizer identity] --> T
  T --> X[chunk-content-v1]
  Q --> G[context-group-v1]
  K --> G
  X --> G
  G --> I[embedding-input-v1]
  Q --> E[embedding-space-v1]
  K --> E
  D --> CD[Complete chunk descriptor]
  X --> CD
  G --> CD
  I --> CD
  CD --> CH[release-chunk-v1 descriptor hash]
  D --> M[Canonical corpus-manifest-v1]
  CH --> M
  E --> M
  G --> M
  M --> L[Release ID]
  D --> DB[New immutable document rows]
  CD --> DB
  E --> DB
  DB --> UUID[Assigned document and chunk UUIDs]
  UUID --> CIT[Version-specific citation references]
```

Code-level edges:

| Layer                  | Exact inputs and effect                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Raw/source             | `manifest.py`/`normalize.py`: raw SHA-256 is over source bytes; source ID/path/publication state comes only from canonical manifest. No Python version tag in raw hash.                                                                                                                                                                       |
| Normalization          | `normalize.py`, adapters/validation: canonical JSON uses unicodedata NFC and json behavior. CV contentHash hashes normalized factual document without its own hash; course contentHash hashes the normalized course document. No explicit patch-version field here. Actual semantic/serialization equivalence needs cross-runtime comparison. |
| Parser                 | `chunking.parser_fingerprint`: seven parser file hashes, four schema hashes, versions of pydantic/pydantic-core/markdown-it-py/ruamel.yaml/mdurl/annotated-types/typing-inspection/typing-extensions, canonical JSON version, actual `platform.python_version()` and Unicode version.                                                         |
| Document revision      | `chunker.build_artifact`: H(document-revision-v1, source ID/type/path/locale, normalized content hash, raw source hash, parser fingerprint). Patch-tag change alone changes revision.                                                                                                                                                         |
| Preprocessing          | `chunking.preprocessing_fingerprint`: policy, actual Python patch/Unicode versions and hashes of chunking.py/chunker.py/chunk_models.py/tokenizer.py. Patch-tag change alone changes this digest.                                                                                                                                             |
| Tokenizer/profile      | `tokenizer.py` fingerprints the fixed model/revision/bytes/package/version/settings; requested profile hashes fixed model/dimensions/document settings. Neither explicitly includes Python patch version. Their canonical payloads can remain identical.                                                                                      |
| Semantic chunk/content | Unit/group keys and fragment keys derive from source/section/module/part positions. chunk-content-v1 hashes content, attribution, evidence kind, section ID/title and citation; it excludes document revision and Python tag. Equal semantic output can retain these values.                                                                  |
| Context group          | context-group-v1 includes group key, preprocessing fingerprint, tokenizer fingerprint, ordered member keys/content hashes/content. It changes when preprocessing changes even if words/order do not.                                                                                                                                          |
| Embedding input        | embedding-input-v1 includes requested profile, tokenizer, context-group hash, chunk key, group position and content hash. It therefore changes with the group.                                                                                                                                                                                |
| Embedding space        | `embeddings.embedding_space` includes preprocessing and tokenizer fingerprints plus fixed model/modes/adapter/settings; embedding-space-v1 then hashes the complete space. It must change, not be hardcoded to the old value.                                                                                                                 |
| Release descriptor     | releases.py hashes the complete original chunk under release-chunk-v1; its document revision/group/input hashes change. Release includes selected revisions, chunk/group expectations, fingerprint, counts and publication policy under corpus-manifest-v1.                                                                                   |
| Persistence/citation   | documents unique(source_id, revision_key); chunks unique(document_id, chunk_key, embedding_fingerprint). New revisions create new rows and generated UUIDs. UUIDs are assigned by DB/in-memory adapter, not hashes or release inputs. Existing ready rows retain their UUIDs/vectors.                                                         |

Source IDs, raw bytes/hashes and source facts remain stable under a frozen source
snapshot. Normalized bytes/content hashes, semantic chunk content/keys/order/counts,
public URL anchors and JSON provenance pointers are **comparison targets**, not
assumed equal. Actual Unicode/tokenization/validation/serialization behavior can
differ independently of explicit tags. Even if all semantic targets match, parser,
revision, preprocessing, context/input, embedding and release identities change by
design. Complete chunk descriptors change while a narrower chunk content hash may
remain equal. Unrelated storage-driver dependency changes do not directly enter
these formulas: Psycopg is absent from parser's version whitelist and driver files
are absent from preprocessing's file whitelist. Catalog/build hashes still change.

Existing old identity remains historical:
`107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
A numeric 3.14.9 fingerprint is **not calculated here**: the approved new runtime
and its actual Unicode/package/contract inputs are not available for authorized
execution. Substituting only a version string on the old interpreter would not be
new-runtime evidence. No monkeypatch, old-value override or hash removal is proposed.

Stable course/CV anchors can remain the same if content/IDs are equal. Versioned
chunk citation UUIDs are newly assigned for new evidence; old citations must remain
bound to old retained evidence and current source approval. Do not promise the same
UUID for a new revision or confuse anchor stability with chunk-version identity.

## 6. Runtime strategy comparison

| Dimension                     | A — coordinated 3.14.9 rollover                                                                                        | B — keep 3.14.5 with patched build/libraries                                                                               | C — split preprocessing/database runtimes                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Security                      | Preferred maintained runtime; still requires patched base/system libpq and notice/security review                      | No approved patched 3.14.5 artifact; fixing SSL alone misses Python fixes; custom backports/toolchain maintenance required | Old preprocessing environment remains a security obligation; updating only DB process does not solve it                |
| Reproducibility               | Explicit exact runtime/artifacts/packages, deterministic new baseline                                                  | Same version string can hide different build/patch semantics; new provenance and equivalence evidence essential            | Current shared indexer recomputes hashes under its actual runtime, so full equivalence fails                           |
| Historical tests/fingerprints | Preserve old evidence; append new baseline and explicit old/new tests                                                  | Potentially retains tag-derived values but cannot assume semantic equality or mislabel patched bytes                       | Hardcoding old fingerprint is forbidden; precomputed payload persistence is not full indexer proof                     |
| Future vectors/releases       | New space/revisions/releases; no cross-space reuse or mixing                                                           | Defensible only with audited patched runtime; existing vulnerable base still needs replacement                             | Two producer contracts and handoff validation add complexity; cannot claim unchanged space when preparation recomputes |
| Contracts/schema              | Existing hash formulas and generic digest schemas can stay v1; runtime policy/expected baselines change explicitly     | Could require build identity extension; do not exploit incomplete build binding to force equivalence                       | New data-only persistence boundary would require explicit design/tests; not current full orchestration                 |
| Migration/rollback            | No production corpus exists; no production backfill needed; preserve historical fixtures and failed-preparation safety | Repeated backport provenance/maintenance burden; no approved simple route                                                  | Cross-runtime artifact rejection/revalidation and security ownership become permanent costs                            |
| Long-term cost                | Lowest of the secure approaches after initial rebaseline                                                               | Highest ongoing patch/equivalence burden                                                                                   | Higher than a consistent runtime without demonstrated benefit                                                          |

**Prefer A.** C cannot demonstrate full identity equivalence under the current
version-sensitive formulas. Existing validation rebuilds artifacts and rejects a
contradictory runtime identity. Merely feeding precomputed old chunks to a new DB
process would test a narrower boundary, not the authorized full indexer. B is not
currently a safe approved alternative: no patched same-version runtime is selected,
and the cached base is affected regardless of Python strategy. No silent exceptions.

## 7. Safe identity rollover proposal — not executed

1. Obtain explicit owner approval for coordinated 3.14.9 runtime adoption and a
   new derived identity baseline, keeping the old baseline historical. Select exact
   platform artifacts for both preprocessing/development and Linux indexing; the
   D85 Linux candidate is pinned, but any host runtime/native prerequisites need
   their own verified artifact/installation approval. No system Python/global upgrade.
2. Resolve the base/system-library gate through a separately approved patched
   base/package strategy. Keep the historical M1-06 image/runner path unchanged;
   new Stage C artifacts need new bindings and real security/permission verification.
3. Freeze canonical source/manifest bytes and approvals; capture source IDs, raw
   hashes, relevant code/schema hashes, runtime/Unicode/package versions and tokenizer
   identity. Do not edit CV/course/translation facts or publication decisions.
4. Retain old contracts/fixtures and M0-10/M1-04/M1-05/M1-06 reports verbatim. Record
   current 3.14.5 normalized/artifact baseline with original provenance, then run the
   **same** normalization/chunking logic twice in the approved isolated 3.14.9
   environment without provider/database access. Repeated new outputs must be exact.
5. Compare raw hashes and normalized full canonical bytes first. Then compare text,
   attribution, evidence categories, chunk keys/boundaries/order/counts, token counts,
   group membership, citation anchors and provenance pointers. Classify any difference
   as semantic/serialization/dependency drift versus deliberate version-tag rollover.
   Stop on unexplained factual, privacy, citation or grouping differences; do not
   rewrite expected facts to make tests pass.
6. Record a keyed old→new identity map for parser/preprocessor, document revisions,
   chunk content hashes, group/input hashes, embedding space and release IDs. Derive
   new fingerprint only on the approved actual runtime. No real vectors are reused
   across incompatible spaces even when content hashes match. Fake vectors suffice
   for later synthetic Stage C; real embedding calls remain separately gated.
7. Append runtime-labeled v1-shape fixtures, rather than overwrite historical
   manifest-v1.json or old acceptance values. Split tests into historical known-answer
   validation and current-runtime regeneration with reviewed fixed expected baselines.
   Unknown runtime versions must fail rather than dynamically bless arbitrary output.
8. Verify schema parity, Python/TypeScript canonical hash agreement and strict
   old-release/new-fingerprint rejection. Later database tests must preserve prior
   ready evidence, assign new revision/chunk UUIDs, enforce exact membership and
   prevent partial ready releases. All SQL migrations/RLS remain unchanged.
9. Before the first real corpus publication, separately approve the new space,
   current query-side fingerprint/configuration, real Voyage privacy/expense and
   release operations. There is **no published production corpus to migrate now**;
   historical synthetic tests are not production data. No SQL data migration,
   broad M2 rollback/retention machinery or historical evidence rewriting is needed.
   Failure before first publication leaves existing website/artifacts and history
   intact, without falsely claiming an existing production ready corpus.

Old/new runtime execution, deterministic regenerated new corpus, new fingerprints,
vectors and citation UUIDs are future evidence. None was fabricated in this review.
The old 33-chunk/25-group M1-05 acceptance counts remain historical evidence, not a
new-runtime result.

### Specification and schema amendment boundary

The supplied specification has no literal Python 3.14.5 pin or 107f40… fingerprint;
Sections 8/8.1 already require versioned identities, incompatible-space reindexing
and paired document/query fingerprints. A coordinated rollover using the unchanged
formulas fits those requirements. **No technical-specification amendment or SQL/JSON
schema version bump is inherently required merely for a runtime parameter change.**
Explicit owner-approved versioned implementation/identity-baseline documentation is
required because current approvals fix the old runtime/fingerprint. Keep schema v1
when field shapes/canonical rules/domains remain unchanged; runtime-specific fixture
names do not imply a new schema. Changing the hash formulas, removing runtime fields,
allowing old/new space equivalence or changing acceptance scope would instead need a
separate owner-approved contract/specification amendment. None is proposed/applied.

Potential affected files under later approval: services/knowledge/.python-version,
pyproject.toml/uv.lock; Dockerfile/ignore/entry/runtime plan; stage_c_readiness.py,
database_connection.py; new artifact/notice manifests; runtime-sensitive
`test_indexer.py`/`test_storage_contract.py` and release fixture handling; guarded
publication integration/harness bindings and versioned regression fixtures; setup/
plan/verification records. Generic `tests/fixtures/embeddings/space-v1.json` uses
synthetic a/b digests for algorithm parity, not the production fingerprint, and need
not change. Do not alter hashed normalization/chunking files just to force stability
or reformat them during a rollover. Current schemas, SQL permissions and migrations
need no alteration solely to accept a different valid 64-hex space identifier.

## 8. Psycopg and operational approval boundaries

Plain `psycopg==3.3.6` remains the preferred client architecture: installed libpq18.6
is in the documented supported client family, core exports exist and the adapter's
bound parameters/Jsonb/UUID/transaction/SQLSTATE APIs are implementation-independent.
No driver/loader/DB behavior was executed. It is **security-blocked with this base**
until the system SSL chain is patched and verified. The 3.3.6 wheel is already
acquired; no ORM/pool/new driver is needed. Removing the binary extra/lock entry
requires separate dependency approval and host libpq feasibility review.

Future image inputs must exclude the binary wheel/package/private .libs/dist-info
and caches from every layer before COPY. A clean 24-wheel projection can retain
existing other pins, but actual resolution/review must prove it. An environment
variable alone is not remediation. Retain Psycopg LGPL and applicable source/
replacement rights and base/SSL/vendor notices; native package copyright evidence
found here does not establish complete redistribution compliance.

Separate closed gates remain: runtime/dependency changes and new platform artifact
acquisition; patched base selection/acquisition; derived input assembly/build; actual
final image digest/package/layer review; root-protected authorization/runner-only
SCRAM credential delivery; non-root/data-directory/admin-secret isolation; durable
publisher membership checked revocation/recovery; exact-resource ownership/network
attestation; fresh two-build Stage C H5 execution; hosted Supabase; real Voyage,
expense/privacy and corpus publication. Read-only image export authorizes none of
these. No existing SQL migration or publisher permission/recovery behavior changed.

**Next bounded implementation authorization:** approve Option A's explicit runtime/
identity rollover and versioned-baseline procedure, then authorize only the required
runtime/config/dependency/fixture updates and offline comparison, conditioned on
exact host/Linux runtime and native prerequisites being separately reviewed. Do not
build or execute an image in that scope. In parallel, authorize a bounded patched-
base candidate assessment/acquisition only after exact vendor artifacts are identified;
this review cannot nominate an unverified replacement digest. The known affected
cached base must not be treated as cleared while that work proceeds.

## 9. Verification and preservation

Actual lightweight checks completed:

- Static OCI/blob/layer/diff-ID/package/ELF inspection and independent Docker
  metadata postflight succeeded within the read-only authorization.
- `services/knowledge/.venv/bin/python` offline assertions: generated Stage C
  catalog equals the preserved catalog; **57/57** operational bindings unchanged;
  current-runtime embedding fingerprint still
  `107f40b85c64b1a291c8e43b89388e64f259f23fa42475004823f3ba8a860e6c`.
  Only the existing approved host tokenizer was loaded, from its verified local
  artifact. No acquired Linux binary or replacement runtime was executed.
- Repository-before SHA-256 comparison: only `IMPLEMENTATION_PLAN.md` and
  `docs/indexing-setup.md` changed among pre-existing files. This preserves the
  three migration bytes, both artifact catalogs/previous reports, dependencies,
  source approvals, canonical content and all implementation code.
- `fnm exec --using=22.23.3 npm run format:check` passed. This uses configured
  exclusions; the previously documented whole-plan formatting differences were
  not reformatted. `git diff --check` passed; staging area remains empty.

This assessment adds this report, records D86 in the plan and links it from the
indexing guide. D08 and D78–D85 remain unchanged; task status remains In progress.
No full application suite, database security case, SQL migration, replacement
runtime import or provider call was run. Existing M1-06 SQL acceptance and D84
regression counts remain historical; static evidence does not replace them.

Git branch **main**, HEAD **b10cda31b1272d3ffeef57ba988fdc7c69fdeac9**.
Complete pending inventory: **45 paths — 7 tracked modifications, 38 untracked**.
The other pending implementation files predate this assessment. No files staged,
committed or pushed:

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
