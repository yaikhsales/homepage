/* HR demo: training, employee files, schedule, holidays, report and settings. */
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Printer, ScanFace, Plus, Trash2 } from "lucide-react";
import { Screen, AsHr, Who, Chip, Kpi, Field, Table, Modal, Bars, Decide, Face, FaceArt, Empty, PickPerson, byPerson, toast, fmt } from "./kit";
import { CARDS } from "./cards";
import { useHr, people, change, newId, today, addDays, fmtDay, usd, HR, person, active, alOf, dayState, SHIFTS, DEPTS, POSITIONS, payLines, totalsOf, ymOf, ymLabel, isWork, pending, otPay, evalAvg, leaveDaysIn, evalWho, ratingOf } from "./store";

const Tick = ({ on, onChange, children }) => <label className="hrd-row" style={{ cursor: "pointer" }}><input type="checkbox" checked={on} onChange={onChange} style={{ width: 22, height: 22, accentColor: "#35c97a" }} /> {children}</label>;

function Training() {
  const s = useHr();
  const [pick, setPick] = useState(s.training[0].id);
  const [add, setAdd] = useState(null);
  const t = s.training.find((x) => x.id === pick) || s.training[0];
  const state = (x) => (x.over || (x.who.length && x.done.length >= x.who.length) ? "Done" : x.when < today() ? "Mark who came" : "Planned");
  return (
    <Screen id="training-management" sub="Plan a class, choose people, mark who came" right={<><AsHr /><button type="button" className="hrd-btn main" onClick={() => setAdd({ title: "", when: addDays(today(), 3), room: "Training room 1" })}><Plus size={19} /> New class</button></>}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Classes</h2><Table rows={s.training} picked={t.id} onPick={setPick} cols={[["Class", (r) => <><b>{r.title}</b><br /><span className="hrd-dim">{fmt(r.when)}, {r.room}</span></>], ["People", (r) => r.who.length, 1], ["", (r) => <Chip>{state(r)}</Chip>]]} /></div>
        <div className="hrd-panel"><h2>{t.title}</h2>
          <p className="hrd-dim" style={{ marginTop: -6 }}>{[fmt(t.when), t.time, t.room, t.trainer].filter(Boolean).join(" · ")} · came: <b style={{ color: "#fff" }}>{t.done.length} / {t.who.length}</b></p>
          <Table key={t.id} empty="No one is in this class yet." rows={t.who.map((id) => person(s, id))} find={byPerson(s)} cols={[["Employee", (r) => <Who p={r} />], ["Department", (r) => r.dept], ["Came", (r) => <Tick on={t.done.includes(r.id)} onChange={() => change((d) => { const x = d.training.find((q) => q.id === t.id); x.done = x.done.includes(r.id) ? x.done.filter((q) => q !== r.id) : [...x.done, r.id]; })}>{t.done.includes(r.id) ? "Yes" : "Not yet"}</Tick>]]} />
          <div className="hrd-row" style={{ marginTop: 12 }}><PickPerson title="Add a person" label="Add a person" list={active(s).filter((p) => !t.who.includes(p.id))} onPick={(id) => change((d) => { d.training.find((q) => q.id === t.id).who.unshift(id); }, HR, `added ${person(s, id).name} to ${t.title}`, "training-management")} /></div>
        </div>
      </div>
      {add && <Modal title="New class" onClose={() => setAdd(null)}>
        <div className="hrd-form"><Field wide label="Name of the class"><input autoFocus value={add.title} onChange={(e) => setAdd({ ...add, title: e.target.value })} /></Field><Field label="Day"><input type="date" value={add.when} onChange={(e) => setAdd({ ...add, when: e.target.value })} /></Field><Field label="Room"><input value={add.room} onChange={(e) => setAdd({ ...add, room: e.target.value })} /></Field></div>
        <div className="hrd-row end" style={{ marginTop: 16 }}><button type="button" className="hrd-btn" onClick={() => setAdd(null)}>Cancel</button><button type="button" className="hrd-btn main" disabled={!add.title.trim() || !add.when} onClick={() => { setPick(change((d) => { const id = newId(d, "TR"); d.training.unshift({ id, ...add, title: add.title.trim(), who: [], done: [] }); return id; }, HR, `planned the class ${add.title.trim()}`, "training-management")); setAdd(null); }}>Save</button></div>
      </Modal>}
    </Screen>
  );
}

function EmployeeCenter() {
  const s = useHr();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [pick, setPick] = useState(null);
  const rows = active(s).filter((p) => (!dept || p.dept === dept) && `${p.name} ${p.kh || ""} ${p.id} ${p.pos} ${p.line}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.hire < b.hire ? 1 : -1));
  const p = person(s, pick || (rows[0] || {}).id || s.me);
  const flag = (ok, yes, no, card) => (ok ? <Chip tone="good">{yes}</Chip> : <button type="button" className="hrd-btn sm" onClick={() => navigate(CARDS[card].to)}>{no}</button>);
  return (
    <Screen id="employee-center" sub={`${active(s).length} employees, newest first`} right={<><input className="hrd-inline" style={{ width: 230 }} placeholder="Search a name" aria-label="Search a name" value={q} onChange={(e) => setQ(e.target.value)} /><select className="hrd-inline" aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select></>}>
      <div className="hrd-cols two" style={{ gridTemplateColumns: "minmax(0,7fr) minmax(0,5fr)" }}>
        <div className="hrd-panel"><Table empty="No one with this name." key={dept + q} rows={rows} picked={p.id} onPick={setPick} cols={[["Employee", (r) => <Who p={r} sub={r.id} />], ["Department", (r) => `${r.dept}${r.line ? ` ${r.line}` : ""}`], ["Position", (r) => r.pos], ["Started", (r) => fmt(r.hire)], ["", (r) => <Chip>{r.hire > today() ? "Not started" : r.status}</Chip>]]} /></div>
        <div className="hrd-panel">
          <div className="hrd-row" style={{ gap: 18, marginBottom: 12 }}><Face name={p.name} sex={p.sex} size={104} /><div><b style={{ fontSize: 24 }}>{p.name}</b>{p.kh && <div>{p.kh}</div>}<div className="hrd-dim">{p.id} · {p.pos}</div></div></div>
          <table><tbody>{[["Department", `${p.dept}${p.line ? `, ${p.line}` : ""}`], ["Leader", p.leader ? person(s, p.leader).name : "—"], ["Started", fmt(p.hire)], ["Contract", p.contract], ["Basic salary", `${usd(p.basic)} a month`], ["Shift", (SHIFTS[p.shift] || []).join(" – ")], ["Annual leave left", `${alOf(s, p.id).left} days`], ["Today", <Chip key="t">{dayState(s, p, today())}</Chip>], ["Warnings", s.warnings.filter((w) => w.emp === p.id).length || "None"], ["Face", flag(p.face, "Registered", "Register face", "face-id-center")], ["ID card", flag(p.card === "Issued", "Issued", "Print ID card", "id-card-hub")], ["NSSF", flag(p.nssf, "Registered", "Register NSSF", "nssf-management")]].map(([k, v]) => <tr key={k}><td className="hrd-dim">{k}</td><td><b>{v}</b></td></tr>)}</tbody></table>
        </div>
      </div>
    </Screen>
  );
}

function IdCards() {
  const s = useHr();
  const list = [...active(s)].sort((a, b) => (a.card === b.card ? 0 : a.card === "Issued" ? 1 : -1));
  const [pick, setPick] = useState(list[0].id);
  const p = person(s, pick);
  return (
    <Screen id="id-card-hub" sub="Print and hand out ID cards" right={<AsHr />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><Table rows={list} find={byPerson(s)} picked={pick} onPick={setPick} cols={[["Employee", (r) => <Who p={r} sub={r.id} />], ["Department", (r) => r.dept], ["ID card", (r) => <Chip>{r.card}</Chip>]]} /></div>
        <div className="hrd-panel" style={{ textAlign: "center" }}>
          <div className="hrd-paper" style={{ width: 300, margin: "0 auto 18px", padding: 0, overflow: "hidden", textAlign: "center" }}>
            <div style={{ background: "#14306f", color: "#fff", padding: "12px 10px", fontWeight: 800 }}>{s.settings.company}</div>
            <div style={{ padding: 18 }}><Face name={p.name} sex={p.sex} size={132} /><h3 style={{ marginTop: 10 }}>{p.name}</h3><div>{p.pos}</div><div className="hrd-dim">{p.dept}</div><b style={{ display: "block", marginTop: 8, letterSpacing: 2 }}>{p.id}</b></div>
            <div style={{ background: "#14306f", height: 12 }} />
          </div>
          {p.card !== "Issued" ? <button type="button" className="hrd-btn main" onClick={() => { change((d) => { d.people.find((q) => q.id === p.id).card = "Issued"; }, HR, `issued the ID card of ${p.name}`, "id-card-hub"); toast(`ID card of ${p.name} is issued.`); }}><Printer size={19} /> Print and issue</button> : <button type="button" className="hrd-btn" onClick={() => { change((d) => { d.people.find((q) => q.id === p.id).card = "To print"; }, HR, `reported the ID card of ${p.name} as lost`, "id-card-hub"); }}>Card lost, print a new one</button>}
        </div>
      </div>
    </Screen>
  );
}

function FaceId() {
  const s = useHr();
  const list = [...active(s)].sort((a, b) => Number(a.face) - Number(b.face));
  const [pick, setPick] = useState(list[0].id);
  const [go, setGo] = useState(false);
  const p = person(s, pick);
  useEffect(() => {
    if (!go) return undefined;
    const t = setTimeout(() => { setGo(false); change((d) => { d.people.find((q) => q.id === pick).face = true; }, HR, `registered the face of ${p.name}`, "face-id-center"); toast(`Face registered. ${p.name} can scan at the gate.`, "daily-presence"); }, 2300);
    return () => clearTimeout(t);
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Screen id="face-id-center" sub="Register a face once, then scan in and out" right={<AsHr />}>
      <div className="hrd-kpis"><Kpi n={list.filter((x) => x.face).length} label="Registered" /><Kpi n={list.filter((x) => !x.face).length} label="To register" /></div>
      <div className="hrd-cols two">
        <div className="hrd-panel"><Table rows={list} find={byPerson(s)} picked={pick} onPick={(id) => { if (!go) setPick(id); }} cols={[["Employee", (r) => <Who p={r} />], ["Department", (r) => r.dept], ["Face", (r) => (r.face ? <Chip tone="good">Registered</Chip> : <Chip tone="wait">To register</Chip>)]]} /></div>
        <div className="hrd-panel" style={{ textAlign: "center" }}>
          <div className={`hrd-scan${go ? " go" : ""}`}><svg width="220" height="220" viewBox="0 0 100 100" aria-hidden="true"><FaceArt name={p.name} sex={p.sex} /></svg></div>
          <b style={{ fontSize: 22 }}>{p.name}</b><p className="hrd-dim">{go ? "Look at the camera, then turn left and right" : p.face ? "This face is registered" : "Not registered yet"}</p>
          <button type="button" className={`hrd-btn${p.face ? "" : " main"}`} disabled={go} onClick={() => setGo(true)}><ScanFace size={21} /> {go ? "Scanning…" : p.face ? "Scan again" : "Register face"}</button>
        </div>
      </div>
    </Screen>
  );
}

const ASK = ["Quality of work", "Speed", "Attendance", "Teamwork", "Safety and 5S"];
function PerfEval() {
  const s = useHr();
  const [f, setF] = useState(null);
  const [see, setSee] = useState(null);
  const e1 = see && s.evals.find((x) => x.id === see);
  const who = (r) => evalWho(s, r);
  return (
    <Screen id="performance-evaluation" sub="The leader scores, HR confirms" right={<><AsHr /><button type="button" className="hrd-btn main" onClick={() => setF({ emp: s.me, scores: [3, 3, 3, 3, 3], note: "" })}><Plus size={19} /> New evaluation</button></>}>
      <div className="hrd-panel"><Table empty="No evaluations yet." rows={s.evals} find={(r) => `${who(r).name} ${r.emp} ${who(r).dept || ""} ${r.review}`} onPick={setSee} cols={[["Employee", (r) => <Who p={who(r)} />], ["Review", (r) => r.review], ["Month", (r) => r.period], ["Average", (r) => <b style={{ fontSize: 20 }}>{evalAvg(r).toFixed(1)}</b>, 1], ["Rating", (r) => r.rating], ["Note", (r) => r.note || "—"], ["", (r) => (r.status === "Pending" ? <div className="hrd-row end"><button type="button" className="hrd-btn sm ok" onClick={(ev) => { ev.stopPropagation(); change((d) => { d.evals.find((q) => q.id === r.id).status = "Approved"; }, HR, `confirmed the evaluation of ${who(r).name}`, "performance-evaluation"); toast("Evaluation confirmed."); }}>Confirm</button></div> : r.status === "Sent back" ? <Chip>Sent back</Chip> : <Chip tone="good">Confirmed</Chip>)]]} /></div>
      {e1 && <Modal title={`${e1.review}, ${who(e1).name}`} onClose={() => setSee(null)}>
        <Bars rows={Object.entries(e1.scores).map(([k, v]) => [k, v, `${v} / 5`])} />
        <p>Average <b>{evalAvg(e1).toFixed(1)}</b> · Rating <b>{e1.rating}</b>{e1.note && <><br />{e1.note}</>}<br /><span className="hrd-dim">{e1.by}, {fmt(e1.at)}</span></p>
        <div className="hrd-row end"><button type="button" className="hrd-btn" onClick={() => setSee(null)}>Close</button></div>
      </Modal>}
      {f && <Modal title="New evaluation" onClose={() => setF(null)}>
        <div className="f"><PickPerson wide title="Employee" list={active(s)} value={f.emp} onPick={(emp) => setF({ ...f, emp })} /></div>
        <div style={{ display: "grid", gap: 8, margin: "14px 0" }}>{ASK.map((a, i) => <div key={a} className="hrd-row between"><span>{a}</span><div className="hrd-row" style={{ gap: 6 }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${a}: ${n}`} aria-pressed={f.scores[i] === n} className={`hrd-btn sm${f.scores[i] === n ? " main" : ""}`} onClick={() => setF({ ...f, scores: f.scores.map((x, k) => (k === i ? n : x)) })}>{n}</button>)}</div></div>)}</div>
        <Field label="Note"><textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="hrd-row end" style={{ marginTop: 16 }}><button type="button" className="hrd-btn" onClick={() => setF(null)}>Cancel</button><button type="button" className="hrd-btn main" onClick={() => { const mean = f.scores.reduce((a, n) => a + n, 0) / ASK.length; change((d) => { d.evals.unshift({ id: newId(d, "PE"), emp: f.emp, note: f.note, review: "Special review", scores: Object.fromEntries(ASK.map((a, i) => [a, f.scores[i]])), average: mean, rating: ratingOf(mean), by: HR, at: today(), period: ymLabel(ymOf(today())), status: "Pending" }); }, HR, `scored ${person(s, f.emp).name}`, "performance-evaluation"); setF(null); }}>Save</button></div>
      </Modal>}
    </Screen>
  );
}

const LEVELS = ["Verbal", "First written", "Second written", "Last warning"];
function Warnings() {
  const s = useHr();
  const [f, setF] = useState({ emp: s.me, level: LEVELS[0], reason: "" });
  return (
    <Screen id="employee-warning" sub="Give a warning, the employee confirms it was read" right={<AsHr />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>New warning</h2>
          <div className="hrd-form"><div className="f wide"><PickPerson wide title="Employee" list={active(s)} value={f.emp} onPick={(emp) => setF({ ...f, emp })} /></div><Field wide label="Level"><select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field><Field wide label="What happened"><textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field></div>
          <p className="hrd-dim">{s.warnings.filter((w) => w.emp === f.emp).length} warnings before this one.</p>
          <div className="hrd-row end"><button type="button" className="hrd-btn main" disabled={!f.reason.trim()} onClick={() => { change((d) => { d.warnings.unshift({ id: newId(d, "WR"), ...f, reason: f.reason.trim(), date: today(), by: HR, ack: false }); }, HR, `gave ${person(s, f.emp).name} a warning (${f.level.toLowerCase()})`, "employee-warning"); setF({ ...f, reason: "" }); toast("Warning saved."); }}>Give warning</button></div>
        </div>
        <div className="hrd-panel"><h2>Warnings</h2><Table empty="No warnings." rows={s.warnings} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["Level", (r) => <Chip tone={r.level === "Last warning" ? "bad" : "wait"}>{r.level}</Chip>], ["What happened", (r) => <>{r.reason}<br /><span className="hrd-dim">{fmt(r.date)}, {r.by}</span></>], ["Read", (r) => (r.ack ? <Chip tone="good">Read</Chip> : <button type="button" className="hrd-btn sm" onClick={() => change((d) => { d.warnings.find((q) => q.id === r.id).ack = true; }, person(s, r.emp).name, "confirmed a warning", "employee-warning")}>Employee confirms</button>)]]} /></div>
      </div>
    </Screen>
  );
}

const most = (l) => Object.keys(SHIFTS).sort((a, b) => l.filter((p) => p.shift === b).length - l.filter((p) => p.shift === a).length)[0]; // the shift most of them work
function Schedule() {
  const s = useHr();
  const d0 = today();
  const week = Array.from({ length: 7 }, (_, i) => addDays(d0, i));
  return (
    <Screen id="working-schedule" sub="The shift of each department for the next 7 days" right={<AsHr />}>
      <div className="hrd-panel"><Table rows={DEPTS.map((k) => ({ id: k, l: active(s).filter((p) => p.dept === k) })).filter((r) => r.l.length)} cols={[["Department", (r) => <><b>{r.id}</b> <span className="hrd-dim">{people(r.l.length)}</span></>], ["Shift", (r) => <select aria-label={`Shift of ${r.id}`} style={{ minWidth: 205 }} value={most(r.l)} onChange={(e) => { const v = e.target.value; change((d) => { d.people.forEach((p) => { if (p.dept === r.id) p.shift = v; }); }, HR, `moved ${r.id} to the ${v.toLowerCase()} shift`, "working-schedule"); toast(`${r.id} now works ${SHIFTS[v].join(" – ")}.`); }}>{Object.keys(SHIFTS).map((k) => <option key={k} value={k}>{k}, {SHIFTS[k].join(" – ")}</option>)}</select>], ...week.map((d) => [d === d0 ? "Today" : fmtDay(d), (r) => (isWork(s, d) ? <b style={{ color: "var(--c)" }}>{SHIFTS[most(r.l)][0]}</b> : <span className="hrd-dim">Off</span>)])]} /></div>
      <p className="hrd-dim">Sundays and public holidays are off. OT on these days needs a request.</p>
    </Screen>
  );
}

function Holidays() {
  const s = useHr();
  const y0 = Number(today().slice(0, 4));
  const [y, setY] = useState(String(s.holidays.some((h) => h.date >= today() && h.date.startsWith(String(y0))) ? y0 : y0 + 1));
  const [f, setF] = useState({ date: "", name: "" });
  const rows = s.holidays.filter((h) => h.date.startsWith(y)).map((h) => ({ ...h, id: h.date }));
  const next = s.holidays.filter((h) => h.date >= today())[0];
  return (
    <Screen id="public-holiday" sub={next ? `Next: ${next.name}, ${fmtDay(next.date)}` : ""} right={<div className="hrd-row">{[...new Set(s.holidays.map((h) => h.date.slice(0, 4)))].map((k) => <button key={k} type="button" aria-pressed={k === y} className={`hrd-btn${k === y ? " main" : ""}`} onClick={() => setY(k)}>{k}</button>)}</div>}>
      <div className="hrd-cols two" style={{ gridTemplateColumns: "minmax(0,8fr) minmax(0,4fr)" }}>
        <div className="hrd-panel"><h2>{rows.length} days in {y}</h2><Table rows={rows} cols={[["Day", (r) => <b style={r.date < today() ? { opacity: 0.6 } : undefined}>{fmtDay(r.date)}</b>], ["Holiday", (r) => r.name], ["", (r) => (r.confirm ? <Chip tone="wait">Date to confirm</Chip> : r.own ? <Chip>Company holiday</Chip> : "")], ["", (r) => r.own && <button type="button" className="hrd-btn sm" aria-label={`Remove ${r.name}`} onClick={() => change((d) => { d.holidays = d.holidays.filter((h) => h.date !== r.date); }, HR, `removed the holiday ${r.name}`, "public-holiday")}><Trash2 size={17} /></button>]]} /></div>
        <div className="hrd-panel"><h2>Add a company holiday</h2><div style={{ display: "grid", gap: 14 }}><Field label="Day"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field></div>
          {s.holidays.some((h) => h.date === f.date) && <p className="hrd-note err">This day is already a holiday.</p>}
          <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn main" disabled={!f.date || !f.name.trim() || s.holidays.some((h) => h.date === f.date)} onClick={() => { change((d) => { d.holidays.push({ date: f.date, name: f.name.trim(), own: true }); d.holidays.sort((a, b) => (a.date < b.date ? -1 : 1)); }, HR, `added the holiday ${f.name.trim()}`, "public-holiday"); setY(f.date.slice(0, 4)); setF({ date: "", name: "" }); toast("Holiday added to the Working Calendar.", "working-calendar"); }}>Add</button></div>
        </div>
      </div>
    </Screen>
  );
}

function Report() {
  const s = useHr();
  const ym = ymOf(today());
  const staff = active(s);
  const d = today();
  const lines = payLines(s, ym);
  const t = totalsOf(lines);
  const by = (f) => DEPTS.map((k) => [k, f(k)]).filter((r) => r[1] > 0);
  const st = staff.map((p) => dayState(s, p, d));
  const leave = s.leave.filter((l) => l.status === "Approved").map((l) => ({ ...l, days: leaveDaysIn(s, l, ym) })).filter((l) => l.days > 0), ot = s.ot.filter((o) => o.status === "Approved" && ymOf(o.date) === ym);
  const csv = () => {
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["ID", "Name", "Department", "Position", "Started", "AL left", "OT hours", "Earned USD", "To pay USD"], ...lines.map((l) => [l.id, l.name_en, l.dept, l.position, l.hire_date, alOf(s, l.id).left, l.ot150_h + l.ot_sun_h + l.ot_hol_h, l.gross, l.net])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`﻿${rows.map((r) => r.map(q).join(",")).join("\n")}`], { type: "text/csv" }));
    a.download = `HR_report_sample_${ym}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return (
    <Screen id="report" sub={`${ymLabel(ym)}, live from the demo`} right={<button type="button" className="hrd-btn main" onClick={csv}><Download size={19} /> Download for Excel</button>}>
      <div className="hrd-kpis"><Kpi n={staff.length} label="Employees" /><Kpi n={staff.filter((p) => ymOf(p.hire) === ym).length} label="New this month" /><Kpi n={s.left.length} label="Left in the last 12 months" /><Kpi n={st.filter((x) => x === "Present" || x === "Late").length} label="At work today" /><Kpi n={leave.reduce((a, l) => a + l.days, 0)} label="Leave days this month" /><Kpi n={`${ot.reduce((a, o) => a + o.hours, 0).toLocaleString("en-US")} h`} label="OT this month" /><Kpi n={`$${Math.round(t.gross).toLocaleString("en-US")}`} label="Payroll this month" /></div>
      <div className="hrd-cols even">
        <div className="hrd-panel"><h2>Employees by department</h2><Bars rows={by((k) => staff.filter((p) => p.dept === k).length)} /></div>
        <div className="hrd-panel"><h2>Payroll by department</h2><Bars rows={by((k) => Math.round(lines.filter((l) => l.dept === k).reduce((a, l) => a + l.gross, 0))).map(([k, n]) => [k, n, `$${n.toLocaleString("en-US")}`])} /></div>
        <div className="hrd-panel" style={{ margin: 0 }}><h2>Leave days this month</h2>{leave.length ? <Bars rows={by((k) => leave.filter((l) => person(s, l.emp).dept === k).reduce((a, l) => a + l.days, 0))} unit=" d" /> : <Empty>No leave this month.</Empty>}</div>
        <div className="hrd-panel" style={{ margin: 0 }}><h2>OT cost this month</h2>{ot.length ? <Bars rows={by((k) => ot.filter((o) => person(s, o.emp).dept === k).reduce((a, o) => a + otPay(s, o), 0)).map(([k, n]) => [k, n, usd(n)])} /> : <Empty>No OT this month.</Empty>}</div>
      </div>
    </Screen>
  );
}

function ActivityHub() {
  const s = useHr();
  const navigate = useNavigate();
  const by = s.settings.approver.temp;
  const w = pending(s);
  const todo = Object.keys(w).filter((k) => w[k] > 0 && k !== "activity-hub").map((k) => ({ id: k, n: w[k], c: CARDS[k] }));
  const temp = s.temp.filter((r) => r.status === "Pending");
  const set = (r, status, note) => change((d) => { Object.assign(d.temp.find((q) => q.id === r.id), { status, by, note }); }, by, `${status.toLowerCase()} ${r.count} temporary workers for ${r.dept}`, "activity-hub");
  return (
    <Screen id="activity-hub" sub="What waits for HR, and what happened" right={<AsHr who={by} />}>
      <div className="hrd-cols even">
        <div>
          <div className="hrd-panel"><h2>Temporary worker requests</h2><Table empty="No requests are waiting." rows={temp} cols={[["Department", (r) => <><b>{r.dept}, {r.count} workers</b><br /><span className="hrd-dim">{fmt(r.from)} to {fmt(r.to)}, {r.reason}</span></>], ["", (r) => <Decide onYes={() => { set(r, "Approved"); toast(`Approved: ${r.count} temporary workers for ${r.dept}.`); }} onNo={(note) => { set(r, "Rejected", note); toast("Rejected."); }} />]]} /></div>
          <div className="hrd-panel"><h2>Waiting in other cards</h2>{todo.length ? <div style={{ display: "grid", gap: 9 }}>{todo.map(({ id, n, c }) => <button key={id} type="button" className="hrd-btn" style={{ justifyContent: "space-between", "--c": c.color }} onClick={() => navigate(c.to)}><span>{c.title}</span><b style={{ color: c.color }}>{n}</b></button>)}</div> : <Empty>Nothing is waiting.</Empty>}</div>
        </div>
        <div className="hrd-panel"><h2>What happened</h2><Table rows={s.log.slice(0, 16).map((l, i) => ({ ...l, id: i }))} cols={[["When", (r) => <span className="hrd-dim">{r.day === today() ? "" : `${fmtDay(r.day)} `}{r.at}</span>], ["", (r) => <span><b>{r.who}</b> {r.text}</span>]]} /></div>
      </div>
    </Screen>
  );
}

const KINDS = [["leave", "Leave", "leave-management"], ["ot", "OT", "ot-management"], ["missing", "Missing attendance", "attendance-review"], ["resign", "Resignation", "resign-requests"], ["payroll", "Payroll", "payroll-approval"], ["temp", "Temporary workers", "activity-hub"]];
function Approvals() {
  const s = useHr();
  const who = active(s).filter((p) => p.dept === "HR" || /Manager/.test(p.pos));
  return (
    <Screen id="approval-settings" sub="Who approves what" right={<AsHr />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Approver</h2><Table rows={KINDS.map(([id, t, card]) => ({ id, t, card }))} cols={[["Request", (r) => <b>{r.t}</b>], ["Card", (r) => <span className="hrd-dim">{CARDS[r.card].title}</span>], ["Approved by", (r) => <select aria-label={`Approver for ${r.t}`} value={s.settings.approver[r.id]} onChange={(e) => { const v = e.target.value; change((d) => { d.settings.approver[r.id] = v; }, HR, `made ${v} the approver for ${r.t.toLowerCase()}`, "approval-settings"); toast(`${v} approves ${r.t.toLowerCase()} now.`, r.card); }}>{who.map((p) => <option key={p.id}>{p.name}</option>)}</select>]]} /></div>
        <div className="hrd-panel"><h2>Rules</h2><Tick on={s.settings.camFirst} onChange={() => change((d) => { d.settings.camFirst = !d.settings.camFirst; }, HR, "changed the AI Cam rule", "approval-settings")}>Check AI Cam before a missing scan can be approved</Tick><p className="hrd-dim">A rejection always needs a reason, and the employee reads it. Payslips open only after the payroll is approved.</p></div>
      </div>
    </Screen>
  );
}

function Structure() {
  const s = useHr();
  const [dept, setDept] = useState("Sewing");
  const boss = s.people.find((p) => !p.leader);
  const list = active(s).filter((p) => p.dept === dept && p.id !== boss.id);
  const chief = (k) => { const l = active(s).filter((p) => p.dept === k && p.id !== boss.id); return l.find((p) => /Manager/.test(p.pos)) || l.find((p) => /Supervisor/.test(p.pos)) || l.find((p) => /Leader/.test(p.pos)) || l[0]; };
  return (
    <Screen id="structure-management" sub="Departments and who leads them" right={<AsHr />}>
      <div className="hrd-panel" style={{ textAlign: "center" }}>
        <div style={{ display: "inline-block", border: "1.5px solid var(--c)", borderRadius: 14, padding: "10px 22px" }}><Who p={boss} size={54} /></div>
        <div style={{ width: 2, height: 20, background: "var(--c)", margin: "0 auto" }} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, borderTop: "2px solid var(--c)", paddingTop: 14 }}>
          {DEPTS.map((k) => { const c = chief(k); return <button key={k} type="button" aria-pressed={k === dept} className={`hrd-btn${k === dept ? " main" : ""}`} style={{ flexDirection: "column", gap: 2, padding: "12px 8px", whiteSpace: "normal" }} onClick={() => setDept(k)}><b style={{ fontSize: 19 }}>{k}</b><span style={{ fontWeight: 500, fontSize: 15 }}>{c ? c.name : "—"}</span><span style={{ fontWeight: 500, fontSize: 15 }}>{people(active(s).filter((p) => p.dept === k).length)}</span></button>; })}
        </div>
      </div>
      <div className="hrd-panel"><h2>{dept}</h2><Table key={dept} empty="No one in this department." rows={list} find={byPerson(s)} cols={[["Employee", (r) => <Who p={r} />], ["Reports to", (r) => (r.leader ? person(s, r.leader).name : "—")], ["Department", (r) => <select aria-label={`Department of ${r.name}`} value={r.dept} onChange={(e) => { const v = e.target.value; const l = chief(v); change((d) => { const p = d.people.find((q) => q.id === r.id); p.dept = v; p.line = v === "Sewing" ? "Line-1" : ""; p.leader = l && l.id !== r.id ? l.id : boss.id; }, HR, `moved ${r.name} from ${r.dept} to ${v}`, "structure-management"); toast(`${r.name} moved to ${v}.`); }}>{DEPTS.map((k) => <option key={k}>{k}</option>)}</select>]]} /></div>
    </Screen>
  );
}

function Settings() {
  const s = useHr();
  const navigate = useNavigate();
  const set = (k, v) => change((d) => { d.settings[k] = v; });
  return (
    <Screen id="yhr-settings" sub="Rules for the whole demo" right={<AsHr />}>
      <div className="hrd-cols even">
        <div className="hrd-panel"><h2>Factory</h2><div className="hrd-form">
          <Field wide label="Company name"><input value={s.settings.company} onChange={(e) => set("company", e.target.value)} /></Field>
          <Field label="Pay day (of next month)"><input type="number" min="1" max="28" value={s.settings.payDay} onChange={(e) => set("payDay", Number(e.target.value))} /></Field>
          <Field label="Exchange rate (KHR for 1 USD)"><input type="number" min="3000" max="6000" value={s.settings.rate} onChange={(e) => { const v = Number(e.target.value); if (v > 0) set("rate", v); }} /></Field>
          <Field label="OT, most hours on a working day"><input type="number" min="1" max="2" value={s.settings.otCap} onChange={(e) => set("otCap", Math.min(2, Math.max(1, Number(e.target.value))))} /></Field>
        </div><p className="hrd-dim" style={{ marginBottom: 0 }}>Changes are saved at once and used on the payslip and in OT Request.</p></div>
        <div className="hrd-panel"><h2>Shifts</h2><table><tbody>{Object.keys(SHIFTS).map((k) => <tr key={k}><td><b>{k}</b></td><td>{SHIFTS[k].join(" – ")}</td><td className="hrd-num hrd-dim">{people(active(s).filter((p) => p.shift === k).length)}</td></tr>)}</tbody></table>
          <h2 style={{ marginTop: 20 }}>Starting pay</h2><Table limit={8} rows={Object.entries(POSITIONS).map(([k, v]) => ({ id: k, name: k, pay: v[1], n: v[2] }))} find={(r) => r.name} cols={[["Position", (r) => <b>{r.name}</b>], ["People", (r) => r.n, 1], ["Basic", (r) => usd(r.pay), 1]]} />
          <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn" onClick={() => navigate("/dashboard/hr-settings")}>All HR settings</button></div></div>
      </div>
    </Screen>
  );
}

export const SETUP = { "training-management": Training, "employee-center": EmployeeCenter, "id-card-hub": IdCards, "face-id-center": FaceId, "performance-evaluation": PerfEval, "employee-warning": Warnings, "working-schedule": Schedule, "public-holiday": Holidays, report: Report, "activity-hub": ActivityHub, "approval-settings": Approvals, "structure-management": Structure, "yhr-settings": Settings };
