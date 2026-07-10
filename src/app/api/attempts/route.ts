import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeAttempt, hasAnthropicKey } from "@/lib/anthropic";
import { updateSkillProgress, updateStreak } from "@/lib/skills";
import { rateLimit, ONE_DAY_MS } from "@/lib/rateLimit";

const schema = z.object({
  questionId: z.string().min(1),
  answerText: z.string().min(10, "Write a bit more before submitting."),
  structuredAnswer: z.any().optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { questionId, answerText, structuredAnswer } = parsed.data;

  // Rate limit: one grading per question per user per day.
  if (!rateLimit(`grade:${userId}:${questionId}`, 1, ONE_DAY_MS)) {
    return NextResponse.json({ error: "You've already graded this question today." }, { status: 429 });
  }

  const question = await prisma.question.findUnique({ where: { id: questionId } });
  if (!question) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  const already = await prisma.attempt.findFirst({ where: { userId, questionId } });
  if (already) {
    return NextResponse.json({ error: "Already attempted", attemptId: already.id }, { status: 409 });
  }

  if (!hasAnthropicKey()) {
    return NextResponse.json(
      { error: "Grading temporarily unavailable (AI not configured). Please retry later." },
      { status: 503 }
    );
  }

  let result;
  try {
    result = await gradeAttempt({
      type: question.type,
      prompt: question.prompt,
      idealApproach: question.idealApproach,
      structuredAnswer,
      answerText,
    });
  } catch {
    return NextResponse.json(
      { error: "Grading temporarily unavailable, please retry." },
      { status: 503 }
    );
  }

  const attempt = await prisma.attempt.create({
    data: {
      userId,
      questionId,
      answerText,
      structuredAnswer: structuredAnswer ?? undefined,
      scores: result.scores,
      overallScore: result.overallScore,
      feedbackText: result.feedbackText,
      modelAnswer: result.modelAnswer,
    },
  });

  await updateSkillProgress(userId, result.scores);
  await updateStreak(userId);

  return NextResponse.json({ attemptId: attempt.id, ...result });
}
