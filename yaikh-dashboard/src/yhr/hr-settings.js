// HR Settings — the first things set when a package starts. Today: Job titles,
// each in Khmer · English · Chinese (GET/POST/PATCH /api/job-titles). Demo:
// everyone can open and edit it; on Yai Cloud only the unit admin can.
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import HrShifts from "./hr-shifts";
import HrPayGrades from "./hr-pay-grades";
import HrSkills from "./hr-skills";
import HrFaceMachines from "./hr-face-machines";
import HrCctv from "./hr-cctv";
import HrPayBenefits from "./hr-pay-benefits";
import { HandCoins, ArrowLeft, BriefcaseBusiness, Plus, Eye, EyeOff, Clock3, BadgeDollarSign, Award, ScanFace, Cctv, Construction, DoorOpen, LayoutDashboard, List, Building2, UserMinus } from "lucide-react";

// Same menu as Yai Cloud (mac.tl) Settings, so the demo and the real system match.
// All sections work; Resign (moved from the YHR grid) opens the Resign page.
const SETTINGS = [
  { id: "titles", label: "Job titles & departments", sub: "ចំណងជើងការងារ · 职位", icon: BriefcaseBusiness },
  { id: "shifts", label: "Shifts", sub: "វេនការងារ · 班次", icon: Clock3 },
  { id: "grades", label: "Pay grades", sub: "កម្រិតប្រាក់ខែ · 薪级", icon: BadgeDollarSign },
  { id: "pay", label: "Pay & benefits", sub: "ប្រាក់ឈ្នួល និងអត្ថប្រយោជន៍ · 薪酬福利", icon: HandCoins },
  { id: "skills", label: "Skills", sub: "ជំនាញ · 技能", icon: Award },
  { id: "face", label: "Assign face scan machines", sub: "ម៉ាស៊ីនស្កេនមុខ · 人脸考勤机", icon: ScanFace },
  { id: "cctv", label: "Assign CCTV cameras", sub: "កាមេរ៉ា CCTV · 监控摄像头", icon: Cctv },
  // Resign moved here from the YHR grid (Gamini 12-21) — the same Resign page, opened from Settings.
  { id: "resign", label: "Resign", sub: "លាឈប់ · 辞职", icon: DoorOpen },
];

/** Settings › Resign: who left lately + the ways into the Resign page (dashboard, master list, by department, add). */
function ResignSettings() {
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  useEffect(() => { fetch("/api/hr-resignations").then((r) => r.json()).then((j) => setD(j?.ok ? j : { items: [] })).catch(() => setD({ items: [] })); }, []);
  const today = d?.today || new Date().toISOString().slice(0, 10);
  const ago = (s) => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${s}T00:00:00Z`)) / 864e5);
  const items = (d?.items || []).filter((r) => r.last_day && r.last_day <= today);
  const last30 = items.filter((r) => ago(r.last_day) <= 30).length;
  const last365 = items.filter((r) => ago(r.last_day) <= 365).length;
  const reasons = (d?.reasons || []).reduce((m, r) => ({ ...m, [r.key]: r.en }), {});
  const top = Object.entries(items.filter((r) => ago(r.last_day) <= 365).reduce((m, r) => ({ ...m, [r.reason]: (m[r.reason] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0];
  const go = (q) => navigate(`/dashboard/hr-resign${q}`);
  const recent = [...items].sort((a, b) => String(b.last_day).localeCompare(String(a.last_day))).slice(0, 6);
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white flex items-center justify-center"><DoorOpen size={20} /></div>
        <div>
          <h2 className="font-black text-lg leading-tight">Resign</h2>
          <p className="text-xs text-slate-500">Everyone who left, the reasons behind it, and the exit records.</p>
        </div>
        <button onClick={() => go("?tab=list&add=1")} className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold bg-rose-600 text-white hover:bg-rose-700"><UserMinus size={16} /><span>Add resignation</span></button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[["Left in the last 30 days", d ? last30 : "…"], ["Left in the last 12 months", d ? last365 : "…"], ["Top reason (12 months)", top ? `${reasons[top[0]] || top[0]} · ${top[1]}` : d ? "—" : "…"]].map(([l, v]) => (
          <div key={l} className="rounded-xl bg-white border border-slate-200 p-4"><div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{l}</div><div className="text-2xl font-black text-slate-800 mt-1">{v}</div></div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[["?tab=dashboard", "Dashboard", "KPIs, insights, charts", LayoutDashboard], ["?tab=list", "Master list", "Every departure, search & export", List], ["?tab=dept", "By department", "Department → line → people who left", Building2], ["?tab=requests", "Resignation requests", "Sent by staff from My Resignation", UserMinus]].map(([q, l, s, Icon]) => (
          <button key={q} onClick={() => go(q)} className="text-left rounded-xl bg-white border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-md transition flex items-center gap-3">
            <Icon size={22} className="text-indigo-600 shrink-0" />
            <div><div className="font-bold">{l}</div><div className="text-xs text-slate-500">{s}</div></div>
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-white border border-slate-200">
        <div className="px-4 py-2.5 border-b border-slate-100 font-bold text-sm">Recent leavers</div>
        {recent.map((r) => (
          <button key={r.employee_no} onClick={() => go("?tab=list")} className="w-full text-left px-4 py-2 border-t border-slate-50 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-sm hover:bg-slate-50">
            <span className="font-semibold">{r.name_en}</span><span className="text-xs text-slate-400">{r.employee_no}</span>
            <span className="text-xs text-slate-500">{[r.department, r.line].filter(Boolean).join(" · ")}</span>
            <span className="ml-auto text-xs text-slate-500">{r.last_day}</span>
          </button>
        ))}
        {d && !recent.length && <p className="px-4 py-6 text-center text-sm text-slate-400">No one has left yet.</p>}
      </div>
    </div>
  );
}

export default function HrSettings({ onBack }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ km: "", en: "", zh: "", dept: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get("tab") || "titles");

  const [deps, setDeps] = useState({});
  const loadDeps = () => fetch("/api/hr-departments").then((r) => r.json()).then((d) => d?.ok && setDeps(Object.fromEntries(d.items.map((x) => [x.name, x])))).catch(() => {});
  useEffect(() => { loadDeps(); }, []);
  const putDep = async (name, patch) => {
    setDeps((m) => ({ ...m, [name]: { ...(m[name] || { name, teams: [] }), ...patch, unsure: false } }));
    const d = await fetch("/api/hr-departments", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, ...patch }) }).then((r) => r.json()).catch(() => null);
    if (!d?.ok) { setMsg(d?.error || "Could not save the department."); loadDeps(); }
  };
  const addTeam = (name) => {
    const t = window.prompt(`New team in ${name} (e.g. Team 4):`);
    if (t && t.trim()) putDep(name, { teams: [...(deps[name]?.teams || []), t.trim()] });
  };
  const dropTeam = (name, team) => window.confirm(`Remove ${team} from ${name}?`) && putDep(name, { teams: (deps[name]?.teams || []).filter((x) => x !== team) });

  const load = () =>
    fetch("/api/job-titles")
      .then((r) => r.json())
      .then((d) => d?.ok && setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const m = new Map();
    items
      .filter((t) => !s || [t.en, t.km, t.zh, t.dept].some((x) => String(x || "").toLowerCase().includes(s)))
      .forEach((t) => {
        if (!m.has(t.dept)) m.set(t.dept, []);
        m.get(t.dept).push(t);
      });
    return [...m.entries()];
  }, [items, q]);
  const depts = useMemo(() => [...new Set(items.map((t) => t.dept))], [items]);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/job-titles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json();
      if (!d.ok) setMsg(d.error || "Could not add.");
      else { setForm({ km: "", en: "", zh: "", dept: form.dept }); setMsg(`Added: ${d.item.en}`); load(); }
    } catch { setMsg("Network problem — try again."); }
    setBusy(false);
  };

  const toggle = async (t) => {
    setItems((xs) => xs.map((x) => (x.key === t.key ? { ...x, active: !t.active } : x)));
    await fetch("/api/job-titles", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: t.key, active: !t.active }) }).catch(() => {});
  };

  const field = "rounded-lg border border-slate-300 px-3 py-2 text-sm w-full";
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-3">
        <button onClick={() => (onBack ? onBack() : navigate(-1))} className="p-2 rounded-full border border-slate-200"><ArrowLeft size={20} /></button>
        <div>
          <h1 className="text-lg font-bold">ការកំណត់ HR · HR Settings</h1>
          <p className="text-xs text-slate-500">TEST FACTORY CO LTD · demo: everyone can edit</p>
        </div>
      </header>

      <div className="w-full p-4 flex flex-col md:flex-row gap-4">
        <nav className="md:w-52 shrink-0 space-y-1.5">
          {SETTINGS.map((s) => (
            <button key={s.id} onClick={() => setTab(s.id)}
              className={`w-full text-left flex items-center gap-3 rounded-xl px-3 py-2 border transition ${tab === s.id ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-800 border-slate-200 hover:border-indigo-300"}`}>
              <s.icon size={18} className="shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold text-sm leading-tight">{s.label}</div>
                <div className={`text-xs ${tab === s.id ? "opacity-80" : "text-slate-500"}`}>{s.sub}</div>
              </div>
            </button>
          ))}
        </nav>

        {tab === "shifts" ? (
          <main className="flex-1 min-w-0"><HrShifts /></main>
        ) : tab === "grades" ? (
          <main className="flex-1 min-w-0"><HrPayGrades /></main>
        ) : tab === "skills" ? (
          <main className="flex-1 min-w-0"><HrSkills /></main>
        ) : tab === "face" ? (
          <main className="flex-1 min-w-0"><HrFaceMachines /></main>
        ) : tab === "pay" ? (
          <main className="flex-1 min-w-0"><HrPayBenefits /></main>
        ) : tab === "cctv" ? (
          <main className="flex-1 min-w-0"><HrCctv /></main>
        ) : tab === "resign" ? (
          <main className="flex-1 min-w-0"><ResignSettings /></main>
        ) : tab !== "titles" ? (
          <main className="flex-1">
            {(() => {
              const s = SETTINGS.find((x) => x.id === tab);
              return (
                <div className="rounded-xl bg-white border border-dashed border-slate-300 p-10 text-center">
                  <s.icon size={40} className="mx-auto text-indigo-500" />
                  <h2 className="mt-3 text-lg font-bold">{s.label}</h2>
                  <p className="text-sm text-slate-500">{s.sub}</p>
                  <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-50 text-amber-700 px-3 py-1 text-sm">
                    <Construction size={16} /> Coming next · នឹងមកដល់ឆាប់ៗ · 即将推出
                  </p>
                </div>
              );
            })()}
          </main>
        ) : (
        <main className="flex-1 space-y-5">
          <form onSubmit={add} className="rounded-xl bg-white border border-slate-200 p-4">
            <h2 className="font-bold mb-3 flex items-center gap-2"><Plus size={18} /> Add your own title</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input className={field} placeholder="ខ្មែរ (Khmer)" value={form.km} onChange={(e) => setForm({ ...form, km: e.target.value })} required maxLength={120} />
              <input className={field} placeholder="English" value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} required maxLength={80} />
              <input className={field} placeholder="中文 (Chinese)" value={form.zh} onChange={(e) => setForm({ ...form, zh: e.target.value })} required maxLength={60} />
              <input className={field} placeholder="Department" list="hr-depts" value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} maxLength={40} />
              <datalist id="hr-depts">{depts.map((d) => <option key={d} value={d} />)}</datalist>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <button disabled={busy} className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50">Add title</button>
              {msg && <span className="text-sm text-slate-600">{msg}</span>}
            </div>
          </form>

          <div className="rounded-xl bg-white border border-slate-200">
            <div className="p-4 flex items-center gap-3 border-b border-slate-100">
              <h2 className="font-bold">Job titles <span className="text-slate-400 font-normal">({items.length})</span></h2>
              <input className="ml-auto rounded-lg border border-slate-300 px-3 py-1.5 text-sm w-56" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {loading && <p className="p-6 text-center text-slate-400 text-sm">Loading…</p>}
            {groups.map(([dept, list]) => (
              <div key={dept} className="border-b border-slate-100 last:border-0">
                <div className="px-4 pt-3 pb-1 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{dept}</span>
                  {deps[dept]?.km && <span className="text-xs text-slate-400">{deps[dept].km} · {deps[dept].zh}</span>}
                  <span className="inline-flex rounded-full border border-slate-300 overflow-hidden text-[11px] font-bold">
                    {[["direct", "Direct"], ["indirect", "Indirect"]].map(([g, l]) => (
                      <button key={g} onClick={() => putDep(dept, { group: g })} className={`px-2 py-0.5 ${(deps[dept]?.group || "direct") === g ? (g === "direct" ? "bg-orange-500 text-white" : "bg-teal-600 text-white") : "bg-white text-slate-500"}`}>{l}</button>
                    ))}
                  </span>
                  {deps[dept]?.unsure && <span className="text-[10px] text-amber-700" title="Not named by HR yet — set to Direct by default">check</span>}
                  {(deps[dept]?.teams || []).map((t) => <button key={t} onClick={() => dropTeam(dept, t)} title="Remove team" className="text-[11px] rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5">{t} ×</button>)}
                  <button onClick={() => addTeam(dept)} className="text-[11px] text-indigo-700 font-semibold">+ team</button>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {list.map((t) => (
                      <tr key={t.key} className={`border-t border-slate-50 ${t.active === false ? "opacity-40" : ""}`}>
                        <td className="px-4 py-2 w-[38%]">{t.km}</td>
                        <td className="px-4 py-2 w-[30%] font-semibold">{t.en}{t.custom && <span className="ml-2 text-[10px] rounded bg-amber-100 text-amber-700 px-1.5 py-0.5">own</span>}</td>
                        <td className="px-4 py-2">{t.zh}</td>
                        <td className="px-4 py-2 text-right">
                          <button onClick={() => toggle(t)} title={t.active === false ? "Show" : "Hide"} className="text-slate-400 hover:text-slate-700">
                            {t.active === false ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </main>
        )}
      </div>
    </div>
  );
}
