"""One-time D97 transfer using existing indexer grants and the readiness function."""
import hashlib
import os
import re

import psycopg
from psycopg import sql
from psycopg.types.json import Jsonb

from hosted_release import release_inputs, require
from knowledge.publication_contract import transition_arguments
from knowledge.postgres_store import TRANSITION

TABLES = {
    "sources": ("id",),
    "documents": ("id",),
    "document_chunks": ("id",),
    "corpus_releases": ("id",),
    "corpus_release_documents": ("corpus_release_id", "source_id"),
}


def read_corpus(connection):
    rows = {}
    for table, keys in TABLES.items():
        order = sql.SQL(", ").join(map(sql.Identifier, keys))
        query = sql.SQL("select to_jsonb(t) from public.{} t order by {} limit 34")
        rows[table] = [row for (row,) in connection.execute(query.format(sql.Identifier(table), order))]
    return rows


def vector_hash(connection):
    vectors = connection.execute(
        "select id, extensions.vector_send(embedding) from public.document_chunks order by id limit 34"
    )
    digest = hashlib.sha256()
    for chunk_id, vector in vectors:
        require(len(vector) == 4 + 1024 * 4, "Unexpected stored vector dimensions")
        digest.update(chunk_id.bytes)
        digest.update(vector)
    return digest.hexdigest()


def set_indexer(connection):
    connection.execute("set local time zone 'UTC'")
    connection.execute("set local search_path = pg_catalog")
    connection.execute("set local statement_timeout = '30s'")
    connection.execute("set local lock_timeout = '3s'")
    connection.execute("set local role digital_twin_indexer")


def main():
    release, _ = release_inputs()
    require(release.release_id == "7a69d265101e042cc9ae72a3911091972bb41d7d5dac64b3b8a74c241c66b81c",
            "The historical transfer is scoped to the accepted D97 release")
    project = os.environ["SUPABASE_PROJECT_REF"]
    require(re.fullmatch(r"[a-z0-9]{20}", project), "Expected an approved Supabase project reference")
    with psycopg.connect("service=digital_twin_retained connect_timeout=10", autocommit=True) as source:
        require(source.info.host == "127.0.0.1" and source.info.port == 55474
                and source.info.dbname == "digital_twin_corpus", "Incorrect retained database")
        with source.transaction():
            source.execute("set transaction isolation level repeatable read read only")
            set_indexer(source)
            original = read_corpus(source)
            expected_vectors = vector_hash(source)
    counts = release.manifest.counts
    require(
        list(map(len, original.values())) == [counts.sources, counts.documents, counts.chunks, 1, counts.documents],
        "Retained database does not contain exactly the accepted corpus",
    )
    ready, = original["corpus_releases"]
    require(
        ready["status"] == "ready" and ready["id"] == release.release_id
        and ready["manifest"] == release.manifest.model_dump(exclude_unset=True)
        and ready["embedding_fingerprint"] == release.manifest.embedding_fingerprint,
        "Retained release is missing, unready, or different",
    )
    arguments = transition_arguments(release, [row["metadata"]["chunk"] for row in original["document_chunks"]])
    with psycopg.connect("service=digital_twin_hosted connect_timeout=10", autocommit=True) as target:
        matches_project = target.info.host == f"db.{project}.supabase.co" or (
            re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", target.info.host)
            and target.info.user.endswith(f".{project}")
        )
        require(
            matches_project
            and target.info.port == 5432
            and target.info.dbname == "postgres"
            and target.info.get_parameters().get("sslmode") == "verify-full",
            "Expected the verified TLS Supabase direct/session connection",
        )
        with target.transaction():
            set_indexer(target)
            existing = read_corpus(target)
            if any(existing.values()):
                require(existing == original and vector_hash(target) == expected_vectors,
                        "Hosted target is nonempty and differs from the accepted corpus")
            else:
                for table, rows in original.items():
                    if table == "corpus_releases":
                        rows = [{**ready, "status": "indexing"}]
                    query = sql.SQL("insert into public.{0} select * from jsonb_populate_recordset(null::public.{0}, %s)")
                    target.execute(query.format(sql.Identifier(table)), (Jsonb(rows),))
                target.execute(TRANSITION, (
                    arguments.release_id, arguments.manifest_identity, Jsonb(arguments.chunk_identities), arguments.target,
                ))
                require(read_corpus(target) == original and vector_hash(target) == expected_vectors,
                        "Hosted read-back differs from the original corpus")
    print(f"Committed or verified D97 corpus. SHA-256 of ordered UUIDs and binary vectors: {expected_vectors}")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        raise SystemExit(
            "Corpus transfer failed. Verify the approved targets and reconcile hosted state before retrying."
        ) from None
