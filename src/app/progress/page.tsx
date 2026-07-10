import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SkillRadar, TrendChart } from "@/components/Charts";
import {
  SKILL_AREAS,
  SKILL_LABELS,
  type SkillArea,
  type QuestionType,
} from "@/lib/constants";
import { istDaysAgoString } from "@/lib/date";

export default async function ProgressPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const userId = session.user.id;

  const attempts = await prisma.attempt.findMany({
    where: { userId },
    orderBy: { submittedAt: "asc" },
    include: { question: { select: { type: true } } },
  });
  const streak = await prisma.streak.findUnique({ where: { userId } });

  const cutoff = istDaysAgoString(30);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const dimScores = (area: SkillArea, list: typeof attempts) =>
    list.map((a) => (a.scores as Record<string, number>)[area] ?? 0);

  const recent = attempts.slice(-10);
  const past = attempts.filter((a) => a.submittedAt.toISOString().slice(0, 10) < cutoff);

  const radar = SKILL_AREAS.map((a) => ({
    skill: SKILL_LABELS[a as SkillArea],
    current: Math.round(avg(dimScores(a as SkillArea, recent.length ? recent : attempts)) * 10) / 10,
    past: Math.round(avg(dimScores(a as SkillArea, past)) * 10) / 10,
  }));

  const trend = attempts.map((a, i) => {
    const window = attempts.slice(Math.max(0, i - 6), i + 1);
    return {
      date: a.submittedAt.toISOString().slice(5, 10),
      score: Math.round(a.overallScore * 10) / 10,
      avg7: Math.round(avg(window.map((x) => x.overallScore)) * 10) / 10,
    };
  });

  const focusArea = SKILL_AREAS.map((a) => ({ a, v: avg(dimScores(a as SkillArea, recent)) })).sort((x, y) => x.v - y.v)[0];
  const byType = (t: QuestionType) => {
    const xs = attempts.filter((a) => a.question.type === t);
    return xs.length ? avg(xs.map((a) => a.overallScore)) : null;
  };

  if (attempts.length === 0) {
    return (
      <div className="card p-10 text-center">
        <div className="text-5xl">🌱</div>
        <h1 className="mt-3 font-display text-2xl font-extrabold">No attempts yet</h1>
        <p className="mt-2 text-white/60">Answer today&apos;s question to start your glow-up.</p>
        <Link href="/today" className="btn-primary mt-5">Go to today ⚡</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-extrabold">📈 Your glow-up</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Current streak" value={`${streak?.currentStreak ?? 0} 🔥`} />
        <Stat label="Longest streak" value={`${streak?.longestStreak ?? 0}`} />
        <Stat label="Total attempts" value={`${attempts.length}`} />
        <Stat label="Avg score" value={`${(avg(attempts.map((a) => a.overallScore))).toFixed(1)}`} />
      </div>

      {focusArea && (
        <div className="rounded-3xl border border-accent-amber/30 bg-gradient-to-br from-amber-500/15 to-accent-pink/10 p-6">
          <h3 className="font-display text-lg font-bold text-accent-amber">🎯 Focus area</h3>
          <p className="mt-1 text-sm text-white/85">
            Your <strong>{SKILL_LABELS[focusArea.a as SkillArea]}</strong> scores are lowkey your weakest
            (avg {focusArea.v.toFixed(1)}/10) — lock in on this before anything else.
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="mb-2 font-display font-bold">Skill radar (now vs 30 days ago)</h3>
          <SkillRadar data={radar} />
        </div>
        <div className="card p-6">
          <h3 className="mb-2 font-display font-bold">Score trend</h3>
          <TrendChart data={trend} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Avg — Guesstimate" value={byType("GUESSTIMATE")?.toFixed(1) ?? "—"} />
        <Stat label="Avg — Case Study" value={byType("CASE_STUDY")?.toFixed(1) ?? "—"} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4 transition hover:-translate-y-0.5">
      <p className="text-xs font-medium text-white/50">{label}</p>
      <p className="gradient-text mt-1 font-display text-2xl font-extrabold">{value}</p>
    </div>
  );
}
