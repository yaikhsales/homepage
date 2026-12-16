// HR Settings → Assign face scan machines (demo copy of Yai Cloud's).
// A register only: the machines aren't linked yet. /api/hr-face-machines.
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, X, Trash2, Info } from "lucide-react";

const DIRS = [["in", "In"], ["out", "Out"], ["both", "In & out"]];
const DIR_NAME = Object.fromEntries(DIRS);
const IPV4 = /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrFaceMachines() {
  const [machines, setMachines] = useState([]);
  const [people, setPeople] = useState([]);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState("");

  const load = () => fetch("/api/hr-face-machines").then((r) => r.json()).then((d) => d?.ok && setMachines(d.items || [])).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => d?.ok && setPeople(d.items || [])).catch(() => {});
  }, []);

  const depts = useMemo(() => [...new Set(people.map((p) => p.section).filter(Boolean))].sort(), [people]);
  const byNo = useMemo(() => new Map(people.map((p) => [p.no, p])), [people]);
  const clocksAt = (m, p) => (m.people || []).includes(p.no) || (m.departments || []).includes(p.section);
  const active = machines.filter((m) => m.status !== "off");
  const without = people.filter((p) => !active.some((m) => clocksAt(m, p))).length;

  const save = async () => {
    setBusy(true);
    setMsg("");
    const { id, createdAt, updatedAt, demo, ...body } = edit;
    const d = await fetch("/api/hr-face-machines", id ? json("PATCH", { id, ...body }) : json("POST", body)).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setMsg(`Saved: ${body.name}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Remove the machine "${edit.name}" from the register?`)) return;
    setBusy(true);
    await fetch(`/api/hr-face-machines?id=${encodeURIComponent(edit.id)}`, { method: "DELETE" }).catch(() => {});
    setEdit(null);
    await load();
    setBusy(false);
  };

  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const toggleIn = (k, v) => setEdit((e) => ({ ...e, [k]: e[k].includes(v) ? e[k].filter((x) => x !== v) : [...e[k], v] }));
  const field = "rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm w-full";
  const chip = (on) => `rounded-full border px-3 py-1 text-sm transition ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:border-indigo-400"}`;
  const note = (
    <p className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 text-sm">
      <Info size={15} /> Just the register for now: the machines aren't linked yet.
    </p>
  );

  if (edit) {
    const f = find.trim().toLowerCase();
    const hits = f ? people.filter((p) => !edit.people.includes(p.no) && [p.name_en, p.name_kh, p.no, p.section].some((x) => String(x || "").toLowerCase().includes(f))).slice(0, 8) : [];
    const badIp = edit.ip && !IPV4.test(edit.ip);
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <h2 className="font-bold">{edit.id ? `Edit machine · ${edit.name}` : "New machine"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input className={field} placeholder="Name (e.g. Main gate 1)" value={edit.name} onChange={(e) => set("name", e.target.value)} maxLength={60} />
          <input className={field} placeholder="Where it stands" value={edit.place} onChange={(e) => set("place", e.target.value)} maxLength={80} />
          <input className={field} placeholder="Serial number" value={edit.sn} onChange={(e) => set("sn", e.target.value)} maxLength={40} />
          <div>
            <input className={`${field} ${badIp ? "border-red-400" : ""}`} placeholder="IP (e.g. 192.168.10.30)" value={edit.ip} onChange={(e) => set("ip", e.target.value.trim())} maxLength={15} />
            {badIp && <span className="text-xs text-red-600">IP must look like 192.168.1.20</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold mr-1">Direction</span>
          {DIRS.map(([k, l]) => <button key={k} onClick={() => set("direction", k)} className={chip(edit.direction === k)}>{l}</button>)}
          <span className="text-sm font-semibold ml-4 mr-1">Status</span>
          {[["active", "Active"], ["off", "Off"]].map(([k, l]) => <button key={k} onClick={() => set("status", k)} className={chip(edit.status === k)}>{l}</button>)}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">Clocks here — departments</div>
          <div className="flex flex-wrap gap-1.5">
            {depts.map((d) => <button key={d} onClick={() => toggleIn("departments", d)} className={chip(edit.departments.includes(d))}>{d}</button>)}
          </div>
          <div className="text-sm font-semibold pt-1">Clocks here — people</div>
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
                  {hits.map((p) => (
                    <button key={p.no} onClick={() => { toggleIn("people", p.no); setFind(""); }} className="block w-full text-left px-3 py-1.5 text-sm hover:bg-indigo-50">
                      {p.name_en} <span className="text-slate-400">· {p.name_kh} · {p.no} · {p.section}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {edit.id && <button onClick={remove} disabled={busy} className="flex items-center gap-1 text-red-600 text-sm font-semibold"><Trash2 size={15} /> Remove</button>}
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || !edit.name.trim() || badIp} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600"><b>{active.length}</b> active machines · <b className={without ? "text-amber-600" : ""}>{without}</b> people without a machine</span>
        {msg && <span className="text-sm text-slate-500">· {msg}</span>}
        <button onClick={() => { setMsg(""); setEdit({ id: null, name: "", place: "", sn: "", ip: "", direction: "both", status: "active", departments: [], people: [] }); }}
          className="ml-auto flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-semibold"><Plus size={15} /> New machine</button>
      </div>
      {note}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {machines.map((m) => {
          const n = people.filter((p) => clocksAt(m, p)).length;
          return (
            <button key={m.id} onClick={() => { setMsg(""); setEdit({ departments: [], people: [], ...m }); }} className={`text-left rounded-xl bg-white border border-slate-200 hover:border-indigo-400 p-3 ${m.status === "off" ? "opacity-60" : ""}`}>
              <div className="flex items-center gap-2">
                <span className="font-bold">{m.name}</span>
                <span className="rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5">{DIR_NAME[m.direction] || "In & out"}</span>
                {m.status === "off" && <span className="rounded bg-slate-700 text-white text-[10px] font-bold px-1.5 py-0.5">Off</span>}
              </div>
              <div className="mt-1 text-xs text-slate-500">{[m.place, m.ip, m.sn && `SN ${m.sn}`].filter(Boolean).join(" · ") || "—"}</div>
              <div className="mt-1 text-xs text-indigo-700">{(m.departments || []).join(", ") || "No departments"} · {n} people</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
