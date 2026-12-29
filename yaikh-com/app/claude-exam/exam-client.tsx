"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import ClaudeMark from "@/components/claude-mark";
import LangFlags from "@/components/lang-flags";
import { sayIn } from "@/components/yai-chat/copy";
import { useLang } from "../i18n";
import { PAGES } from "../i18n-pages";

const SOURCE = "https://www.claude.com/blog/four-role-based-claude-certifications";
const PEARSON = "https://www.pearsonvue.com/us/en/anthropic.html";
const EXAMS = [
  "Claude Certified Architect: Foundations",
  "Claude Certified Architect: Professional",
  "Claude Certified Developer: Foundations",
  "Claude Certified Developer: Professional",
  "Claude Certified Associate: Foundations",
];
/** Two paths, three arrows each; the architect is the main one and comes first (Gamini, 2026-12-29). No `exam` = our own sessions. */
const PATHS: { title: string; steps: { step: string; who: string; exam?: string }[] }[] = [
  { title: "ex.pathA", steps: [{ step: "ex.aware", who: "ex.awareA" }, { step: "ex.foundation", who: "ex.who3", exam: EXAMS[0] }, { step: "ex.professional", who: "ex.who4", exam: EXAMS[1] }] },
  { title: "ex.pathD", steps: [{ step: "ex.aware", who: "ex.awareD" }, { step: "ex.foundation", who: "ex.who2", exam: EXAMS[2] }, { step: "ex.professional", who: "ex.who5", exam: EXAMS[3] }] },
];
const ARROW_COLOR = ["bg-[#FB9A63]", "bg-[#FFCB47]", "bg-[#62C370]"];
const LOGO = "grid h-16 w-16 place-items-center rounded-full bg-[#F0EEE6] object-cover shadow-lg";
const STEPS = ["ex.s1", "ex.s2", "ex.s3", "ex.s4"];

/** Khmer, English and Chinese together until the visitor picks a flag; then that language alone. */
function Words({ k, bold = false, dark = false }: { k: string; bold?: boolean; dark?: boolean }) {
  const { t, lang, picked } = useLang();
  const size = bold ? "text-[17px] font-bold" : "text-[15px]";
  const [main, soft, faint] = dark ? ["text-yai-navy", "text-yai-navy", "text-yai-navy/85"] : ["text-white", "text-white/90", "text-white/70"];
  if (picked) return <span lang={lang} className={`block leading-relaxed ${main} ${size}`}>{t(k)}</span>;
  const [en, km, zh] = PAGES[k];
  return (
    <>
      <span lang="km" className={`block font-bold leading-relaxed ${main} ${bold ? "text-[17px]" : "text-[15px]"}`}>{km}</span>
      <span className={`block leading-snug ${soft} ${size}`}>{en}</span>
      <span lang="zh" className={`mt-0.5 block text-[13px] ${faint}`}>{zh}</span>
    </>
  );
}

export default function ExamClient() {
  const { t, lang, picked } = useLang();
  const [form, setForm] = useState<string | null>(null);
  const km = (k: string) => (picked ? null : <span lang="km" className="block text-[14px] font-bold">{PAGES[k][1]}</span>);
  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-5xl pb-24">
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
            {!picked && <span lang="km" className="block text-xl font-bold leading-relaxed">ការប្រឡងវិញ្ញាបនបត្រ Claude</span>}
            <span lang={lang} className="block text-3xl font-extrabold leading-snug sm:text-4xl sm:leading-snug">{t("nav.exam")}</span>
            {!picked && <span lang="zh" className="block text-sm text-white/75">Claude 认证考试</span>}
          </h1>
        </header>

        {PATHS.map((p) => (
          <section key={p.title} className="mt-8">
            <h2 className="mb-3 text-2xl font-extrabold leading-snug">{picked ? t(p.title) : [PAGES[p.title][1], PAGES[p.title][0], PAGES[p.title][2]].join(" · ")}</h2>
            <ol className="grid gap-2 md:grid-cols-3">
              {p.steps.map((s, i) => {
                const cls = `path-arrow flex h-full w-full flex-col items-start text-left text-yai-navy transition hover:brightness-110 ${ARROW_COLOR[i]}`;
                const inner = (
                  <>
                    <Words k={s.step} bold dark />
                    {s.exam && <span className="mt-2 block text-[17px] font-extrabold leading-snug">{s.exam}</span>}
                    <span className="mt-2 block"><Words k={s.who} dark /></span>
                    <span className="mt-auto block pt-3 text-[15px] font-extrabold underline underline-offset-4">{picked ? t(s.exam ? "ev.register" : "ex.events") : `${PAGES[s.exam ? "ev.register" : "ex.events"][1]} · ${PAGES[s.exam ? "ev.register" : "ex.events"][0]}`}</span>
                  </>
                );
                return (
                  <li key={s.step}>
                    {s.exam ? <button type="button" onClick={() => setForm(s.exam!)} className={cls}>{inner}</button> : <Link href="/events" className={cls}>{inner}</Link>}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}

        <section className="mt-8 flex flex-col gap-1 rounded-2xl border-2 border-yai-orange bg-yai-orange/15 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div><Words k="ex.free" bold /></div>
          <div className="shrink-0"><Words k="ex.freeT" /></div>
        </section>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s} className="rounded-2xl border border-white/20 bg-black/20 p-5">
              <span className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-yai-orange text-lg font-extrabold">{i + 1}</span>
              <Words k={s} bold />
              <div className="mt-3 border-t border-white/15 pt-3"><Words k={`${s}t`} /></div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => setForm(EXAMS[0])} className="rounded-3xl bg-yai-orange px-8 py-3 text-left leading-snug shadow-lg transition hover:bg-yai-orange/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {km("ex.register")}
            <span className="block text-[19px] font-extrabold">{t("ex.register")}</span>
            <span className="block text-[14px] font-semibold">{t("ex.partner")}</span>
          </button>
          <Link href="/events" className="inline-flex items-center rounded-3xl border border-white/40 px-8 py-3 leading-snug transition hover:bg-white/10">
            <span>{km("ex.events")}<span className="block text-[17px] font-extrabold">{t("ex.events")}</span></span>
          </Link>
        </div>

        <div className="mt-8 max-w-3xl text-[14px] leading-relaxed text-white/75">
          {!picked && <p lang="km">{PAGES["ex.note"][1]}</p>}
          <p>{t("ex.note")} {t("ex.source")}: <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Anthropic, 23 July 2026</a> · <a href={PEARSON} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Pearson, 10 December 2026</a></p>
        </div>
        <Link href="/" className="mt-6 inline-block text-[15px] font-semibold text-white/80 underline hover:text-white">{!picked && <><span lang="km">{PAGES["back.home"][1]}</span> · </>}{t("back.home")}</Link>
      </div>
      {form && <RegisterForm exam={form} onClose={() => setForm(null)} />}
    </main>
  );
}

/** Goes to the team the same way as "Talk to a person" in the chat: stored, and sent to their Telegram group. */
function RegisterForm({ exam, onClose }: { exam: string; onClose: () => void }) {
  const { t, lang } = useLang();
  const say = sayIn(lang);
  const [f, setF] = useState({ name: "", contact: "", exam, website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const first = useRef<HTMLInputElement>(null);
  const set = (key: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => ({ ...v, [key]: e.target.value }));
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
    setState("sending");
    try {
      const r = await fetch("/api/contact-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.name, contact: f.contact, website: f.website, lang, page: "/claude-exam", message: `REGISTER: Claude Certification Exam\nExam: ${f.exam || "Not sure yet, wants advice"}` }),
      });
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.ok) throw new Error("not sent");
      setState("sent");
    } catch {
      setState("error");
    }
  }

  const field = "mt-1 w-full rounded-xl border border-yai-border bg-white px-3.5 py-2.5 text-[16px] font-normal text-yai-navy outline-none focus:border-yai-blue focus:ring-2 focus:ring-yai-blue/20";
  const label = "block text-[14px] font-semibold";
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="exam-form-title" lang={lang} className="fixed inset-0 z-[100] flex items-center justify-center bg-yai-navy/75 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-yai-navy shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="exam-form-title" className="leading-snug">
            <span className="block text-2xl font-extrabold">{t("ex.register")}</span>
            <span className="mt-1 block text-[14px] font-semibold"><ClaudeMark className="mr-1.5 h-4 w-4 align-[-3px]" />{t("ex.partner")}</span>
          </h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100"><X size={22} aria-hidden /></button>
        </div>
        {state === "sent" ? (
          <p role="status" className="mt-6 flex items-start gap-3 rounded-xl bg-green-50 p-4 text-[15px] text-green-900"><Check size={20} className="mt-0.5 shrink-0" aria-hidden />{t("ex.sent")}</p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className={label}>{t("ex.which")}
              <select value={f.exam} onChange={set("exam")} className={field}>
                {EXAMS.map((e) => <option key={e} value={e}>{e}</option>)}
                <option value="">{t("ex.notSure")}</option>
              </select>
            </label>
            <label className={label}>{say("name")}
              <input ref={first} value={f.name} onChange={set("name")} required minLength={2} maxLength={80} autoComplete="name" className={field} />
            </label>
            <label className={label}>{t("ex.reach")}
              <input value={f.contact} onChange={set("contact")} required minLength={5} maxLength={120} className={field} />
            </label>
            {/* Honeypot: off-screen, never shown to a person. */}
            <input value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
            {state === "error" && <p role="alert" className="text-[14px] font-semibold text-red-700">{say("failed")}</p>}
            <button type="submit" disabled={state === "sending"} className="w-full rounded-xl bg-yai-orange px-4 py-3 text-[17px] font-extrabold text-white transition hover:brightness-95 disabled:opacity-60">{state === "sending" ? t("sending") : t("ev.register")}</button>
          </form>
        )}
      </div>
    </div>
  );
}
