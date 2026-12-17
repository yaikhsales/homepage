/* YHR → My Attendance → Gate pass (Gamini 2026-12-17), demo TEST FACTORY CO LTD — fake people only.
 * Ask before going out of the gate in working hours: date, time out, time back (or not returning = leaving early),
 * reason (11 choices), note, attachment. Approvers (no HR step): worker/staff → supervisor → department manager;
 * supervisor → manager → Factory Manager; manager → General Manager. An approved pass has a GP number + QR for the
 * guard; the CCTV gate camera's out / back times are matched to it. API: /api/hr-gate-pass.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, X, Clock, Paperclip, Send, DoorOpen, QrCode, ShieldCheck } from "lucide-react";

const API = "/api/hr-gate-pass";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => (s ? `${Number(s.slice(8, 10))} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(2, 4)}` : "—");
const ppNow = () => new Date(Date.now() + 7 * 3600e3).toISOString();
const ppHM = (at) => { const t = new Date(at).getTime(); return Number.isFinite(t) ? new Date(t + 7 * 3600e3).toISOString().slice(11, 16) : String(at).slice(11, 16); };
export const GP_STATUS = {
  pending: ["Waiting approval", "bg-amber-50 text-amber-700 border-amber-200"],
  approved: ["Approved", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  rejected: ["Rejected", "bg-rose-50 text-rose-700 border-rose-200"],
  cancelled: ["Cancelled", "bg-slate-50 text-slate-500 border-slate-200"],
};
const Chip = ({ cls, children }) => <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${cls}`}>{children}</span>;
const L = ({ km, en }) => <div><div className="text-[11px] text-slate-400 leading-tight">{km}</div><div className="text-xs font-bold text-slate-600 leading-tight">{en}</div></div>;

export function reasonLabel(reasons, g) {
  const r = (reasons || []).find((x) => x.key === g.reason);
  return g.reason === "other" ? `Other: ${g.reason_other}` : r?.en || g.reason;
}

/** Employee → each approver, with who and when. */
export function PassSteps({ g }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1.5"><span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center"><Check size={12} /></span><div className="leading-tight"><div className="text-[10px] uppercase tracking-wide text-slate-400">Employee</div><div className="text-[11px] font-semibold text-slate-700">{g.name_en}</div></div></div>
      {(g.steps || []).map((s, i) => {
        const ok = s.status === "approved"; const no = s.status === "rejected"; const waiting = g.status === "pending" && g.step === i;
        return (
          <React.Fragment key={i}>
            <span className="text-slate-300">→</span>
            <div className="flex items-center gap-1.5" title={s.note || ""}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center ${ok ? "bg-emerald-500 text-white" : no ? "bg-rose-500 text-white" : waiting ? "bg-amber-400 text-white" : "bg-slate-200 text-slate-400"}`}>{ok ? <Check size={12} /> : no ? <X size={12} /> : <Clock size={11} />}</span>
              <div className="leading-tight"><div className="text-[10px] uppercase tracking-wide text-slate-400">{s.role}</div><div className="text-[11px] font-semibold text-slate-700">{s.name}{s.at ? ` · ${ppHM(s.at)}` : ""}</div></div>
            </div>
          </React.Fragment>
        );
      })}
      {g.auto && <span className="text-[11px] text-slate-500 italic">{g.auto}</span>}
      {(g.steps || []).filter((s) => s.note).map((s, i) => <span key={i} className="text-[11px] text-rose-600 italic">“{s.note}”</span>)}
    </div>
  );
}

export function GateLine({ g }) {
  if (g.status !== "approved") return null;
  if (!g.gate) return <span className="text-[11px] text-slate-400">Gate: not out yet</span>;
  return (
    <span className="text-[11px] text-slate-600 flex items-center gap-1"><ShieldCheck size={12} className="text-emerald-600" />
      out <b>{g.gate.out_at}</b> <span className="text-slate-400">{g.gate.out_source}</span>
      {g.returning && (g.gate.back_at ? <> · back <b>{g.gate.back_at}</b> <span className="text-slate-400">{g.gate.back_source}</span></> : <> · <span className="text-amber-600">not back yet</span></>)}
    </span>
  );
}

function PassCard({ g, reasons, onClose }) {
  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-[340px] rounded-2xl bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-emerald-600 text-white px-4 py-3"><div className="text-xs opacity-80">លិខិតអនុញ្ញាតចេញ · GATE PASS</div><div className="text-xl font-black tracking-wide">{g.no}</div></div>
        <div className="p-4 flex flex-col items-center gap-3">
          <QRCodeSVG value={`${window.location.origin}/api/hr-gate-pass?no=${g.no}`} size={170} level="M" marginSize={2} />
          <div className="w-full text-sm space-y-0.5">
            <div className="font-black text-slate-800">{g.name_en} <span className="font-normal text-slate-500">{g.name_kh}</span></div>
            <div className="text-xs text-slate-500">{g.employee_no} · {g.dept}{g.line ? ` · ${g.line}` : ""} · {g.position}</div>
            <div className="text-xs text-slate-700 pt-1"><b>{fmt(g.date)}</b> · out <b>{g.time_out}</b> · {g.returning ? <>back <b>{g.time_back}</b></> : <b className="text-rose-600">not returning</b>}</div>
            <div className="text-xs text-slate-500">{reasonLabel(reasons, g)}{g.paid ? " · paid time" : " · not paid"}</div>
            <div className="pt-1"><GateLine g={g} /></div>
          </div>
          <div className="text-[10px] text-slate-400 text-center">Guard scans the QR at the gate. The CCTV gate camera matches the exit and return times.</div>
          <button onClick={onClose} className="w-full py-2 rounded-lg border border-slate-200 text-sm font-bold text-slate-600">Close</button>
        </div>
      </div>
    </div>
  );
}

export default function GatePassTab({ emp, today }) {
  const [data, setData] = useState(null);
  const [inbox, setInbox] = useState(null);
  const [card, setCard] = useState(null);
  const [rej, setRej] = useState(null); const [note, setNote] = useState(""); const [cx, setCx] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    if (!emp) return;
    fetch(`${API}?employee_no=${encodeURIComponent(emp)}`).then((r) => r.json()).then((j) => { if (!j?.ok) throw new Error(j?.error || "load failed"); setData(j); }).catch((e) => setErr(e.message));
    fetch(`${API}?inbox=1`).then((r) => r.json()).then((j) => setInbox(j?.ok ? j.items : [])).catch(() => setInbox([]));
  }, [emp]);
  useEffect(() => { setData(null); load(); }, [load]);
  const act = async (g, action, n = "") => {
    const r = await fetch(API, json("PATCH", { no: g.no, action, note: n, by_no: action === "cancel" ? undefined : g.approver_no })).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    if (!r.ok) { alert(r.error || "Failed"); return false; }
    load(); return true;
  };
  if (err) return <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{err}</div>;
  if (!data) return <div className="text-center text-slate-400 text-sm py-10">Loading…</div>;
  const reasons = data.reasons;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-3 items-start">
      <PassForm person={data.person} approvers={data.approvers} reasons={reasons} today={today || data.today} onDone={load} />
      <div className="space-y-3 min-w-0">
        <div className="rounded-xl bg-white border border-slate-200">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between"><L km="ប្រវត្តិលិខិតអនុញ្ញាតចេញ" en={`My gate passes (${data.items.length})`} /><span className="text-[11px] text-slate-400">approved passes show a QR for the guard</span></div>
          {!data.items.length && <div className="p-6 text-center text-sm text-slate-400">No gate passes yet.</div>}
          <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
            {data.items.map((g) => (
              <div key={g.no} className="px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-800">{fmt(g.date)}</span>
                  <span className="text-xs text-slate-600">out <b>{g.time_out}</b> · {g.returning ? <>back <b>{g.time_back}</b></> : <b className="text-rose-600">not returning</b>}</span>
                  <Chip cls={g.paid ? "bg-sky-50 text-sky-700 border-sky-200" : "bg-slate-50 text-slate-600 border-slate-200"}>{reasonLabel(reasons, g)}</Chip>
                  <span className="text-[11px] text-slate-400">{g.no}</span>
                  <span className="ml-auto flex items-center gap-1.5">
                    <Chip cls={GP_STATUS[g.status]?.[1]}>{GP_STATUS[g.status]?.[0]}</Chip>
                    {g.status === "approved" && <button onClick={() => setCard(g)} className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-300 text-emerald-700 text-[11px] font-bold hover:bg-emerald-50"><QrCode size={12} />Pass</button>}
                    {["pending", "approved"].includes(g.status) && !g.gate && (cx === g.no
                      ? <><button onClick={async () => { if (await act(g, "cancel")) setCx(null); }} className="text-[11px] font-bold text-rose-600 underline">Yes, cancel {g.no}</button><button onClick={() => setCx(null)} className="text-[11px] text-slate-400 underline">keep</button></>
                      : <button onClick={() => setCx(g.no)} className="text-[11px] font-bold text-slate-500 hover:text-rose-600 underline">Cancel</button>)}
                  </span>
                </div>
                {g.note && <div className="text-xs text-slate-500 mt-0.5">{g.note}</div>}
                <div className="mt-1.5 flex flex-wrap items-center gap-3"><PassSteps g={g} /><GateLine g={g} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200">
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between"><L km="រង់ចាំអនុម័ត" en={`Gate passes to approve (${inbox ? inbox.length : "…"})`} /><span className="text-[11px] text-slate-400">only the named supervisor / manager / FM / GM can act · demo: you act as them</span></div>
          {inbox && !inbox.length && <div className="p-6 text-center text-sm text-slate-400">Nothing waiting.</div>}
          <div className="divide-y divide-slate-100">
            {(inbox || []).map((g) => {
              const s = g.steps?.[g.step];
              return (
                <div key={g.no} className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-slate-800">{g.name_en}</span>
                    <span className="text-xs text-slate-400">{g.employee_no} · {g.dept}{g.line ? ` · ${g.line}` : ""} · {g.position}</span>
                    <span className="text-xs text-slate-700"><b>{fmt(g.date)}</b> out <b>{g.time_out}</b> · {g.returning ? `back ${g.time_back}` : "not returning"}</span>
                    <Chip cls={g.paid ? "bg-sky-50 text-sky-700 border-sky-200" : "bg-slate-50 text-slate-600 border-slate-200"}>{reasonLabel(reasons, g)}</Chip>
                    <span className="ml-auto flex items-center gap-1.5">
                      <button onClick={() => act(g, "approve")} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold" title={`Approve as ${s?.name} (${s?.role})`}><Check size={13} />Approve as {s?.name?.split(" ")[0]} · {s?.role}</button>
                      <button onClick={() => { setRej(rej === g.no ? null : g.no); setNote(""); }} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold"><X size={13} />Reject</button>
                    </span>
                  </div>
                  {g.note && <div className="text-xs text-slate-500 mt-0.5">{g.note}</div>}
                  <div className="mt-1.5"><PassSteps g={g} /></div>
                  {rej === g.no && <div className="mt-2 flex gap-2"><input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason for rejecting" className="flex-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-sm" /><button disabled={!note.trim()} onClick={async () => { if (await act(g, "reject", note)) setRej(null); }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold disabled:opacity-40">Reject</button></div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {card && <PassCard g={card} reasons={reasons} onClose={() => setCard(null)} />}
    </div>
  );
}

function PassForm({ person, approvers, reasons, today, onDone }) {
  const nowHM = useMemo(() => ppNow().slice(11, 16), []);
  const [f, setF] = useState({ date: today, time_out: "", returning: true, time_back: "", reason: "personal", reason_other: "", note: "", file: null });
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(null);
  const inp = "w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm bg-white";
  const submit = async () => {
    setMsg(null);
    if (!f.time_out) { setMsg({ bad: true, text: "Enter the time you go out." }); return; }
    setBusy(true);
    const body = { employee_no: person.no, date: f.date, time_out: f.time_out, returning: f.returning, time_back: f.returning ? f.time_back : null, reason: f.reason, reason_other: f.reason_other, note: f.note, attachment: f.file ? { name: f.file.name, size: f.file.size } : null };
    const r = await fetch(API, json("POST", body)).then((x) => x.json()).catch(() => ({ ok: false, error: "network" }));
    setBusy(false);
    if (!r.ok) { setMsg({ bad: true, text: r.error || "Failed" }); return; }
    setMsg({ bad: false, text: r.item.status === "approved" ? `${r.item.no} approved (${r.item.auto || "no approval needed"}).` : `${r.item.no} sent to ${r.item.steps[0]?.name} (${r.item.steps[0]?.role}).` });
    setF({ ...f, time_out: "", time_back: "", note: "", reason_other: "", file: null });
    onDone();
  };
  const sel = reasons.find((r) => r.key === f.reason);
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
      <div className="flex items-center gap-2"><DoorOpen size={16} className="text-emerald-600" /><L km="ស្នើសុំលិខិតអនុញ្ញាតចេញ" en="Ask for a gate pass" /></div>
      <label className="block text-[11px] font-bold text-slate-500">Date · ថ្ងៃ<input type="date" value={f.date} min={today} onChange={(e) => setF({ ...f, date: e.target.value })} className={inp} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[11px] font-bold text-slate-500">Out · ចេញ<input type="time" value={f.time_out} onChange={(e) => setF({ ...f, time_out: e.target.value })} className={inp} placeholder={nowHM} /></label>
        <label className="text-[11px] font-bold text-slate-500">Back · ត្រឡប់<input type="time" value={f.returning ? f.time_back : ""} disabled={!f.returning} onChange={(e) => setF({ ...f, time_back: e.target.value })} className={`${inp} disabled:bg-slate-50`} /></label>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={!f.returning} onChange={(e) => setF({ ...f, returning: !e.target.checked })} />Not returning today (leaving early) · មិនត្រឡប់មកវិញ</label>
      <div>
        <div className="text-[11px] font-bold text-slate-500 mb-1">Reason · មូលហេតុ</div>
        <div className="grid grid-cols-2 gap-1.5">
          {reasons.map((r) => (
            <button key={r.key} onClick={() => setF({ ...f, reason: r.key })} className={`text-left rounded-lg border px-2 py-1 ${f.reason === r.key ? "border-emerald-500 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}>
              <div className="text-[10px] text-slate-400 leading-tight">{r.km}</div>
              <div className="text-[11px] font-bold text-slate-700 leading-tight">{r.en}</div>
            </button>
          ))}
        </div>
        {sel && <div className="text-[11px] text-slate-400 mt-1">{sel.paid ? `Paid time${sel.note ? ` (${sel.note})` : ""}` : "Not paid — time out may be deducted after HR confirms"}</div>}
      </div>
      {f.reason === "other" && <input value={f.reason_other} onChange={(e) => setF({ ...f, reason_other: e.target.value })} placeholder="What is the reason?" className={inp} />}
      <label className="block text-[11px] font-bold text-slate-500">Note · កំណត់សម្គាល់<textarea rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={inp} placeholder="optional" /></label>
      <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
        <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 hover:bg-slate-50 font-bold"><Paperclip size={13} />Attachment</span>
        <span className="truncate text-slate-500">{f.file ? f.file.name : "optional — e.g. doctor's appointment"}</span>
        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setF({ ...f, file: e.target.files?.[0] || null })} />
      </label>
      <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">Approval: {approvers.length ? approvers.map((a) => `${a.name} (${a.role})`).join(" → ") : "none — General Manager"}</div>
      <button onClick={submit} disabled={busy} className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50"><Send size={15} />{busy ? "Sending…" : "Ask for the pass"}</button>
      {msg && <div className={`text-xs rounded-lg px-2.5 py-1.5 ${msg.bad ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{msg.text}</div>}
    </div>
  );
}
