import Link from "next/link";
import { auth } from "@/lib/auth";

export default async function Home() {
  const session = await auth();
  return (
    <div className="mx-auto max-w-3xl py-12 text-center">
      <span className="chip mb-6 animate-pop">🎓 Built for IIT students</span>
      <h1 className="font-display text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl">
        One case a day.<br />
        <span className="gradient-text">Get interview-ready.</span>
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-lg text-white/70">
        Crack guesstimates &amp; case studies daily. Drop a structured answer, get savage-but-fair
        AI feedback, and level up the exact skills you&apos;re sleeping on. 🚀
      </p>
      <div className="mt-9 flex justify-center gap-3">
        {session?.user ? (
          <Link href="/today" className="btn-primary text-base">Go to today&apos;s drop 🔥</Link>
        ) : (
          <>
            <Link href="/signup" className="btn-primary text-base">Start free 🎉</Link>
            <Link href="/signin" className="btn-ghost text-base">Sign in</Link>
          </>
        )}
      </div>
      <div className="mt-16 grid gap-5 text-left sm:grid-cols-3">
        {[
          ["⚡", "Daily drop", "Adaptive guesstimate or case, tuned to your level."],
          ["🤖", "AI grading", "Scored on 5 dimensions with feedback that actually helps."],
          ["📈", "Skill glow-up", "Radar + trends show exactly what to grind next."],
        ].map(([icon, t, d]) => (
          <div key={t} className="card p-6 transition hover:-translate-y-1 hover:shadow-pop">
            <div className="text-3xl">{icon}</div>
            <h3 className="mt-3 font-display text-lg font-bold">{t}</h3>
            <p className="mt-1 text-sm text-white/60">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
