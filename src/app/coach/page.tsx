import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import CoachClient from "@/components/CoachClient";

export default async function CoachPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">🤖 AI Coach</h1>
      <Suspense fallback={<p className="text-white/50">Loading…</p>}>
        <CoachClient />
      </Suspense>
    </div>
  );
}
