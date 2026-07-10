// Shared enums / constants. SQLite stores these as strings; values are
// validated here so the app behaves like it has proper enums.

export const QUESTION_TYPES = ["GUESSTIMATE", "CASE_STUDY"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const SKILL_AREAS = [
  "structuring",
  "assumptions",
  "quantReasoning",
  "communication",
  "creativity",
] as const;
export type SkillArea = (typeof SKILL_AREAS)[number];

export const SKILL_LABELS: Record<SkillArea, string> = {
  structuring: "Structuring",
  assumptions: "Assumptions",
  quantReasoning: "Quant Reasoning",
  communication: "Communication",
  creativity: "Creativity / Judgment",
};

export const SKILL_DESCRIPTIONS: Record<SkillArea, string> = {
  structuring:
    "Breaking the problem into a clear, logical framework before diving into numbers.",
  assumptions:
    "Stating reasonable, explicit, sanity-checked assumptions / correctly identifying issues.",
  quantReasoning:
    "Correct math and logic, with order-of-magnitude and sensitivity checks.",
  communication: "Clear organization that is easy to follow.",
  creativity:
    "Non-obvious angles, trade-offs, and sensible final recommendations.",
};

export const DIFFICULTY_ORDER: Record<Difficulty, number> = {
  EASY: 1,
  MEDIUM: 2,
  HARD: 3,
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  GUESSTIMATE: "Guesstimate",
  CASE_STUDY: "Case Study",
};

export function parseTags(tags: string): string[] {
  return tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function serializeTags(tags: string[]): string {
  return tags.map((t) => t.trim()).filter(Boolean).join(",");
}
