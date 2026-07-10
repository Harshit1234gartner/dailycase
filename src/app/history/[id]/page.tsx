import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import FeedbackPanel from "@/components/FeedbackPanel";
import { QUESTION_TYPE_LABELS, parseTags, type QuestionType } from "@/lib/constants";

export default async function AttemptDetail({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const attempt = await prisma.attempt.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: { question: true },
  });
  if (!attempt) notFound();

  return (
    <div className="space-y-6">
      <Link href="/history" className="text-sm font-bold text-brand-400">← Back to history</Link>
      <div className="card p-6">
        <div className="flex flex-wrap gap-2">
          <span className="chip">{QUESTION_TYPE_LABELS[attempt.question.type as QuestionType]}</span>
          <span className="chip">🎚️ {attempt.question.difficulty}</span>
          {parseTags(attempt.question.tags).map((t) => <span key={t} className="chip">#{t}</span>)}
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold">{attempt.question.title}</h1>
        <p className="mt-2 text-white/75">{attempt.question.prompt}</p>
      </div>

      <div className="card p-6">
        <h3 className="font-display font-bold">✍️ Your answer</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm text-white/75">{attempt.answerText}</p>
      </div>

      <FeedbackPanel
        result={{
          scores: attempt.scores as Record<string, number> as never,
          overallScore: attempt.overallScore,
          feedbackText: attempt.feedbackText,
          modelAnswer: attempt.modelAnswer,
          nextStepSuggestion: "",
        }}
      />

      <Link href={`/coach?attempt=${attempt.id}`} className="btn-primary">🤖 Ask the coach about this</Link>
    </div>
  );
}
