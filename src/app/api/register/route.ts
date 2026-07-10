import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAllowedEmail } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  institute: z.string().optional(),
  branch: z.string().optional(),
  year: z.coerce.number().int().min(1).max(6).optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const { name, email, password, institute, branch, year } = parsed.data;
  const lower = email.toLowerCase();

  if (!isAllowedEmail(lower)) {
    return NextResponse.json(
      { error: "Signup is restricted to IIT email addresses (@iit*.ac.in)." },
      { status: 403 }
    );
  }
  const existing = await prisma.user.findUnique({ where: { email: lower } });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { name, email: lower, passwordHash, institute, branch, year },
  });
  return NextResponse.json({ ok: true });
}
