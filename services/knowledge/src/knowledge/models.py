"""Strict mirrors of existing Zod payload contracts; no publication authority."""
from __future__ import annotations

import re
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, BeforeValidator, Field, model_validator

from .validation import StrictModel, calendar_date, public_url, normalized_url, js_trim


def nonblank(value):
    if not js_trim(value):
        raise ValueError("Expected nonblank text")
    return value


def true_only(value):
    if value is not True:
        raise ValueError("Expected explicit confirmation")
    return value


def one_only(value):
    if type(value) not in (int, float) or value != 1:
        raise ValueError("Expected schema version 1")
    return value


def https(value):
    if not public_url(value):
        raise ValueError("Expected a public HTTPS URL")
    return value


Text = Annotated[str, AfterValidator(nonblank)]
TrimText = Annotated[str, BeforeValidator(lambda v: js_trim(v) if isinstance(v, str) else v), AfterValidator(nonblank)]
StableId = Annotated[str, Field(pattern=r"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$")]
Locale = Literal["pt-BR", "it-IT", "en-US"]
Day = Annotated[str, AfterValidator(calendar_date)]
Month = Annotated[str, Field(pattern=r"^(?!0000)[0-9]{4}-(0[1-9]|1[0-2])$")]
PublicUrl = Annotated[str, AfterValidator(https)]
Confirmed = Annotated[Literal[True], BeforeValidator(true_only)]
Version = Annotated[Literal[1], BeforeValidator(one_only)]


class Link(StrictModel):
    label: Text
    url: PublicUrl


class Seo(StrictModel):
    title: Text
    description: Text


class SelectedCourse(StrictModel):
    id: StableId
    title: Text
    provider: Text
    completedAt: Day
    certificateUrl: PublicUrl


class CvMeta(StrictModel):
    selectedCourses: Annotated[list[SelectedCourse], Field(min_length=1)] = None
    schemaVersion: Version
    slug: StableId = None
    name: Text
    headline: Text
    location: Text = None
    email: Annotated[str, Field(pattern=r"^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$")] = None
    siteUrl: PublicUrl = None
    sourceLocale: Locale
    updatedAt: Day
    availability: Text = None
    links: list[Link]
    seo: Seo


class Employment(StrictModel):
    company: Text
    role: Text
    start: Month
    end: Month | Literal["Present"]
    location: Text = None

    @model_validator(mode="after")
    def chronology(self):
        if self.end != "Present" and self.end < self.start:
            raise ValueError("Employment end precedes start")
        return self


class Section(StrictModel):
    id: StableId
    title: Text
    level: Annotated[int, Field(ge=1, le=4)]
    markdown: str
    plainText: str
    order: Annotated[int, Field(ge=0, le=9007199254740991)]


class Group(StrictModel):
    id: StableId
    title: Text
    markdown: str
    plainText: str


class Experience(Employment):
    id: StableId
    markdown: Text
    plainText: Text


class CvContent(StrictModel):
    meta: CvMeta
    sections: Annotated[list[Section], Field(min_length=1)]
    experiences: list[Experience]
    skills: list[Group]
    projects: list[Group]


class Completion(StrictModel):
    completedAt: Day | None = None
    completionConfirmed: Confirmed = None
    completionEvidence: TrimText = None


class Progress(Completion):
    moduleId: StableId
    status: Literal["not_started", "in_progress", "completed"]
    startedAt: Day | None = None


class Exercise(StrictModel):
    id: StableId
    moduleId: StableId
    description: TrimText
    completionConfirmed: Confirmed
    completedAt: Day | None = None
    evidenceUrl: PublicUrl | None = None


class CourseMeta(Completion):
    schemaVersion: Version
    id: StableId
    slug: StableId
    sourceType: Literal["course"]
    provider: Literal["Udemy"]
    title: TrimText
    instructor: TrimText
    url: PublicUrl
    sourceLocale: Locale
    learningStatus: Literal["planned", "in_progress", "completed"]
    startedAt: Day | None = None
    certificateUrl: PublicUrl | None = None

    @model_validator(mode="after")
    def official_url(self):
        u = urlsplit(normalized_url(self.url))
        if (not re.fullmatch(r"(www\.)?udemy\.com", u.hostname or "")
                or not re.fullmatch(r"/course/[a-z0-9]+(?:-[a-z0-9]+)*/?", u.path) or u.query or u.fragment):
            raise ValueError("Expected an official course URL")
        return self


class CourseSection(Section):
    title: TrimText
    level: Annotated[int, Field(ge=1, le=3)]


class Module(CourseSection):
    progress: Progress


class CourseDocument(StrictModel):
    meta: CourseMeta
    sections: list[CourseSection]
    modules: list[Module]
    exercises: list[Exercise]


class ProjectImage(StrictModel):
    file: Annotated[str, Field(pattern=r"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.(?:png|jpg|webp)$")]
    sha256: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
    alt: Text


ClaimStatus = Literal["implemented", "documented", "inferred", "planned"]


class ProjectTranslation(StrictModel):
    sourceTextHash: Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]
    text: Text


class ProjectMeta(StrictModel):
    schemaVersion: Version
    id: StableId
    slug: StableId
    title: Text
    sourceLocale: Locale
    stack: Annotated[list[Text], Field(min_length=1)]
    provenance: Text
    demoUrl: PublicUrl = None
    sourceCodeUrl: PublicUrl = None
    screenshots: list[ProjectImage]
    architecture: Annotated[list[Text], Field(min_length=2)]
    claims: dict[StableId, ClaimStatus]
    translations: dict[Locale, dict[str, ProjectTranslation]]


class ProjectSection(StrictModel):
    id: StableId
    title: Text
    markdown: Text
    order: Annotated[int, Field(ge=0)]


class ProjectDocument(StrictModel):
    meta: ProjectMeta
    sections: Annotated[list[ProjectSection], Field(min_length=6)]


class SourceEntry(StrictModel):
    id: StableId
    source_type: Literal["cv", "course", "project"]
    path: Annotated[str, Field(pattern=r"^content/(?:cv\.md|(?:courses|projects)/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.md)$")]
    visibility: Literal["public", "private"]
    status: Literal["draft", "approved", "revoked"]


class Manifest(StrictModel):
    sources: list[SourceEntry]


Digest = Annotated[str, Field(pattern=r"^[a-f0-9]{64}$")]


class CvDocument(CvContent):
    contentHash: Digest


class ApprovedSource(SourceEntry):
    visibility: Literal["public"]
    status: Literal["approved"]


class Provenance(StrictModel):
    rawSourceHash: Digest


class NormalizedDocument(StrictModel):
    schemaVersion: Version
    canonicalJsonVersion: Version
    source: ApprovedSource
    sourceLocale: Locale
    provenance: Provenance
    contentHash: Digest
    document: dict

    @model_validator(mode="after")
    def contract_and_hash(self):
        from .normalize import content_hash
        model = {"cv": CvDocument, "course": CourseDocument, "project": ProjectDocument}[self.source.source_type]
        document = model.model_validate(self.document).model_dump(exclude_unset=True)
        payload = {key: value for key, value in document.items() if key != "contentHash"}
        digest = content_hash(payload)
        if (self.contentHash != digest or document.get("contentHash", digest) != digest
                or self.sourceLocale != document["meta"]["sourceLocale"]):
            raise ValueError("Normalized schema, locale or hash disagreement")
        self.document = document
        return self
