import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  parseTags,
  type QuestionType,
} from "@/lib/constants";
import { scoreColor } from "@/components/ScoreBars";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: { type?: string; tag?: string };
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const userId = session.user.id;

  const attempts = await prisma.attempt.findMany({
    where: { userId },
    orderBy: { submittedAt: "desc" },
    include: { question: true },
  });

  const allTags = Array.from(new Set(attempts.flatMap((a) => parseTags(a.question.tags)))).sort();
  const typeFilter = searchParams.type;
  const tagFilter = searchParams.tag;
  const filtered = attempts.filter((a) => {
    if (typeFilter && a.question.type !== typeFilter) return false;
    if (tagFilter && !parseTags(a.question.tags).includes(tagFilter)) return false;
    return true;
  });

  const q = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const t = extra.type ?? typeFilter;
    const g = extra.tag ?? tagFilter;
    if (t) p.set("type", t);
    if (g) p.set("tag", g);
    const s = p.toString();
    return s ? `/history?${s}` : "/history";
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-extrabold">🗂️ History</h1>
      <div className="flex flex-wrap gap-2">
        <Link href={q({ type: undefined, tag: tagFilter })} className={`chip ${!typeFilter ? "ring-2 ring-brand-400" : ""}`}>All types</Link>
        {QUESTION_TYPES.map((t) => (
          <Link key={t} href={q({ type: t })} className={`chip ${typeFilter === t ? "ring-2 ring-brand-400" : ""}`}>
            {QUESTION_TYPE_LABELS[t]}
          </Link>
        ))}
        <span className="mx-2 text-white/20">|</span>
        <Link href={q({ tag: undefined })} className={`chip ${!tagFilter ? "ring-2 ring-brand-400" : ""}`}>All tags</Link>
        {allTags.map((t) => (
          <Link key={t} href={q({ tag: t })} className={`chip ${tagFilter === t ? "ring-2 ring-brand-400" : ""}`}>#{t}</Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-white/50">No attempts match. 🤷</p>
      ) : (
        <div className="card divide-y divide-white/10">
          {filtered.map((a) => (
            <Link key={a.id} href={`/history/${a.id}`} className="flex items-center justify-between gap-3 px-6 py-4 transition hover:bg-white/5">
              <div>
                <p className="font-bold">{a.question.title}</p>
                <p className="text-xs text-white/50">
                  {QUESTION_TYPE_LABELS[a.question.type as QuestionType]} · {a.submittedAt.toISOString().slice(0, 10)}
                </p>
              </div>
              <span className={`rounded-2xl px-3 py-1.5 text-sm font-extrabold text-white ${scoreColor(a.overallScore)}`}>
                {a.overallScore.toFixed(1)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
