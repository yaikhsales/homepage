/* YHR → Incentive (rebuilt 2026-12-17, Gamini): section by section, like Payroll.
 *
 * Home = every section name (Payroll's Direct tree: Sewing Section A/B/C, Cutting, Packing & Finishing,
 * Warehouse sub-sections) + the indirect special allowances (Drivers, Maintenance & electric, Cleaners).
 * Section → its lines / teams: earned hours Mon–Sat × the line's rate ($ per earned hour, HR Settings →
 * Pay & benefits → Incentive & special allowance rates) = the day's amount, weekly total per person, line and
 * section. Release per person or in a batch (ticked / whole team / whole section): pending → released → paid,
 * who / when / amount kept. Released + paid incentives feed Payroll (GET /api/hr-incentives?payroll=YYYY-MM,
 * key "incentive"). People and places come from the same data as Payroll (workforce + Benefits Direct/Indirect
 * + payroll-lines.js deptOf / placeOf). DEMO earned hours until the production output feed is joined.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Car, Wrench, Trash2, Factory, Send, CheckCircle2, Plus, X, RefreshCw } from "lucide-react";
import { DIRECT_TREE, deptOf, placeOf } from "./payroll-lines";

const API = "/api/hr-incentives";
const BY = "HR (demo)";
const DAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SPECIAL = {
  driver: { label: "Drivers", km: "អ្នកបើកបរ", icon: Car, note: "Long-distance trips, VIP / customer passengers" },
  maintenance: { label: "Maintenance & electric", km: "ជួសជុល និងអគ្គិសនី", icon: Wrench, note: "Holiday / off-peak work + meal" },
  waste: { label: "Cleaners — waste handling", km: "អ្នកសម្អាត", icon: Trash2, note: "Special allowance for handling waste" },
};
const STATUS = {
  pending: "bg-amber-100 text-amber-700",
  released: "bg-blue-100 text-blue-700",
  paid: "bg-emerald-100 text-emerald-700",
};
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const pp = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const mondayOf = (d) => { const x = new Date(`${d}T00:00:00Z`); return addDays(d, -((x.getUTCDay() + 6) % 7)); };
const dl = (d) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const sectionKey = (dept, sub) => `${dept}|${sub}`;

export default function WeeklyIncentive() {
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const view = sp.get("s") || ""; // "" = section list · "Sewing|Section A" · "special:driver"
  const [week, setWeek] = useState(mondayOf(pp()));
  const [people, setPeople] = useState(null);
  const [lines, setLines] = useState(null);
  const [special, setSpecial] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [nonce, setNonce] = useState(0);
  const open = (s) => { setMsg(""); setSp(s ? { s } : {}); };

  // who is in which section / team — the same as Payroll
  useEffect(() => {
    const get = (u) => fetch(u).then((r) => r.json()).catch(() => null);
    Promise.all([get("/api/workforce-master?status=active"), get("/api/hr-benefit-people")]).then(([wf, split]) => {
      if (!wf?.ok) { setErr("Could not load the staff list."); setPeople([]); return; }
      const home = new Map();
      ((split?.ok && split.departments) || []).forEach((g) => (g.people || []).forEach((x) => home.set(x.no, { dept: g.dept, team: x.line || "" })));
      const list = (wf.items || []).filter((p) => p.status === "active").map((p) => {
        const h = home.get(p.no);
        const dept = h?.dept || deptOf(p);
        const team = h?.team || p.line || "";
        const place = placeOf(p, dept, team);
        return { no: p.no, name: p.name_en || p.name_kh, nameKh: p.name_kh || "", position: p.position || "", dept, sub: place.sub || dept, team: place.team || "" };
      }).filter((p) => DIRECT_TREE[p.dept] && !/supervisor|manager|clerk|officer/i.test(p.position));
      setPeople(list);
    });
  }, []);

  // the week's line incentives for everyone in production
  useEffect(() => {
    if (!people) return;
    if (!people.length) { setLines([]); return; }
    setLines(null);
    fetch(API, json("POST", { action: "load", week, people: people.map(({ no, name, dept, sub, team }) => ({ no, name, dept, sub, team })) }))
      .then((r) => r.json()).then((d) => { if (!d?.ok) throw new Error(d?.error); setLines(d.items); setErr(""); })
      .catch((e) => { setErr(e?.message || "Could not load the incentives."); setLines([]); });
  }, [people, week, nonce]);

  // special allowances for the 4 weeks up to this week's Saturday
  useEffect(() => {
    setSpecial(null);
    fetch(`${API}?kind=special&from=${addDays(week, -21)}&to=${addDays(week, 6)}`).then((r) => r.json())
      .then((d) => { if (!d?.ok) throw new Error(d?.error); setSpecial(d.items); })
      .catch(() => setSpecial([]));
  }, [week, nonce]);

  const act = async (action, ids, label) => {
    if (!ids.length) return;
    setBusy(true); setMsg("");
    const d = await fetch(API, json("POST", { action, ids, by: BY })).then((r) => r.json()).catch(() => null);
    setBusy(false);
    setMsg(d?.ok ? `${label}: ${d.count} · ${usd(d.amount)}` : d?.error || "Could not save.");
    if (d?.ok) setNonce((n) => n + 1);
  };

  const bySection = useMemo(() => {
    const m = new Map();
    (lines || []).forEach((l) => {
      const k = sectionKey(l.dept, l.sub);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(l);
    });
    return m;
  }, [lines]);

  const thisWeek = mondayOf(pp());
  const weekBar = (
    <div className="flex items-center gap-1 text-sm">
      <button onClick={() => setWeek(addDays(week, -7))} className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50" title="Previous week"><ChevronLeft size={16} /></button>
      <input type="date" value={week} max={thisWeek} onChange={(e) => e.target.value && setWeek(mondayOf(e.target.value))} className="rounded-lg border border-slate-300 px-2 py-1 text-sm" title="Any day of the week" />
      <button onClick={() => week < thisWeek && setWeek(addDays(week, 7))} disabled={week >= thisWeek} className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40" title="Next week"><ChevronRight size={16} /></button>
      <span className="ml-1 text-slate-600 font-semibold">Week {dl(week)} – {dl(addDays(week, 5))}</span>
      <span className="text-xs text-slate-400">· pay month {MONTHS[Number(addDays(week, 5).slice(5, 7)) - 1]} {addDays(week, 5).slice(0, 4)}</span>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-slate-50 flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-4 lg:px-6 py-2.5 border-b border-slate-200 bg-white shrink-0 flex flex-wrap items-center gap-3">
        <button onClick={() => open("")} className={`text-lg font-black tracking-tight ${view ? "text-blue-700 hover:underline" : "text-slate-800"}`}>Incentive</button>
        <span className="text-xs text-slate-400">ប្រាក់លើកទឹកចិត្ត · 奖金</span>
        {view && <span className="text-slate-300">/</span>}
        {view && <span className="font-bold text-slate-700">{view.startsWith("special:") ? SPECIAL[view.slice(8)]?.label : view.split("|").join(" · ")}</span>}
        <div className="ml-auto">{weekBar}</div>
      </div>
      {(err || msg) && <div className={`px-6 py-1.5 text-sm ${err ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-800"}`}>{err || msg}{err && <button onClick={() => { setErr(""); setNonce((n) => n + 1); }} className="ml-2 underline font-semibold">Retry</button>}</div>}

      <div className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6">
        {!view && <SectionList bySection={bySection} lines={lines} special={special} open={open} />}
        {view && !view.startsWith("special:") && (
          <LineSection key={view} skey={view} rows={bySection.get(view)} loading={!lines} act={act} busy={busy} onRates={() => navigate("/dashboard/hr-settings?tab=pay&sub=incentive")} />
        )}
        {view.startsWith("special:") && <Special kind={view.slice(8)} items={special} act={act} busy={busy} reload={() => setNonce((n) => n + 1)} setMsg={setMsg} />}
      </div>
    </div>
  );
}

function sum(list, f) { return r2((list || []).reduce((s, x) => s + (Number(f(x)) || 0), 0)); }
function statusSums(list) {
  const o = { pending: 0, released: 0, paid: 0 };
  (list || []).forEach((x) => { o[x.status] = r2((o[x.status] || 0) + Number(x.amount || 0)); });
  return o;
}

function Card({ title, sub, icon: Icon, n, total, sums, onClick, loading }) {
  return (
    <button onClick={onClick} className="text-left rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-sm p-3 flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Icon size={16} /></span>
        <div className="min-w-0"><div className="font-bold leading-tight truncate">{title}</div><div className="text-[11px] text-slate-400 truncate">{sub}</div></div>
        <span className="ml-auto text-lg font-black text-blue-700">{loading ? "…" : usd(total)}</span>
      </div>
      <div className="flex flex-wrap gap-1 text-[11px]">
        <span className="rounded bg-slate-100 text-slate-600 px-1.5">{loading ? "…" : n}</span>
        {!loading && sums.pending > 0 && <span className={`rounded px-1.5 ${STATUS.pending}`}>pending {usd(sums.pending)}</span>}
        {!loading && sums.released > 0 && <span className={`rounded px-1.5 ${STATUS.released}`}>released {usd(sums.released)}</span>}
        {!loading && sums.paid > 0 && <span className={`rounded px-1.5 ${STATUS.paid}`}>paid {usd(sums.paid)}</span>}
      </div>
    </button>
  );
}

function SectionList({ bySection, lines, special, open }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-baseline gap-2 mb-2">
          <h2 className="font-black text-slate-800">Production lines — earned-hours incentive</h2>
          <span className="text-xs text-slate-400">Direct workforce · this week · rate $ per earned hour per line</span>
        </div>
        {Object.entries(DIRECT_TREE).map(([dept, subs]) => (
          <div key={dept} className="mb-3">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">{dept}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
              {subs.map(([sub, teams]) => {
                const rows = bySection.get(sectionKey(dept, sub)) || [];
                return <Card key={sub} title={sub} sub={teams.length ? `${teams.length} teams` : dept} icon={Factory} n={`${rows.length} people · ${sum(rows, (x) => x.hours)} earned h`} total={sum(rows, (x) => x.amount)} sums={statusSums(rows)} loading={!lines} onClick={() => open(sectionKey(dept, sub))} />;
              })}
            </div>
          </div>
        ))}
      </div>
      <div>
        <div className="flex items-baseline gap-2 mb-2">
          <h2 className="font-black text-slate-800">Special allowances</h2>
          <span className="text-xs text-slate-400">Indirect workforce · last 4 weeks to this Saturday</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {Object.entries(SPECIAL).map(([k, s]) => {
            const rows = (special || []).filter((x) => x.kind === k);
            return <Card key={k} title={s.label} sub={`${s.km} · ${s.note}`} icon={s.icon} n={`${rows.length} entries`} total={sum(rows, (x) => x.amount)} sums={statusSums(rows)} loading={!special} onClick={() => open(`special:${k}`)} />;
          })}
        </div>
      </div>
    </div>
  );
}

function Badge({ s }) { return <span className={`text-[10px] font-bold uppercase rounded px-1.5 py-0.5 ${STATUS[s] || ""}`}>{s}</span>; }

function LineSection({ skey, rows, loading, act, busy, onRates }) {
  const [dept, sub] = skey.split("|");
  const teams = useMemo(() => [...new Set((rows || []).map((r) => r.team || "—"))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [rows]);
  const [team, setTeam] = useState("");
  const [tick, setTick] = useState(new Set());
  useEffect(() => { setTeam(teams[0] && teams.length > 1 ? teams[0] : ""); }, [skey, teams.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loading) return <p className="text-slate-400 text-sm p-6">Loading the week…</p>;
  const list = (rows || []).filter((r) => !team || (r.team || "—") === team).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const groups = team ? [[team, list]] : teams.map((t) => [t, list.filter((r) => (r.team || "—") === t)]);
  const ids = (xs, s) => xs.filter((x) => x.status === s).map((x) => x.id);
  const ticked = list.filter((x) => tick.has(x.id));
  const flip = (id) => setTick((t) => { const n = new Set(t); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const rate = list[0]?.rate ?? rows?.[0]?.rate;
  const sec = statusSums(rows), cur = statusSums(list);
  const done = (p) => p.then(() => setTick(new Set()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-black">{sub}</h2>
        <span className="text-xs text-slate-400">{dept} · {(rows || []).length} people · section total <b className="text-slate-700">{usd(sum(rows, (x) => x.amount))}</b></span>
        <span className="text-xs rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 font-semibold">Rate {usd(rate)} / earned hour</span>
        <button onClick={onRates} className="text-xs text-indigo-700 underline">change rates</button>
        <div className="ml-auto flex flex-wrap gap-1 text-[11px]">
          {["pending", "released", "paid"].map((s) => sec[s] > 0 && <span key={s} className={`rounded px-1.5 py-0.5 ${STATUS[s]}`}>{s} {usd(sec[s])}</span>)}
        </div>
      </div>
      {teams.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {["", ...teams].map((t) => (
            <button key={t || "all"} onClick={() => { setTeam(t); setTick(new Set()); }} className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${team === t ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-300 text-slate-600"}`}>{t || "All teams"}</button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm">
        <span className="text-slate-500">{team || "Whole section"}: <b className="text-slate-800">{usd(sum(list, (x) => x.amount))}</b> · pending {usd(cur.pending)}</span>
        <button disabled={busy || !ticked.some((x) => x.status === "pending")} onClick={() => done(act("release", ids(ticked, "pending"), "Released"))} className="ml-auto rounded-lg bg-blue-600 text-white px-3 py-1 text-xs font-bold disabled:opacity-40 flex items-center gap-1"><Send size={12} /> Release batch ({ids(ticked, "pending").length})</button>
        <button disabled={busy || !cur.pending} onClick={() => window.confirm(`Release every pending incentive in ${team || sub}?`) && done(act("release", ids(list, "pending"), `Released ${team || sub}`))} className="rounded-lg border border-blue-600 text-blue-700 px-3 py-1 text-xs font-bold disabled:opacity-40">Release all pending in {team || "section"}</button>
        <button disabled={busy || !ticked.some((x) => x.status === "released")} onClick={() => done(act("pay", ids(ticked, "released"), "Marked paid"))} className="rounded-lg border border-emerald-600 text-emerald-700 px-3 py-1 text-xs font-bold disabled:opacity-40 flex items-center gap-1"><CheckCircle2 size={12} /> Mark paid ({ids(ticked, "released").length})</button>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-8"><input type="checkbox" checked={list.length > 0 && ticked.length === list.length} onChange={(e) => setTick(e.target.checked ? new Set(list.map((x) => x.id)) : new Set())} /></th>
              <th className="text-left px-2 py-2">Name</th>
              {DAYS.map(([, l]) => <th key={l} className="text-right px-1.5">{l}</th>)}
              <th className="text-right px-2">Hours</th><th className="text-right px-2">Payout</th><th className="px-2">Status</th><th />
            </tr>
          </thead>
          <tbody>
            {groups.map(([t, gl]) => (
              <React.Fragment key={t}>
                {!team && <tr className="bg-slate-50/70 border-t border-slate-200"><td /><td colSpan={7} className="px-2 py-1 text-xs font-bold text-slate-600">{t}</td><td className="text-right px-2 text-xs font-bold">{sum(gl, (x) => x.hours)}</td><td className="text-right px-2 text-xs font-bold">{usd(sum(gl, (x) => x.amount))}</td><td colSpan={2} /></tr>}
                {gl.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="text-center"><input type="checkbox" checked={tick.has(r.id)} onChange={() => flip(r.id)} /></td>
                    <td className="px-2 py-1"><div className="font-semibold leading-tight">{r.name}</div><div className="text-[10px] text-slate-400">{r.employee_no}{team ? "" : ` · ${r.team || "—"}`}</div></td>
                    {DAYS.map(([k]) => {
                      const h = r.days?.[k];
                      return <td key={k} className="text-right px-1.5 leading-tight">{h == null ? <span className="text-slate-300">—</span> : <><div className="font-semibold">{h}</div><div className="text-[10px] text-slate-400">{usd(h * r.rate)}</div></>}</td>;
                    })}
                    <td className="text-right px-2 font-semibold">{r.hours}</td>
                    <td className="text-right px-2 font-black text-blue-700">{usd(r.amount)}</td>
                    <td className="px-2 text-center"><Badge s={r.status} /></td>
                    <td className="px-2 text-right whitespace-nowrap">
                      {r.status === "pending" && <button disabled={busy} onClick={() => act("release", [r.id], `Released ${r.name}`)} className="text-xs font-bold text-blue-700 hover:underline">Release</button>}
                      {r.status === "released" && <span className="text-[10px] text-slate-400" title={`${r.released_by} · ${r.released_at}`}>{r.released_by?.replace(" (demo)", "")} {String(r.released_at || "").slice(5, 10)}</span>}
                      {r.status === "paid" && <span className="text-[10px] text-slate-400">paid {String(r.paid_at || "").slice(5, 10)}</span>}
                    </td>
                  </tr>
                ))}
              </React.Fragment>
            ))}
            {!list.length && <tr><td colSpan={12} className="text-center text-slate-400 py-8">No one in this section yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-400">Earned hours are DEMO figures until the line output feed (pieces × SAM) is joined. Released and paid incentives go to Payroll as "Incentive" in the pay month of the week's Saturday.</p>
    </div>
  );
}

const COLS = {
  driver: [["Trip", (x) => <><div className="font-semibold">{x.route}</div><div className="text-[10px] text-slate-400">{x.km} km · {x.passenger}</div></>]],
  maintenance: [["Work", (x) => <><div className="font-semibold">{x.reason || "—"}</div><div className="text-[10px] text-slate-400">{x.hours} h · {x.when === "holiday" ? "holiday" : "off-peak"}{x.meal ? " · + meal" : ""}</div></>]],
  waste: [["Task", (x) => <><div className="font-semibold">{x.task}</div><div className="text-[10px] text-slate-400">{x.tasks} task{x.tasks > 1 ? "s" : ""}{x.hazardous ? " · hazardous" : ""}</div></>]],
};

function Special({ kind, items, act, busy, reload, setMsg }) {
  const s = SPECIAL[kind];
  const [tick, setTick] = useState(new Set());
  const [adding, setAdding] = useState(false);
  if (!s) return null;
  const list = (items || []).filter((x) => x.kind === kind);
  const ticked = list.filter((x) => tick.has(x.id));
  const ids = (xs, st) => xs.filter((x) => x.status === st).map((x) => x.id);
  const flip = (id) => setTick((t) => { const n = new Set(t); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const sums = statusSums(list);
  const done = (p) => p.then(() => setTick(new Set()));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-black">{s.label}</h2>
        <span className="text-xs text-slate-400">{s.km} · {list.length} entries · {usd(sum(list, (x) => x.amount))}</span>
        <div className="flex gap-1 text-[11px]">{["pending", "released", "paid"].map((st) => sums[st] > 0 && <span key={st} className={`rounded px-1.5 py-0.5 ${STATUS[st]}`}>{st} {usd(sums[st])}</span>)}</div>
        <button onClick={() => setAdding(true)} className="ml-auto rounded-lg bg-blue-600 text-white px-3 py-1 text-xs font-bold flex items-center gap-1"><Plus size={12} /> New entry</button>
      </div>
      {adding && <AddEntry kind={kind} onClose={(saved) => { setAdding(false); if (saved) { setMsg("Entry added — pending release."); reload(); } }} />}
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2 text-sm">
        <span className="text-slate-500">Ticked {ticked.length} · {usd(sum(ticked, (x) => x.amount))}</span>
        <button disabled={busy || !ids(ticked, "pending").length} onClick={() => done(act("release", ids(ticked, "pending"), "Released"))} className="ml-auto rounded-lg bg-blue-600 text-white px-3 py-1 text-xs font-bold disabled:opacity-40 flex items-center gap-1"><Send size={12} /> Release batch ({ids(ticked, "pending").length})</button>
        <button disabled={busy || !sums.pending} onClick={() => window.confirm(`Release all pending ${s.label.toLowerCase()} entries?`) && done(act("release", ids(list, "pending"), "Released all pending"))} className="rounded-lg border border-blue-600 text-blue-700 px-3 py-1 text-xs font-bold disabled:opacity-40">Release all pending</button>
        <button disabled={busy || !ids(ticked, "released").length} onClick={() => done(act("pay", ids(ticked, "released"), "Marked paid"))} className="rounded-lg border border-emerald-600 text-emerald-700 px-3 py-1 text-xs font-bold disabled:opacity-40 flex items-center gap-1"><CheckCircle2 size={12} /> Mark paid ({ids(ticked, "released").length})</button>
      </div>
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <tr><th className="w-8" /><th className="text-left px-2 py-2">Date</th><th className="text-left px-2">Name</th>{COLS[kind].map(([h]) => <th key={h} className="text-left px-2">{h}</th>)}<th className="text-right px-2">Amount</th><th className="text-left px-2">Approver</th><th className="px-2">Status</th><th /></tr>
          </thead>
          <tbody>
            {!items && <tr><td colSpan={9} className="text-center text-slate-400 py-8">Loading…</td></tr>}
            {list.map((x) => (
              <tr key={x.id} className="border-t border-slate-100">
                <td className="text-center"><input type="checkbox" checked={tick.has(x.id)} onChange={() => flip(x.id)} /></td>
                <td className="px-2 py-1.5 whitespace-nowrap">{dl(x.date)}</td>
                <td className="px-2"><div className="font-semibold leading-tight">{x.name}</div><div className="text-[10px] text-slate-400">{x.employee_no}</div></td>
                {COLS[kind].map(([h, f]) => <td key={h} className="px-2 leading-tight">{f(x)}</td>)}
                <td className="text-right px-2 font-black text-blue-700">{usd(x.amount)}</td>
                <td className="px-2 text-xs text-slate-500">{String(x.approver || "").replace(" (demo)", "")}</td>
                <td className="px-2 text-center"><Badge s={x.status} /></td>
                <td className="px-2 text-right whitespace-nowrap">
                  {x.status === "pending" && <button disabled={busy} onClick={() => act("release", [x.id], `Released ${x.name}`)} className="text-xs font-bold text-blue-700 hover:underline">Release</button>}
                  {x.status === "released" && <button disabled={busy} onClick={() => act("pay", [x.id], `Paid ${x.name}`)} className="text-xs font-bold text-emerald-700 hover:underline">Mark paid</button>}
                  {x.status === "paid" && <span className="text-[10px] text-slate-400">paid {String(x.paid_at || "").slice(5, 10)}</span>}
                </td>
              </tr>
            ))}
            {items && !list.length && <tr><td colSpan={9} className="text-center text-slate-400 py-8">No entries in these 4 weeks.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-400">Amounts use the rates in HR Settings → Pay & benefits → Incentive & special allowance rates (company policy, demo figures).</p>
    </div>
  );
}

function AddEntry({ kind, onClose }) {
  const [staff, setStaff] = useState([]);
  const [f, setF] = useState({ employee_no: "", date: pp(), route: "", km: "", passenger: "staff", hours: "", when: "offpeak", meal: true, reason: "", task: "Waste handling", tasks: 1, hazardous: false });
  const [err, setErr] = useState("");
  const re = kind === "driver" ? /driver/i : kind === "maintenance" ? /mechanic|electric|maintenance|technician/i : /clean|auntie|janitor/i;
  const load = useCallback(() => fetch("/api/workforce-master?status=active").then((r) => r.json()).then((d) => setStaff((d.items || []).filter((p) => re.test(p.position || "")))).catch(() => {}), [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    const p = staff.find((x) => x.no === f.employee_no);
    if (!p) return setErr("Pick the person.");
    const d = await fetch(API, json("POST", { action: "add", kind, ...f, km: Number(f.km), hours: Number(f.hours), tasks: Number(f.tasks), name: p.name_en || p.name_kh, by: BY })).then((r) => r.json()).catch(() => null);
    if (d?.ok) onClose(true); else setErr(d?.error || "Could not save.");
  };
  const i = "rounded-lg border border-slate-300 px-2 py-1 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm">
      <select className={i} value={f.employee_no} onChange={(e) => setF({ ...f, employee_no: e.target.value })}><option value="">Who…</option>{staff.map((p) => <option key={p.no} value={p.no}>{p.name_en} · {p.position}</option>)}</select>
      <input type="date" className={i} value={f.date} max={pp()} onChange={(e) => setF({ ...f, date: e.target.value })} />
      {kind === "driver" && <>
        <input className={`${i} w-64`} placeholder="Route (from → to, purpose)" value={f.route} onChange={(e) => setF({ ...f, route: e.target.value })} />
        <input type="number" min="0" className={`${i} w-20`} placeholder="km" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} />
        <select className={i} value={f.passenger} onChange={(e) => setF({ ...f, passenger: e.target.value })}>{["staff", "VIP", "customer", "goods"].map((x) => <option key={x}>{x}</option>)}</select>
      </>}
      {kind === "maintenance" && <>
        <select className={i} value={f.when} onChange={(e) => setF({ ...f, when: e.target.value })}><option value="offpeak">Off-peak</option><option value="holiday">Holiday</option></select>
        <input type="number" min="0" step="0.5" className={`${i} w-20`} placeholder="hours" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} />
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.meal} onChange={(e) => setF({ ...f, meal: e.target.checked })} /> meal</label>
        <input className={`${i} w-60`} placeholder="Reason" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
      </>}
      {kind === "waste" && <>
        <input className={`${i} w-60`} placeholder="Task" value={f.task} onChange={(e) => setF({ ...f, task: e.target.value })} />
        <input type="number" min="1" className={`${i} w-16`} value={f.tasks} onChange={(e) => setF({ ...f, tasks: e.target.value })} />
        <label className="flex items-center gap-1"><input type="checkbox" checked={f.hazardous} onChange={(e) => setF({ ...f, hazardous: e.target.checked })} /> hazardous</label>
      </>}
      {err && <span className="text-red-600">{err}</span>}
      <button onClick={() => onClose(false)} className="ml-auto text-slate-500"><X size={16} /></button>
      <button onClick={save} className="rounded-lg bg-blue-600 text-white px-3 py-1 font-semibold">Save</button>
      {!staff.length && <span className="text-xs text-slate-500 flex items-center gap-1"><RefreshCw size={12} /> loading staff…</span>}
    </div>
  );
}
