// My Task Agent (the orange button) — "My tasks & approvals" across every department.
// Same feed as each department PA's Task view: POST /api/m1/pa/skills {pa} (local + the M4 demo service),
// 12 s cap per department, Retry on a department that did not answer. Approve / Reject are demo only:
// kept in this browser (localStorage), never sent anywhere. The ask box goes to Big Brain (/boss/query).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { X, RefreshCw, Send, ChevronDown, ChevronRight, CheckCircle2, RotateCcw } from "lucide-react";
import { useTranslation } from "../translate/TranslationContext";
import { salesSkills } from "../chatbot/sales-pa";

const API = (process.env.REACT_APP_M1_LLM_URL || "/api/m1").replace(/\/$/, "");
const DECIDED_KEY = "yai-mytasks-decided";

const DEPTS = [
  { pa: "hr", en: "HR", km: "ធនធានមនុស្ស", zh: "人事", link: "/dashboard/yhr" },
  { pa: "accounting", en: "Accounting", km: "គណនេយ្យ", zh: "会计", link: "/dashboard/accounting/bill-claims" },
  { pa: "admin", en: "Admin", km: "រដ្ឋបាល", zh: "行政", link: "/dashboard/admin/tickets" },
  { pa: "csr", en: "CSR", km: "CSR", zh: "企业社会责任", link: "/dashboard/csr/air" },
  { pa: "shipping", en: "Shipping", km: "ដឹកជញ្ជូន", zh: "船务", link: "/dashboard/shipping/request" },
  { pa: "sales", en: "Sales", km: "លក់", zh: "销售", link: "/dashboard/sales" },
  { pa: "mrp", en: "MRP", km: "MRP", zh: "物料需求", link: "/dashboard/submenu/mrp" },
  { pa: "qa", en: "QA / YQMS", km: "គុណភាព", zh: "质量", link: "/dashboard/submenu/yqms" },
  { pa: "production", en: "Production", km: "ផលិតកម្ម", zh: "生产", link: "/dashboard/4dp/line-plan" },
  { pa: "4dp", en: "4DP", km: "4DP", zh: "4DP", link: "/dashboard/4dp" },
  { pa: "ce", en: "CE", km: "CE", zh: "工程", link: "/dashboard/ce" },
  { pa: "ytm", en: "YTM", km: "YTM", zh: "设备", link: "/dashboard/ytm" },
  { pa: "ypi", en: "YPI", km: "YPI", zh: "YPI", link: "/dashboard/submenu/ypi" },
  { pa: "social", en: "Social", km: "សង្គម", zh: "社交", link: "/" },
];

// Task links come from the feed; only routes the demo has are followed, otherwise the department page.
const ROUTED = /^\/dashboard\/(?:hr|accounting|admin|csr|4dp|ce|ytm|fc|mrp|ypi|yqms|sales|yhr|submenu|shipping)(?:\/|$)/;
const safeLink = (link, fallback) => (link && ROUTED.test(link) ? link : fallback);

const L = {
  title: { en: "My tasks & approvals", km: "កិច្ចការ និងការអនុម័តរបស់ខ្ញុំ", zh: "我的任务与审批" },
  sub: { en: "Every department, most urgent first", km: "គ្រប់នាយកដ្ឋាន បន្ទាន់បំផុតមុន", zh: "所有部门，最紧急的在前" },
  tasks: { en: "tasks", km: "កិច្ចការ", zh: "项任务" },
  approvals: { en: "approvals", km: "ការអនុម័ត", zh: "项审批" },
  urgent: { en: "urgent", km: "បន្ទាន់", zh: "紧急" },
  open: { en: "Open", km: "បើក", zh: "打开" },
  approve: { en: "Approve", km: "អនុម័ត", zh: "批准" },
  reject: { en: "Reject", km: "បដិសេធ", zh: "驳回" },
  done: { en: "Done", km: "រួចរាល់", zh: "完成" },
  undo: { en: "Undo", km: "មិនធ្វើវិញ", zh: "撤销" },
  retry: { en: "Retry", km: "ព្យាយាមម្តងទៀត", zh: "重试" },
  loading: { en: "Loading…", km: "កំពុងផ្ទុក…", zh: "加载中…" },
  noAnswer: { en: "This department did not answer in 12 s.", km: "នាយកដ្ឋាននេះមិនបានឆ្លើយក្នុង 12 វិនាទី។", zh: "该部门 12 秒内未响应。" },
  clear: { en: "Nothing waiting — all clear.", km: "គ្មានអ្វីរង់ចាំទេ — ល្អទាំងអស់។", zh: "没有待办 — 一切正常。" },
  decided: { en: "Decided today (demo, this browser only)", km: "បានសម្រេចថ្ងៃនេះ (សាកល្បង)", zh: "今天已处理（演示，仅此浏览器）" },
  due: { en: "due", km: "ផុតកំណត់", zh: "截止" },
  from: { en: "from", km: "ពី", zh: "来自" },
  ask: { en: "Ask Big Brain about my tasks…", km: "សួរ Big Brain អំពីកិច្ចការរបស់ខ្ញុំ…", zh: "向 Big Brain 询问我的任务…" },
  thinking: { en: "Big Brain is thinking…", km: "Big Brain កំពុងគិត…", zh: "Big Brain 正在思考…" },
  busy: { en: "Big Brain is busy right now. Please ask again in a moment.", km: "Big Brain កំពុងរវល់។ សូមសួរម្តងទៀតបន្តិចទៀត។", zh: "Big Brain 现在很忙，请稍后再问。" },
  suggest: { en: "What needs my attention today?", km: "តើថ្ងៃនេះមានអ្វីខ្លះដែលខ្ញុំត្រូវយកចិត្តទុកដាក់?", zh: "今天有什么需要我关注的？" },
  demo: { en: "Demo: Approve / Reject is saved in this browser only.", km: "សាកល្បង៖ អនុម័ត / បដិសេធ រក្សាទុកតែក្នុងកម្មវិធីរុករកនេះ។", zh: "演示：批准/驳回只保存在此浏览器。" },
};
const tr = (key, lang) => (L[key] && (L[key][lang] || L[key].en)) || key;
const deptName = (d, lang) => d[lang] || d.en;

const readDecided = () => { try { return JSON.parse(localStorage.getItem(DECIDED_KEY) || "{}") || {}; } catch { return {}; } };

async function fetchDept(pa) {
  if (pa === "sales") return salesSkills();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(`${API}/pa/skills`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pa }) });
    const j = await r.json();
    if (!r.ok || !j || !j.ok) throw new Error("no feed");
    return j;
  } finally { clearTimeout(timer); }
}

const rank = (t) => (t.priority === "high" ? 0 : 1);
const dueKey = (t) => String(t.due || "9999");

export default function MyTasksPanel({ onClose }) {
  const { language } = useTranslation();
  const lang = ["km", "zh"].includes(language) ? language : "en";
  const navigate = useNavigate();
  const [feeds, setFeeds] = useState({}); // pa → {state: 'loading'|'ok'|'error', data}
  const [decided, setDecided] = useState(readDecided);
  const [collapsed, setCollapsed] = useState({});
  const [showDecided, setShowDecided] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [q, setQ] = useState("");
  const [asking, setAsking] = useState(false);
  const endRef = useRef(null);

  const loadOne = useCallback(async (pa) => {
    setFeeds((f) => ({ ...f, [pa]: { ...(f[pa] || {}), state: "loading" } }));
    try {
      const data = await fetchDept(pa);
      setFeeds((f) => ({ ...f, [pa]: { state: "ok", data } }));
    } catch {
      setFeeds((f) => ({ ...f, [pa]: { state: "error", data: f[pa]?.data } }));
    }
  }, []);
  // Three departments at a time: the M4 demo service is one Mac, so 14 calls at once would slow every PA.
  const loadAll = useCallback(() => {
    const queue = DEPTS.map((d) => d.pa);
    queue.forEach((pa) => setFeeds((f) => ({ ...f, [pa]: { ...(f[pa] || {}), state: "loading" } })));
    const worker = async () => { while (queue.length) await loadOne(queue.shift()); };
    worker(); worker(); worker();
  }, [loadOne]);
  useEffect(() => { loadAll(); }, [loadAll]);
  // A page's own PA panel (sub-menu hubs, Speak Up, …) closes on this event, so it never sits over this panel.
  useEffect(() => { try { window.dispatchEvent(new CustomEvent("yai:big-brain-open")); } catch (e) { /* old browsers */ } }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, asking]);
  useEffect(() => { const k = (e) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);

  const decide = (task, action) => {
    const next = { ...decided, [task.id]: { action, at: new Date().toISOString(), title: task.title, dept: task._dept } };
    setDecided(next); localStorage.setItem(DECIDED_KEY, JSON.stringify(next));
  };
  const undo = (id) => { const next = { ...decided }; delete next[id]; setDecided(next); localStorage.setItem(DECIDED_KEY, JSON.stringify(next)); };

  const groups = useMemo(() => DEPTS.map((d) => {
    const f = feeds[d.pa] || { state: "loading" };
    const tasks = ((f.data && f.data.tasks) || []).filter((t) => !decided[t.id]).map((t) => ({ ...t, _dept: d.pa }))
      .sort((a, b) => rank(a) - rank(b) || dueKey(a).localeCompare(dueKey(b)));
    const urgent = tasks.filter((t) => t.priority === "high").length;
    const approvals = tasks.filter((t) => t.kind === "approval" || (t.actions || []).includes("approve") || /^approve\b/i.test(t.title || "")).length;
    return { d, f, tasks, urgent, approvals };
  }).sort((a, b) => (b.urgent - a.urgent) || (b.tasks.length - a.tasks.length)), [feeds, decided]);

  const total = groups.reduce((s, g) => s + g.tasks.length, 0);
  const totalUrgent = groups.reduce((s, g) => s + g.urgent, 0);
  const totalAppr = groups.reduce((s, g) => s + g.approvals, 0);
  const decidedList = Object.entries(decided);

  const open = (link) => { onClose(); navigate(link || "/"); };

  const ask = async (text) => {
    const question = String(text || "").trim();
    if (!question || asking) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { from: "user", text: question }]);
    setQ(""); setAsking(true);
    const top = groups.flatMap((g) => g.tasks.slice(0, 3).map((t) => `${deptName(g.d, "en")}: ${t.title}${t.due ? ` (due ${t.due})` : ""}`)).slice(0, 15).join("\n");
    try {
      // A PA's own records first (records-first.js); questions about these tasks go to Big Brain with the list.
      const { recordsAnswer } = await import("../chatbot/records-first"); const { plainLinks } = await import("../chatbot/yai-general");
      const rec = await recordsAnswer(question, history, { siteLang: lang }).catch(() => null);
      if (rec) { setMsgs((m) => [...m, { from: "bot", text: plainLinks(rec.text).replace(/\*\*/g, "") }]); return; }
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 58000);
      const r = await fetch(`${API}/boss/query`, {
        method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, lang, history: history.map((m) => ({ from: m.from === "user" ? "user" : "bot", text: m.text })), page: "My tasks & approvals", facts: `Open tasks: ${total} (${totalUrgent} urgent, ${totalAppr} approvals)\n${top}` }),
      });
      clearTimeout(timer);
      const j = await r.json().catch(() => null);
      const answer = j && typeof j.answer === "string" && j.answer.trim();
      setMsgs((m) => [...m, { from: "bot", text: answer || tr("busy", lang) }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: tr("busy", lang) }]);
    } finally { setAsking(false); }
  };

  return createPortal(
    <div className="fixed inset-0 flex justify-end" style={{ zIndex: 2147483000 }} role="dialog" aria-label={tr("title", lang)}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative h-full w-full max-w-[460px] bg-[#0f172a] text-white shadow-2xl flex flex-col border-l border-white/10">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <img src={process.env.PUBLIC_URL + "/assets/modules-image/top-bot.png"} alt="" className="w-9 h-9 rounded-full ring-2 ring-orange-400/70" />
          <div className="flex-1 min-w-0">
            <div className="font-extrabold text-orange-400 leading-tight">{tr("title", lang)}</div>
            <div className="text-[11px] text-slate-400">{tr("sub", lang)}</div>
          </div>
          <button onClick={loadAll} title={tr("retry", lang)} className="p-2 rounded-full hover:bg-white/10"><RefreshCw size={16} /></button>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full hover:bg-white/10"><X size={18} /></button>
        </div>

        <div className="flex gap-2 px-4 py-2 text-[11px] font-bold">
          <span className="rounded-full bg-white/10 px-2.5 py-1">{total} {tr("tasks", lang)}</span>
          <span className="rounded-full bg-rose-600 px-2.5 py-1">{totalUrgent} {tr("urgent", lang)}</span>
          <span className="rounded-full bg-emerald-600 px-2.5 py-1">{totalAppr} {tr("approvals", lang)}</span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
          {groups.map(({ d, f, tasks, urgent }) => {
            const isOpen = !collapsed[d.pa];
            return (
              <div key={d.pa} className="rounded-xl bg-white text-slate-800 shadow">
                <div className="flex items-center gap-2 px-3 py-2">
                  <button onClick={() => setCollapsed((c) => ({ ...c, [d.pa]: isOpen }))} className="flex items-center gap-1.5 flex-1 min-w-0 text-left">
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="font-extrabold text-sm truncate">{deptName(d, lang)}</span>
                    {f.state === "ok" || tasks.length ? <span className="rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold px-1.5">{tasks.length}</span> : null}
                    {urgent > 0 && <span className="rounded-full bg-rose-600 text-white text-[10px] font-bold px-1.5">{urgent}</span>}
                  </button>
                  <button onClick={() => open(d.link)} className="rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold px-2 py-0.5">{tr("open", lang)}</button>
                </div>
                {isOpen && (
                  <div className="px-3 pb-2 space-y-1.5">
                    {f.state === "loading" && !tasks.length && <div className="text-[11px] text-slate-500">{tr("loading", lang)}</div>}
                    {f.state === "error" && !tasks.length && (
                      <div className="flex items-center gap-2 text-[11px] text-amber-700">
                        <span className="flex-1">{tr("noAnswer", lang)}</span>
                        <button onClick={() => loadOne(d.pa)} className="rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold px-2 py-0.5">{tr("retry", lang)}</button>
                      </div>
                    )}
                    {f.state === "ok" && !tasks.length && <div className="flex items-center gap-1.5 text-[11px] text-emerald-700"><CheckCircle2 size={13} /> {tr("clear", lang)}</div>}
                    {tasks.slice(0, 8).map((t) => (
                      <div key={t.id} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] leading-snug">
                        <div className="flex items-start gap-2">
                          <span className={`mt-1 inline-block w-2 h-2 rounded-full flex-shrink-0 ${t.priority === "high" ? "bg-rose-500 animate-pulse" : "bg-sky-400"}`} />
                          <span className="flex-1 font-semibold">{t.title}</span>
                        </div>
                        <div className="pl-4 mt-0.5 text-[10px] text-slate-500">
                          {t.from && <>{tr("from", lang)} {t.from} · </>}{t.due && <>{tr("due", lang)} {t.due}</>}
                        </div>
                        <div className="pl-4 mt-1 flex flex-wrap gap-1.5">
                          <button onClick={() => open(safeLink(t.link, d.link))} className="rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[10px] font-bold px-2.5 py-0.5">{tr("open", lang)}{t.ref ? ` · ${t.ref}` : ""}</button>
                          {(t.actions || []).includes("approve") && <button onClick={() => decide(t, "approve")} className="rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-0.5">{tr("approve", lang)}</button>}
                          {(t.actions || []).includes("reject") && <button onClick={() => decide(t, "reject")} className="rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold px-2.5 py-0.5">{tr("reject", lang)}</button>}
                          {!(t.actions || []).includes("approve") && <button onClick={() => decide(t, "done")} className="rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold px-2.5 py-0.5">{tr("done", lang)}</button>}
                        </div>
                      </div>
                    ))}
                    {tasks.length > 8 && <button onClick={() => open(d.link)} className="text-[10px] font-bold text-blue-600 px-1">+{tasks.length - 8} · {tr("open", lang)} {deptName(d, lang)}</button>}
                  </div>
                )}
              </div>
            );
          })}

          {decidedList.length > 0 && (
            <div className="rounded-xl bg-white/5 border border-white/10">
              <button onClick={() => setShowDecided(!showDecided)} className="w-full flex items-center gap-1.5 px-3 py-2 text-[11px] font-bold text-slate-300">
                {showDecided ? <ChevronDown size={13} /> : <ChevronRight size={13} />} {tr("decided", lang)} · {decidedList.length}
              </button>
              {showDecided && decidedList.map(([id, v]) => (
                <div key={id} className="flex items-center gap-2 px-3 pb-1.5 text-[11px] text-slate-300">
                  <span className={`rounded px-1.5 font-bold text-white ${v.action === "reject" ? "bg-rose-600" : v.action === "approve" ? "bg-emerald-600" : "bg-sky-600"}`}>{tr(v.action, lang)}</span>
                  <span className="flex-1 truncate">{v.title}</span>
                  <button onClick={() => undo(id)} className="flex items-center gap-1 text-orange-300 hover:text-orange-200"><RotateCcw size={11} />{tr("undo", lang)}</button>
                </div>
              ))}
            </div>
          )}
          <div className="text-[10px] text-slate-500 px-1">{tr("demo", lang)}</div>

          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[12px] ${m.from === "user" ? "bg-orange-500 text-white" : "bg-white text-slate-800"}`}>{m.text}</div>
            </div>
          ))}
          {asking && <div className="text-[11px] text-slate-400 px-1">{tr("thinking", lang)}</div>}
          <div ref={endRef} />
        </div>

        <div className="border-t border-white/10 p-3">
          {!msgs.length && <button onClick={() => ask(tr("suggest", lang))} className="mb-2 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px]">{tr("suggest", lang)}</button>}
          <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("ask", lang)} className="flex-1 rounded-xl bg-white text-slate-800 px-3 py-2 text-sm outline-none" />
            <button type="submit" disabled={!q.trim() || asking} className="rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 p-2.5"><Send size={16} /></button>
          </form>
        </div>
      </div>
    </div>
  , document.body);
}
