import { prisma } from "@/lib/prisma";
import { SKILL_AREAS } from "@/lib/constants";
import { diffDays, istDateString } from "@/lib/date";
import type { Scores } from "@/types";

const ROLL_OLD = 0.7;
const ROLL_NEW = 0.3;

/** Update each skill's rolling average: newAvg = old*0.7 + score*0.3. */
export async function updateSkillProgress(userId: string, scores: Scores) {
  for (const area of SKILL_AREAS) {
    const score = scores[area];
    const existing = await prisma.skillProgress.findUnique({
      where: { userId_skillArea: { userId, skillArea: area } },
    });
    const next = existing
      ? Math.round((existing.score * ROLL_OLD + score * ROLL_NEW) * 100) / 100
      : score;
    await prisma.skillProgress.upsert({
      where: { userId_skillArea: { userId, skillArea: area } },
      create: { userId, skillArea: area, score: next },
      update: { score: next },
    });
  }
}

/** Increment streak when active on consecutive IST days; reset on a gap. */
export async function updateStreak(userId: string) {
  const today = istDateString();
  const streak = await prisma.streak.findUnique({ where: { userId } });
  if (!streak) {
    await prisma.streak.create({
      data: { userId, currentStreak: 1, longestStreak: 1, lastActiveDate: today },
    });
    return;
  }
  if (streak.lastActiveDate === today) return; // already counted today

  const gap = streak.lastActiveDate ? diffDays(today, streak.lastActiveDate) : null;
  const current = gap === 1 ? streak.currentStreak + 1 : 1;
  await prisma.streak.update({
    where: { userId },
    data: {
      currentStreak: current,
      longestStreak: Math.max(current, streak.longestStreak),
      lastActiveDate: today,
    },
  });
}
