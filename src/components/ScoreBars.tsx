import { SKILL_AREAS, SKILL_LABELS, type SkillArea } from "@/lib/constants";

export function scoreColor(score: number): string {
  if (score >= 7.5) return "bg-gradient-to-r from-emerald-400 to-lime-400";
  if (score >= 5) return "bg-gradient-to-r from-amber-400 to-orange-400";
  return "bg-gradient-to-r from-rose-500 to-pink-500";
}

export function ScoreBars({ scores }: { scores: Record<string, number> }) {
  return (
    <div className="space-y-3">
      {SKILL_AREAS.map((a) => {
        const v = scores[a] ?? 0;
        return (
          <div key={a} className="flex items-center gap-3">
            <span className="w-36 shrink-0 text-sm font-medium text-white/70">{SKILL_LABELS[a as SkillArea]}</span>
            <div className="h-3 flex-1 rounded-full bg-white/10">
              <div className={`h-3 rounded-full ${scoreColor(v)} transition-all duration-700`} style={{ width: `${(v / 10) * 100}%` }} />
            </div>
            <span className="w-10 shrink-0 text-right text-sm font-bold">{v.toFixed(1)}</span>
          </div>
        );
      })}
    </div>
  );
}
