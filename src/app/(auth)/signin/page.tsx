"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const googleEnabled = true; // button always shown; falls back to error if not configured

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setError("Invalid email or password.");
    else router.push("/today");
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-extrabold">Welcome back 👋</h1>
      <p className="mt-1 text-white/60">Sign in and keep that streak alive 🔥</p>
      <form onSubmit={onSubmit} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className="text-sm text-accent-pink">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
        {googleEnabled && (
          <button type="button" className="btn-ghost w-full" onClick={() => signIn("google", { callbackUrl: "/today" })}>
            Continue with Google
          </button>
        )}
      </form>
      <p className="mt-4 text-center text-sm text-white/60">
        No account? <Link href="/signup" className="font-bold text-brand-400">Sign up</Link>
      </p>
    </div>
  );
}
