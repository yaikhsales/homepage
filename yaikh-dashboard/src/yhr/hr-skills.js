// HR Settings → Skills (demo copy of Yai Cloud's). /api/hr-skills.
// One company-wide list; each skill has 3 names, a category and people tagged.
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, X, Trash2, Sparkles } from "lucide-react";

const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrSkills() {
  const [skills, setSkills] = useState([]);
  const [cats, setCats] = useState([]);
  const [stdCount, setStdCount] = useState(21);
  const [people, setPeople] = useState([]);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [find, setFind] = useState("");
  const [newCat, setNewCat] = useState("");

  const load = () => fetch("/api/hr-skills").then((r) => r.json()).then((d) => {
    if (!d?.ok) return;
    setSkills(d.items || []); setCats(d.cats || []); setStdCount(d.standardCount || 21);
  }).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => d?.ok && setPeople(d.items || [])).catch(() => {});
  }, []);

  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const first = (no) => (byNo.get(no)?.name_en || no).split(" ").slice(-1)[0];
  const tagged = new Set(skills.flatMap((s) => s.people || [])).size;

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const hit = (k) => !s || [k.en, k.km, k.zh].some((x) => String(x || "").toLowerCase().includes(s))
      || (k.people || []).some((no) => { const p = byNo.get(no); return p && [p.name_en, p.name_kh, p.no].some((x) => String(x || "").toLowerCase().includes(s)); });
    return cats.map((c) => [c, skills.filter((k) => k.cat === c.id && hit(k))]).filter(([, l]) => l.length);
  }, [cats, skills, q, byNo]);

  const addStandard = async () => {
    setBusy(true);
    const d = await fetch("/api/hr-skills", json("POST", { standard: true })).then((r) => r.json()).catch(() => null);
    setMsg(d?.ok ? (d.added ? `Added ${d.added} standard skills.` : "Standard skills are already there.") : "Could not add.");
    await load();
    setBusy(false);
  };
  const save = async () => {
    setBusy(true);
    setMsg("");
    const { key, createdAt, updatedAt, order, ...body } = edit;
    if (newCat.trim()) body.cat = newCat.trim();
    const d = await fetch("/api/hr-skills", key ? json("PATCH", { key, ...body }) : json("POST", body)).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setNewCat(""); setMsg(`Saved: ${body.en}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Remove the skill "${edit.en}"?`)) return;
    setBusy(true);
    await fetch(`/api/hr-skills?key=${encodeURIComponent(edit.key)}`, { method: "DELETE" }).catch(() => {});
    setEdit(null);
    await load();
    setBusy(false);
  };

  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const field = "rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm w-full";
  const chip = (on) => `rounded-full border px-3 py-1 text-sm transition ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:border-indigo-400"}`;

  if (edit) {
    const f = find.trim().toLowerCase();
    const hits = f ? people.filter((p) => !edit.people.includes(p.no) && [p.name_en, p.name_kh, p.no, p.section].some((x) => String(x || "").toLowerCase().includes(f))).slice(0, 8) : [];
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <h2 className="font-bold">{edit.key ? `Edit skill · ${edit.en}` : "New skill"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={field} placeholder="English" value={edit.en} onChange={(e) => set("en", e.target.value)} maxLength={60} />
          <input className={field} placeholder="ខ្មែរ (Khmer)" value={edit.km} onChange={(e) => set("km", e.target.value)} maxLength={80} />
          <input className={field} placeholder="中文 (Chinese)" value={edit.zh} onChange={(e) => set("zh", e.target.value)} maxLength={80} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold mr-1">Category</span>
          {cats.map((c) => <button key={c.id} onClick={() => { set("cat", c.id); setNewCat(""); }} className={chip(!newCat && edit.cat === c.id)}>{c.en}</button>)}
          <input className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-sm w-40" placeholder="+ New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} maxLength={40} />
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">People with this skill</div>
          <div className="flex flex-wrap gap-1.5 items-center">
            {edit.people.map((no) => (
              <span key={no} className="flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 px-2.5 py-0.5 text-sm">
                {byNo.get(no)?.name_en || no}
                <button onClick={() => set("people", edit.people.filter((x) => x !== no))}><X size={13} /></button>
              </span>
            ))}
            <div className="relative">
              <Search size={14} className="absolute left-2 top-2 text-slate-400" />
              <input className="rounded-lg border border-slate-300 pl-7 pr-2 py-1 text-sm w-56" placeholder="Find a person…" value={find} onChange={(e) => setFind(e.target.value)} />
              {hits.length > 0 && (
                <div className="absolute z-20 mt-1 w-72 rounded-lg border border-slate-200 bg-white shadow-lg">
                  {hits.map((p) => (
                    <button key={p.no} onClick={() => { set("people", [...edit.people, p.no]); setFind(""); }} className="block w-full text-left px-3 py-1.5 text-sm hover:bg-indigo-50">
                      {p.name_en} <span className="text-slate-400">· {p.name_kh} · {p.no} · {p.section}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {edit.key && <button onClick={remove} disabled={busy} className="flex items-center gap-1 text-red-600 text-sm font-semibold"><Trash2 size={15} /> Remove</button>}
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setNewCat(""); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || !edit.en.trim()} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600"><b>{skills.length}</b> skills · <b>{tagged}</b> people tagged</span>
        {msg && <span className="text-sm text-slate-500">· {msg}</span>}
        <div className="relative ml-auto">
          <Search size={14} className="absolute left-2 top-2 text-slate-400" />
          <input className="rounded-lg border border-slate-300 pl-7 pr-2 py-1 text-sm w-48" placeholder="Skill or person…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={addStandard} disabled={busy} className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"><Sparkles size={15} /> Add standard skills ({stdCount})</button>
        <button onClick={() => { setMsg(""); setNewCat(""); setEdit({ key: null, en: "", km: "", zh: "", cat: "Sewing machines", people: [] }); }} className="flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-semibold"><Plus size={15} /> New skill</button>
      </div>
      {skills.length === 0 && <p className="rounded-xl bg-white border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No skills yet — tap “Add standard skills” to start.</p>}
      {groups.map(([c, list]) => (
        <div key={c.id}>
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">{[c.en, c.km, c.zh].filter(Boolean).join(" · ")}</div>
          <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
            {list.map((k) => {
              const ppl = k.people || [];
              return (
                <button key={k.key} onClick={() => { setMsg(""); setNewCat(""); setEdit({ people: [], ...k }); }} className="text-left rounded-lg bg-white border border-slate-200 hover:border-indigo-400 px-3 py-2">
                  <div className="font-semibold text-sm leading-tight">{k.en}</div>
                  <div className="text-xs text-slate-500 truncate">{k.km} · {k.zh}</div>
                  <div className="text-xs text-indigo-700 mt-0.5 truncate">{ppl.length ? `${ppl.length} ${ppl.length === 1 ? "person" : "people"}: ${ppl.slice(0, 3).map(first).join(", ")}${ppl.length > 3 ? "…" : ""}` : "No one yet"}</div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
