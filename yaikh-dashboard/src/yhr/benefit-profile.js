/* YHR → Benefits Direct / Benefits Indirect (?group=direct|indirect; rebuilt 2026-12-16):
 * who receives which benefits. Direct = production departments, Indirect = office /
 * corporate office (per department, HR Settings → Job titles & departments).
 *
 * Departments (with headcount) → people (title, basic, package) → one
 * person's profile: basic, OT, shift and every allowance. Values start from
 * the person's job title profile (HR Settings → Pay & benefits); annual
 * increments / performance raises / promotions / corrections are made here on
 * the person only, with a history (old → new, reason, effective date, by) and
 * a "reset to title default". Bulk annual increment for a department or the
 * ticked people, with a preview. API: /api/hr-benefit-people.
 * Payroll and TOS still read /api/benefit-profiles (unchanged).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Video, Search, TrendingUp, RotateCcw, Pencil, History, X } from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import BenefitContract from "./benefit-contract";

const COMPANY = "TEST FACTORY CO LTD";
const REASONS = ["Annual increment", "Performance", "Promotion", "Correction"];
const UNIT = { month: "/ month", day: "/ day", ot_day: "/ OT day", year: "days / year", auto: "by years" };
const usd = (n) => `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const showVal = (v) => (typeof v === "boolean" ? (v ? "Yes / on" : "No / off") : typeof v === "number" ? usd(v) : String(v ?? "—"));
const initials = (n) => String(n || "?").split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();

export default function BenefitProfile({ onBack }) {
  const navigate = useNavigate();
  const location = useLocation();
  // One page (Gamini 2026-12-21): All / Direct / Indirect filter; old ?group=direct|indirect links preset it.
  const side = ["direct", "indirect"].includes(new URLSearchParams(location.search).get("group")) ? new URLSearchParams(location.search).get("group") : "all";
  // Tabs (Gamini 2026-12-21): By contract type (default) · Employee benefits · People & packages (the per-person pay editor below).
  const tab = ["contract", "employee", "people"].includes(new URLSearchParams(location.search).get("tab")) ? new URLSearchParams(location.search).get("tab") : "contract";
  const setTab = (t) => { const sp = new URLSearchParams(location.search); sp.set("tab", t); if (t !== "employee") sp.delete("emp"); navigate(`${location.pathname}?${sp}`, { replace: true }); };
  const [team, setTeam] = useState("");
  const [loadErr, setLoadErr] = useState("");
  const [deps, setDeps] = useState(null);
  const [dept, setDept] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [ticked, setTicked] = useState(new Set());
  const [bulk, setBulk] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const load = useCallback(() => (side === "all"
    ? Promise.all(["direct", "indirect"].map((g) => fetch(`/api/hr-benefit-people?group=${g}`).then((r) => r.json()))).then(([a, b]) => (a?.ok && b?.ok ? { ok: true, departments: [...a.departments, ...b.departments] } : (a?.ok ? b : a)))
    : fetch(`/api/hr-benefit-people?group=${side}`).then((r) => r.json())).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setLoadErr("");
    setDeps(d.departments);
    setDept((cur) => (d.departments.some((g) => g.dept === cur) ? cur : d.departments[0]?.dept || ""));
  }).catch((e) => { setLoadErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the people list."); setDeps((cur) => cur || []); }), [side]);
  const retry = () => { setLoadErr(""); setDeps(null); load(); };
  const switchSide = (g) => { setDeps(null); setOpen(null); setQ(""); setTeam(""); setTicked(new Set()); navigate(`${location.pathname}?${g === "all" ? "" : `group=${g}&`}tab=${tab}`, { replace: true }); };
  useEffect(() => { load(); }, [load]);

  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const group = deps?.find((g) => g.dept === dept);
  const people = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? (deps || []).flatMap((g) => g.people) : (group?.people || []).filter((p) => !team || p.line === team);
    return list.filter((p) => !s || [p.name, p.title, p.no, p.line].some((x) => String(x || "").toLowerCase().includes(s)));
  }, [deps, group, q, team]);
  const headcount = (deps || []).reduce((n, g) => n + g.count, 0);
  const tick = (no) => setTicked((t) => { const n = new Set(t); n.has(no) ? n.delete(no) : n.add(no); return n; });

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">{side === "all" ? "Benefit Profile" : side === "direct" ? "Benefits Direct" : "Benefits Indirect"}</h2>
            <div className="text-xs text-slate-400">{COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-black text-slate-800 tracking-tight">{side === "all" ? "Benefit Profile" : side === "direct" ? "Benefits Direct" : "Benefits Indirect"}</h2>
        <span className="text-xs text-slate-400">{side === "all" ? "All staff" : side === "direct" ? "Production departments" : "Office / corporate office"} · Direct or Indirect is set per department in HR Settings</span>
        <div className="ml-auto flex items-center gap-2">
            <button onClick={() => navigate("/dashboard/hr-benefit-deduction")} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50" title="This month's one-off bonuses, retro pay, advances, union fees and other deductions">Benefit &amp; Deduction Entry</button>
            <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-sm font-bold">
            {[["all", "All"], ["direct", "Direct · production"], ["indirect", "Indirect · office"]].map(([g, l]) => (
              <button key={g} onClick={() => g !== side && switchSide(g)} className={`px-3 py-1.5 ${side === g ? (g === "all" ? "bg-indigo-600 text-white" : g === "direct" ? "bg-orange-500 text-white" : "bg-teal-600 text-white") : "bg-white text-slate-500 hover:bg-slate-50"}`}>{l}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="px-3 md:px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex items-center gap-1 md:gap-2 overflow-x-auto">
        {[["contract", "By contract type"], ["employee", "Employee benefits"], ["people", "People & packages"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
      </div>
      {tab !== "people" && <BenefitContract tab={tab} side={side} />}
      <div className={`flex-1 min-h-0 flex max-md:flex-col bg-slate-50/40 ${tab !== "people" ? "hidden" : ""}`}>
        <aside className="w-52 shrink-0 border-r border-slate-100 bg-white overflow-y-auto p-2 space-y-1 max-md:w-full max-md:border-r-0 max-md:border-b max-md:flex max-md:items-center max-md:gap-1 max-md:space-y-0 max-md:overflow-x-auto max-md:overflow-y-hidden">
          {loadErr ? (
            <div className="m-1 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 space-y-2">
              <div>{loadErr}</div>
              <button onClick={retry} className="rounded-lg bg-red-600 text-white px-3 py-1 text-xs font-bold">Retry</button>
            </div>
          ) : (
            <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wide text-slate-400 max-md:hidden">Departments · {deps ? headcount : "…"}</div>
          )}
          {(deps || []).map((g) => (
            <button key={g.dept} onClick={() => { setDept(g.dept); setTeam(""); setOpen(null); setQ(""); setTicked(new Set()); }}
              className={`w-full max-md:w-auto max-md:shrink-0 max-md:gap-2 flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap ${dept === g.dept && !q ? "bg-blue-600 text-white" : "hover:bg-slate-50 text-slate-700"}`}>
              <span className="truncate">{g.dept}</span>
              <span className={`text-xs rounded-full px-2 ${dept === g.dept && !q ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{g.count}</span>
            </button>
          ))}
          {!deps && <p className="text-sm text-slate-400 p-3">Loading…</p>}
          <button onClick={() => navigate("/dashboard/hr-settings")} className="mt-3 w-full text-left rounded-lg px-3 py-2 text-xs text-blue-700 hover:bg-blue-50 max-md:hidden">Title defaults: HR Settings → Pay & benefits ›</button>
        </aside>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          {open ? (
            <Person no={open} onClose={() => { setOpen(null); load(); }} />
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-slate-800 mr-1">{q ? (side === "all" ? "Search all departments" : `Search all ${side} departments`) : dept}</h3>
                {!q && group?.km && <span className="text-xs text-slate-400 mr-1">{group.km} · {group.zh}</span>}
                {!q && (group?.teams || []).length > 0 && ["", ...group.teams].map((t) => (
                  <button key={t || "all"} onClick={() => { setTeam(t); setTicked(new Set()); }} className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${team === t ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-300 text-slate-600"}`}>{t || "All teams"}</button>
                ))}
                <div className="relative">
                  <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person, title or line" className="rounded-lg border border-slate-300 bg-white pl-8 pr-2 py-1.5 text-sm w-60" />
                </div>
                <button onClick={() => setBulk(true)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-blue-600 text-white px-3 py-1.5 text-sm font-semibold">
                  <TrendingUp size={15} /> Annual increment{ticked.size ? ` (${ticked.size} ticked)` : ` · ${team ? `${dept} ${team}` : dept}`}
                </button>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <tr><th className="w-8"></th><th className="text-left px-2 py-2">Name</th><th className="text-left px-2">Job title</th><th className="text-left px-2">Line / team</th><th className="text-right px-2">Basic</th><th className="text-right px-4">Package / month</th></tr>
                  </thead>
                  <tbody>
                    {people.map((p) => (
                      <tr key={p.no} className="border-t border-slate-100 hover:bg-blue-50/60 cursor-pointer" onClick={() => setOpen(p.no)}>
                        <td className="text-center" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={ticked.has(p.no)} onChange={() => tick(p.no)} /></td>
                        <td className="px-2 py-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center shrink-0">{initials(p.name)}</span>
                            <div><div className="font-semibold leading-tight">{p.name}</div><div className="text-[11px] text-slate-400">{p.no}</div></div>
                            {p.personal && <span className="text-[10px] font-bold rounded bg-amber-100 text-amber-700 px-1.5">PERSONAL</span>}
                          </div>
                        </td>
                        <td className="px-2">{p.title}</td>
                        <td className="px-2 text-slate-500">{p.line || "—"}</td>
                        <td className="px-2 text-right font-semibold">{usd(p.basic)}</td>
                        <td className="px-4 text-right font-bold text-blue-700">{usd(p.total)}</td>
                      </tr>
                    ))}
                    {deps && !loadErr && people.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 py-8">No one here.</td></tr>}
                    {loadErr && <tr><td colSpan={6} className="text-center py-8"><span className="text-red-700 text-sm">{loadErr}</span> <button onClick={retry} className="ml-2 rounded-lg bg-red-600 text-white px-3 py-1 text-xs font-bold">Retry</button></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {bulk && <Bulk dept={team ? `${dept} ${team}` : dept} nos={ticked.size ? [...ticked] : team ? people.map((p) => p.no) : null} onClose={(saved) => { setBulk(false); if (saved) { setTicked(new Set()); load(); } }} />}
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function Person({ no, onClose }) {
  const [d, setD] = useState(null);
  const [change, setChange] = useState(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => fetch(`/api/hr-benefit-people?no=${encodeURIComponent(no)}`).then((r) => r.json()).then((x) => x?.ok && setD(x)).catch(() => {}), [no]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <p className="text-sm text-slate-400 p-6">Loading…</p>;

  const { person, resolved: r, titleProfile: t, personal } = d;
  const reset = async (field) => {
    const x = await fetch("/api/hr-benefit-people", json("PATCH", { no, field, reset: true, by: "HR (demo)" })).then((res) => res.json()).catch(() => null);
    setMsg(x?.ok ? "Back to the title default." : x?.error || "Could not reset.");
    load();
  };
  const save = async () => {
    const x = await fetch("/api/hr-benefit-people", json("PATCH", { no, field: change.field, value: change.bool ? change.value : Number(change.value), reason: change.reason, effective: change.effective, by: "HR (demo)" })).then((res) => res.json()).catch(() => null);
    if (x?.ok) { setChange(null); setMsg("Saved on this person only."); load(); } else setMsg(x?.error || "Could not save.");
  };

  const Row = ({ field, label, value, def, bool, unit, basis, note }) => (
    <tr className="border-t border-slate-100">
      <td className="px-3 py-1.5 min-w-[220px]"><div className="font-semibold leading-tight">{label}</div>{note && <div className="text-[11px] text-slate-400">{note}</div>}</td>
      <td className="px-2">{basis && <span className={`text-[10px] font-bold rounded px-1.5 py-0.5 ${basis === "law" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"}`}>{basis === "law" ? "LAW" : "POLICY"}</span>}</td>
      <td className="px-2 text-right font-semibold whitespace-nowrap">{bool ? (value ? "Yes" : "No") : usd(value)} <span className="text-xs text-slate-400 font-normal">{unit}</span></td>
      <td className="px-2 text-xs whitespace-nowrap">{personal[field] ? <span className="font-bold rounded bg-amber-100 text-amber-700 px-1.5 py-0.5">PERSONAL · title {bool ? (def ? "Yes" : "No") : usd(def)}</span> : <span className="text-slate-400">title default</span>}</td>
      <td className="px-3 text-right whitespace-nowrap">
        {field && <button onClick={() => setChange({ field, label, bool, value: bool ? !value : value, reason: REASONS[0], effective: today() })} className="text-blue-700 hover:underline text-xs font-semibold inline-flex items-center gap-0.5"><Pencil size={12} /> Change</button>}
        {field && personal[field] && <button onClick={() => reset(field)} className="ml-2 text-slate-500 hover:underline text-xs inline-flex items-center gap-0.5"><RotateCcw size={12} /> Reset</button>}
      </td>
    </tr>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 flex items-center gap-1"><ArrowLeft size={13} /> {person.dept}</button>
        <span className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">{initials(person.name)}</span>
        <div>
          <div className="font-black text-lg leading-tight">{person.name} <span className="text-sm font-normal text-slate-400">{person.nameKh}</span></div>
          <div className="text-xs text-slate-500">{person.no} · {person.title}{person.line ? ` · ${person.line}` : ""} · {d.years} years of service</div>
        </div>
        <div className="ml-auto text-right"><div className="text-xs text-slate-500">Package / month</div><div className="text-2xl font-black text-blue-700">{usd(d.total)}</div><div className="text-[11px] text-slate-400">title default {usd(t.total)}</div></div>
      </div>
      {msg && <div className="text-sm text-slate-600">{msg}</div>}
      {change && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm">
          <b>{change.label}</b>
          {change.bool
            ? <select className="rounded-lg border border-slate-300 px-2 py-1" value={change.value ? "1" : "0"} onChange={(e) => setChange({ ...change, value: e.target.value === "1" })}><option value="1">Yes / on</option><option value="0">No / off</option></select>
            : <input type="number" min="0" step="0.5" className="rounded-lg border border-slate-300 px-2 py-1 w-28" value={change.value} onChange={(e) => setChange({ ...change, value: e.target.value })} />}
          <select className="rounded-lg border border-slate-300 px-2 py-1" value={change.reason} onChange={(e) => setChange({ ...change, reason: e.target.value })}>{REASONS.map((x) => <option key={x}>{x}</option>)}</select>
          <span>from</span><input type="date" className="rounded-lg border border-slate-300 px-2 py-1" value={change.effective} onChange={(e) => setChange({ ...change, effective: e.target.value })} />
          <span className="text-xs text-slate-500">This person only — the title profile stays the same.</span>
          <button onClick={() => setChange(null)} className="ml-auto rounded-lg border border-slate-300 px-3 py-1">Cancel</button>
          <button onClick={save} disabled={!change.bool && change.value === ""} className="rounded-lg bg-blue-600 text-white px-3 py-1 font-semibold disabled:opacity-50">Save</button>
        </div>
      )}
      <div className="space-y-3">
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="flex items-center gap-1.5 font-bold text-sm mb-2"><History size={15} /> History</div>
          {d.history.length === 0 && <p className="text-xs text-slate-400">No personal changes yet — everything follows the title.</p>}
          <div className="grid sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
            {d.history.map((h, i) => (
              <div key={i} className="border-l-2 border-blue-300 pl-2 text-xs">
                <div className="font-semibold text-slate-800">{h.label}: {showVal(h.old)} → <span className="text-blue-700">{showVal(h.new)}</span></div>
                <div className="text-slate-500">{h.reason}{h.bulk ? ` (bulk ${h.bulk})` : ""} · from {h.effective} · {h.by}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              <Row field="basic" label="Basic salary" value={r.basic} def={t.basic} unit="/ month" />
              <Row field="otEligible" label="Overtime" bool value={r.ot.eligible} def={t.ot.eligible} note={r.ot.eligible ? `Day ${r.ot.normal}% · night ${r.ot.night}% · day off ${r.ot.restDay}%` : "No OT on this title"} />
              <Row label="Night work" bool value={r.night.eligible} def={t.night.eligible} note={r.night.eligible ? `${r.night.premium}% of the day rate` : ""} />
              <Row field="shiftAllowance" label="Shift allowance" value={r.shiftAllowance} def={t.shiftAllowance} unit="/ month" />
              {r.allowances.filter((a) => a.on || personal[`allowanceOn:${a.key}`]).map((a) => {
                const ta = t.allowances.find((x) => x.key === a.key) || {};
                const auto = a.unit === "auto";
                return <Row key={a.key} field={auto ? null : `allowance:${a.key}`} label={a.en} note={`${a.km} · ${a.zh}`} basis={a.basis}
                  value={auto ? d.seniority : a.amount} def={auto ? d.seniority : ta.amount} unit={auto ? "/ month (by years)" : UNIT[a.unit]} />;
              })}
            </tbody>
          </table>
          <OffAllowances r={r} onAdd={(a) => setChange({ field: `allowanceOn:${a.key}`, label: `${a.en} (on/off)`, bool: true, value: true, reason: REASONS[0], effective: today() })} />
        </div>
      </div>
    </div>
  );
}

function OffAllowances({ r, onAdd }) {
  const off = r.allowances.filter((a) => !a.on);
  if (!off.length) return null;
  return (
    <div className="border-t border-slate-100 px-3 py-2 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-slate-500">Not on this title:</span>
      {off.map((a) => <button key={a.key} onClick={() => onAdd(a)} className="rounded-full border border-slate-300 px-2 py-0.5 hover:border-blue-400">+ {a.en}</button>)}
    </div>
  );
}

function Bulk({ dept, nos, onClose }) {
  const [f, setF] = useState({ mode: "pct", value: "", reason: "Annual increment", effective: `${new Date().getFullYear() + 1}-01-01` });
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState("");
  const body = (preview) => ({ action: "bulk", ...(nos ? { nos } : { dept }), mode: f.mode, value: Number(f.value), reason: f.reason, effective: f.effective, by: "HR (demo)", preview });
  const preview = async () => {
    const d = await fetch("/api/hr-benefit-people", json("POST", body(true))).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setRows(d); setMsg(""); } else setMsg(d?.error || "Could not preview.");
  };
  const save = async () => {
    const d = await fetch("/api/hr-benefit-people", json("POST", body(false))).then((r) => r.json()).catch(() => null);
    if (d?.ok) onClose(true); else setMsg(d?.error || "Could not save.");
  };
  const input = "rounded-lg border border-slate-300 px-2 py-1 text-sm";
  return (
    <div className="fixed inset-0 z-[300] bg-slate-900/40 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose(false)}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center">
          <div><div className="font-black">Annual increment</div><div className="text-xs text-slate-500">{nos ? `${nos.length} people${dept ? ` · ${dept}` : ""}` : `Everyone in ${dept}`} · basic salary · this changes the people, not the title profiles</div></div>
          <button onClick={() => onClose(false)} className="ml-auto text-slate-400"><X size={18} /></button>
        </div>
        <div className="px-5 py-3 flex flex-wrap items-center gap-2 text-sm">
          {[["pct", "%"], ["usd", "$"]].map(([k, l]) => <button key={k} onClick={() => { setF({ ...f, mode: k }); setRows(null); }} className={`rounded-full border px-3 py-1 ${f.mode === k ? "bg-blue-600 border-blue-600 text-white" : "border-slate-300"}`}>{l}</button>)}
          <input type="number" min="0" step="0.5" className={`${input} w-24`} placeholder={f.mode === "pct" ? "e.g. 3" : "e.g. 10"} value={f.value} onChange={(e) => { setF({ ...f, value: e.target.value }); setRows(null); }} />
          <select className={input} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>{REASONS.map((x) => <option key={x}>{x}</option>)}</select>
          <span>from</span><input type="date" className={input} value={f.effective} onChange={(e) => setF({ ...f, effective: e.target.value })} />
          <button onClick={preview} disabled={!f.value} className="ml-auto rounded-lg border border-blue-600 text-blue-700 px-3 py-1 font-semibold disabled:opacity-40">Preview</button>
        </div>
        {msg && <div className="px-5 text-sm text-red-600">{msg}</div>}
        <div className="flex-1 overflow-y-auto px-5">
          {rows && (
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500"><tr><th className="text-left py-1">Name</th><th className="text-left">Title</th><th className="text-right">Now</th><th className="text-right">New</th></tr></thead>
              <tbody>{rows.rows.map((x) => <tr key={x.no} className="border-t border-slate-100"><td className="py-1">{x.name}</td><td>{x.title}</td><td className="text-right">{usd(x.old)}</td><td className="text-right font-semibold text-blue-700">{usd(x.new)}</td></tr>)}</tbody>
            </table>
          )}
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex items-center gap-2">
          {rows && <span className="text-sm text-slate-600">{rows.rows.length} people · +{usd(rows.total)} a month in basic salary</span>}
          <button onClick={() => onClose(false)} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={!rows} className="rounded-lg bg-blue-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-40">Save for {rows ? rows.rows.length : 0} people</button>
        </div>
      </div>
    </div>
  );
}
