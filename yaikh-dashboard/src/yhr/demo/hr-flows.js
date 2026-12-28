/* HR demo, Admin (HR): recruitment, contracts, attendance, leave, OT and resignation. */
import React, { useState } from "react";
import { Check, Upload, UserPlus, PenLine, Cctv, X } from "lucide-react";
import { Screen, AsHr, Who, Chip, Kpi, Field, Table, Modal, Empty, Decide, CamArt, byPerson, matchOf, toast, fmt } from "./kit";
import { Steps } from "./employee";
import {
  useHr, change, newId, today, clock, addDays, fmtDay, usd, HR, person, active, alOf, leaveName, dayState, scanOf, DEPTS, POSITIONS, startPay, nextNo, isWork,
  otRate, otPay, ymOf, ymLabel, lastWorkDays, tenure,
} from "./store";

/* ── Recruitment ─────────────────────────────────────────────────────────────────────────────── */
const STAGE = { Applied: 0, "Profile ready": 2, Passed: 3, Hired: 4, "Talent pool": 2, "Not passed": 2 };
const posList = (now) => [...new Set([now, ...Object.keys(POSITIONS)])].filter(Boolean); // an applicant may ask for a title nobody has yet
function FileBox({ label, value, sample, accept, onFile }) {
  return (
    <div className="hrd-note" style={{ textAlign: "center", borderStyle: "dashed" }}>
      <b>{label}</b>
      <div className="hrd-dim" style={{ margin: "6px 0 10px", overflowWrap: "anywhere" }}>{value ? <span style={{ color: "#9df0c1" }}><Check size={18} style={{ display: "inline" }} /> {value}</span> : "PDF or photo"}</div>
      <div className="hrd-row" style={{ justifyContent: "center" }}>
        <label className="hrd-btn sm" style={{ position: "relative", overflow: "hidden" }}><Upload size={17} /> Choose file<input type="file" accept={accept} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} onChange={(e) => { const x = e.target.files[0]; if (x) onFile(x.name); }} /></label>
        <button type="button" className="hrd-btn sm main" onClick={() => onFile(sample)}>Use sample</button>
      </div>
    </div>
  );
}
function Recruitment() {
  const s = useHr();
  const [pick, setPick] = useState(null);
  const [f, setF] = useState(null);
  const [con, setCon] = useState(null);
  const [adding, setAdding] = useState(null);
  const a = s.applicants.find((x) => x.id === pick) || s.applicants.find((x) => x.stage !== "Hired") || s.applicants[0];
  const upd = (fn, text) => change((d) => fn(d.applicants.find((x) => x.id === a.id), d), HR, text, "recruitment");
  const choose = (id) => { setPick(id); setF(null); setCon(null); };
  const docs = a.cv && a.idCard;
  const blank = { name: a.name, sex: a.sex, birth: "", idNo: "", phone: "", province: a.from, pos: a.pos, basic: startPay(a.pos) };
  const form = f || a.profile || blank;
  const set = (k) => (e) => setF({ ...form, [k]: e.target.value });
  const step = a.stage === "Applied" ? (docs ? 1 : 0) : STAGE[a.stage];
  const fill = () => setF({ ...blank, birth: "2003-08-21", phone: `012 000 ${a.id.slice(-3)}`, idNo: `SAMPLE-0${a.id.slice(-3)}` });
  const hire = () => {
    const id = change((d) => {
      const x = d.applicants.find((q) => q.id === a.id);
      const p = x.profile;
      const no = nextNo(d);
      const dept = (POSITIONS[p.pos] || ["Sewing"])[0];
      const lead = d.people.find((q) => q.dept === dept && /Leader|Supervisor|Manager/.test(q.pos)) || d.people.find((q) => q.pos === "Factory Manager");
      const same = d.people.find((q) => q.pos === p.pos) || d.people.find((q) => q.dept === dept);
      d.people.push({ id: no, name: p.name, sex: p.sex, dept, line: dept === "Sewing" ? "Line-1" : "", pos: p.pos, hire: con.start, basic: Number(con.basic), contract: con.type, al: { entitled: 0, used: 0 }, shift: same ? same.shift : "Day", leader: lead ? lead.id : "", status: "Active", face: false, card: "To print", nssf: false, allow: { att: 10, transport: 7, meal: 0, seniority: 0, rice: 5, other: 0 } });
      d.contracts.unshift({ id: newId(d, "CON"), emp: no, name: p.name, pos: p.pos, dept, type: con.type, start: con.start, end: con.type === "UDC" ? "" : addDays(con.start, con.type === "FDC" ? 729 : 89), basic: Number(con.basic), status: "To sign" });
      x.stage = "Hired"; x.emp = no;
      return no;
    }, HR, `created the contract of ${a.name}`, "contract-center");
    setCon(null);
    toast(`Contract created. ${a.name} is now ${id}.`, "contract-center");
  };
  return (
    <Screen id="recruitment" sub="From CV to contract in four steps" right={<><AsHr /><button type="button" className="hrd-btn main" onClick={() => setAdding({ name: "", sex: "F", pos: "Sewing Operator" })}><UserPlus size={19} /> New applicant</button></>}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Applicants</h2>
          <Table rows={s.applicants} find={byPerson(s)} picked={a.id} onPick={choose} cols={[["Name", (r) => <Who p={r} sub={`${r.pos} · ${r.from}`} />], ["Applied", (r) => fmt(r.at)], ["Stage", (r) => <Chip>{r.stage}</Chip>]]} />
        </div>
        <div className="hrd-panel">
          <h2><Who p={a} size={54} sub={`${a.pos} · ${a.exp}`} /></h2>
          <Steps items={["Documents", "Profile", "Interview", "Contract"]} at={step} />
          {a.interview && a.stage !== "Applied" && a.stage !== "Hired" && <p className="hrd-dim">Interview: <b>{fmtDay(a.interview)}</b></p>}
          {a.stage === "Applied" && (
            <div className="hrd-form" style={{ marginBottom: 16 }}>
              <FileBox label="CV" value={a.cv} accept=".pdf,image/*,.doc,.docx" sample={`CV_${a.name.replace(/ /g, "_")}.pdf`} onFile={(n) => upd((x) => { x.cv = n; }, `added the CV of ${a.name}`)} />
              <FileBox label="ID card" value={a.idCard} accept="image/*,.pdf" sample="ID_card_front.jpg" onFile={(n) => upd((x) => { x.idCard = n; }, `added the ID card of ${a.name}`)} />
            </div>
          )}
          {a.stage === "Applied" && !docs && <Empty>Add both documents, then fill the profile. Files stay in this browser, nothing is sent.</Empty>}
          {(a.stage !== "Applied" || docs) && !con && a.stage !== "Hired" && (
            <>
              <div className="hrd-row between" style={{ marginBottom: 10 }}><b style={{ fontSize: 19 }}>Profile</b>{a.stage === "Applied" && <button type="button" className="hrd-btn sm" onClick={fill}>Fill from sample documents</button>}</div>
              <fieldset disabled={a.stage !== "Applied"} style={{ border: 0, padding: 0, margin: 0 }}><div className="hrd-form">
                <Field label="Full name"><input value={form.name} onChange={set("name")} /></Field>
                <Field label="Sex"><select value={form.sex} onChange={set("sex")}><option value="F">Female</option><option value="M">Male</option></select></Field>
                <Field label="Date of birth"><input type="date" value={form.birth} max={addDays(today(), -365 * 18 - 5)} onChange={set("birth")} /></Field>
                <Field label="ID card number (sample)"><input value={form.idNo} onChange={set("idNo")} /></Field>
                <Field label="Phone"><input value={form.phone} onChange={set("phone")} /></Field>
                <Field label="Province"><input value={form.province} onChange={set("province")} /></Field>
                <Field label="Position"><select value={form.pos} onChange={(e) => setF({ ...form, pos: e.target.value, basic: startPay(e.target.value) })}>{posList(form.pos).map((p) => <option key={p}>{p}</option>)}</select></Field>
                <Field label="Basic salary (USD a month)"><input type="number" value={form.basic} onChange={set("basic")} /></Field>
              </div></fieldset>
              <div className="hrd-row end" style={{ marginTop: 16 }}>
                {a.stage === "Applied" && <button type="button" className="hrd-btn main" disabled={!form.name.trim() || !form.birth || !form.idNo || !form.phone} onClick={() => { upd((x) => { x.profile = { ...form, name: form.name.trim() }; x.name = form.name.trim(); x.sex = form.sex; x.pos = form.pos; x.stage = "Profile ready"; }, `saved the profile of ${form.name}`); setF(null); }}>Save profile</button>}
                {a.stage === "Profile ready" && <><button type="button" className="hrd-btn no" onClick={() => upd((x) => { x.stage = "Not passed"; }, `marked ${a.name} as not passed`)}><X size={18} /> Not passed</button><button type="button" className="hrd-btn ok" onClick={() => { upd((x) => { x.stage = "Passed"; }, `marked ${a.name} as passed`); toast(`${a.name} passed the interview. Now create the contract.`); }}><Check size={18} /> Mark as passed</button></>}
                {a.stage === "Passed" && <button type="button" className="hrd-btn main" onClick={() => setCon({ type: "FDC", start: today(), basic: a.profile.basic })}><PenLine size={18} /> Create contract</button>}
                {(a.stage === "Not passed" || a.stage === "Talent pool") && <button type="button" className="hrd-btn" onClick={() => upd((x) => { x.stage = "Profile ready"; }, `reopened ${a.name}`)}>Interview again</button>}
              </div>
            </>
          )}
          {con && (
            <><b style={{ fontSize: 19 }}>Contract</b>
              <div className="hrd-form" style={{ margin: "10px 0 16px" }}>
                <Field label="Contract type"><select value={con.type} onChange={(e) => setCon({ ...con, type: e.target.value })}><option value="Probation">Probation</option><option value="FDC">FDC, fixed term, 2 years</option><option value="UDC">UDC, no end date</option></select></Field>
                <Field label="First working day"><input type="date" value={con.start} onChange={(e) => setCon({ ...con, start: e.target.value })} /></Field>
                <Field label="Basic salary (USD a month)"><input type="number" value={con.basic} onChange={(e) => setCon({ ...con, basic: e.target.value })} /></Field>
              </div>
              <div className="hrd-row end"><button type="button" className="hrd-btn" onClick={() => setCon(null)}>Cancel</button><button type="button" className="hrd-btn main" disabled={!con.start || !(con.basic > 0)} onClick={hire}>Create contract</button></div></>
          )}
          {a.stage === "Hired" && <p className="hrd-note"><b>{a.name} is hired as {a.emp}.</b><br />Next: sign the contract, register the face, print the ID card and register NSSF. Each card shows a number until it is done.</p>}
        </div>
      </div>
      {adding && (
        <Modal title="New applicant" onClose={() => setAdding(null)}>
          <div className="hrd-form">
            <Field label="Full name"><input autoFocus value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} /></Field>
            <Field label="Sex"><select value={adding.sex} onChange={(e) => setAdding({ ...adding, sex: e.target.value })}><option value="F">Female</option><option value="M">Male</option></select></Field>
            <Field wide label="Position"><select value={adding.pos} onChange={(e) => setAdding({ ...adding, pos: e.target.value })}>{Object.keys(POSITIONS).map((p) => <option key={p}>{p}</option>)}</select></Field>
          </div>
          <div className="hrd-row end" style={{ marginTop: 16 }}><button type="button" className="hrd-btn" onClick={() => setAdding(null)}>Cancel</button>
            <button type="button" className="hrd-btn main" disabled={!adding.name.trim()} onClick={() => { const id = change((d) => { const n = newId(d, "APP"); d.applicants.unshift({ id: n, ...adding, name: adding.name.trim(), from: "Phnom Penh", exp: "New application", stage: "Applied", at: today(), cv: null, idCard: null, profile: null }); return n; }, HR, `added the applicant ${adding.name.trim()}`, "recruitment"); setAdding(null); choose(id); }}>Add applicant</button></div>
        </Modal>
      )}
    </Screen>
  );
}

const TYPE = { UDC: "No end date (UDC)", FDC: "Fixed term (FDC)", Probation: "Probation", Intern: "Internship" };
const soon = (c) => (c.status !== "Signed" || !c.end || c.end > addDays(today(), 60) ? c.status : c.end < today() ? "Ended" : "Ends soon");
function ContractCenter() {
  const s = useHr();
  const [pick, setPick] = useState(null);
  const c = s.contracts.find((x) => x.id === pick) || s.contracts[0];
  const sign = () => { change((d) => { const x = d.contracts.find((q) => q.id === c.id); x.status = "Signed"; x.signed = today(); }, c.name, "signed the contract", "contract-center"); toast(`${c.name} signed the contract. Now register the face.`, "face-id-center"); };
  return (
    <Screen id="contract-center" sub="Every contract, who signed and what ends soon" right={<AsHr />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Contracts</h2><Table rows={s.contracts} find={byPerson(s)} picked={c.id} onPick={setPick} cols={[["Employee", (r) => <Who p={person(s, r.emp).pos ? person(s, r.emp) : r} />], ["Type", (r) => r.type], ["Ends", (r) => (r.end ? fmt(r.end) : "—")], ["", (r) => <Chip>{soon(r)}</Chip>]]} /></div>
        <div>
          <div className="hrd-paper">
            <h3>Employment contract</h3><div className="hrd-dim">{c.id} · sample for the demo, not a legal text</div>
            <table style={{ margin: "14px 0" }}><tbody>
              {[["Employer", s.settings.company], ["Employee", `${c.name} (${c.emp})`], ["Position", `${c.pos}, ${c.dept}`], ["Contract type", TYPE[c.type]], ["First working day", fmt(c.start)], ["Last day of the contract", c.end ? fmt(c.end) : "No end date"], ["Basic salary", `${usd(c.basic)} a month`], ["Working time", "8 hours a day, 48 hours a week, Monday to Saturday"]].map(([k, v]) => <tr key={k}><td className="hrd-dim">{k}</td><td><b>{v}</b></td></tr>)}
            </tbody></table>
            <div className="hrd-cols even"><div style={{ borderTop: "2px solid #14204a", paddingTop: 6 }}>For the employer<br /><b>{HR}</b></div><div style={{ borderTop: "2px solid #14204a", paddingTop: 6 }}>Employee<br /><b>{c.status === "Signed" ? `${c.name}, signed ${fmt(c.signed)}` : "not signed yet"}</b></div></div>
          </div>
          {c.status !== "Signed" && <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn main" onClick={sign}><PenLine size={18} /> Employee signs</button></div>}
        </div>
      </div>
    </Screen>
  );
}

/* ── Attendance ──────────────────────────────────────────────────────────────────────────────── */
function Evidence({ m, onClose }) {
  const s = useHr();
  const p = person(s, m.emp);
  return (
    <Modal wide title={`AI Cam, ${p.name}, ${fmtDay(m.date)}`} onClose={onClose}>
      <div className="hrd-cam"><CamArt title={`Gate 1, ${m.which === "in" ? "entry" : "exit"}`} date={fmt(m.date)} time={m.time} who={p} match={matchOf(m.emp)} /></div>
      <p>The employee says: time {m.which} <b>{m.time}</b>, {m.reason}<br />The camera saw {p.name} {m.which === "in" ? "come in" : "go out"} at <b>{m.time}</b>. <span className="hrd-dim">Drawn picture, sample data.</span></p>
      <div className="hrd-row end">
        <button type="button" className="hrd-btn" onClick={onClose}>{m.cam ? "Close" : "Cancel"}</button>
        {!m.cam && <button type="button" className="hrd-btn main" onClick={() => { change((d) => { d.missing.find((x) => x.id === m.id).cam = true; }, s.settings.approver.missing, `checked AI Cam for ${p.name}`, "attendance-review"); onClose(); toast("Camera checked: the time is right.", "attendance-review"); }}><Check size={18} /> The time is right</button>}
      </div>
    </Modal>
  );
}
function AiCam() {
  const s = useHr();
  const [open, setOpen] = useState(null);
  const d = today();
  const seen = active(s).map((p) => ({ p, x: scanOf(s, p.id, d) })).filter((r) => r.x && r.x.in).sort((a, b) => (a.x.in < b.x.in ? 1 : -1));
  const wait = s.missing.filter((m) => m.status === "Pending");
  const live = [["Gate 1, entry", seen[0]], ["Gate 1, exit", null], ["Gate 2, entry", seen[1]], ["Sewing Line-1", null], ["Cutting floor", null], ["Canteen", null]];
  const m = open && s.missing.find((x) => x.id === open);
  return (
    <Screen id="ai-cam" sub="The cameras recognise registered faces at the gates" right={<AsHr who={s.settings.approver.missing} />}>
      <div className="hrd-cols two" style={{ gridTemplateColumns: "minmax(0,7fr) minmax(0,5fr)" }}>
        <div className="hrd-panel"><h2>Cameras <span className="hrd-dim" style={{ fontSize: 16, fontWeight: 400 }}>drawn pictures, sample data</span></h2>
          <div className="hrd-cams">{live.map(([t, r]) => <div key={t} className="hrd-cam"><CamArt title={t} date="" time={r ? r.x.in : clock()} who={r && r.p} match={r && matchOf(r.p.id)} /></div>)}</div>
        </div>
        <div>
          <div className="hrd-panel"><h2>Missing scans to check</h2>
            <Table empty="Nothing to check." rows={wait} find={byPerson(s)} limit={12} cols={[["Employee", (r) => <Who p={person(s, r.emp)} sub={`${fmtDay(r.date)}, time ${r.which} ${r.time}`} />], ["", (r) => (r.cam ? <Chip tone="good">Checked</Chip> : <button type="button" className="hrd-btn sm main" onClick={() => setOpen(r.id)}><Cctv size={18} /> Look</button>)]]} />
          </div>
          <div className="hrd-panel"><h2>Seen today</h2><Table empty="No one yet today." rows={seen.slice(0, 5).map((r) => ({ id: r.p.id, ...r }))} cols={[["Employee", (r) => <Who p={r.p} />], ["In", (r) => <b>{r.x.in}</b>]]} /></div>
        </div>
      </div>
      {m && <Evidence m={m} onClose={() => setOpen(null)} />}
    </Screen>
  );
}
const ODD = ["Present", "Not started", "Day off", "On leave", "Not yet", "Late", "Missing scan", "Absent"]; // what HR looks at first is on top
function AttendanceHub() {
  const s = useHr();
  const days = lastWorkDays(s, 8);
  const [d, setD] = useState(days[0]);
  const [dept, setDept] = useState("");
  const all = active(s).map((p) => ({ ...p, st: dayState(s, p, d), x: scanOf(s, p.id, d) || {} })).sort((a, b) => ODD.indexOf(b.st) - ODD.indexOf(a.st));
  const n = (l, k) => l.filter((r) => k.includes(r.st)).length;
  return (
    <Screen id="attendance-hub" sub="Who is at work, department by department" right={<select className="hrd-inline" aria-label="Day" value={d} onChange={(e) => setD(e.target.value)}>{days.map((k) => <option key={k} value={k}>{k === today() ? "Today" : fmtDay(k)}</option>)}</select>}>
      <div className="hrd-kpis"><Kpi n={all.length} label="Employees" /><Kpi n={n(all, ["Present", "Late"])} label="Present" /><Kpi n={n(all, ["Late"])} label="Late" /><Kpi n={n(all, ["On leave"])} label="On leave" /><Kpi n={n(all, ["Absent"])} label="Absent" /><Kpi n={n(all, ["Missing scan"])} label="Missing scan" />{d === today() && isWork(s, d) && <Kpi n={n(all, ["Not yet"])} label="No scan yet" />}</div>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Departments</h2>
          <Table picked={dept} onPick={(k) => setDept(k === dept ? "" : k)} rows={DEPTS.map((k) => ({ id: k, l: all.filter((r) => r.dept === k) })).filter((r) => r.l.length)} cols={[["Department", (r) => <b>{r.id}</b>], ["Present", (r) => `${n(r.l, ["Present", "Late"])} of ${r.l.length}`, 1], ["Late", (r) => n(r.l, ["Late"]) || "—", 1], ["Leave", (r) => n(r.l, ["On leave"]) || "—", 1], ["Absent", (r) => n(r.l, ["Absent"]) || "—", 1]]} />
        </div>
        <div className="hrd-panel"><h2>{dept || "All employees"}</h2>
          <Table key={dept + d} rows={all.filter((r) => !dept || r.dept === dept)} find={byPerson(s)} cols={[["Employee", (r) => <Who p={r} />], ["In", (r) => r.x.in || "—"], ["Out", (r) => r.x.out || "—"], ["Status", (r) => <span><Chip>{r.st}</Chip>{r.x.fixed && <span className="hrd-dim"> corrected</span>}</span>]]} />
        </div>
      </div>
    </Screen>
  );
}
function AttendanceReview() {
  const s = useHr();
  const [open, setOpen] = useState(null);
  const by = s.settings.approver.missing;
  const wait = s.missing.filter((m) => m.status === "Pending"), done = s.missing.filter((m) => m.status !== "Pending");
  const yes = (m) => {
    change((d) => { const x = d.missing.find((q) => q.id === m.id); x.status = "Approved"; x.by = by; const k = `${m.emp}|${m.date}`; const r = d.scans[k] || { in: "", out: "" }; r[m.which] = m.time; r.fixed = true; d.scans[k] = r; }, by, `approved the missing scan of ${person(s, m.emp).name}`, "attendance-hub");
    toast(`Approved. Time ${m.which} ${m.time} is now in the attendance.`, "attendance-hub");
  };
  const m = open && s.missing.find((x) => x.id === open);
  return (
    <Screen id="attendance-review" sub={s.settings.camFirst ? "First look at AI Cam, then approve" : "Approve or reject missing scans"} right={<AsHr who={by} />}>
      <div className="hrd-panel"><h2>Waiting</h2>
        <Table empty="No requests are waiting." rows={wait} find={byPerson(s)} limit={15} cols={[
          ["Employee", (r) => <Who p={person(s, r.emp)} />], ["Day", (r) => <b>{fmtDay(r.date)}</b>], ["Asked time", (r) => <span>Time {r.which} <b>{r.time}</b></span>], ["Reason", (r) => r.reason],
          ["AI Cam", (r) => <button type="button" className="hrd-btn sm" onClick={() => setOpen(r.id)}>{r.cam ? <><Check size={18} color="#7be8ab" /> Checked</> : <><Cctv size={18} /> Check AI Cam</>}</button>],
          ["", (r) => <Decide disabled={s.settings.camFirst && !r.cam} why="Check AI Cam first" onYes={() => yes(r)} onNo={(note) => { change((d) => { Object.assign(d.missing.find((q) => q.id === r.id), { status: "Rejected", by, note }); }, by, `rejected the missing scan of ${person(s, r.emp).name}`, "attendance-review"); toast("Rejected. The employee sees the reason."); }} />],
        ]} />
      </div>
      <div className="hrd-panel"><h2>Decided</h2><Table empty="Nothing decided yet." rows={done} find={byPerson(s)} limit={15} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["Day", (r) => fmtDay(r.date)], ["Time", (r) => `Time ${r.which} ${r.time}`], ["", (r) => <span><Chip>{r.status}</Chip> <span className="hrd-dim">by {r.by}{r.note ? `: ${r.note}` : ""}</span></span>]]} /></div>
      {m && <Evidence m={m} onClose={() => setOpen(null)} />}
    </Screen>
  );
}

/* ── Leave and OT ────────────────────────────────────────────────────────────────────────────── */
function LeaveManagement() {
  const s = useHr();
  const by = s.settings.approver.leave;
  const wait = s.leave.filter((l) => l.status === "Pending"), done = s.leave.filter((l) => l.status !== "Pending");
  const d = today();
  const yes = (l) => {
    const p = person(s, l.emp);
    change((n) => { Object.assign(n.leave.find((q) => q.id === l.id), { status: "Approved", by }); if (l.type === "annual") n.people.find((q) => q.id === l.emp).al.used += l.days; }, by, `approved ${l.days} day${l.days > 1 ? "s" : ""} of leave for ${p.name}`, "leave-management");
    toast(l.type === "annual" ? `Approved. ${p.name} has ${p.al.entitled - p.al.used - l.days} days of annual leave left.` : `Approved: ${leaveName(l.type)} for ${p.name}.`, l.type === "annual" ? "manage-al-balance" : undefined);
  };
  return (
    <Screen id="leave-management" sub="Approve or reject, the balance changes at once" right={<AsHr who={by} />}>
      <div className="hrd-kpis"><Kpi n={wait.length} label="Waiting" /><Kpi n={s.leave.filter((l) => l.status === "Approved" && l.from <= d && l.to >= d).length} label="On leave today" /><Kpi n={s.leave.filter((l) => l.status === "Approved" && l.from > d).length} label="Approved, coming up" /></div>
      <div className="hrd-panel"><h2>Waiting</h2>
        <Table empty="No leave requests are waiting." rows={wait} find={byPerson(s)} cols={[
          ["Employee", (r) => <Who p={person(s, r.emp)} />], ["Dates", (r) => <b>{fmt(r.from)}{r.to !== r.from ? ` to ${fmt(r.to)}` : ""}</b>], ["Days", (r) => r.days, 1], ["Type", (r) => leaveName(r.type)], ["Reason", (r) => r.reason],
          ["AL left", (r) => { const b = alOf(s, r.emp).left; return r.type === "annual" ? <span>{b} → <b>{b - r.days}</b></span> : b; }, 1],
          ["", (r) => { const short = r.type === "annual" && alOf(s, r.emp).left < r.days; return <Decide disabled={short} why="Not enough annual leave" onYes={() => yes(r)} onNo={(note) => { change((n) => { Object.assign(n.leave.find((q) => q.id === r.id), { status: "Rejected", by, note }); }, by, `rejected the leave of ${person(s, r.emp).name}`, "leave-management"); toast("Rejected. The balance did not change."); }} />; }],
        ]} />
      </div>
      <div className="hrd-panel"><h2>Decided</h2><Table rows={done} find={byPerson(s)} limit={15} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["Dates", (r) => `${fmt(r.from)}${r.to !== r.from ? ` to ${fmt(r.to)}` : ""}`], ["Days", (r) => r.days, 1], ["Type", (r) => leaveName(r.type)], ["", (r) => <span><Chip>{r.status}</Chip> <span className="hrd-dim">by {r.by}{r.note ? `: ${r.note}` : ""}</span></span>]]} /></div>
    </Screen>
  );
}
function ManageAl() {
  const s = useHr();
  const [q, setQ] = useState("");
  const [ed, setEd] = useState(null);
  const rows = active(s).filter((p) => `${p.name} ${p.id} ${p.dept}`.toLowerCase().includes(q.toLowerCase())).map((p) => ({ ...p, b: alOf(s, p.id) }));
  return (
    <Screen id="manage-al-balance" sub="Annual leave of every employee" right={<><AsHr /><input className="hrd-inline" style={{ width: 230 }} placeholder="Search a name" aria-label="Search a name" value={q} onChange={(e) => setQ(e.target.value)} /></>}>
      <div className="hrd-panel"><Table empty="No one with this name." rows={rows} cols={[["Employee", (r) => <Who p={r} />], ["Department", (r) => r.dept], ["Years here", (r) => Math.floor(tenure(r) / 365.25), 1], ["For this year", (r) => r.b.entitled, 1], ["Used", (r) => r.b.used, 1], ["Waiting", (r) => r.b.pending || "—", 1], ["Left", (r) => <b style={{ fontSize: 20 }}>{r.b.left}</b>, 1], ["", (r) => <button type="button" className="hrd-btn sm" onClick={() => setEd({ id: r.id, name: r.name, days: 1, why: "" })}>Correct</button>]]} /></div>
      {ed && (
        <Modal title={`Correct the balance of ${ed.name}`} onClose={() => setEd(null)}>
          <div className="hrd-form"><Field label="Add or take off days"><input autoFocus type="number" step="0.5" value={ed.days} onChange={(e) => setEd({ ...ed, days: e.target.value })} /></Field><Field label="Why"><input value={ed.why} onChange={(e) => setEd({ ...ed, why: e.target.value })} placeholder="For example: days from last year" /></Field></div>
          <div className="hrd-row end" style={{ marginTop: 16 }}><button type="button" className="hrd-btn" onClick={() => setEd(null)}>Cancel</button><button type="button" className="hrd-btn main" disabled={!Number(ed.days) || !ed.why.trim() || person(s, ed.id).al.entitled + Number(ed.days) < person(s, ed.id).al.used} onClick={() => { change((d) => { d.people.find((p) => p.id === ed.id).al.entitled += Number(ed.days); }, HR, `changed the AL balance of ${ed.name} by ${ed.days} (${ed.why.trim()})`, "manage-al-balance"); setEd(null); toast("Balance changed."); }}>Save</button></div>
        </Modal>
      )}
    </Screen>
  );
}
function OtManagement() {
  const s = useHr();
  const by = s.settings.approver.ot;
  const ym = ymOf(today());
  const month = s.ot.filter((o) => ymOf(o.date) === ym && o.status === "Approved");
  const wait = s.ot.filter((o) => o.status === "Pending");
  const yes = (o) => { change((d) => { Object.assign(d.ot.find((q) => q.id === o.id), { status: "Approved", by }); }, by, `approved ${o.hours} h OT for ${person(s, o.emp).name}`, "ot-management"); toast(`Approved. ${usd(otPay(s, o))} goes into the payroll.`, "payroll"); };
  return (
    <Screen id="ot-management" sub="Approved hours go into the payroll" right={<AsHr who={by} />}>
      <div className="hrd-kpis"><Kpi n={wait.length} label="Waiting" /><Kpi n={`${month.reduce((a, o) => a + o.hours, 0).toLocaleString("en-US")} h`} label={`OT balance, ${ymLabel(ym)}`} /><Kpi n={usd(month.reduce((a, o) => a + otPay(s, o), 0))} label="OT cost this month" /></div>
      <div className="hrd-panel"><h2>Waiting</h2><Table empty="No OT requests are waiting." rows={wait} find={byPerson(s)} limit={15} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["Day", (r) => <b>{fmtDay(r.date)}</b>], ["Hours", (r) => r.hours, 1], ["Rate", (r) => `${otRate(s, r.date) * 100}%`, 1], ["Pay", (r) => usd(otPay(s, r)), 1], ["This month", (r) => { const h = month.filter((o) => o.emp === r.emp).reduce((a, o) => a + o.hours, 0); return <span>{h} h → <b>{h + r.hours} h</b></span>; }, 1], ["Reason", (r) => r.reason], ["", (r) => <Decide onYes={() => yes(r)} onNo={(note) => { change((d) => { Object.assign(d.ot.find((q) => q.id === r.id), { status: "Rejected", by, note }); }, by, `rejected the OT of ${person(s, r.emp).name}`, "ot-management"); toast("Rejected. The employee sees the reason."); }} />]]} /></div>
      <div className="hrd-panel"><h2>Decided</h2><Table rows={s.ot.filter((o) => o.status !== "Pending")} find={byPerson(s)} limit={15} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["Day", (r) => fmtDay(r.date)], ["Hours", (r) => r.hours, 1], ["Pay", (r) => (r.status === "Approved" ? usd(otPay(s, r)) : "—"), 1], ["", (r) => <span><Chip>{r.status}</Chip> <span className="hrd-dim">by {r.by}{r.note ? `: ${r.note}` : ""}</span></span>]]} /></div>
      <p className="hrd-dim">150% on a working day, 200% on Sunday and public holidays (Art. 139, Prakas 112/25).</p>
    </Screen>
  );
}

/* ── Resignation ─────────────────────────────────────────────────────────────────────────────── */
const CHECKS = [["talk", "Talked with the employee"], ["leave", "Checked the annual leave left"], ["hand", "Work handed over to a colleague"], ["card", "ID card and tools on the return list"]];
function ResignRequests() {
  const s = useHr();
  const by = s.settings.approver.resign;
  const [pick, setPick] = useState(null);
  const r = s.resign.find((x) => x.id === pick) || s.resign.find((x) => x.status !== "Approved" && x.status !== "Rejected") || s.resign[0];
  const p = r && person(s, r.emp);
  const upd = (fn, text) => change((d) => fn(d.resign.find((x) => x.id === r.id), d), by, text, "resign-requests");
  const all = r && CHECKS.every(([k]) => r.checks[k]);
  return (
    <Screen id="resign-requests" sub="Review, then approve or reject" right={<AsHr who={by} />}>
      <div className="hrd-cols two">
        <div className="hrd-panel"><h2>Requests</h2><Table empty="No one asked to resign." rows={s.resign} picked={r && r.id} onPick={setPick} cols={[["Employee", (x) => <Who p={person(s, x.emp)} />], ["Last day", (x) => fmt(x.last)], ["", (x) => <Chip>{x.status}</Chip>]]} /></div>
        {r && (
          <div className="hrd-panel">
            <h2><Who p={p} size={54} /> <Chip>{r.status}</Chip></h2>
            <Steps items={["Sent", "HR review", "Decision"]} at={{ Pending: 1, "In review": 2, Approved: 3, Rejected: 3 }[r.status]} />
            <table><tbody>{[["Reason", `${r.reason}${r.note ? `, ${r.note}` : ""}`], ["Working here since", fmt(p.hire)], ["Notice period", `${r.notice} days`], ["Last working day", fmt(r.last)], ["Annual leave left", `${alOf(s, p.id).left} days`]].map(([k, v]) => <tr key={k}><td className="hrd-dim">{k}</td><td><b>{v}</b></td></tr>)}</tbody></table>
            {r.status === "Pending" && <div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn main" onClick={() => upd((x) => { x.status = "In review"; }, `started the review for ${p.name}`)}>Start review</button></div>}
            {r.status === "In review" && (
              <><div style={{ display: "grid", gap: 8, margin: "14px 0" }}>{CHECKS.map(([k, t]) => <label key={k} className="hrd-btn" style={{ justifyContent: "flex-start", whiteSpace: "normal" }}><input type="checkbox" style={{ width: 22, height: 22, accentColor: "#35c97a" }} checked={!!r.checks[k]} onChange={() => upd((x) => { x.checks[k] = !x.checks[k]; })} /> {t}</label>)}</div>
                <Decide disabled={!all} why="Finish the checks first" onYes={() => { upd((x, d) => { x.status = "Approved"; x.by = by; d.people.find((q) => q.id === r.emp).status = "Leaving"; }, `approved the resignation of ${p.name}`); toast(`Approved. Last working day of ${p.name}: ${fmt(r.last)}.`, "employee-center"); }} onNo={(note) => { upd((x) => { x.status = "Rejected"; x.by = by; x.note2 = note; }, `rejected the resignation of ${p.name}`); toast("Rejected. The employee sees the reason."); }} />
                {!all && <p className="hrd-dim" style={{ textAlign: "right", margin: "6px 0 0" }}>Tick all four checks to approve.</p>}</>
            )}
            {r.by && <p className="hrd-note">{r.status} by {r.by}{r.note2 ? `: ${r.note2}` : `. ${p.name} leaves on ${fmt(r.last)}.`}</p>}
          </div>
        )}
      </div>
      <div className="hrd-panel"><h2>Left in the last 12 months <span className="hrd-dim">{s.left.length}</span></h2><Table rows={s.left} find={byPerson(s)} limit={10} cols={[["Employee", (x) => <Who p={x} />], ["Department", (x) => x.dept], ["Started", (x) => fmt(x.hire)], ["Last day", (x) => fmt(x.last)], ["Reason", (x) => x.reason]]} /></div>
    </Screen>
  );
}

export const FLOW = { recruitment: Recruitment, "contract-center": ContractCenter, "ai-cam": AiCam, "attendance-hub": AttendanceHub, "attendance-review": AttendanceReview, "leave-management": LeaveManagement, "manage-al-balance": ManageAl, "ot-management": OtManagement, "resign-requests": ResignRequests };
