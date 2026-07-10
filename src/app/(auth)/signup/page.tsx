"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", institute: "", branch: "", year: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, year: form.year ? Number(form.year) : undefined }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Could not sign up.");
      setLoading(false);
      return;
    }
    await signIn("credentials", { email: form.email, password: form.password, redirect: false });
    router.push("/today");
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-extrabold">Join the grind 💪</h1>
      <p className="mt-1 text-white/60">One case a day keeps the rejection away.</p>
      <form onSubmit={onSubmit} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label">Name</label>
          <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} required />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
        </div>
        <div>
          <label className="label">Password (min 8 chars)</label>
          <input className="input" type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required minLength={8} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Institute</label>
            <input className="input" value={form.institute} onChange={(e) => set("institute", e.target.value)} placeholder="IIT Bombay" />
          </div>
          <div>
            <label className="label">Branch</label>
            <input className="input" value={form.branch} onChange={(e) => set("branch", e.target.value)} placeholder="CSE" />
          </div>
        </div>
        <div>
          <label className="label">Year</label>
          <input className="input" type="number" min={1} max={6} value={form.year} onChange={(e) => set("year", e.target.value)} />
        </div>
        {error && <p className="text-sm text-accent-pink">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? "Creating…" : "Sign up 🎉"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-white/60">
        Have an account? <Link href="/signin" className="font-bold text-brand-400">Sign in</Link>
      </p>
    </div>
  );
}
