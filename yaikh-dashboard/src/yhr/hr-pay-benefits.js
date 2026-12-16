// HR Settings → Pay & benefits. One pay profile per job title (basic, OT,
// night/shift, allowances by law vs company policy) plus the org chart
// (level + reports to). /api/hr-pay-profiles. Employees start from these;
// personal changes are made in YHR → Benefit Profile and never change them.
import React, { useEffect, useMemo, useState } from "react";
import { Search, Plus, RotateCcw, Scale, Building2, ListTree, AlertTriangle } from "lucide-react";

const LEVELS = [["corporate", "Corporate"], ["gm", "GM & Directors"], ["management", "Management"], ["supervisory", "Supervisory"], ["leader", "Leader"], ["staff", "Staff"], ["worker", "Worker"]];
const LEVEL_NAME = Object.fromEntries(LEVELS);
const UNIT = { month: "/ month", day: "/ day", ot_day: "/ OT day", year: "days / year", auto: "by years" };
const usd = (n) => `$${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function HrPayBenefits() {
  const [data, setData] = useState(null);
  const [view, setView] = useState("profiles");
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState({});

  const load = () => fetch("/api/hr-pay-profiles").then((r) => r.json()).then((d) => d?.ok && setData(d)).catch(() => {});
  useEffect(() => {
    load();
    fetch("/api/hr-benefit-people").then((r) => r.json()).then((d) => {
      if (!d?.ok) return;
      const c = {};
      d.departments.forEach((g) => g.people.forEach((p) => { c[p.titleKey] = (c[p.titleKey] || 0) + 1; }));
      setCounts(c);
    }).catch(() => {});
  }, []);

  const items = data?.items || [];
  const byKey = useMemo(() => new Map(items.map((t) => [t.key, t])), [items]);
  const depts = useMemo(() => [...new Set(items.map((t) => t.dept))], [items]);
  const shown = items.filter((t) => (!dept || t.dept === dept) && (!q.trim() || [t.en, t.km, t.zh, t.dept].some((x) => String(x || "").toLowerCase().includes(q.trim().toLowerCase()))));

  const set = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const setA = (i, k, v) => setEdit((e) => ({ ...e, allowances: e.allowances.map((a, j) => (j === i ? { ...a, [k]: v } : a)) }));
  const total = (p) => Number(p.basic || 0) + Number(p.shiftAllowance || 0) + p.allowances.filter((a) => a.on && a.unit === "month").reduce((s, a) => s + Number(a.amount || 0), 0);

  const save = async () => {
    setBusy(true); setMsg("");
    const { en, km, zh, dept: _d, total: _t, demo, updatedAt, ...p } = edit;
    const d = await fetch("/api/hr-pay-profiles", json("PUT", { ...p, basic: Number(p.basic), shiftAllowance: Number(p.shiftAllowance) })).then((r) => r.json()).catch(() => null);
    if (d?.ok) { setEdit(null); setMsg(`Saved: ${en}`); await load(); } else setMsg(d?.error || "Could not save.");
    setBusy(false);
  };
  const reset = async () => {
    if (!window.confirm(`Reset ${edit.en} to the demo default?`)) return;
    setBusy(true);
    const d = await fetch("/api/hr-pay-profiles", json("POST", { action: "reset", key: edit.key })).then((r) => r.json()).catch(() => null);
    if (d?.ok) setEdit({ ...edit, ...d.item });
    setBusy(false);
  };

  const field = "rounded-lg border border-slate-300 px-2 py-1 text-sm";
  const tab = (id, label, Icon) => (
    <button onClick={() => { setView(id); setEdit(null); }} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${view === id ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-700"}`}><Icon size={15} />{label}</button>
  );
  const Note = () => (
    <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
      <span>Training figures for TEST FACTORY CO LTD — confirm with HR / tax agent. Law sources last checked {data?.lastChecked || "—"} (see <button className="underline" onClick={() => setView("law")}>Law & sources</button>).</span>
    </div>
  );

  if (!data) return <p className="p-6 text-center text-slate-400 text-sm">Loading…</p>;

  if (edit) {
    const others = items.filter((t) => t.key !== edit.key);
    return (
      <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="font-bold text-lg">{edit.en}</h2>
          <span className="text-sm text-slate-500">{edit.km} · {edit.zh} · {edit.dept}</span>
          <span className="ml-auto text-sm">Monthly package <b className="text-indigo-700 text-base">{usd(total(edit))}</b> <span className="text-xs text-slate-400">+ seniority by years</span></span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
          <label className="space-y-0.5"><div className="text-xs font-semibold text-slate-500">Basic salary ($ / month)</div>
            <input type="number" min="0" className={`${field} w-full font-bold`} value={edit.basic} onChange={(e) => set("basic", e.target.value)} /></label>
          <label className="space-y-0.5"><div className="text-xs font-semibold text-slate-500">Level (org chart)</div>
            <select className={`${field} w-full`} value={edit.level} onChange={(e) => set("level", e.target.value)}>{LEVELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="space-y-0.5"><div className="text-xs font-semibold text-slate-500">Reports to</div>
            <select className={`${field} w-full`} value={edit.reportsTo || ""} onChange={(e) => set("reportsTo", e.target.value)}>
              <option value="">— top of the chart —</option>{others.map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select></label>
          <label className="space-y-0.5"><div className="text-xs font-semibold text-slate-500">Shift allowance ($ / month)</div>
            <input type="number" min="0" className={`${field} w-full`} value={edit.shiftAllowance} onChange={(e) => set("shiftAllowance", e.target.value)} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm rounded-lg bg-slate-50 px-3 py-2">
          <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={edit.ot.eligible} onChange={(e) => set("ot", { ...edit.ot, eligible: e.target.checked })} /> Overtime</label>
          {edit.ot.eligible && (<>
            <span>Day <input type="number" className={`${field} w-16`} value={edit.ot.normal} onChange={(e) => set("ot", { ...edit.ot, normal: e.target.value })} />%</span>
            <span>Night 22–05 <input type="number" className={`${field} w-16`} value={edit.ot.night} onChange={(e) => set("ot", { ...edit.ot, night: e.target.value })} />%</span>
            <span>Day off / holiday <input type="number" className={`${field} w-16`} value={edit.ot.restDay} onChange={(e) => set("ot", { ...edit.ot, restDay: e.target.value })} />%</span>
          </>)}
          <label className="flex items-center gap-1.5 font-semibold ml-auto"><input type="checkbox" checked={edit.night.eligible} onChange={(e) => set("night", { ...edit.night, eligible: e.target.checked })} /> Night work</label>
          {edit.night.eligible && <span><input type="number" className={`${field} w-16`} value={edit.night.premium} onChange={(e) => set("night", { ...edit.night, premium: e.target.value })} />%</span>}
        </div>
        <div className="rounded-lg border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="w-8"></th><th className="text-left px-2 py-1">Allowance</th><th className="text-left px-2">Amount</th><th className="text-left px-2">By</th><th className="text-left px-2">Rule</th></tr></thead>
            <tbody>
              {edit.allowances.map((a, i) => (
                <tr key={a.key} className={`border-t border-slate-100 ${a.on ? "" : "opacity-45"}`}>
                  <td className="text-center"><input type="checkbox" checked={a.on} onChange={(e) => setA(i, "on", e.target.checked)} /></td>
                  <td className="px-2 py-1"><div className="font-semibold leading-tight">{a.en}</div><div className="text-[11px] text-slate-500">{a.km} · {a.zh}</div></td>
                  <td className="px-2 whitespace-nowrap">{a.unit === "auto" ? <span className="text-slate-500">$2–$11</span> : <input type="number" min="0" step="0.5" className={`${field} w-20`} value={a.amount} onChange={(e) => setA(i, "amount", e.target.value)} />} <span className="text-xs text-slate-400">{UNIT[a.unit]}</span></td>
                  <td className="px-2"><span className={`text-[11px] font-bold rounded px-1.5 py-0.5 ${a.basis === "law" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"}`}>{a.basis === "law" ? "LAW" : "POLICY"}</span>{a.custom && <span className="ml-1 text-[10px] rounded bg-amber-100 text-amber-700 px-1">own</span>}</td>
                  <td className="px-2 text-xs text-slate-500 max-w-[340px]"><div className="line-clamp-2" title={a.rule}>{a.rule}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <OwnAllowance onAdd={(a) => setEdit((e) => ({ ...e, allowances: [...e.allowances, a] }))} />
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          <button onClick={reset} disabled={busy} className="flex items-center gap-1 text-slate-600 text-sm font-semibold"><RotateCcw size={14} /> Reset to default</button>
          {msg && <span className="text-sm text-red-600">{msg}</span>}
          <button onClick={() => { setEdit(null); setMsg(""); }} className="ml-auto rounded-lg border border-slate-300 px-4 py-1.5 text-sm">Cancel</button>
          <button onClick={save} disabled={busy || edit.basic === ""} className="rounded-lg bg-indigo-600 text-white px-4 py-1.5 text-sm font-semibold disabled:opacity-50">Save</button>
        </div>
        <p className="text-xs text-slate-400">Changes here are the default for everyone with this title. One person's raise is made in YHR → Benefit Profile and does not change this.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {tab("profiles", "Pay profiles", Building2)}
        {tab("org", "Org chart", ListTree)}
        {tab("law", "Law & sources", Scale)}
        {msg && <span className="text-sm text-slate-500">{msg}</span>}
      </div>
      <Note />
      {view === "profiles" && (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <Search size={14} className="absolute left-2 top-2 text-slate-400" />
              <input className="rounded-lg border border-slate-300 pl-7 pr-2 py-1 text-sm w-48" placeholder="Find a job title…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {["", ...depts].map((d) => (
              <button key={d || "all"} onClick={() => setDept(d)} className={`rounded-full border px-2.5 py-0.5 text-xs ${dept === d ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700"}`}>{d || `All ${items.length}`}</button>
            ))}
          </div>
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="text-left px-3 py-1.5">Job title</th><th className="text-left px-2">Level</th><th className="text-right px-2">Basic</th><th className="text-center px-2">OT</th><th className="text-left px-2">Allowances</th><th className="text-right px-3">Package / month</th></tr></thead>
              <tbody>
                {shown.map((t) => {
                  const on = t.allowances.filter((a) => a.on);
                  return (
                    <tr key={t.key} onClick={() => { setMsg(""); setEdit(JSON.parse(JSON.stringify(t))); }} className="border-t border-slate-100 hover:bg-indigo-50 cursor-pointer">
                      <td className="px-3 py-1"><span className="font-semibold">{t.en}</span> <span className="text-xs text-slate-400">{t.km}</span></td>
                      <td className="px-2 text-xs text-slate-600">{LEVEL_NAME[t.level] || t.level}</td>
                      <td className="px-2 text-right font-semibold">{usd(t.basic)}</td>
                      <td className="px-2 text-center">{t.ot?.eligible ? <span className="text-emerald-600 font-bold">✓</span> : <span className="text-slate-300">—</span>}</td>
                      <td className="px-2 text-xs text-slate-500 truncate max-w-[260px]">{on.length} · {on.slice(0, 4).map((a) => a.en.split(" ")[0]).join(", ")}{on.length > 4 ? "…" : ""}</td>
                      <td className="px-3 text-right font-bold text-indigo-700">{usd(t.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {view === "org" && <OrgChart items={items} byKey={byKey} counts={counts} onOpen={(t) => { setView("profiles"); setEdit(JSON.parse(JSON.stringify(t))); }} />}
      {view === "law" && (
        <div className="grid lg:grid-cols-2 gap-3">
          <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1.5">
            <h3 className="font-bold text-sm">Rules that are not monthly amounts</h3>
            {(data.lawNotes || []).map((n, i) => <div key={i} className="text-sm border-t border-slate-100 pt-1.5"><div>{n.en}</div><div className="text-xs text-slate-500">{n.km} · {n.zh}</div></div>)}
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1.5">
            <h3 className="font-bold text-sm">Sources · last checked {data.lastChecked}</h3>
            {(data.sources || []).map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="block text-sm text-indigo-700 underline">{s.name}</a>)}
            <p className="text-xs text-slate-500 pt-2">Where sources disagree (2027 minimum wage $212 vs $210; seniority back-pay rules) the page says so. Check the Prakas before using these for real payroll.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function OwnAllowance({ onAdd }) {
  const [f, setF] = useState(null);
  if (!f) return <button onClick={() => setF({ en: "", km: "", zh: "", amount: "", unit: "month" })} className="flex items-center gap-1 text-sm text-indigo-700 font-semibold"><Plus size={14} /> Add your own allowance</button>;
  const field = "rounded-lg border border-slate-300 px-2 py-1 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-indigo-50 p-2">
      <input className={`${field} w-36`} placeholder="English" value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} />
      <input className={`${field} w-36`} placeholder="ខ្មែរ" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} />
      <input className={`${field} w-28`} placeholder="中文" value={f.zh} onChange={(e) => setF({ ...f, zh: e.target.value })} />
      <input type="number" min="0" className={`${field} w-20`} placeholder="$" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
      <select className={field} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}><option value="month">/ month</option><option value="day">/ day</option><option value="year">/ year</option></select>
      <button disabled={!f.en.trim() || !f.km.trim() || !f.zh.trim()} onClick={() => { onAdd({ key: `own-${Date.now().toString(36)}`, ...f, amount: Number(f.amount || 0), basis: "policy", rule: "Company policy (own allowance).", on: true, custom: true }); setF(null); }} className="rounded-lg bg-indigo-600 text-white px-3 py-1 text-sm font-semibold disabled:opacity-50">Add</button>
      <button onClick={() => setF(null)} className="text-sm text-slate-500">Cancel</button>
    </div>
  );
}

function OrgChart({ items, byKey, counts, onOpen }) {
  const kids = useMemo(() => {
    const m = new Map();
    items.forEach((t) => { const p = byKey.has(t.reportsTo) ? t.reportsTo : ""; if (!m.has(p)) m.set(p, []); m.get(p).push(t); });
    return m;
  }, [items, byKey]);
  const rank = Object.fromEntries(LEVELS.map(([k], i) => [k, i]));
  const Node = ({ t, depth }) => (
    <>
      <button onClick={() => onOpen(t)} className="w-full flex items-center gap-2 text-left text-sm hover:bg-indigo-50 rounded px-1 py-0.5" style={{ paddingLeft: depth * 20 + 4 }}>
        <span className="text-slate-300">{depth ? "└" : "●"}</span>
        <span className="font-semibold">{t.en}</span>
        <span className="text-xs text-slate-400">{t.km}</span>
        <span className="text-[10px] rounded bg-slate-100 text-slate-600 px-1.5">{LEVEL_NAME[t.level]}</span>
        {counts[t.key] ? <span className="text-[10px] rounded bg-indigo-100 text-indigo-700 px-1.5">{counts[t.key]} people</span> : null}
        <span className="ml-auto text-xs text-slate-500">{usd(t.basic)}</span>
      </button>
      {(kids.get(t.key) || []).sort((a, b) => rank[a.level] - rank[b.level] || a.en.localeCompare(b.en)).map((c) => <Node key={c.key} t={c} depth={depth + 1} />)}
    </>
  );
  const tops = (kids.get("") || []).sort((a, b) => rank[a.level] - rank[b.level]);
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-3 max-h-[calc(100vh-260px)] overflow-y-auto">
      <p className="text-xs text-slate-500 mb-2">Built from each title's "Reports to". Click a title to edit its pay profile and where it sits.</p>
      {tops.map((t) => <Node key={t.key} t={t} depth={0} />)}
    </div>
  );
}
