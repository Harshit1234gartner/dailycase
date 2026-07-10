import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { coachReply, hasAnthropicKey } from "@/lib/anthropic";
import { rateLimit, ONE_MINUTE_MS } from "@/lib/rateLimit";
import { SKILL_AREAS, SKILL_LABELS, type SkillArea } from "@/lib/constants";

const schema = z.object({
  attemptId: z.string().optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // Rate limit: 15 coach messages per minute per user.
  if (!rateLimit(`coach:${userId}`, 15, ONE_MINUTE_MS)) {
    return NextResponse.json({ error: "Slow down a moment, then try again." }, { status: 429 });
  }
  if (!hasAnthropicKey()) {
    return NextResponse.json({ error: "Coach temporarily unavailable (AI not configured)." }, { status: 503 });
  }

  let context = "";
  if (parsed.data.attemptId) {
    const attempt = await prisma.attempt.findFirst({
      where: { id: parsed.data.attemptId, userId },
      include: { question: true },
    });
    if (attempt) {
      context = `The student is asking about this attempt.
Question (${attempt.question.type}): ${attempt.question.prompt}
Their answer: ${attempt.answerText}
Scores: ${JSON.stringify(attempt.scores)}
Overall: ${attempt.overallScore}/10
Feedback given: ${attempt.feedbackText}
Model answer: ${attempt.modelAnswer}`;
    }
  } else {
    const skills = await prisma.skillProgress.findMany({ where: { userId } });
    if (skills.length) {
      const summary = SKILL_AREAS.map((a) => {
        const s = skills.find((x) => x.skillArea === a);
        return `${SKILL_LABELS[a as SkillArea]}: ${s ? s.score.toFixed(1) : "n/a"}/10`;
      }).join(", ");
      context = `Student's current skill averages — ${summary}. Personalize advice to their weak areas.`;
    }
  }

  try {
    const reply = await coachReply({ history: parsed.data.messages, context });
    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Coach temporarily unavailable, please retry." }, { status: 503 });
  }
}
