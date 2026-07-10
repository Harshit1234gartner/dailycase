"use client";

import { useEffect, useState } from "react";
import { QUESTION_TYPES, DIFFICULTIES, QUESTION_TYPE_LABELS } from "@/lib/constants";

type Q = {
  id?: string;
  type: string;
  title: string;
  prompt: string;
  difficulty: string;
  tags: string[];
  idealApproach: string;
  published: boolean;
};

const empty: Q = { type: "GUESSTIMATE", title: "", prompt: "", difficulty: "MEDIUM", tags: [], idealApproach: "", published: true };

export default function AdminClient() {
  const [items, setItems] = useState<Q[]>([]);
  const [form, setForm] = useState<Q>(empty);
  const [tagsCsv, setTagsCsv] = useState("");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    const r = await fetch("/api/admin/questions");
    if (r.ok) setItems((await r.json()).questions);
  }
  useEffect(() => { load(); }, []);

  function set<K extends keyof Q>(k: K, v: Q[K]) { setForm((f) => ({ ...f, [k]: v })); }
  function edit(q: Q) { setForm(q); setTagsCsv(q.tags.join(", ")); }
  function reset() { setForm(empty); setTagsCsv(""); }

  async function save() {
    setBusy(true); setMsg("");
    const body = { ...form, tags: tagsCsv.split(",").map((t) => t.trim()).filter(Boolean) };
    if (!body.title.trim() || !body.prompt.trim() || !body.idealApproach.trim()) {
      setBusy(false);
      setMsg("Title, prompt, and grading reference are required.");
      return;
    }
    const url = form.id ? `/api/admin/questions/${form.id}` : "/api/admin/questions";
    const r = await fetch(url, { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await r.json().catch(() => null);
    setBusy(false);
    if (r.ok) {
      reset();
      load();
      setMsg("Saved.");
    } else {
      setMsg(json?.error ?? "Save failed.");
    }
  }
  async function del(id?: string) {
    if (!id) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    load();
  }
  async function generate() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/questions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "generate", type: form.type, difficulty: form.difficulty, topic }) });
    setBusy(false);
    if (r.ok) { const d = (await r.json()).draft; setForm((f) => ({ ...f, title: d.title, prompt: d.prompt, idealApproach: d.idealApproach })); setTagsCsv((d.tags ?? []).join(", ")); }
    else setMsg("Generation failed or AI not configured.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-3 p-5">
        <h3 className="font-display font-bold">{form.id ? "Edit question" : "New question"}</h3>
        <div className="grid grid-cols-2 gap-3">
          <select className="input [&>option]:bg-[#1a1126]" value={form.type} onChange={(e) => set("type", e.target.value)}>
            {QUESTION_TYPES.map((t) => <option key={t} value={t}>{QUESTION_TYPE_LABELS[t]}</option>)}
          </select>
          <select className="input [&>option]:bg-[#1a1126]" value={form.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <input className="input" placeholder="AI topic e.g. market-sizing" value={topic} onChange={(e) => setTopic(e.target.value)} />
          <button type="button" className="btn-ghost" onClick={generate} disabled={busy}>AI draft</button>
        </div>
        <input className="input" placeholder="Title" value={form.title} onChange={(e) => set("title", e.target.value)} />
        <textarea className="input" rows={3} placeholder="Prompt" value={form.prompt} onChange={(e) => set("prompt", e.target.value)} />
        <input className="input" placeholder="tags, comma, separated" value={tagsCsv} onChange={(e) => setTagsCsv(e.target.value)} />
        <textarea className="input" rows={3} placeholder="Ideal approach (grading reference)" value={form.idealApproach} onChange={(e) => set("idealApproach", e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} /> Published</label>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>{form.id ? "Update" : "Create"}</button>
          {form.id && <button type="button" className="btn-ghost" onClick={reset}>Cancel</button>}
        </div>
        {msg && <p className="text-sm text-white/50">{msg}</p>}
      </div>

      <div className="card divide-y divide-slate-100">
        {items.map((q) => (
          <div key={q.id} className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-bold">{q.title}</p>
              <p className="text-xs text-white/50">{QUESTION_TYPE_LABELS[q.type as keyof typeof QUESTION_TYPE_LABELS]} · {q.difficulty}{q.published ? "" : " · draft"}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" className="btn-ghost" onClick={() => edit(q)}>Edit</button>
              <button type="button" className="btn-ghost" onClick={() => del(q.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
