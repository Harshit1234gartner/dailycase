"use client";

import { useMemo, useState } from "react";
import type { CaseAnswer, GuesstimateAnswer, StructuredAnswer } from "@/types";

function buildText(type: string, s: GuesstimateAnswer | CaseAnswer, raw: string): string {
  if (raw.trim()) return raw;
  if (type === "GUESSTIMATE") {
    const g = s as GuesstimateAnswer;
    const a = g.assumptions.filter((x) => x.label || x.value).map((x) => `- ${x.label}: ${x.value}`).join("\n");
    const st = g.steps.filter(Boolean).map((x, i) => `${i + 1}. ${x}`).join("\n");
    return `Assumptions:\n${a}\n\nCalculation:\n${st}\n\nFinal answer: ${g.finalAnswer}`.trim();
  }
  const c = s as CaseAnswer;
  return [
    c.situation && `Situation: ${c.situation}`,
    c.keyIssues.filter(Boolean).length && `Key issues:\n${c.keyIssues.filter(Boolean).map((x) => `- ${x}`).join("\n")}`,
    c.hypotheses && `Hypotheses/Options: ${c.hypotheses}`,
    c.analysis && `Analysis: ${c.analysis}`,
    c.recommendation && `Recommendation: ${c.recommendation}`,
    c.risks && `Risks/Next steps: ${c.risks}`,
  ].filter(Boolean).join("\n\n");
}

export default function AnswerForm({
  type,
  onSubmit,
  submitting,
}: {
  type: string;
  onSubmit: (answerText: string, structured: StructuredAnswer) => void;
  submitting: boolean;
}) {
  const [guess, setGuess] = useState<GuesstimateAnswer>({
    assumptions: [{ label: "", value: "" }],
    steps: [""],
    finalAnswer: "",
  });
  const [cs, setCs] = useState<CaseAnswer>({
    situation: "",
    keyIssues: [""],
    hypotheses: "",
    analysis: "",
    recommendation: "",
    risks: "",
  });
  const [raw, setRaw] = useState("");

  const canSubmit = useMemo(() => {
    if (submitting) return false;
    return type === "GUESSTIMATE" ? guess.finalAnswer.trim().length > 0 : cs.recommendation.trim().length > 0;
  }, [type, guess.finalAnswer, cs.recommendation, submitting]);

  function submit() {
    const structured = type === "GUESSTIMATE" ? guess : cs;
    onSubmit(buildText(type, structured, raw), structured);
  }

  return (
    <div className="space-y-5">
      {type === "GUESSTIMATE" ? (
        <>
          <section className="card p-5">
            <h3 className="font-display font-bold">📌 Assumptions</h3>
            <p className="mb-3 text-xs text-white/40">Key value estimates, e.g. &quot;Population of Mumbai&quot; → &quot;20 million&quot;.</p>
            {guess.assumptions.map((a, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <input className="input" placeholder="Label" value={a.label}
                  onChange={(e) => setGuess((g) => ({ ...g, assumptions: g.assumptions.map((x, j) => j === i ? { ...x, label: e.target.value } : x) }))} />
                <input className="input" placeholder="Value" value={a.value}
                  onChange={(e) => setGuess((g) => ({ ...g, assumptions: g.assumptions.map((x, j) => j === i ? { ...x, value: e.target.value } : x) }))} />
                <button type="button" className="btn-ghost" onClick={() => setGuess((g) => ({ ...g, assumptions: g.assumptions.filter((_, j) => j !== i) }))}>✕</button>
              </div>
            ))}
            <button type="button" className="btn-ghost mt-1" onClick={() => setGuess((g) => ({ ...g, assumptions: [...g.assumptions, { label: "", value: "" }] }))}>+ Add assumption</button>
          </section>
          <section className="card p-5">
            <h3 className="font-display font-bold">🧮 Calculation steps</h3>
            {guess.steps.map((s, i) => (
              <div key={i} className="mb-2 flex gap-2">
                <span className="pt-2 text-sm text-white/40">{i + 1}.</span>
                <input className="input" placeholder="e.g. 5M households × 0.1% own pianos" value={s}
                  onChange={(e) => setGuess((g) => ({ ...g, steps: g.steps.map((x, j) => j === i ? e.target.value : x) }))} />
                <button type="button" className="btn-ghost" onClick={() => setGuess((g) => ({ ...g, steps: g.steps.filter((_, j) => j !== i) }))}>✕</button>
              </div>
            ))}
            <button type="button" className="btn-ghost mt-1" onClick={() => setGuess((g) => ({ ...g, steps: [...g.steps, ""] }))}>+ Add step</button>
          </section>
          <section className="card p-5">
            <label className="label">Final answer (with units)</label>
            <input className="input" placeholder="e.g. ~5 piano tuners" value={guess.finalAnswer} onChange={(e) => setGuess((g) => ({ ...g, finalAnswer: e.target.value }))} />
          </section>
        </>
      ) : (
        <>
          <section className="card space-y-3 p-5">
            <div>
              <label className="label">Situation / problem restatement</label>
              <textarea className="input" rows={2} value={cs.situation} onChange={(e) => setCs((c) => ({ ...c, situation: e.target.value }))} />
            </div>
            <div>
              <label className="label">Key issues</label>
              {cs.keyIssues.map((s, i) => (
                <div key={i} className="mb-2 flex gap-2">
                  <input className="input" placeholder="Issue" value={s} onChange={(e) => setCs((c) => ({ ...c, keyIssues: c.keyIssues.map((x, j) => j === i ? e.target.value : x) }))} />
                  <button type="button" className="btn-ghost" onClick={() => setCs((c) => ({ ...c, keyIssues: c.keyIssues.filter((_, j) => j !== i) }))}>✕</button>
                </div>
              ))}
              <button type="button" className="btn-ghost mt-1" onClick={() => setCs((c) => ({ ...c, keyIssues: [...c.keyIssues, ""] }))}>+ Add issue</button>
            </div>
            <div>
              <label className="label">Hypotheses / options considered</label>
              <textarea className="input" rows={2} value={cs.hypotheses} onChange={(e) => setCs((c) => ({ ...c, hypotheses: e.target.value }))} />
            </div>
            <div>
              <label className="label">Analysis</label>
              <textarea className="input" rows={3} value={cs.analysis} onChange={(e) => setCs((c) => ({ ...c, analysis: e.target.value }))} />
            </div>
            <div>
              <label className="label">Final recommendation</label>
              <textarea className="input" rows={2} value={cs.recommendation} onChange={(e) => setCs((c) => ({ ...c, recommendation: e.target.value }))} />
            </div>
            <div>
              <label className="label">Risks / next steps</label>
              <textarea className="input" rows={2} value={cs.risks} onChange={(e) => setCs((c) => ({ ...c, risks: e.target.value }))} />
            </div>
          </section>
        </>
      )}
      <section className="card p-5">
        <label className="label">Full answer (optional free text — overrides the above if filled)</label>
        <textarea className="input" rows={4} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="Write your full answer here if you prefer free text." />
      </section>
      <button className="btn-primary w-full" disabled={!canSubmit} onClick={submit}>
        {submitting ? "Grading…" : "Submit for grading"}
      </button>
    </div>
  );
}
