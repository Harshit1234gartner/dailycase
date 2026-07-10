"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

type Msg = { role: "user" | "assistant"; content: string };

export default function CoachClient() {
  const attemptId = useSearchParams().get("attempt") ?? undefined;
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: attemptId
        ? "Ask me anything about your last attempt — why you lost points, how to improve, or what a stronger answer looks like."
        : "Hi! Ask me about frameworks, market-sizing, or how to improve. I can personalize tips to your skill profile.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId, messages: next.filter((m) => m.role !== "assistant" || m !== next[0]) }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    setMessages((m) => [...m, { role: "assistant", content: res.ok ? json.reply : json.error ?? "Coach unavailable." }]);
  }

  return (
    <div className="card flex h-[70vh] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-gradient-to-r from-brand-500 to-accent-pink text-white" : "bg-white/10 text-white/90"}`}>
              {m.role === "assistant" && <span className="mr-1">🤖</span>}
              {m.content}
            </div>
          </div>
        ))}
        {loading && <p className="animate-pulse text-sm text-white/40">Coach is cooking… 🍳</p>}
      </div>
      <div className="flex gap-2 border-t border-white/10 p-3">
        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask the coach…"
        />
        <button className="btn-primary" onClick={send} disabled={loading}>Send</button>
      </div>
    </div>
  );
}
