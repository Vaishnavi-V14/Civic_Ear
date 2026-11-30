from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field

Status = Literal["open", "in_progress", "resolved"]
Level = Literal["critical", "high", "medium", "low"]
Source = Literal["seed", "voice", "text", "demo"]


class PriorityFactor(BaseModel):
    key: str
    label: str
    points: int
    max: int
    reason: str


class AudioQualityInfo(BaseModel):
    snr_db: float
    clipping_ratio: float
    noise_floor_db: float
    spectral_centroid_hz: float
    assessment: str
    quality_score: int


class TopCandidate(BaseModel):
    index: int
    label: str
    confidence: float
    civic_category: str


class LinkedReportSummary(BaseModel):
    target_id: str
    target_title: Optional[str] = None
    target_ward: Optional[str] = None
    target_category: Optional[str] = None
    target_created_at: Optional[str] = None
    target_audio_event: Optional[str] = None
    fusion_score: float
    fusion_pct: int
    match_level: str
    distance_meters: int
    hours_difference: float
    audio_similarity: float
    spatial_similarity: float
    temporal_similarity: float
    text_similarity: float
    explanation: str
    factors: list[str] = []


class InvestigationTurn(BaseModel):
    question: str
    answer: str
    key: Optional[str] = None


class Report(BaseModel):
    id: str
    title: str
    description: str
    category: str
    ward: str
    lat: float
    lng: float
    language: str
    source: Source
    status: Status
    severity: int
    safety_flags: list[str]
    upvotes: int
    created_at: datetime
    resolved_at: Optional[datetime] = None
    priority_score: int
    priority_level: Level
    factors: list[PriorityFactor]
    recurring: bool
    recurrence_count: int
    # Acoustic AI additions
    audio_event: Optional[str] = None
    audio_confidence: Optional[float] = None
    audio_embedding: Optional[list[float]] = None
    acoustic_quality: Optional[AudioQualityInfo] = None
    linked_reports: list[LinkedReportSummary] = []
    investigation_notes: list[InvestigationTurn] = []


class ReportCreate(BaseModel):
    description: str = Field(min_length=5, max_length=2000)
    ward: str
    lat: Optional[float] = None
    lng: Optional[float] = None
    language: str = "en-IN"
    source: Literal["voice", "text", "demo"] = "text"
    category: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=140)
    # Acoustic AI and investigation attributes
    audio_event: Optional[str] = None
    audio_confidence: Optional[float] = None
    audio_embedding: Optional[list[float]] = None
    acoustic_quality: Optional[AudioQualityInfo] = None
    investigation_notes: Optional[list[InvestigationTurn]] = None


class StatusUpdate(BaseModel):
    status: Status


class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class AnalyzeResult(BaseModel):
    category: str
    confidence: float
    severity: int
    safety_flags: list[str]
    ward: Optional[str] = None
    keywords: list[str]


class CategoryCount(BaseModel):
    category: str
    total: int
    active: int


class CityStats(BaseModel):
    total_reports: int
    active_incidents: int
    high_priority: int
    resolved: int
    reports_24h: int
    avg_priority: int
    resolution_rate: int
    emerging_hotspots: int
    categories: list[CategoryCount]
    languages: dict[str, int]
    generated_at: datetime


class Hotspot(BaseModel):
    ward: str
    lat: float
    lng: float
    active_count: int
    recent_count: int
    previous_count: int
    growth_pct: int
    top_category: str
    avg_priority: int
    level: Literal["critical", "elevated", "watch"]
    emerging: bool
    recurring_categories: list[str]


class Ward(BaseModel):
    name: str
    lat: float
    lng: float


class Meta(BaseModel):
    wards: list[Ward]
    categories: list[str]


# ---- Multilingual Voice Intelligence Models ----
class VoiceProcessRequest(BaseModel):
    audio_base64: Optional[str] = None
    interim_transcript: Optional[str] = None
    language_hint: Optional[str] = None


class VoiceProcessResponse(BaseModel):
    transcript: str
    detected_language: Optional[str] = None
    language_name: Optional[str] = None
    language_confidence: float = 0.0
    english_translation: Optional[str] = None
    is_silent: bool = False
    warning: Optional[str] = None
    extracted_entities: Optional[dict[str, Any]] = None
    follow_up_questions: list[str] = []
    model_name: str
    latency_ms: float
    audio_telemetry: Optional[dict[str, Any]] = None


# ---- Acoustic AI Lab Models ----
class AudioAnalysisResponse(BaseModel):
    primary_event: str
    primary_confidence: float
    civic_category: str
    top_candidates: list[TopCandidate]
    quality: AudioQualityInfo
    waveform_preview: list[float]
    spectrogram_matrix: list[list[float]]
    embedding: list[float]
    latency_ms: float
    model_name: str
    model_size_mb: float
    samples_processed: int
    duration_seconds: float


class InvestigationDialogRequest(BaseModel):
    transcript: str
    audio_event: Optional[str] = None
    audio_confidence: Optional[float] = None
    ward: Optional[str] = None
    history: list[InvestigationTurn] = []
    language: str = "en-IN"


class InvestigationDialogResponse(BaseModel):
    status: str
    is_complete: bool
    uncertainty_score: float
    completeness_score: float
    acoustic_note: str
    missing_dimensions: list[str]
    next_question: Optional[str] = None
    localized_prompt: Optional[str] = None
    question_key: Optional[str] = None
    suggested_options: list[str] = []
    turns_completed: int
    working_hypothesis: Optional[str] = None
    competing_explanation: Optional[str] = None
    investigation_brief: Optional[str] = None
    recommended_steps: list[str] = []


class EvidenceFeedbackRequest(BaseModel):
    report_a: str
    report_b: str
    action: Literal["confirm", "reject_false_match"]
    user_note: Optional[str] = None


class EmergingAnomaly(BaseModel):
    id: str
    ward: str
    category: str
    lat: float
    lng: float
    cluster_size: int
    radius_meters: int
    severity_tier: Literal["critical", "elevated", "warning"]
    growth_pct: int
    primary_acoustic_event: str
    hypothesis: str
    report_ids: list[str]
    first_detected: str
    last_detected: str
