import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreateTodayAssignment } from "@/lib/assignment";
import { istDateString } from "@/lib/date";
import { parseTags } from "@/lib/constants";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assignment = await getOrCreateTodayAssignment(userId);
  if (!assignment) {
    return NextResponse.json({ question: null, attempted: false, message: "No questions available — you've completed them all!" });
  }

  const attempt = await prisma.attempt.findFirst({
    where: { userId, questionId: assignment.questionId },
    select: { id: true },
  });

  return NextResponse.json({
    assignedDate: istDateString(),
    attempted: Boolean(attempt),
    attemptId: attempt?.id ?? null,
    question: {
      id: assignment.question.id,
      type: assignment.question.type,
      title: assignment.question.title,
      prompt: assignment.question.prompt,
      difficulty: assignment.question.difficulty,
      tags: parseTags(assignment.question.tags),
    },
  });
}
