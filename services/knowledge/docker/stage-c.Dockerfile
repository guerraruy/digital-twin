# Offline definition only. Artifact review and exact result digest require approval.
# No network/package installation/build is authorized by this file.
FROM pgvector/pgvector@sha256:cd4ccfdaf62cbfeb5c6ee19ef0dd663406d4ed740c320b324d016a90e85385b3
# runtime/ must be a reviewed relocatable Linux/amd64 CPython 3.14.5 environment
# with the exact locked project dependencies. It is not present or approved yet.
COPY --chown=0:0 runtime/ /opt/digital-twin/runtime/
COPY --chown=0:0 application/ /opt/digital-twin/application/
COPY --chown=0:0 fixtures/ /opt/digital-twin/fixtures/
COPY --chown=0:0 stage-c-entry.py /opt/digital-twin/stage-c-entry.py
RUN groupadd --gid 39431 twin-indexer && useradd --uid 39431 --gid 39431 --no-create-home --shell /usr/sbin/nologin twin-indexer \
    && chmod -R go-w /opt/digital-twin \
    && install -d -o 0 -g 39431 -m 0750 /run/digital-twin-indexer
# Preserve PostgreSQL's inherited entrypoint/command. Later fixed docker exec uses
# --user 39431:39431, isolated Python, no shell, no editable install or host mount.
# The runner receives only its own pgpass, never the admin bootstrap secret files.
# Root-owned 0440 controls cannot be edited by the runner. Only pgpass is owned by
# UID 39431, mode 0600, as required by libpq. The directory is not runner-writable.
