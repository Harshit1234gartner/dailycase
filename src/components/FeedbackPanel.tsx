import { ScoreBars } from "@/components/ScoreBars";
import type { GradingResult } from "@/types";

function scoreEmoji(s: number) {
  if (s >= 8.5) return "🤯";
  if (s >= 7) return "🔥";
  if (s >= 5) return "💪";
  return "🌱";
}

export default function FeedbackPanel({ result }: { result: GradingResult }) {
  return (
    <div className="space-y-5">
      <div className="card animate-pop overflow-hidden p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">Scoreboard</h3>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl">{scoreEmoji(result.overallScore)}</span>
            <span className="gradient-text font-display text-4xl font-extrabold">{result.overallScore.toFixed(1)}</span>
            <span className="text-white/40">/10</span>
          </div>
        </div>
        <div className="mt-5">
          <ScoreBars scores={result.scores} />
        </div>
      </div>
      <div className="card p-6">
        <h3 className="font-display text-lg font-bold">📝 Feedback</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/75">{result.feedbackText}</p>
      </div>
      <div className="card p-6">
        <h3 className="font-display text-lg font-bold">💡 Model approach</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/75">{result.modelAnswer}</p>
      </div>
      {result.nextStepSuggestion && (
        <div className="rounded-3xl border border-brand-400/30 bg-gradient-to-br from-brand-600/20 to-accent-pink/15 p-6">
          <h3 className="font-display text-lg font-bold text-brand-100">🎯 Practice next</h3>
          <p className="mt-1 text-sm text-white/85">{result.nextStepSuggestion}</p>
        </div>
      )}
    </div>
  );
}
