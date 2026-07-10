import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateQuestion, hasAnthropicKey } from "@/lib/anthropic";
import {
  QUESTION_TYPES,
  DIFFICULTIES,
  parseTags,
  serializeTags,
} from "@/lib/constants";

const questionSchema = z.object({
  type: z.enum(QUESTION_TYPES),
  title: z.string().min(3, "Title must be at least 3 characters."),
  prompt: z.string().min(10, "Prompt must be at least 10 characters."),
  difficulty: z.enum(DIFFICULTIES),
  tags: z.array(z.string()).default([]),
  idealApproach: z.string().min(10, "Ideal approach must be at least 10 characters."),
  published: z.boolean().default(true),
});

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN" ? session : null;
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const items = await prisma.question.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({
    questions: items.map((q) => ({ ...q, tags: parseTags(q.tags) })),
  });
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);

  // AI-assisted draft generation.
  if (body?.action === "generate") {
    if (!hasAnthropicKey()) return NextResponse.json({ error: "AI not configured" }, { status: 503 });
    const type = QUESTION_TYPES.includes(body.type) ? body.type : "GUESSTIMATE";
    const difficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "MEDIUM";
    try {
      const draft = await generateQuestion({ type, difficulty, topic: String(body.topic ?? "") });
      return NextResponse.json({ draft });
    } catch {
      return NextResponse.json({ error: "Generation failed, retry." }, { status: 503 });
    }
  }

  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join(" ");
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const created = await prisma.question.create({
    data: { ...parsed.data, tags: serializeTags(parsed.data.tags) },
  });
  return NextResponse.json({ question: { ...created, tags: parsed.data.tags } });
}
