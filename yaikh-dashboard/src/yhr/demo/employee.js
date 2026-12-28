/* HR demo, "Employee services": what the employee does on the phone or the kiosk. */
import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Printer, ScanFace, Send } from "lucide-react";
import { Screen, MePicker, useMe, byPerson, Who, Chip, Kpi, Field, Table, Modal, Empty, Face, FaceArt, Bars, toast, fmt } from "./kit";
import {
  change, newId, today, clock, addDays, fmtDay, ymOf, ymAdd, ymLabel, lastDay, usd, LEAVE_TYPES, leaveName, SHIFTS, DEPTS,
  person, active, alOf, dayState, scanOf, lastWorkDays, workDays, isWork, holidayOn, onLeave, otRate, otPay, payOf, noticeOf,
} from "./store";

const first = (n) => n.split(" ").slice(-1)[0];
export const Steps = ({ items, at }) => <ol className="hrd-steps">{items.map((t, i) => <li key={t} className={i < at ? "done" : i === at ? "now" : ""}>{i + 1}. {t}</li>)}</ol>;

function MyTeam() {
  const [s, me] = useMe();
  const lead = s.people.some((p) => p.leader === me.id);
  const team = active(s).filter((p) => p.id !== me.id && (lead ? p.leader === me.id : p.leader && p.leader === me.leader));
  const d = today();
  const rows = team.map((p) => ({ ...p, st: dayState(s, p, d) }));
  const boss = me.leader && person(s, me.leader);
  return (
    <Screen id="my-team" sub={lead ? "The people who report to you" : "The people who work with you"} right={<MePicker />}>
      <div className="hrd-kpis"><Kpi n={rows.length} label="Colleagues" /><Kpi n={rows.filter((r) => r.st === "Present" || r.st === "Late").length} label="At work today" /><Kpi n={rows.filter((r) => r.st === "On leave").length} label="On leave today" /></div>
      <div className="hrd-cols side">
        <div className="hrd-panel"><h2>My leader</h2>{boss ? <Who p={boss} size={64} /> : <Empty>No leader above.</Empty>}<p className="hrd-dim" style={{ marginBottom: 0 }}>Leave and OT requests go straight to HR.</p></div>
        <div className="hrd-panel"><h2>Today, {fmtDay(d)}</h2>
          <Table empty="No one reports to the same leader." rows={rows} find={byPerson(s)} cols={[["Name", (r) => <Who p={r} />], ["Shift", (r) => SHIFTS[r.shift].join(" – ")], ["In", (r) => (scanOf(s, r.id, d) || {}).in || "—"], ["Today", (r) => <Chip>{r.st}</Chip>]]} />
        </div>
      </div>
    </Screen>
  );
}

function DailyPresence() {
  const [s, me] = useMe();
  const [go, setGo] = useState(false);
  const [ask, setAsk] = useState(null);
  const d = today();
  const x = scanOf(s, me.id, d) || {};
  useEffect(() => {
    if (!go) return undefined;
    const t = setTimeout(() => {
      setGo(false);
      const at = clock();
      const kind = change((n) => { const k = `${me.id}|${d}`; const r = n.scans[k] || { in: "", out: "" }; const w = r.in ? "out" : "in"; r[w] = at; r.live = true; n.scans[k] = r; return w; }, me.name, `scanned ${x.in ? "out" : "in"} at ${at}`, "attendance-hub");
      toast(`Time ${kind} recorded: ${at}`, "attendance-hub");
    }, 1900);
    return () => clearTimeout(t);
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  const days = lastWorkDays(s, 8).map((k) => ({ id: k, st: dayState(s, me, k), ...(scanOf(s, me.id, k) || {}), req: s.missing.find((m) => m.emp === me.id && m.date === k) }));
  const open = (r) => setAsk({ date: r.id, which: r.in ? "out" : "in", time: SHIFTS[me.shift][r.in ? 1 : 0], reason: "" });
  const send = () => {
    change((n) => { n.missing.unshift({ id: newId(n, "MISS"), emp: me.id, ...ask, reason: ask.reason.trim(), status: "Pending", cam: false, at: `${d} ${clock()}` }); }, me.name, `asked to correct a missing scan (${fmtDay(ask.date)})`, "attendance-review");
    setAsk(null);
    toast("Request sent to HR. HR checks the camera first.", "ai-cam");
  };
  return (
    <Screen id="daily-presence" sub="Scan your face, the time is recorded" right={<MePicker />}>
      <div className="hrd-cols two">
        <div className="hrd-panel" style={{ textAlign: "center" }}>
          <div className={`hrd-scan${go ? " go" : ""}`}><svg width="220" height="220" viewBox="0 0 100 100" aria-hidden="true"><FaceArt name={me.name} sex={me.sex} /></svg></div>
          <b style={{ fontSize: 22 }}>{me.name}</b><div className="hrd-dim">{me.id} · shift {SHIFTS[me.shift].join(" – ")}</div>
          <div className="hrd-row" style={{ justifyContent: "center", gap: 34, margin: "14px 0" }}><div><span className="hrd-dim">In</span><br /><b style={{ fontSize: 30 }}>{x.in || "--:--"}</b></div><div><span className="hrd-dim">Out</span><br /><b style={{ fontSize: 30 }}>{x.out || "--:--"}</b></div></div>
          {me.face
            ? <button type="button" className="hrd-btn main" style={{ fontSize: 20, minWidth: 230 }} disabled={go} onClick={() => setGo(true)}><ScanFace size={24} /> {go ? "Scanning…" : x.in ? "Scan out" : "Scan in"}</button>
            : <p className="hrd-note">Your face is not registered yet. HR does it in Face ID Center.</p>}
        </div>
        <div className="hrd-panel"><h2>My last days</h2>
          <Table rows={days} cols={[
            ["Day", (r) => <b>{r.id === d ? "Today" : fmtDay(r.id)}</b>], ["In", (r) => r.in || "—"], ["Out", (r) => r.out || "—"], ["Status", (r) => <Chip>{r.st}</Chip>],
            ["", (r) => (r.req ? <span className="hrd-row">Request: <Chip>{r.req.status}</Chip></span> : (r.st === "Missing scan" || r.st === "Absent") && <button type="button" className="hrd-btn sm" onClick={() => open(r)}>Request missing attendance</button>)],
          ]} />
        </div>
      </div>
      {ask && (
        <Modal title="Request missing attendance" onClose={() => setAsk(null)}>
          <div className="hrd-form">
            <Field label="Day"><input readOnly value={fmtDay(ask.date)} /></Field>
            <Field label="Which scan is missing"><select value={ask.which} onChange={(e) => setAsk({ ...ask, which: e.target.value })}><option value="in">Time in</option><option value="out">Time out</option></select></Field>
            <Field label="Real time"><input type="time" value={ask.time} onChange={(e) => setAsk({ ...ask, time: e.target.value })} /></Field>
            <Field wide label="Reason"><textarea autoFocus placeholder="For example: I forgot to scan when I left" value={ask.reason} onChange={(e) => setAsk({ ...ask, reason: e.target.value })} /></Field>
          </div>
          <div className="hrd-row end" style={{ marginTop: 16 }}><button type="button" className="hrd-btn" onClick={() => setAsk(null)}>Cancel</button><button type="button" className="hrd-btn main" disabled={!ask.reason.trim() || !ask.time} onClick={send}><Send size={18} /> Send to HR</button></div>
        </Modal>
      )}
    </Screen>
  );
}

function WorkingCalendar() {
  const [s, me] = useMe();
  const [ym, setYm] = useState(ymOf(today()));
  const pad = (new Date(`${ym}-01T00:00:00Z`).getUTCDay() + 6) % 7;
  const days = Array.from({ length: lastDay(ym) }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
  const tag = (bg, fg, t) => <em style={{ background: bg, color: fg }}>{t}</em>;
  return (
    <Screen id="working-calendar" sub={`Shift ${SHIFTS[me.shift].join(" – ")}, Monday to Saturday`} right={<MePicker />}>
      <div className="hrd-panel">
        <div className="hrd-row between" style={{ marginBottom: 12 }}>
          <div className="hrd-row"><button type="button" className="hrd-btn sm" aria-label="Month before" onClick={() => setYm(ymAdd(ym, -1))}><ChevronLeft size={20} /></button><b style={{ fontSize: 22, minWidth: 120, textAlign: "center" }}>{ymLabel(ym)}</b><button type="button" className="hrd-btn sm" aria-label="Next month" onClick={() => setYm(ymAdd(ym, 1))}><ChevronRight size={20} /></button></div>
          <div className="hrd-row hrd-dim"><b style={{ color: "#fff" }}>{days.filter((d) => isWork(s, d)).length}</b> working days</div>
        </div>
        <div className="hrd-cal">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="h">{d}</div>)}
          {Array.from({ length: pad }, (_, i) => <div key={`p${i}`} style={{ border: 0, background: "none" }} />)}
          {days.map((d) => {
            const h = holidayOn(s, d), l = onLeave(s, me.id, d), w = s.leave.find((q) => q.emp === me.id && q.status === "Pending" && q.from <= d && q.to >= d), o = s.ot.find((q) => q.emp === me.id && q.date === d && q.status !== "Rejected");
            return (
              <div key={d} className={`${isWork(s, d) ? "" : "off"}${d === today() ? " now" : ""}`} style={h ? { opacity: 1, borderColor: "#ff7fb2" } : undefined}>
                <b>{Number(d.slice(8))}</b>
                {h && tag("#ff7fb2", "#35091c", h.name)}{isWork(s, d) && l && tag("#74dd5c", "#0c2606", leaveName(l.type))}{isWork(s, d) && w && tag("#ffd479", "#33260a", "Leave asked")}{o && tag("#ffbf3f", "#33260a", `OT ${o.hours} h`)}
              </div>
            );
          })}
        </div>
      </div>
    </Screen>
  );
}

function ApplyLeave() {
  const [s, me] = useMe();
  let d1 = addDays(today(), 1);
  while (!isWork(s, d1)) d1 = addDays(d1, 1); // first working day from tomorrow
  const [f, setF] = useState({ type: "annual", from: d1, to: d1, reason: "" });
  const al = alOf(s, me.id);
  const days = f.from && f.to >= f.from ? workDays(s, f.from, f.to) : 0;
  const clash = s.leave.find((l) => l.emp === me.id && l.status !== "Rejected" && l.from <= f.to && l.to >= f.from);
  const err = !f.from || !f.to ? "Choose the dates." : f.to < f.from ? "The last day is before the first day." : !days ? "These days are Sundays or public holidays, no leave is needed." : clash ? `You already have leave from ${fmt(clash.from)}.` : f.type === "annual" && days > al.left - al.pending ? `Only ${al.left - al.pending} days of annual leave are free.` : f.type === "special" && days > 7 ? "Special leave is up to 7 days." : f.type === "maternity" && (Date.parse(f.to) - Date.parse(f.from)) / 864e5 > 89 ? "Maternity leave is 90 days." : "";
  const send = () => {
    change((n) => { n.leave.unshift({ id: newId(n, "LV"), emp: me.id, ...f, reason: f.reason.trim(), days, status: "Pending", at: today() }); }, me.name, `asked for ${days} day${days > 1 ? "s" : ""} of ${leaveName(f.type).toLowerCase()}`, "leave-management");
    setF({ ...f, reason: "" });
    toast("Leave request sent to HR.", "leave-management");
  };
  return (
    <Screen id="apply-leave" sub="Ask for leave, HR approves or rejects" right={<MePicker />}>
      <div className="hrd-kpis"><Kpi n={al.left} label="Annual leave left (days)" /><Kpi n={al.used} label="Used this year" /><Kpi n={al.pending} label="Waiting for HR" /></div>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>New request</h2>
          <div className="hrd-form">
            <Field wide label="Type of leave"><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{LEAVE_TYPES.filter(([k]) => k !== "maternity" || me.sex === "F").map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
            <Field label="First day"><input type="date" value={f.from} min={today()} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} /></Field>
            <Field label="Last day"><input type="date" value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
            <Field wide label="Reason"><textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
          <p className={`hrd-note${err ? " err" : ""}`}>{err || `${days} working day${days > 1 ? "s" : ""}. ${f.type === "annual" ? `Balance after approval: ${al.left - days} days.` : f.type === "unpaid" ? "These days are not paid." : "The annual leave balance does not change."}`}</p>
          <div className="hrd-row end"><button type="button" className="hrd-btn main" disabled={!!err || !f.reason.trim()} onClick={send}><Send size={18} /> Send to HR</button></div>
        </div>
        <div className="hrd-panel"><h2>My requests</h2><LeaveList rows={s.leave.filter((l) => l.emp === me.id)} waits={s.settings.approver.leave} /></div>
      </div>
    </Screen>
  );
}
const LeaveList = ({ rows, waits }) => <Table empty="No leave requests yet." rows={rows} cols={[["Dates", (r) => <b>{fmt(r.from)}{r.to !== r.from ? ` to ${fmt(r.to)}` : ""}</b>], ["Type", (r) => leaveName(r.type)], ["Days", (r) => r.days, 1], ["Status", (r) => <div><Chip>{r.status}</Chip><div className="hrd-dim" style={{ fontSize: 15 }}>{r.status === "Pending" ? `with ${waits}` : `by ${r.by}${r.note ? `: ${r.note}` : ""}`}</div></div>]]} />;

function LeaveBehavior() {
  const [s, me] = useMe();
  const al = alOf(s, me.id);
  const mine = s.leave.filter((l) => l.emp === me.id && l.status === "Approved");
  const team = active(s).filter((p) => p.dept === me.dept);
  const y = today().slice(0, 4);
  return (
    <Screen id="leave-behavior" sub={`Annual leave (AL) in ${y}`} right={<MePicker />}>
      <div className="hrd-kpis"><Kpi n={al.entitled} label="Days for this year" /><Kpi n={al.used} label="Used" /><Kpi n={al.pending} label="Waiting for HR" /><Kpi n={al.left} label="Left" /></div>
      <div className="hrd-cols even">
        <div className="hrd-panel"><h2>My annual leave</h2>
          <Bars rows={[["Used", al.used], ["Waiting", al.pending], ["Free", Math.max(0, al.left - al.pending)]]} unit=" d" />
          <p className="hrd-dim" style={{ marginBottom: 0 }}>1.5 days for each month of work, 18 days a year, plus 1 day for every 3 years (Art. 166–167).</p>
        </div>
        <div className="hrd-panel"><h2>AL used, my department</h2><Bars rows={team.map((p) => [p.id === me.id ? "Me" : p.name, p.al.used]).sort((a, b) => b[1] - a[1]).slice(0, 7)} unit=" d" /></div>
      </div>
      <div className="hrd-panel" style={{ marginTop: 18 }}><h2>Leave taken, from my requests</h2><LeaveList rows={mine} waits="" /></div>
    </Screen>
  );
}

function OtRequest() {
  const [s, me] = useMe();
  const [f, setF] = useState({ date: today(), hours: 2, reason: "" });
  const cap = isWork(s, f.date) ? s.settings.otCap : 8;
  const same = s.ot.find((o) => o.emp === me.id && o.date === f.date && o.status !== "Rejected");
  const mine = s.ot.filter((o) => o.emp === me.id);
  const ym = ymOf(today());
  const h = mine.filter((o) => ymOf(o.date) === ym && o.status === "Approved").reduce((a, o) => a + o.hours, 0);
  const err = !f.date ? "Choose the day." : same ? "You already asked for OT on this day." : !(f.hours > 0) || f.hours > cap ? `At most ${cap} hours on this day.` : "";
  const send = () => {
    change((n) => { n.ot.unshift({ id: newId(n, "OT"), emp: me.id, date: f.date, hours: Number(f.hours), reason: f.reason.trim(), status: "Pending", at: today() }); }, me.name, `asked for ${f.hours} h OT on ${fmtDay(f.date)}`, "ot-management");
    setF({ ...f, reason: "" });
    toast("OT request sent to HR.", "ot-management");
  };
  return (
    <Screen id="ot-request" sub="Overtime is voluntary" right={<MePicker />}>
      <div className="hrd-kpis"><Kpi n={`${h} h`} label={`OT approved in ${ymLabel(ym)}`} /><Kpi n={usd(mine.filter((o) => ymOf(o.date) === ym && o.status === "Approved").reduce((a, o) => a + otPay(s, o), 0))} label="OT pay this month" /></div>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>New request</h2>
          <div className="hrd-form">
            <Field label="Day"><input type="date" value={f.date} min={today()} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Hours"><input type="number" min="0.5" max={cap} step="0.5" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
            <Field wide label="Reason"><textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
          <p className={`hrd-note${err ? " err" : ""}`}>{err || `Paid at ${otRate(s, f.date) * 100}%: ${usd(otPay(s, { emp: me.id, date: f.date, hours: Number(f.hours) }))}`}</p>
          <div className="hrd-row end"><button type="button" className="hrd-btn main" disabled={!!err || !f.reason.trim()} onClick={send}><Send size={18} /> Send to HR</button></div>
        </div>
        <div className="hrd-panel"><h2>My OT</h2><Table empty="No OT requests yet." rows={mine} cols={[["Day", (r) => <b>{fmtDay(r.date)}</b>], ["Hours", (r) => r.hours, 1], ["Pay", (r) => usd(otPay(s, r)), 1], ["Status", (r) => <div><Chip>{r.status}</Chip>{r.note && <div className="hrd-dim" style={{ fontSize: 15 }}>{r.note}</div>}</div>]]} /></div>
      </div>
    </Screen>
  );
}

export function PaySlip({ s, p, ym, line }) {
  const x = line || payOf(s, p, ym);
  const plus = [["Basic salary", x.basic], [`OT 150% (${x.ot150_h} h)`, x.ot150], [`OT 200%, Sunday and holiday (${x.ot_sun_h + x.ot_hol_h} h)`, x.ot_sun + x.ot_hol], ["Attendance bonus", x.att_bonus], ["Seniority", x.seniority], ["Transport and housing", x.transport], ["Meals", x.meal], ["Rice", x.rice], ["Position and skill allowance", x.other_allow], ...x.entries.filter((e) => e.kind === "benefit").map((e) => [e.name, Number(e.amount)])].filter((r) => r[1]);
  const minus = [[`Unpaid leave (${x.absent_days} days)`, x.absence_ded], ["NSSF pension 2%", x.nssf_emp], ["Tax on salary", x.tos], ...x.entries.filter((e) => e.kind === "deduction").map((e) => [e.name, Number(e.amount)]), ["Already paid on the 25th", x.advance]].filter((r) => r[1]);
  const Rows = ({ list }) => list.map(([k, v], i) => <tr key={k + i}><td>{k}</td><td className="hrd-num">{usd(v)}</td></tr>);
  return (
    <div className="hrd-paper">
      <div className="hrd-row between"><div><h3>{s.settings.company}</h3><div className="hrd-dim">Payslip, {ymLabel(ym)} · sample</div></div><Face name={p.name} sex={p.sex} size={58} /></div>
      <div className="hrd-row between" style={{ margin: "12px 0" }}><div><b>{p.name}</b><div className="hrd-dim">{p.id} · {p.pos} · {p.dept}</div></div><div style={{ textAlign: "right" }}><span className="hrd-dim">Paid on day {s.settings.payDay} of next month</span></div></div>
      <div className="hrd-cols even">
        <table><tbody><Rows list={plus} /><tr className="sum"><td>Total earned</td><td className="hrd-num">{usd(x.gross)}</td></tr></tbody></table>
        <table><tbody><Rows list={minus} /><tr className="sum"><td>Total taken off</td><td className="hrd-num">{usd(x.total_ded + x.advance)}</td></tr></tbody></table>
      </div>
      <div className="hrd-row between" style={{ marginTop: 16, padding: "12px 16px", borderRadius: 12, background: "#e8f7ee" }}><b style={{ fontSize: 20 }}>To receive</b><b style={{ fontSize: 28 }}>{usd(x.net)} <span className="hrd-dim" style={{ fontSize: 17 }}>៛ {x.net_khr.toLocaleString("en-US")}</span></b></div>
    </div>
  );
}

function SmartPayslip() {
  const [s, me] = useMe();
  const cur = ymOf(today());
  const months = [cur, ymAdd(cur, -1)].filter((m) => ymOf(me.hire) <= m);
  const okay = (m) => (s.payroll[m] || {}).status === "Approved";
  const [ym, setYm] = useState(okay(cur) ? cur : months[1] || cur);
  const line = ((s.payroll[ym] || {}).lines || []).find((l) => l.id === me.id);
  return (
    <Screen id="smart-payslip" sub="Your payslip, as soon as payroll is approved" right={<MePicker />}>
      <div className="hrd-cols side">
        <div className="hrd-panel"><h2>Months</h2><div style={{ display: "grid", gap: 10 }}>{months.map((m) => <button key={m} type="button" className="hrd-btn" style={{ justifyContent: "space-between", borderColor: m === ym ? "var(--c)" : undefined }} onClick={() => setYm(m)}><span>{ymLabel(m)}</span>{okay(m) ? <Chip tone="good">Ready</Chip> : <Chip tone="wait">Not yet</Chip>}</button>)}</div></div>
        <div>
          {okay(ym) && (line || !(s.payroll[ym] || {}).lines)
            ? <><PaySlip s={s} p={me} ym={ym} line={line} /><div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn" onClick={() => window.print()}><Printer size={18} /> Print</button></div></>
            : <div className="hrd-panel"><h2>{ymLabel(ym)}</h2><p>The payslip opens here after HR calculates the payroll and it is approved.</p><p className="hrd-dim">Status now: {okay(ym) ? "approved, but you are not in this payroll" : (s.payroll[ym] || {}).status === "Calculated" ? `calculated, waiting for ${s.settings.approver.payroll}` : "HR has not calculated it yet"}.</p></div>}
        </div>
      </div>
    </Screen>
  );
}

function TempWorkerRequest() {
  const [s, me] = useMe();
  const [f, setF] = useState({ dept: me.dept, count: 5, from: addDays(today(), 2), to: addDays(today(), 8), reason: "" });
  const bad = !(f.count > 0) || !f.from || f.to < f.from;
  const send = () => {
    change((n) => { n.temp.unshift({ id: newId(n, "TW"), emp: me.id, ...f, count: Number(f.count), reason: f.reason.trim(), status: "Pending", at: today() }); }, me.name, `asked for ${f.count} temporary workers for ${f.dept}`, "activity-hub");
    setF({ ...f, reason: "" });
    toast("Request sent to HR.", "activity-hub");
  };
  return (
    <Screen id="temp-worker-request" sub="Ask HR for extra hands for a few days" right={<MePicker />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>New request</h2>
          <div className="hrd-form">
            <Field label="Department"><select value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value })}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select></Field>
            <Field label="How many workers"><input type="number" min="1" value={f.count} onChange={(e) => setF({ ...f, count: e.target.value })} /></Field>
            <Field label="From"><input type="date" value={f.from} min={today()} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
            <Field label="Until"><input type="date" value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
            <Field wide label="Reason"><textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
          {f.to < f.from && <p className="hrd-note err">The last day is before the first day.</p>}
          <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn main" disabled={bad || !f.reason.trim()} onClick={send}><Send size={18} /> Send to HR</button></div>
        </div>
        <div className="hrd-panel"><h2>All requests</h2><Table empty="No requests yet." rows={s.temp} cols={[["Department", (r) => <b>{r.dept}</b>], ["Workers", (r) => r.count, 1], ["Dates", (r) => `${fmt(r.from)} to ${fmt(r.to)}`], ["Asked by", (r) => person(s, r.emp).name], ["Status", (r) => <Chip>{r.status}</Chip>]]} /></div>
      </div>
    </Screen>
  );
}

const WHY = ["Better job", "Family reason", "Health", "Moving to another province", "Study", "Other"];
function RequestResign() {
  const [s, me] = useMe();
  const rule = noticeOf(me);
  const soonest = addDays(today(), rule.days);
  const [f, setF] = useState({ reason: "", note: "", last: soonest });
  useEffect(() => setF({ reason: "", note: "", last: soonest }), [me.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = s.resign.find((r) => r.emp === me.id && r.status !== "Rejected");
  const old = s.resign.filter((r) => r.emp === me.id && r.status === "Rejected");
  const send = () => {
    change((n) => { n.resign.unshift({ id: newId(n, "RS"), emp: me.id, ...f, note: f.note.trim(), notice: rule.days, status: "Pending", at: today(), checks: {} }); }, me.name, "asked to resign", "resign-requests");
    toast("Resignation sent to HR.", "resign-requests");
  };
  return (
    <Screen id="request-resign" sub="HR reviews your request and answers here" right={<MePicker />}>
      <div className="hrd-cols two">
        <div className="hrd-panel">
          {mine ? (
            <><h2>My resignation <Chip>{mine.status}</Chip></h2>
              <Steps items={["Sent", "HR review", "Approved"]} at={{ Pending: 1, "In review": 1, Approved: 3 }[mine.status]} />
              <p>Last working day: <b>{fmt(mine.last)}</b><br />Reason: {mine.reason}{mine.note ? `, ${mine.note}` : ""}</p>
              <p className="hrd-dim">{mine.status === "Approved" ? `Approved by ${mine.by}. Please give back your ID card on the last day; the final pay follows.` : `With ${s.settings.approver.resign} now.`}</p></>
          ) : (
            <><h2>New request</h2>
              <div className="hrd-form">
                <Field label="Reason"><select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}><option value="">Choose</option>{WHY.map((w) => <option key={w}>{w}</option>)}</select></Field>
                <Field label="Last working day"><input type="date" value={f.last} min={today()} onChange={(e) => setF({ ...f, last: e.target.value })} /></Field>
                <Field wide label="Note to HR (optional)"><textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
              </div>
              <p className={`hrd-note${f.last < soonest ? " err" : ""}`}>{rule.law}. {f.last < soonest ? `Notice would end on ${fmt(soonest)}; HR decides if you may leave earlier.` : `Notice ends on ${fmt(soonest)}.`}</p>
              <div className="hrd-row end"><button type="button" className="hrd-btn main" disabled={!f.reason || !f.last} onClick={send}><Send size={18} /> Send to HR</button></div></>
          )}
          {!mine && old.map((r) => <p key={r.id} className="hrd-dim">Request of {fmt(r.at)} was rejected: {r.note2}</p>)}
        </div>
        <div className="hrd-panel"><h2>About {first(me.name)}</h2><Who p={me} size={64} /><p>Working here since <b>{fmt(me.hire)}</b><br />Contract: <b>{me.contract}</b><br />Annual leave left: <b>{alOf(s, me.id).left} days</b></p></div>
      </div>
    </Screen>
  );
}

export const EMPLOYEE = { "my-team": MyTeam, "daily-presence": DailyPresence, "working-calendar": WorkingCalendar, "apply-leave": ApplyLeave, "leave-behavior": LeaveBehavior, "ot-request": OtRequest, "smart-payslip": SmartPayslip, "temp-worker-request": TempWorkerRequest, "request-resign": RequestResign };
