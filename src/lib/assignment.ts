import { prisma } from "@/lib/prisma";
import { DIFFICULTY_ORDER, type Difficulty, type QuestionType } from "@/lib/constants";
import { istDateString } from "@/lib/date";

type QuestionRow = {
  id: string;
  type: string;
  difficulty: string;
  createdAt: Date;
};

/** Adaptive target difficulty from a user's last 5 overall scores. */
function targetDifficulty(recentScores: number[]): Difficulty {
  if (recentScores.length === 0) return "EASY";
  const avg = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;
  if (avg >= 7.5) return "HARD";
  if (avg >= 5) return "MEDIUM";
  return "EASY";
}

/** Balance type rotation: pick the type the user has attempted less recently. */
function preferredType(recentTypes: string[]): QuestionType {
  const guess = recentTypes.filter((t) => t === "GUESSTIMATE").length;
  const cases = recentTypes.filter((t) => t === "CASE_STUDY").length;
  return guess > cases ? "CASE_STUDY" : "GUESSTIMATE";
}

function pickBest(
  pool: QuestionRow[],
  type: QuestionType,
  difficulty: Difficulty
): QuestionRow | null {
  if (pool.length === 0) return null;
  const target = DIFFICULTY_ORDER[difficulty];
  return [...pool].sort((a, b) => {
    const aType = a.type === type ? 0 : 1;
    const bType = b.type === type ? 0 : 1;
    if (aType !== bType) return aType - bType;
    const aD = Math.abs(DIFFICULTY_ORDER[a.difficulty as Difficulty] - target);
    const bD = Math.abs(DIFFICULTY_ORDER[b.difficulty as Difficulty] - target);
    if (aD !== bD) return aD - bD;
    return a.createdAt.getTime() - b.createdAt.getTime();
  })[0];
}

/** Choose the next unattempted question for a user with adaptive bias. */
export async function selectQuestionForUser(userId: string) {
  const attempts = await prisma.attempt.findMany({
    where: { userId },
    orderBy: { submittedAt: "desc" },
    take: 5,
    select: { questionId: true, overallScore: true, question: { select: { type: true } } },
  });
  const attemptedIds = (
    await prisma.attempt.findMany({ where: { userId }, select: { questionId: true } })
  ).map((a) => a.questionId);

  const pool = await prisma.question.findMany({
    where: { published: true, id: { notIn: attemptedIds } },
    select: { id: true, type: true, difficulty: true, createdAt: true },
  });
  if (pool.length === 0) return null;

  const difficulty = targetDifficulty(attempts.map((a) => a.overallScore));
  const type = preferredType(attempts.map((a) => a.question.type));
  return pickBest(pool, type, difficulty);
}

/** Get-or-create today's assignment for a user (lazy creation). */
export async function getOrCreateTodayAssignment(userId: string) {
  const assignedDate = istDateString();
  const existing = await prisma.dailyAssignment.findUnique({
    where: { userId_assignedDate: { userId, assignedDate } },
    include: { question: true },
  });
  if (existing) return existing;

  const q = await selectQuestionForUser(userId);
  if (!q) return null;
  return prisma.dailyAssignment.create({
    data: { userId, questionId: q.id, assignedDate },
    include: { question: true },
  });
}
