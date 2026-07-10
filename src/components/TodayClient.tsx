"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AnswerForm from "@/components/AnswerForm";
import FeedbackPanel from "@/components/FeedbackPanel";
import type { GradingResult, StructuredAnswer } from "@/types";
import { QUESTION_TYPE_LABELS, type QuestionType } from "@/lib/constants";

type Today = {
  question: { id: string; type: string; title: string; prompt: string; difficulty: string; tags: string[] } | null;
  attempted: boolean;
  attemptId: string | null;
  message?: string;
};

export default function TodayClient() {
  const [data, setData] = useState<Today | null>(null);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/questions/today").then((r) => r.json()).then(setData).catch(() => setError("Could not load today's question."));
  }, []);

  async function submit(answerText: string, structured: StructuredAnswer) {
    if (!data?.question) return;
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: data.question.id, answerText, structuredAnswer: structured }),
    });
    setSubmitting(false);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error ?? "Submission failed.");
      return;
    }
    setResult(json);
  }

  if (error && !data) return <p className="text-accent-pink">{error}</p>;
  if (!data) return <p className="animate-pulse text-white/50">Loading your daily drop… ⚡</p>;
  if (!data.question) return <p className="text-white/70">{data.message ?? "No question today."}</p>;

  const q = data.question;
  return (
    <div className="space-y-6">
      <div className="card animate-pop p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{q.type === "GUESSTIMATE" ? "🔢" : "💼"} {QUESTION_TYPE_LABELS[q.type as QuestionType]}</span>
          <span className="chip">🎚️ {q.difficulty}</span>
          {q.tags.map((t) => <span key={t} className="chip">#{t}</span>)}
        </div>
        <h1 className="mt-4 font-display text-3xl font-extrabold">{q.title}</h1>
        <p className="mt-2 text-white/75">{q.prompt}</p>
      </div>

      {result || data.attempted ? (
        result ? (
          <FeedbackPanel result={result} />
        ) : (
          <div className="card p-6">
            <p className="text-white/80">✅ You&apos;ve already smashed today&apos;s question.</p>
            <Link href={`/history/${data.attemptId}`} className="btn-primary mt-3">View feedback</Link>
          </div>
        )
      ) : (
        <>
          {error && <p className="text-sm text-accent-pink">{error}</p>}
          <AnswerForm type={q.type} onSubmit={submit} submitting={submitting} />
        </>
      )}
    </div>
  );
}
