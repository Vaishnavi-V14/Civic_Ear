// ---- Multilingual Voice Intelligence Interfaces ----
export interface ExtractedEntities {
  issue_category: string;
  specific_issue: string;
  extracted_location: string;
  time_pattern: string;
  severity_indicators: string;
  confidence: number;
}

export interface VoiceProcessResponse {
  transcript: string;
  detected_language: string;
  language_name: string;
  language_confidence: number;
  english_translation?: string | null;
  is_silent: boolean;
  warning?: string | null;
  extracted_entities: ExtractedEntities;
  follow_up_questions: string[];
  model_name: string;
  latency_ms: number;
  audio_telemetry: {
    is_silent: boolean;
    snr_db: number;
    rms_db: number;
    zcr: number;
    duration_s: number;
  };
}

// Hand-written mirrors of backend/models/civic.py — keep in sync with the Pydantic models.
export type Status = "open" | "in_progress" | "resolved";
export type Level = "critical" | "high" | "medium" | "low";
export type Source = "seed" | "voice" | "text" | "demo";

export interface PriorityFactor {
  key: string;
  label: string;
  points: number;
  max: number;
  reason: string;
}

export interface AudioQualityInfo {
  snr_db: number;
  clipping_ratio: number;
  noise_floor_db: number;
  spectral_centroid_hz: number;
  assessment: string;
  quality_score: number;
}

export interface TopCandidate {
  index: number;
  label: string;
  confidence: number;
  civic_category: string;
}

export interface LinkedReportSummary {
  target_id: string;
  target_title?: string | null;
  target_ward?: string | null;
  target_category?: string | null;
  target_created_at?: string | null;
  target_audio_event?: string | null;
  fusion_score: number;
  fusion_pct: number;
  match_level: string;
  distance_meters: number;
  hours_difference: number;
  audio_similarity: number;
  spatial_similarity: number;
  temporal_similarity: number;
  text_similarity: number;
  explanation: string;
  factors: string[];
}

export interface InvestigationTurn {
  question: string;
  answer: string;
  key?: string | null;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  category: string;
  ward: string;
  lat: number;
  lng: number;
  language: string;
  source: Source;
  status: Status;
  severity: number;
  safety_flags: string[];
  upvotes: number;
  created_at: string;
  resolved_at: string | null;
  priority_score: number;
  priority_level: Level;
  factors: PriorityFactor[];
  recurring: boolean;
  recurrence_count: number;
  audio_event?: string | null;
  audio_confidence?: number | null;
  audio_embedding?: number[] | null;
  acoustic_quality?: AudioQualityInfo | null;
  linked_reports?: LinkedReportSummary[];
  investigation_notes?: InvestigationTurn[];
}

export interface ReportCreate {
  description: string;
  ward: string;
  lat?: number | null;
  lng?: number | null;
  language: string;
  source: "voice" | "text" | "demo";
  category?: string | null;
  title?: string | null;
  audio_event?: string | null;
  audio_confidence?: number | null;
  audio_embedding?: number[] | null;
  acoustic_quality?: AudioQualityInfo | null;
  investigation_notes?: InvestigationTurn[] | null;
}

export interface AnalyzeResult {
  category: string;
  confidence: number;
  severity: number;
  safety_flags: string[];
  ward: string | null;
  keywords: string[];
}

export interface CategoryCount {
  category: string;
  total: number;
  active: number;
}

export interface CityStats {
  total_reports: number;
  active_incidents: number;
  high_priority: number;
  resolved: number;
  reports_24h: number;
  avg_priority: number;
  resolution_rate: number;
  emerging_hotspots: number;
  categories: CategoryCount[];
  languages: Record<string, number>;
  generated_at: string;
}

export interface Hotspot {
  ward: string;
  lat: number;
  lng: number;
  active_count: number;
  recent_count: number;
  previous_count: number;
  growth_pct: number;
  top_category: string;
  avg_priority: number;
  level: "critical" | "elevated" | "watch";
  emerging: boolean;
  recurring_categories: string[];
}

export interface Ward {
  name: string;
  lat: number;
  lng: number;
}

export interface Meta {
  wards: Ward[];
  categories: string[];
}

export interface AudioAnalysisResponse {
  primary_event: string;
  primary_confidence: number;
  civic_category: string;
  top_candidates: {
    index: number;
    label: string;
    confidence: number;
    civic_category: string;
  }[];
  quality: AudioQualityInfo;
  waveform_preview: number[];
  spectrogram_matrix: number[][];
  embedding: number[];
  latency_ms: number;
  model_name: string;
  model_size_mb: number;
  samples_processed: number;
  duration_seconds: number;
}

export interface InvestigationDialogRequest {
  transcript: string;
  audio_event?: string | null;
  audio_confidence?: number | null;
  ward?: string | null;
  history?: InvestigationTurn[];
  language?: string;
}

export interface InvestigationDialogResponse {
  status: string;
  is_complete: boolean;
  uncertainty_score: number;
  completeness_score: number;
  acoustic_note: string;
  missing_dimensions: string[];
  next_question?: string | null;
  localized_prompt?: string | null;
  question_key?: string | null;
  suggested_options: string[];
  turns_completed: number;
  working_hypothesis?: string | null;
  competing_explanation?: string | null;
  investigation_brief?: string | null;
  recommended_steps?: string[];
}

export interface EmergingAnomaly {
  id: string;
  ward: string;
  category: string;
  lat: number;
  lng: number;
  cluster_size: number;
  radius_meters: number;
  severity_tier: "critical" | "elevated" | "warning";
  growth_pct: number;
  primary_acoustic_event: string;
  hypothesis: string;
  report_ids: string[];
  first_detected: string;
  last_detected: string;
}

export interface EvidenceFeedbackRequest {
  report_a: string;
  report_b: string;
  action: "confirm" | "reject_false_match";
  user_note?: string;
}
