// HR Settings → Assign CCTV cameras (demo copy of Yai Cloud's).
// A register only: no video link yet. /api/hr-cctv.
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Info } from "lucide-react";

const PURPOSES = [
  ["attendance", "Attendance AI", "bg-green-100 text-green-700"],
  ["safety", "Safety", "bg-amber-100 text-amber-700"],
  ["production", "Production line", "bg-blue-100 text-blue-700"],
  ["security", "Security", "bg-slate-200 text-slate-700"],
];
const P = Object.fromEntries(PURPOSES.map(([k, l, c]) => [k, { l, c }]));
const checkStream = (url) => {
  if (!url) return null;
  const m = /^(rtsp|https):\/\/([^/\s?#]+)([/?#][^\s]*)?$/i.exec(url);
  if (!m) return "Must start with rtsp:// or https://";
  if (m[2].includes("@")) return "Don't put a user name or password in the address";
  return null;
};
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrCctv() {
  const [cams, setCams] = useState([]);
  const [people, setPeople] = useState([]);
  const [edit, setEdit] = useState(null);
  const [filter, setFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => fetch("/api/hr-cctv").then((r) => r.json()).then((d) => d?.ok && setCams(d.items || [])).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => d?.ok && setPeople(d.items || [])).catch(() => {});
  }, []);

  const depts = useMemo(() => [...new Set(people.map((p) => p.section).filter(Boolean))].sort(), [people]);
  const off = cams.filter((c) => c.status === "off").length;
  const shown = filter === "all" ? cams : cams.filter((c) => (c.purposes || []).includes(filter));

  const save = async () => {
    setBusy(true);
    setMsg("");
    const { id, createdAt, updatedAt, demo, ...body } = edit;
    const d = await fetch("/api/hr-cctv", id ? json("PATCH", { id, ...body }) : json("POST", body)).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setMsg(`Saved: ${body.name}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm(`Remove the camera "${edit.name}" from the register?`)) return;
    setBusy(true);
    await fetch(`/api/hr-cctv?id=${encodeURIComponent(edit.id)}`, { method: "DELETE" }).catch(() => {});
    setEdit(null);
    await load();
    setBusy(false);
  };

  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const toggleIn = (k, v) => setEdit((e) => ({ ...e, [k]: e[k].includes(v) ? e[k].filter((x) => x !== v) : [...e[k], v] }));
  const field = "rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm w-full";
  const chip = (on) => `rounded-full border px-3 py-1 text-sm transition ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700 hover:border-indigo-400"}`;

  if (edit) {
    const urlErr = checkStream(edit.url);
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-4">
        <h2 className="font-bold">{edit.id ? `Edit camera · ${edit.name}` : "New camera"}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_110px] gap-2">
          <input className={field} placeholder="Name (e.g. Main gate cam)" value={edit.name} onChange={(e) => set("name", e.target.value)} maxLength={60} />
          <input className={field} placeholder="Area / line" value={edit.area} onChange={(e) => set("area", e.target.value)} maxLength={80} />
          <input className={field} placeholder="NVR channel" value={edit.nvr} onChange={(e) => set("nvr", e.target.value)} maxLength={10} />
        </div>
        <div>
          <input className={`${field} font-mono ${urlErr ? "border-red-400" : ""}`} placeholder="Stream address — rtsp://… or https://…" value={edit.url} onChange={(e) => set("url", e.target.value.trim())} maxLength={300} />
          <span className={`text-xs ${urlErr ? "text-red-600" : "text-slate-500"}`}>{urlErr || "No user name or password in the address — those are set on the recorder, not here."}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold mr-1">For</span>
          {PURPOSES.map(([k, l]) => <button key={k} onClick={() => toggleIn("purposes", k)} className={chip(edit.purposes.includes(k))}>{l}</button>)}
          <span className="text-sm font-semibold ml-4 mr-1">Status</span>
          {[["active", "Active"], ["off", "Off"]].map(([k, l]) => <button key={k} onClick={() => set("status", k)} className={chip(edit.status === k)}>{l}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold mr-1">Departments it watches</span>
          {depts.map((d) => <button key={d} onClick={() => toggleIn("departments", d)} className={chip(edit.departments.includes(d))}>{d}</button>)}
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          {edit.id && <button onClick={remove} disabled={busy} className="flex items-center gap-1 text-red-600 text-sm font-semibold"><Trash2 size={15} /> Remove</button>}
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || !edit.name.trim() || !!urlErr} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-slate-600"><b>{cams.length - off}</b> active cameras · <b>{off}</b> off</span>
        {msg && <span className="text-sm text-slate-500">· {msg}</span>}
        <button onClick={() => { setMsg(""); setEdit({ id: null, name: "", area: "", nvr: "", url: "", purposes: [], departments: [], status: "active" }); }}
          className="ml-auto flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-sm font-semibold"><Plus size={15} /> New camera</button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[["all", "All", cams.length], ...PURPOSES.map(([k, l]) => [k, l, cams.filter((c) => (c.purposes || []).includes(k)).length])].map(([k, l, n]) => (
          <button key={k} onClick={() => setFilter(k)} className={chip(filter === k)}>{l} <span className="opacity-60">{n}</span></button>
        ))}
      </div>
      <p className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 text-sm">
        <Info size={15} /> Just the register for now: the cameras aren't linked yet.
      </p>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {shown.map((c) => (
          <button key={c.id} onClick={() => { setMsg(""); setEdit({ purposes: [], departments: [], ...c }); }} className={`text-left rounded-xl bg-white border border-slate-200 hover:border-indigo-400 p-3 ${c.status === "off" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold mr-1">{c.name}</span>
              {(c.purposes || []).map((p) => P[p] && <span key={p} className={`rounded text-[10px] font-bold px-1.5 py-0.5 ${P[p].c}`}>{P[p].l}</span>)}
              {c.status === "off" && <span className="rounded bg-slate-700 text-white text-[10px] font-bold px-1.5 py-0.5">Off</span>}
            </div>
            <div className="mt-1 text-xs text-slate-500">{[c.area, (c.departments || []).join(", ")].filter(Boolean).join(" · ") || "—"}</div>
            <div className="mt-1 text-xs font-mono text-slate-600 truncate">{[c.nvr && `NVR CH ${c.nvr}`, c.url].filter(Boolean).join(" · ")}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
