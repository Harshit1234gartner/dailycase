import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import TodayClient from "@/components/TodayClient";

export default async function TodayPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  return (
    <div>
      <h2 className="mb-1 font-display text-sm font-bold uppercase tracking-widest text-brand-400">⚡ Today&apos;s drop</h2>
      <TodayClient />
    </div>
  );
}
