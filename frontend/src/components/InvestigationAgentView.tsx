import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Mic,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ChecklistItem {
  id: string;
  title: string;
  subtitle: string;
  completed: boolean;
}

export default function InvestigationAgentView() {
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    {
      id: "sensor-corr",
      title: "Compare nearby acoustic sensors",
      subtitle: "Sensor correlation",
      completed: true,
    },
    {
      id: "zone-rep",
      title: "Review reports from the same zone",
      subtitle: "Community signal",
      completed: true,
    },
    {
      id: "field-insp",
      title: "Confirm a field inspection owner",
      subtitle: "Response handoff",
      completed: false,
    },
  ]);

  const [activeHypothesis, setActiveHypothesis] = useState<string | null>(null);
  const [followUpPrompt, setFollowUpPrompt] = useState("");
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);

  const completedCount = checklist.filter((item) => item.completed).length;

  const toggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleCreateFollowUp = () => {
    toast.success("Follow-up action dispatched to BBMP Ward Engineering Team!");
  };

  return (
    <div className="space-y-6 pt-2" data-testid="investigation-agent-view">
      {/* Page Header: Investigation agent + Create follow-up button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-white">
            Investigation agent
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            A structured review of the selected acoustic signal, supporting evidence, and suggested next steps.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateFollowUp}
          className="flex items-center gap-2 rounded-2xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-5 py-2.5 text-sm font-semibold shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all hover:scale-[1.02] cursor-pointer"
        >
          <Check className="size-4" />
          <span>Create follow-up</span>
        </button>
      </div>

      {/* Grid: Unusual Acoustic Activity (Left) + Investigation Checklist (Right) */}
      <div className="grid grid-cols-12 gap-5">
        {/* Left Card: Unusual acoustic activity [High] */}
        <div className="col-span-12 lg:col-span-8 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)] space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles className="size-4.5 text-cyan-400" />
              <h3 className="font-heading text-base font-bold text-white tracking-tight">
                Unusual acoustic activity
              </h3>
            </div>

            <span className="rounded-full border border-rose-500/50 bg-rose-950/40 px-3.5 py-0.5 text-xs font-semibold text-rose-400">
              High
            </span>
          </div>

          {/* Description Paragraph */}
          <p className="text-sm text-slate-300 leading-relaxed font-sans">
            A repeating low-frequency vibration aligns with late-night traffic and a nearby public works site. The pattern is stronger than the zone baseline and has been reported by three independent sensors.
          </p>

          {/* 3 Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            {/* Metric 1: CONFIDENCE */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#080d19] p-4 space-y-1">
              <span className="block text-[10px] font-mono uppercase text-slate-500">
                CONFIDENCE
              </span>
              <span className="block font-heading text-2xl font-extrabold text-white">
                92%
              </span>
            </div>

            {/* Metric 2: EVIDENCE LINKS */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#080d19] p-4 space-y-1">
              <span className="block text-[10px] font-mono uppercase text-slate-500">
                EVIDENCE LINKS
              </span>
              <span className="block font-heading text-2xl font-extrabold text-white">
                6
              </span>
            </div>

            {/* Metric 3: FIRST DETECTED */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#080d19] p-4 space-y-1">
              <span className="block text-[10px] font-mono uppercase text-slate-500">
                FIRST DETECTED
              </span>
              <span className="block font-heading text-2xl font-extrabold text-white">
                18:42
              </span>
            </div>
          </div>

          {/* Working hypothesis box */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#080d19] p-4 flex items-center justify-between gap-4 shadow-inner">
            <div className="space-y-0.5">
              <span className="block text-sm font-bold text-white">
                Working hypothesis
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                The acoustic event may indicate a local infrastructure fault.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveHypothesis("Local infrastructure fault");
                toast.info("Hypothesis: Acoustic correlation indicates pipe cavity resonance.");
              }}
              className="rounded-full border border-amber-500/60 text-amber-300 hover:bg-amber-500/10 px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer flex-shrink-0"
            >
              Review
            </button>
          </div>

          {/* Competing explanation box */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#080d19] p-4 flex items-center justify-between gap-4 shadow-inner">
            <div className="space-y-0.5">
              <span className="block text-sm font-bold text-white">
                Competing explanation
              </span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scheduled maintenance and passing vehicles remain possible.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveHypothesis("Scheduled maintenance");
                toast.info("Hypothesis: Night freight transit vibration corroborated by traffic sensors.");
              }}
              className="rounded-full border border-teal-500/60 text-teal-300 hover:bg-teal-500/10 px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer flex-shrink-0"
            >
              Consider
            </button>
          </div>
        </div>

        {/* Right Card: Investigation checklist (2 / 3) */}
        <div className="col-span-12 lg:col-span-4 rounded-3xl border border-slate-800/80 bg-[#0b1324] p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)] flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            {/* Header: Investigation checklist (2 / 3) */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4.5 text-cyan-400" />
                <h3 className="font-heading text-base font-bold text-white tracking-tight">
                  Investigation checklist
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400 font-semibold">
                {completedCount} / {checklist.length}
              </span>
            </div>

            {/* Checklist Items */}
            <div className="space-y-3.5">
              {checklist.map((item) => {
                const isCompleted = item.completed;
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleChecklist(item.id)}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border p-4 transition-all cursor-pointer",
                      isCompleted
                        ? "border-slate-800/80 bg-[#080d19] hover:border-slate-700"
                        : "border-slate-800/80 bg-[#080d19] hover:border-cyan-500/40"
                    )}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={cn(
                          "flex size-8 items-center justify-center rounded-full border flex-shrink-0",
                          isCompleted
                            ? "bg-[#091b26] text-teal-400 border-teal-500/40"
                            : "bg-slate-900 text-slate-500 border-slate-700"
                        )}
                      >
                        {isCompleted ? <Check className="size-4" /> : <Clock className="size-4 text-cyan-400" />}
                      </div>
                      <div className="space-y-0.5">
                        <span className="block text-sm font-bold text-white">
                          {item.title}
                        </span>
                        <span className="block text-xs text-slate-400 font-mono">
                          {item.subtitle}
                        </span>
                      </div>
                    </div>

                    {/* Checkbox indicator */}
                    <div
                      className={cn(
                        "flex size-5 items-center justify-center rounded border transition-colors",
                        isCompleted
                          ? "bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_8px_#22d3ee]"
                          : "border-slate-600 bg-slate-900"
                      )}
                    >
                      {isCompleted && <Check className="size-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Adaptive Voice Agent Ask Box */}
          <div className="rounded-2xl border border-indigo-500/25 bg-[#080d19] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-cyan-300 font-semibold flex items-center gap-1.5">
                <Mic className="size-3 text-cyan-400" /> Adaptive Investigation Query
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ask agent: 'Is nearby water flow related?'"
                value={followUpPrompt}
                onChange={(e) => setFollowUpPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && followUpPrompt.trim()) {
                    toast.success("Agent synthesized hypothesis from 6 multi-modal records.");
                    setFollowUpPrompt("");
                  }
                }}
                className="flex-1 rounded-xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => {
                  if (followUpPrompt.trim()) {
                    toast.success("Agent synthesized hypothesis from 6 multi-modal records.");
                    setFollowUpPrompt("");
                  }
                }}
                className="flex size-8 items-center justify-center rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
              >
                <Send className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
