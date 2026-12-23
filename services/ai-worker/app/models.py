from typing import Any, Literal
from pydantic import BaseModel, Field


class TranscriptSegment(BaseModel):
    start_ms: int = Field(ge=0)
    end_ms: int = Field(ge=0)
    speaker: str = "SPEAKER_0"
    text: str


class ProposedAssertion(BaseModel):
    entity_type: Literal["PERSON", "RELATIONSHIP", "LIFE_EVENT", "RELATIVE_AGE"]
    field_name: str
    proposed_value: dict[str, Any]
    transcript_span_start_ms: int = Field(ge=0)
    transcript_span_end_ms: int = Field(ge=0)
    transcript_verbatim: str = Field(min_length=1)
    confidence_score: float = Field(ge=0.0, le=1.0)


class VoiceExtractRequest(BaseModel):
    vaultId: str
    memoryId: str
    personId: str
    r2ObjectKey: str
    keyterms: list[str] = Field(default_factory=list, max_length=50)
    preferred_provider: Literal["sarvam", "deepgram"] = "sarvam"


class VoiceExtractResponse(BaseModel):
    asr_provider: str
    transcript_text: str
    segments: list[TranscriptSegment]
    proposals: list[ProposedAssertion]


class ExistingPersonRow(BaseModel):
    id: str
    full_name: str
    birth_date: str | None = None
    gender: str = "U"


class StagedIndividualRow(BaseModel):
    xref: str
    full_name: str
    birth_date: str | None = None
    gender: str = "U"


class DeduplicateRequest(BaseModel):
    existing_persons: list[ExistingPersonRow]
    staged_individuals: list[StagedIndividualRow]


class DeduplicateMatch(BaseModel):
    xref: str
    matched_person_id: str
    probability: float


class DeduplicateResponse(BaseModel):
    engine: str
    matches: list[DeduplicateMatch]


class TransliterateRequest(BaseModel):
    text: str
    direction: Literal["roman_to_indic", "indic_to_roman"] = "indic_to_roman"
    lang: str = "hi"
