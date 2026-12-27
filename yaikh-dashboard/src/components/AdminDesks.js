// AI-native tops for the Admin and HR screens (see AgentDesk.js). Every finding is a rule over the page's own rows.
// "Use the suggested cars" changes this screen only: nothing is written to the demo database.
import React, { useMemo, useState } from "react";
import { ScanLine } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AgentHero, AgentFindings, AgentFlow, AgentTimeline, AgentSheet, Facts, overlaps, askAgent } from "./AgentDesk";

const pad = (n) => String(n).padStart(2, "0");
const nowPP = () => { const d = new Date(Date.now() + 7 * 36e5); return { day: d.toISOString().slice(0, 10), time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` }; };
const idOf = (x) => String(x._id || x.no);
// "Government — annual fire-safety training" is about the training, "Buyer pickup — Tokyo Apparel" about the pickup.
const short = (s) => { const [a, b] = String(s || "").replace(/^URGENT\s*[—-]\s*/, "").replace(/^Carteen\b/, "Canteen").split(/\s+[—(]\s*/); const x = (a.includes(" ") || !b ? a : b).replace(/\)$/, ""); return x[0] ? x[0].toUpperCase() + x.slice(1) : x; };
const Shell = ({ children }) => <div className="px-6 pt-6 space-y-5">{children}</div>;
const AskButton = ({ bot, text, onClose }) => <button onClick={() => { onClose(); askAgent(bot, text); }} className="mt-6 w-full rounded-xl bg-slate-900 hover:bg-slate-700 text-white font-bold text-[15px] py-3">Ask the agent about this</button>;
function DayTabs({ days, day, set, today }) {
  return days.map((d) => <button key={d} onClick={() => set(d)} className={`rounded-lg px-3 py-1.5 text-[13.5px] font-bold ${d === day ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{d === today ? "Today" : new Date(d) - new Date(today) === 864e5 ? "Tomorrow" : d}</button>);
}

/* ── Cars ─────────────────────────────────────────────────────────── */
const seats = (v) => (/van/i.test(v) ? 14 : 4);
/** Trips booked on a car that is already out, each with a free car that has enough seats (or none). */
export function planCars(items) {
  const cars = {}; items.forEach((t) => { cars[t.vehicle] = t.driver; });
  const kept = [], moves = [];
  [...items].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`) || (b.passengers || 0) - (a.passengers || 0)).forEach((t) => {
    if (kept.some((k) => k.vehicle === t.vehicle && overlaps(k, t))) moves.push(t); else kept.push(t);
  });
  return moves.map((t) => {
    const free = Object.keys(cars).filter((v) => seats(v) >= (t.passengers || 1) && !kept.some((k) => k.vehicle === v && overlaps(k, t))).sort((a, b) => seats(a) - seats(b))[0];
    if (free) kept.push({ ...t, vehicle: free });
    return { trip: t, to: free || null, driver: free ? cars[free] : null };
  });
}
export function CarDesk({ items }) {
  const today = nowPP();
  const [done, setDone] = useState(false), [open, setOpen] = useState(null), [day, setDay] = useState(null);
  const plan = useMemo(() => planCars(items), [items]);
  const fix = plan.filter((m) => m.to), stuck = plan.filter((m) => !m.to);
  const trips = useMemo(() => (done ? items.map((t) => { const m = plan.find((x) => x.to && x.trip === t); return m ? { ...t, vehicle: m.to, driver: m.driver, moved: true } : t; }) : items), [items, plan, done]);
  const days = [...new Set(items.map((t) => t.date))].sort(), d = day || days[0];
  const cars = [...new Set(items.map((t) => t.vehicle))];
  const bad = new Set((done ? stuck : plan).map((m) => idOf(m.trip)));
  const wait = trips.filter((t) => t.status === "pending" && !bad.has(idOf(t)));
  const rec = (t, value) => ({ id: idOf(t), label: short(t.purpose), value: value || t.start });
  const t = trips.find((x) => idOf(x) === open);
  return (
    <Shell>
      <AgentHero agent="Admin agent" checked={items.length} checkedLabel="trips checked." need={bad.size + wait.length} needLabel="need you."
        stats={[{ label: "Cars and drivers", value: cars.length }, { label: "Double bookings", value: bad.size }]} />
      <AgentFindings bot="admin-bot" onOpen={setOpen} findings={[
        fix.length > 0 && !done && { key: "fix", tone: "red", title: "One car, two trips", value: fix.length, why: "These trips overlap with another trip on the same car. A free car with enough seats is ready.", records: fix.map((m) => rec(m.trip, `→ ${m.to.split(" · ")[0]}`)), action: "Use the suggested cars", run: () => setDone(true) },
        done && { key: "ok", tone: "green", title: "Cars changed", value: fix.length, why: "Each trip now has its own car and driver. Sample data: the change stays on this screen.", records: fix.map((m) => rec(m.trip, m.to.split(" · ")[0])), action: "Undo", run: () => setDone(false) },
        stuck.length > 0 && { key: "stuck", tone: "amber", title: "No free car at this time", value: stuck.length, why: "Every car with enough seats is out. Ask to change the time.", records: stuck.map((m) => rec(m.trip)), action: "Ask to change the time", ask: `No car is free for ${stuck.map((m) => m.trip.no).join(", ")}. Suggest another time.` },
        wait.length > 0 && { key: "wait", tone: "blue", title: "Waiting for approval", value: wait.length, why: "The car and driver are free. One approval confirms the trip.", records: wait.map((x) => rec(x)), action: "Show me these trips", ask: `Show the car bookings waiting for approval: ${wait.map((x) => x.no).join(", ")}` },
      ]} />
      <AgentTimeline title="Every car, hour by hour" onOpen={setOpen} now={d === today.day ? today.time : null}
        lanes={cars.map((c) => { const [a, b] = c.split(" · "); return { key: c, label: a, sub: `${b || ""} · ${items.find((x) => x.vehicle === c)?.driver || ""}`, blocks: trips.filter((x) => x.vehicle === c && x.date === d).map((x) => ({ id: idOf(x), start: x.start, end: x.end, label: short(x.purpose), tone: bad.has(idOf(x)) ? "red" : x.moved ? "green" : x.status === "pending" ? "amber" : "blue" })) }; })}>
        <DayTabs days={days} day={d} set={setDay} today={today.day} />
      </AgentTimeline>
      {t && <AgentSheet title={short(t.purpose)} sub={t.no} value={`${t.start}–${t.end}`} onClose={() => setOpen(null)}>
        <Facts rows={[["Purpose", t.purpose], ["Vehicle", t.vehicle], ["Driver", t.driver], ["Requester", t.requester], ["Passengers", t.passengers], ["Date", t.date]]} />
        <AskButton bot="admin-bot" text={`Tell me about car booking ${t.no}.`} onClose={() => setOpen(null)} />
      </AgentSheet>}
    </Shell>
  );
}

/* ── Rooms ────────────────────────────────────────────────────────── */
export function RoomDesk({ items }) {
  const today = nowPP(), [open, setOpen] = useState(null), [day, setDay] = useState(null);
  const days = [...new Set(items.map((t) => t.date))].sort(), d = day || days[0];
  const rooms = [...new Set(items.map((t) => t.room))].sort();
  const clash = items.filter((a) => items.some((b) => a !== b && a.room === b.room && overlaps(a, b)));
  const wait = items.filter((x) => x.status === "pending"), guests = items.filter((x) => x.external);
  const at = { date: today.day, start: today.time, end: `${pad(Math.min(23, +today.time.slice(0, 2) + 1))}:${today.time.slice(3)}` };
  const free = rooms.filter((r) => !items.some((x) => x.room === r && overlaps(x, at)));
  const rec = (x) => ({ id: idOf(x), label: short(x.subject), value: x.start });
  const m = items.find((x) => idOf(x) === open);
  return (
    <Shell>
      <AgentHero agent="Admin agent" checked={items.length} checkedLabel="room bookings checked." need={clash.length + wait.length} needLabel="need you."
        stats={[{ label: "Rooms free now", value: `${free.length}/${rooms.length}` }, { label: "Rooms booked twice", value: clash.length }]} />
      <AgentFindings bot="admin-bot" onOpen={setOpen} findings={[
        clash.length > 0 && { key: "clash", tone: "red", title: "One room, two meetings", value: clash.length, why: "These meetings overlap in the same room.", records: clash.map(rec), action: "Find another room", ask: `These meetings overlap: ${clash.map((x) => x.no).join(", ")}. Which room is free?` },
        wait.length > 0 && { key: "wait", tone: "amber", title: "Waiting for approval", value: wait.length, why: "The room is free at this time. One approval confirms the meeting.", records: wait.map(rec), action: "Show me these meetings", ask: `Show the meeting room bookings waiting for approval: ${wait.map((x) => x.no).join(", ")}` },
        guests.length > 0 && { key: "guest", tone: "blue", title: "Guests from outside", value: guests.reduce((a, x) => a + (x.attendees || 0), 0), why: "Prepare the gate pass before they arrive, so security knows who is coming.", records: guests.map(rec), action: "Prepare the gate passes", ask: `Prepare gate passes for the outside guests of ${guests.map((x) => x.no).join(", ")}.` },
      ]} />
      <AgentTimeline title="Every room, hour by hour" onOpen={setOpen} now={d === today.day ? today.time : null}
        lanes={rooms.map((r) => ({ key: r, label: r, sub: free.includes(r) ? "Free now" : "Busy now", blocks: items.filter((x) => x.room === r && x.date === d).map((x) => ({ id: idOf(x), start: x.start, end: x.end, label: short(x.subject), tone: clash.includes(x) ? "red" : x.status === "pending" ? "amber" : "blue" })) }))}>
        <DayTabs days={days} day={d} set={setDay} today={today.day} />
      </AgentTimeline>
      {m && <AgentSheet title={m.subject} sub={m.no} value={`${m.start}–${m.end}`} onClose={() => setOpen(null)}>
        <Facts rows={[["Room", m.room], ["Organizer", m.organizer], ["People", m.attendees], ["Date", m.date]]} />
        <AskButton bot="admin-bot" text={`Tell me about meeting ${m.no}.`} onClose={() => setOpen(null)} />
      </AgentSheet>}
    </Shell>
  );
}

/* ── Gate ─────────────────────────────────────────────────────────── */
export function GateDesk({ passes, cctv }) {
  const [open, setOpen] = useState(null);
  const of = (...ty) => passes.filter((p) => ty.includes(p.type));
  const rec = (p) => ({ id: idOf(p), label: String(p.item || p.who || "").split(/\s+[(×]/)[0], sub: p.purpose, value: p.time, flag: !!p.flag });
  const dead = (c) => c.type === "device-offline";
  const cam = (c) => ({ id: idOf(c), label: dead(c) ? "Camera has no picture" : "Camera alert", sub: c.camera || "", value: String(c.detectedAt || "").slice(11, 16), flag: true });
  const out = of("material-out").filter((p) => p.status === "open"), vis = of("visitor").filter((p) => p.status === "open"), late = passes.filter((p) => p.flag);
  const p = passes.find((x) => idOf(x) === open) || cctv.find((x) => idOf(x) === open);
  return (
    <Shell>
      <AgentHero agent="Admin agent" checked={passes.length} checkedLabel="gate movements checked." need={cctv.length + out.length} needLabel="need you."
        stats={[{ label: "Visitors inside", value: vis.length }, { label: "Trucks today", value: of("truck-in", "truck-out").length }]} />
      <AgentFindings bot="admin-bot" onOpen={setOpen} findings={[
        cctv.length > 0 && { key: "cam", tone: "red", title: cctv.every(dead) ? "A gate camera has no picture" : "The camera saw a problem", value: cctv.length, why: cctv.every(dead) ? "Nobody can see this gate now. Send a person there until the camera is back." : "Something at the gate does not match any pass. Send security to check.", records: cctv.map(cam), action: "Show the camera alert", ask: "Show the open CCTV alert at the gate." },
        out.length > 0 && { key: "out", tone: "amber", title: "Goods left, not closed", value: out.length, why: "These goods went out and the pass is still open. Close it, or check that they came back.", records: out.map(rec), action: "Check with the owner", ask: `Goods left on ${out.map((x) => x.no).join(", ")} and the pass is still open. Who has to close it?` },
        late.length > 0 && { key: "late", tone: "blue", title: "Late or sick today", value: late.length, why: "Their time at the gate goes to attendance, so nobody types it again.", records: late.map((x) => ({ ...rec(x), label: String(x.who).split(" (")[0] })), action: "Tell HR", ask: `Who arrived late or sick at the gate today? ${late.map((x) => x.no).join(", ")}` },
      ]} />
      <AgentFlow plain title="Everyone and everything through the gate" onOpen={setOpen} steps={[
        { key: "w", label: "Workers", tone: "green", records: of("worker-in", "worker-out").map((x) => ({ ...rec(x), label: String(x.who).split(" (")[0] })) },
        { key: "t", label: "Trucks", tone: "amber", records: of("truck-in", "truck-out").map((x) => ({ ...rec(x), label: x.plate || x.who, sub: x.item })) },
        { key: "m", label: "Materials", tone: "blue", records: of("material-in", "material-out").map(rec) },
        { key: "v", label: "Visitors", tone: "blue", records: of("visitor").map(rec) },
        { key: "s", label: "Security", tone: "red", records: cctv.map(cam) },
      ]} />
      {p && <AgentSheet title={p.who || cam(p).label} sub={p.no} value={p.time || ""} onClose={() => setOpen(null)}>
        <Facts rows={[["Item", p.item], ["Purpose", p.purpose || p.note], ["Host", p.host], ["Driver", p.driver], ["Plate", p.plate], ["Location", p.location || p.camera || p.zone]]} />
        <AskButton bot="admin-bot" text={`Tell me about ${p.no || "this camera alert"}.`} onClose={() => setOpen(null)} />
      </AgentSheet>}
    </Shell>
  );
}

/* ── Support tickets, with the machine QR ─────────────────────────── */
// Sample machines for the QR scan (demo): what a phone would read from the code on the machine.
const MACHINES = [
  { code: "AC-CUT-02", name: "Air conditioner, cutting room", nature: "Aircon", dept: "Production", last: -96, every: 90, by: "Sok Sopheak", note: "Filter cleaned, gas checked" },
  { code: "SEW-L3-R22", name: "Juki sewing machine, line 3", nature: "Repair", dept: "Production", last: -12, every: 30, by: "Mao Rithy", note: "Needle bar and oil changed" },
  { code: "UPS-SRV-01", name: "Server room UPS", nature: "Electric", dept: "IT", last: -201, every: 180, by: "Chhit Bunna", note: "Battery tested" },
];
const dayText = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export function TicketDesk({ tickets, onOpen, onRaise }) {
  const [scan, setScan] = useState(false), [m, setM] = useState(null);
  const isOpen = (t) => ["Open", "Assigned", "InProgress"].includes(t.status);
  const rec = (t) => ({ id: idOf(t), label: short(t.subject), sub: t.dept, value: t.urgency === "Normal" ? "" : t.urgency, flag: isOpen(t) && ["High", "Critical"].includes(t.urgency) });
  const live = tickets.filter(isOpen), risk = live.filter((t) => t.urgency === "Critical" || t.nature === "H&S"), nobody = live.filter((t) => !t.assignee), fixed = tickets.filter((t) => t.status === "Fixed");
  const pick = (id) => { const t = tickets.find((x) => idOf(x) === id); if (t) onOpen(t); };
  const late = m && -m.last > m.every;
  return (
    <div className="space-y-5 mb-6">
      <AgentHero agent="Admin agent" checked={tickets.length} checkedLabel="tickets checked." need={new Set([...risk, ...nobody, ...fixed].map(idOf)).size} needLabel="need you."
        stats={[{ label: "Still open", value: live.length }]}
        action={<button onClick={() => { setM(null); setScan(true); }} className="inline-flex items-center gap-2 rounded-xl bg-orange-700 hover:bg-orange-600 px-4 py-3 text-[14px] font-bold"><ScanLine size={18} aria-hidden="true" /><span>Scan a machine</span></button>} />
      <AgentFindings bot="admin-bot" onOpen={pick} findings={[
        risk.length > 0 && { key: "risk", tone: "red", title: "Safety first", value: risk.length, why: "Critical, or a danger to people. These go before everything else.", records: risk.map(rec), action: "Push these first", ask: `What is the status of ${risk.map((t) => t.no).join(", ")}? These are critical or a safety risk.` },
        nobody.length > 0 && { key: "nobody", tone: "amber", title: "Nobody has it yet", value: nobody.length, why: "No one is assigned, so no one will fix it.", records: nobody.map(rec), action: "Suggest who can fix it", ask: `Who can take ${nobody.map((t) => t.no).join(", ")}?` },
        fixed.length > 0 && { key: "fixed", tone: "green", title: "Fixed, please check", value: fixed.length, why: "The repair is done. Close the ticket if it works.", records: fixed.map(rec), action: "Ask the reporters", ask: `Ask the people who reported ${fixed.map((t) => t.no).join(", ")} if the repair works.` },
      ]} />
      <AgentFlow title="Where every ticket is now" onOpen={pick} steps={[["Open", "Open", "red"], ["Assigned", "Assigned", "amber"], ["InProgress", "In Progress", "blue"], ["Fixed", "Fixed", "green"], ["Closed", "Closed", "green"]].map(([k, label, tone]) => ({ key: k, label, tone, records: tickets.filter((t) => t.status === k).map(rec) }))} />
      {scan && <AgentSheet title={m ? m.name : "Scan a machine"} sub={m ? m.code : "Point the phone at the QR code on the machine."} value="" onClose={() => setScan(false)}>
        {!m ? <><div className="mt-5 grid sm:grid-cols-3 gap-3">{MACHINES.map((x) => (
          <button key={x.code} onClick={() => setM(x)} className="rounded-2xl ring-1 ring-slate-200 hover:ring-orange-400 hover:ring-2 p-4 text-center">
            <QRCodeSVG value={x.code} size={96} level="M" className="mx-auto" /><div className="mt-3 text-[14px] font-bold text-slate-800">{x.name}</div></button>))}</div>
          <p className="mt-4 text-[13px] text-slate-500">Sample machines. Tap a code to scan it.</p></>
          : <><div className={`mt-5 rounded-xl px-4 py-3 text-[15px] font-bold ${late ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"}`}>{late ? "Maintenance is late. This may be why it broke." : "Maintenance is on time."}</div>
            <Facts rows={[["Last maintenance", dayText(m.last)], ["Next maintenance", dayText(m.last + m.every)], ["Done by", m.by], ["Work done", m.note]]} />
            <button onClick={() => { setScan(false); onRaise(m); }} className="mt-6 w-full rounded-xl bg-orange-700 hover:bg-orange-600 text-white font-bold text-[15px] py-3">Raise a ticket for this machine</button></>}
      </AgentSheet>}
    </div>
  );
}
/* ── Speak Up ─────────────────────────────────────────────────────── */
export function SpeakDesk({ items }) {
  const [open, setOpen] = useState(null);
  const rec = (x) => ({ id: idOf(x), label: x.subject, sub: x.category, value: x.line === "shared" ? "" : x.line, flag: x.priority === "high" && !["resolved", "closed"].includes(x.status) });
  const wait = items.filter((x) => x.status === "open" || x.status === "reviewing"), high = items.filter((x) => x.priority === "high");
  const by = {}; items.forEach((x) => { (by[x.category] = by[x.category] || []).push(x); });
  const top = Object.entries(by).filter(([k]) => k !== "Other").sort((a, b) => b[1].length - a[1].length)[0];
  const highOpen = high.filter((x) => wait.includes(x));
  const it = items.find((x) => idOf(x) === open);
  return (
    <Shell>
      <AgentHero agent="HR agent" checked={items.length} checkedLabel="reports read." need={wait.length} needLabel="need you."
        stats={[{ label: "Solved", value: `${items.length - wait.length}/${items.length}` }, { label: "Names shown", value: 0 }]} />
      <AgentFindings bot="hr-bot" onOpen={setOpen} findings={[
        high.length > 0 && { key: "high", tone: highOpen.length ? "red" : "green", title: "Serious reports", value: high.length, why: highOpen.length ? "Harassment, danger or unpaid work. Answer these today." : "Harassment, danger or unpaid work. All of them are solved.", records: high.map(rec), action: "Check it does not come back", ask: "Show the high priority Speak Up cases and what was done." },
        wait.length > 0 && { key: "wait", tone: "amber", title: "Waiting for an answer", value: wait.length, why: "The worker sees the answer under the hidden name.", records: wait.map(rec), action: "Prepare an answer", ask: `Prepare a kind answer for ${wait.map((x) => x.no).join(", ")}.` },
        top && top[1].length > 1 && { key: "top", tone: "blue", title: "The same subject comes back", value: top[1].length, why: "More than one worker wrote about this. Fix the cause, not only the case.", records: top[1].map(rec), action: "Find the cause", ask: `Several Speak Up cases are about ${top[0]}. What is the common cause?` },
      ]} />
      <AgentFlow title="Where every report is now" onOpen={setOpen} steps={[["open", "Open", "red"], ["reviewing", "Reviewing", "amber"], ["resolved", "Resolved", "green"], ["closed", "Closed", "green"]].map(([k, label, tone]) => ({ key: k, label, tone, records: items.filter((x) => x.status === k).map(rec) }))} />
      {it && <AgentSheet title={it.subject} sub={it.no} value="" onClose={() => setOpen(null)}>
        <div className="mt-4 rounded-xl bg-slate-900 text-white px-5 py-4 flex items-center gap-4"><span className="text-[13px] text-slate-300">Hidden name</span><span className="text-[20px] font-black font-mono">{it.alias}</span></div>
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-[15px] text-slate-800">{it.body}</p>
        <Facts rows={[["Category", it.category], ["Line", it.line], ["Priority", it.priority], ["Answer", it.resolution]]} />
        <AskButton bot="hr-bot" text={`Tell me about Speak Up case ${it.no}.`} onClose={() => setOpen(null)} />
      </AgentSheet>}
    </Shell>
  );
}

/* ── Temporary workers ────────────────────────────────────────────── */
export function TempDesk({ rows, stageOf, onOpen }) {
  const today = new Date(new Date().toDateString()).getTime();
  const people = (r) => r.male + r.female, inDays = (r) => Math.round((new Date(`${r.startDate}T00:00`) - today) / 864e5);
  const cost = (r) => people(r) * (r.hourlyRate || 0) * 8 * Math.round(((new Date(r.endDate) - new Date(r.startDate)) / 864e5 + 1) * (6 / 7));
  const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const waiting = rows.filter((r) => ["hrCheck", "hrApproval", "gm"].includes(stageOf(r)));
  const soon = waiting.filter((r) => inDays(r) <= 2), later = waiting.filter((r) => !soon.includes(r));
  const rec = (r) => ({ id: r.no, label: r.department, sub: r.shift, value: `+${people(r)}`, flag: soon.includes(r) });
  const sum = (xs, f) => xs.reduce((a, r) => a + f(r), 0);
  const pick = (id) => onOpen(rows.find((r) => r.no === id));
  return (
    <div className="space-y-5 mb-5">
      <AgentHero agent="HR agent" checked={rows.length} checkedLabel="requests checked." need={waiting.length} needLabel="need you."
        stats={[{ label: "Workers waiting for approval", value: sum(waiting, people) }, { label: "Cost if all are approved", value: usd(sum(waiting, cost)) }]} />
      <AgentFindings bot="hr-bot" onOpen={pick} findings={[
        soon.length > 0 && { key: "soon", tone: "red", title: "Work starts in 2 days or less", value: sum(soon, people), why: "These lines need people now, and the request is not approved yet. Tap one to approve it.", records: soon.map(rec), action: "Remind the approver", ask: `Temporary worker requests ${soon.map((r) => r.no).join(", ")} start soon. Who still has to approve them?` },
        later.length > 0 && { key: "later", tone: "amber", title: "Waiting for approval", value: sum(later, people), why: "There is still time. Tap one to see the reason and the cost.", records: later.map(rec), action: "Show me these requests", ask: `Show temporary worker requests ${later.map((r) => r.no).join(", ")}.` },
      ]} />
      <AgentFlow title="Where every request is now" onOpen={pick} steps={[["hrCheck", "HR check", "amber"], ["hrApproval", "HR approval", "blue"], ["gm", "Manager", "blue"], ["approved", "Approved", "green"], ["rejected", "Rejected", "red"]].map(([k, label, tone]) => ({ key: k, label, tone, records: rows.filter((r) => stageOf(r) === k).map(rec) }))} />
    </div>
  );
}
