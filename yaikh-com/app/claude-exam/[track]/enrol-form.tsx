"use client";

/* Enrolment in four short steps: contact, password, details, rules. The first step is saved at once, so Texlink can
 * reach someone who stops there; the last one creates the student's account and opens /claude-exam/my. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PARTNER_EMAIL_USD, PATHS, TRAINING_USD, type Track } from "@/lib/exam-program";
import { useLang } from "../../i18n";
import { Lines, TELEGRAM_URL, useCopy } from "../ui";

export const FIELD = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[17px] text-yai-navy outline-none placeholder:text-slate-500 focus:border-yai-blue focus:ring-2 focus:ring-yai-blue/25 aria-[invalid=true]:border-red-600";
export const LABEL = "block text-[16px] font-semibold leading-relaxed text-yai-navy";
export const SUBMIT = "min-h-[52px] flex-1 rounded-full bg-yai-orange px-5 py-3 text-[18px] font-bold leading-snug text-white transition hover:bg-yai-orange-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yai-navy disabled:opacity-60";

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_KM = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
/** The form step on which each field sits, to go back to the one that needs correcting. */
const STEP_OF: Record<string, number> = { email: 1, telegram: 1, exists: 1, expired: 1, password: 2, name: 3, birthDate: 3, school: 3, subject: 3, country: 3, path: 3, agreed: 4 };

export default function EnrolForm({ track }: { track: Track }) {
  const { lang, picked } = useLang();
  const { say, line } = useCopy();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ email: "", telegram: "", password: "", name: "", day: "", month: "", year: "", school: "", subject: "", country: "", path: PATHS[0] as string, agreed: false, website: "" });
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current) heading.current?.focus(); }, [step]);

  const go = (n: number) => { moved.current = true; setStep(n); };
  const set = (key: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setWrong(""); setF((v) => ({ ...v, [key]: e.target.value })); };
  const fail = (error: string) => {
    const known = STEP_OF[error];
    setWrong(known ? error : error === "too many" ? "many" : "server");
    if (known && known !== step) go(known);
  };
  const birthDate = f.year && f.month && f.day ? `${f.year}-${f.month}-${f.day.padStart(2, "0")}` : "";

  async function post(body: object) {
    const r = await fetch("/api/exam-students/enrol", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false, error: "server" }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setWrong("");
    if (step === 2) return f.password.length < 8 ? setWrong("password") : go(3);
    if (step === 3) {
      if (f.name.trim().length < 2 || !/^[\p{Script=Latin}\p{M}' .-]+$/u.test(f.name.trim())) return setWrong("name");
      const born = new Date(`${birthDate}T00:00:00Z`);
      if (!birthDate || Number.isNaN(born.getTime()) || born.toISOString().slice(0, 10) !== birthDate) return setWrong("birthDate");
      if (f.school.trim().length < 2) return setWrong("school");
      if (f.subject.trim().length < 2) return setWrong("subject");
      if (track === "international" && f.country.trim().length < 2) return setWrong("country");
      return go(4);
    }
    if (step === 4 && !f.agreed) return setWrong("agreed");
    setBusy(true);
    try {
      const reply = step === 1
        ? await post({ step: "contact", track, email: f.email, telegram: f.telegram, lang: picked ? lang : "", website: f.website })
        : await post({ step: "finish", token, password: f.password, name: f.name, birthDate, school: f.school, subject: f.subject, country: f.country, path: f.path, agreed: f.agreed });
      if (!reply.ok) fail(reply.error);
      else if (step === 1) { setToken(reply.token); go(2); }
      else { router.push("/claude-exam/my"); return; }
    } catch {
      fail("server");
    }
    setBusy(false);
  }

  const invalid = (k: string) => (wrong === k ? { "aria-invalid": true as const, "aria-describedby": "enrol-wrong" } : {});
  const rules: [string, number?][] = [
    [`r.${track}`, TRAINING_USD[track]], ["r.mail", PARTNER_EMAIL_USD], ["r.exam"], ["r.true"], ["r.decide"], ["r.data"],
  ];
  const thisYear = new Date().getFullYear();

  return (
    <section className="rounded-3xl bg-white p-6 text-yai-navy shadow-2xl sm:p-7">
      <h2 className="text-[24px] font-bold"><Lines of={say("enrol")} rest="font-serif font-semibold text-yai-blue" /></h2>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <span key={n} className={`h-2 flex-1 rounded-full ${n <= step ? "bg-yai-orange" : "bg-slate-200"}`} />)}
      </div>
      <h3 ref={heading} tabIndex={-1} className="mt-4 text-[18px] font-bold leading-relaxed outline-none"><span className="text-yai-orange-dark">{step} / 4</span> {line(`e${step}`)}</h3>

      <form onSubmit={submit} noValidate className="mt-3 space-y-5">
        {step === 1 && (
          <>
            <p className="text-[16px]"><Lines of={say("e1t")} rest="text-slate-600" /></p>
            <label className={LABEL}>{line("email")}
              <input type="email" value={f.email} onChange={set("email")} maxLength={160} autoComplete="email" placeholder="name@gmail.com" className={FIELD} {...invalid("email")} />
            </label>
            <label className={LABEL}>{line("telegram")}
              <input value={f.telegram} onChange={set("telegram")} maxLength={80} placeholder="@name / 012 345 678" autoCapitalize="none" className={FIELD} {...invalid("telegram")} />
            </label>
            {/* Honeypot: off-screen, never shown to a person. */}
            <input value={f.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
          </>
        )}

        {step === 2 && (
          <>
            <input type="email" value={f.email} readOnly autoComplete="username" hidden />
            <label className={LABEL}>{line("pw")}
              <input type={show ? "text" : "password"} value={f.password} onChange={set("password")} maxLength={200} autoComplete="new-password" className={FIELD} {...invalid("password")} />
            </label>
            <label className="flex min-h-[44px] items-center gap-3 text-[16px]"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5 accent-yai-blue" />{line("pwShow")}</label>
          </>
        )}

        {step === 3 && (
          <>
            <label className={LABEL}>{line("name")}
              <input value={f.name} onChange={set("name")} maxLength={80} autoComplete="name" placeholder="SOK DARA" className={FIELD} {...invalid("name")} />
            </label>
            {/* Three lists: a phone's date wheel starts at today, far from a birth year. */}
            <fieldset {...invalid("birthDate")}>
              <legend className={LABEL}>{line("birth")}</legend>
              <div className="grid grid-cols-[1fr_1.7fr_1.2fr] gap-2">
                <select aria-label={line("day")} value={f.day} onChange={set("day")} autoComplete="bday-day" className={`${FIELD} !px-2.5`}>
                  <option value="">{say("day")[0].text}</option>
                  {Array.from({ length: 31 }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
                </select>
                <select aria-label={line("month")} value={f.month} onChange={set("month")} autoComplete="bday-month" className={`${FIELD} !px-2.5`}>
                  <option value="">{say("month")[0].text}</option>
                  {MONTHS.map((m, i) => <option key={m} value={m}>{say("month").length > 1 ? `${MONTH_KM[i]} · ${MONTH_EN[i].slice(0, 3)}` : MONTH_EN[i]}</option>)}
                </select>
                <select aria-label={line("yearB")} value={f.year} onChange={set("year")} autoComplete="bday-year" className={`${FIELD} !px-2.5`}>
                  <option value="">{say("yearB")[0].text}</option>
                  {Array.from({ length: 90 }, (_, i) => String(thisYear - 10 - i)).map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
            </fieldset>
            <label className={LABEL}>{line("school")}
              <input value={f.school} onChange={set("school")} maxLength={120} autoComplete="organization" className={FIELD} {...invalid("school")} />
            </label>
            <label className={LABEL}>{line("subject")}
              <input value={f.subject} onChange={set("subject")} maxLength={120} className={FIELD} {...invalid("subject")} />
            </label>
            {track === "international" && (
              <label className={LABEL}>{line("country")}
                <input value={f.country} onChange={set("country")} maxLength={60} autoComplete="country-name" className={FIELD} {...invalid("country")} />
              </label>
            )}
            <label className={LABEL}>{line("path")}
              <select value={f.path} onChange={set("path")} className={FIELD}>
                {PATHS.map((p) => <option key={p} value={p}>{line(`path.${p}`)}</option>)}
              </select>
            </label>
          </>
        )}

        {step === 4 && (
          <>
            <ul className="space-y-3.5 text-[16px]">
              {rules.map(([k, x]) => <li key={k} className="border-l-4 border-yai-orange pl-3.5"><Lines of={say(k, x)} first="font-semibold" rest="text-slate-600" /></li>)}
            </ul>
            <p className="rounded-xl bg-yai-cream px-4 py-3 text-[17px] font-bold"><Lines of={say("nopay")} rest="" /></p>
            <label className="flex items-start gap-3 text-[17px] font-semibold">
              <input type="checkbox" checked={f.agreed} onChange={(e) => { setWrong(""); setF((v) => ({ ...v, agreed: e.target.checked })); }} className="mt-1 h-6 w-6 shrink-0 accent-yai-blue" {...invalid("agreed")} />
              <span><Lines of={say("agree")} rest="" /></span>
            </label>
          </>
        )}

        <div id="enrol-wrong" role="alert">
          {wrong && (
            <p className="text-[16px] font-semibold text-red-700">
              <Lines of={say(`x.${wrong}`)} rest="" />
              {wrong === "exists" && <Link href="/claude-exam/my" className="mt-1 inline-block underline">{line("signin")}</Link>}
              {wrong === "server" && <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block underline">{line("write")}</a>}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          {step > 1 && <button type="button" disabled={busy} onClick={() => { setWrong(""); go(step - 1); }} className="min-h-[52px] rounded-full border border-slate-300 px-5 text-[17px] font-semibold hover:bg-slate-50">{say("back")[0].text}</button>}
          <button type="submit" disabled={busy} className={SUBMIT}>{line(busy ? "wait" : step === 4 ? "send" : "next")}</button>
        </div>
      </form>
      {step === 1 && <p className="mt-5 border-t border-slate-200 pt-4 text-[16px]"><Link href="/claude-exam/my" className="font-semibold text-yai-blue underline underline-offset-4">{line("signin")}</Link></p>}
    </section>
  );
}
