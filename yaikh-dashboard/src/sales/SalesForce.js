/* Sales Force (Gamini 2026-12-17) — part 1 of Sales: each prospect company moves through 5 stages
 *   1 First contact → 2 Presentation (recorded, M4 notes km/en/zh, follow-ups) → 3 Demo / hands-on (same)
 *   → 4 Test demo on <company>.yaikh.com (a record only) → 5 Billing from IEWS (demo) → Payment received.
 * Tabs: board | list | meetings | domains | billing. Click any company for its card with the whole timeline.
 * API /api/sales/force (+ /audio, /ai for recordings). Fake companies only. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, LayoutGrid, List, CalendarClock, Globe, Receipt, CheckCircle2, Circle, ChevronRight, Download, Users } from "lucide-react";
import { Shell, Kpi, Card, Modal, FormModal, Chip, Th, Td, Table, Search, match, money0, kmoney, dLabel, inputCls, addDays, daysBetween, useTab } from "./shared";
import { useForce, SF_STAGE_META, stageMeta, coOf, coName, followupsOf, CT_TYPE } from "./force";

const LANGS = [["km", "ខ្មែរ"], ["en", "English"], ["zh", "中文"]];
const AI_LABEL = {
  waiting_m4: ["Saved — M4 notes switched off", "bg-slate-50 text-slate-600 border-slate-200"],
  queued: ["Queued on the M4", "bg-amber-50 text-amber-700 border-amber-200"],
  transcribing: ["Transcribing…", "bg-indigo-50 text-indigo-700 border-indigo-200"],
  summarising: ["Summarising…", "bg-violet-50 text-violet-700 border-violet-200"],
  done: ["Notes ready", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  failed: ["M4 could not make the notes", "bg-rose-50 text-rose-700 border-rose-200"],
};
const BUSY = ["queued", "transcribing", "summarising"];

export default function SalesForce() {
  const { data, err, reload, create, patch } = useForce();
  const [tab, setTab, params] = useTab("board");
  const [q, setQ] = useState("");
  const [card, setCard] = useState(params.get("co") || null);
  const [meet, setMeet] = useState(null);
  const [adding, setAdding] = useState(false);
  const [schedule, setSchedule] = useState(null); // {company, kind}
  const today = data?.today;

  const cos = useMemo(() => (data?.companies || []).filter((c) => match(q, c.name, c.city, c.industry, c.owner, c.contact?.name, c.domain?.domain)), [data, q]);
  const fu = useMemo(() => followupsOf(data), [data]);
  const openFu = fu.filter((f) => f.status === "open");
  const meetings = data?.meetings || [];
  const invoices = data?.invoices || [];
  const domains = (data?.companies || []).filter((c) => c.domain);

  const tabs = [
    ["board", <span className="flex items-center gap-1"><LayoutGrid size={14} /> Board</span>, data?.companies?.length],
    ["list", <span className="flex items-center gap-1"><List size={14} /> List</span>],
    ["meetings", <span className="flex items-center gap-1"><CalendarClock size={14} /> Meetings & follow-ups</span>, meetings.filter((m) => m.status === "scheduled").length + openFu.length],
    ["domains", <span className="flex items-center gap-1"><Globe size={14} /> Test domains</span>, domains.filter((c) => c.stage === "test").length],
    ["billing", <span className="flex items-center gap-1"><Receipt size={14} /> Billing & payments</span>, invoices.filter((v) => v.status !== "paid").length],
  ];

  return (
    <Shell
      title="Sales Force" km="កម្លាំងលក់" sub="Part 1 · every prospect from first contact to payment received · TEST FACTORY CO LTD"
      tabs={tabs} tab={tab} onTab={setTab} err={err} onRetry={reload} loading={!data}
      right={<><Search value={q} onChange={setQ} placeholder="Search company, owner, domain…" /><button onClick={() => setAdding(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold flex items-center gap-1"><Plus size={15} /> First contact</button></>}
    >
      {data && tab === "board" && <Board d={data} cos={cos} openFu={openFu} onOpen={setCard} />}
      {data && tab === "list" && <ListView d={data} cos={cos} onOpen={setCard} />}
      {data && tab === "meetings" && <Meetings d={data} q={q} openFu={openFu} onMeet={setMeet} onOpen={setCard} patch={patch} />}
      {data && tab === "domains" && <Domains d={data} q={q} onOpen={setCard} />}
      {data && tab === "billing" && <Billing d={data} q={q} onOpen={setCard} patch={patch} />}

      {card && data && coOf(data, card) && (
        <CompanyCard d={data} co={coOf(data, card)} onClose={() => setCard(null)} onMeet={(no) => { setCard(null); setMeet(no); }} patch={patch}
          onSchedule={(kind) => setSchedule({ company: card, kind })} />
      )}
      {meet && data && meetings.find((m) => m.no === meet) && (
        <MeetingCard d={data} m={meetings.find((m) => m.no === meet)} onClose={() => setMeet(null)} patch={patch} reload={reload} onOpen={(c) => { setMeet(null); setCard(c); }} />
      )}
      {adding && (
        <FormModal title="New prospect · first contact" onClose={() => setAdding(false)} saveLabel="Save first contact"
          initial={{ date: today, source_kind: "direct", owner: data.team?.[0]?.name }}
          fields={[
            { k: "name", label: "Company", required: true, wide: true }, { k: "industry", label: "Industry" }, { k: "city", label: "City / province" },
            { k: "workers", label: "Workers", type: "number" }, { k: "person", label: "Contact person", required: true }, { k: "role", label: "Role" }, { k: "phone", label: "Phone" },
            { k: "source_kind", label: "Source", options: [["direct", "Direct contact"], ["event", "Event"], ["referral", "Referral by a client"]] },
            { k: "source_detail", label: "Event / how" },
            { k: "referrer", label: "Referred by (client)", options: (data.companies || []).filter((c) => c.plan).map((c) => [c.code, c.name]) },
            { k: "channel", label: "Channel", options: ["Phone", "Email", "Telegram", "Walk-in visit", "Event booth", "Video call"] },
            { k: "owner", label: "Owner (sales rep)", options: (data.team || []).map((t) => t.name) }, { k: "date", label: "Date", type: "date" },
            { k: "notes", label: "Notes", wide: true }, { k: "next_step", label: "Next step", wide: true },
          ]}
          onSave={async (v) => { const it = await create("companies", v); setCard(it.code); }} />
      )}
      {schedule && (
        <FormModal title={`Schedule ${schedule.kind === "demo" ? "the demo (meeting 3)" : "the first presentation"} · ${coName(data, schedule.company)}`} onClose={() => setSchedule(null)} saveLabel="Schedule"
          initial={{ company: schedule.company, kind: schedule.kind, date: addDays(today, 3), time: "10:00", online: "no", attendees: `${coOf(data, schedule.company)?.contact?.name || ""}, ${coOf(data, schedule.company)?.owner || ""}` }}
          fields={[
            { k: "kind", label: "Meeting", options: [["presentation", "First presentation"], ["demo", "Demo · hands-on"]] }, { k: "date", label: "Date", type: "date", required: true },
            { k: "time", label: "Time", type: "time" }, { k: "online", label: "Online?", options: [["no", "In person"], ["yes", "Online"]] },
            { k: "place", label: "Place / link", wide: true }, { k: "attendees", label: "Attendees (comma separated)", wide: true },
          ]}
          onSave={async (v) => { const it = await create("meetings", { ...v, online: v.online === "yes" }); setMeet(it.no); }} />
      )}
    </Shell>
  );
}

/* ───────── board: 5 stage columns ───────── */
function stageLine(d, c) {
  const today = d.today;
  if (c.stage === "contact") return [c.source?.kind === "referral" ? "Referral" : c.source?.kind === "event" ? "Event" : "Direct", c.first_contact?.next_step || "—"];
  if (c.stage === "presentation" || c.stage === "demo") {
    const m = (d.meetings || []).filter((x) => x.company === c.code && x.kind === c.stage).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!m) return ["To schedule", "No meeting yet"];
    if (m.status === "scheduled") return [`${dLabel(m.date).slice(0, 6)} ${m.time}`, m.online ? "Online" : m.place];
    const open = (m.followups || []).filter((f) => f.status === "open").length;
    return ["Notes ready", open ? `${open} follow-up${open > 1 ? "s" : ""} open` : "Follow-ups complete"];
  }
  if (c.stage === "test") {
    const left = c.domain?.test_to ? daysBetween(today, c.domain.test_to) : null;
    return [c.domain?.status || "requested", left == null ? c.domain?.domain : left < 0 ? `ended ${-left}d ago` : `${left} days left`];
  }
  const inv = (d.invoices || []).filter((v) => v.company === c.code);
  const late = inv.filter((v) => v.status === "overdue").length;
  const last = inv.filter((v) => v.receipt).sort((a, b) => b.receipt.date.localeCompare(a.receipt.date))[0];
  return [late ? `${late} overdue` : "Paid ✓", last ? `Paid ${dLabel(last.receipt.date).slice(0, 6)} · ${kmoney(last.receipt.amount)}` : "Awaiting first payment"];
}

function Board({ d, cos, openFu, onOpen }) {
  const today = d.today;
  const subs = (d.companies || []).filter((c) => c.plan);
  const mrr = subs.reduce((a, c) => a + (c.plan?.fee_mo || 0), 0);
  const weekMeet = (d.meetings || []).filter((m) => m.status === "scheduled" && m.date >= today && m.date <= addDays(today, 7)).length;
  const lateFu = openFu.filter((f) => f.due < today).length;
  const overdue = (d.invoices || []).filter((v) => v.status === "overdue");
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <Kpi icon={Users} label="Companies in Sales Force" value={d.companies.length} sub={`${subs.length} paying · ${d.companies.length - subs.length} in the pipeline`} c="text-indigo-600" />
        <Kpi icon={CalendarClock} label="Meetings in 7 days" value={weekMeet} sub={`${openFu.length} follow-ups open · ${lateFu} late`} c="text-blue-600" />
        <Kpi icon={Globe} label="Test domains live" value={(d.companies || []).filter((c) => c.stage === "test" && ["issued", "active"].includes(c.domain?.status)).length} sub="<company>.yaikh.com" c="text-amber-600" />
        <Kpi icon={Receipt} label="Monthly subscriptions" value={kmoney(mrr)} sub={`${overdue.length} invoices overdue · ${kmoney(overdue.reduce((a, v) => a + v.amount, 0))}`} c="text-emerald-600" />
      </div>
      <div className="grid grid-cols-5 m-kanban m-keep gap-2 items-start">
        {SF_STAGE_META.map((s) => {
          const list = cos.filter((c) => c.stage === s.k);
          return (
            <div key={s.k} className="rounded-xl bg-white border border-slate-200 min-w-0">
              <div className="px-2.5 py-2 border-b border-slate-100">
                <div className={`h-1 rounded-full ${s.bar} mb-1.5`} />
                <div className="flex items-center justify-between gap-1"><span className="text-xs font-black text-slate-700 truncate">{s.n} · {s.label}</span><span className="text-[11px] font-black text-slate-500 bg-slate-100 rounded-full px-1.5">{list.length}</span></div>
                <div className="text-[10px] text-slate-400 truncate">{s.km}</div>
              </div>
              <div className="p-1.5 space-y-1.5 max-h-[calc(100vh-300px)] overflow-y-auto">
                {list.map((c) => {
                  const [a, b] = stageLine(d, c);
                  return (
                    <button key={c.code} onClick={() => onOpen(c.code)} className="w-full text-left rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 px-2 py-1.5">
                      <div className="text-[12px] font-bold text-slate-800 leading-tight line-clamp-2">{c.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{c.city} · {c.workers?.toLocaleString()} workers · {c.owner}</div>
                      <div className="mt-1 flex items-center gap-1 min-w-0"><Chip tone={/overdue|ended|expired/.test(a + b) ? "rose" : s.tone}>{a}</Chip><span className="text-[10px] text-slate-500 truncate">{b}</span></div>
                    </button>
                  );
                })}
                {!list.length && <div className="text-[11px] text-slate-400 text-center py-4">None</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ d, cos, onOpen }) {
  const [stage, setStage] = useState("all");
  const rows = cos.filter((c) => stage === "all" || c.stage === stage).sort((a, b) => SF_STAGE_META.findIndex((s) => s.k === b.stage) - SF_STAGE_META.findIndex((s) => s.k === a.stage) || a.name.localeCompare(b.name));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1">
        {[["all", "All", cos.length], ...SF_STAGE_META.map((s) => [s.k, `${s.n} · ${s.label}`, cos.filter((c) => c.stage === s.k).length])].map(([k, l, n]) => (
          <button key={k} onClick={() => setStage(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${stage === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l} <span className="opacity-60">{n}</span></button>
        ))}
      </div>
      <Table head={<><Th>Company</Th><Th>Stage</Th><Th>Source</Th><Th>Owner</Th><Th>NDA</Th><Th>Now</Th><Th right>Plan / mo</Th></>} empty={!rows.length && "No companies."}>
        {rows.map((c) => {
          const [a, b] = stageLine(d, c);
          const sm = stageMeta(c.stage);
          return (
            <tr key={c.code} onClick={() => onOpen(c.code)} className="hover:bg-slate-50 cursor-pointer">
              <Td><div className="font-bold text-slate-800">{c.name}</div><div className="text-[10px] text-slate-400">{c.code} · {c.industry} · {c.city}</div></Td>
              <Td><Chip tone={sm.tone}>{sm.n} · {sm.label}</Chip></Td>
              <Td className="max-w-[180px]"><div className="truncate">{c.source?.kind === "referral" ? c.source.detail : c.source?.kind === "event" ? c.source.detail : `Direct · ${c.source?.detail || ""}`}</div></Td>
              <Td>{c.owner}</Td>
              <Td><Chip s={c.nda?.status}>{c.nda?.status === "none" ? "—" : c.nda?.status}</Chip></Td>
              <Td className="max-w-[220px]"><div className="truncate"><b>{a}</b> · {b}</div></Td>
              <Td right>{c.plan ? money0(c.plan.fee_mo) : "—"}</Td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

/* ───────── meetings + follow-ups ───────── */
function Meetings({ d, q, openFu, onMeet, onOpen, patch }) {
  const today = d.today;
  const [kind, setKind] = useState("all");
  const rows = (d.meetings || []).filter((m) => (kind === "all" || m.kind === kind) && match(q, coName(d, m.company), m.place, m.attendees?.join(" ")))
    .sort((a, b) => (a.status === "scheduled") !== (b.status === "scheduled") ? (a.status === "scheduled" ? -1 : 1) : a.status === "scheduled" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  const fus = openFu.filter((f) => match(q, coName(d, f.company), f.task, f.owner)).sort((a, b) => a.due.localeCompare(b.due));
  return (
    <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-3 items-start">
      <div className="space-y-2">
        <div className="flex gap-1">
          {[["all", "All meetings"], ["presentation", "2 · Presentations"], ["demo", "3 · Demos"]].map(([k, l]) => (
            <button key={k} onClick={() => setKind(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${kind === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l}</button>
          ))}
        </div>
        <Table head={<><Th>When</Th><Th>Company</Th><Th>Meeting</Th><Th>Status</Th><Th>Notes</Th></>} empty={!rows.length && "No meetings."}>
          {rows.map((m) => (
            <tr key={m.no} onClick={() => onMeet(m.no)} className="hover:bg-slate-50 cursor-pointer">
              <Td><div className="font-bold">{dLabel(m.date)}</div><div className="text-[10px] text-slate-400">{m.time} · {m.online ? "Online" : "In person"}</div></Td>
              <Td className="max-w-[200px]"><div className="truncate font-semibold text-slate-700">{coName(d, m.company)}</div><div className="text-[10px] text-slate-400 truncate">{m.attendees?.join(", ")}</div></Td>
              <Td><Chip tone={m.kind === "demo" ? "violet" : "blue"}>{m.kind === "demo" ? "3 · Demo" : "2 · Presentation"}</Chip></Td>
              <Td><Chip s={m.status === "done" ? "complete" : m.status}>{m.status === "scheduled" && m.date < today ? "to record" : m.status}</Chip></Td>
              <Td>{m.transcript?.status === "ready" ? <span className="text-emerald-700 font-bold">{m.transcript.summary?.length} points</span> : m.audio || m.ai ? <span className="text-amber-700">M4…</span> : <span className="text-slate-400">—</span>}</Td>
            </tr>
          ))}
        </Table>
      </div>
      <Card title="Follow-ups open" sub={`${fus.length} · ${fus.filter((f) => f.due < today).length} late`}>
        <div className="space-y-1.5 max-h-[calc(100vh-280px)] overflow-y-auto">
          {fus.map((f) => (
            <div key={f.no} className={`rounded-lg border px-2 py-1.5 ${f.due < today ? "border-rose-200 bg-rose-50/50" : "border-slate-200"}`}>
              <div className="flex items-start gap-2">
                <button title="Mark complete" onClick={() => patch("meetings", f.meeting, {}, { fno: f.no, fstatus: "complete" })} className="mt-0.5 text-slate-400 hover:text-emerald-600"><Circle size={15} /></button>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800">{f.task}</div>
                  <button onClick={() => onOpen(f.company)} className="text-[10px] text-indigo-600 hover:underline truncate block max-w-full text-left">{coName(d, f.company)}</button>
                  <div className="text-[10px] text-slate-500">{f.owner} · due {dLabel(f.due)}{f.due < today ? ` · ${daysBetween(f.due, today)}d late` : ""}</div>
                </div>
              </div>
            </div>
          ))}
          {!fus.length && <div className="text-xs text-slate-400 text-center py-4">Nothing open.</div>}
        </div>
      </Card>
    </div>
  );
}

/* ───────── test domains (records only — no DNS) ───────── */
function Domains({ d, q, onOpen }) {
  const today = d.today;
  const [show, setShow] = useState("test");
  const rows = (d.companies || []).filter((c) => c.domain && (show === "all" || (show === "test" ? c.stage === "test" : c.stage === "billing")) && match(q, c.name, c.domain.domain));
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        {[["test", "4 · Testing now"], ["live", "Paying clients (live)"], ["all", "All domains"]].map(([k, l]) => (
          <button key={k} onClick={() => setShow(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${show === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l}</button>
        ))}
        <span className="ml-auto text-[11px] text-slate-400">Each client tests on its own name: <b className="text-slate-600">company.yaikh.com</b> · a record only, no DNS is made here</span>
      </div>
      <Table head={<><Th>Domain</Th><Th>Company</Th><Th>Status</Th><Th>Issued</Th><Th>Test period</Th><Th right>Users</Th><Th>Meeting notes</Th></>} empty={!rows.length && "No domains."}>
        {rows.map((c) => {
          const dm = c.domain;
          const left = dm.test_to ? daysBetween(today, dm.test_to) : null;
          return (
            <tr key={c.code} onClick={() => onOpen(c.code)} className="hover:bg-slate-50 cursor-pointer">
              <Td><span className="font-mono font-bold text-indigo-700">{dm.domain}</span></Td>
              <Td className="max-w-[180px]"><div className="truncate font-semibold">{c.name}</div><div className="text-[10px] text-slate-400">{c.owner}</div></Td>
              <Td><Chip s={dm.status}>{dm.live ? "live" : dm.status}</Chip></Td>
              <Td>{dLabel(dm.issued)}</Td>
              <Td>{dm.test_from ? <>{dLabel(dm.test_from).slice(0, 6)} → {dLabel(dm.test_to)}{c.stage === "test" && left != null && <div className={`text-[10px] font-bold ${left < 0 ? "text-rose-600" : left <= 7 ? "text-amber-600" : "text-slate-400"}`}>{left < 0 ? `ended ${-left} days ago` : `${left} days left`}</div>}</> : "—"}</Td>
              <Td right>{dm.users_invited}</Td>
              <Td className="max-w-[260px]"><div className="truncate text-slate-600">{(dm.notes || []).slice(-1)[0] || "—"}</div></Td>
            </tr>
          );
        })}
      </Table>
    </div>
  );
}

/* ───────── billing: IEWS invoices → Accounting records the payment → Payment received ───────── */
function Billing({ d, q, onOpen, patch }) {
  const today = d.today;
  const [f, setF] = useState("open");
  const [pay, setPay] = useState(null);
  const inv = d.invoices || [];
  const rows = inv.filter((v) => (f === "all" || (f === "open" ? v.status !== "paid" : v.status === f)) && match(q, coName(d, v.company), v.no, v.receipt?.no))
    .sort((a, b) => ["overdue", "unpaid", "paid"].indexOf(a.status) - ["overdue", "unpaid", "paid"].indexOf(b.status) || b.date.localeCompare(a.date) || a.company.localeCompare(b.company));
  const sum = (xs) => xs.reduce((a, v) => a + v.amount, 0);
  const yr = today.slice(0, 4);
  const y = inv.filter((v) => v.date.startsWith(yr));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        <Kpi label={`Invoiced ${yr}`} value={kmoney(sum(y))} sub={`${y.length} invoices · Source: IEWS (demo)`} c="text-slate-800" small />
        <Kpi label="Payments received" value={kmoney(sum(y.filter((v) => v.status === "paid")))} sub={`${y.filter((v) => v.status === "paid").length} receipts from Accounting`} c="text-emerald-600" small />
        <Kpi label="Unpaid (not yet due)" value={kmoney(sum(inv.filter((v) => v.status === "unpaid")))} sub={`${inv.filter((v) => v.status === "unpaid").length} invoices`} c="text-amber-600" small />
        <Kpi label="Overdue" value={kmoney(sum(inv.filter((v) => v.status === "overdue")))} sub={`${inv.filter((v) => v.status === "overdue").length} invoices`} c="text-rose-600" small />
      </div>
      <div className="flex items-center gap-1">
        {[["open", "Unpaid + overdue"], ["overdue", "Overdue"], ["unpaid", "Unpaid"], ["paid", "Paid"], ["all", "All"]].map(([k, l]) => (
          <button key={k} onClick={() => setF(k)} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${f === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{l}</button>
        ))}
        <span className="ml-auto text-[11px] text-slate-400">Invoices are made in IEWS accounting and shown here. When Accounting records the payment, the client's last step shows <b className="text-emerald-700">Payment received ✓</b>.</span>
      </div>
      <Table head={<><Th>Invoice</Th><Th>Client</Th><Th>Period</Th><Th right>Amount</Th><Th>Due</Th><Th>Status</Th><Th>Payment received</Th></>} empty={!rows.length && "No invoices."}>
        {rows.map((v) => (
          <tr key={v.no} className="hover:bg-slate-50">
            <Td><div className="font-mono font-bold text-slate-700">{v.no}</div><div className="text-[10px] text-slate-400">Source: {v.source}</div></Td>
            <Td className="max-w-[200px]"><button onClick={() => onOpen(v.company)} className="truncate block max-w-full text-left font-semibold text-indigo-700 hover:underline">{coName(d, v.company)}</button></Td>
            <Td>{v.period}</Td>
            <Td right className="font-bold">{money0(v.amount)}</Td>
            <Td>{dLabel(v.due)}{v.status === "overdue" && <div className="text-[10px] font-bold text-rose-600">{daysBetween(v.due, today)} days late</div>}</Td>
            <Td><Chip s={v.status} /></Td>
            <Td>{v.receipt ? <span className="text-emerald-700 font-semibold flex items-center gap-1"><CheckCircle2 size={13} /> {dLabel(v.receipt.date)} · {v.receipt.no}</span>
              : <button onClick={() => setPay(v)} className="px-2 py-0.5 rounded-md border border-emerald-300 text-emerald-700 text-[11px] font-bold hover:bg-emerald-50">Accounting: record payment</button>}</Td>
          </tr>
        ))}
      </Table>
      {pay && (
        <FormModal title={`Record payment · ${pay.no} · ${coName(d, pay.company)}`} onClose={() => setPay(null)} saveLabel="Payment received"
          initial={{ amount: pay.amount, date: today, method: "Bank transfer (ABA)" }}
          fields={[{ k: "amount", label: "Amount (USD)", type: "number", required: true }, { k: "date", label: "Received on", type: "date", required: true }, { k: "method", label: "Method", options: ["Bank transfer (ABA)", "Bank transfer (ACLEDA)", "Bank transfer (TT)", "Cash", "Cheque"], wide: true }]}
          onSave={(v) => patch("invoices", pay.no, {}, { pay: { amount: Number(v.amount), date: v.date, method: v.method } })} />
      )}
    </div>
  );
}

/* ───────── company card: the whole timeline across the 5 stages ───────── */
function Step({ n, title, km, done, now, children, action }) {
  return (
    <div className="relative pl-9 pb-3">
      <div className={`absolute left-0 top-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${done ? "bg-emerald-500 text-white" : now ? "bg-indigo-600 text-white ring-4 ring-indigo-100" : "bg-slate-100 text-slate-400"}`}>{done ? "✓" : n}</div>
      <div className="absolute left-[13px] top-7 bottom-0 w-px bg-slate-200" />
      <div className="flex items-center justify-between gap-2"><div className="text-sm font-black text-slate-800">{title} <span className="text-[11px] font-bold text-slate-400">{km}</span></div>{action}</div>
      <div className="mt-1 text-xs text-slate-600">{children}</div>
    </div>
  );
}

function CompanyCard({ d, co, onClose, onMeet, patch, onSchedule }) {
  const today = d.today;
  const idx = SF_STAGE_META.findIndex((s) => s.k === co.stage);
  const ms = (d.meetings || []).filter((m) => m.company === co.code);
  const inv = (d.invoices || []).filter((v) => v.company === co.code).sort((a, b) => b.date.localeCompare(a.date));
  const cts = (d.contracts || []).filter((c) => c.company === co.code);
  const paidLast = inv.find((v) => v.receipt);
  const [msg, setMsg] = useState("");
  const act = async (fn) => { setMsg(""); try { await fn(); } catch (e) { setMsg(e.message); } };
  const doneOf = (k) => co.stage_done?.[k];
  const meetBlock = (kind) => {
    const list = ms.filter((m) => m.kind === kind).sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) return <span className="text-slate-400">Not scheduled yet.</span>;
    return list.map((m) => {
      const open = (m.followups || []).filter((f) => f.status === "open").length;
      return (
        <button key={m.no} onClick={() => onMeet(m.no)} className="w-full text-left rounded-lg border border-slate-200 hover:border-indigo-300 px-2 py-1.5 mb-1">
          <div className="flex items-center gap-2"><b>{dLabel(m.date)} {m.time}</b><span className="text-slate-400 truncate">{m.online ? "Online" : m.place}</span><Chip s={m.status === "done" ? "complete" : m.status}>{m.status}</Chip><ChevronRight size={14} className="ml-auto text-slate-400" /></div>
          {m.transcript?.summary?.length > 0 && <ul className="mt-1 list-disc pl-4 text-slate-600">{m.transcript.summary.slice(0, 3).map((p, i) => <li key={i}>{p.en}</li>)}</ul>}
          {(m.followups || []).length > 0 && <div className="mt-1 text-[11px] text-slate-500">Follow-ups: {(m.followups || []).length - open} complete{open ? `, ${open} open` : ""}</div>}
        </button>
      );
    });
  };
  return (
    <Modal title={`${co.name} · ${co.code}`} onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <Chip tone={stageMeta(co.stage).tone}>Stage {stageMeta(co.stage).n} · {stageMeta(co.stage).label}</Chip>
        <span className="text-slate-500">{co.industry} · {co.city} · {co.workers?.toLocaleString()} workers</span>
        <span className="text-slate-500">Contact: <b className="text-slate-700">{co.contact?.name}</b>, {co.contact?.role}</span>
        <span className="text-slate-500">Owner: <b className="text-slate-700">{co.owner}</b></span>
        <label className="ml-auto flex items-center gap-1 text-slate-500">NDA
          <select value={co.nda?.status || "none"} onChange={(e) => act(() => patch("companies", co.code, { nda_status: e.target.value }))} className={`${inputCls} py-0.5 text-xs`}>
            <option value="none">not sent</option><option value="sent">sent</option><option value="signed">signed</option>
          </select>
        </label>
      </div>
      {msg && <div className="mb-2 text-sm text-rose-600">{msg}</div>}
      <Step n={1} title="First contact" km="ទំនាក់ទំនងដំបូង" done={doneOf("contact")} now={idx === 0}>
        <div><b>{dLabel(co.first_contact?.date)}</b> · {co.first_contact?.channel} · {co.source?.kind === "referral" ? <span className="text-violet-700 font-semibold">{co.source.detail}</span> : co.source?.kind === "event" ? `Event: ${co.source.detail}` : `Direct · ${co.source?.detail || ""}`}</div>
        <div>{co.first_contact?.notes}</div>
        <div className="text-slate-500">Next step: {co.first_contact?.next_step || "—"}</div>
      </Step>
      <Step n={2} title="First presentation / meeting" km="បទបង្ហាញ" done={doneOf("presentation")} now={idx === 1}
        action={idx === 1 && <button onClick={() => onSchedule("presentation")} className="px-2 py-0.5 rounded-md border border-slate-300 text-[11px] font-bold hover:bg-slate-50">Schedule</button>}>
        {meetBlock("presentation")}
      </Step>
      <Step n={3} title="Demo · hands-on (meeting 3)" km="សាកល្បងផ្ទាល់" done={doneOf("demo")} now={idx === 2}
        action={idx === 2 && <button onClick={() => onSchedule("demo")} className="px-2 py-0.5 rounded-md border border-slate-300 text-[11px] font-bold hover:bg-slate-50">Schedule</button>}>
        {meetBlock("demo")}
      </Step>
      <Step n={4} title="Test demo released" km="ដែនសាកល្បង" done={doneOf("test")} now={idx === 3}
        action={co.domain && idx === 3 && (
          <select value={co.domain.status} onChange={(e) => act(() => patch("companies", co.code, { domain: { status: e.target.value } }))} className={`${inputCls} py-0.5 text-xs`}>
            {["requested", "issued", "active", "expired"].map((s) => <option key={s}>{s}</option>)}
          </select>
        )}>
        {co.domain ? (
          <>
            <div><span className="font-mono font-bold text-indigo-700">{co.domain.domain}</span> · <Chip s={co.domain.status}>{co.domain.live ? "live" : co.domain.status}</Chip> · issued {dLabel(co.domain.issued)} · test {co.domain.test_from ? `${dLabel(co.domain.test_from)} → ${dLabel(co.domain.test_to)}` : "—"} · {co.domain.users_invited} users invited</div>
            {(co.domain.notes || []).length > 0 && <ul className="mt-1 list-disc pl-4">{co.domain.notes.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          </>
        ) : <span className="text-slate-400">Released after the demo — the domain is always the company name: <span className="font-mono">name.yaikh.com</span></span>}
      </Step>
      <Step n={5} title="Billing · payment received" km="វិក្កយបត្រ និងការទទួលប្រាក់" done={doneOf("billing")} now={idx === 4}>
        {inv.length ? (
          <>
            <div>{co.plan?.name} · {money0(co.plan?.fee_mo)}/month · {inv.length} invoices from IEWS (demo) · {inv.filter((v) => v.status === "overdue").length} overdue · {inv.filter((v) => v.status === "unpaid").length} unpaid</div>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {inv.slice(0, 3).map((v) => <div key={v.no} className="rounded-md border border-slate-200 px-2 py-1"><div className="font-mono text-[10px] text-slate-500">{v.no}</div><div className="flex items-center justify-between"><b>{money0(v.amount)}</b><Chip s={v.status} /></div></div>)}
            </div>
            {paidLast && <div className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-emerald-800 font-semibold flex items-center gap-2"><CheckCircle2 size={16} /> Payment received ✓ · {dLabel(paidLast.receipt.date)} · {money0(paidLast.receipt.amount)} · receipt {paidLast.receipt.no} · {paidLast.receipt.by}</div>}
          </>
        ) : <span className="text-slate-400">Invoices appear here once the contract starts and IEWS issues them.</span>}
      </Step>
      {cts.length > 0 && (
        <div className="mt-1 rounded-lg border border-slate-200 p-2 text-xs">
          <div className="font-black text-slate-600 uppercase text-[10px] mb-1">Contracts</div>
          {cts.map((c) => <div key={c.no} className="flex items-center gap-2"><span className="font-mono">{c.no}</span><Chip s={c.type}>{CT_TYPE[c.type]}</Chip><Chip s={c.status} /><span className="text-slate-500">{c.start ? `${dLabel(c.start)} → ${dLabel(c.end)}` : "dates when signed"}</span><span className="ml-auto font-bold">{money0(c.fee_mo)}/mo</span></div>)}
        </div>
      )}
      <div className="mt-3 flex justify-end gap-2">
        {idx < 4 && <button onClick={() => act(() => patch("companies", co.code, {}, { advance: true }))} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-bold">Stage {idx + 1} complete → move to {stageMeta(SF_STAGE_META[idx + 1].k).label}</button>}
      </div>
    </Modal>
  );
}

/* ───────── meeting card: details, recording → M4 notes (km/en/zh), follow-ups ───────── */
function Recorder({ no, onSaved }) {
  const [agreed, setAgreed] = useState(false);
  const [rec, setRec] = useState(null);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const chunks = useRef([]);
  const timer = useRef(null);
  useEffect(() => () => { clearInterval(timer.current); if (rec && rec.state !== "inactive") rec.stop(); }, [rec]);
  const start = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const type = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      const mr = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24000 });
      chunks.current = [];
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(timer.current);
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("no", no); fd.append("consent", "yes"); fd.append("by", localStorage.getItem("yai-acct-name") || "");
          fd.append("file", new Blob(chunks.current, { type: mr.mimeType || "audio/webm" }), `${no}.webm`);
          const r = await fetch("/api/sales/force/audio", { method: "POST", body: fd });
          const j = await r.json();
          if (!r.ok || !j.ok) throw new Error(j.error || "Upload failed");
          onSaved();
        } catch (e) { setErr(e.message); }
        setBusy(false); setRec(null);
      };
      mr.start(5000); setRec(mr); setSecs(0);
      timer.current = setInterval(() => setSecs((s) => { if (s + 1 >= 35 * 60 && mr.state === "recording") mr.stop(); return s + 1; }), 1000);
    } catch (e) { setErr(e.name === "NotAllowedError" ? "Allow the microphone in the browser to record." : e.message); }
  };
  const mmss = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 space-y-2">
      {!rec && !busy && (
        <label className="flex items-start gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5" />
          <span><span className="block">អ្នកចូលរួមទាំងអស់យល់ព្រមឱ្យថតសំឡេងកិច្ចប្រជុំនេះ ដើម្បីធ្វើកំណត់ត្រា។</span><span className="block text-slate-500">Everyone in the meeting agrees it is recorded for notes.</span></span>
        </label>
      )}
      <div className="flex items-center gap-3">
        {!rec ? (
          <button onClick={start} disabled={!agreed || busy} className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-40 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-white" /> {busy ? "Uploading…" : "Record the meeting"}</button>
        ) : (
          <button onClick={() => rec.stop()} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-bold text-white flex items-center gap-2"><span className="w-2.5 h-2.5 bg-white" /> Stop & save</button>
        )}
        {rec && <span className="flex items-center gap-2 text-sm font-semibold text-rose-600"><span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" /> Recording {mmss}</span>}
      </div>
      {err && <div className="text-sm text-rose-700">{err}</div>}
    </div>
  );
}

function MeetingCard({ d, m, onClose, patch, reload, onOpen }) {
  const today = d.today;
  const [lang, setLang] = useState("en");
  const [ai, setAi] = useState(null);
  const [notes, setNotes] = useState(m.notes || "");
  const [nf, setNf] = useState({ task: "", owner: d.team?.[0]?.name || "", due: addDays(today, 3) });
  const [msg, setMsg] = useState("");
  const co = coOf(d, m.company);
  const loadAi = useCallback(() => {
    fetch(`/api/sales/force/ai?no=${encodeURIComponent(m.no)}`).then((r) => r.json()).then((j) => {
      if (!j?.ok) return;
      setAi(j);
      if (j.transcript?.status === "ready" && m.transcript?.status !== "ready") reload();
    }).catch(() => {});
  }, [m.no, m.transcript?.status, reload]);
  useEffect(() => { loadAi(); }, [loadAi]);
  useEffect(() => { if (!ai?.ai || !BUSY.includes(ai.ai.status)) return undefined; const t = setTimeout(loadAi, 5000); return () => clearTimeout(t); }, [ai, loadAi]);
  const tr = m.transcript?.status === "ready" ? m.transcript : ai?.transcript?.status === "ready" ? ai.transcript : null;
  const [aiLabel, aiTone] = AI_LABEL[ai?.ai?.status] || [];
  const act = async (fn) => { setMsg(""); try { await fn(); } catch (e) { setMsg(e.message); } };
  const download = () => {
    const lines = [`TEST FACTORY CO LTD — ${m.kind === "demo" ? "Demo meeting" : "First presentation"} notes`, `${co?.name} · ${m.no} · ${m.date} ${m.time}`, "", ...(tr?.summary || []).map((p, i) => `${i + 1}. ${p[lang] || p.en}`), "", "Follow-ups:", ...(m.followups || []).map((f) => `- ${f.task} (${f.owner}, due ${f.due}, ${f.status})`)];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    a.download = `${m.no}-notes-${lang}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <Modal title={`${m.kind === "demo" ? "3 · Demo / hands-on" : "2 · First presentation"} · ${co?.name || m.company}`} onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
        <b>{m.no}</b><span>{dLabel(m.date)} · {m.time} · {m.duration_h} h</span><span className="text-slate-500">{m.online ? "Online" : m.place}</span>
        <select value={m.status} onChange={(e) => act(() => patch("meetings", m.no, { status: e.target.value }))} className={`${inputCls} py-0.5 text-xs`}>
          {["scheduled", "done", "cancelled"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => onOpen(m.company)} className="ml-auto text-indigo-600 font-bold hover:underline">Open the client card →</button>
      </div>
      <div className="text-xs text-slate-500 mb-2">Attendees: {(m.attendees || []).join(", ") || "—"}</div>
      {msg && <div className="mb-2 text-sm text-rose-600">{msg}</div>}
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">Summary of the notes · point by point</div>
            <div className="flex rounded-lg border border-slate-200 overflow-hidden ml-auto">
              {LANGS.map(([id, label]) => <button key={id} onClick={() => setLang(id)} className={`px-2 py-0.5 text-xs font-semibold ${lang === id ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button>)}
            </div>
            {tr && <button onClick={download} className="rounded-md border border-slate-300 px-2 py-0.5 text-[11px] font-bold text-slate-600 flex items-center gap-1"><Download size={12} /> .txt</button>}
          </div>
          {aiLabel && <span className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${aiTone}`}>{aiLabel}{ai?.ai?.progress ? ` ${ai.ai.progress}%` : ""}</span>}
          {tr ? (
            <ol className="rounded-xl border border-slate-200 divide-y divide-slate-100">
              {tr.summary.map((p, i) => <li key={i} className="px-3 py-1.5 text-sm text-slate-800 flex gap-2"><span className="font-black text-indigo-600">{i + 1}.</span><span>{p[lang] || p.en}</span></li>)}
            </ol>
          ) : (
            <div className="text-xs text-slate-500">{ai?.audio ? "The recording is saved. The point-by-point notes (Khmer · English · 中文) appear here when the M4 has made them." : "No notes yet. Record the meeting; the M4 turns it into short point-by-point notes in Khmer, English and 中文 — the same as the interview notes."}</div>
          )}
          {ai?.audio && <audio controls preload="none" src={`/api/sales/force/audio?no=${encodeURIComponent(m.no)}`} className="w-full h-9" />}
          {!tr && <Recorder no={m.no} onSaved={loadAi} />}
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Your own notes</div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={`${inputCls} w-full`} placeholder="Anything to add…" />
            {notes !== (m.notes || "") && <button onClick={() => act(() => patch("meetings", m.no, { notes }))} className="mt-1 px-2.5 py-1 rounded-md bg-slate-800 text-white text-xs font-bold">Save notes</button>}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Follow-ups</div>
          <div className="space-y-1">
            {(m.followups || []).map((f) => (
              <div key={f.no} className={`rounded-lg border px-2 py-1.5 text-xs ${f.status === "complete" ? "border-emerald-200 bg-emerald-50/50" : f.due < today ? "border-rose-200 bg-rose-50/40" : "border-slate-200"}`}>
                <div className="flex items-start gap-2">
                  <button onClick={() => act(() => patch("meetings", m.no, {}, { fno: f.no, fstatus: f.status === "complete" ? "open" : "complete" }))} className={f.status === "complete" ? "text-emerald-600" : "text-slate-400 hover:text-emerald-600"}>{f.status === "complete" ? <CheckCircle2 size={15} /> : <Circle size={15} />}</button>
                  <div className="min-w-0"><div className={`font-bold ${f.status === "complete" ? "text-slate-500 line-through" : "text-slate-800"}`}>{f.task}</div><div className="text-[10px] text-slate-500">{f.owner} · due {dLabel(f.due)}{f.status === "complete" ? ` · complete ${dLabel(f.done_on)}` : ""}</div></div>
                </div>
              </div>
            ))}
            {!(m.followups || []).length && <div className="text-xs text-slate-400">None yet.</div>}
          </div>
          <div className="mt-2 rounded-lg border border-dashed border-slate-300 p-2 space-y-1">
            <input value={nf.task} onChange={(e) => setNf({ ...nf, task: e.target.value })} placeholder="New follow-up…" className={`${inputCls} w-full text-xs`} />
            <div className="flex gap-1">
              <select value={nf.owner} onChange={(e) => setNf({ ...nf, owner: e.target.value })} className={`${inputCls} text-xs flex-1 min-w-0`}>{(d.team || []).map((t) => <option key={t.name}>{t.name}</option>)}</select>
              <input type="date" value={nf.due} onChange={(e) => setNf({ ...nf, due: e.target.value })} className={`${inputCls} text-xs`} />
            </div>
            <button disabled={!nf.task.trim()} onClick={() => act(async () => { await patch("meetings", m.no, {}, { followup: nf }); setNf({ ...nf, task: "" }); })} className="w-full px-2 py-1 rounded-md bg-indigo-600 text-white text-xs font-bold disabled:opacity-40">Add follow-up</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
