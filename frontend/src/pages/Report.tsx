import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Cpu,
  Crosshair,
  Link2,
  Loader2,
  MapPin,
  Send,
  ShieldAlert,
  Sparkles,
  Waves,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import VoiceCapture from "@/components/VoiceCapture";
import LocationPicker from "@/components/LocationPicker";
import PriorityBreakdown from "@/components/PriorityBreakdown";
import VoiceInvestigationDialog from "@/components/VoiceInvestigationDialog";
import { apiPost, ApiError } from "@/lib/api";
import { BENGALURU_CENTER, LEVEL_STYLES, useAnalyze, useDebounced, useInvalidateCivic, useMeta } from "@/lib/civic";
import type { DemoClip } from "@/lib/civic";
import type {
  AudioAnalysisResponse,
  InvestigationDialogRequest,
  InvestigationDialogResponse,
  InvestigationTurn,
  Report,
  ReportCreate,
  VoiceProcessResponse,
  Ward,
} from "@/lib/types";
import { queueOfflineReport } from "@/lib/offlineQueue";
import { cn } from "@/lib/utils";

interface LatLng {
  lat: number;
  lng: number;
}

function nearestWard(wards: Ward[], p: LatLng): Ward | undefined {
  let best: Ward | undefined;
  let bestD = Infinity;
  for (const w of wards) {
    const d = (w.lat - p.lat) ** 2 + (w.lng - p.lng) ** 2;
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

const SEVERITY_LABEL = ["", "Very low", "Low", "Moderate", "High", "Critical"];

export default function ReportPage() {
  const [language, setLanguage] = useState("en-IN");
  const [transcript, setTranscript] = useState("");
  const [source, setSource] = useState<"voice" | "text" | "demo">("text");
  const [ward, setWard] = useState("");
  const [pin, setPin] = useState<LatLng | null>(null);
  const [categoryOverride, setCategoryOverride] = useState("auto");
  const [result, setResult] = useState<Report | null>(null);

  // Acoustic AI Lab & Investigation state
  const [acousticAnalysis, setAcousticAnalysis] = useState<AudioAnalysisResponse | null>(null);
  const [voiceIntelligence, setVoiceIntelligence] = useState<VoiceProcessResponse | null>(null);
  const [investigation, setInvestigation] = useState<InvestigationDialogResponse | null>(null);
  const [investigationHistory, setInvestigationHistory] = useState<InvestigationTurn[]>([]);

  useEffect(() => {
    try {
      const pendingText = sessionStorage.getItem("civic_pending_voice_transcript");
      const pendingLang = sessionStorage.getItem("civic_pending_voice_lang");
      if (pendingText) {
        setTranscript(pendingText);
        setSource("voice");
        if (pendingLang) setLanguage(pendingLang);
        sessionStorage.removeItem("civic_pending_voice_transcript");
        sessionStorage.removeItem("civic_pending_voice_lang");
      }
    } catch {
      // ignore
    }
  }, []);

  const { data: meta } = useMeta();
  const wards = meta?.wards ?? [];
  const debounced = useDebounced(transcript, 500);
  const { data: analysis, isFetching: analyzing } = useAnalyze(debounced);
  const invalidate = useInvalidateCivic();

  const effectiveWard = ward || analysis?.ward || "";
  const wardObj = wards.find((w) => w.name === effectiveWard);
  const point: LatLng = pin ?? (wardObj ? { lat: wardObj.lat, lng: wardObj.lng } : { lat: BENGALURU_CENTER[0], lng: BENGALURU_CENTER[1] });
  const categoryLabels = useMemo<Record<string, string>>(
    () => ({
      auto: analysis ? `Auto · ${analysis.category}` : "Auto-detect",
      ...Object.fromEntries((meta?.categories ?? []).map((c) => [c, c])),
    }),
    [analysis, meta],
  );

  // Investigation dialog mutation
  const investigateMutation = useMutation({
    mutationFn: (body: InvestigationDialogRequest) => apiPost<InvestigationDialogResponse>("/investigate/dialog", body),
    onSuccess: (data) => {
      setInvestigation(data);
    },
    onError: () => {
      // Non-blocking fallback
    },
  });

  // Trigger adaptive investigation when transcript or acoustic data updates
  useEffect(() => {
    if (transcript.trim().length >= 8) {
      investigateMutation.mutate({
        transcript,
        audio_event: acousticAnalysis?.primary_event,
        audio_confidence: acousticAnalysis?.primary_confidence,
        ward: effectiveWard,
        history: investigationHistory,
        language,
      });
    }
  }, [debounced, acousticAnalysis, effectiveWard, language]);

  const handleInvestigationAnswer = (answer: string, key?: string | null) => {
    const questionText = investigation?.localized_prompt || investigation?.next_question || "Clarification question";
    const newTurn: InvestigationTurn = { question: questionText, answer, key };
    const updatedHistory = [...investigationHistory, newTurn];
    setInvestigationHistory(updatedHistory);

    // Append clarification to transcript seamlessly
    setTranscript((prev) => `${prev}. ${answer}`);

    investigateMutation.mutate({
      transcript: `${transcript}. ${answer}`,
      audio_event: acousticAnalysis?.primary_event,
      audio_confidence: acousticAnalysis?.primary_confidence,
      ward: effectiveWard,
      history: updatedHistory,
      language,
    });
  };

  const submit = useMutation({
    mutationFn: async (body: ReportCreate) => {
      // Offline fallback
      if (!navigator.onLine) {
        queueOfflineReport(body, acousticAnalysis?.primary_event);
        toast.info("Offline mode detected. Report saved in local outbox queue.");
        return null;
      }
      return apiPost<Report>("/reports", body);
    },
    onSuccess: async (rep) => {
      if (rep) {
        setResult(rep);
        await invalidate();
        toast.success(`Report filed · transparent priority score ${rep.priority_score}/100`);
      }
    },
    onError: (err) => {
      const detail =
        err instanceof ApiError && err.body && typeof err.body === "object" && "detail" in err.body
          ? String((err.body as { detail: unknown }).detail)
          : "";
      toast.error(detail && !detail.startsWith("[") ? detail : "Could not submit report. Check the description and ward.");
    },
  });

  const canSubmit = transcript.trim().length >= 5 && !!effectiveWard && !submit.isPending;

  const onDemoClip = (clip: DemoClip) => {
    setLanguage(clip.lang);
    setWard(clip.ward);
    if (clip.title.toLowerCase().includes("pipeline") || clip.transcript.includes("ನೀರು")) {
      setCategoryOverride("Water Supply");
    } else if (clip.title.toLowerCase().includes("garbage") || clip.transcript.includes("ಕಸ")) {
      setCategoryOverride("Garbage & Sanitation");
    } else if (clip.title.toLowerCase().includes("streetlight")) {
      setCategoryOverride("Streetlights");
    } else {
      setCategoryOverride("Roads & Potholes");
    }
    setPin(null);
    setResult(null);
    setInvestigationHistory([]);
  };

  const pickPoint = (p: LatLng) => {
    setPin(p);
    const w = nearestWard(wards, p);
    if (w) setWard(w.name);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => pickPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast.error("Couldn't read your location — pick the ward or tap the map."),
      { timeout: 8000 },
    );
  };

  const reset = () => {
    setTranscript("");
    setWard("");
    setPin(null);
    setCategoryOverride("auto");
    setSource("text");
    setResult(null);
    setAcousticAnalysis(null);
    setInvestigation(null);
    setInvestigationHistory([]);
  };

  const onSubmit = () => {
    if (!canSubmit) return;
    submit.mutate({
      description: transcript.trim(),
      ward: effectiveWard,
      lat: point.lat,
      lng: point.lng,
      language,
      source,
      category: categoryOverride === "auto" ? null : categoryOverride,
      audio_event: acousticAnalysis?.primary_event,
      audio_confidence: acousticAnalysis?.primary_confidence,
      audio_embedding: acousticAnalysis?.embedding,
      acoustic_quality: acousticAnalysis?.quality,
      investigation_notes: investigationHistory,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5" data-testid="report-page">
      <div>
        <div className="label-mono">Citizen Voice & Acoustic AI Lab</div>
        <h1 className="font-heading text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl">Report a civic issue</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">
          Speak in Kannada, Hindi or English. Pretrained neural acoustic models verify sound events and an adaptive AI investigator clarifies hazards.
        </p>
      </div>

      {/* 1. FULL-WIDTH VOICE INTELLIGENCE COCKPIT (MATCHING SCREENSHOT 2) */}
      <div className="space-y-5">
        <VoiceCapture
          language={language}
          onLanguageChange={setLanguage}
          transcript={transcript}
          onTranscriptChange={(text, src) => {
            setTranscript(text);
            setSource(src);
            setResult(null);
          }}
          onDemoClip={onDemoClip}
          acousticAnalysis={acousticAnalysis}
          onAcousticAnalysis={setAcousticAnalysis}
          voiceIntelligence={voiceIntelligence}
          onVoiceIntelligence={(vData) => {
            setVoiceIntelligence(vData);
            if (vData) {
              if (vData.detected_language) setLanguage(vData.detected_language);
              if (vData.extracted_entities) {
                const cat = vData.extracted_entities.issue_category || "";
                if (cat.includes("Water")) setCategoryOverride("Water Supply");
                else if (cat.includes("Road")) setCategoryOverride("Roads & Potholes");
                else if (cat.includes("Electrical")) setCategoryOverride("Power & Electrical");
                else if (cat.includes("Drainage")) setCategoryOverride("Drainage & Flooding");
                else if (cat.includes("Garbage")) setCategoryOverride("Garbage & Sanitation");
                else if (cat.includes("Streetlight")) setCategoryOverride("Streetlights");

                if (vData.extracted_entities.extracted_location && !ward) {
                  const loc = vData.extracted_entities.extracted_location.toLowerCase();
                  const cleanLoc = loc.replace("ward", "").trim();
                  const matchedWard = wards.find(
                    (w) => loc.includes(w.name.toLowerCase()) || (cleanLoc && w.name.toLowerCase().includes(cleanLoc))
                  );
                  if (matchedWard) setWard(matchedWard.name);
                }
              }
            }
          }}
          onConfirmTranscript={() => {
            // Scroll gently to location & submit section
            const el = document.getElementById("confirm-location-section");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
          nextQuestion={investigation?.localized_prompt || investigation?.next_question || undefined}
          onStartInvestigation={() => {
            if (transcript.trim().length >= 5) {
              investigateMutation.mutate({
                transcript: transcript.trim(),
                audio_event: acousticAnalysis?.primary_event,
                audio_confidence: acousticAnalysis?.primary_confidence,
                ward: effectiveWard,
                history: investigationHistory,
                language,
              });
            }
          }}
        />

        {/* Adaptive Voice Investigation Agent Dialog */}
        {transcript.trim().length >= 8 && (
          <VoiceInvestigationDialog
            investigation={investigation}
            history={investigationHistory}
            isInvestigating={investigateMutation.isPending}
            language={language}
            onAnswer={handleInvestigationAnswer}
          />
        )}

        {/* 2. CONFIRM LOCATION & SUBMIT REPORT PANEL */}
        <section
          id="confirm-location-section"
          className="rounded-3xl border border-slate-800 bg-[#080e1e]/90 p-5 sm:p-7 shadow-xl space-y-5"
          data-testid="location-panel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div>
              <div className="label-mono flex items-center gap-1.5 text-cyan-400">
                <MapPin className="size-3 text-cyan-400" /> Step 2: Confirm Location & Submit
              </div>
              <h3 className="font-heading text-xl font-bold text-white mt-0.5">
                Verify incident location on municipal map
              </h3>
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={useMyLocation}
              data-testid="use-my-location-button"
              className="text-teal-300 hover:text-teal-200 border border-teal-500/30 bg-teal-950/30"
            >
              <Crosshair className="size-3.5" /> Use my location
            </Button>
          </div>

          <div className="grid grid-cols-12 gap-5">
            {/* Left: Map Picker */}
            <div className="col-span-12 lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>Interactive Geo-Spatial Anchor</span>
                <span>Bengaluru BBMP Corridor</span>
              </div>
              <LocationPicker point={point} onPick={pickPoint} />
            </div>

            {/* Right: Ward, Category, and Final Submission */}
            <div className="col-span-12 lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono text-slate-400 uppercase">Assigned Ward</label>
                  <Select
                    value={effectiveWard || "none"}
                    onValueChange={(v: string) => {
                      setWard(v === "none" ? "" : v);
                      setPin(null);
                    }}
                  >
                    <SelectTrigger className="w-full bg-[#050914] border-slate-800 text-slate-200" data-testid="ward-select">
                      <SelectValue>{(v) => (v === "none" ? "Select ward" : (v as string))}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" disabled>Select ward</SelectItem>
                      {wards.map((w) => (
                        <SelectItem key={w.name} value={w.name} data-testid={`ward-option-${w.name.toLowerCase().replace(/\s+/g, "-")}`}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-slate-400 uppercase">Category Classification</label>
                  <Select value={categoryOverride} onValueChange={(v: string) => setCategoryOverride(v)}>
                    <SelectTrigger className="w-full bg-[#050914] border-slate-800 text-slate-200" data-testid="category-select">
                      <SelectValue>{(v) => categoryLabels[v as string] ?? (v as string)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {analysis && debounced.trim().length >= 5 && (
                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3 space-y-1 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>Neural Severity Level:</span>
                      <span className="font-bold text-amber-400">{analysis.severity}/5 · {SEVERITY_LABEL[analysis.severity]}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Acoustic Confidence:</span>
                      <span className="font-bold text-cyan-300">{Math.round(analysis.confidence * 100)}%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  onClick={onSubmit}
                  disabled={!canSubmit}
                  className="h-12 w-full gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-teal-400 text-base font-bold text-white shadow-[0_0_30px_rgba(6,182,212,0.4)] transition-[transform,opacity] duration-200 hover:brightness-110 disabled:opacity-40 cursor-pointer"
                  data-testid="submit-report-button"
                >
                  {submit.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Submit verified report
                </Button>
                {!effectiveWard && transcript.trim().length >= 5 && (
                  <p className="text-center text-xs text-amber-300/90 font-mono" data-testid="ward-required-hint">
                    Select a ward or tap the map to confirm the location.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {result && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border-teal-500/30 p-5 sm:p-6 space-y-6"
          data-testid="submission-result"
        >
          <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="flex items-center gap-2 text-teal-300">
                <CheckCircle2 className="size-5" /> <span className="font-medium">Report Verified & Filed</span>
              </div>
              <h3 className="mt-2 font-heading text-2xl font-bold text-slate-50" data-testid="result-title">
                {result.title}
              </h3>
              <div className="mt-3 flex items-end gap-3">
                <div className="font-heading text-6xl font-black text-slate-50" data-testid="result-priority-score">
                  {result.priority_score}
                </div>
                <div className="pb-2">
                  <span
                    className={cn("rounded-md border px-2 py-0.5 font-mono text-[11px] uppercase", LEVEL_STYLES[result.priority_level].badge)}
                    data-testid="result-priority-level"
                  >
                    {LEVEL_STYLES[result.priority_level].label}
                  </span>
                  <div className="mt-1 text-xs text-slate-500">transparent priority / 100</div>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                {result.category} · {result.ward}
                {result.recurring ? " · recurring issue in this ward" : ""}
              </p>

              {result.audio_event && (
                <div className="mt-3 flex items-center gap-2 text-xs font-mono text-teal-300 bg-teal-500/10 border border-teal-500/25 rounded-lg px-2.5 py-1">
                  <Waves className="size-3.5" />
                  <span>Acoustic Event: {result.audio_event} ({Math.round((result.audio_confidence || 0.85) * 100)}%)</span>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/"
                  className={cn(buttonVariants({ variant: "default" }), "bg-violet-500 text-white hover:bg-violet-400")}
                  data-testid="result-view-dashboard-link"
                >
                  View in Command Center
                </Link>
                <Button variant="outline" onClick={reset} data-testid="result-new-report-button">
                  File another report
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-4">
                <div className="label-mono mb-3">Transparent priority breakdown</div>
                <PriorityBreakdown factors={result.factors} />
              </div>

              {/* Evidence Fusion Links Preview */}
              {result.linked_reports && result.linked_reports.length > 0 && (
                <div className="rounded-xl border border-teal-500/20 bg-slate-900/60 p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-teal-300">
                    <Link2 className="size-4" /> Evidence Fusion: {result.linked_reports.length} Linked Incident(s) Detected
                  </div>
                  <div className="space-y-2">
                    {result.linked_reports.slice(0, 2).map((link, i) => (
                      <div key={i} className="rounded-lg bg-slate-950/60 border border-slate-800 p-2 text-xs">
                        <div className="flex justify-between items-center text-slate-300 font-medium">
                          <span>{link.target_title || "Linked Incident"}</span>
                          <span className="text-teal-400 font-mono">{link.fusion_pct}% Corroborated</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{link.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.section>
      )}
    </div>
  );
}
