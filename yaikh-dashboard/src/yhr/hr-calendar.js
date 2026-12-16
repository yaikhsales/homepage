/* YHR → HR Calendar (Gamini 2026-12-16): the general factory calendar for EVERYONE.
 * Announcements, public holidays (the one YHR list; lunar / 2027 dates "to confirm"), company
 * holidays, fire drills, trainings (from Training Record, automatic), factory trainings,
 * buyer visits, audits, government inspections, meetings and paydays — each with its colour and icon.
 * Views: Month · Week · List, filtered by type and department, with a "today / upcoming" strip.
 * "My training" = the person's own training record (Viewing as … in the demo, there is no login).
 * HR adds / edits events (in the demo everyone can). API: /api/hr-calendar (+ /api/hr-training).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, FileText, Video, Plus, X, ChevronLeft, ChevronRight, Megaphone, Flag, PartyPopper, Flame, GraduationCap, Wrench, Briefcase,
  ClipboardCheck, Landmark, Users, Wallet, Pin, MapPin, Clock, Search,
} from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import { useTrainingIndex, PersonTraining } from "./training-record";

const COMPANY = "TEST FACTORY CO LTD";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const DAYMS = 864e5;
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAYMS).toISOString().slice(0, 10);
const dow = (d) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
const fmt = (d, o = { weekday: "short", day: "2-digit", month: "short", year: "numeric" }) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const T = {
  announcement: { icon: Megaphone, cls: "bg-indigo-100 text-indigo-800 border-indigo-200", dot: "bg-indigo-500" },
  public_holiday: { icon: Flag, cls: "bg-red-100 text-red-800 border-red-200", dot: "bg-red-500" },
  company_holiday: { icon: PartyPopper, cls: "bg-pink-100 text-pink-800 border-pink-200", dot: "bg-pink-500" },
  fire_drill: { icon: Flame, cls: "bg-orange-100 text-orange-800 border-orange-200", dot: "bg-orange-500" },
  training: { icon: GraduationCap, cls: "bg-amber-100 text-amber-800 border-amber-200", dot: "bg-amber-500" },
  factory_training: { icon: Wrench, cls: "bg-teal-100 text-teal-800 border-teal-200", dot: "bg-teal-500" },
  buyer_visit: { icon: Briefcase, cls: "bg-blue-100 text-blue-800 border-blue-200", dot: "bg-blue-500" },
  audit: { icon: ClipboardCheck, cls: "bg-violet-100 text-violet-800 border-violet-200", dot: "bg-violet-500" },
  gov_inspection: { icon: Landmark, cls: "bg-cyan-100 text-cyan-800 border-cyan-200", dot: "bg-cyan-600" },
  meeting: { icon: Users, cls: "bg-green-100 text-green-800 border-green-200", dot: "bg-green-500" },
  payday: { icon: Wallet, cls: "bg-emerald-100 text-emerald-800 border-emerald-200", dot: "bg-emerald-600" },
};
const tcfg = (k) => T[k] || T.meeting;
const covers = (e, d) => e.date === d || (e.end_date && e.date <= d && e.end_date >= d);

function Chip({ e, onClick, compact }) {
  const c = tcfg(e.type); const I = c.icon;
  return (
    <button onClick={() => onClick(e)} title={`${e.title_en}${e.start ? ` · ${e.start}` : ""}`} className={`w-full text-left flex items-center gap-1 px-1 py-0.5 rounded border text-[10px] leading-tight ${c.cls} ${e.status === "done" ? "opacity-70" : ""}`}>
      <I size={11} className="shrink-0" />{!compact && e.start && <span className="font-bold shrink-0">{e.start}</span>}<span className="truncate">{e.title_en}</span>{e.to_confirm && <span className="shrink-0 font-black">?</span>}{e.pinned && <Pin size={9} className="shrink-0" />}
    </button>
  );
}

export default function HrCalendar({ onBack }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [tr, setTr] = useState(null);
  const [err, setErr] = useState("");
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState("");
  const [off, setOff] = useState([]); // hidden types
  const [dept, setDept] = useState("");
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [me, setMe] = useState("");
  const [pq, setPq] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  // Training first (it seeds the sessions the calendar shows), then the calendar.
  const load = useCallback(() => fetch("/api/hr-training").then((r) => r.json()).catch(() => null).then((t) => {
    if (t?.ok) setTr(t);
    return fetch("/api/hr-calendar").then((r) => r.json());
  }).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setErr(""); setData(d);
  }).catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the HR calendar.")), []);
  useEffect(() => { load(); }, [load]);

  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const today = data?.today || new Date().toISOString().slice(0, 10);
  const cur = cursor || today;
  const types = data?.types || [];
  const TL = useMemo(() => Object.fromEntries(types.map((t) => [t.key, t])), [types]);
  const depts = useMemo(() => [...new Set((tr?.people || []).map((p) => p.section || "Other"))].sort(), [tr]);
  const events = useMemo(() => (data?.events || []).filter((e) => !off.includes(e.type) && (!dept || !e.depts?.length || e.depts.includes(dept))), [data, off, dept]);
  const on = useCallback((d) => events.filter((e) => covers(e, d)), [events]);
  const upcoming = useMemo(() => {
    const end = addDays(today, 14);
    return events.filter((e) => (e.end_date || e.date) >= today && e.date <= end).slice(0, 12);
  }, [events, today]);
  const pinned = useMemo(() => events.filter((e) => e.pinned && (e.end_date || e.date) >= addDays(today, -7)), [events, today]);

  const step = (n) => {
    if (view === "week") return setCursor(addDays(cur, 7 * n));
    const d = new Date(`${cur.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); setCursor(d.toISOString().slice(0, 10));
  };
  const title = view === "week" ? `Week of ${fmt(addDays(cur, -dow(cur)), { day: "2-digit", month: "short", year: "numeric" })}` : new Date(`${cur.slice(0, 7)}-01T00:00:00Z`).toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" });

  const { idx, stateOf } = useTrainingIndex(tr?.sessions || [], today);
  const P = useMemo(() => Object.fromEntries((tr?.programs || []).map((p) => [p.key, p])), [tr]);
  const person = (tr?.people || []).find((p) => p.no === me) || (tr?.people || [])[0];

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">HR Calendar</h2>
            <div className="text-xs text-slate-400">{COMPANY} · ប្រតិទិនរោងចក្រ · 工厂日历</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["month", "Month"], ["week", "Week"], ["list", "List"], ["mine", "My training"]].map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${view === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        {view !== "mine" && (
          <>
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="ml-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white">
              <option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}
            </select>
            <div className="ml-auto"><button onClick={() => setEdit({ type: "announcement", date: today, title_en: "", title_km: "", depts: [], pinned: false })} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700"><Plus size={15} /> Add event</button></div>
          </>
        )}
      </div>
      {view !== "mine" && (
        <div className="px-4 lg:px-6 py-1.5 border-b border-slate-100 bg-white shrink-0 flex flex-wrap gap-1">
          {types.map((t) => { const c = tcfg(t.key); const I = c.icon; const hidden = off.includes(t.key); return (
            <button key={t.key} onClick={() => setOff((x) => (hidden ? x.filter((y) => y !== t.key) : [...x, t.key]))} title={`${t.km} · ${t.zh}`} className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold ${hidden ? "border-slate-200 text-slate-300 bg-white line-through" : c.cls}`}><I size={11} />{t.en}</button>
          ); })}
          {off.length > 0 && <button onClick={() => setOff([])} className="px-2 py-0.5 text-[11px] font-bold text-indigo-600">show all</button>}
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {data && view !== "mine" && (
          <div className="space-y-3">
            {pinned.map((e) => (
              <button key={e.id} onClick={() => setOpen(e)} className="w-full text-left rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 flex items-start gap-2">
                <Megaphone size={18} className="text-indigo-600 mt-0.5 shrink-0" />
                <div className="min-w-0"><div className="text-sm font-black text-indigo-900">{e.title_km && <span className="mr-2">{e.title_km}</span>}{e.title_en}</div><div className="text-xs text-indigo-700 truncate">{fmt(e.date)}{e.notes ? ` · ${e.notes}` : ""}</div></div>
                <Pin size={14} className="ml-auto text-indigo-400 shrink-0" />
              </button>
            ))}
            <div className="rounded-xl border border-slate-200 bg-white p-2">
              <div className="flex items-baseline gap-2 px-1 mb-1.5"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600">Today &amp; next 14 days</h3><span className="text-[10px] text-slate-400">{fmt(today)}</span></div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {upcoming.map((e) => { const c = tcfg(e.type); const I = c.icon; return (
                  <button key={e.id} onClick={() => setOpen(e)} className={`shrink-0 w-52 text-left rounded-lg border px-2 py-1.5 ${covers(e, today) ? "ring-2 ring-indigo-400" : ""} ${c.cls}`}>
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase"><I size={12} />{covers(e, today) ? "Today" : fmt(e.date, { weekday: "short", day: "2-digit", month: "short" })}{e.start ? ` · ${e.start}` : ""}</div>
                    <div className="text-xs font-bold truncate">{e.title_en}</div>
                    <div className="text-[10px] truncate opacity-80">{e.title_km || TL[e.type]?.en}</div>
                  </button>
                ); })}
                {!upcoming.length && <div className="text-xs text-slate-400 p-2">Nothing in the next 14 days.</div>}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              {view !== "list" && (
                <div className="flex items-center gap-2 mb-2">
                  <button onClick={() => step(-1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"><ChevronLeft size={16} /></button>
                  <div className="text-base font-black text-slate-800 min-w-[200px] text-center">{title}</div>
                  <button onClick={() => step(1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"><ChevronRight size={16} /></button>
                  <button onClick={() => setCursor(today)} className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50">Today</button>
                </div>
              )}
              {view === "month" && <MonthGrid cur={cur} today={today} on={on} onOpen={setOpen} onAdd={(d) => setEdit({ type: "meeting", date: d, title_en: "", title_km: "", depts: [], pinned: false })} />}
              {view === "week" && <WeekGrid cur={cur} today={today} on={on} onOpen={setOpen} />}
              {view === "list" && <ListView events={events} today={today} TL={TL} onOpen={setOpen} />}
            </div>
          </div>
        )}

        {data && view === "mine" && (
          <div className="flex gap-3 items-start">
            <div className="w-64 shrink-0 rounded-xl border border-slate-200 bg-white p-2 sticky top-0">
              <div className="text-[10px] font-black uppercase tracking-wide text-slate-400 px-1">Viewing as (demo — no login)</div>
              <div className="relative my-1.5"><Search size={14} className="absolute left-2 top-2 text-slate-400" /><input value={pq} onChange={(e) => setPq(e.target.value)} placeholder="Find a person" className="w-full rounded-lg border border-slate-200 pl-7 pr-2 py-1.5 text-xs" /></div>
              <div className="max-h-[calc(100vh-280px)] overflow-y-auto space-y-0.5">
                {(tr?.people || []).filter((p) => !pq.trim() || [p.name_en, p.name_kh, p.no, p.section].some((x) => String(x || "").toLowerCase().includes(pq.trim().toLowerCase()))).map((p) => (
                  <button key={p.no} onClick={() => setMe(p.no)} className={`w-full text-left rounded-lg px-2 py-1 border ${person?.no === p.no ? "border-indigo-300 bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}>
                    <div className="text-xs font-bold text-slate-800 truncate">{p.name_en}</div><div className="text-[10px] text-slate-400 truncate">{p.no} · {p.section}</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              {!tr && <div className="text-sm text-slate-400 p-6">The training record did not load.</div>}
              {tr && person && <PersonTraining person={person} programs={tr.programs} idx={idx} stateOf={stateOf} P={P} today={today} onOpen={() => navigate(`/dashboard/hr-training?emp=${person.no}`)} />}
            </div>
          </div>
        )}
      </div>

      {open && <EventModal e={open} TL={TL} onClose={() => setOpen(null)} onEdit={() => { setEdit(open); setOpen(null); }} onTraining={() => navigate("/dashboard/hr-training")} onDeleted={() => { setOpen(null); load(); }} />}
      {edit && <EditModal init={edit} types={types} depts={depts} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {selectedVideo && <VideoViewer videoUrl={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function MonthGrid({ cur, today, on, onOpen, onAdd }) {
  const first = `${cur.slice(0, 7)}-01`;
  const [y, m] = cur.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(dow(first)).fill(null), ...Array.from({ length: days }, (_, i) => addDays(first, i))];
  return (
    <>
      <div className="grid grid-cols-7 gap-1 text-[10px] font-bold uppercase text-slate-400 mb-1">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="px-1">{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />;
          const list = on(d); const hol = list.some((e) => e.type === "public_holiday" || e.type === "company_holiday");
          return (
            <div key={d} className={`min-h-[104px] rounded-lg border p-1 group ${d === today ? "border-indigo-400 bg-indigo-50/40" : hol ? "border-red-100 bg-red-50/40" : dow(d) === 6 ? "border-slate-100 bg-slate-50" : "border-slate-100"}`}>
              <div className="flex items-center"><span className={`text-xs font-bold ${d === today ? "text-indigo-700" : hol ? "text-red-600" : "text-slate-500"}`}>{Number(d.slice(8))}</span>
                <button onClick={() => onAdd(d)} className="ml-auto opacity-0 group-hover:opacity-100 text-slate-400 hover:text-indigo-600" title="Add an event on this day"><Plus size={12} /></button></div>
              <div className="space-y-0.5 mt-0.5">
                {list.slice(0, 4).map((e) => <Chip key={e.id} e={e} onClick={onOpen} compact />)}
                {list.length > 4 && <div className="text-[10px] text-slate-400 px-1">+{list.length - 4} more</div>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function WeekGrid({ cur, today, on, onOpen }) {
  const mon = addDays(cur, -dow(cur));
  return (
    <div className="grid grid-cols-7 gap-1">
      {Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map((d) => (
        <div key={d} className={`min-h-[360px] rounded-lg border p-1.5 ${d === today ? "border-indigo-400 bg-indigo-50/40" : "border-slate-100"}`}>
          <div className={`text-xs font-black mb-1 ${d === today ? "text-indigo-700" : "text-slate-600"}`}>{fmt(d, { weekday: "short", day: "2-digit", month: "short" })}</div>
          <div className="space-y-1">{on(d).map((e) => <Chip key={e.id} e={e} onClick={onOpen} />)}</div>
        </div>
      ))}
    </div>
  );
}

function ListView({ events, today, TL, onOpen }) {
  const [past, setPast] = useState(false);
  const list = events.filter((e) => (past ? (e.end_date || e.date) < today : (e.end_date || e.date) >= today));
  const byDay = [];
  (past ? [...list].reverse() : list).forEach((e) => { const last = byDay[byDay.length - 1]; if (last && last.d === e.date) last.items.push(e); else byDay.push({ d: e.date, items: [e] }); });
  return (
    <div>
      <div className="flex gap-1 mb-2">{[[false, "Upcoming"], [true, "Past"]].map(([v, l]) => <button key={l} onClick={() => setPast(v)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${past === v ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>)}</div>
      <div className="divide-y divide-slate-100">
        {byDay.map(({ d, items }) => (
          <div key={d} className="py-2 flex gap-3">
            <div className={`w-28 shrink-0 text-xs font-black ${d === today ? "text-indigo-700" : "text-slate-600"}`}>{fmt(d)}</div>
            <div className="flex-1 space-y-1">
              {items.map((e) => { const c = tcfg(e.type); const I = c.icon; return (
                <button key={e.id} onClick={() => onOpen(e)} className="w-full text-left flex items-center gap-2 rounded-lg hover:bg-slate-50 px-1 py-0.5">
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center border ${c.cls}`}><I size={13} /></span>
                  <span className="text-xs font-bold text-slate-800">{e.title_en}</span>
                  {e.title_km && <span className="text-xs text-slate-500 truncate">{e.title_km}</span>}
                  <span className="ml-auto text-[10px] text-slate-400 shrink-0">{TL[e.type]?.en}{e.start ? ` · ${e.start}${e.end ? `–${e.end}` : ""}` : ""}{e.end_date ? ` · to ${fmt(e.end_date, { day: "2-digit", month: "short" })}` : ""}</span>
                  {e.to_confirm && <span className="text-[9px] font-black text-amber-700 bg-amber-100 rounded px-1 shrink-0">TO CONFIRM</span>}
                </button>
              ); })}
            </div>
          </div>
        ))}
        {!byDay.length && <div className="text-xs text-slate-400 py-6 text-center">Nothing here.</div>}
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-[560px] max-h-[92vh] flex flex-col overflow-hidden shadow-xl" onClick={(ev) => ev.stopPropagation()}>
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2"><div className="font-black text-slate-800 uppercase tracking-tight">{title}</div><button onClick={onClose} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

function EventModal({ e, TL, onClose, onEdit, onTraining, onDeleted }) {
  const c = tcfg(e.type); const I = c.icon;
  const [msg, setMsg] = useState("");
  const del = async () => {
    if (!window.confirm("Delete this event?")) return;
    const r = await fetch(`/api/hr-calendar?id=${encodeURIComponent(e.id)}`, { method: "DELETE" }).then((x) => x.json()).catch(() => null);
    if (r?.ok) onDeleted(); else setMsg(r?.error || "Could not delete.");
  };
  return (
    <Modal title={TL[e.type]?.en || "Event"} onClose={onClose}>
      <div className="p-4 space-y-2 overflow-y-auto">
        <div className="flex items-start gap-3">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${c.cls}`}><I size={20} /></span>
          <div className="min-w-0">{e.title_km && <div className="text-base font-bold text-slate-800">{e.title_km}</div>}<div className="text-base font-black text-slate-800">{e.title_en}</div><div className="text-[11px] text-slate-400">{TL[e.type]?.km} · {TL[e.type]?.zh}</div></div>
        </div>
        <div className="text-sm text-slate-700 flex items-center gap-1.5"><Clock size={14} className="text-slate-400" />{fmt(e.date)}{e.end_date ? ` → ${fmt(e.end_date)}` : ""}{e.start ? ` · ${e.start}${e.end ? `–${e.end}` : ""}` : " · all day"}</div>
        {e.place && <div className="text-sm text-slate-700 flex items-center gap-1.5"><MapPin size={14} className="text-slate-400" />{e.place}</div>}
        <div className="text-sm text-slate-700 flex items-center gap-1.5"><Users size={14} className="text-slate-400" />{e.depts?.length ? e.depts.join(", ") : "Everyone"}{e.people ? ` · ${e.people} people invited` : ""}</div>
        {e.to_confirm && <div className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-xs text-amber-800 font-bold">Date to confirm — waiting for the government's official holiday calendar.</div>}
        {e.notes && <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-700 whitespace-pre-wrap">{e.notes}</div>}
        {msg && <div className="text-xs text-rose-700">{msg}</div>}
      </div>
      <div className="px-4 py-3 border-t border-slate-100 flex justify-end gap-2">
        {e.source === "training" && <button onClick={onTraining} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-amber-500 text-white hover:bg-amber-600">Open in Training Record</button>}
        {e.source === "hr" && <button onClick={del} className="px-3 py-1.5 rounded-lg text-sm font-bold border border-rose-200 text-rose-700 hover:bg-rose-50">Delete</button>}
        {e.source === "hr" && <button onClick={onEdit} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700">Edit</button>}
        {e.source === "holiday" && <span className="text-xs text-slate-400 self-center">Public holidays come from the YHR holiday list.</span>}
      </div>
    </Modal>
  );
}

function EditModal({ init, types, depts, onClose, onSaved }) {
  const [f, setF] = useState({ end_date: "", start: "", end: "", place: "", notes: "", ...init, end_date: init.end_date || "", start: init.start || "", end: init.end || "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const inp = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm";
  const save = async () => {
    setBusy(true); setMsg("");
    try {
      const body = { type: f.type, title_en: f.title_en, title_km: f.title_km, date: f.date, end_date: f.end_date, start: f.start, end: f.end, place: f.place, notes: f.notes, depts: f.depts || [], pinned: !!f.pinned };
      const r = await fetch("/api/hr-calendar", json(init.id ? "PATCH" : "POST", init.id ? { id: init.id, ...body } : body)).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Could not save.");
      onSaved();
    } catch (e) { setMsg(e.message); setBusy(false); }
  };
  return (
    <Modal title={init.id ? "Edit event" : "Add event"} onClose={onClose}>
      <div className="p-4 space-y-2 overflow-y-auto">
        <label className="block text-xs font-bold text-slate-500">Type
          <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={inp}>{types.filter((t) => t.key !== "public_holiday" && t.key !== "training").map((t) => <option key={t.key} value={t.key}>{t.en} — {t.km}</option>)}</select>
        </label>
        <label className="block text-xs font-bold text-slate-500">ចំណងជើង (ខ្មែរ)<input value={f.title_km} onChange={(e) => setF({ ...f, title_km: e.target.value })} className={inp} /></label>
        <label className="block text-xs font-bold text-slate-500">Title (English)<input value={f.title_en} onChange={(e) => setF({ ...f, title_en: e.target.value })} className={inp} /></label>
        <div className="grid grid-cols-4 gap-2">
          <label className="text-xs font-bold text-slate-500">Date<input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Until (optional)<input type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">Start<input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inp} /></label>
          <label className="text-xs font-bold text-slate-500">End<input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inp} /></label>
        </div>
        <label className="block text-xs font-bold text-slate-500">Place<input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} className={inp} /></label>
        <div>
          <div className="text-xs font-bold text-slate-500 mb-1">Departments affected <span className="font-normal text-slate-400">(none picked = everyone)</span></div>
          <div className="flex flex-wrap gap-1">{depts.map((d) => { const onD = (f.depts || []).includes(d); return <button key={d} onClick={() => setF({ ...f, depts: onD ? f.depts.filter((x) => x !== d) : [...(f.depts || []), d] })} className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${onD ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{d}</button>; })}</div>
        </div>
        <label className="block text-xs font-bold text-slate-500">Notes<textarea rows={3} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className={inp} /></label>
        <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={!!f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pin as an announcement at the top of the calendar</label>
        {msg && <div className="text-xs text-rose-700">{msg}</div>}
      </div>
      <div className="px-4 py-3 border-t border-slate-100 flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
        <button disabled={busy} onClick={save} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50">Save</button>
      </div>
    </Modal>
  );
}
