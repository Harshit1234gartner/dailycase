import Anthropic from "@anthropic-ai/sdk";
import { SKILL_AREAS, type SkillArea } from "@/lib/constants";
import type { GradingResult, Scores } from "@/types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

// Weighting for the 5 rubric dimensions (quant reasoning matters most).
export const SKILL_WEIGHTS: Record<SkillArea, number> = {
  structuring: 0.2,
  assumptions: 0.2,
  quantReasoning: 0.25,
  communication: 0.15,
  creativity: 0.2,
};

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function client(): Anthropic {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

/** Pull the first JSON object out of a model response, tolerating ```fences```. */
export function extractJson<T = unknown>(raw: string): T {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    text = text.slice(start, end + 1);
  }
  return JSON.parse(text) as T;
}

function clamp10(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(10, v));
}

function weightedOverall(scores: Scores): number {
  const total = SKILL_AREAS.reduce(
    (sum, k) => sum + clamp10(scores[k]) * SKILL_WEIGHTS[k],
    0
  );
  return Math.round(total * 10) / 10;
}

function buildGradingSystem(): string {
  return [
    "You are an expert case-interview and guesstimate coach grading a student's submission.",
    "Be rigorous but encouraging. Always return valid JSON only, with no prose outside the JSON.",
  ].join(" ");
}

function buildGradingUser(input: {
  type: string;
  prompt: string;
  idealApproach: string;
  structuredAnswer: unknown;
  answerText: string;
}): string {
  return `Question Type: ${input.type}
Question: ${input.prompt}
Reference ideal approach (for your eyes only, do not reveal verbatim): ${input.idealApproach}

Student's structured answer: ${JSON.stringify(input.structuredAnswer ?? {})}
Student's full answer text: ${input.answerText}

Grade on these 5 dimensions (0-10 each): structuring, assumptions, quantReasoning, communication, creativity.
Then provide:
- "feedbackText": 3-5 sentences of specific, actionable feedback (what was good, what to fix, referencing their actual answer).
- "modelAnswer": a concise model approach/solution (not a copy of the internal reference, written fresh).
- "nextStepSuggestion": one concrete tip for what to practice next.

Return JSON exactly: { "scores": { "structuring": n, "assumptions": n, "quantReasoning": n, "communication": n, "creativity": n }, "overallScore": n, "feedbackText": "...", "modelAnswer": "...", "nextStepSuggestion": "..." }`;
}

function textFromContent(content: Anthropic.ContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

function normalizeGrading(parsed: Record<string, unknown>): GradingResult {
  const scores = {} as Scores;
  const raw = (parsed.scores ?? {}) as Record<string, unknown>;
  for (const k of SKILL_AREAS) scores[k] = clamp10(raw[k]);
  return {
    scores,
    overallScore: weightedOverall(scores),
    feedbackText: String(parsed.feedbackText ?? "").trim(),
    modelAnswer: String(parsed.modelAnswer ?? "").trim(),
    nextStepSuggestion: String(parsed.nextStepSuggestion ?? "").trim(),
  };
}

/** Grade an attempt with Claude. Retries JSON parse once, throws on hard failure. */
export async function gradeAttempt(input: {
  type: string;
  prompt: string;
  idealApproach: string;
  structuredAnswer: unknown;
  answerText: string;
}): Promise<GradingResult> {
  if (!hasAnthropicKey()) throw new Error("ANTHROPIC_API_KEY not configured");
  const anthropic = client();
  const system = buildGradingSystem();
  const user = buildGradingUser(input);

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const msg = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      temperature: 0.3,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = textFromContent(msg.content);
    try {
      return normalizeGrading(extractJson<Record<string, unknown>>(text));
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Grading parse failed: ${String(lastErr)}`);
}

/** Open-ended coach reply. context is a plain-text grounding string. */
export async function coachReply(input: {
  history: { role: "user" | "assistant"; content: string }[];
  context: string;
}): Promise<string> {
  if (!hasAnthropicKey()) throw new Error("ANTHROPIC_API_KEY not configured");
  const anthropic = client();
  const system = `You are a supportive, sharp case-interview and guesstimate coach.
Give grounded, specific advice. When the student's own attempt is provided, refer to it directly.
Keep replies concise (under ~200 words), practical, and encouraging.

Context:
${input.context}`;
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 700,
    temperature: 0.6,
    system,
    messages: input.history.map((m) => ({ role: m.role, content: m.content })),
  });
  return textFromContent(msg.content).trim();
}

/** AI-assisted question generation for the admin question bank. */
export async function generateQuestion(input: {
  type: string;
  difficulty: string;
  topic: string;
}): Promise<{ title: string; prompt: string; tags: string[]; idealApproach: string }> {
  if (!hasAnthropicKey()) throw new Error("ANTHROPIC_API_KEY not configured");
  const anthropic = client();
  const msg = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1200,
    temperature: 0.8,
    system: "You write high-quality consulting practice questions. Return valid JSON only.",
    messages: [
      {
        role: "user",
        content: `Draft a ${input.difficulty} ${input.type} question on topic "${input.topic}".
Return JSON: { "title": "...", "prompt": "...", "tags": ["..."], "idealApproach": "..." }
idealApproach = a clear model framework/approach used as a grading reference.`,
      },
    ],
  });
  const text = textFromContent(msg.content);
  const parsed = extractJson<Record<string, unknown>>(text);
  return {
    title: String(parsed.title ?? "").trim(),
    prompt: String(parsed.prompt ?? "").trim(),
    tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
    idealApproach: String(parsed.idealApproach ?? "").trim(),
  };
}
