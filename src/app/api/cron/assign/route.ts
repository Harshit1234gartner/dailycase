import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateTodayAssignment } from "@/lib/assignment";

// Daily cron (configure in vercel.json) — assigns today's question to every
// user who doesn't yet have one. Protected by CRON_SECRET.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const url = new URL(req.url);
  const provided = auth?.replace("Bearer ", "") || url.searchParams.get("secret");
  if (secret && provided !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({ select: { id: true } });
  let assigned = 0;
  for (const u of users) {
    const a = await getOrCreateTodayAssignment(u.id);
    if (a) assigned++;
  }
  return NextResponse.json({ ok: true, users: users.length, assigned });
}
