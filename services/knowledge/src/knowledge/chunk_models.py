"""Framework-free strict offline chunk/group contracts, version 1."""
from typing import Annotated, Literal

from pydantic import Field

from .models import (StableId, Text, Locale, Digest, Version, PublicUrl,
                     Employment, Progress, Exercise, ClaimStatus)
from .validation import StrictModel

Index = Annotated[int, Field(ge=0, le=9007199254740991)]
Key = Annotated[str, Field(pattern=r"^[a-z][a-z0-9/-]*$")]


class Citation(StrictModel):
    kind: Literal["cv", "course", "project"]
    anchor: StableId | None
    course_slug: StableId = None
    project_slug: StableId = None


class CvAttribution(StrictModel):
    source_id: StableId
    source_type: Literal["cv"]
    source_locale: Locale
    section_title: Text
    evidence_kind: Literal["employment", "cv_section"]
    employment: Employment = None


class CourseAttribution(StrictModel):
    source_id: StableId
    source_type: Literal["course"]
    source_locale: Locale
    section_title: Text
    evidence_kind: Literal["syllabus", "learning_progress", "exercise", "course_overview", "course_note"]
    course_id: StableId
    course_slug: StableId
    course_title: Text
    provider: Literal["Udemy"]
    instructor: Text
    source_url: PublicUrl
    course_status: Literal["planned", "in_progress", "completed"]
    module_id: StableId = None
    module_title: Text = None
    module_status: Literal["not_started", "in_progress", "completed"] = None
    progress: Progress = None
    exercise: Exercise = None


class ProjectAttribution(StrictModel):
    source_id: StableId
    source_type: Literal["project"]
    source_locale: Locale
    section_title: Text
    evidence_kind: Literal["project_technical"]
    project_slug: StableId
    project_title: Text
    claim_status: ClaimStatus


class EvidenceProvenance(StrictModel):
    normalized_refs: Annotated[list[Text], Field(min_length=1)]


class Chunk(StrictModel):
    schema_version: Version
    source_id: StableId
    source_type: Literal["cv", "course", "project"]
    source_locale: Locale
    source_path: Annotated[str, Field(pattern=r"^content/(?:cv\.md|(?:courses|projects)/[a-z][a-z0-9-]*\.md)$")]
    visibility: Literal["public"]
    review_status: Literal["approved"]
    document_revision: Digest
    document_content_hash: Digest
    raw_source_hash: Digest
    section_id: StableId
    section_title: Text
    unit_key: Key
    chunk_key: Key
    section_position: Index
    evidence_kind: Literal["employment", "cv_section", "syllabus", "learning_progress", "exercise", "course_overview", "course_note", "project_technical"]
    citation: Citation
    body: Text
    content: Text
    token_count: Annotated[int, Field(ge=1, le=800)]
    tokenizer_fingerprint: Digest
    attribution: Annotated[CvAttribution | CourseAttribution | ProjectAttribution, Field(discriminator="source_type")]
    provenance: EvidenceProvenance
    content_hash: Digest
    group_key: Key
    group_position: Index
    context_group_hash: Digest
    embedding_input_hash: Digest


class ContextGroup(StrictModel):
    schema_version: Version
    group_key: Key
    source_id: StableId
    unit_key: Key
    grouping_policy_version: Literal["semantic-unit-v1"]
    ordered_chunk_keys: Annotated[list[Key], Field(min_length=1)]
    tokenizer_fingerprint: Digest
    preprocessing_fingerprint: Digest
    context_group_hash: Digest


class DocumentRevision(StrictModel):
    source_id: StableId
    source_path: Text
    source_type: Literal["cv", "course", "project"]
    source_locale: Locale
    document_revision: Digest
    document_content_hash: Digest
    raw_source_hash: Digest
    parser_fingerprint: Digest


class TokenizerIdentity(StrictModel):
    model: Literal["voyage-context-4"]
    repository: Literal["MongoDB/voyage-context-4"]
    revision: Literal["8ca946072a18e398cd61f2ad0243b56d0350b1db"]
    artifact_sha256: Digest
    package: Literal["tokenizers"]
    package_version: Literal["0.23.3"]
    add_special_tokens: Literal[True]
    truncation: Literal[False]
    padding: Literal[False]


class EmbeddingProfile(StrictModel):
    provider: Literal["voyage"]
    model: Literal["voyage-context-4"]
    dimensions: Literal[1024]
    input_type: Literal["document"]
    output_dtype: Literal["float"]
    enable_auto_chunking: Literal[False]
    verification: Literal["configuration-only"]


class Policy(StrictModel):
    version: Version
    projection: Literal["markdown-and-typed-evidence-v1"]
    grouping: Literal["semantic-unit-v1"]
    target_min: Literal[350]
    target_max: Literal[600]
    max_tokens: Literal[800]
    overlap: Literal[0]
    max_group_text_tokens: Literal[32000]
    splitting: Literal["ast-list-paragraph-sentence-space-unicode-v1"]


class ChunkArtifact(StrictModel):
    schema_version: Version
    canonical_json_version: Version
    policy: Policy
    tokenizer: TokenizerIdentity
    tokenizer_fingerprint: Digest
    preprocessing_fingerprint: Digest
    requested_embedding_profile: EmbeddingProfile
    requested_embedding_profile_fingerprint: Digest
    documents: list[DocumentRevision]
    chunks: list[Chunk]
    groups: list[ContextGroup]
