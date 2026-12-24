/* YHR → HR Compliance Hub → Ministry Tasks (Gamini 2026-12-23). One section, one tab per ministry system (LACMS, FWCMS, SICMS).
 *
 * Demonstration with sample data: nothing here signs in to or submits anything to a ministry system. HR does that on the ministry website
 * and records the result here. The menu (names, steps, documents, fees, times, sources) comes from yaikh-com/lib/ministry-menu.json;
 * a fact without an official source shows "Needs checking".
 *
 * Role switch "Authorised HR / Other staff": the API answers by role (names, files, notes, receipts, export columns). It is a
 * demonstration of the rule and not real access control, because this public demo has no sign-in.
 *
 * Khmer name first, simple English under it; the site language switch translates the English (translate/siteTranslationsMIN.json).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Landmark, Search, ExternalLink, Download, Eye, Upload, RefreshCw, Plus, Trash2, AlertTriangle, CheckCircle2, Clock, FileWarning, Hourglass, User, Users, X, Lock, ShieldCheck, ChevronRight, Info,
} from "lucide-react";
import { Modal } from "./hr-ui";

const API = "/api/ministry-tasks";
const ROLE_KEY = "yai-ministry-role";
export const ministryRole = () => { try { return sessionStorage.getItem(ROLE_KEY) === "staff" ? "staff" : "hr"; } catch { return "hr"; } };
export const roleHeaders = (role) => (role === "hr" ? { "x-demo-role": "hr" } : {});
const keepRole = (role) => { try { sessionStorage.setItem(ROLE_KEY, role); } catch { /* private window */ } };

const inp = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-lime-400 disabled:bg-slate-50 disabled:text-slate-500";
const btn = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors disabled:opacity-50";
const btnGhost = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
const btnMain = `${btn} bg-gradient-to-br from-green-500 to-lime-500 text-white hover:from-green-600 hover:to-lime-600 shadow-sm`;
const small = "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const ST = {
  "Not started": "bg-slate-100 text-slate-700 border-slate-200", Preparing: "bg-sky-50 text-sky-800 border-sky-200", Submitted: "bg-indigo-50 text-indigo-800 border-indigo-200",
  Approved: "bg-emerald-50 text-emerald-800 border-emerald-200", Rejected: "bg-rose-100 text-rose-800 border-rose-200", Expired: "bg-rose-600 text-white border-rose-600",
};
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (d) => (d ? `${Number(d.slice(8, 10))} ${MON[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}` : "—");
const OPEN = ["Not started", "Preparing", "Rejected"];
const DEPTS = ["Cutting", "Sewing", "Finishing", "QC", "Warehouse", "Shipping", "Maintenance", "Office"];
const norm = (s) => String(s || "").normalize("NFC").replace(/\u200b/g, "").toLowerCase();

/** Dates HR keeps on the Visa and Work Permit page and in the contracts. They are read from there, never typed again here. */
const DATES = { passport: { km: "លិខិតឆ្លងដែន", en: "Passport" }, visa: { km: "ទិដ្ឋាការ", en: "Visa" }, work_permit: { km: "ប័ណ្ណការងារ", en: "Work permit" }, contract: { km: "កិច្ចសន្យាការងារ", en: "Contract" } };

const Status = ({ s }) => <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${ST[s] || ST["Not started"]}`}>{s}</span>;
const NeedsChecking = () => <span className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 whitespace-nowrap"><AlertTriangle size={11} /> <span>Needs checking</span></span>;
/** Khmer name first, simple English under it. In Khmer only the Khmer name shows. */
const Name = ({ x, showKm, big }) => (
  <span className="block min-w-0">
    <span className={`block font-bold text-slate-900 leading-snug ${big ? "text-base" : "text-sm"}`} lang="km" data-no-i18n>{x.km}</span>
    {showKm && <span className={`block text-slate-600 leading-snug ${big ? "text-sm" : "text-xs"}`}>{x.en}</span>}
  </span>
);
function Source({ id, menu }) {
  const s = id && menu.sources[id];
  if (!s) return <NeedsChecking />;
  return <a href={s.url} target="_blank" rel="noopener noreferrer" title={`${s.label} · ${s.checked}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-lime-700 hover:underline whitespace-nowrap"><ExternalLink size={11} /> <span>Source</span></a>;
}

async function openBlob(v, dl) {
  const r = await fetch(`${API}/file?id=${encodeURIComponent(v.file_id)}`, { headers: roleHeaders(ministryRole()) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "The file is unavailable. Try again."); }
  const url = URL.createObjectURL(await r.blob());
  if (dl) { const a = document.createElement("a"); a.href = url; a.download = v.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return null; }
  return url;
}

export default function MinistryTasks({ showKm, setToast, role, setRole, onChanged, open, setOpen, reloadKey, split = false, tight = false }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get("ministry") || "").toUpperCase());
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const hr = role === "hr";
  const seq = useRef(0);
  const [linked] = useState(() => new URLSearchParams(window.location.search).has("ministry"));
  const loaded = !!data;

  const load = useCallback(() => {
    const n = (seq.current += 1);
    setErr("");
    return fetch(API, { headers: roleHeaders(role) }).then((r) => r.json()).then((j) => {
      if (n !== seq.current) return;
      if (!j?.ok) throw new Error(j?.error || "");
      setData(j);
    }).catch((e) => { if (n === seq.current) setErr(e.message || "Could not load the ministry tasks. Try again."); });
  }, [role]);
  useEffect(() => { load(); }, [load, reloadKey]);

  const menu = data?.menu;
  const system = menu?.live.includes(tab) ? tab : menu?.live[0];
  const taskBy = useMemo(() => Object.fromEntries((menu?.tasks || []).map((t) => [t.key, t])), [menu]);
  const recBy = useMemo(() => Object.fromEntries((data?.records || []).map((r) => [r.id, r])), [data]);
  const personBy = useMemo(() => Object.fromEntries((data?.people || []).map((p) => [p.no, p])), [data]);
  const missingBy = useMemo(() => { const m = {}; (data?.home.missing || []).forEach((x) => { m[x.record] = (m[x.record] || 0) + 1; }); return m; }, [data]);
  // A row on the calendar or the tracker opens the tab of its task.
  useEffect(() => { if (open?.task && taskBy[open.task]) setTab(taskBy[open.task].system); }, [open, taskBy]);

  // Old LACMS / FWCMS links and the HR PA arrive with ?ministry=…: go straight to this section.
  useEffect(() => {
    if (!loaded || !linked) return undefined;
    const go = () => { // only while the reader is still at the top
      const el = document.getElementById("hch-ministry");
      if (el && window.scrollY < 40) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 76, behavior: "instant" }); // under the top bar
    };
    const timers = [300, 1200, 2500].map((ms) => setTimeout(go, ms));
    return () => timers.forEach(clearTimeout);
  }, [loaded, linked]);

  const post = async (body) => {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", ...roleHeaders(role) }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!j?.ok) throw new Error(j?.error || "Could not save. Try again.");
    if (j.records) { seq.current += 1; setData(j); onChanged(); }
    return j;
  };
  const changeRole = (r) => { keepRole(r); setOpen(null); setData(null); setRole(r); };

  /* one row per request; a task without a request has one "Not started" row */
  const rows = useMemo(() => {
    if (!menu) return [];
    const needle = norm(q).trim();
    return menu.tasks.flatMap((t) => {
      const rs = (data.records || []).filter((r) => r.task === t.key).sort((a, b) => String(b.due_on || b.submitted_on || "").localeCompare(String(a.due_on || a.submitted_on || "")));
      return (rs.length ? rs : [{ id: `new:${t.key}`, blank: true, task: t.key, status: "Not started", people: [], people_count: 0 }]).map((r) => ({ t, r }));
    }).filter(({ t, r }) => (!status || r.status === status) && (!needle || norm([t.km, t.en, t.system, r.label, r.blank ? "" : r.id, r.responsible, ...r.people.flatMap((no) => [no, personBy[no]?.name_en, personBy[no]?.name_kh])].join(" ")).includes(needle)));
  }, [menu, data, q, status, personBy]);
  const shown = rows.filter((x) => x.t.system === system);

  const exportXlsx = async () => {
    setBusy(true);
    try {
      const j = await post({ action: "export", ids: shown.map((x) => x.r.id) });
      const XLSX = await import("xlsx");
      const wb = XLSX.utils.book_new();
      j.sheets.forEach((s) => {
        const ws = XLSX.utils.aoa_to_sheet([s.cols, ...s.rows]);
        ws["!cols"] = s.cols.map((c, i) => ({ wch: Math.min(60, Math.max(12, String(c).length + 2, ...s.rows.map((r) => String(r[i] ?? "").length + 1))) }));
        XLSX.utils.book_append_sheet(wb, ws, s.name);
      });
      XLSX.writeFile(wb, `ministry-tasks-${system.toLowerCase()}-${data.today}.xlsx`);
      setToast("Excel file saved.");
    } catch (e) { setToast(e.message); }
    setBusy(false);
  };

  return (
    <section id="hch-ministry" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm scroll-mt-4">
      <div className="flex flex-wrap items-start gap-3 mb-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-lime-500 text-white shrink-0"><Landmark className="w-5 h-5" strokeWidth={1.9} /></div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">Ministry Tasks</h2>
          {showKm && <div className="text-sm text-slate-500 leading-tight" lang="km">កិច្ចការជាមួយក្រសួង</div>}
          <p className="text-xs text-slate-500 mt-1">Prepare the task here, send it on the ministry website, then record the result here.</p>
        </div>
        <div className={`w-full ${tight ? "" : "sm:w-auto"}`}>
          <div className="inline-flex rounded-lg border border-slate-300 p-0.5 bg-slate-50" role="group" aria-label="Demo role">
            {[["hr", "Authorised HR", ShieldCheck], ["staff", "Other staff", Lock]].map(([k, l, I]) => (
              <button key={k} aria-pressed={role === k} onClick={() => role !== k && changeRole(k)} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${role === k ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-white"}`}><I size={13} /> <span>{l}</span></button>
            ))}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Demo role. A real site uses the company login.</div>
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 mb-4 flex gap-2"><Info size={15} className="shrink-0 mt-px" />
        <div><p>This page does not send anything to the ministry. The status only records what HR did on the ministry website.</p>
          <p>Sample data only. This is a demonstration, so do not upload real personal or health files.</p></div>
      </div>

      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 mb-3 flex items-center gap-2"><AlertTriangle size={16} /> <span>{err}</span> <button onClick={load} className="ml-auto underline font-bold">Try again</button></div>}
      {!data && !err && <div className="py-10 text-center text-sm text-slate-500">Loading…</div>}
      {data && <>
        <HomeView {...{ data, taskBy, recBy, personBy, showKm, hr, setOpen, menu, split }} />

        <div className="flex gap-1 border-b border-slate-200 mt-5 overflow-x-auto" role="tablist">
          {menu.live.map((s) => (
            <button key={s} role="tab" aria-selected={s === system} onClick={() => setTab(s)} className={`px-4 py-2 text-sm font-black border-b-[3px] whitespace-nowrap ${s === system ? "border-lime-500 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <span data-no-i18n>{s}</span> <span className="text-xs font-bold text-slate-400" data-no-i18n>{menu.tasks.filter((t) => t.system === s).length}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 py-3">
          <div className="min-w-0 flex-1 basis-60"><Name x={menu.systems[system]} showKm={showKm} /></div>
          <a href={menu.systems[system].url} target="_blank" rel="noopener noreferrer" className={btnGhost}><ExternalLink size={14} /> <span>Open the ministry website</span></a>
        </div>
        <div className={`flex flex-col gap-2 mb-4 ${tight ? "" : "sm:flex-row"}`}>
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={hr ? "Search a task or an employee" : "Search a task"} aria-label="Search a task or an employee" className={`${inp} pl-9`} /></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inp} ${tight ? "" : "sm:w-48"}`} aria-label="Filter by status"><option value="">All statuses</option>{menu.statuses.map((s) => <option key={s} value={s}>{s}</option>)}</select>
          <button onClick={exportXlsx} disabled={busy || !shown.length} className={btnGhost}><Download size={14} /> <span>Export to Excel</span></button>
        </div>

        {(q || status) && rows.length > shown.length && <div className="text-xs text-slate-600 mb-3"><b data-no-i18n>{rows.length - shown.length}</b> <span>more in the other tabs.</span></div>}
        {menu.groups.filter((g) => g.system === system).map((g) => {
          const list = shown.filter((x) => x.t.group === g.key);
          if (!list.length) return null;
          return (
            <div key={g.key} className="mb-5">
              <div className="flex items-end gap-2 mb-2"><Name x={g} showKm={showKm} />{!g.src && <NeedsChecking />}</div>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {list.map(({ t, r }) => {
                  const late = OPEN.includes(r.status) && r.due_on && r.due_on < data.today;
                  return (
                    <div key={r.id} className="flex items-stretch hover:bg-slate-50">
                      <button onClick={() => setOpen({ task: t.key, record: r.blank ? null : r.id })} className={`flex-1 min-w-0 text-left px-3 py-2.5 ${split ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_7rem_19rem] lg:items-center lg:gap-4"}`}>
                        <div className="min-w-0"><Name x={t} showKm={showKm} />
                          {r.label && <div className="text-xs text-slate-500 mt-0.5 break-words">{r.label}</div>}</div>
                        <div className={`mt-1.5 ${split ? "" : "lg:mt-0"}`}><Status s={r.status} /></div>
                        <div className={`mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 ${split ? "" : "lg:mt-0"}`}>
                          {r.due_on && OPEN.includes(r.status) && <span className={late ? "text-rose-700 font-bold" : ""}><span>Prepare by</span> <b data-no-i18n>{fmt(r.due_on)}</b></span>}
                          {r.submitted_on && <span><span>Submitted on</span> <b data-no-i18n>{fmt(r.submitted_on)}</b></span>}
                          {r.expiry_on && <span><span>Expires on</span> <b data-no-i18n>{fmt(r.expiry_on)}</b></span>}
                          {!!missingBy[r.id] && <span className="text-amber-800"><b data-no-i18n>{missingBy[r.id]}</b> <span>{missingBy[r.id] === 1 ? "document missing" : "documents missing"}</span></span>}
                          {!!r.people_count && <span><b data-no-i18n>{r.people_count}</b> <span>{r.people_count === 1 ? "employee" : "employees"}</span></span>}
                        </div>
                      </button>
                      <a href={menu.systems[t.system].url} target="_blank" rel="noopener noreferrer" title="Open the ministry website" aria-label="Open the ministry website" className="flex items-center px-3 text-slate-400 hover:text-lime-700"><ExternalLink size={16} /></a>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        {!shown.length && <div className="py-8 text-center text-sm text-slate-500">No tasks match. Clear the search or the filter.</div>}
      </>}
      {data && open?.employee && <EmployeeProfile no={open.employee} {...{ menu, data, taskBy, showKm, setToast, setOpen }} reload={async () => { await load(); onChanged(); }} onClose={() => setOpen(open.back || null)} />}
      {data && open?.task && !open.employee && taskBy[open.task] && (!open.record || recBy[open.record]) && <TaskWindow key={`${open.task}:${open.record || "new"}:${open.n || 0}`} t={taskBy[open.task]} rec={open.record ? recBy[open.record] : null} {...{ data, menu, personBy, showKm, hr, post, setOpen, setToast }}
        reload={async () => { await load(); onChanged(); }} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ---------------------------------------------------------------- home view ---------------------------------------------------------------- */

function HomeView({ data, taskBy, recBy, personBy, showKm, hr, setOpen, menu, split }) {
  const who = (no) => (no ? (hr ? personBy[no]?.name_en || no : null) : null);
  const { todo, missing, expiring } = data.home;
  const lists = [
    { key: "todo", title: "To do this week", km: "ត្រូវធ្វើសប្ដាហ៍នេះ", icon: Clock, tone: "text-rose-700", none: "Nothing to do this week.", rows: todo.map((x) => ({ go: { task: x.task, record: x.record }, x: taskBy[x.task], sub: recBy[x.record]?.label, date: x.due_on, days: x.days })) },
    { key: "missing", title: "Missing documents", km: "ឯកសារខ្វះ", icon: FileWarning, tone: "text-amber-700", none: "No missing documents.", rows: missing.map((x) => ({ go: { task: x.task, record: x.record }, x: menu.docs[x.doc], person: who(x.employee), hidden: !!x.employee && !hr, task: taskBy[x.task], expired: x.expired })) },
    { key: "expiring", title: "Expiring soon", km: "ជិតផុតសុពលភាព", icon: Hourglass, tone: "text-amber-700", none: "Nothing expires in the next 90 days.", rows: expiring.map((x) => ({ go: x.employee && hr && !x.record ? { employee: x.employee } : { task: x.task, record: x.record }, x: x.kind ? DATES[x.kind] : x.doc ? menu.docs[x.doc] : taskBy[x.task], person: who(x.employee), hidden: !!x.employee && !hr, sub: x.record ? recBy[x.record]?.label : "", date: x.expiry_on, days: x.days })) },
  ];
  return <div className={`grid grid-cols-1 gap-3 ${split ? "" : "lg:grid-cols-3"}`}>{lists.map((l) => <HomeList key={l.key} l={l} showKm={showKm} setOpen={setOpen} />)}</div>;
}
function HomeList({ l, showKm, setOpen }) {
  const [all, setAll] = useState(false);
  const rows = all ? l.rows : l.rows.slice(0, 4);
  return (
    <div className="rounded-xl border border-slate-200 flex flex-col" data-home={l.key}>
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-100"><l.icon size={17} className={l.tone} />
        <div className="min-w-0 flex-1"><div className="text-sm font-black text-slate-800">{l.title}</div>{showKm && <div className="text-xs text-slate-500" lang="km">{l.km}</div>}</div>
        <div className={`text-2xl font-black ${l.tone}`} data-no-i18n data-count>{l.rows.length}</div></div>
      <div className="divide-y divide-slate-100 flex-1">
        {rows.map((r, i) => (
          <button key={i} data-home-row onClick={() => setOpen(r.go)} className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <Name x={r.x} showKm={showKm} />
              {r.person && <div className="text-xs text-slate-700 mt-0.5 flex items-center gap-1"><User size={11} /> <span data-no-i18n>{r.person}</span></div>}
              {r.hidden && <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><Lock size={11} /> <span>Employee name for HR only</span></div>}
              {r.sub && <div className="text-xs text-slate-500 mt-0.5 truncate">{r.sub}</div>}
              {r.task && showKm && <div className="text-xs text-slate-500 mt-0.5">{r.task.en}</div>}
              {r.expired && <div className="text-xs font-bold text-rose-700 mt-0.5">The file on record has expired.</div>}
              {r.date && <div className="text-xs mt-0.5 text-slate-600"><b data-no-i18n>{fmt(r.date)}</b> · {r.days < 0 ? <span className="text-rose-700 font-bold"><b data-no-i18n>{-r.days}</b> <span>days overdue</span></span> : r.days === 0 ? <span className="font-bold">Today</span> : <span><b data-no-i18n>{r.days}</b> <span>{r.days === 1 ? "day left" : "days left"}</span></span>}</div>}
            </div><ChevronRight size={15} className="text-slate-300 shrink-0" />
          </button>
        ))}
        {!l.rows.length && <div className="px-3 py-6 text-center text-sm text-slate-500">{l.none}</div>}
      </div>
      {l.rows.length > 4 && <button onClick={() => setAll(!all)} className="border-t border-slate-100 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">{all ? "Show less" : "Show all"}</button>}
    </div>
  );
}

/* ---------------------------------------------------------------- one task ---------------------------------------------------------------- */

const Lab = ({ l, children, wide }) => <label className={`block ${wide ? "sm:col-span-2" : ""}`}><span className="block text-xs font-bold text-slate-600 mb-1">{l}</span>{children}</label>;
const Head = ({ children }) => <h3 className="text-sm font-black text-slate-800 mb-2">{children}</h3>;

function TaskWindow({ t, rec, data, menu, personBy, showKm, hr, post, setOpen, setToast, reload, onClose }) {
  const mine = data.records.filter((r) => r.task === t.key);
  const r = rec;
  const start = useMemo(() => ({
    label: r?.label || "", status: r?.status || "Not started", submitted_on: r?.submitted_on || "", start_on: r?.start_on || "", expiry_on: r?.expiry_on || "", due_on: r?.due_on || "",
    responsible: r?.responsible || "", receipt_no: r?.receipt_no || "", notes: r?.notes || "", steps_done: r?.steps_done || [], people: r?.people || [], scope: { departments: r?.scope?.departments || [], lines: r?.scope?.lines || [], headcount: r?.scope?.headcount || "" },
  }), [r]);
  const [f, setF] = useState(start);
  const [names, setNames] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(null);
  const [view, setView] = useState(null);
  const ckey = useRef(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
  const dirty = JSON.stringify(f) !== JSON.stringify(start);
  const set = (k) => (e) => { const v = e.target.value; setMsg(""); setF((x) => ({ ...x, [k]: v })); };
  const leave = (fn) => { if (!dirty || window.confirm("Close without saving your changes?")) fn(); };
  const submit = async () => {
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const { due_on, ...rest } = f;
      const j = await post({ action: "save", ...(r ? { id: r.id } : { task: t.key, ckey: ckey.current }), ...rest, ...(due_on !== start.due_on ? { due_on } : {}) });
      setToast("Task saved.");
      setOpen({ task: t.key, record: j.id, n: Date.now() });
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const remove = async () => {
    if (!window.confirm("Delete this request?\n\nIts dates also leave the Deadline Calendar and the Expiry Tracker.")) return;
    setBusy(true);
    try { await post({ action: "delete", id: r.id }); setToast("Deleted."); onClose(); } catch (e) { setMsg(e.message); setBusy(false); }
  };
  const files = data.files;
  const fileOf = (d, emp) => files.find((x) => x.doc === d && x.owner === (menu.docs[d].scope === "company" ? "company" : menu.docs[d].scope === "employee" ? emp : r?.id));
  const person = (no) => personBy[no] || names[no] || { no, name_en: no };
  const facts = [["Service fee", t.fee], ["Time for an answer", t.time], ["How long it is valid", t.valid], ["Deadline", t.deadline]];
  const runs = t.agent && hr ? data.runs.filter((x) => t.agent.includes(x.command) && x.portal === t.system.toLowerCase()) : [];
  const url = menu.systems[t.system].url;

  return (
    <Modal wide title={<span className="normal-case" lang="km" data-no-i18n>{t.km}</span>} sub={showKm ? <span className="text-slate-600">{t.en}</span> : null} onClose={() => leave(onClose)}
      footer={hr ? <>
        {r && (r.id.startsWith("MT-") || !r.sample) && <button onClick={remove} disabled={busy} className={`${btnGhost} mr-auto text-rose-700`}><Trash2 size={14} /> <span className="hidden sm:inline">Delete</span></button>}
        <span className="text-sm text-rose-700 font-bold" role="alert">{msg}</span>
        <button onClick={() => leave(onClose)} className={btnGhost}>Close</button>
        <button onClick={submit} disabled={busy} className={btnMain}>{busy ? "Saving…" : "Save"}</button>
      </> : <button onClick={onClose} className={btnGhost}>Close</button>}>
      <div className="p-4 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <a href={url} target="_blank" rel="noopener noreferrer" className={btnMain}><ExternalLink size={14} /> <span>Open the ministry website</span></a>
          <span className="text-xs text-slate-500" data-no-i18n>{url.replace(/^https:\/\/|\/$/g, "")}</span>
          <Source id={t.src} menu={menu} />
        </div>
        {(mine.length > 1 || (mine.length > 0 && hr)) && (
          <div className="flex flex-wrap gap-1.5">
            {mine.map((x) => <button key={x.id} onClick={() => x.id !== r?.id && leave(() => setOpen({ task: t.key, record: x.id }))} className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold text-left ${x.id === r?.id ? "border-slate-800 bg-slate-800 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}><span>{x.label || x.id}</span> <span className="opacity-70">{x.status}</span></button>)}
            {hr && r && <button onClick={() => leave(() => setOpen({ task: t.key, record: null, fresh: true }))} className={small}><Plus size={13} /> <span>New request</span></button>}
          </div>
        )}
        {!hr && <div className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700 flex items-center gap-2"><Lock size={14} /> <span>Only authorised HR can change this task or see names, files, notes and receipts.</span></div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-5 min-w-0">
            <div><Head>Checklist</Head>
              <ol className="space-y-1.5">
                {t.steps.map(([s, src], i) => {
                  const on = f.steps_done.includes(s);
                  return <li key={s} className="flex items-start gap-2 text-sm text-slate-700">
                    <label className="flex items-start gap-2 min-w-0 flex-1 cursor-pointer"><input type="checkbox" checked={on} disabled={!hr} onChange={() => setF((x) => ({ ...x, steps_done: on ? x.steps_done.filter((y) => y !== s) : [...x.steps_done, s] }))} className="mt-0.5 h-4 w-4 accent-lime-600 shrink-0" />
                      <span className="shrink-0 text-slate-400" data-no-i18n>{i + 1}.</span><span className={on ? "text-slate-500 line-through" : ""}>{s}</span></label><Source id={src} menu={menu} /></li>;
                })}
              </ol></div>
            <div><Head>Fees and dates</Head>
              <dl className="space-y-2 text-sm">{facts.map(([l, x]) => <div key={l}><dt className="text-xs font-bold text-slate-500">{l}</dt><dd className="flex items-start gap-2 text-slate-700">{x ? <><span className="flex-1">{x.text}</span><Source id={x.src} menu={menu} /></> : <NeedsChecking />}</dd></div>)}</dl></div>
            {!!t.laws.length && <div><Head>Legal documents</Head>
              <ul className="space-y-1.5">{t.laws.map((id) => { const s = menu.sources[id]; return s && <li key={id}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm text-lime-700 hover:underline" data-no-i18n>{showKm || !s.km ? s.label : s.km}{s.number ? ` · ${s.number}` : ""} <ExternalLink size={11} className="inline" /></a></li>; })}</ul></div>}
          </div>

          <div className="space-y-5 min-w-0">
            <div><Head>Status and dates</Head>
              <fieldset disabled={!hr} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Lab l="Status"><select value={f.status} onChange={set("status")} className={inp}>{menu.statuses.map((s) => <option key={s} value={s}>{s}</option>)}</select></Lab>
                <Lab l="Person responsible"><input value={f.responsible} onChange={set("responsible")} className={inp} /></Lab>
                <Lab l="Name of this request" wide><input value={f.label} onChange={set("label")} className={inp} placeholder="Example: January 2027" /></Lab>
                <Lab l="Prepare by"><input type="date" value={f.due_on} onChange={set("due_on")} className={inp} /></Lab>
                <Lab l="Submission date"><input type="date" value={f.submitted_on} max={data.today} onChange={set("submitted_on")} className={inp} /></Lab>
                <Lab l={t.scope_form ? "First day" : "Start date"}><input type="date" value={f.start_on} onChange={set("start_on")} className={inp} /></Lab>
                <Lab l={t.scope_form ? "Last day" : "Expiry date"}><input type="date" value={f.expiry_on} onChange={set("expiry_on")} className={inp} /></Lab>
                {r?.due_auto && f.due_on === start.due_on && <p className="sm:col-span-2 text-xs text-slate-500">The date to prepare by is 3 working days before the first day (Prakas 112/25).</p>}
                {t.scope_form && <div className="sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Departments</span>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5">{[...new Set([...DEPTS, ...f.scope.departments])].map((d) => <label key={d} className="inline-flex items-center gap-1.5 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 accent-lime-600" checked={f.scope.departments.includes(d)} onChange={() => setF((x) => ({ ...x, scope: { ...x.scope, departments: x.scope.departments.includes(d) ? x.scope.departments.filter((y) => y !== d) : [...x.scope.departments, d] } }))} /> <span>{d}</span></label>)}</div></div>}
                {t.scope_form && <Lab l="Number of workers"><input type="number" min="0" value={f.scope.headcount} onChange={(e) => { const v = e.target.value; setF((x) => ({ ...x, scope: { ...x.scope, headcount: v } })); }} className={inp} /></Lab>}
                {hr && <Lab l="Receipt number" wide={!t.scope_form}><input value={f.receipt_no} onChange={set("receipt_no")} className={inp} /></Lab>}
                {hr && <Lab l="Notes" wide><textarea rows={2} value={f.notes} onChange={set("notes")} className={inp} /></Lab>}
              </fieldset></div>
            {t.people && (hr ? <PeoplePicker who={t.people} nos={f.people} person={person} onAdd={(p) => { setNames((n) => ({ ...n, [p.no]: p })); setF((x) => ({ ...x, people: [...x.people, p.no] })); }} onDrop={(no) => setF((x) => ({ ...x, people: x.people.filter((y) => y !== no) }))} openProfile={(no) => leave(() => setOpen({ employee: no, back: { task: t.key, record: r?.id || null } }))} />
              : <div><Head>Employees</Head><p className="text-sm text-slate-600"><b data-no-i18n>{r?.people_count || 0}</b> <span>employees</span></p></div>)}
            <div><Head>Required documents</Head>
              {!t.docs.length && !t.no_docs && <div className="mb-2"><NeedsChecking /></div>}
              {t.no_docs && <p className="text-sm text-slate-700 flex items-start gap-2 mb-2"><span className="flex-1">{t.no_docs.text}</span><Source id={t.no_docs.src} menu={menu} /></p>}
              <div className="space-y-2">
                {[...t.docs, ["receipt", "own"]].map(([d, src]) => {
                  const def = menu.docs[d];
                  const who = def.scope === "employee" ? f.people : [null];
                  return <div key={d} className="rounded-lg border border-slate-200 p-2.5">
                    <div className="flex items-start gap-2"><div className="flex-1 min-w-0"><Name x={def} showKm={showKm} /></div>{src !== "own" && <Source id={src} menu={menu} />}</div>
                    {hr && def.scope === "employee" && !who.length && <p className="text-xs text-slate-500 mt-1.5">Add the employees first. Each file is kept in the employee profile.</p>}
                    {hr && who.map((no) => <DocLine key={no || "x"} who={no ? person(no).name_en : null} row={fileOf(d, no)} until={def.from ? data.dates.find((x) => x.no === no && x.kind === def.from)?.on || null : undefined} today={data.today} ready={def.scope !== "task" || !!r} optional={def.optional} onUpload={() => setUp({ doc: d, employee: no, record: r?.id })} onView={(v) => setView(v)} setToast={setToast} />)}
                  </div>;
                })}
              </div></div>
            {hr && (!!r?.history?.length || !!runs.length) && <details className="text-xs text-slate-600"><summary className="cursor-pointer font-bold text-slate-700">History</summary>
              <ul className="mt-2 space-y-1">{[...(r?.history || [])].reverse().slice(0, 20).map((h, i) => <li key={i}><span data-no-i18n>{fmt(String(h.at).slice(0, 10))} · {h.by} · {h.action}{h.note ? ` (${h.note})` : ""}</span></li>)}</ul>
              {!!runs.length && <><div className="font-bold text-slate-700 mt-3">Old agent runs (simulated)</div><ul className="mt-1 space-y-1">{runs.map((x) => <li key={x.no}><span data-no-i18n>{x.no} · {fmt(String(x.at).slice(0, 10))} · {x.status}{x.receipt ? ` · ${x.receipt}` : ""}</span></li>)}</ul></>}</details>}
          </div>
        </div>
      </div>
      {up && <UploadWindow up={up} menu={menu} name={up.employee ? person(up.employee).name_en : ""} showKm={showKm} onClose={() => setUp(null)} onDone={async () => { setUp(null); setToast("File saved."); await reload(); }} />}
      {view && <FileWindow v={view} onClose={() => setView(null)} setToast={setToast} />}
    </Modal>
  );
}

function PeoplePicker({ who, nos, person, onAdd, onDrop, openProfile }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  useEffect(() => {
    if (!q.trim()) { setHits(null); return undefined; }
    let on = true;
    const tm = setTimeout(() => fetch(`${API}?find=${encodeURIComponent(q.trim())}&who=${who}`, { headers: roleHeaders(ministryRole()) }).then((r) => r.json()).then((j) => on && setHits(j.people || [])).catch(() => on && setHits([])), 250);
    return () => { on = false; clearTimeout(tm); };
  }, [q, who]);
  const left = (hits || []).filter((p) => !nos.includes(p.no)).slice(0, 8);
  return (
    <div><Head>Employees</Head>
      <div className="flex flex-wrap gap-1.5 mb-2">{nos.map((no) => <span key={no} className="inline-flex items-center rounded-lg border border-slate-300 bg-white text-xs"><button onClick={() => openProfile(no)} className="inline-flex items-center gap-1 px-2 py-1.5 font-bold text-slate-800 hover:underline"><User size={12} /> <span data-no-i18n>{person(no).name_en}</span></button><button onClick={() => onDrop(no)} aria-label="Remove" title="Remove" className="px-1.5 py-1.5 text-slate-400 hover:text-rose-700"><X size={13} /></button></span>)}
        {!nos.length && <span className="text-xs text-slate-500">No employees yet.</span>}</div>
      <div className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} className={`${inp} pl-8`} placeholder="Add an employee: type a name or number" aria-label="Add an employee: type a name or number" />
        {hits && <div className="mt-1 rounded-lg border border-slate-200 divide-y divide-slate-100 bg-white">{left.map((p) => <button key={p.no} onClick={() => { onAdd(p); setQ(""); }} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50" data-no-i18n><b>{p.name_en}</b> <span lang="km">{p.name_kh}</span> <span className="text-xs text-slate-500">{p.no} · {p.position}</span></button>)}{!left.length && <div className="px-3 py-2 text-xs text-slate-500">No employee found.</div>}</div>}</div>
    </div>
  );
}

function DocLine({ who, row, today, ready, optional, onUpload, onView, setToast, until }) {
  const [old, setOld] = useState(false);
  const vs = row?.versions || [], v = vs[vs.length - 1];
  const ends = until !== undefined ? until : v?.expires_on;
  const gone = !!v && !!ends && ends < today;
  const save = (x) => openBlob(x, true).catch((e) => setToast(e.message));
  return (
    <div className="mt-2 pt-2 border-t border-slate-100 first:border-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="min-w-0 flex-1 basis-40 text-xs">
          {who && <div className="font-bold text-slate-800" data-no-i18n>{who}</div>}
          {v ? <div className="text-slate-600 flex flex-wrap items-center gap-x-1.5"><CheckCircle2 size={12} className={gone ? "text-rose-600" : "text-emerald-600"} /><span className="break-all" data-no-i18n>{v.name}</span>{ends && <span className={gone ? "text-rose-700 font-bold" : ""}><span>{gone ? "Expired on" : "Expires on"}</span> <span data-no-i18n>{fmt(ends)}</span></span>}</div>
            : <div className={optional ? "text-slate-500" : "text-amber-800 font-bold"}>{optional ? "No file yet" : "Missing"}</div>}
        </div>
        {v && <button onClick={() => onView(v)} className={small}><Eye size={13} /> <span>View</span></button>}
        <button onClick={onUpload} disabled={!ready} title={ready ? undefined : "Save the request first, then add the file."} className={small}>{v ? <RefreshCw size={13} /> : <Upload size={13} />} <span>{v ? "Replace" : "Upload"}</span></button>
      </div>
      {!ready && <div className="text-[11px] text-slate-500 mt-1">Save the request first, then add the file.</div>}
      {vs.length > 1 && <button onClick={() => setOld(!old)} className="text-[11px] font-bold text-slate-500 hover:underline mt-1"><span>Older versions</span> <span data-no-i18n>({vs.length - 1})</span></button>}
      {old && <ul className="mt-1 space-y-1">{vs.slice(0, -1).reverse().map((x) => <li key={x.file_id} className="text-xs text-slate-600 flex items-center gap-2"><span className="flex-1 break-all" data-no-i18n>{fmt(x.at)} · {x.name}</span><button onClick={() => onView(x)} className="font-bold hover:underline">View</button><button onClick={() => save(x)} className="font-bold hover:underline">Download</button></li>)}</ul>}
    </div>
  );
}

function UploadWindow({ up, menu, name, showKm, onClose, onDone }) {
  const def = menu.docs[up.doc];
  const [file, setFile] = useState(null);
  const [exp, setExp] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!file) { setMsg("Pick a file."); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg("Pick a file no larger than 5 MB."); return; }
    setBusy(true); setMsg("");
    try {
      const d = new FormData();
      d.append("doc", up.doc); if (up.record) d.append("record", up.record); if (up.employee) d.append("employee", up.employee); if (exp) d.append("expires_on", exp); d.append("file", file);
      const j = await fetch(`${API}/file`, { method: "POST", headers: roleHeaders(ministryRole()), body: d }).then((r) => r.json());
      if (!j.ok) throw new Error(j.error || "The file could not be stored. Try again.");
      await onDone();
    } catch (e) { setMsg(e.message); setBusy(false); }
  };
  return (
    <Modal title="Upload a file" onClose={onClose} footer={<><button onClick={onClose} className={btnGhost}>Cancel</button><button onClick={go} disabled={busy} className={btnMain}><Upload size={14} /> <span>{busy ? "Saving…" : "Upload"}</span></button></>}>
      <div className="p-4 space-y-3">
        <Name x={def} showKm={showKm} />{name && <div className="text-sm text-slate-700 flex items-center gap-1"><User size={13} /> <span data-no-i18n>{name}</span></div>}
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 font-bold">Do not upload a real ID card, passport, health result or company document. This is a public demo. Use a sample file.</div>
        <Lab l="File (PDF, JPG, PNG, DOCX or XLSX, up to 5 MB)"><input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx" onChange={(e) => { setFile(e.target.files?.[0] || null); setMsg(""); }} className="block w-full text-sm" /></Lab>
        {def.from && <p className="text-xs text-slate-600">The expiry date comes from the employee record, so you do not enter it here.</p>}
        {def.expires && !def.from && <Lab l="Expiry date on the document"><input type="date" value={exp} onChange={(e) => setExp(e.target.value)} className={inp} /></Lab>}
        {def.scope !== "task" && <p className="text-xs text-slate-500">The file is stored once and used in every task that needs it. The older version is kept.</p>}
        {msg && <p className="text-sm font-bold text-rose-700" role="alert">{msg}</p>}
      </div>
    </Modal>
  );
}

function FileWindow({ v, onClose, setToast }) {
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");
  const inline = /pdf|image/.test(v.type);
  useEffect(() => {
    let u = "", on = true;
    if (inline) openBlob(v).then((x) => { u = x; if (on) setUrl(x); else URL.revokeObjectURL(x); }).catch((e) => on && setMsg(e.message));
    return () => { on = false; if (u) URL.revokeObjectURL(u); };
  }, [v, inline]);
  return (
    <Modal wide title={<span className="normal-case" data-no-i18n>{v.name}</span>} onClose={onClose} footer={<><button onClick={() => openBlob(v, true).catch((e) => setToast(e.message))} className={btnGhost}><Download size={14} /> <span>Download</span></button><button onClick={onClose} className={btnGhost}>Close</button></>}>
      <div className="p-3">{msg ? <p className="text-sm text-rose-700">{msg}</p> : !inline ? <p className="text-sm text-slate-600">This file type cannot be shown here. Use Download.</p> : !url ? <p className="text-sm text-slate-500">Loading…</p>
        : /image/.test(v.type) ? <img src={url} alt={v.name} className="max-w-full mx-auto" /> : <iframe title={v.name} src={url} className="w-full h-[65vh] rounded border border-slate-200" />}</div>
    </Modal>
  );
}

/* ---------------------------------------------------------------- employee profile ---------------------------------------------------------------- */

function EmployeeProfile({ no, menu, data, taskBy, showKm, setToast, setOpen, reload, onClose }) {
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState("");
  const [up, setUp] = useState(null);
  const [view, setView] = useState(null);
  const load = useCallback(() => fetch(`${API}?employee=${encodeURIComponent(no)}`, { headers: roleHeaders(ministryRole()) }).then((r) => r.json()).then((j) => { if (!j.ok) throw new Error(j.error); setP(j); }).catch((e) => setMsg(e.message || "Employee not found.")), [no]);
  useEffect(() => { load(); }, [load]);
  const x = p?.person;
  const used = new Set(menu.tasks.filter((t) => t.people && (t.people === "all" || (t.people === "khmer") === (x?.nationality === "KH"))).flatMap((t) => t.docs.map(([d]) => d)));
  const docs = Object.entries(menu.docs).filter(([k, d]) => d.scope === "employee" && (used.has(k) || p?.files.some((f) => f.doc === k)));
  const mine = data.records.filter((r) => r.people.includes(no));
  return (
    <Modal wide title={<span className="normal-case" data-no-i18n>{x ? x.name_en : no}</span>} sub={x ? <span lang="km" data-no-i18n>{x.name_kh}</span> : null} onClose={onClose} footer={<button onClick={onClose} className={btnGhost}>Close</button>}>
      <div className="p-4 space-y-5">
        {msg && <p className="text-sm text-rose-700">{msg}</p>}{!p && !msg && <p className="text-sm text-slate-500">Loading…</p>}
        {x && <>
          <p className="text-xs text-slate-500">One profile for all ministry systems. The details come from the employee list, so they are entered once.</p>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">{[["Employee number", x.no], ["Position", x.position], ["Department", x.section], ["Line", x.line], ["Nationality", x.nationality], ["Start date", fmt(x.hire_date)]].map(([l, v]) => <div key={l}><dt className="text-xs font-bold text-slate-500">{l}</dt><dd className="text-slate-800" data-no-i18n>{v || "—"}</dd></div>)}</dl>
          {!!p.dates.length && <div><Head>Expiry dates</Head>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">{p.dates.map((y) => <div key={y.kind}><dt><Name x={DATES[y.kind]} showKm={showKm} /></dt><dd className={y.on < data.today ? "text-rose-700 font-bold" : "text-slate-800"} data-no-i18n>{fmt(y.on)}</dd></div>)}</dl>
            <a href="/experience/dashboard/visa-work-permit" className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-lime-700 hover:underline"><ChevronRight size={12} /> <span>Change the dates in Visa and Work Permit</span></a></div>}
          <div><Head>Documents</Head><div className="grid grid-cols-1 lg:grid-cols-2 gap-2">{docs.map(([k, d]) => <div key={k} className="rounded-lg border border-slate-200 p-2.5"><Name x={d} showKm={showKm} /><DocLine row={p.files.find((f) => f.doc === k)} until={d.from ? p.dates.find((y) => y.kind === d.from)?.on || null : undefined} today={data.today} ready optional={false} onUpload={() => setUp({ doc: k, employee: no })} onView={setView} setToast={setToast} /></div>)}</div></div>
          <div><Head>Tasks for this employee</Head>{mine.length ? <div className="space-y-1.5">{mine.map((r) => <button key={r.id} onClick={() => setOpen({ task: r.task, record: r.id })} className="w-full text-left rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50 flex items-center gap-2"><Users size={14} className="text-slate-400" /><div className="flex-1 min-w-0"><Name x={taskBy[r.task]} showKm={showKm} /></div><Status s={r.status} /></button>)}</div> : <p className="text-sm text-slate-500">No tasks yet.</p>}</div>
        </>}
      </div>
      {up && <UploadWindow up={up} menu={menu} name={x?.name_en} showKm={showKm} onClose={() => setUp(null)} onDone={async () => { setUp(null); setToast("File saved."); await Promise.all([load(), reload()]); }} />}
      {view && <FileWindow v={view} onClose={() => setView(null)} setToast={setToast} />}
    </Modal>
  );
}
