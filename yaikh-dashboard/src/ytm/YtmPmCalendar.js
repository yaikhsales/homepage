// YTM demo — Maintenance Calendar (Gamini 2026-12-22): the default view of "Schedule Maintenances".
// A month grid where each day shows how many machines are due PM that day (late = red, due = amber,
// today = purple, done = green), and the selected day's machines in a table with "Do PM →". Due dates
// come from the same data as the list (last PM + maintenance frequency), so the counts reconcile; days
// ahead repeat each machine's cycle so planners see what is coming over the next months.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Wrench, CalendarDays, Filter } from "lucide-react";
import { nextPm, today0 } from "./ytmStore";
import { SUB, TYPES, BUILDINGS, BUILDING } from "./ytmSeed";
import { Sel, DataTable, BASE } from "./ytmUi";

const DAY = 864e5;
const key = (t) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const day0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TONE = { Late: "bg-red-100 text-red-700", Due: "bg-amber-100 text-amber-800", Done: "bg-emerald-100 text-emerald-700" };

/** day key → [{ m, status: Late | Due | Done, at }] for the 6-week window around the viewed month. */
function buildDays(s, base, from, to) {
  const t0 = today0(); const out = {};
  const add = (t, x) => { const k = key(t); (out[k] = out[k] || []).push(x); };
  base.forEach((m) => {
    let due = day0(nextPm(m).getTime());
    if (due < t0) { if (due >= from && due < to) add(due, { m, status: "Late", at: due }); due = t0 + m.pmDays * DAY; }
    // the first upcoming PM, then every pmDays after it (a late machine's next cycle starts once it is done)
    for (let t = due; t < to; t += m.pmDays * DAY) if (t >= from) add(t, { m, status: "Due", at: t });
  });
  const byNo = Object.fromEntries(base.map((m) => [m.no, m]));
  s.maint.forEach((r) => { const m = byNo[r.machine]; const t = day0(r.date); if (m && t >= from && t < to) add(t, { m, status: "Done", at: t, rec: r }); });
  return out;
}

export function MaintenanceCalendar({ s, base }) {
  const t0 = today0();
  const [ym, setYm] = useState(() => { const d = new Date(t0); return [d.getFullYear(), d.getMonth()]; });
  const [sel, setSel] = useState(() => key(t0));
  const [type, setType] = useState(""); const [stat, setStat] = useState(""); const [showF, setShowF] = useState(false);
  const [b, setB] = useState(""); const [line, setLine] = useState("");
  const first = new Date(ym[0], ym[1], 1); const start = first.getTime() - first.getDay() * DAY;
  const cells = Array.from({ length: 42 }, (_, i) => day0(start + i * DAY + 3 * 3600000));
  const pool = useMemo(() => base.filter((m) => (!type || m.type === type) && (!b || m.building === b) && (!line || m.line === line)), [base, type, b, line]);
  const days = useMemo(() => buildDays(s, pool, cells[0], cells[41] + DAY), [s, pool, cells[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  const itemsOf = (k) => (days[k] || []).filter((x) => !stat || x.status === stat);
  const inMonth = cells.filter((t) => new Date(t).getMonth() === ym[1]);
  const total = inMonth.reduce((a, t) => a + itemsOf(key(t)).length, 0);
  const move = (d) => setYm(([y, mo]) => { const n = new Date(y, mo + d, 1); return [n.getFullYear(), n.getMonth()]; });
  const goToday = () => { const d = new Date(t0); setYm([d.getFullYear(), d.getMonth()]); setSel(key(t0)); };
  const selItems = itemsOf(sel).map((x, i) => ({ ...x, i: i + 1, id: x.m.no + x.status }));
  const selDate = new Date(sel + "T00:00:00");
  const typeOpts = TYPES.filter((x) => base.some((m) => m.type === x.code)).map((x) => ({ value: x.code, label: x.en }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4">
      <section className="rounded-[15px] bg-white border border-[#dfe8f5] shadow-[0_10px_30px_#0002] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf1ff] text-[#1e3a6e] px-3 py-1 text-[14px] font-bold"><CalendarDays size={16} className="text-[#2469df]" /> Maintenance Calendar · {MONTHS[ym[1]]} {ym[0]}</span>
            <div className="text-[12.5px] text-slate-500 mt-1">Monthly overview of scheduled preventive maintenance tasks</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={goToday} className="rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] font-semibold hover:bg-slate-50">Today</button>
            <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden"><button onClick={() => move(-1)} className="px-2 py-1.5 hover:bg-slate-50" aria-label="Previous month"><ChevronLeft size={16} /></button><span className="px-2 text-[13px] font-semibold min-w-[110px] text-center">{MONTHS[ym[1]]} {ym[0]}</span><button onClick={() => move(1)} className="px-2 py-1.5 hover:bg-slate-50" aria-label="Next month"><ChevronRight size={16} /></button></div>
            <span className="rounded-full bg-[#2469df] text-white px-3 py-1 text-[12.5px] font-bold">Total tasks: {total}</span>
            <button onClick={() => setShowF((v) => !v)} className={"inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[13px] font-semibold " + (showF || type || stat || b ? "border-[#2469df] text-[#2469df] bg-[#eaf1ff]" : "border-slate-300 hover:bg-slate-50")}><Filter size={14} /> Filters</button>
          </div>
        </div>
        {showF && <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
          <Sel value={b} onChange={(v) => { setB(v); setLine(""); }} placeholder="All buildings" options={BUILDINGS.map((x) => ({ value: x.id, label: x.en }))} />
          <Sel value={line} onChange={setLine} placeholder="All lines" options={b ? BUILDING[b].lines : []} />
          <Sel value={type} onChange={setType} placeholder="All machine types" options={typeOpts} />
          <Sel value={stat} onChange={setStat} placeholder="All statuses" options={["Late", "Due", "Done"]} />
        </div>}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-bold text-slate-500 mb-1.5">{WD.map((d) => <div key={d}>{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((t) => {
            const k = key(t); const it = itemsOf(k); const inM = new Date(t).getMonth() === ym[1]; const isT = t === t0; const isSel = k === sel;
            const late = it.filter((x) => x.status === "Late").length; const due = it.filter((x) => x.status === "Due").length; const done = it.filter((x) => x.status === "Done").length;
            const badge = late ? "bg-red-500 text-white" : due ? "bg-amber-400 text-slate-900" : done ? "bg-emerald-500 text-white" : "";
            return (
              <button key={k} onClick={() => setSel(k)} className={"relative h-[74px] rounded-xl border text-left px-2 py-1.5 transition " + (isSel ? "border-[#2469df] bg-[#eaf1ff] ring-2 ring-[#2469df]/30" : isT ? "border-purple-500 border-2 bg-purple-50/40" : "border-slate-200 hover:border-[#518efb] hover:bg-slate-50") + (inM ? "" : " opacity-45")}>
                <div className="flex items-center justify-between"><span className={"text-[13px] font-bold " + (isT ? "text-purple-700" : "text-slate-700")}>{new Date(t).getDate()}</span>{isT && <span className="rounded bg-purple-600 text-white text-[9.5px] font-bold px-1">TODAY</span>}</div>
                {it.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1">
                  {late + due > 0 && <span className={"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold " + badge}><Wrench size={11} /> {late + due}</span>}
                  {done > 0 && <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10.5px] font-bold bg-emerald-500 text-white">✓{done}</span>}
                </div>}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[12px] text-slate-600">
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-500" /> Late — not done</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400" /> Due</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded border-2 border-purple-500" /> Today</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500" /> Done</span>
        </div>
      </section>
      <section className="rounded-[15px] bg-white border border-[#dfe8f5] shadow-[0_10px_30px_#0002] p-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div><div className="text-[12px] uppercase tracking-wide font-bold text-slate-500">Selected schedule</div>
            <div className="text-[16px] font-bold text-[#1e3a6e]">{selDate.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</div></div>
          <span className="rounded-full bg-[#eaf1ff] text-[#2469df] px-3 py-1 text-[12.5px] font-bold">{selItems.length} machines</span>
        </div>
        <DataTable name={"pm-day-" + sel} rows={selItems} pageSize={10} dense empty="No maintenance scheduled for this day." cols={[
          { key: "i", label: "#", right: true },
          { key: "no", label: "Machine", value: (x) => x.m.no, render: (x) => <div><Link to={BASE + "/mechanic/machines/info?m=" + x.m.no} className="font-mono text-[12px] font-semibold text-blue-700 hover:underline">{x.m.no}</Link><div className="text-[11px] text-slate-500">SN {x.m.serial}</div></div> },
          { key: "type", label: "Type / subtype", value: (x) => `${x.m.type} · ${(SUB[x.m.sub] || {}).en || x.m.sub}`, render: (x) => { const v = `${x.m.type} · ${(SUB[x.m.sub] || {}).en || x.m.sub}`; return <span className="block max-w-[230px] truncate" title={v}>{v}</span>; } },
          { key: "loc", label: "Location", value: (x) => `${(BUILDING[x.m.building] || {}).en} · ${x.m.line} ${x.m.station}` },
          { key: "status", label: "Status", value: (x) => x.status, render: (x) => <span className={"inline-block rounded-md px-2 py-0.5 text-[11.5px] font-semibold " + TONE[x.status]}>{x.status}</span> },
          { key: "go", label: "", csv: () => "", render: (x) => (x.status === "Done" ? <span className="text-emerald-700 text-[12px] font-semibold">✓</span> : <Link className="text-orange-600 font-semibold text-[12px] whitespace-nowrap" to={BASE + "/mechanic/scan-maintenance?m=" + x.m.no}>Do PM →</Link>) },
        ]} />
      </section>
    </div>
  );
}
