"use client";

import { CheckCircle2, AlertTriangle, XCircle, RefreshCw, ChevronRight, Sparkles, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DeterministicCheck } from "@/lib/ats-rules";
import type { FeedbackItem } from "@/lib/ats-ai-response";
import type { GapReport } from "@/lib/jd-types";
import { GapReport as GapReportComponent } from "@/components/ats/GapReport";

/**
 * Everything the AI produces is optional: the API degrades to the
 * deterministic report when the model fails or answers with unusable JSON,
 * so the UI must never assume those fields exist.
 */
export interface AtsScoreData {
  /** Present only on rule-based responses. */
  aiRequested?: false;
  score?: number;
  componentScores?: {
    formatting?: number | null;
    impact?: number | null;
    keywordMatch?: number | null;
  };
  feedback?: FeedbackItem[];
  aiUnavailable?: boolean;
  deterministicChecks?: DeterministicCheck[];
  lintScore?: number;
  gapReport?: GapReport;
  textTruncated?: boolean;
}

interface ResultsDashboardProps {
  data: AtsScoreData;
  onReset: () => void;
  /** Passed only when the AI review can be requested for the same file. */
  onRunAiReview?: () => void;
  hasJobDescription?: boolean;
  /** True once the job description has been posted to the server. */
  jobDescriptionSent?: boolean;
  isBusy?: boolean;
}

function StatusIcon({ status }: { status: string }) {
  if (status === "passed") return <CheckCircle2 className="w-5 h-5 text-[#b8ff00]" />;
  if (status === "warning") return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
  return <XCircle className="w-5 h-5 text-[#ff00aa]" />;
}

const CATEGORY_LABELS: Record<string, string> = {
  contacts: "Contact Info",
  bullet_quality: "Bullet Quality",
  structure: "Document Structure",
  ats_specific: "ATS Compatibility",
};

type ScoreBand = "high" | "medium" | "low";

/** One place for the score thresholds, so colors and messages cannot drift. */
function scoreBand(score: number): ScoreBand {
  if (score >= 80) return "high";
  if (score >= 60) return "medium";
  return "low";
}

const SCORE_BANDS: Record<ScoreBand, { color: string; message: string }> = {
  high: {
    color: "text-[#b8ff00]",
    message: "The AI review rated your CV highly. Review its feedback alongside the rule-based checks.",
  },
  medium: {
    color: "text-yellow-400",
    message: "The AI review suggests improvements. Check its feedback and the rule-based findings.",
  },
  low: {
    color: "text-[#ff00aa]",
    message: "The AI review flagged concerns. Review the details before changing your CV.",
  },
};

function scoreColor(score: number): string {
  return SCORE_BANDS[scoreBand(score)].color;
}

export function ResultsDashboard({
  data,
  onReset,
  onRunAiReview,
  hasJobDescription,
  jobDescriptionSent,
  isBusy,
}: ResultsDashboardProps) {

  const rulesOnly = data.aiRequested === false;
  const aiScore = typeof data.score === "number" ? data.score : null;
  const hasAi = !data.aiUnavailable && aiScore !== null;
  const feedback = data.feedback ?? [];
  const components = data.componentScores ?? {};

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in duration-500 pb-20">
      {/* Header / Main Score — falls back to the lint score if the AI failed */}
      {hasAi ? (
        <div className="flex flex-col items-center justify-center p-8 bg-black/60 border border-white/10 rounded-xl relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#ff00aa]/5 pointer-events-none" />
          <h2 className="text-sm font-mono tracking-[0.2em] text-white/50 uppercase mb-4">AI Evaluation Score</h2>
          <div className={`text-7xl font-bold font-mono tracking-tighter ${scoreColor(aiScore)} drop-shadow-[0_0_15px_rgba(currentColor,0.5)]`}>
            {aiScore}
          </div>
          <p className="text-white/60 mt-4 text-center max-w-md">
            {SCORE_BANDS[scoreBand(aiScore)].message}
          </p>
        </div>
      ) : rulesOnly ? (
        <div className="flex items-start gap-3 p-4 bg-white/5 border border-white/10 rounded-xl">
          <Info className="w-5 h-5 text-[#00ffd5] shrink-0 mt-0.5" />
          <p className="text-sm text-white/70 leading-relaxed">
            <strong className="text-white block mb-1">AI review not requested</strong>
            These results come from rule-based checks only. No AI provider was contacted for this report.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
          <p className="text-sm text-white/70 leading-relaxed">
            <strong className="text-yellow-400 block mb-1">AI evaluation unavailable</strong>
            The AI review could not be completed for this document, so the
            rule-based report remains available below. They run entirely on our side
            and do not depend on an AI model. Any available keyword gap report is shown separately.
          </p>
        </div>
      )}

      {onRunAiReview && (
        <div className="p-4 bg-black/40 border border-white/10 rounded-xl space-y-3">
          <p className="text-xs text-white/70 leading-relaxed">
            Running the AI review uploads this PDF again. Up to 15,000 characters of unmasked
            extracted text are sent to the configured AI provider.
            {hasJobDescription && " Your job description is sent too, for keyword extraction and review."}
            {hasJobDescription && !jobDescriptionSent && " It has been neither sent nor used so far."}
          </p>
          <Button
            onClick={onRunAiReview}
            // Not `disabled`: that would drop keyboard focus. The handler ignores repeats.
            aria-disabled={isBusy}
            className="w-full h-auto min-h-10 py-2 whitespace-normal bg-[#ff00aa] text-white hover:bg-[#ff00aa]/90 font-bold tracking-widest uppercase rounded-sm aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            Run AI review on this file
          </Button>
        </div>
      )}

      {data.textTruncated && (
        <p className="text-xs font-mono text-white/50 border border-white/10 rounded px-3 py-2">
          <span className="text-[#00ffd5] font-semibold">NOTE:</span> This CV is long,
          so only the first part of the extracted text was sent to the AI. The
          deterministic checks below still cover the whole document.
        </p>
      )}

      {/* Component Scores Grid */}
      {hasAi && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Formatting", score: components.formatting ?? null },
            { label: "Impact", score: components.impact ?? null },
            { label: "Keyword Match", score: components.keywordMatch ?? null }
          ].map((comp, idx) => (
            <div key={idx} className="bg-white/5 border border-white/10 rounded-lg p-5 flex flex-col items-center">
              <span className="text-xs font-mono uppercase text-white/40 mb-2">{comp.label}</span>
              {comp.score === null ? (
                <span className="text-xl font-bold text-white/30">N/A</span>
              ) : (
                <span className={`text-3xl font-bold ${scoreColor(comp.score)}`}>{comp.score}%</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Deterministic Lint Check Section */}
      {data.deterministicChecks && data.deterministicChecks.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h3 className="text-lg font-mono tracking-widest text-white uppercase flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00ffd5]" />
              Rule-Based Lint Score
            </h3>
            {data.lintScore !== undefined && (
              <span className={`text-2xl font-bold font-mono ${scoreColor(data.lintScore)}`}>
                {data.lintScore}%
              </span>
            )}
          </div>

          {/* Disclaimer */}
          <p className="text-xs font-mono text-white/60 leading-relaxed border border-white/10 rounded px-3 py-2">
            <span className="text-[#00ffd5] font-semibold">NOTE:</span> These checks use pattern matching (regex) and may occasionally produce false positives. Use them as a reference, not as absolute validation. A warning counts as half credit; checks tagged <span className="text-white/70">OPTIONAL</span> never lower the score.
          </p>

          {/* Group checks by category */}
          {(["contacts", "bullet_quality", "structure", "ats_specific"] as const).map((category) => {
            const categoryChecks = data.deterministicChecks!.filter(c => c.category === category);
            if (categoryChecks.length === 0) return null;

            return (
              <div key={category} className="space-y-2">
                <h4 className="text-xs font-mono tracking-widest text-white/30 uppercase">
                  {CATEGORY_LABELS[category] || category}
                </h4>
                <div className="space-y-2">
                  {categoryChecks.map((check, idx) => (
                    <div
                      key={`${check.id}-${idx}`}
                      className={`flex items-start p-3 rounded-lg bg-black/40 border-l-4 ${check.status === "passed"
                          ? "border-l-[#b8ff00]"
                          : check.status === "warning"
                            ? "border-l-yellow-500"
                            : "border-l-[#ff00aa]"
                        }`}
                    >
                      <div className="mr-3 mt-0.5">
                        <StatusIcon status={check.status} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-mono font-bold tracking-wider uppercase text-white/30">{check.id}</span>
                          <ChevronRight className="w-3 h-3 text-white/20 shrink-0" />
                          <h4 className="text-sm font-semibold text-white truncate">{check.label}</h4>
                          {check.informational && (
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-white/20 text-white/40 bg-white/5 leading-none shrink-0">
                              Optional
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-white/60 leading-relaxed">{check.message}</p>
                        {check.details && (
                          <p className="text-xs text-white/40 font-mono mt-1 truncate">{check.details}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Keyword Gap Analysis */}
      {data.gapReport && (
        <GapReportComponent gapReport={data.gapReport} />
      )}

      {/* Detailed Feedback */}
      {feedback.length > 0 && (
      <div className="space-y-4">
        <h3 className="text-lg font-mono tracking-widest text-white uppercase border-b border-white/10 pb-2">AI Analysis Breakdown</h3>
        <div className="space-y-3">
          {feedback.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-start p-4 rounded-lg bg-black/40 border-l-4 ${item.status === 'passed' ? 'border-l-[#b8ff00]' :
                  item.status === 'warning' ? 'border-l-yellow-500' : 'border-l-[#ff00aa]'
                }`}
            >
              <div className="mr-4 mt-0.5">
                <StatusIcon status={item.status} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold tracking-wider uppercase text-white/40">{item.category}</span>
                  <ChevronRight className="w-3 h-3 text-white/20" />
                  <h4 className="text-base font-semibold text-white">{item.title}</h4>
                </div>
                <p className="text-sm text-white/70 leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t border-white/10">
        <Button
          onClick={onReset}
          disabled={isBusy}
          variant="outline"
          className="flex-1 h-12 bg-transparent border-white/20 text-white hover:text-white hover:bg-white/5"
        >
          <RefreshCw className="w-4 h-4 mr-2" /> Test Another PDF
        </Button>
        <Button
          asChild
          className="flex-1 h-12 bg-[#b8ff00] text-black hover:bg-[#b8ff00]/90 font-bold tracking-widest uppercase transition-all glow-effect"
        >
          <a href="/editor">Improve in CraftCV Editor</a>
        </Button>
      </div>
    </div>
  );
}
