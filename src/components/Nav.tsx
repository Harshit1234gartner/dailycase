"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";

const links = [
  { href: "/today", label: "Today", icon: "⚡" },
  { href: "/progress", label: "Progress", icon: "📈" },
  { href: "/history", label: "History", icon: "🗂️" },
  { href: "/coach", label: "Coach", icon: "🤖" },
];

export default function Nav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0614]/70 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
          <span className="text-2xl">🎯</span>
          <span className="gradient-text">DailyCase</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          {session?.user &&
            links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-2xl px-3 py-1.5 text-sm font-bold transition ${
                  pathname.startsWith(l.href)
                    ? "bg-white/15 text-white shadow-glow"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <span className="mr-1">{l.icon}</span>
                <span className="hidden sm:inline">{l.label}</span>
              </Link>
            ))}
          {role === "ADMIN" && (
            <Link href="/admin" className="rounded-2xl px-3 py-1.5 text-sm font-bold text-white/60 hover:text-white">
              🛠️ <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          {session?.user ? (
            <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-ghost ml-1">
              Sign out
            </button>
          ) : (
            <button onClick={() => signIn()} className="btn-primary ml-1">
              Sign in
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
