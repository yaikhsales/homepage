// Icom — the department's internal team chat, WhatsApp/Telegram style.
// Clean-up (Gamini 2026-12-22): "clean up the group chat — show each request and its conversation".
//  • Opens on the most urgent open request, not one mixed stream.
//  • Right pane = ONE request: a header (title, status, priority, requested by/when, linked record, assignees,
//    Mark in progress / Close / Reopen / Open record →), then only that request's messages, grouped by day, with
//    consecutive messages from the same person grouped and status changes as small centred lines.
//  • "All chat" = an activity feed: one card per request with its last 2 messages and "Open thread →", plus a
//    "Team chat" card for the general (non-request) messages.
//  • Left list: search, "+ New request", Open / In progress / Closed (Closed folded), each request with its last
//    message, time, unread badge and priority. QA keeps its QMS stage groups.
//  • Composer posts into the selected request (or the team chat), with attach and @mention.
// Data: POST /api/m1/sim/view {"module":"icom","view":"topics"|"chat"|"post"} (the simulated conversation, M4 demo
// service) + /api/icom-local (this visitor's status changes and new requests). Never raw ISO. Demo data only.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw, Send, Paperclip, Users, Menu, X, Search, Plus, ChevronDown, ChevronRight, ExternalLink, AtSign } from "lucide-react";

const API = (process.env.REACT_APP_M1_LLM_URL || "/api/m1").replace(/\/$/, "");
const icom = (body) => fetch(`${API}/sim/view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: "icom", ...body }) }).then((r) => r.json());
/* The demo service can answer 502 while the M4 is busy: retry reads a few times before giving up. */
const icomRead = async (body, tries = 3) => {
  for (let i = 0; i < tries; i += 1) {
    try { const j = await icom(body); if (j && j.ok) return j; } catch { /* retry */ }
    if (i < tries - 1) await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
};
const LOCAL = "/api/icom-local";
/* This browser's own id for its demo changes (the proxy's forwarded IP is not stable between requests). */
const browserId = () => {
  try {
    let v = localStorage.getItem("icom-vid");
    if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("icom-vid", v); }
    return v;
  } catch { return ""; }
};
const localHeaders = () => ({ "Content-Type": "application/json", "x-icom-vid": browserId() });
const localGet = (dept) => fetch(`${LOCAL}?dept=${encodeURIComponent(dept)}`, { headers: localHeaders() }).then((r) => r.json()).catch(() => null);
const localPost = (body) => fetch(LOCAL, { method: "POST", headers: localHeaders(), body: JSON.stringify(body) }).then((r) => r.json());

/* Departments whose conversation context Gamini has dictated.
   All 14 enabled 2026-10-06 — every dept has topic data on the M1
   (finance serves the accounting chat server-side). */
export const ICOM_READY = new Set(["4dp", "fc", "qa", "hr", "ypi", "mrp", "ce", "admin", "finance", "csr", "ytm", "shipping", "accounting", "social"]);
/* PA slug → icom dept (Production PA talks in the FC warehouse chat). */
export const ICOM_DEPT = { production: "fc" };
/* QMS stages for the QA department chat (Gamini's YQMS columns). */
const QA_STAGES = [
  ["pre_production", "Pre Production"], ["cut", "Cut"], ["decoration", "Decoration"],
  ["sewing", "Sewing"], ["finishing_packing", "Finishing & Packing"],
  ["final_inspection", "Final Inspection"], ["reporting", "Reporting & Compliance"],
];
const STATUS_GROUPS = [["open", "Open"], ["in progress", "In progress"], ["closed", "Closed"]];
/* Where "Open record →" goes for each department's chat. */
const RECORD_PAGE = {
  hr: "/dashboard/onboarding", csr: "/dashboard/compliance", ytm: "/dashboard/ytm", qa: "/dashboard/submenu/yqms",
  fc: "/dashboard/submenu/fc", mrp: "/dashboard/submenu/mrp", ypi: "/dashboard/submenu/ypi", ce: "/dashboard/ce",
  "4dp": "/dashboard/4dp/master-plan", shipping: "/dashboard/shipping-bill", accounting: "/dashboard/salary-bill", finance: "/dashboard/salary-bill",
};
const NEW_TYPES = ["Request", "Incident", "Approval", "Follow-up", "Other"];
const TEAM = "__team";

export const useIcomUnread = (dept) => {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!dept || !ICOM_READY.has(dept)) return;
    let on = true;
    const load = () => icom({ view: "topics", dept }).then((j) => {
      if (on && j && j.ok) { const seen = readSeen(dept); setUnread((j.topics || []).reduce((s, t) => s + (isSeen(seen, t) ? 0 : t.unread || 0), 0)); }
    }).catch(() => {});
    load();
    const t = setInterval(load, 90000);
    return () => { on = false; clearInterval(t); };
  }, [dept]);
  return unread;
};

/* "Seen" per department in this browser: opening a request clears its unread badge. */
const seenKey = (dept) => `icom-seen-${dept}`;
const readSeen = (dept) => { try { return JSON.parse(localStorage.getItem(seenKey(dept)) || "{}"); } catch { return {}; } };
const ms = (v) => { const n = new Date(v).getTime(); return isNaN(n) ? 0 : n; };
const isSeen = (seen, t) => !!(seen[t.id] && t.last_at && ms(seen[t.id]) >= ms(t.last_at));

const LEVEL_BG = { manager: "bg-indigo-600", executive: "bg-emerald-600", officer: "bg-sky-600", clerk: "bg-amber-500", pa: "bg-violet-600" };
const TOPIC_DOT = { open: "bg-amber-400", "in progress": "bg-sky-400", closed: "bg-gray-300" };
const STATUS_CHIP = { open: "bg-amber-100 text-amber-800", "in progress": "bg-sky-100 text-sky-800", closed: "bg-gray-100 text-gray-500" };
const STATUS_LABEL = { open: "Open", "in progress": "In progress", closed: "Closed" };
const PRIO_CHIP = { high: "bg-rose-100 text-rose-700", normal: "bg-gray-100 text-gray-600", low: "bg-gray-50 text-gray-400" };
const PRIO_LABEL = { high: "High priority", normal: "Normal", low: "Low" };

/* Priority: set on new requests; for the simulated ones it follows the subject (safety and health first). */
const URGENT = /fire|clinic|injur|accident|safety|evacuat|faint|sick|chemical|leak|needle|metal|smoke|alarm|flood|fight|strike|urgent/i;
const prioOf = (t) => t.priority || ((t.status || "open") === "closed" ? "low" : URGENT.test(t.title || "") ? "high" : "normal");
const typeOf = (t) => t.type || (String(t.title || "").includes(" — ") ? String(t.title).split(" — ")[0] : "");
const PRIO_SCORE = { high: 3, normal: 2, low: 1 };
const STATUS_SCORE = { open: 3, "in progress": 2, closed: 0 };
const urgency = (t) => (STATUS_SCORE[t.status || "open"] ?? 1) * 100 + PRIO_SCORE[prioOf(t)] * 10 + Math.min(t.unread || 0, 9);
const byUrgency = (a, b) => urgency(b) - urgency(a) || ms(b.last_at) - ms(a.last_at);

const Avatar = ({ initials, level, small }) => (
  <span className={`${small ? "w-5 h-5 text-[8px]" : "w-7 h-7 text-[10px]"} rounded-full flex items-center justify-center text-white font-black flex-shrink-0 ${LEVEL_BG[level] || "bg-gray-500"}`}>{initials}</span>
);
/* "H-05" → "H5" (like the server's initials), else the first two letters/digits. */
const initialsOf = (c) => { const m = String(c || "").match(/^([A-Za-z]+)-?0*(\d+)$/); return m ? `${m[1].slice(0, 1)}${m[2]}`.toUpperCase().slice(0, 3) : (String(c || "").replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase() || "··"); };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* "09:25" today, "Yesterday", else "4 Oct" — never raw ISO. */
const shortWhen = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const now = new Date();
  const day = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  if (day(d) === day(now)) return d.toTimeString().slice(0, 5);
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (day(d) === day(y)) return "Yesterday";
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
const dayLabel = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const s = shortWhen(iso);
  return /^\d\d:\d\d$/.test(s) ? "Today" : s;
};
const timeOf = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toTimeString().slice(0, 5); };
const preview = (s) => String(s || "").replace(/\s+/g, " ").trim();

const clamp = (n) => ({ display: "-webkit-box", WebkitLineClamp: n, WebkitBoxOrient: "vertical", overflow: "hidden" });

/* One row in the left topic list: title, last message, time, unread, priority. */
const TopicRow = ({ tp, active, onPick }) => {
  const pr = prioOf(tp);
  return (
    <button onClick={() => onPick(tp.id)} className={`w-full text-left px-2 py-1.5 border-b border-gray-100 ${active ? "bg-sky-50 border-l-2 border-l-sky-500" : "hover:bg-gray-50"}`}>
      <div className="flex items-start gap-1">
        <span className={`mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 ${TOPIC_DOT[tp.status] || "bg-gray-300"}`} />
        <span className={`flex-1 text-[9.5px] leading-[1.25] ${active ? "font-bold text-sky-800" : tp.unread > 0 ? "font-bold text-gray-800" : "font-semibold text-gray-700"}`} style={clamp(2)}>{tp.title}</span>
        {pr === "high" && tp.status !== "closed" && <span className="text-[8px] font-black text-rose-600 flex-shrink-0" title="High priority">!</span>}
      </div>
      {tp.last_message && <div className="pl-2.5 text-[8.5px] text-gray-400 leading-tight mt-0.5" style={clamp(1)}>{preview(tp.last_message)}</div>}
      <div className="flex items-center justify-between pl-2.5 mt-0.5">
        <span className="text-[8px] text-gray-400">{shortWhen(tp.last_at)}</span>
        {tp.unread > 0 && <span className="rounded-full bg-rose-600 text-white px-1 leading-3 text-[8px] font-black">{tp.unread}</span>}
      </div>
    </button>
  );
};

/* The left list: search + new request, "All chat" (activity) and "Team chat", then the requests grouped under
   QMS stage headers (QA) or Open / In progress / Closed (Closed folded by default). */
const TopicList = ({ dept, topics, stages, topicId, stage, view, q, setQ, onAll, onTeam, onStage, onTopic, onNew, loading, failed, onRetry }) => {
  const [closedOpen, setClosedOpen] = useState(false);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? topics.filter((t) => `${t.title} ${t.last_message || ""} ${t.ref || ""}`.toLowerCase().includes(s)) : topics;
  }, [topics, q]);
  const groups = useMemo(() => {
    if (dept === "qa") {
      return QA_STAGES.map(([key, label]) => {
        const st = (stages || []).find((x) => x.stage_key === key || x.stage === label) || {};
        return { key, label, unread: st.unread || 0, items: shown.filter((t) => t.stage === label || t.stage === key).sort(byUrgency) };
      }).filter((g) => g.items.length > 0);
    }
    return STATUS_GROUPS.map(([key, label]) => ({ key, label, unread: 0, items: shown.filter((t) => (t.status || "open") === key).sort(byUrgency) })).filter((g) => g.items.length > 0);
  }, [dept, shown, stages]);
  const allUnread = topics.reduce((s, t) => s + (t.unread || 0), 0);

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="p-1.5 border-b border-gray-200 space-y-1 flex-shrink-0">
        <div className="flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-1.5">
          <Search size={10} className="text-gray-400 flex-shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search requests…" className="flex-1 min-w-0 bg-transparent text-[9.5px] py-1 outline-none" />
          {q && <button onClick={() => setQ("")} className="text-gray-400"><X size={9} /></button>}
        </div>
        <button onClick={onNew} className="w-full flex items-center justify-center gap-1 rounded-md bg-[#00a884] text-white text-[9.5px] font-bold py-1 hover:brightness-110"><Plus size={10} /> New request</button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <button onClick={onAll} className={`w-full text-left px-2 py-1.5 border-b border-gray-100 flex items-center gap-1.5 ${view === "all" ? "bg-sky-50" : "hover:bg-gray-50"}`}>
          <Users size={11} className="text-gray-400 flex-shrink-0" />
          <span className={`flex-1 text-[10px] ${view === "all" ? "font-black text-sky-800" : "font-bold text-gray-600"}`}>All chat</span>
          {allUnread > 0 && <span className="rounded-full bg-rose-600 text-white px-1 leading-3 text-[8px] font-black">{allUnread}</span>}
        </button>
        <button onClick={onTeam} className={`w-full text-left px-2 py-1.5 border-b border-gray-200 flex items-center gap-1.5 ${topicId === TEAM ? "bg-sky-50" : "hover:bg-gray-50"}`}>
          <span className="w-[11px] text-center text-[10px] text-gray-400 flex-shrink-0">#</span>
          <span className={`text-[10px] ${topicId === TEAM ? "font-black text-sky-800" : "font-bold text-gray-600"}`}>Team chat</span>
        </button>
        {groups.map((g) => {
          const folded = dept !== "qa" && g.key === "closed" && !closedOpen && !q;
          return (
            <div key={g.key}>
              <button onClick={() => (dept === "qa" ? onStage && onStage(g.key) : g.key === "closed" && setClosedOpen((v) => !v))}
                className={`w-full text-left px-2 py-1 flex items-center justify-between sticky top-0 z-[1] border-b border-gray-100 ${stage === g.key ? "bg-violet-600" : "bg-gray-50"} ${dept === "qa" || g.key === "closed" ? "" : "cursor-default"}`}>
                <span className={`text-[8px] font-black uppercase tracking-wide flex items-center gap-0.5 ${stage === g.key ? "text-white" : "text-gray-400"}`}>
                  {dept !== "qa" && g.key === "closed" && (folded ? <ChevronRight size={9} /> : <ChevronDown size={9} />)}
                  {g.label} <span className="font-bold normal-case">({g.items.length})</span>
                </span>
                {g.unread > 0 && <span className={`rounded-full px-1 leading-3 text-[8px] font-black ${stage === g.key ? "bg-white text-violet-700" : "bg-rose-600 text-white"}`}>{g.unread}</span>}
              </button>
              {!folded && g.items.map((tp) => <TopicRow key={tp.id} tp={tp} active={tp.id === topicId} onPick={onTopic} />)}
            </div>
          );
        })}
        {shown.length === 0 && (
          loading ? <div className="text-center text-[9.5px] text-gray-400 py-4 flex items-center justify-center gap-1"><RefreshCw size={10} className="animate-spin" /> Loading requests…</div>
          : failed ? <div className="text-center text-[9.5px] text-gray-500 py-4 px-2">The team chat is busy right now.<br /><button onClick={onRetry} className="mt-1 font-bold text-sky-700 hover:underline">Try again</button></div>
          : <div className="text-center text-[9.5px] text-gray-400 py-4">{q ? "No requests match." : "No requests yet."}</div>
        )}
      </div>
    </div>
  );
};

/* Messages of one thread: day dividers, same-person runs grouped, status lines centred. */
const Thread = ({ msgs, nameOf }) => {
  let lastDay = null;
  let prev = null;
  return msgs.map((m) => {
    const dl = m.day_label || dayLabel(m.at);
    const daySep = dl && dl !== lastDay;
    if (daySep) prev = null;
    lastDay = dl || lastDay;
    const system = m.kind === "assign" || m.kind === "status";
    const sameRun = !system && prev && !prev.system && prev.from === m.from_code && (new Date(m.at) - new Date(prev.at)) < 30 * 60000;
    prev = { system, from: m.from_code, at: m.at };
    const who = m.name_label || nameOf(m.from_code);
    return (
      <React.Fragment key={m.id}>
        {daySep && <div className="flex justify-center my-2"><span className="rounded-full bg-white/90 text-gray-500 text-[9px] font-bold px-2.5 py-0.5 shadow-sm">{dl}</span></div>}
        {system ? (
          <div className="text-center my-1.5 px-4"><span className="inline-block text-[9px] text-gray-500 bg-white/70 rounded-full px-2 py-0.5 leading-snug">{m.kind === "assign" ? "📌 " : "⟳ "}{who} · {m.text} · {m.time || timeOf(m.at)}</span></div>
        ) : (
          <div className={`flex items-end gap-1.5 ${sameRun ? "mt-0.5" : "mt-2"} ${m.mine ? "flex-row-reverse" : ""}`}>
            {!m.mine && (sameRun ? <span className="w-7 flex-shrink-0" /> : <Avatar initials={m.initials || initialsOf(m.from_code)} level={m.level} />)}
            <div className={`max-w-[82%] rounded-2xl px-2.5 py-1.5 shadow-sm ${m.mine ? "bg-[#d9fdd3]" : "bg-white"}`}>
              {!m.mine && !sameRun && <div className="text-[9px] font-bold text-sky-700">{who}</div>}
              {m.kind === "file" || /^📎/.test(m.text || "") ? (
                <div className="flex items-center gap-1.5 text-[11px] text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 mt-0.5"><Paperclip size={11} /> {String(m.text).replace(/^📎\s*/, "")}</div>
              ) : (
                <div className="text-[11px] text-gray-800 leading-snug whitespace-pre-wrap">{m.text}</div>
              )}
              <div className="text-right text-[8px] text-gray-400 mt-0.5">{m.time || timeOf(m.at)}</div>
            </div>
          </div>
        )}
      </React.Fragment>
    );
  });
};

const Icom = ({ dept, onMyChats }) => {
  const ready = ICOM_READY.has(dept);
  const navigate = useNavigate();
  const [all, setAll] = useState(null);         // chat view (no topic): every message, for the activity feed + team chat
  const [thread, setThread] = useState(null);   // chat view of the selected request
  const [idx, setIdx] = useState(null);         // topics view: topics + stages + members
  const [loc, setLoc] = useState(null);         // this visitor's status changes + new requests
  const [loading, setLoading] = useState(true);
  const [topicId, setTopicId] = useState(null); // a request id, TEAM, or null (= All chat when view is "all")
  const [view, setView] = useState("auto");     // auto → most urgent request once loaded | "topic" | "all"
  const [stage, setStage] = useState(null);     // QA: QMS stage filter
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [showMembers, setShowMembers] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [listOpen, setListOpen] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [seen, setSeen] = useState(() => readSeen(dept));
  const [newOpen, setNewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // A teammate's reply is worded on the M4 in the background (Gemma can take ~40 s for Khmer):
  // re-read the chat a few times after a post and show "typing…" meanwhile.
  const [replyWait, setReplyWait] = useState(false);
  const replyTimers = useRef([]);
  useEffect(() => () => replyTimers.current.forEach(clearTimeout), []);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef(null);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((es) => { for (const e of es) setNarrow(e.contentRect.width < 330); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  const loadIndex = useCallback(() => {
    if (!ready) return Promise.resolve();
    return Promise.all([
      icomRead({ view: "topics", dept }).then((j) => { if (j) setIdx(j); return !!j; }),
      icomRead({ view: "chat", dept }).then((j) => { if (j) setAll(j); return !!j; }),
      localGet(dept).then((j) => { if (j && j.ok) setLoc(j); }),
    ]).then(([a, b]) => setFailed(!a && !b));
  }, [dept, ready]);

  const isLocal = topicId && String(topicId).startsWith("loc-");
  const loadThread = useCallback(() => {
    if (!ready || !topicId || topicId === TEAM || String(topicId).startsWith("loc-")) { setThread(null); return Promise.resolve(); }
    return icomRead({ view: "chat", dept, topic_id: topicId }, 2).then((j) => { if (j) setThread(j); });
  }, [dept, topicId, ready]);

  useEffect(() => { if (!ready) { setLoading(false); return; } setLoading(true); loadIndex().finally(() => setLoading(false)); }, [loadIndex, ready]);
  useEffect(() => { loadThread(); }, [loadThread]);

  /* Members, statuses and requests merged: simulated + this visitor's own. */
  const members = useMemo(() => (idx && idx.members) || (all && all.members) || [], [idx, all]);
  const memberOf = useCallback((c) => members.find((m) => m.code === c), [members]);
  const nameOf = useCallback((c) => { const m = memberOf(c); return m ? (m.name_label || `${m.role || m.level} · ${m.code}`) : (c || ""); }, [memberOf]);
  const topics = useMemo(() => {
    const st = (loc && loc.status) || {};
    const base = ((idx && idx.topics) || (all && all.topics) || []).map((t) => (st[t.id] ? { ...t, status: st[t.id].status } : { ...t }));
    const mine = ((loc && loc.topics) || []).map((t) => ({ ...t, status: (st[t.id] && st[t.id].status) || t.status }));
    return [...mine, ...base].map((t) => (isSeen(seen, t) ? { ...t, unread: 0 } : t));
  }, [idx, all, loc, seen]);
  const stages = (idx && idx.stages) || (all && all.stages) || [];
  const me = (all && all.me) || (thread && thread.me) || (members[0] && members[0].code) || "Me";

  /* Default: the most urgent open request (Gamini: not the mixed stream). */
  useEffect(() => {
    if (view !== "auto" || !topics.length) return;
    const first = [...topics].filter((t) => t.status !== "closed").sort(byUrgency)[0];
    if (first) { setTopicId(first.id); setView("topic"); } else setView("all");
  }, [view, topics]);

  const markSeen = useCallback((t) => {
    if (!t || !t.last_at) return;
    setSeen((s) => { const n = { ...s, [t.id]: t.last_at }; try { localStorage.setItem(seenKey(dept), JSON.stringify(n)); } catch { /* private mode */ } return n; });
  }, [dept]);
  const activeTopic = topicId && topicId !== TEAM ? topics.find((t) => t.id === topicId) : null;
  useEffect(() => { if (activeTopic && activeTopic.unread) markSeen(activeTopic); }, [activeTopic, markSeen]);

  /* The thread on the right. */
  const msgs = useMemo(() => {
    const locMsgs = ((loc && loc.messages) || []).filter((m) => m.topic_id === topicId).map((m) => ({ ...m, name_label: nameOf(m.from_code), level: (memberOf(m.from_code) || {}).level || "manager", initials: initialsOf(m.from_code), mine: m.kind === "message" ? true : m.mine }));
    let base = [];
    if (topicId === TEAM) base = ((all && all.messages) || []).filter((m) => !m.topic_id);
    else if (topicId && !isLocal) {
      // The thread view; if the demo service answers without this topic's messages (busy M4 → snapshot), fall back
      // to the topic's messages in the whole-team view, then to its last line, so a request never looks empty.
      const own = thread && thread.topic_id === topicId ? thread.messages || [] : [];
      base = own.length ? own : ((all && all.messages) || []).filter((m) => m.topic_id === topicId);
      const t = topics.find((x) => x.id === topicId);
      if (!base.length && t && t.last_message) {
        const [from, ...rest] = String(t.last_message).split(":");
        base = [{ id: `last-${t.id}`, at: t.last_at, from_code: from.trim(), text: rest.join(":").trim(), kind: "message", mine: from.trim() === me }];
      }
    }
    else if (stage) base = ((all && all.messages) || []).filter((m) => m.stage === stage || m.stage_key === stage);
    return [...base, ...locMsgs].sort((a, b) => ms(a.at) - ms(b.at));
  }, [topicId, isLocal, thread, all, loc, stage, nameOf, memberOf, topics, me]);
  // Reply arrived: the newest message is someone else's → stop "typing…" and the remaining re-reads.
  useEffect(() => {
    if (!replyWait || !msgs.length) return;
    const last = msgs[msgs.length - 1];
    if (last && !last.mine && last.from_code !== me) { setReplyWait(false); replyTimers.current.forEach(clearTimeout); }
  }, [msgs, replyWait, me]);
  useEffect(() => { if (endRef.current && view !== "all") endRef.current.scrollIntoView({ block: "end" }); }, [msgs, view]);

  /* The activity feed: each request with its last 2 messages. */
  const feed = useMemo(() => {
    const allMsgs = (all && all.messages) || [];
    const locMsgs = (loc && loc.messages) || [];
    const cards = topics.map((t) => {
      const m = [...allMsgs.filter((x) => x.topic_id === t.id), ...locMsgs.filter((x) => x.topic_id === t.id)]
        .filter((x) => x.kind !== "assign").sort((a, b) => ms(a.at) - ms(b.at));
      return { t, last: m.slice(-2) };
    });
    const sorted = cards.filter((c) => c.t.status !== "closed").sort((a, b) => ms(b.t.last_at) - ms(a.t.last_at));
    const team = allMsgs.filter((x) => !x.topic_id && x.kind === "message");
    return { cards: sorted, closed: cards.filter((c) => c.t.status === "closed").length, team: team.slice(-2), teamCount: team.length };
  }, [topics, all, loc]);

  const reload = () => { loadIndex(); loadThread(); };
  const pickAll = () => { setTopicId(null); setStage(null); setView("all"); setDrawer(false); };
  const pickTeam = () => { setTopicId(TEAM); setStage(null); setView("topic"); setDrawer(false); if (narrow) setListOpen(false); };
  const pickStage = (k) => { setStage(k === stage ? null : k); setTopicId(null); setView(k === stage ? "all" : "topic"); setDrawer(false); };
  const pickTopic = (id) => { setTopicId(id); setStage(null); setView("topic"); setDrawer(false); if (narrow) setListOpen(false); };

  const setStatus = async (st) => {
    if (!activeTopic || busy) return;
    setBusy(true);
    try { await localPost({ action: "status", dept, topic_id: activeTopic.id, status: st, by: me }); } catch { /* shown on reload */ }
    await localGet(dept).then((j) => { if (j && j.ok) setLoc(j); });
    setBusy(false);
  };

  const send = async (override) => {
    const t = (override ?? text).trim();
    if (!t || busy) return;
    if (override == null) setText("");
    setBusy(true);
    try {
      if (isLocal) {
        await localPost({ action: "post", dept, topic_id: topicId, text: t, by: me });
        await localGet(dept).then((j) => { if (j && j.ok) setLoc(j); });
      } else {
        await icom({ view: "post", dept, text: t, from_code: me, ...(topicId && topicId !== TEAM ? { topic_id: topicId } : {}), ...(stage ? { stage } : {}) });
        await Promise.all([loadIndex(), loadThread()]);
        replyTimers.current.forEach(clearTimeout);
        setReplyWait(true);
        replyTimers.current = [6000, 14000, 25000, 38000, 52000].map((ms, i, all) => setTimeout(() => {
          Promise.all([loadIndex(), loadThread()]).catch(() => {});
          if (i === all.length - 1) setReplyWait(false);
        }, ms));
      }
    } catch { reload(); }
    setBusy(false);
  };
  const attach = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (f) send(`📎 ${f.name}`);
  };

  /* @mention: typing "@" shows the team; picking one inserts its code. */
  const mention = useMemo(() => { const m = text.match(/@([\w-]*)$/); return m ? m[1].toLowerCase() : null; }, [text]);
  const mentionList = mention == null ? [] : members.filter((m) => `${m.code} ${m.role || ""}`.toLowerCase().includes(mention)).slice(0, 6);
  const pickMention = (m) => { setText((t) => t.replace(/@[\w-]*$/, `@${m.code} `)); if (inputRef.current) inputRef.current.focus(); };

  if (!ready) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6 gap-2">
        <Users size={28} className="text-gray-300" />
        <div className="text-sm font-bold text-gray-600">Icom is coming for this department</div>
        <div className="text-[11px] text-gray-400 leading-snug">Each department's team chat is set up with its own real working context. {String(dept || "").toUpperCase()} is next in line.</div>
        <button onClick={onMyChats} className="mt-2 text-[10px] font-bold text-sky-600 hover:text-sky-700">My PA chats →</button>
      </div>
    );
  }

  const online = members.filter((m) => m.online);
  const totalUnread = topics.reduce((s, t) => s + (t.unread || 0), 0);
  const activeStageLabel = stage ? (QA_STAGES.find(([k]) => k === stage) || [])[1] : null;
  const recordPage = RECORD_PAGE[dept];
  const listEl = (
    <TopicList dept={dept} topics={topics} stages={stages} topicId={topicId} stage={stage} view={view} q={q} setQ={setQ}
      onAll={pickAll} onTeam={pickTeam} onStage={dept === "qa" ? pickStage : null} onTopic={pickTopic} onNew={() => { setNewOpen(true); setDrawer(false); }}
      loading={loading && !topics.length} failed={failed && !topics.length} onRetry={() => { setLoading(true); setFailed(false); loadIndex().finally(() => setLoading(false)); }} />
  );
  const status = activeTopic ? activeTopic.status || "open" : null;
  const pr = activeTopic ? prioOf(activeTopic) : null;
  const assignees = activeTopic ? (activeTopic.assigned_to || []) : [];

  return (
    <div ref={rootRef} className="flex flex-col h-full bg-[#ece5dd] relative">
      {/* header row: who is online in the team */}
      <div className="bg-white border-b border-gray-200 px-2.5 py-1.5 flex items-center gap-1.5">
        {(narrow || !listOpen) && (
          <button onClick={() => (narrow ? setDrawer(true) : setListOpen(true))} className="flex items-center gap-1 rounded-md border border-gray-200 px-1.5 py-0.5 text-[9px] font-bold text-gray-600 hover:bg-gray-50 flex-shrink-0" title="Requests">
            <Menu size={11} /> Requests
            {totalUnread > 0 && <span className="rounded-full bg-rose-600 text-white px-1 leading-3 text-[8px] font-black">{totalUnread}</span>}
          </button>
        )}
        <button onClick={() => setShowMembers((v) => !v)} className="flex items-center gap-1.5 flex-1 min-w-0 text-left" title="Team members">
          <span className="flex -space-x-1.5 items-center flex-shrink-0">
            {online.slice(0, narrow ? 4 : 6).map((m) => (
              <span key={m.code} className="relative inline-flex">
                <Avatar initials={m.initials || initialsOf(m.code)} level={m.level} small />
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white" />
              </span>
            ))}
          </span>
          <span className="text-[10px] text-gray-500 truncate">{online.length} online · {String(dept).toUpperCase()} team</span>
          <ChevronDown size={10} className={`text-gray-400 flex-shrink-0 transition-transform ${showMembers ? "rotate-180" : ""}`} />
        </button>
        <button onClick={reload} className="p-1 rounded hover:bg-gray-100" title="Refresh"><RefreshCw size={12} className={loading ? "animate-spin text-gray-400" : "text-gray-400"} /></button>
        <button onClick={onMyChats} className="text-[9px] font-bold text-gray-400 hover:text-gray-600 whitespace-nowrap">My PA chats</button>
      </div>

      {showMembers && (
        <div className="bg-white border-b border-gray-200 px-3 py-2 grid grid-cols-2 gap-x-2 gap-y-1 max-h-40 overflow-y-auto">
          {[...members].sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0)).map((m) => (
            <span key={m.code} className="flex items-center gap-1.5 text-[10px] text-gray-600 min-w-0">
              <Avatar initials={m.initials || initialsOf(m.code)} level={m.level} small />
              <span className="truncate flex-1"><b className="text-gray-700">{m.role || m.level}</b> · {m.code}</span>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${m.online ? "bg-emerald-500" : "bg-gray-300"}`} title={m.online ? "Online" : "Offline"} />
            </span>
          ))}
        </div>
      )}

      <div className="flex-1 flex min-h-0 relative">
        {!narrow && (
          <div className="flex-shrink-0 overflow-hidden" style={{ width: listOpen ? "36%" : 0, minWidth: listOpen ? 130 : 0, maxWidth: 190, transition: "width .25s ease, min-width .25s ease", borderRight: listOpen ? "1px solid #e5e7eb" : "none" }}>{listEl}</div>
        )}
        {narrow && drawer && (
          <>
            <div className="absolute inset-0 bg-black/30 z-10" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 w-[80%] max-w-[250px] z-20 shadow-2xl flex flex-col bg-white">
              <div className="flex items-center justify-between px-2 py-1.5 border-b border-gray-200">
                <span className="text-[10px] font-black text-gray-600">Requests</span>
                <button onClick={() => setDrawer(false)} className="p-1 rounded hover:bg-gray-100"><X size={12} className="text-gray-400" /></button>
              </div>
              <div className="flex-1 min-h-0">{listEl}</div>
            </div>
          </>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          {/* request header */}
          {view !== "all" && activeTopic && (
            <div className="bg-white border-b border-gray-200 px-2.5 py-2 flex-shrink-0">
              <div className="flex items-start gap-1.5">
                {!narrow && listOpen && <button onClick={() => setListOpen(false)} className="p-0.5 rounded hover:bg-gray-100 flex-shrink-0 mt-0.5" title="Hide list"><ArrowLeft size={11} className="text-gray-500" /></button>}
                <div className="flex-1 min-w-0">
                  <div className="text-[11.5px] font-black text-gray-800 leading-tight" style={clamp(2)}>{activeTopic.title}</div>
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    <span className={`rounded-full px-1.5 py-px text-[8.5px] font-black ${STATUS_CHIP[status]}`}>{STATUS_LABEL[status] || status}</span>
                    <span className={`rounded-full px-1.5 py-px text-[8.5px] font-bold ${PRIO_CHIP[pr]}`}>{PRIO_LABEL[pr]}</span>
                    {typeOf(activeTopic) && <span className="rounded-full px-1.5 py-px text-[8.5px] font-bold bg-violet-50 text-violet-700">{typeOf(activeTopic)}</span>}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 mt-1.5 text-[9px] leading-snug">
                <span className="text-gray-400">Requested by</span><span className="text-gray-700 truncate">{nameOf(activeTopic.opened_by)} · {/^\d\d:\d\d$/.test(shortWhen(activeTopic.opened_at)) ? `Today ${timeOf(activeTopic.opened_at)}` : `${shortWhen(activeTopic.opened_at)} ${timeOf(activeTopic.opened_at)}`}</span>
                {activeTopic.ref && (<><span className="text-gray-400">Linked record</span><span className="text-gray-700 font-mono">{activeTopic.ref}</span></>)}
                <span className="text-gray-400">Assigned to</span>
                <span className="flex items-center gap-1 min-w-0">
                  {assignees.length ? assignees.map((c) => (
                    <span key={c} className="inline-flex items-center gap-0.5 rounded-full bg-gray-100 pl-0.5 pr-1.5 py-px" title={nameOf(c)}><Avatar initials={initialsOf(c)} level={(memberOf(c) || {}).level} small /><span className="text-[8.5px] text-gray-600">{c}</span></span>
                  )) : <span className="text-gray-400">—</span>}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {status === "open" && <button disabled={busy} onClick={() => setStatus("in progress")} className="rounded-md bg-sky-600 text-white text-[9px] font-bold px-2 py-0.5 hover:bg-sky-700 disabled:opacity-50">Mark in progress</button>}
                {status !== "closed" && <button disabled={busy} onClick={() => setStatus("closed")} className="rounded-md border border-gray-300 text-gray-700 text-[9px] font-bold px-2 py-0.5 hover:bg-gray-50 disabled:opacity-50">Close</button>}
                {status === "closed" && <button disabled={busy} onClick={() => setStatus("open")} className="rounded-md border border-gray-300 text-gray-700 text-[9px] font-bold px-2 py-0.5 hover:bg-gray-50 disabled:opacity-50">Reopen</button>}
                {recordPage && <button onClick={() => navigate(recordPage)} className="ml-auto inline-flex items-center gap-0.5 rounded-md text-sky-700 text-[9px] font-bold px-1.5 py-0.5 hover:bg-sky-50">Open record <ExternalLink size={9} /></button>}
              </div>
            </div>
          )}
          {view !== "all" && !activeTopic && (topicId === TEAM || activeStageLabel) && (
            <div className="bg-white border-b border-gray-200 px-2.5 py-1.5 flex items-center gap-1.5 flex-shrink-0">
              <button onClick={pickAll} className="p-0.5 rounded hover:bg-gray-100" title="All chat"><ArrowLeft size={11} className="text-gray-500" /></button>
              <span className="text-[11px] font-black text-gray-800">{topicId === TEAM ? "Team chat" : activeStageLabel}</span>
              <span className="text-[9px] text-gray-400">{topicId === TEAM ? "General messages, not tied to a request" : "QMS stage"}</span>
            </div>
          )}

          {/* body */}
          <div className="flex-1 overflow-y-auto px-2.5 py-2">
            {view === "all" ? (
              <div className="space-y-2">
                <div className="text-[9px] font-black uppercase tracking-wide text-gray-500 px-0.5">Activity · {feed.cards.length} active requests{feed.closed ? ` · ${feed.closed} closed` : ""}</div>
                {feed.cards.map(({ t, last }) => {
                  const p = prioOf(t);
                  return (
                    <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <button onClick={() => pickTopic(t.id)} className="w-full text-left px-2.5 pt-2 pb-1 hover:bg-gray-50">
                        <div className="flex items-start gap-1.5">
                          <span className={`mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 ${TOPIC_DOT[t.status] || "bg-gray-300"}`} />
                          <span className="flex-1 text-[10.5px] font-bold text-gray-800 leading-tight" style={clamp(2)}>{t.title}</span>
                          {t.unread > 0 && <span className="rounded-full bg-rose-600 text-white px-1 leading-3 text-[8px] font-black">{t.unread}</span>}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5 pl-3">
                          <span className={`rounded-full px-1.5 text-[8px] font-black ${STATUS_CHIP[t.status || "open"]}`}>{STATUS_LABEL[t.status || "open"]}</span>
                          {p === "high" && <span className={`rounded-full px-1.5 text-[8px] font-bold ${PRIO_CHIP.high}`}>{PRIO_LABEL.high}</span>}
                          {t.ref && <span className="text-[8px] font-mono text-gray-400">{t.ref}</span>}
                          <span className="ml-auto text-[8px] text-gray-400">{shortWhen(t.last_at)}</span>
                        </div>
                      </button>
                      <div className="px-2.5 pb-1.5 space-y-0.5 pl-5">
                        {(last.length ? last : t.last_message ? [{ id: "lm", from_code: String(t.last_message).split(":")[0], text: String(t.last_message).split(":").slice(1).join(":").trim(), kind: "message" }] : []).map((m) => (
                          <div key={m.id} className="text-[9.5px] leading-snug text-gray-600" style={clamp(2)}>
                            {m.kind === "status" ? <i className="text-gray-400">⟳ {m.text}</i> : <><b className="text-gray-700">{m.from_code}:</b> {m.text}</>}
                          </div>
                        ))}
                      </div>
                      <button onClick={() => pickTopic(t.id)} className="w-full text-left px-2.5 py-1 border-t border-gray-100 text-[9px] font-bold text-sky-700 hover:bg-sky-50 pl-5">Open thread →</button>
                    </div>
                  );
                })}
                {feed.teamCount > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-2.5 pt-2 pb-1 flex items-center gap-1.5"><span className="text-[10px] text-gray-400">#</span><span className="text-[10.5px] font-bold text-gray-800">Team chat</span><span className="text-[8px] text-gray-400">{feed.teamCount} messages</span></div>
                    <div className="px-2.5 pb-1.5 space-y-0.5 pl-5">
                      {feed.team.map((m) => <div key={m.id} className="text-[9.5px] leading-snug text-gray-600" style={clamp(2)}><b className="text-gray-700">{m.from_code}:</b> {m.text}</div>)}
                    </div>
                    <button onClick={pickTeam} className="w-full text-left px-2.5 py-1 border-t border-gray-100 text-[9px] font-bold text-sky-700 hover:bg-sky-50 pl-5">Open team chat →</button>
                  </div>
                )}
                {!feed.cards.length && !loading && <div className="text-center text-[11px] text-gray-400 pt-8">No active requests.</div>}
              </div>
            ) : (
              <>
                <Thread msgs={msgs} nameOf={nameOf} />
                {msgs.length === 0 && (loading ? <div className="text-center text-[11px] text-gray-400 pt-8">Loading…</div> : <div className="text-center text-[11px] text-gray-400 pt-8">{failed ? "The team chat is busy right now." : "No messages yet."}</div>)}
              </>
            )}
            <div ref={endRef} />
          </div>

          {replyWait && view !== "all" && <div className="px-3 py-1 text-[10px] italic text-gray-500 bg-[#ece5dd] animate-pulse flex-shrink-0">A teammate is typing…</div>}
          {/* composer: posts into the open request or the team chat */}
          {view !== "all" ? (
            <div className="bg-white border-t border-gray-200 p-2 relative flex-shrink-0">
              {mentionList.length > 0 && (
                <div className="absolute bottom-full left-2 mb-1 w-56 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-10">
                  {mentionList.map((m) => (
                    <button key={m.code} onClick={() => pickMention(m)} className="w-full flex items-center gap-1.5 px-2 py-1 text-left hover:bg-sky-50">
                      <Avatar initials={m.initials || initialsOf(m.code)} level={m.level} small />
                      <span className="text-[10px] text-gray-700 truncate"><b>{m.code}</b> · {m.role || m.level}</span>
                      <span className={`ml-auto w-1.5 h-1.5 rounded-full ${m.online ? "bg-emerald-500" : "bg-gray-300"}`} />
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-1">
                <input ref={fileRef} type="file" className="hidden" onChange={attach} />
                <button onClick={() => fileRef.current && fileRef.current.click()} className="p-1.5 rounded-full hover:bg-gray-100 flex-shrink-0" title="Attach a file"><Paperclip size={13} className="text-gray-500" /></button>
                <button onClick={() => { setText((t) => (t && !t.endsWith(" ") ? `${t} @` : `${t}@`)); if (inputRef.current) inputRef.current.focus(); }} className="p-1.5 rounded-full hover:bg-gray-100 flex-shrink-0" title="Mention a team member"><AtSign size={13} className="text-gray-500" /></button>
                <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { if (mentionList.length && mention != null && mention !== "") { e.preventDefault(); pickMention(mentionList[0]); } else send(); } }} maxLength={500}
                  placeholder={activeTopic ? "Reply in this request…" : "Message the team…"}
                  className="flex-1 min-w-0 text-[11px] border border-gray-300 rounded-full px-3 py-2 outline-none focus:border-sky-400 bg-gray-50" />
                <button onClick={() => send()} disabled={busy} className="w-9 h-9 rounded-full bg-[#00a884] text-white flex items-center justify-center hover:brightness-110 flex-shrink-0 disabled:opacity-60" title="Send"><Send size={15} /></button>
              </div>
            </div>
          ) : (
            <div className="bg-white border-t border-gray-200 px-2.5 py-2 flex items-center gap-2 flex-shrink-0">
              <span className="flex-1 text-[9.5px] text-gray-400">Open a request to reply, or start a new one.</span>
              <button onClick={() => setNewOpen(true)} className="inline-flex items-center gap-1 rounded-full bg-[#00a884] text-white text-[10px] font-bold px-3 py-1.5 hover:brightness-110"><Plus size={11} /> New request</button>
            </div>
          )}
        </div>
      </div>

      {newOpen && <NewRequest dept={dept} members={members} me={me} onClose={() => setNewOpen(false)}
        onCreated={async (id) => { setNewOpen(false); await localGet(dept).then((j) => { if (j && j.ok) setLoc(j); }); pickTopic(id); }} />}
    </div>
  );
};

/* "+ New request": title, type, linked person/line, priority, first message. Stored per visitor (/api/icom-local). */
const NewRequest = ({ dept, me, onClose, onCreated }) => {
  const [f, setF] = useState({ title: "", type: "Request", ref: "", priority: "normal", text: "" });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const create = async () => {
    if (!f.title.trim()) { setErr("Give the request a title."); return; }
    setSaving(true); setErr("");
    try {
      const j = await localPost({ action: "new", dept, by: me, ...f });
      if (j && j.ok) onCreated(j.topic_id); else setErr((j && j.error) || "Could not create the request.");
    } catch { setErr("Could not create the request."); }
    setSaving(false);
  };
  const field = "w-full text-[10.5px] border border-gray-300 rounded-md px-2 py-1 outline-none focus:border-sky-400";
  return (
    <div className="absolute inset-0 z-40 bg-black/30 flex items-center justify-center p-3" onClick={onClose}>
      <div className="w-full max-w-[320px] bg-white rounded-xl shadow-2xl p-3 space-y-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><span className="text-[12px] font-black text-gray-800">New request</span><button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X size={12} className="text-gray-400" /></button></div>
        <label className="block"><span className="text-[9px] font-bold text-gray-500">Title</span><input autoFocus value={f.title} onChange={set("title")} maxLength={120} placeholder="e.g. Uniform sizes — new hires L04" className={field} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className="text-[9px] font-bold text-gray-500">Type</span>
            <select value={f.type} onChange={set("type")} className={field}>{NEW_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          <label className="block"><span className="text-[9px] font-bold text-gray-500">Priority</span>
            <select value={f.priority} onChange={set("priority")} className={field}><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option></select></label>
        </div>
        <label className="block"><span className="text-[9px] font-bold text-gray-500">Linked person / line</span><input value={f.ref} onChange={set("ref")} maxLength={40} placeholder="e.g. EMP-2026-0142 or L04" className={field} /></label>
        <label className="block"><span className="text-[9px] font-bold text-gray-500">First message (optional)</span><textarea value={f.text} onChange={set("text")} rows={2} maxLength={500} className={`${field} resize-none`} /></label>
        {err && <div className="text-[9.5px] text-rose-600">{err}</div>}
        <div className="flex justify-end gap-1.5 pt-0.5">
          <button onClick={onClose} className="rounded-md border border-gray-300 text-gray-600 text-[10px] font-bold px-3 py-1 hover:bg-gray-50">Cancel</button>
          <button onClick={create} disabled={saving} className="rounded-md bg-[#00a884] text-white text-[10px] font-bold px-3 py-1 hover:brightness-110 disabled:opacity-60">{saving ? "Creating…" : "Create request"}</button>
        </div>
        <div className="text-[8.5px] text-gray-400">Demo: your new requests and status changes are kept for this browser for 7 days.</div>
      </div>
    </div>
  );
};

export default Icom;
