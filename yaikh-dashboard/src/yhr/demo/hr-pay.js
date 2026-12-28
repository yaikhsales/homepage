/* HR demo, Payroll: entries → calculate → approve → the employee sees the payslip. */
import React, { useState } from "react";
import { Calculator, Plus, Trash2, Check } from "lucide-react";
import { Screen, AsHr, Who, Chip, Kpi, Field, Table, Modal, Decide, PickPerson, byPerson, toast } from "./kit";
import { Steps, PaySlip } from "./employee";
import { useHr, change, newId, today, clock, usd, HR, person, active, payLines, payOf, payable, totalsOf, nssfFor, ymOf, ymLabel, fmt } from "./store";

const NAMES = { benefit: ["Quality bonus", "Production bonus", "Skill allowance", "Rice allowance", "Gift for a new baby"], deduction: ["Lost ID card", "Salary advance", "Canteen", "Uniform"] };
const useMonth = () => { const s = useHr(); const ym = ymOf(today()); return [s, ym, (s.payroll[ym] || {}).status || "Draft"]; };
const AT = { Draft: 1, Calculated: 2, Approved: 4 };
const Flow = ({ st }) => <Steps items={["Benefits and deductions", "Calculate", "Approve", "Payslip"]} at={AT[st]} />;

function BenefitDeduction() {
  const [s, ym, st] = useMonth();
  const [f, setF] = useState({ emp: s.me, kind: "benefit", name: NAMES.benefit[0], amount: 10 });
  const rows = s.entries.filter((e) => e.ym === ym);
  const p = person(s, f.emp);
  const now = payOf(s, p, ym);
  const add = () => {
    change((d) => { d.entries.unshift({ id: newId(d, "BD"), emp: f.emp, ym, kind: f.kind, name: f.name.trim(), amount: Number(f.amount) }); }, HR, `added ${f.name.trim()} ${usd(f.amount)} for ${p.name}`, "benefit-deduction");
    toast(`${f.kind === "benefit" ? "Benefit" : "Deduction"} added for ${p.name}.`, "payroll");
  };
  return (
    <Screen id="benefit-deduction" sub={`Extra pay and deductions for ${ymLabel(ym)}`} right={<AsHr />}>
      <Flow st={st === "Draft" ? "Draft" : st} />
      {st === "Approved" ? <p className="hrd-note">The payroll of {ymLabel(ym)} is approved, nothing can be added any more.</p> : st === "Calculated" ? <p className="hrd-note">The payroll is already calculated. After a change, calculate it again in Payroll.</p> : null}
      <div className="hrd-cols two" style={{ marginTop: 14 }}>
        <div className="hrd-panel"><h2>Add</h2>
          <div className="hrd-row" style={{ marginBottom: 14 }}>{["benefit", "deduction"].map((k) => <button key={k} type="button" aria-pressed={f.kind === k} className={`hrd-btn${f.kind === k ? " main" : ""}`} onClick={() => setF({ ...f, kind: k, name: NAMES[k][0] })}>{k === "benefit" ? "Benefit" : "Deduction"}</button>)}</div>
          <div className="hrd-form">
            <div className="f wide"><PickPerson wide title="Employee" list={payable(s, ym)} value={f.emp} onPick={(emp) => setF({ ...f, emp })} /></div>
            <Field label="What for"><input list="hrd-names" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><datalist id="hrd-names">{NAMES[f.kind].map((n) => <option key={n} value={n} />)}</datalist></Field>
            <Field label="Amount (USD)"><input type="number" min="0.5" step="0.5" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          </div>
          <p className="hrd-dim">{p.name} would receive <b style={{ color: "#fff" }}>{usd(now.net)}</b> before this entry.</p>
          <div className="hrd-row end"><button type="button" className="hrd-btn main" disabled={st === "Approved" || !f.name.trim() || !(f.amount > 0)} onClick={add}><Plus size={19} /> Add</button></div>
        </div>
        <div className="hrd-panel"><h2>{ymLabel(ym)}</h2>
          <Table empty="No entries this month." rows={rows} find={byPerson(s)} limit={15} cols={[["Employee", (r) => <Who p={person(s, r.emp)} />], ["What for", (r) => r.name], ["", (r) => <Chip tone={r.kind === "benefit" ? "good" : "bad"}>{r.kind === "benefit" ? "Benefit" : "Deduction"}</Chip>], ["Amount", (r) => <b>{r.kind === "benefit" ? "+" : "−"}{usd(r.amount)}</b>, 1], ["", (r) => <button type="button" className="hrd-btn sm" disabled={st === "Approved"} aria-label={`Remove ${r.name}`} onClick={() => change((d) => { d.entries = d.entries.filter((e) => e.id !== r.id); }, HR, `removed ${r.name} of ${person(s, r.emp).name}`, "benefit-deduction")}><Trash2 size={17} /></button>]]} />
        </div>
      </div>
    </Screen>
  );
}

const lineCols = [["Employee", (r) => <Who p={{ name: r.name_en, sex: r.sex }} sub={r.position} />], ["Basic", (r) => usd(r.basic), 1], ["OT", (r) => (r.ot_pay ? usd(r.ot_pay) : "—"), 1], ["Benefits", (r) => usd(r.allow_total + r.one_time_bonus), 1], ["Earned", (r) => <b>{usd(r.gross)}</b>, 1], ["Taken off", (r) => usd(r.total_ded), 1], ["Paid on the 25th", (r) => usd(r.advance), 1], ["To pay", (r) => <b style={{ fontSize: 19 }}>{usd(r.net)}</b>, 1]];
const Totals = ({ t }) => <div className="hrd-kpis"><Kpi n={t.people} label="Employees" /><Kpi n={usd(t.gross)} label="Total earned" /><Kpi n={usd(t.ot_pay)} label="of it OT" /><Kpi n={usd(t.total_ded)} label="Taken off" /><Kpi n={usd(t.net)} label="To pay now" /></div>;

function Payroll() {
  const [s, ym, st] = useMonth();
  const [see, setSee] = useState(null);
  const lines = payLines(s, ym);
  const t = totalsOf(lines);
  const run = () => { change((d) => { d.payroll[ym] = { status: "Calculated", at: `${today()} ${clock()}`, lines: payable(d, ym).map((p) => payOf(d, p, ym)) }; }, HR, `calculated the payroll of ${ymLabel(ym)}`, "payroll-approval"); toast("Payroll calculated. Now it needs approval.", "payroll-approval"); };
  const l = see && lines.find((x) => x.id === see);
  return (
    <Screen id="payroll" sub={`${ymLabel(ym)}, from approved OT, leave and your entries`} right={<><Chip>{st}</Chip><button type="button" className="hrd-btn main" disabled={st === "Approved"} onClick={run}><Calculator size={19} /> {st === "Draft" ? "Calculate payroll" : "Calculate again"}</button></>}>
      <Flow st={st} />
      {st === "Draft" ? <div className="hrd-panel"><h2>Ready to calculate</h2><p>{payable(s, ym).length} employees, {s.ot.filter((o) => o.status === "Approved" && ymOf(o.date) === ym).length} approved OT requests and {s.entries.filter((e) => e.ym === ym).length} benefit or deduction entries for {ymLabel(ym)}.</p><p className="hrd-dim" style={{ marginBottom: 0 }}>Press Calculate payroll to see every line.</p></div> : (
        <><Totals t={t} /><div className="hrd-panel"><h2>Employees <span className="hrd-dim" style={{ fontSize: 16, fontWeight: 400 }}>press a line to see the payslip</span></h2><Table rows={lines} find={byPerson(s)} onPick={setSee} cols={lineCols} /></div></>
      )}
      {l && <Modal wide title={`Payslip preview, ${l.name_en}`} onClose={() => setSee(null)}><PaySlip s={s} p={person(s, l.id)} ym={ym} line={l} /><div className="hrd-row end" style={{ marginTop: 14 }}><button type="button" className="hrd-btn" onClick={() => setSee(null)}>Close</button></div></Modal>}
    </Screen>
  );
}

function PayrollApproval() {
  const [s, ym, st] = useMonth();
  const by = s.settings.approver.payroll;
  const pr = s.payroll[ym] || {};
  const t = totalsOf(payLines(s, ym));
  const months = Object.keys(s.payroll).sort().reverse().map((k) => ({ id: k, ...s.payroll[k] }));
  return (
    <Screen id="payroll-approval" sub="After approval every employee sees the payslip" right={<div className="hrd-row"><span className="hrd-dim">Approver:</span><b>{by}</b></div>}>
      <Flow st={st} />
      {st === "Calculated" && <><Totals t={t} /><div className="hrd-panel"><h2>{ymLabel(ym)} is waiting</h2>
        <div className="hrd-row between"><p style={{ margin: 0 }}>Calculated by {HR}, {pr.at}. The factory also pays NSSF {usd(t.nssf_er)}.</p>
          <Decide onYes={() => { change((d) => { Object.assign(d.payroll[ym], { status: "Approved", by, at: today() }); }, by, `approved the payroll of ${ymLabel(ym)}`, "payroll-approval"); toast("Payroll approved. Payslips are open.", "smart-payslip"); }} onNo={(note) => { change((d) => { d.payroll[ym] = { status: "Draft", note }; }, by, `sent the payroll of ${ymLabel(ym)} back: ${note}`, "payroll"); toast("Sent back to HR.", "payroll"); }} /></div></div></>}
      {st === "Draft" && <div className="hrd-panel"><h2>Nothing to approve</h2><p style={{ marginBottom: 0 }}>{pr.note ? `Sent back to HR: ${pr.note}. ` : ""}HR has to calculate the payroll of {ymLabel(ym)} first.</p></div>}
      {st === "Approved" && <><Totals t={t} /><p className="hrd-note"><Check size={20} style={{ display: "inline" }} /> {ymLabel(ym)} is approved by {pr.by}. All payslips are open in Smart PaySlip.</p></>}
      <div className="hrd-panel" style={{ marginTop: 18 }}><h2>Months</h2><Table rows={months} cols={[["Month", (r) => <b>{ymLabel(r.id)}</b>], ["Status", (r) => <Chip>{r.status}</Chip>], ["Approved by", (r) => (r.status === "Approved" ? `${r.by}, ${fmt(r.at)}` : "—")]]} /></div>
    </Screen>
  );
}

function NssfManagement() {
  const [s, ym] = useMonth();
  const lines = payLines(s, ym);
  const rows = lines.map((l) => ({ id: l.id, p: person(s, l.id), n: nssfFor(l.nssf_wage_khr / s.settings.rate, s.settings.rate, ym) }));
  const no = active(s).filter((p) => !p.nssf);
  const sum = (k) => rows.reduce((a, r) => a + r.n[k], 0);
  return (
    <Screen id="nssf-management" sub={`Social security for ${ymLabel(ym)}`} right={<AsHr />}>
      <div className="hrd-kpis"><Kpi n={usd(sum("emp"))} label="Employees pay (pension 2%)" /><Kpi n={usd(sum("pension_er"))} label="Factory: pension 2%" /><Kpi n={usd(sum("health"))} label="Factory: health 2.6%" /><Kpi n={usd(sum("risk"))} label="Factory: work injury 0.8%" /><Kpi n={usd(sum("total"))} label="Total to NSSF" /></div>
      {no.length > 0 && <div className="hrd-panel"><h2>To register</h2><Table rows={no} find={byPerson(s)} limit={8} cols={[["Employee", (r) => <Who p={r} />], ["Started", (r) => fmt(r.hire)], ["", (r) => <div className="hrd-row end"><button type="button" className="hrd-btn sm main" onClick={() => { change((d) => { d.people.find((q) => q.id === r.id).nssf = true; }, HR, `registered ${r.name} with NSSF`, "nssf-management"); toast(`${r.name} is registered with NSSF (demo).`); }}>Register</button></div>]]} /></div>}
      <div className="hrd-panel" style={no.length ? { marginTop: 18 } : undefined}><h2>Contributions</h2><Table rows={rows} find={byPerson(s)} cols={[["Employee", (r) => <Who p={r.p} />], ["Wage counted (KHR)", (r) => r.n.wage_khr.toLocaleString("en-US"), 1], ["Employee pays", (r) => usd(r.n.emp), 1], ["Factory pays", (r) => usd(r.n.er), 1], ["Total", (r) => <b>{usd(r.n.total)}</b>, 1]]} /></div>
    </Screen>
  );
}

export const PAY = { "benefit-deduction": BenefitDeduction, payroll: Payroll, "payroll-approval": PayrollApproval, "nssf-management": NssfManagement };
