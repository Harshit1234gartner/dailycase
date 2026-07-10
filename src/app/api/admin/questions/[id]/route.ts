import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  QUESTION_TYPES,
  DIFFICULTIES,
  parseTags,
  serializeTags,
} from "@/lib/constants";

const updateSchema = z.object({
  type: z.enum(QUESTION_TYPES),
  title: z.string().min(3, "Title must be at least 3 characters."),
  prompt: z.string().min(10, "Prompt must be at least 10 characters."),
  difficulty: z.enum(DIFFICULTIES),
  tags: z.array(z.string()).default([]),
  idealApproach: z.string().min(10, "Ideal approach must be at least 10 characters."),
  published: z.boolean(),
});

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === "ADMIN";
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join(" ");
    return NextResponse.json({ error: message }, { status: 400 });
  }
  const updated = await prisma.question.update({
    where: { id: params.id },
    data: { ...parsed.data, tags: serializeTags(parsed.data.tags) },
  });
  return NextResponse.json({ question: { ...updated, tags: parseTags(updated.tags) } });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await prisma.question.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
