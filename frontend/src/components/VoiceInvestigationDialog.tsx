import { useEffect, useState } from "react";
import { Bot, CheckCircle2, HelpCircle, Loader2, Mic, Send, Sparkles, Volume2, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InvestigationDialogResponse, InvestigationTurn } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  investigation: InvestigationDialogResponse | null;
  history: InvestigationTurn[];
  isInvestigating: boolean;
  language: string;
  onAnswer: (answer: string, key?: string | null) => void;
  onComplete?: () => void;
}

export default function VoiceInvestigationDialog({
  investigation,
  history,
  isInvestigating,
  language,
  onAnswer,
  onComplete,
}: Props) {
  const [userText, setUserText] = useState("");
  const [speaking, setSpeaking] = useState(false);

  // Play question via Web SpeechSynthesis when a new question arrives
  useEffect(() => {
    if (!investigation || investigation.is_complete || !investigation.localized_prompt) return;

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(investigation.localized_prompt);
      utterance.lang = language || "en-IN";
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }

    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [investigation?.localized_prompt, language]);

  const speakPromptAgain = () => {
    if (!investigation?.localized_prompt) return;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(investigation.localized_prompt);
      utterance.lang = language || "en-IN";
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSendText = () => {
    if (!userText.trim()) return;
    onAnswer(userText.trim(), investigation?.question_key);
    setUserText("");
  };

  if (!investigation) return null;

  const certaintyPct = Math.round((1 - investigation.uncertainty_score) * 100);

  return (
    <div
      className="glass rounded-2xl border border-violet-500/30 p-4 space-y-4 shadow-[0_4px_24px_rgba(139,92,246,0.15)]"
      data-testid="voice-investigation-agent"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-teal-400 text-white shadow-sm">
            <Bot className="size-4" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold text-slate-100 flex items-center gap-2">
              Adaptive Voice Investigation Agent
              <span className="rounded-full bg-teal-500/15 border border-teal-500/30 px-2 py-0.5 text-[10px] font-mono font-medium text-teal-300">
                Active Assessment
              </span>
            </h3>
            <p className="text-xs text-slate-400">Dynamically cross-examines audio events, speech transcript, and hazard uncertainty</p>
          </div>
        </div>

        {/* Certainty & Progress Gauge */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] font-mono text-slate-400">Certainty Score</div>
            <div className="text-xs font-mono font-semibold text-teal-300">{certaintyPct}% Verified</div>
          </div>
          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-800 border border-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-400 transition-all duration-500"
              style={{ width: `${certaintyPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Acoustic Note / Divergence Alert */}
      {investigation.acoustic_note && (
        <div className="flex items-start gap-2.5 rounded-xl bg-violet-500/10 border border-violet-500/25 p-2.5 text-xs text-violet-200">
          <Waves className="size-4 text-violet-400 mt-0.5 flex-shrink-0" />
          <div>
            <strong className="font-semibold text-violet-300">Acoustic Cross-Corroboration: </strong>
            <span>{investigation.acoustic_note}</span>
          </div>
        </div>
      )}

      {/* Investigation Turns History */}
      {history.length > 0 && (
        <div className="space-y-2 border-b border-slate-800 pb-3 max-h-48 overflow-y-auto">
          {history.map((turn, i) => (
            <div key={i} className="rounded-lg bg-slate-900/60 p-2.5 text-xs space-y-1 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-slate-400 font-medium">
                <Bot className="size-3 text-violet-400" />
                <span>{turn.question}</span>
              </div>
              <div className="flex items-center gap-1.5 text-teal-300 font-semibold pl-4">
                <CheckCircle2 className="size-3 text-teal-400" />
                <span>{turn.answer}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Current Dynamic Follow-up Question */}
      {!investigation.is_complete && investigation.localized_prompt ? (
        <div className="rounded-xl bg-slate-900/90 border border-teal-500/30 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex size-2 rounded-full bg-teal-400 animate-pulse" />
                <span className="text-[11px] font-mono font-medium text-teal-300 uppercase tracking-wide">
                  Investigation Question ({investigation.turns_completed + 1}/3)
                </span>
                {speaking && (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-violet-300 animate-pulse">
                    <Volume2 className="size-3" /> Speaking…
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-100 leading-relaxed">
                "{investigation.localized_prompt}"
              </p>
            </div>

            <button
              type="button"
              onClick={speakPromptAgain}
              className="flex size-8 flex-shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              title="Repeat voice question"
            >
              <Volume2 className="size-4" />
            </button>
          </div>

          {/* Quick-reply options */}
          {investigation.suggested_options && investigation.suggested_options.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400">Quick Voice Responses:</div>
              <div className="flex flex-wrap gap-2">
                {investigation.suggested_options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isInvestigating}
                    onClick={() => onAnswer(opt, investigation.question_key)}
                    className="rounded-lg bg-slate-800/80 hover:bg-violet-600/20 border border-slate-700 hover:border-violet-500/50 px-3 py-1.5 text-xs text-slate-200 transition-colors hover:text-white"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Custom text/voice reply input */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              placeholder="Or type/speak specific details…"
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendText()}
              className="flex-1 rounded-lg bg-slate-950 border border-slate-700/80 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
            <Button
              type="button"
              size="sm"
              disabled={!userText.trim() || isInvestigating}
              onClick={handleSendText}
              className="h-8 gap-1.5 bg-gradient-to-r from-violet-600 to-teal-500 px-3 text-xs text-white"
            >
              {isInvestigating ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
              Answer
            </Button>
          </div>
        </div>
      ) : null}

      {/* Plausible Hypotheses Comparison */}
      {(investigation.working_hypothesis || investigation.competing_explanation) && (
        <div className="space-y-2 rounded-xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Sparkles className="size-3 text-cyan-400" />
            EVIDENCE HYPOTHESIS COMPARISON (ZERO-HALLUCINATION)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {investigation.working_hypothesis && (
              <div className="rounded-lg bg-cyan-950/40 border border-cyan-800/40 p-2.5 space-y-1">
                <span className="text-[10px] font-mono text-cyan-300 font-bold uppercase block">
                  Working Hypothesis (Unverified)
                </span>
                <p className="text-slate-200 text-[11px] leading-relaxed">
                  {investigation.working_hypothesis}
                </p>
              </div>
            )}
            {investigation.competing_explanation && (
              <div className="rounded-lg bg-slate-950/60 border border-slate-800 p-2.5 space-y-1">
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase block">
                  Competing Explanation
                </span>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  {investigation.competing_explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Investigation Complete or In Progress Brief */}
      {investigation.is_complete ? (
        <div className="space-y-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 p-3.5 text-emerald-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-400" />
              <div>
                <div className="text-xs font-bold">Investigation Complete · Ready to Dispatch</div>
                <div className="text-[11px] text-emerald-400/80 font-mono">
                  Multi-turn citizen testimony & acoustic signals verified with {certaintyPct}% certainty.
                </div>
              </div>
            </div>
            {onComplete && (
              <Button
                type="button"
                size="sm"
                onClick={onComplete}
                className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Dispatch
              </Button>
            )}
          </div>

          {/* Final Investigation Brief */}
          {investigation.investigation_brief && (
            <div className="rounded-lg bg-emerald-950/60 border border-emerald-600/30 p-2.5 text-xs text-slate-200 leading-relaxed font-sans">
              <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block mb-1">
                Structured Investigation Brief:
              </span>
              {investigation.investigation_brief}
            </div>
          )}

          {/* Recommended Verification Steps */}
          {investigation.recommended_steps && investigation.recommended_steps.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold block">
                Recommended Verification Steps:
              </span>
              <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5">
                {investigation.recommended_steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
