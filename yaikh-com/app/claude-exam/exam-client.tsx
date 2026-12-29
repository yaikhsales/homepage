"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Check, GraduationCap, Layers, Lightbulb, Mail, Send, X } from "lucide-react";
import ClaudeMark from "@/components/claude-mark";
import LangFlags from "@/components/lang-flags";
import { sayIn } from "@/components/yai-chat/copy";
import { CLAUDE_EXAMS as EXAMS } from "@/lib/claude-exams";
import { useLang } from "../i18n";
import { PAGES } from "../i18n-pages";

const SOURCE = "https://www.claude.com/blog/four-role-based-claude-certifications";
const PEARSON = "https://www.pearsonvue.com/us/en/anthropic.html";
const TELEGRAM_URL = "https://t.me/yaikh1";
const EMAIL = "gamini@yaikh.com";
/** Two paths, three arrows each; the architect is the main one and comes first (Gamini, 2026-12-29). No `exam` = our own sessions. */
const PATHS: { title: string; steps: { step: string; who: string; exam?: string }[] }[] = [
  { title: "ex.pathA", steps: [{ step: "ex.aware", who: "ex.awareA" }, { step: "ex.foundation", who: "ex.who3", exam: EXAMS[0] }, { step: "ex.professional", who: "ex.who4", exam: EXAMS[1] }] },
  { title: "ex.pathD", steps: [{ step: "ex.aware", who: "ex.awareD" }, { step: "ex.foundation", who: "ex.who2", exam: EXAMS[2] }, { step: "ex.professional", who: "ex.who5", exam: EXAMS[3] }] },
];
/** The three arrows wear the homepage's layer colours: cream (Digitalization), Yai blue (Agentic), forest (Full Ai). */
const LOOK = [
  { arrow: "path-cream text-yai-navy", soft: "text-yai-navy/85", faint: "text-yai-navy/75", icon: "bg-yai-orange text-white", pill: "bg-yai-navy text-white", Icon: Lightbulb },
  { arrow: "path-blue text-white", soft: "text-white/95", faint: "text-white/80", icon: "bg-white text-yai-blue", pill: "bg-white text-yai-blue", Icon: Layers },
  { arrow: "path-forest text-white", soft: "text-white/95", faint: "text-white/80", icon: "bg-yai-amber text-yai-forest", pill: "bg-yai-amber text-yai-forest", Icon: Award },
];
const LOGO = "grid h-16 w-16 place-items-center rounded-full bg-[#F0EEE6] object-cover shadow-lg";
const STEPS = ["ex.s1", "ex.s2", "ex.s3", "ex.s4"];

/** Khmer first, English under it, small Chinese last until the visitor picks a flag. The Khmer flag keeps the English
 *  line under the Khmer; any other flag shows that language alone. */
function useLines() {
  const { t, lang, picked } = useLang();
  return (k: string): { lang: string; text: string }[] => {
    if (picked && lang !== "km") return [{ lang, text: t(k) }];
    const [en, km, zh] = PAGES[k];
    const two = [{ lang: "km", text: km }, { lang: "en", text: en }];
    return picked ? two : [...two, { lang: "zh", text: zh }];
  };
}

function Words({ k, bold = false, soft = "text-white/90", faint = "text-white/70" }: { k: string; bold?: boolean; soft?: string; faint?: string }) {
  const lines = useLines()(k);
  const size = bold ? "text-[17px]" : "text-[15px]";
  return (
    <>
      {lines.map((l, i) => (
        <span key={l.lang} lang={l.lang} className={`block ${i === 0 ? `leading-relaxed ${size} ${bold || lines.length > 1 ? "font-bold" : ""}` : i === 1 ? `leading-snug ${size} ${soft}` : `mt-0.5 text-[13px] ${faint}`}`}>{l.text}</span>
      ))}
    </>
  );
}

export default function ExamClient() {
  const { t, picked } = useLang();
  const lines = useLines();
  const [form, setForm] = useState<string | null>(null);
  const joined = (k: string) => lines(k).slice(0, 2).map((l) => l.text).join(" · ");
  const title = picked ? null : { km: "ការប្រឡងវិញ្ញាបនបត្រ Claude", zh: "Claude 认证考试" };
  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-6xl pb-24">
        <div className="mb-6 flex justify-end"><LangFlags big /></div>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          {/* Yai, Claude, Anthropic: three logos, one size, one line (Gamini, 2026-12-29). */}
          <div className="flex shrink-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/yai-logo.jpg" alt="Yai" className={LOGO} />
            <span role="img" aria-label="Claude" className={LOGO}><ClaudeMark className="h-9 w-9" /></span>
            <span role="img" aria-label="Anthropic" className={LOGO}>
              <svg viewBox="0 0 24 24" fill="#191919" aria-hidden="true" className="h-9 w-9"><path d="M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z" /></svg>
            </span>
          </div>
          <h1 className="leading-tight">
            {title && <span lang="km" className="block text-xl font-bold leading-relaxed">{title.km}</span>}
            <span className="block font-serif text-3xl font-semibold leading-snug tracking-tight sm:text-5xl sm:leading-snug">{t("nav.exam")}</span>
            {title && <span lang="zh" className="block text-sm text-white/75">{title.zh}</span>}
          </h1>
        </header>

        {PATHS.map((p, n) => (
          <section key={p.title} className="mt-10">
            <div className="mb-4 flex items-center gap-4">
              <h2 className="leading-snug">
                {lines(p.title).map((l, i) => <span key={l.lang} lang={l.lang} className={i === 0 ? "block text-2xl font-bold leading-relaxed" : i === 1 ? "block font-serif text-2xl font-semibold text-yai-amber" : "block text-[13px] text-white/70"}>{l.text}</span>)}
              </h2>
              <span aria-hidden="true" className="hidden h-px flex-1 bg-gradient-to-r from-yai-orange via-yai-blue-light to-yai-amber md:block" />
              <Award aria-hidden="true" size={26} className="hidden shrink-0 text-yai-amber md:block" />
            </div>
            <ol className="path-row grid gap-2 md:grid-cols-3 md:gap-0">
              {p.steps.map((s, i) => {
                const look = LOOK[i];
                const inner = (
                  <>
                    <span aria-hidden="true" className="path-light" style={{ animationDelay: `${n * 0.5 + i * 0.7}s` }} />
                    <span aria-hidden="true" className="pointer-events-none absolute right-10 top-1 font-serif text-[88px] font-semibold leading-none opacity-[0.14] md:right-14">{i + 1}</span>
                    <span className={`mb-3 grid h-11 w-11 place-items-center rounded-full shadow-md ${look.icon}`}><look.Icon size={22} aria-hidden="true" /></span>
                    {lines(s.step).map((l, j) => <span key={l.lang} lang={l.lang} className={j === 0 ? "block text-xl font-bold leading-relaxed" : j === 1 ? "block font-serif text-xl font-semibold leading-snug" : `block text-[13px] ${look.faint}`}>{l.text}</span>)}
                    <span className="mt-2.5 block"><Words k={s.who} soft={look.soft} faint={look.faint} /></span>
                    {s.exam && <span className="mt-3 block border-t border-current/20 pt-2.5 text-[15px] font-bold leading-snug">{s.exam}</span>}
                    <span className="mt-auto block pt-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-bold ${look.pill}`}>{joined(s.exam ? "ev.register" : "ex.events")}<ArrowRight size={15} aria-hidden="true" /></span></span>
                  </>
                );
                const cls = `path-arrow ${i ? "path-notch" : ""} ${look.arrow}`;
                return (
                  <li key={s.step} className={i ? "md:-ml-5" : ""}>
                    {s.exam ? <button type="button" onClick={() => setForm(s.exam!)} className={cls}>{inner}</button> : <Link href="/events" className={cls}>{inner}</Link>}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}

        <section className="mt-10 flex flex-col gap-4 rounded-2xl border border-yai-amber/50 bg-white/[0.07] p-5 sm:flex-row sm:items-center sm:gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/flag-cambodia.png" alt="" className="h-10 w-auto self-start rounded shadow sm:self-center" />
          <div className="flex-1 text-yai-amber"><Words k="ex.free" bold soft="text-yai-amber font-serif font-semibold" /></div>
          <div className="flex items-center gap-3"><GraduationCap size={26} aria-hidden="true" className="shrink-0 text-yai-amber" /><div><Words k="ex.freeT" /></div></div>
        </section>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s} className="rounded-2xl border border-white/15 bg-white/[0.06] p-5">
              <span className="mb-2 block font-serif text-4xl font-semibold leading-none text-yai-amber">{i + 1}</span>
              <Words k={s} bold />
              <div className="mt-3 border-t border-white/15 pt-3"><Words k={`${s}t`} /></div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => setForm(EXAMS[0])} className="rounded-3xl bg-yai-orange px-8 py-3 text-left leading-snug shadow-lg transition hover:bg-yai-orange/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {lines("ex.register").slice(0, 2).map((l, i) => <span key={l.lang} lang={l.lang} className={i ? "block text-[17px] font-bold" : "block text-[19px] font-extrabold"}>{l.text}</span>)}
            <span className="block text-[14px] font-semibold">{joined("ex.partner")}</span>
          </button>
          <Link href="/events" className="inline-flex items-center rounded-3xl border border-white/40 px-8 py-3 leading-snug transition hover:bg-white/10">
            <span>{lines("ex.events").slice(0, 2).map((l) => <span key={l.lang} lang={l.lang} className="block text-[17px] font-bold">{l.text}</span>)}</span>
          </Link>
        </div>

        <div className="mt-8 max-w-3xl text-[14px] leading-relaxed text-white/75">
          {lines("ex.note").slice(0, 2).map((l) => <p key={l.lang} lang={l.lang}>{l.text}</p>)}
          <p>{joined("ex.source")}: <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Anthropic, 23 July 2026</a> · <a href={PEARSON} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Pearson, 10 December 2026</a></p>
        </div>
        <Link href="/" className="mt-6 inline-block text-[15px] font-semibold text-white/80 underline hover:text-white">{joined("back.home")}</Link>
      </div>
      {form && <ContactForm exam={form} onClose={() => setForm(null)} />}
    </main>
  );
}

/** Nobody can register for the exam alone: the visitor leaves a Telegram or email and Texlink gets a Telegram notice and
 *  an email (/api/exam-register), then writes to them. The two direct links always work, whatever happens to the form. */
function ContactForm({ exam, onClose }: { exam: string; onClose: () => void }) {
  const { lang, picked } = useLang();
  const say = sayIn(picked ? lang : "km");
  const lines = useLines();
  const [f, setF] = useState({ name: "", telegram: "", email: "", exam, website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [wrong, setWrong] = useState("");
  const first = useRef<HTMLInputElement>(null);
  const set = (key: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setWrong(""); setF((v) => ({ ...v, [key]: e.target.value })); };
  useEffect(() => {
    first.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (state === "sending") return;
    if (!f.telegram.trim() && !f.email.trim()) { setWrong("ex.need"); return; }
    setState("sending");
    try {
      const r = await fetch("/api/exam-register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, lang: picked ? lang : "" }) });
      const body = await r.json().catch(() => null);
      if (r.status === 400) { setWrong(body?.error === "contact" ? "ex.need" : "ex.check"); setState("idle"); return; }
      if (!r.ok || !body?.ok) throw new Error("not sent");
      setState("sent");
    } catch {
      setState("error");
    }
  }

  /* Khmer over English, in one line for labels and buttons. */
  const pair = (k: string) => lines(k).slice(0, 2).map((l) => l.text).join(" · ");
  const field = "mt-1 w-full rounded-xl border border-yai-border bg-white px-3.5 py-2.5 text-[16px] font-normal text-yai-navy outline-none placeholder:text-slate-500 focus:border-yai-blue focus:ring-2 focus:ring-yai-blue/20";
  const label = "block text-[14px] font-semibold leading-relaxed";
  const direct = "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-yai-blue/30 px-4 text-[15px] font-bold text-yai-blue transition hover:bg-yai-blue/5";
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="exam-form-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-yai-navy/75 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white text-yai-navy shadow-2xl">
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-yai-navy to-yai-blue px-6 py-4 text-white">
          <h2 id="exam-form-title" className="leading-snug">
            {lines("ex.register").slice(0, 2).map((l, i) => <span key={l.lang} lang={l.lang} className={i ? "block font-serif text-lg font-semibold text-yai-amber" : "block text-xl font-bold leading-relaxed"}>{l.text}</span>)}
          </h2>
          <button type="button" onClick={onClose} aria-label={pair("close")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white hover:bg-white/15"><X size={22} aria-hidden /></button>
        </div>
        <div className="p-6">
          {state === "sent" ? (
            <div role="status" className="flex items-start gap-3 rounded-xl bg-green-50 p-4 text-[15px] text-green-900"><Check size={20} className="mt-1 shrink-0" aria-hidden /><div><Words k="ex.sent" soft="text-green-900" faint="text-green-800" /></div></div>
          ) : (
            <form onSubmit={submit} noValidate={false} className="space-y-4">
              <div className="rounded-xl bg-yai-cream px-4 py-3"><Words k="ex.how" soft="text-yai-navy" faint="text-yai-navy/75" /></div>
              <label className={label}>{pair("ex.name")}
                <input ref={first} value={f.name} onChange={set("name")} required minLength={2} maxLength={80} autoComplete="name" className={field} />
              </label>
              <label className={label}>{pair("ex.tg")}
                <input value={f.telegram} onChange={set("telegram")} maxLength={80} placeholder="@name / 012 345 678" autoCapitalize="none" className={field} />
              </label>
              <label className={label}>{pair("ex.mail")}
                <input type="email" value={f.email} onChange={set("email")} maxLength={160} autoComplete="email" placeholder="name@company.com" className={field} />
              </label>
              <label className={label}>{pair("ex.which")}
                <select value={f.exam} onChange={set("exam")} className={field}>
                  {EXAMS.map((e) => <option key={e} value={e}>{e}</option>)}
                  <option value="">{pair("ex.notSure")}</option>
                </select>
              </label>
              {/* Honeypot: off-screen, never shown to a person. */}
              <input value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
              {(wrong || state === "error") && <p role="alert" className="text-[14px] font-semibold leading-relaxed text-red-700">{wrong ? pair(wrong) : say("failed")}</p>}
              <button type="submit" disabled={state === "sending"} className="w-full rounded-xl bg-yai-orange px-4 py-3 text-[17px] font-extrabold text-white transition hover:brightness-95 disabled:opacity-60">{pair(state === "sending" ? "sending" : "ex.contactMe")}</button>
            </form>
          )}
          <div className="mt-5 border-t border-yai-border pt-4">
            <p className="mb-2 text-center text-[14px] font-semibold leading-relaxed text-slate-600">{pair("ex.direct")}</p>
            <div className="flex flex-wrap gap-3">
              <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className={direct}><Send size={17} aria-hidden="true" />Telegram</a>
              <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Claude exam: ${f.exam || "advice"}`)}`} className={direct}><Mail size={17} aria-hidden="true" />Email</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
