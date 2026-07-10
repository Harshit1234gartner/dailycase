import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AdminClient from "@/components/AdminClient";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  if ((session.user as { role?: string }).role !== "ADMIN") {
    return <p className="text-rose-600">Admin access required.</p>;
  }
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-extrabold">🛠️ Question bank</h1>
      <AdminClient />
    </div>
  );
}
