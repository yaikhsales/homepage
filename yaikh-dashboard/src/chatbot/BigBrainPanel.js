import { warmSim } from "./pa-sim-skills";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { generateBossResponse, getSkills } from "./gemini-api";
import { m4BusyLine } from "./m4-gate";
import StillThinking from "./StillThinking";
import { getPaPageContext } from "./page-context";
import { snapshot as recordsSnapshot } from "./yai-general";
import { langOf6, untranslated } from "./pa-skill-kit";
import { recordsAnswer, attentionNote } from "./records-first";

/* Compact green Big Brain panel — drives the dashboard pages (Management
 * Dashboard / System Analysis / SOP) as a pop-up, not a full-screen takeover.
 * Matches the PA compact geometry (fixed bottom-6 right-6, w-[400px],
 * max-h-[96vh]) and sets body.yai-pa-open so the 436px floor reservation works.
 *
 * Big Brain carries the 4 skills across ALL departments (pa="all"):
 *   Alerts (red/amber tasks waiting) · Reminders (meetings/trainings/questions)
 *   · Forecasts (predictions, text or chart) · Ask (free-form answers).
 * Alerts/Reminders/Forecasts render from the M1 /pa/skills data — NO Claude.
 * Only Ask uses the chat backend, and only when the boss types.
 *
 * Usage (wired by AppLayout):
 *   import BigBrainPanel from "./chatbot/BigBrainPanel";
 *   <BigBrainPanel page="Management Dashboard" onClose={() => setOpen(false)}
 *                  onNavigate={(path) => navigate(path)} />
 */

const ABOUT_PAGE = /\b(this|these)\b(?! (week|month|year|morning|afternoon|season|quarter|time)\b)|\b(page|screen|chart|table)\b|ទំព័រ|អេក្រង់|តារាង|页|屏幕|图表|\btrang (này|đang)|màn hình|pahina|halaman|skrin/i; // not "this week"
const lang = () => {
  try { return (localStorage.getItem("app-language") || "en").toLowerCase().slice(0, 2); }
  catch { return "en"; }
};

/** The model's "I do not have it" line: never the last word when a PA has the records. */
const NO_RECORD = /not in (our|the) records|គ្មាន(នៅ)?ក្នុងកំណត់ត្រា|(不在|没有在).{0,6}记录/i;

const T = {
  en: { alerts: "Alerts", reminders: "Reminders", forecasts: "Forecasts", ask: "Ask",
        noAlerts: "Nothing waiting — all clear.", noReminders: "No reminders.", noForecasts: "No forecasts yet.",
        thinking: "Thinking…", placeholder: "Ask Big Brain…",
        greeting: (p) => `I'm Big Brain — across all 14 agents. On ${p}, check Alerts, Reminders and Forecasts, or just ask.` },
  km: { alerts: "ជូនដំណឹង", reminders: "រំលឹក", forecasts: "ការព្យាករណ៍", ask: "សួរ",
        noAlerts: "គ្មានអ្វីរង់ចាំ — ស្រួលបួលហើយ។", noReminders: "គ្មានការរំលឹក។", noForecasts: "មិនទាន់មានការព្យាករណ៍។",
        thinking: "កំពុងគិត…", placeholder: "សួរ Big Brain…",
        greeting: (p) => `ខ្ញុំជា Big Brain — លើ agent ទាំង 14។ នៅ ${p} មើលជូនដំណឹង រំលឹក និងការព្យាករណ៍ ឬសួរខ្ញុំ។` },
  zh: { alerts: "警报", reminders: "提醒", forecasts: "预测", ask: "提问",
        noAlerts: "没有待办 — 一切正常。", noReminders: "暂无提醒。", noForecasts: "暂无预测。",
        thinking: "思考中…", placeholder: "问 Big Brain…",
        greeting: (p) => `我是 Big Brain — 统管全部 14 个助手。在「${p}」查看警报、提醒和预测，或直接问我。` },
};

const GREEN_ORB = "radial-gradient(circle at 30% 25%, #a7f3d0 0%, #10b981 55%, #047857 100%)";
const REMINDER_ICON = { meeting: "📅", training: "🎓", question: "❓", deadline: "⏰" };
const TREND = { up: "↑", down: "↓", flat: "→" };

// Tiny inline chart for a forecast (bar or line), no chart lib.
function MiniChart({ chart }) {
  if (!chart || !Array.isArray(chart.x) || !Array.isArray(chart.y) || !chart.y.length) return null;
  const w = 220, h = 48, pad = 2;
  const max = Math.max(...chart.y, 1);
  const n = chart.y.length;
  if (chart.type === "line") {
    const pts = chart.y.map((v, i) => {
      const x = pad + (i * (w - 2 * pad)) / Math.max(1, n - 1);
      const y = h - pad - (v / max) * (h - 2 * pad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    return (
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="mt-1">
        <polyline points={pts} fill="none" stroke="#34d399" strokeWidth="2" />
      </svg>
    );
  }
  const bw = (w - 2 * pad) / n;
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} className="mt-1">
      {chart.y.map((v, i) => {
        const bh = (v / max) * (h - 2 * pad);
        return <rect key={i} x={pad + i * bw + 1} y={h - pad - bh} width={bw - 2} height={bh} rx="1" fill="#34d399" />;
      })}
    </svg>
  );
}

/** A PA answer in a bubble: **bold** and its own "Open → page" links (in-app pages only). */
function Rich({ text, onOpen }) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/experience\/[^)\s]+\))/g);
  return parts.map((p, i) => {
    const link = p.match(/^\[([^\]]+)\]\((\/experience\/[^)\s]+)\)$/);
    if (link) return <button key={i} type="button" onClick={() => onOpen(link[2].replace(/^\/experience/, ""))} className="mt-1 mr-1 px-2.5 py-1 rounded-full bg-emerald-600/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold hover:bg-emerald-600/40">{link[1]}</button>;
    return /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.slice(2, -2)}</strong> : <React.Fragment key={i}>{p}</React.Fragment>;
  });
}

export default function BigBrainPanel({ page = "this page", pa = "all", onClose, onNavigate }) {
  const L = lang();
  const t = T[L] || T.en;
  const [tab, setTab] = useState("answers");
  const [skills, setSkills] = useState(null);
  const [messages, setMessages] = useState(() => [{ from: "bot", text: t.greeting(page) }]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const typingRef = useRef(false);

  const go = useCallback((path) => {
    if (!path) return;
    if (typeof onNavigate === "function") onNavigate(path);
    else { try { window.location.assign(path); } catch { /* noop */ } }
  }, [onNavigate]);

  // Floor reservation like the PA panels.
  useEffect(() => {
    document.body.classList.add("yai-pa-open");
    warmSim();
    return () => document.body.classList.remove("yai-pa-open");
  }, []);

  // Pull the 3 data skills once (pure data, no Claude). Open on Alerts if any.
  useEffect(() => {
    let alive = true;
    getSkills(pa).then((s) => {
      if (!alive) return;
      setSkills(s);
      if (s && s.badge > 0 && !typingRef.current) setTab("alerts"); // never pull someone away from the question they are asking
    });
    return () => { alive = false; };
  }, [pa]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping, tab]);

  // A message typed while Yai is still answering is queued (shown at once) and sent right after — never lost.
  const queueRef = useRef([]);
  const busyRef = useRef(false);
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  const ask = useCallback(async (text) => {
    busyRef.current = true;
    setIsTyping(true);
    try {
      const history = messagesRef.current.map((m) => ({ from: m.from, text: m.text }));
      // The records first: the owning PA's own skill answer, at once, in the asked language (records-first.js).
      const recId = `rec-${Date.now()}`;
      const put = (body) => setMessages((prev) => (prev.some((m) => m.id === recId) ? prev.map((m) => (m.id === recId ? { ...m, text: body } : m)) : [...prev, { from: "bot", id: recId, text: body }]));
      const rec = await recordsAnswer(text, history, { siteLang: L, onFast: put }).catch(() => null);
      if (rec) { put(rec.text); return; }
      const ctx = getPaPageContext();
      // This page's own figures (what the screen publishes) go with a question about this page. Not with the others: with
      // figures attached the guard skips its ready answers ("What needs attention now?" took 14 s instead of 2 s).
      const facts = !ABOUT_PAGE.test(text) ? "" : [ctx.page ? `PAGE: ${ctx.page}${ctx.month ? ` · ${ctx.month}` : ""}` : "", ctx.summary ? `ON SCREEN: ${ctx.summary}` : ""].filter(Boolean).join("\n");
      // Khmer / Chinese: our own records snapshot shows within 3 s while Big Brain (the demo service's guard) answers;
      // its answer then replaces the snapshot in place. No answer → the snapshot stays.
      const ql = { km: "km", kh: "km", zh: "zh", ch: "zh" }[L] || langOf6(text);
      const snapId = ql === "km" || ql === "zh" ? `snap-${Date.now()}` : null;
      let shown = false;
      const noteP = attentionNote(text, L).catch(() => "");
      const bossP = generateBossResponse(text, history, "", { lang: L, page: ctx.page || page, facts, meta: true });
      const snapP = snapId ? recordsSnapshot(ql).catch(() => null) : null;
      if (snapP) {
        const snap = await Promise.race([snapP, new Promise((r) => setTimeout(() => r(null), 3000))]);
        if (snap) { shown = true; setMessages((prev) => [...prev, { from: "bot", id: snapId, text: snap }]); }
      }
      const res = await bossP;
      if (!res || res.fallback || NO_RECORD.test(res.answer)) { // Big Brain had no real answer: the records, if a PA has them
        const r2 = await recordsAnswer(text, history, { siteLang: L, advice: true }).catch(() => null);
        if (r2) { setMessages((prev) => [...prev.filter((m) => m.id !== snapId || !snapId), { from: "bot", text: r2.text }]); return; }
      }
      // never replace the snapshot with the busy line or an untranslated (English) answer to a km/zh question
      let reply = res && !(shown && (res.fallback || untranslated(res.answer, ql))) ? `${res.answer}${await noteP}` : null;
      // snapshot was late (>3 s) and Big Brain came back busy / in English: wait a little longer for our translated records
      if (snapP && !shown && (!res || res.fallback || untranslated(res && res.answer, ql))) {
        const late = await Promise.race([snapP, new Promise((r) => setTimeout(() => r(null), 10000))]);
        if (late) reply = late;
      }
      if (reply == null && !shown) reply = m4BusyLine(ql); // an earlier question is still being answered: no second job
      const parts = String(reply || "").split("\n\n").map((x) => x.trim()).filter(Boolean);
      const bubbles = (parts.length ? parts : [String(reply || "").trim()]).filter(Boolean).map((x) => ({ from: "bot", text: x }));
      setMessages((prev) => {
        const i = snapId ? prev.findIndex((m) => m.id === snapId) : -1;
        if (i < 0) return bubbles.length ? [...prev, ...bubbles] : prev;
        return bubbles.length ? [...prev.slice(0, i), ...bubbles, ...prev.slice(i + 1)] : prev;
      });
    } catch {
      const oops = { en: "One moment — let me try that again.", km: "មួយភ្លែត — សូមសាកល្បងម្ដងទៀត។", zh: "稍等 — 我再试一次。" };
      setMessages((prev) => [...prev, { from: "bot", text: oops[L] || oops.en }]);
    } finally {
      const next = queueRef.current.shift();
      if (next) { ask(next); return; }
      busyRef.current = false;
      setIsTyping(false);
      inputRef.current?.focus();
    }
  }, [page, L]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback(() => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { from: "user", text }]);
    setInput("");
    typingRef.current = true; setTab("answers");
    if (busyRef.current) { queueRef.current.push(text); return; }
    ask(text);
  }, [input, ask]);

  const badge = (skills?.alerts || []).length; // one source: the badge is the number of alerts listed
  const alerts = skills?.alerts || [];
  const reminders = skills?.reminders || [];
  const forecasts = skills?.forecasts || [];

  // pa="all" aggregates every department, so the lists can be long — keep the
  // compact panel readable: red alerts first, cap each tab, show "+N more".
  const MAX = 12;
  const sevRank = (s) => (s === "red" ? 0 : s === "amber" ? 1 : 2);
  const alertsSorted = [...alerts].sort((a, b) => sevRank(a.severity) - sevRank(b.severity));
  const alertsShown = alertsSorted.slice(0, MAX);
  const remindersShown = reminders.slice(0, MAX);
  const forecastsShown = forecasts.slice(0, MAX);
  const more = (n) => (n > MAX ? (
    <div className="text-slate-500 text-xs text-center pt-1">+ {n - MAX} more</div>
  ) : null);

  const TabBtn = ({ id, label, count }) => (
    <button
      onClick={() => setTab(id)}
      className={`relative flex-1 text-xs font-semibold py-2 rounded-lg transition ${
        tab === id ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5"
      }`}
    >
      {label}
      {count > 0 && (
        <span className="absolute -top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] leading-4 text-center">
          {count}
        </span>
      )}
    </button>
  );

  return (
    <div
      className="fixed bottom-6 right-6 w-[400px] max-h-[calc(100vh-11rem)] z-[61] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-emerald-500/30 bg-slate-900"
      style={{ maxWidth: "calc(100vw - 2rem)" }}
      role="dialog"
      aria-label="Big Brain"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: "linear-gradient(90deg,#047857,#065f46)" }}>
        <div className="w-9 h-9 rounded-full flex-shrink-0" style={{ background: GREEN_ORB }} />
        <div className="flex-1 min-w-0">
          <div className="text-white font-bold leading-tight">Big Brain</div>
          <div className="text-emerald-100/80 text-xs truncate">{page}</div>
        </div>
        <button onClick={onClose} aria-label="Close" className="text-emerald-100/80 hover:text-white text-xl leading-none px-2 py-1 rounded-lg hover:bg-white/10">×</button>
      </div>

      {/* Skill tabs */}
      <div className="flex gap-1 px-2 pt-2 bg-slate-900">
        <TabBtn id="alerts" label={t.alerts} count={badge} />
        <TabBtn id="reminders" label={t.reminders} count={0} />
        <TabBtn id="forecasts" label={t.forecasts} count={0} />
        <TabBtn id="answers" label={t.ask} count={0} />
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2" style={{ minHeight: 200 }}>
        {tab === "alerts" && (
          alerts.length ? (<>{alertsShown.map((a) => (
            <button key={a.id} onClick={() => go(a.link)} className="w-full text-left flex items-start gap-2 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition">
              <span className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${a.severity === "red" ? "bg-rose-500" : "bg-amber-400"}`} />
              <span className="flex-1 text-sm text-slate-100 leading-snug">{a.label}</span>
              {a.dept && <span className="text-[10px] uppercase text-slate-400 mt-0.5">{a.dept}</span>}
            </button>
          ))}{more(alerts.length)}</>) : <div className="text-slate-400 text-sm text-center py-6">{t.noAlerts}</div>
        )}

        {tab === "reminders" && (
          reminders.length ? (<>{remindersShown.map((r) => (
            <button key={r.id} onClick={() => go(r.link)} className="w-full text-left flex items-start gap-2 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition">
              <span className="mt-0.5">{REMINDER_ICON[r.type] || "•"}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm text-slate-100 leading-snug">{r.title}</span>
                <span className="block text-xs text-slate-400">
                  {r.when}{r.time ? ` · ${r.time}` : ""}{r.from ? ` · from ${r.from}` : ""}
                </span>
              </span>
            </button>
          ))}{more(reminders.length)}</>) : <div className="text-slate-400 text-sm text-center py-6">{t.noReminders}</div>
        )}

        {tab === "forecasts" && (
          forecasts.length ? (<>{forecastsShown.map((f) => (
            <button key={f.id} onClick={() => go(f.link)} className="w-full text-left p-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-slate-100">{f.metric}</span>
                <span className="text-emerald-300 text-sm">{f.value}{f.unit ? ` ${f.unit}` : ""}</span>
                {f.trend && <span className="text-slate-400 text-xs">{TREND[f.trend] || ""}</span>}
              </div>
              {f.text && <div className="text-xs text-slate-300 mt-0.5 leading-snug">{f.text}</div>}
              <MiniChart chart={f.chart} />
            </button>
          ))}{more(forecasts.length)}</>) : <div className="text-slate-400 text-sm text-center py-6">{t.noForecasts}</div>
        )}

        {tab === "answers" && (
          <>
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-snug whitespace-pre-wrap break-words ${
                  m.from === "user" ? "bg-emerald-600 text-white rounded-br-sm" : "bg-slate-800 text-slate-100 rounded-bl-sm"
                }`}>{m.from === "bot" ? <Rich text={m.text} onOpen={go} /> : m.text}</div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-800 text-slate-400 text-sm px-3 py-2 rounded-2xl rounded-bl-sm">{t.thinking}<StillThinking /></div>
              </div>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      {/* Input (only meaningful on Ask, but always available) */}
      <div className="flex items-end gap-2 p-2 border-t border-white/10 bg-slate-900">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => { typingRef.current = true; setTab("answers"); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={t.placeholder}
          className="flex-1 resize-none bg-slate-800 text-white placeholder:text-slate-500 text-sm rounded-xl px-3 py-2 outline-none max-h-28"
        />
        <button onClick={send} disabled={!input.trim()} aria-label="Send"
          className="flex-shrink-0 w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center">↑</button>
      </div>
    </div>
  );
}
