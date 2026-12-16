// HR Settings → Shifts (demo copy of Yai Cloud's Shifts). /api/hr-shifts.
// One shift per department and per person; a person's own shift beats their
// department's. People and departments come from the demo workforce.
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Moon, Sparkles, X, Search, Trash2 } from "lucide-react";

const DAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];
const mins = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + m; };
const span = (a, b) => ((mins(b) - mins(a)) + 1440) % 1440;
export const paidHours = (s) => {
  const total = span(s.start, s.end) - (s.breaks || []).reduce((n, b) => n + span(b.from, b.to), 0);
  const h = Math.max(0, total) / 60;
  return Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`;
};
const dayText = (days = []) => {
  if (!days.length) return "No days";
  const idx = days.map((d) => DAYS.findIndex(([k]) => k === d)).sort((a, b) => a - b);
  const run = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  return run && idx.length > 2 ? `${DAYS[idx[0]][1]}–${DAYS[idx[idx.length - 1]][1]}` : idx.map((i) => DAYS[i][1]).join(", ");
};
const BLANK = { en: "", km: "", zh: "", start: "08:00", end: "17:00", night: false, breaks: [{ from: "12:00", to: "13:00" }], days: ["mon", "tue", "wed", "thu", "fri", "sat"], departments: [], people: [] };
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrShifts() {
  const [shifts, setShifts] = useState([]);
  const [people, setPeople] = useState([]);
  const [edit, setEdit] = useState(null); // shift being edited (id null = new)
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState("");

  const load = () => fetch("/api/hr-shifts").then((r) => r.json()).then((d) => d?.ok && setShifts(d.items || [])).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => d?.ok && setPeople(d.items || [])).catch(() => {});
  }, []);

  const depts = useMemo(() => [...new Set(people.map((p) => p.section).filter(Boolean))].sort(), [people]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const shiftOfDept = useMemo(() => { const m = new Map(); shifts.forEach((s) => (s.departments || []).forEach((d) => m.set(d, s))); return m; }, [shifts]);
  const shiftOfPerson = useMemo(() => { const m = new Map(); shifts.forEach((s) => (s.people || []).forEach((p) => m.set(p, s))); return m; }, [shifts]);
  const peopleOn = (s) => people.filter((p) => shiftOfPerson.get(p.no)?.id === s.id || (!shiftOfPerson.has(p.no) && shiftOfDept.get(p.section)?.id === s.id)).length;
  const without = people.filter((p) => !shiftOfPerson.has(p.no) && !shiftOfDept.has(p.section)).length;

  const addStandard = async () => {
    setBusy(true);
    const d = await fetch("/api/hr-shifts", json("POST", { standard: true })).then((r) => r.json()).catch(() => null);
    setMsg(d?.ok ? (d.added ? `Added ${d.added} standard shift${d.added > 1 ? "s" : ""}.` : "Standard shifts are already there.") : "Could not add.");
    await load();
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    setMsg("");
    const { id, createdAt, updatedAt, ...body } = edit;
    const d = await fetch("/api/hr-shifts", id ? json("PATCH", { id, ...body }) : json("POST", body)).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setMsg(`Saved: ${body.en}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Remove the shift "${edit.en}"? People on it will have no shift.`)) return;
    setBusy(true);
    await fetch(`/api/hr-shifts?id=${encodeURIComponent(edit.id)}`, { method: "DELETE" }).catch(() => {});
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
    const hits = q ? people.filter((p) => !edit.people.includes(p.no) && [p.name_en, p.name_kh, p.no].some((x) => String(x || "").toLowerCase().includes(q))).slice(0, 8) : [];
    const elsewhere = (s) => s && s.id !== edit.id ? s.en : null;
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <h2 className="font-bold">{edit.id ? `Edit shift · ${edit.en}` : "New shift"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={field} placeholder="English" value={edit.en} onChange={(e) => set("en", e.target.value)} maxLength={60} />
          <input className={field} placeholder="ខ្មែរ (Khmer)" value={edit.km} onChange={(e) => set("km", e.target.value)} maxLength={80} />
          <input className={field} placeholder="中文 (Chinese)" value={edit.zh} onChange={(e) => set("zh", e.target.value)} maxLength={80} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">Start <input type="time" className={`${field} w-28`} value={edit.start} onChange={(e) => set("start", e.target.value)} /></label>
          <label className="flex items-center gap-2">End <input type="time" className={`${field} w-28`} value={edit.end} onChange={(e) => set("end", e.target.value)} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={edit.night} onChange={(e) => set("night", e.target.checked)} /> Night shift</label>
          <span className="text-slate-500">Paid {paidHours(edit)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold mr-1">Breaks</span>
          {edit.breaks.map((b, i) => (
            <span key={i} className="flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200 px-2 py-1">
              <input type="time" className="bg-transparent" value={b.from} onChange={(e) => set("breaks", edit.breaks.map((x, j) => (j === i ? { ...x, from: e.target.value } : x)))} />–
              <input type="time" className="bg-transparent" value={b.to} onChange={(e) => set("breaks", edit.breaks.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))} />
              <button onClick={() => set("breaks", edit.breaks.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500"><X size={14} /></button>
            </span>
          ))}
          {edit.breaks.length < 4 && <button onClick={() => set("breaks", [...edit.breaks, { from: "15:00", to: "15:15" }])} className="text-indigo-600 font-semibold">+ Break</button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map(([k, l]) => <button key={k} onClick={() => toggleIn("days", k)} className={chip(edit.days.includes(k))}>{l}</button>)}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">Given to — departments</div>
          <div className="flex flex-wrap gap-1.5">
            {depts.map((d) => {
              const other = elsewhere(shiftOfDept.get(d));
              return <button key={d} onClick={() => toggleIn("departments", d)} className={chip(edit.departments.includes(d))} title={other ? `Now on ${other} — will move` : ""}>{d}{other && !edit.departments.includes(d) ? <span className="ml-1 text-[10px] opacity-60">({other})</span> : null}</button>;
            })}
          </div>
          <div className="text-sm font-semibold pt-1">Given to — people <span className="font-normal text-slate-500">(their own shift beats the department's)</span></div>
          <div className="flex flex-wrap gap-1.5 items-center">
            {edit.people.map((no) => (
              <span key={no} className="flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 px-2.5 py-0.5 text-sm">
                {byNo.get(no)?.name_en || no}
                <button onClick={() => toggleIn("people", no)}><X size={13} /></button>
              </span>
            ))}
            <div className="relative">
              <Search size={14} className="absolute left-2 top-2 text-slate-400" />
              <input className="rounded-lg border border-slate-300 pl-7 pr-2 py-1 text-sm w-56" placeholder="Find a person…" value={find} onChange={(e) => setFind(e.target.value)} />
              {hits.length > 0 && (
                <div className="absolute z-20 mt-1 w-72 rounded-lg border border-slate-200 bg-white shadow-lg">
                  {hits.map((p) => {
                    const other = elsewhere(shiftOfPerson.get(p.no));
                    return (
                      <button key={p.no} onClick={() => { toggleIn("people", p.no); setFind(""); }} className="block w-full text-left px-3 py-1.5 text-sm hover:bg-indigo-50">
                        {p.name_en} <span className="text-slate-400">· {p.name_kh} · {p.no} · {p.section}</span>{other && <span className="text-amber-600"> · on {other}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {edit.id && <button onClick={remove} disabled={busy} className="flex items-center gap-1 text-red-600 text-sm font-semibold"><Trash2 size={15} /> Remove</button>}
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || !edit.en.trim()} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600"><b>{shifts.length}</b> shifts · <b className={without ? "text-amber-600" : ""}>{without}</b> people without a shift</span>
        {msg && <span className="text-sm text-slate-500">· {msg}</span>}
        <button onClick={addStandard} disabled={busy} className="ml-auto flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"><Sparkles size={15} /> Add standard shifts</button>
        <button onClick={() => { setMsg(""); setEdit({ ...BLANK, id: null }); }} className="flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-semibold"><Plus size={15} /> New shift</button>
      </div>
      {shifts.length === 0 && <p className="rounded-xl bg-white border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No shifts yet — tap “Add standard shifts” to start with Day, Office and Night.</p>}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {shifts.map((s) => (
          <button key={s.id} onClick={() => { setMsg(""); setEdit({ ...BLANK, ...s }); }} className="text-left rounded-xl bg-white border border-slate-200 hover:border-indigo-400 p-3">
            <div className="flex items-center gap-2">
              <span className="font-bold">{s.en}</span>
              <span className="text-sm text-slate-500 truncate">{s.km} · {s.zh}</span>
              {s.night && <span className="ml-auto flex items-center gap-1 rounded bg-slate-800 text-white text-[10px] px-1.5 py-0.5"><Moon size={11} /> Night</span>}
            </div>
            <div className="mt-1 text-sm"><b>{s.start}–{s.end}</b> · {paidHours(s)} paid · {dayText(s.days)}</div>
            <div className="text-xs text-slate-500">{(s.breaks || []).length ? `Break ${s.breaks.map((b) => `${b.from}–${b.to}`).join(", ")}` : "No break"}</div>
            <div className="mt-1 text-xs text-indigo-700">{(s.departments || []).length} departments · {peopleOn(s)} people</div>
          </button>
        ))}
      </div>
    </div>
  );
}
