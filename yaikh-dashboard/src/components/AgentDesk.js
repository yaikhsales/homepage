// AgentDesk: the AI-native top of a module page (Gamini 2026-12-27: "it cannot be just a 10-year-old list the user has to read").
// The agent's findings come first, then the flow as a picture; the old table stays behind one button.
// Findings are rules over the page's own records: nothing is invented and nothing is sent to an outside AI.
import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, MessageCircle, Sparkles, X } from "lucide-react";

const TONE = {
  red: { bar: "bg-rose-500", chip: "bg-rose-50 text-rose-700 ring-rose-200", big: "text-rose-600" },
  amber: { bar: "bg-amber-500", chip: "bg-amber-50 text-amber-800 ring-amber-200", big: "text-amber-600" },
  blue: { bar: "bg-sky-500", chip: "bg-sky-50 text-sky-800 ring-sky-200", big: "text-sky-600" },
  green: { bar: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800 ring-emerald-200", big: "text-emerald-600" },
};

/** Put a ready question in the page's PA (the person reads it and presses Send). */
export function askAgent(bot, text) {
  try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot, text, at: Date.now() })); } catch (e) { /* private window */ }
  window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot, text } }));
}

export function AgentHero({ agent, checked, checkedLabel, need, needLabel, stats = [], action }) {
  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#0f1f47] via-[#14306b] to-[#0f1f47] text-white p-5 sm:p-6 shadow-lg">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex items-center gap-4 flex-1 min-w-[260px]">
          <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shrink-0">
            <Sparkles size={26} aria-hidden="true" />
          </div>
          <div>
            <div className="text-[13px] font-semibold text-orange-300">{agent}</div>
            <div className="text-[22px] sm:text-[26px] font-black leading-tight">
              <span className="tabular-nums">{checked}</span> <span>{checkedLabel}</span>{" "}
              <span className="text-orange-300"><span className="tabular-nums">{need}</span> <span>{needLabel}</span></span>
            </div>
          </div>
        </div>
        {stats.map((s) => (
          <div key={s.label} className="border-l border-white/20 pl-4">
            <div className="text-[22px] font-black tabular-nums">{s.value}</div>
            <div className="text-[12.5px] text-slate-300">{s.label}</div>
          </div>
        ))}
        {action}
      </div>
    </section>
  );
}

/** What needs a decision: at most three cards, the most serious first. */
export function AgentFindings({ findings: all, onOpen, bot }) {
  const findings = all.filter(Boolean);
  if (!findings.length) return null;
  return (
    <section className={`grid gap-4 ${findings.length > 2 ? "lg:grid-cols-3" : findings.length === 2 ? "lg:grid-cols-2" : ""}`}>
      {findings.slice(0, 3).map((f) => {
        const c = TONE[f.tone] || TONE.blue;
        return (
          <article key={f.key} className="relative bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm overflow-hidden p-5 pt-6 flex flex-col">
            <div className={`absolute inset-x-0 top-0 h-1.5 ${c.bar}`} />
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[17px] font-black text-slate-900 leading-snug">{f.title}</h3>
              <span className={`text-[26px] leading-none font-black tabular-nums ${c.big}`}>{f.value}</span>
            </div>
            <p className="mt-1.5 text-[14px] text-slate-600 leading-relaxed">{f.why}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {f.records.slice(0, 5).map((r) => (
                <button key={r.id} onClick={() => onOpen(r.id)} className={`text-left text-[13px] font-semibold rounded-lg px-2.5 py-1.5 ring-1 hover:brightness-95 ${c.chip}`}>
                  <span>{r.label}</span> <span className="tabular-nums opacity-80">{r.value}</span>
                </button>
              ))}
            </div>
            <div className="mt-auto pt-4">
              <button onClick={() => (f.run ? f.run() : askAgent(bot, f.ask))} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-700 text-white text-[14px] font-bold px-4 py-2.5">
                {f.run ? <Sparkles size={16} aria-hidden="true" /> : <MessageCircle size={16} aria-hidden="true" />}<span>{f.action}</span>
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}

/** The flow as a picture: one column per step, one small card per record. */
export function AgentFlow({ title, steps, onOpen, plain }) {
  return (
    <section className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm p-5">
      <h2 className="text-[17px] font-black text-slate-900 mb-4">{title}</h2>
      <div className={`grid gap-3 sm:grid-cols-2 ${steps.length === 3 ? "lg:grid-cols-3" : steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
        {steps.map((s, i) => (
          <div key={s.key} className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              {plain
                ? <span className={`w-3 h-3 rounded-full shrink-0 ${(TONE[s.tone] || TONE.blue).bar}`} aria-hidden="true" />
                : <span className={`w-7 h-7 rounded-full text-white text-[13px] font-black flex items-center justify-center shrink-0 ${(TONE[s.tone] || TONE.blue).bar}`}>{i + 1}</span>}
              <span className="text-[14px] font-bold text-slate-800 truncate">{s.label}</span>
              <span className="ml-auto text-[13px] font-bold text-slate-500 tabular-nums">{s.records.length}</span>
            </div>
            <div className="rounded-xl bg-slate-50 ring-1 ring-slate-100 p-2 space-y-2 min-h-[72px]">
              {s.records.slice(0, 4).map((r) => (
                <button key={r.id} onClick={() => onOpen(r.id)} className="w-full text-left bg-white rounded-lg ring-1 ring-slate-200 hover:ring-slate-400 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    {r.flag && <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />}
                    <span className="text-[13px] font-bold text-slate-800 truncate">{r.label}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-[12.5px] text-slate-500"><span className="truncate">{r.sub}</span><span className="font-bold text-slate-700 tabular-nums">{r.value}</span></div>
                </button>
              ))}
              {s.records.length > 4 && <div className="text-center text-[12.5px] font-semibold text-slate-500 tabular-nums">+{s.records.length - 4}</div>}
              {!s.records.length && <div className="text-center text-[13px] text-slate-400 py-3">—</div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const mins = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
export const overlaps = (a, b) => a.date === b.date && mins(a.start) < mins(b.end) && mins(b.start) < mins(a.end);

/** One day as lanes (a car or a room per lane): blocks sit at their real hours, clashes are red. */
export function AgentTimeline({ title, lanes, onOpen, now, from = 6, to = 20, children }) {
  const span = (to - from) * 60, pos = (t) => Math.min(100, Math.max(0, ((mins(t) - from * 60) / span) * 100));
  const hours = []; for (let h = from; h <= to; h += 2) hours.push(h);
  return (
    <section className="bg-white rounded-2xl ring-1 ring-slate-200 shadow-sm p-5">
      <div className="flex flex-wrap items-center gap-3 mb-4"><h2 className="text-[17px] font-black text-slate-900">{title}</h2><div className="ml-auto flex gap-2">{children}</div></div>
      <div className="overflow-x-auto"><div className="min-w-[640px]">
        <div className="flex"><div className="w-40 shrink-0" /><div className="relative flex-1 h-5 text-[12px] text-slate-500 tabular-nums">{hours.map((h, i) => <span key={h} className="absolute" style={{ left: `${((h - from) / (to - from)) * 100}%`, transform: i === 0 ? "none" : i === hours.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}>{h}:00</span>)}</div></div>
        {lanes.map((l) => {
          // Blocks that clash share the lane as rows, so none hides another.
          const rows = [];
          l.blocks.forEach((b) => { let r = rows.findIndex((x) => x.every((o) => !(mins(o.start) < mins(b.end) && mins(b.start) < mins(o.end)))); if (r < 0) { rows.push([]); r = rows.length - 1; } rows[r].push(b); });
          return (
            <div key={l.key} className="flex border-t border-slate-100 py-1.5">
              <div className="w-40 shrink-0 pr-3 self-center"><div className="text-[14px] font-bold text-slate-800 truncate">{l.label}</div><div className="text-[12.5px] text-slate-500 truncate">{l.sub}</div></div>
              <div className="relative flex-1 rounded-lg bg-slate-50" style={{ height: Math.max(1, rows.length) * 40 }}>
                {now && <span className="absolute inset-y-0 w-0.5 bg-orange-500 z-10" style={{ left: `${pos(now)}%` }} aria-hidden="true" />}
                {rows.map((r, i) => r.map((b) => (
                  <button key={b.id} onClick={() => onOpen(b.id)} title={`${b.start}–${b.end} ${b.label}`} style={{ left: `${pos(b.start)}%`, width: `${Math.max(4, pos(b.end) - pos(b.start))}%`, top: i * 40 + 3, height: 34 }}
                    className={`absolute rounded-md px-2 text-left text-white text-[12.5px] font-semibold truncate transition-all duration-700 hover:brightness-110 ${b.tone === "amber" ? "bg-amber-700" : b.tone === "red" ? "bg-rose-600" : b.tone === "green" ? "bg-emerald-700" : "bg-sky-700"}`}>{b.label}</button>
                )))}
              </div>
            </div>
          );
        })}
      </div></div>
    </section>
  );
}

/** Two-column facts inside a sheet. */
export function Facts({ rows }) {
  return <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[14.5px]">{rows.filter(([, v]) => v).map(([k, v]) => <React.Fragment key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-800">{v}</dd></React.Fragment>)}</dl>;
}

/** Before the rows arrive (or when they do not): never a blank page. */
export function DeskWait({ loading, error, onRetry }) {
  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#0f1f47] via-[#14306b] to-[#0f1f47] text-white p-6 shadow-lg flex flex-wrap items-center gap-4" role="status">
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shrink-0 ${loading ? "animate-pulse" : ""}`}><Sparkles size={26} aria-hidden="true" /></div>
      <div className="text-[20px] font-black flex-1 min-w-[200px]">{loading ? "The agent is reading the records…" : error ? "The records did not load." : "Nothing to check now."}</div>
      {!loading && <button onClick={onRetry} className="rounded-xl bg-orange-700 hover:bg-orange-600 px-4 py-3 text-[14px] font-bold">Try again</button>}
    </section>
  );
}

/** The old table, one tap away. */
export function FullList({ count, onToggle, children }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => { setOpen(!open); if (onToggle) onToggle(!open); }} aria-expanded={open} className="mx-auto flex items-center gap-2 rounded-xl bg-white ring-1 ring-slate-300 hover:ring-slate-500 px-5 py-2.5 text-[14px] font-bold text-slate-700">
        <span>{open ? "Hide the full list" : "Show the full list"}</span>
        <span className="tabular-nums text-slate-500">{count}</span>
        {open ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
      </button>
      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

/** One record, opened from a card. */
export function AgentSheet({ title, sub, value, onClose, children }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[120] bg-slate-900/50 flex items-center justify-center p-4 lg:pr-[490px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1"><h2 className="text-[20px] font-black text-slate-900 leading-snug">{title}</h2><div className="text-[13.5px] text-slate-500">{sub}</div></div>
          <div className="text-[24px] font-black text-slate-900 tabular-nums">{value}</div>
          <button onClick={onClose} aria-label="Close" className="p-2 -m-1 rounded-lg hover:bg-slate-100 text-slate-500"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
