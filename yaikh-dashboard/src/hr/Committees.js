// Org Chart › small charts (Gamini 2026-12-27: "smaller charts for the safety committee, first aid, the union, and every line").
// People come from the live staff list, so a person who leaves drops out and the next one steps in. The seats are sample data.
import React, { useMemo, useState } from "react";
import { ShieldCheck, HeartPulse, Users, Factory } from "lucide-react";

const KINDS = [["safety", "Safety committee", ShieldCheck, "#ea580c"], ["aid", "First aid", HeartPulse, "#e11d48"], ["union", "Union", Users, "#0284c7"], ["line", "Every line", Factory, "#059669"]];
const has = (p, re) => re.test(p.position || p.title || "");
const initials = (s) => String(s || "").split(/\s+/).map((x) => x[0]).slice(0, 2).join("");

function seats(kind, people, line) {
  const used = new Set(), take = (f, n = 1) => { const r = people.filter((p) => !used.has(p.no) && f(p)).slice(0, n); r.forEach((p) => used.add(p.no)); return r; };
  const s = (label, list) => list.map((p) => ({ p, label }));
  if (kind === "line") return { top: s("Line leader", take((p) => p.line === line && has(p, /leader|supervisor/i))), groups: [["Workers", people.filter((p) => p.line === line && !used.has(p.no)).map((p) => ({ p, label: p.position || p.title }))]] };
  if (kind === "union") return { top: s("Chairperson", take((p) => has(p, /Sewing Leader/))), groups: [["Officers", [...s("Vice chairperson", take((p) => has(p, /Cutter/))), ...s("Secretary", take((p) => has(p, /Packing Worker/)))]], ["Line representatives", s("Representative", [...new Set(people.map((p) => p.line).filter(Boolean))].sort().slice(0, 6).flatMap((l) => take((p) => p.line === l && has(p, /Operator/))))]] };
  if (kind === "aid") return { top: s("Head of first aid", take((p) => has(p, /Admin Supervisor|HR Officer/))), groups: [["Sewing", s("First aider", take((p) => p.section === "Sewing" && has(p, /Leader/), 4))], ["Cutting", s("First aider", take((p) => p.section === "Cutting", 2))], ["Finishing", s("First aider", take((p) => p.section === "Finishing", 2))], ["Warehouse", s("First aider", take((p) => p.section === "Warehouse", 2))]] };
  return { top: s("Chairperson", take((p) => has(p, /Factory Manager/))), groups: [["Company side", [...s("Secretary", take((p) => has(p, /Compliance (Officer|Supervisor)/))), ...s("Member", take((p) => has(p, /HR Manager|Production Manager/), 2)), ...s("Member", take((p) => has(p, /Electrician/)))]], ["Worker side", s("Member", ["Sewing", "Cutting", "Finishing", "Warehouse"].flatMap((x) => take((p) => p.section === x && has(p, /Operator|Cutter|Worker/))))]] };
}

const Card = ({ x, color, big, onPerson }) => (
  <button onClick={() => onPerson(x.p)} className={`bg-white rounded-2xl shadow-md border-t-4 text-center text-slate-900 hover:-translate-y-0.5 transition ${big ? "w-56 p-4" : "w-[9.5rem] p-3"}`} style={{ borderColor: color }}>
    <span className={`mx-auto rounded-full text-white font-black flex items-center justify-center ${big ? "w-16 h-16 text-[20px]" : "w-11 h-11 text-[14px]"}`} style={{ background: color }} aria-hidden="true">{initials(x.p.name_en)}</span>
    <span className={`block mt-2 font-black leading-tight ${big ? "text-[17px]" : "text-[13.5px]"}`}>{x.p.name_en}</span>
    <span className="block text-[12.5px] text-slate-500" lang="km" translate="no">{x.p.name_kh}</span>
    <span className="inline-block mt-1.5 text-[12.5px] font-bold" style={{ color }}>{x.label}</span>
  </button>
);

export default function Committees({ people, onPerson }) {
  const [kind, setKind] = useState("safety");
  const lines = useMemo(() => [...new Set(people.map((p) => p.line).filter(Boolean))].sort((a, b) => /^Line/.test(b) - /^Line/.test(a) || a.localeCompare(b, undefined, { numeric: true })), [people]);
  const [line, setLine] = useState("");
  const active = useMemo(() => people.filter((p) => p.status === "active"), [people]);
  const at = line || lines[0];
  const c = useMemo(() => seats(kind, active, at), [kind, active, at]);
  const color = KINDS.find(([k]) => k === kind)[3];
  if (!people.length) return <div className="text-center text-slate-400 py-12">Loading…</div>;
  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {KINDS.map(([k, l, Icon, col]) => <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-bold border-2 ${kind === k ? "bg-white text-slate-900" : "bg-slate-800 text-slate-200 border-transparent hover:bg-slate-700"}`} style={kind === k ? { borderColor: col } : undefined}><Icon size={18} style={{ color: col }} aria-hidden="true" /><span>{l}</span></button>)}
        <span className="ml-auto text-[13.5px] text-slate-300">When a person leaves, the next one steps in. The seats are sample data.</span>
      </div>
      {kind === "line" && <div className="flex flex-wrap gap-1.5 mb-2">{lines.map((l) => <button key={l} onClick={() => setLine(l)} className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${l === at ? "bg-emerald-700 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>{l}</button>)}</div>}
      <div className="rounded-2xl bg-slate-100 p-6 overflow-x-auto">
        <div className="flex justify-center gap-4 min-w-max mx-auto">{c.top.slice(0, 3).map((x) => <Card key={x.p.no} x={x} big color={color} onPerson={onPerson} />)}</div>
        <div className="mx-auto w-0.5 h-7 bg-slate-400" aria-hidden="true" />
        <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${c.groups.length > 2 ? c.groups.length : c.groups.length || 1}, minmax(0, 1fr))` }}>
          {c.groups.map(([g, list]) => (
            <div key={g} className="rounded-2xl border-2 border-dashed border-slate-300 p-4">
              <div className="text-center mb-3"><span className="text-[15px] font-black text-slate-800">{g}</span> <span className="text-[14px] font-bold text-slate-500 tabular-nums">{list.length}</span></div>
              <div className="flex flex-wrap justify-center gap-3">{list.map((x) => <Card key={x.p.no} x={x} color={color} onPerson={onPerson} />)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
