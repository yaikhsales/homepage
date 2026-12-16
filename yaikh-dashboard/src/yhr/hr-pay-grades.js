// HR Settings → Pay grades (demo copy of Yai Cloud's). /api/hr-pay-grades.
// A grade: code, 3 names, monthly salary range (USD or KHR), the org levels it
// covers, and the job titles in it (one grade per title).
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, X, Trash2 } from "lucide-react";

// Same levels as the Yai Cloud org chart (OrgTree.jsx LV).
const LEVELS = [["corporate", "Corporate"], ["gm", "GM & Directors"], ["management", "Management"], ["supervisory", "Supervisory"], ["leader", "Leader"], ["staff", "Staff"], ["worker", "Worker"]];
const LEVEL_NAME = Object.fromEntries(LEVELS);
const money = (n, cur) => (cur === "KHR" ? `៛${Number(n || 0).toLocaleString()}` : `$${Number(n || 0).toLocaleString()}`);
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrPayGrades() {
  const [grades, setGrades] = useState([]);
  const [titles, setTitles] = useState([]);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState("");

  const load = () => fetch("/api/hr-pay-grades").then((r) => r.json()).then((d) => d?.ok && setGrades(d.items || [])).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/job-titles").then((r) => r.json()).then((d) => d?.ok && setTitles((d.items || []).filter((t) => t.active !== false))).catch(() => {});
  }, []);

  const byKey = useMemo(() => new Map(titles.map((t) => [t.key, t])), [titles]);
  const gradeOf = useMemo(() => { const m = new Map(); grades.forEach((g) => (g.titles || []).forEach((k) => m.set(k, g.code))); return m; }, [grades]);
  const ungraded = titles.filter((t) => !gradeOf.has(t.key)).length;
  const nextCode = () => `G${grades.reduce((n, g) => Math.max(n, Number(/^G(\d+)$/i.exec(g.code)?.[1] || 0)), 0) + 1}`;

  const save = async () => {
    setBusy(true);
    setMsg("");
    const { orig, createdAt, updatedAt, order, demo, ...g } = edit;
    const body = { ...g, from: Number(g.from), to: Number(g.to) };
    const req = orig ? json("PATCH", { ...body, code: orig, newCode: g.code }) : json("POST", body);
    const d = await fetch("/api/hr-pay-grades", req).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setMsg(`Saved: ${g.code} ${g.en}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Remove grade ${edit.orig}? Its job titles will have no grade.`)) return;
    setBusy(true);
    await fetch(`/api/hr-pay-grades?code=${encodeURIComponent(edit.orig)}`, { method: "DELETE" }).catch(() => {});
    setEdit(null);
    await load();
    setBusy(false);
  };

  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const toggleIn = (k, v) => setEdit((e) => ({ ...e, [k]: e[k].includes(v) ? e[k].filter((x) => x !== v) : [...e[k], v] }));
  const field = "rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm w-full";
  const chip = (on) => `rounded-full border px-3 py-1 text-sm transition ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:border-indigo-400"}`;

  if (edit) {
    const q = find.trim().toLowerCase();
    const hits = q ? titles.filter((t) => !edit.titles.includes(t.key) && [t.en, t.km, t.zh, t.dept].some((x) => String(x || "").toLowerCase().includes(q))).slice(0, 8) : [];
    const badRange = edit.from !== "" && edit.to !== "" && Number(edit.from) > Number(edit.to);
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <h2 className="font-bold">{edit.orig ? `Edit grade · ${edit.orig}` : "New grade"}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-[90px_1fr_1fr_1fr] gap-2">
          <input className={`${field} font-bold uppercase`} placeholder="Code" value={edit.code} onChange={(e) => set("code", e.target.value.toUpperCase())} maxLength={8} />
          <input className={field} placeholder="English" value={edit.en} onChange={(e) => set("en", e.target.value)} maxLength={60} />
          <input className={field} placeholder="ខ្មែរ (Khmer)" value={edit.km} onChange={(e) => set("km", e.target.value)} maxLength={80} />
          <input className={field} placeholder="中文 (Chinese)" value={edit.zh} onChange={(e) => set("zh", e.target.value)} maxLength={80} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Monthly salary</span>
          <input type="number" min="0" className={`${field} w-28`} placeholder="From" value={edit.from} onChange={(e) => set("from", e.target.value)} />
          <span>–</span>
          <input type="number" min="0" className={`${field} w-28`} placeholder="To" value={edit.to} onChange={(e) => set("to", e.target.value)} />
          {["USD", "KHR"].map((c) => <button key={c} onClick={() => set("currency", c)} className={chip(edit.currency === c)}>{c === "USD" ? "$ USD" : "៛ KHR"}</button>)}
          {badRange && <span className="text-red-600">From must not be more than To.</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold mr-1">Levels</span>
          {LEVELS.map(([k, l]) => <button key={k} onClick={() => toggleIn("levels", k)} className={chip(edit.levels.includes(k))}>{l}</button>)}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">Job titles in this grade</div>
          <div className="flex flex-wrap gap-1.5 items-center">
            {edit.titles.map((k) => (
              <span key={k} className="flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 px-2.5 py-0.5 text-sm">
                {byKey.get(k)?.en || k}
                <button onClick={() => toggleIn("titles", k)}><X size={13} /></button>
              </span>
            ))}
            <div className="relative">
              <Search size={14} className="absolute left-2 top-2 text-slate-400" />
              <input className="rounded-lg border border-slate-300 pl-7 pr-2 py-1 text-sm w-56" placeholder="Find a job title…" value={find} onChange={(e) => setFind(e.target.value)} />
              {hits.length > 0 && (
                <div className="absolute z-20 mt-1 w-80 rounded-lg border border-slate-200 bg-white shadow-lg">
                  {hits.map((t) => {
                    const other = gradeOf.get(t.key);
                    return (
                      <button key={t.key} onClick={() => { toggleIn("titles", t.key); setFind(""); }} className="block w-full text-left px-3 py-1.5 text-sm hover:bg-indigo-50">
                        {t.en} <span className="text-slate-400">· {t.km} · {t.zh}</span>{other && other !== edit.orig && <span className="text-amber-600"> · in {other}, will move</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {edit.orig && <button onClick={remove} disabled={busy} className="flex items-center gap-1 text-red-600 text-sm font-semibold"><Trash2 size={15} /> Remove</button>}
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || !edit.en.trim() || !edit.code.trim() || badRange || edit.from === "" || edit.to === ""} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600"><b>{grades.length}</b> grades · <b className={ungraded ? "text-amber-600" : ""}>{ungraded}</b> job titles without a grade</span>
        {msg && <span className="text-sm text-slate-500">· {msg}</span>}
        <button onClick={() => { setMsg(""); setEdit({ orig: null, code: nextCode(), en: "", km: "", zh: "", from: "", to: "", currency: "USD", levels: [], titles: [] }); }}
          className="ml-auto flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-semibold"><Plus size={15} /> New grade</button>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {grades.map((g) => {
          const names = (g.titles || []).map((k) => byKey.get(k)?.en).filter(Boolean);
          return (
            <button key={g.code} onClick={() => { setMsg(""); setEdit({ levels: [], titles: [], currency: "USD", ...g, orig: g.code }); }} className="text-left rounded-xl bg-white border border-slate-200 hover:border-indigo-400 p-3">
              <div className="flex items-center gap-2">
                <span className="rounded bg-indigo-600 text-white text-xs font-bold px-2 py-0.5">{g.code}</span>
                <span className="font-bold">{g.en}</span>
                <span className="text-sm text-slate-500 truncate">{g.km} · {g.zh}</span>
              </div>
              <div className="mt-1 text-sm"><b>{money(g.from, g.currency)} – {money(g.to, g.currency)}</b> / month</div>
              <div className="text-xs text-slate-500">{(g.levels || []).map((l) => LEVEL_NAME[l]).join(" · ") || "No level"}</div>
              <div className="mt-1 text-xs text-indigo-700 line-clamp-2">{names.length ? `${names.length} titles: ${names.slice(0, 6).join(", ")}${names.length > 6 ? ` +${names.length - 6} more` : ""}` : "No job titles"}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
