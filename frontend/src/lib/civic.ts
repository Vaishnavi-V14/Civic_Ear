import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import type {
  AnalyzeResult,
  AudioAnalysisResponse,
  CityStats,
  EmergingAnomaly,
  Hotspot,
  InvestigationDialogRequest,
  InvestigationDialogResponse,
  Level,
  LinkedReportSummary,
  Meta,
  Report,
  Status,
  VoiceProcessResponse,
} from "@/lib/types";

// ---------- Queries ----------
export interface ReportFilters {
  category?: string;
  status?: string;
  q?: string;
  sort?: "recent" | "priority";
}

function toQuery(f: ReportFilters): string {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => {
    if (v) p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: () => apiGet<CityStats>("/stats") });
export const useHotspots = () => useQuery({ queryKey: ["hotspots"], queryFn: () => apiGet<Hotspot[]>("/hotspots") });
export const useAnomalies = () => useQuery({ queryKey: ["anomalies"], queryFn: () => apiGet<EmergingAnomaly[]>("/anomalies") });
export const usePriorityQueue = (limit = 6) =>
  useQuery({ queryKey: ["priority-queue", limit], queryFn: () => apiGet<Report[]>(`/priority-queue?limit=${limit}`) });
export const useReports = (filters: ReportFilters = {}) =>
  useQuery({ queryKey: ["reports", filters], queryFn: () => apiGet<Report[]>(`/reports${toQuery(filters)}`) });
export const useReport = (id: string | null) =>
  useQuery({ queryKey: ["report", id], queryFn: () => apiGet<Report>(`/reports/${id}`), enabled: !!id });
export const useReportLinks = (id: string | null) =>
  useQuery({ queryKey: ["report-links", id], queryFn: () => apiGet<LinkedReportSummary[]>(`/reports/${id}/links`), enabled: !!id });
export const useMeta = () =>
  useQuery({ queryKey: ["meta"], queryFn: () => apiGet<Meta>("/meta"), staleTime: Infinity });
export const useAnalyze = (text: string) =>
  useQuery({
    queryKey: ["analyze", text],
    queryFn: () => apiPost<AnalyzeResult>("/analyze", { text }),
    enabled: text.trim().length >= 5,
    staleTime: Infinity,
  });

/** Invalidate everything a report write can change. */
export function useInvalidateCivic() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      ["stats", "hotspots", "anomalies", "priority-queue", "reports", "report", "report-links"].map((k) =>
        qc.invalidateQueries({ queryKey: [k] })
      ),
    );
}

export const useDebounced = <T>(value: T, ms = 450): T => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
};

// ---------- Multilingual Voice & Audio Inference APIs ----------
export async function processVoiceAudio(
  blob: Blob,
  interimTranscript?: string,
  languageHint?: string
): Promise<VoiceProcessResponse> {
  const formData = new FormData();
  formData.append("file", blob, "voice_recording.wav");
  if (interimTranscript) {
    formData.append("interim_transcript", interimTranscript);
  }
  if (languageHint) {
    formData.append("language_hint", languageHint);
  }
  const res = await fetch("/api/voice/process", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Voice processing failed: ${res.statusText}`);
  }
  return res.json();
}

export async function translateVoiceAudio(
  text: string,
  sourceLanguage?: string
): Promise<{ original_text: string; english_translation: string; source_language: string; confidence: number }> {
  return apiPost("/voice/translate", {
    text,
    source_language: sourceLanguage,
  });
}

export async function analyzeAudioBlob(blob: Blob): Promise<AudioAnalysisResponse> {
  const formData = new FormData();
  formData.append("file", blob, "recording.wav");
  const res = await fetch("/api/audio/analyze", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Audio analysis failed: ${res.statusText}`);
  }
  return res.json();
}

export async function submitEvidenceFeedback(payload: {
  source_report_id: string;
  target_report_id: string;
  action: string;
  user_notes?: string;
}): Promise<{ status: string }> {
  return apiPost("/evidence/feedback", payload);
}

// ---------- Visual constants ----------
export const LEVEL_STYLES: Record<Level, { label: string; badge: string; dot: string; hex: string; text: string }> = {
  critical: { label: "Critical", badge: "bg-rose-500/15 text-rose-300 border-rose-500/30", dot: "bg-rose-500", hex: "#F43F5E", text: "text-rose-300" },
  high: { label: "High", badge: "bg-amber-500/15 text-amber-300 border-amber-500/30", dot: "bg-amber-500", hex: "#F59E0B", text: "text-amber-300" },
  medium: { label: "Medium", badge: "bg-violet-500/15 text-violet-300 border-violet-500/30", dot: "bg-violet-400", hex: "#A78BFA", text: "text-violet-300" },
  low: { label: "Low", badge: "bg-teal-500/15 text-teal-300 border-teal-500/30", dot: "bg-teal-400", hex: "#2DD4BF", text: "text-teal-300" },
};

export const STATUS_STYLES: Record<Status, { label: string; badge: string }> = {
  open: { label: "Open", badge: "bg-sky-500/12 text-sky-300 border-sky-500/30" },
  in_progress: { label: "In progress", badge: "bg-violet-500/12 text-violet-300 border-violet-500/30" },
  resolved: { label: "Resolved", badge: "bg-emerald-500/12 text-emerald-300 border-emerald-500/30" },
};

export const CATEGORY_COLORS: Record<string, string> = {
  "Roads & Potholes": "#8B5CF6",
  "Water Supply": "#38BDF8",
  "Drainage & Flooding": "#14B8A6",
  "Garbage & Sanitation": "#A3E635",
  Streetlights: "#FBBF24",
  "Traffic & Signals": "#F43F5E",
  "Trees & Parks": "#34D399",
  "Power & Electrical": "#FB923C",
  "General Civic": "#94A3B8",
};

export const LANGUAGES = [
  { code: "auto", native: "✨ Auto Detect", label: "All 20 Languages", short: "AUTO", flag: "🌐" },
  { code: "kn-IN", native: "ಕನ್ನಡ", label: "Kannada", short: "KN", flag: "🇮🇳" },
  { code: "hi-IN", native: "हिन्दी", label: "Hindi", short: "HI", flag: "🇮🇳" },
  { code: "en-IN", native: "English", label: "English", short: "EN", flag: "🇬🇧" },
  { code: "ta-IN", native: "தமிழ்", label: "Tamil", short: "TA", flag: "🇮🇳" },
  { code: "te-IN", native: "తెలుగు", label: "Telugu", short: "TE", flag: "🇮🇳" },
  { code: "ml-IN", native: "മലയാളം", label: "Malayalam", short: "ML", flag: "🇮🇳" },
  { code: "mr-IN", native: "मराठी", label: "Marathi", short: "MR", flag: "🇮🇳" },
  { code: "bn-IN", native: "বাংলা", label: "Bengali", short: "BN", flag: "🇮🇳" },
  { code: "gu-IN", native: "ગુજરાતી", label: "Gujarati", short: "GU", flag: "🇮🇳" },
  { code: "pa-IN", native: "ਪੰਜਾਬੀ", label: "Punjabi", short: "PA", flag: "🇮🇳" },
  { code: "ur-IN", native: "اردو", label: "Urdu", short: "UR", flag: "🇮🇳" },
  { code: "fr-FR", native: "Français", label: "French", short: "FR", flag: "🇫🇷" },
  { code: "es-ES", native: "Español", label: "Spanish", short: "ES", flag: "🇪🇸" },
  { code: "de-DE", native: "Deutsch", label: "German", short: "DE", flag: "🇩🇪" },
  { code: "it-IT", native: "Italiano", label: "Italian", short: "IT", flag: "🇮🇹" },
  { code: "ja-JP", native: "日本語", label: "Japanese", short: "JA", flag: "🇯🇵" },
  { code: "ko-KR", native: "한국어", label: "Korean", short: "KO", flag: "🇰🇷" },
  { code: "zh-CN", native: "中文", label: "Chinese", short: "ZH", flag: "🇨🇳" },
  { code: "ar-SA", native: "العربية", label: "Arabic", short: "AR", flag: "🇸🇦" },
  { code: "ru-RU", native: "Русский", label: "Russian", short: "RU", flag: "🇷🇺" },
] as const;

export const LANGUAGE_SHORT: Record<string, string> = {
  auto: "AUTO",
  "kn-IN": "KN",
  "hi-IN": "HI",
  "en-IN": "EN",
  "ta-IN": "TA",
  "te-IN": "TE",
  "ml-IN": "ML",
  "mr-IN": "MR",
  "bn-IN": "BN",
  "gu-IN": "GU",
  "pa-IN": "PA",
  "ur-IN": "UR",
  "fr-FR": "FR",
  "es-ES": "ES",
  "de-DE": "DE",
  "it-IT": "IT",
  "ja-JP": "JA",
  "ko-KR": "KO",
  "zh-CN": "ZH",
  "ar-SA": "AR",
  "ru-RU": "RU",
};

export interface DemoClip {
  id: string;
  lang: string;
  title: string;
  transcript: string;
  translation: string;
  ward: string;
  duration: string;
}

export const DEMO_CLIPS: DemoClip[] = [
  {
    id: "demo-1",
    lang: "kn-IN",
    title: "Indiranagar pothole",
    transcript:
      "ಇಂದಿರಾನಗರ 100 ಫೀಟ್ ರೋಡ್‌ನಲ್ಲಿ ಮಳೆ ನೀರಿನಿಂದ ದೊಡ್ಡ ಗುಂಡಿ ಬಿದ್ದಿದೆ, ಬೈಕ್ ಸವಾರರು ಬೀಳುತ್ತಿದ್ದಾರೆ, ದಯವಿಟ್ಟು ತಕ್ಷಣ ರಿಪೇರಿ ಮಾಡಿ.",
    translation: "Deep pothole on Indiranagar 100ft Road after rain, bike riders are falling. Please repair urgently.",
    ward: "Indiranagar",
    duration: "0:09",
  },
  {
    id: "demo-2",
    lang: "hi-IN",
    title: "Silk Board pipeline burst",
    transcript:
      "सिल्क बोर्ड फ्लाईओवर के पास मुख्य पानी की पाइपलाइन टूट गई है और सारा पानी सड़क पर बह रहा है, भारी ट्रैफिक जाम लगा है।",
    translation: "Main water pipeline burst near Silk Board flyover, water flooding the road, heavy traffic jam.",
    ward: "Silk Board",
    duration: "0:08",
  },
  {
    id: "demo-3",
    lang: "en-IN",
    title: "Whitefield streetlights out",
    transcript:
      "Near ITPL gate two in Whitefield, five streetlights have been off for three days. The stretch is completely dark and unsafe for women walking home at night.",
    translation: "",
    ward: "Whitefield",
    duration: "0:11",
  },
  {
    id: "demo-4",
    lang: "kn-IN",
    title: "Jayanagar garbage pile",
    transcript: "ಜಯನಗರ 4ನೇ ಬ್ಲಾಕ್ ಕಾಂಪ್ಲೆಕ್ಸ್ ಹಿಂಭಾಗದಲ್ಲಿ ಕಸ ತುಂಬಿದೆ, ದುರ್ವಾಸನೆ ಬರುತ್ತಿದೆ, ಸೊಳ್ಳೆಗಳ ಕಾಟ ಹೆಚ್ಚಾಗಿದೆ.",
    translation: "Garbage overflowing behind Jayanagar 4th Block complex, foul smell and mosquitoes.",
    ward: "Jayanagar",
    duration: "0:07",
  },
];

export const BENGALURU_CENTER: [number, number] = [12.9716, 77.6146];
export const CARTO_DARK = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
