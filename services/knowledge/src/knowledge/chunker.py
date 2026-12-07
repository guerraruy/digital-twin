"""Approved source envelopes -> offline evidence chunks and ordered context groups."""
from .chunk_models import ChunkArtifact
from .chunking import (POLICY, PROFILE, digest, materialize, parser_fingerprint,
                       preprocessing_fingerprint, split_body)
from .manifest import normalize_sources
from .models import NormalizedDocument
from .normalize import canonical_json
from .tokenizer import LocalTokenizer
from .validation import fail, validate


def semantic_units(envelope):
    """Yield each factual body once with typed attribution and normalized pointers."""
    source, doc = envelope["source"], envelope["document"]
    common = {"source_id": source["id"], "source_type": source["source_type"], "source_locale": envelope["sourceLocale"]}
    sections = doc["sections"]
    if source["source_type"] == "cv":
        employment = {e["id"]: (i, e) for i, e in enumerate(doc["experiences"])}
        suppressed = set()
        anchors = {s["id"] for s in sections if s["id"] in {"summary", "experience", "skills", "education", "languages"}
                   or s["id"] in employment or s["id"] in {g["id"] for g in doc["skills"]}
                   or s["id"].startswith("education-")}
        for i, section in enumerate(sections):
            sid = section["id"]
            if sid in suppressed or sid == "projects" or sid.startswith("projects-"):
                continue
            attribution = dict(common, section_title=section["title"], evidence_kind="cv_section")
            body, refs = section["markdown"], [f"/document/sections/{i}/markdown"]
            if sid in employment:
                ei, experience = employment[sid]
                attribution.update(evidence_kind="employment", employment={k: v for k, v in experience.items()
                                   if k not in {"id", "markdown", "plainText"}})
                body, refs = experience["markdown"], [f"/document/experiences/{ei}"]
                for child in sections[i + 1:]:
                    if child["level"] <= section["level"]:
                        break
                    suppressed.add(child["id"])
            if not body.strip():
                continue
            anchor = sid
            if anchor not in anchors:
                fail("citation", "CV evidence has no rendered citation anchor")
            unit = f"{source['id']}/{attribution['evidence_kind'].replace('_', '-')}/{sid}"
            yield unit, unit, section, body, attribution, {"kind": "cv", "anchor": anchor}, refs
        return
    meta = doc["meta"]
    if source["source_type"] == "project":
        for i, section in enumerate(sections):
            sid = section["id"]
            if sid not in meta["claims"]:
                continue
            key = f"{source['id']}/project-technical/{sid}"
            attribution = dict(common, section_title=section["title"], evidence_kind="project_technical",
                               project_slug=meta["slug"], project_title=meta["title"], claim_status=meta["claims"][sid])
            citation = {"kind": "project", "project_slug": meta["slug"], "anchor": sid}
            yield key, key, section, section["markdown"], attribution, citation, [f"/document/sections/{i}/markdown"]
        return
    common.update(course_id=meta["id"], course_slug=meta["slug"], course_title=meta["title"],
                  provider=meta["provider"], instructor=meta["instructor"], source_url=meta["url"], course_status=meta["learningStatus"])
    def unit(section, body, kind, ref, module=None, suffix=None, exercise=None):
        att = dict(common, section_title=section["title"], evidence_kind=kind)
        sid = section["id"]
        if module:
            att.update(module_id=module["id"], module_title=module["title"], module_status=module["progress"]["status"])
        if kind == "learning_progress" and module:
            att["progress"] = module["progress"]
        if exercise:
            att["exercise"] = exercise
        key = f"{source['id']}/{kind.replace('_', '-')}/{sid}" + (f"/{suffix}" if suffix else "")
        group = f"{source['id']}/module/{module['id']}" if module else f"{source['id']}/section/{sid}"
        anchor = "exercises" if exercise else module["id"] if module else sid
        citation = {"kind": "course", "course_slug": meta["slug"], "anchor": anchor}
        return key, group, section, body, att, citation, [ref]
    by_id = {s["id"]: (i, s) for i, s in enumerate(sections)}
    for sid in ("overview", "syllabus"):
        i, section = by_id[sid]
        if section["markdown"].strip():
            yield unit(section, section["markdown"], "course_overview" if sid == "overview" else "syllabus", f"/document/sections/{i}/markdown")
    for i, module in enumerate(doc["modules"]):
        if module["markdown"].strip():
            yield unit(module, module["markdown"], "syllabus", f"/document/modules/{i}/markdown", module)
        yield unit(module, canonical_json(module["progress"]), "learning_progress", f"/document/modules/{i}/progress", module)
        for j, exercise in enumerate(doc["exercises"]):
            if exercise["moduleId"] == module["id"]:
                if exercise["completionConfirmed"] is not True:
                    fail("exercise", "Only confirmed exercise evidence is eligible")
                section = by_id["exercises"][1]
                yield unit(section, canonical_json(exercise), "exercise", f"/document/exercises/{j}", module, exercise["id"], exercise)
    status = {k: meta[k] for k in ("learningStatus", "startedAt", "completedAt", "completionConfirmed", "completionEvidence", "certificateUrl") if k in meta}
    yield unit(by_id["progress"][1], canonical_json(status), "learning_progress", "/document/meta")
    i, notes = by_id["notes"]
    if notes["markdown"].strip():
        yield unit(notes, notes["markdown"], "course_note", f"/document/sections/{i}/markdown")


def build_artifact(documents, tokenizer):
    parser = parser_fingerprint()
    preprocessing = preprocessing_fingerprint()
    profile = digest("requested-embedding-profile-v1", PROFILE)
    artifact = {"schema_version": 1, "canonical_json_version": 1, "policy": dict(POLICY),
                "tokenizer": tokenizer.identity, "tokenizer_fingerprint": tokenizer.fingerprint,
                "preprocessing_fingerprint": preprocessing, "requested_embedding_profile": dict(PROFILE),
                "requested_embedding_profile_fingerprint": profile, "documents": [], "chunks": [], "groups": []}
    group_members = {}
    for raw_document in documents:
        envelope = validate(NormalizedDocument, raw_document, "normalizedDocument")
        source = envelope["source"]
        descriptor = dict(source_id=source["id"], source_type=source["source_type"], source_path=source["path"], source_locale=envelope["sourceLocale"],
                          document_content_hash=envelope["contentHash"], raw_source_hash=envelope["provenance"]["rawSourceHash"], parser_fingerprint=parser)
        revision = digest("document-revision-v1", descriptor)
        artifact["documents"].append(dict(descriptor, document_revision=revision))
        for unit_key, group_key, section, body, attribution, citation, refs in semantic_units(envelope):
            fragments = split_body(body, attribution, tokenizer)
            for position, fragment in enumerate(fragments):
                content = materialize(attribution, fragment)
                chunk = dict(schema_version=1, source_id=source["id"], source_type=source["source_type"], source_path=source["path"],
                             source_locale=envelope["sourceLocale"], visibility="public", review_status="approved", document_revision=revision,
                             document_content_hash=envelope["contentHash"], raw_source_hash=envelope["provenance"]["rawSourceHash"],
                             section_id=section["id"], section_title=section["title"], unit_key=unit_key,
                             chunk_key=f"{unit_key}/part/{position}", section_position=position, evidence_kind=attribution["evidence_kind"],
                             citation=citation, body=fragment, content=content, token_count=tokenizer.count(content),
                             tokenizer_fingerprint=tokenizer.fingerprint, attribution=attribution, provenance={"normalized_refs": refs}, group_key=group_key)
                chunk["content_hash"] = digest("chunk-content-v1", {k: chunk[k] for k in ("content", "attribution", "evidence_kind", "section_id", "section_title", "citation")})
                group_members.setdefault(group_key, []).append(chunk)
                artifact["chunks"].append(chunk)
    for key, members in group_members.items():
        if sum(c["token_count"] for c in members) > POLICY["max_group_text_tokens"]:
            fail("group", "Semantic context group exceeds the planned input budget")
        group_hash = digest("context-group-v1", {"group_key": key, "preprocessing_fingerprint": preprocessing,
                             "tokenizer_fingerprint": tokenizer.fingerprint,
                             "members": [{k: c[k] for k in ("chunk_key", "content_hash", "content")} for c in members]})
        artifact["groups"].append(dict(schema_version=1, group_key=key, source_id=members[0]["source_id"], unit_key=key,
                                       grouping_policy_version="semantic-unit-v1", ordered_chunk_keys=[c["chunk_key"] for c in members],
                                       tokenizer_fingerprint=tokenizer.fingerprint, preprocessing_fingerprint=preprocessing, context_group_hash=group_hash))
        for position, chunk in enumerate(members):
            chunk.update(group_position=position, context_group_hash=group_hash)
            chunk["embedding_input_hash"] = digest("embedding-input-v1", {
                "requested_embedding_profile_fingerprint": profile, "tokenizer_fingerprint": tokenizer.fingerprint,
                **{k: chunk[k] for k in ("context_group_hash", "chunk_key", "group_position", "content_hash")}})
    return artifact


def validate_artifact(value, documents, tokenizer):
    """Bind structural validity to independently supplied approved source envelopes."""
    validated = validate(ChunkArtifact, value, "chunkArtifact")
    expected = build_artifact(documents, tokenizer)
    keys = [c["chunk_key"] for c in validated["chunks"]]
    sources = [d["source_id"] for d in validated["documents"]]
    if len(keys) != len(set(keys)) or len(sources) != len(set(sources)) or canonical_json(validated) != canonical_json(expected):
        fail("chunkArtifact", "Evidence, membership, citation, token count or hash disagreement")
    return validated


def chunk_sources(root):
    documents = normalize_sources(root)
    tokenizer = LocalTokenizer()
    return validate_artifact(build_artifact(documents, tokenizer), documents, tokenizer)
