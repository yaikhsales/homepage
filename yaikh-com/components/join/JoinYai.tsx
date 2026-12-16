"use client";

/* JOIN Yai — job posts that factories share from YHR → Recruitment.
 *
 * On the home page this is one slim band. The nav link "JOIN Yai" (#join)
 * and a shared link yaikh.com/join/<no> open a pop-up (full screen on a
 * phone):
 *   1. the open job titles, grouped by post ("View poster" shows the poster)
 *   2. tap a title → phone / Telegram / email → "Create profile"
 *      (a returning person is greeted by first name only; nothing stored is
 *      shown back)
 *   3. the first application — one short step (Gamini's official form,
 *      lib/job-post FORM_FIELDS), with "Drop CV / Attach CV" to fill it
 *   4. sent → Received Applicants in YHR → Recruitment.
 * Language: ខ្មែរ / English / 中文; the chosen language sits above English.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScaledPoster } from "./JobPoster";
import {
  ALT_CONTACT_TITLE,
  FORM_FIELDS,
  dateEn,
  dateKm,
  salaryText,
  type Bilingual,
  type FormField,
  type JobPost,
} from "@/lib/job-post";

type Post = JobPost & { no: string; status: string; company?: string };
type UiLang = "km" | "en" | "zh";
type Who = { known: boolean; first_name: string | null; applied: { post_no: string; position: string }[] };

const FIELD =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] text-slate-900 placeholder-slate-400 focus:border-yai-blue focus:outline-none focus:ring-2 focus:ring-yai-blue/20";

const tx = (b: Bilingual, l: UiLang) => (l === "zh" ? b.zh || b.en : l === "en" ? b.en : b.km || b.en);

/** Chosen language on top, English underneath (or English alone). */
function Two({ b, l, big }: { b: Bilingual; l: UiLang; big?: boolean }) {
  const top = tx(b, l);
  return (
    <>
      <span className={big ? "block" : ""}>{top}</span>
      {l !== "en" && top !== b.en && <span className={`${big ? "block text-[0.8em]" : "ml-1 text-[0.85em]"} font-normal text-slate-500`}>{b.en}</span>}
    </>
  );
}

const S = {
  jobs: { km: "ការងារកំពុងជ្រើសរើស", en: "Open jobs", zh: "招聘职位" },
  pick: { km: "ចុចលើមុខតំណែងដើម្បីដាក់ពាក្យ", en: "Tap a job to apply", zh: "点击职位申请" },
  poster: { km: "មើលប័ណ្ណប្រកាស", en: "View poster", zh: "查看海报" },
  hide: { km: "លាក់ប័ណ្ណប្រកាស", en: "Hide poster", zh: "隐藏海报" },
  closes: { km: "ផុតកំណត់", en: "Closes", zh: "截止" },
  none: { km: "មិនទាន់មានការងារទេ", en: "No open jobs right now", zh: "暂无招聘" },
  reach: { km: "តើយើងទាក់ទងអ្នកដោយរបៀបណា?", en: "How can we reach you?", zh: "我们如何联系您？" },
  reachHint: { km: "យ៉ាងហោចណាស់មួយ — លេខទូរស័ព្ទល្អបំផុត", en: "At least one — phone is best", zh: "至少填一项，最好是电话" },
  phone: { km: "លេខទូរស័ព្ទ", en: "Phone number", zh: "电话号码" },
  telegram: { km: "តេឡេក្រាម", en: "Telegram", zh: "Telegram" },
  email: { km: "អ៊ីមែល", en: "Email", zh: "电子邮箱" },
  create: { km: "បង្កើតប្រវត្តិរូប", en: "Create profile", zh: "创建个人资料" },
  welcome: { km: "សូមស្វាគមន៍ការត្រឡប់មកវិញ", en: "Welcome back", zh: "欢迎回来" },
  appliedFor: { km: "អ្នកបានដាក់ពាក្យរួច", en: "You already applied for", zh: "您已申请" },
  again: { km: "ផ្ញើម្តងទៀតនឹងកែប្រែពាក្យរបស់អ្នក", en: "Sending again updates your application", zh: "再次提交将更新您的申请" },
  cont: { km: "បន្ត", en: "Continue", zh: "继续" },
  apply: { km: "ពាក្យសុំការងារ", en: "Job application", zh: "求职申请" },
  cv: { km: "ទម្លាក់ CV ឬភ្ជាប់ CV", en: "Drop CV or attach CV", zh: "拖入或上传简历" },
  cvHint: { km: "PDF, Word ឬរូបថត ≤5MB — យើងនឹងបំពេញព័ត៌មានឱ្យ ឬបំពេញដោយដៃខាងក្រោម", en: "PDF, Word or photo, up to 5 MB — we fill in the details, or fill them in by hand below", zh: "PDF、Word 或照片，≤5MB — 自动填写，或在下方手动填写" },
  reading: { km: "កំពុងអាន CV…", en: "Reading your CV…", zh: "正在读取简历…" },
  photo: { km: "រូបថត", en: "Photo", zh: "照片" },
  contact: { km: "ទំនាក់ទំនង", en: "Contact", zh: "联系方式" },
  consent: { km: "ខ្ញុំយល់ព្រមឱ្យក្រុមហ៊ុនទាក់ទងមកខ្ញុំអំពីការងារនេះ", en: "I agree the company may contact me about this job", zh: "我同意公司就此职位与我联系" },
  send: { km: "ផ្ញើពាក្យ", en: "Send application", zh: "提交申请" },
  sending: { km: "កំពុងផ្ញើ…", en: "Sending…", zh: "提交中…" },
  thanks: { km: "អរគុណ! យើងបានទទួលពាក្យរបស់អ្នក", en: "Thank you! We received your application", zh: "谢谢！我们已收到您的申请" },
  next: { km: "ផ្នែកធនធានមនុស្សនឹងទាក់ទងអ្នកដើម្បីណាត់សម្ភាសន៍", en: "HR will contact you to arrange an interview", zh: "人事部将联系您安排面试" },
  more: { km: "មើលការងារផ្សេងទៀត", en: "See other jobs", zh: "查看其他职位" },
  closed: { km: "ការជ្រើសរើសនេះបានបិទហើយ", en: "This job post is closed", zh: "该职位已截止" },
  opt: { km: "មិនចាំបាច់", en: "optional", zh: "选填" },
} satisfies Record<string, Bilingual>;

const DRAFT = (post: string) => `yai-join-draft:${post}`;

/* ─────────────── the form ─────────────── */
function ApplyForm({ post, title, contact, l, onDone }: { post: Post; title: Bilingual; contact: Record<string, string>; l: UiLang; onDone: (no: string, updated: boolean) => void }) {
  const positions = post.titles.map((t) => t.en || t.km || t.zh || "");
  const initial = useMemo(() => {
    const base: Record<string, string> = { nationality: l === "zh" ? "Chinese" : "Cambodian" };
    try {
      Object.assign(base, JSON.parse(localStorage.getItem(DRAFT(post.no)) || "{}"));
    } catch {}
    base.position = title.en || title.km || title.zh || "";
    return base;
  }, [post.no, title, l]);
  const [a, setA] = useState<Record<string, string>>(initial);
  const [c, setC] = useState(contact);
  const [cv, setCv] = useState<{ id: string; name: string } | null>(null);
  const [photo, setPhoto] = useState<{ id: string; url: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const cvInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  // Draft stays on this phone only (never on the server), so nothing personal is shown to anyone else.
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT(post.no), JSON.stringify(a));
    } catch {}
  }, [a, post.no]);

  const set = (k: string, v: string) => setA((x) => ({ ...x, [k]: v }));

  const upload = async (file: File, kind: "cv" | "photo") => {
    setError("");
    setNote("");
    if (file.size > 5 * 1024 * 1024) return setError("The file is over 5 MB.");
    setBusy(kind);
    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);
      const r = await fetch("/api/join/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Upload failed.");
      if (kind === "photo") setPhoto({ id: j.id, url: URL.createObjectURL(file) });
      else {
        setCv({ id: j.id, name: file.name });
        const got = (j.fields || {}) as Record<string, string>;
        // Fill only what the applicant has not typed yet.
        setA((x) => {
          const y = { ...x };
          for (const [k, v] of Object.entries(got)) if (!y[k] || (k === "nationality" && Object.keys(got).length)) y[k] = v;
          return y;
        });
        setNote(j.note || "");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy("");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("send");
    setError("");
    try {
      const r = await fetch("/api/join/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post_no: post.no, ...c, answers: a, cv_id: cv?.id, photo_id: photo?.id, consent, website: "" }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) setError(j.error || "Could not send. Please try again.");
      else {
        try {
          localStorage.removeItem(DRAFT(post.no));
        } catch {}
        onDone(j.no, !!j.updated);
      }
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const input = (f: FormField) => {
    const v = a[f.key] || "";
    if (f.type === "radio")
      return (
        <div className="flex gap-2">
          {f.options!.map((o) => (
            <button type="button" key={o.value} onClick={() => set(f.key, o.value)} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${v === o.value ? "border-yai-blue bg-yai-blue text-white" : "border-slate-300 bg-white text-slate-700"}`}>
              <Two b={o.label} l={l} />
            </button>
          ))}
        </div>
      );
    if (f.type === "select") {
      const opts = f.key === "position" ? post.titles.map((t) => ({ value: t.en || t.km || t.zh || "", label: t })) : f.options || [];
      return (
        <select value={v} onChange={(e) => set(f.key, e.target.value)} className={FIELD} required={f.required}>
          {f.key !== "position" && f.key !== "nationality" && <option value="">—</option>}
          {opts.map((o) => (
            <option key={o.value} value={o.value}>
              {tx(o.label, l)}
              {l !== "en" && tx(o.label, l) !== o.label.en ? ` (${o.label.en})` : ""}
            </option>
          ))}
        </select>
      );
    }
    if (f.type === "textarea") return <textarea value={v} onChange={(e) => set(f.key, e.target.value)} rows={2} maxLength={f.max} className={FIELD} required={f.required} />;
    return <input type={f.type === "date" ? "date" : "text"} value={v} onChange={(e) => set(f.key, e.target.value)} maxLength={f.max} className={FIELD} required={f.required} max={f.type === "date" ? new Date().toISOString().slice(0, 10) : undefined} />;
  };

  const label = (f: FormField) => (
    <label className="mb-1 block text-[13px] font-semibold text-slate-700">
      <Two b={f.label} l={l} />
      {f.required ? <span className="text-rose-500"> *</span> : <span className="ml-1 text-[11px] font-normal text-slate-400">({tx(S.opt, l)})</span>}
      {f.hint && <span className="block text-[11px] font-normal text-slate-400">{tx(f.hint, l)}</span>}
    </label>
  );

  const main = FORM_FIELDS.filter((f) => f.group !== "alt");
  const alt = FORM_FIELDS.filter((f) => f.group === "alt");

  return (
    <form onSubmit={submit} className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) upload(f, "cv");
        }}
        className={`flex items-center gap-3 rounded-xl border-2 border-dashed p-3 ${drag ? "border-yai-orange bg-orange-50" : "border-slate-300 bg-slate-50"}`}
      >
        <div className="flex-1 text-sm">
          <div className="font-bold text-slate-800">
            <Two b={S.cv} l={l} />
          </div>
          <div className="text-xs text-slate-500">{busy === "cv" ? tx(S.reading, l) : cv ? `✓ ${cv.name}` : tx(S.cvHint, l)}</div>
          {note && <div className="mt-1 text-xs font-semibold text-yai-blue">{note}</div>}
        </div>
        <button type="button" disabled={busy === "cv"} onClick={() => cvInput.current?.click()} className="shrink-0 rounded-lg bg-yai-navy px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
          CV
        </button>
        <input ref={cvInput} type="file" accept=".pdf,.docx,image/jpeg,image/png" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "cv")} />
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => photoInput.current?.click()} className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-300 bg-slate-100 text-[11px] text-slate-500">
          {photo ? <img src={photo.url} alt="" className="h-full w-full object-cover" /> : busy === "photo" ? "…" : "+ " + tx(S.photo, l)}
        </button>
        <input ref={photoInput} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "photo")} />
        <div className="flex-1">
          <div className="mb-1 text-[13px] font-semibold text-slate-700">
            <Two b={S.contact} l={l} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} placeholder={tx(S.phone, l)} inputMode="tel" className={FIELD} />
            <input value={c.telegram} onChange={(e) => setC({ ...c, telegram: e.target.value })} placeholder="@telegram" className={FIELD} />
            <input value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} placeholder={tx(S.email, l)} type="email" className={FIELD} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {main.map((f) => (
          <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
            {label(f)}
            {input(f)}
          </div>
        ))}
      </div>

      <fieldset className="rounded-xl border border-slate-200 p-3">
        <legend className="px-1 text-sm font-bold text-slate-800">
          <Two b={ALT_CONTACT_TITLE} l={l} />
        </legend>
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
          {alt.map((f) => (
            <div key={f.key}>
              {label(f)}
              {input(f)}
            </div>
          ))}
        </div>
      </fieldset>

      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span>
          <Two b={S.consent} l={l} big />
        </span>
      </label>
      {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
      <button type="submit" disabled={busy === "send" || !!busy} className="w-full rounded-xl bg-yai-orange py-3 text-base font-bold text-white shadow disabled:opacity-60">
        {busy === "send" ? tx(S.sending, l) : tx(S.send, l)}
        {l !== "en" && <span className="ml-1 font-normal opacity-80">· {busy === "send" ? S.sending.en : S.send.en}</span>}
      </button>
    </form>
  );
}

/* ─────────────── the pop-up ─────────────── */
export default function JoinYai() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [shared, setShared] = useState<Post | null>(null);
  const [open, setOpen] = useState(false);
  const [l, setL] = useState<UiLang>("km");
  const [step, setStep] = useState<"list" | "who" | "form" | "done">("list");
  const [pick, setPick] = useState<{ post: Post; title: Bilingual } | null>(null);
  const [posterOf, setPosterOf] = useState("");
  const [contact, setContact] = useState({ phone: "", telegram: "", email: "", website: "" });
  const [who, setWho] = useState<Who | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ no: string; updated: boolean } | null>(null);

  const show = useCallback(() => {
    setOpen(true);
    setStep("list");
    setError("");
  }, []);

  useEffect(() => {
    fetch("/api/job-postings?kind=poster&status=open")
      .then((r) => r.json())
      .then((j) => j?.ok && setPosts(j.items))
      .catch(() => {});
    const m = window.location.pathname.match(/^\/join\/(JP-\d{4}-\d{3,4})/);
    if (m)
      fetch(`/api/job-postings?no=${m[1]}`)
        .then((r) => r.json())
        .then((j) => {
          if (!j?.ok) return;
          setShared(j.item);
          if (j.item.lang === "zh") setL("zh");
          show();
        })
        .catch(() => {});
    if (window.location.hash === "#join") show();
    const onHash = () => window.location.hash === "#join" && show();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.('a[href="#join"],a[href="/#join"]');
      if (!a) return;
      e.preventDefault();
      show();
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick, true);
    };
  }, [show]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    setOpen(false);
    if (window.location.pathname.startsWith("/join/") || window.location.hash === "#join") window.history.replaceState(null, "", "/");
  };

  // The shared post first, then the other open posts.
  const list = useMemo(() => {
    const rest = posts.filter((p) => p.no !== shared?.no);
    return shared ? [shared, ...rest] : rest;
  }, [posts, shared]);
  const jobCount = posts.reduce((n, p) => n + p.titles.length, 0);

  const identify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/join/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(contact) });
      const j = await r.json();
      if (!r.ok || !j.ok) return setError(j.error || "Please try again.");
      setWho(j);
      if (!j.known) setStep("form");
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    setError("");
    if (step === "form") setStep("who");
    else if (step === "who") {
      setWho(null);
      setStep("list");
    } else setStep("list");
  };

  const titleTop = (t: Bilingual) => (l === "zh" ? t.zh || t.en : l === "en" ? t.en : t.km || t.en);

  return (
    <>
      <section id="join" className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-5 py-6 lg:px-10">
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-yai-orange">JOIN Yai</p>
            <p className="text-xl font-bold text-slate-900">ឱកាសការងារ · Jobs at factories on Yai</p>
          </div>
          <button onClick={show} className="rounded-full bg-yai-orange px-5 py-2.5 text-sm font-bold text-white shadow">
            {jobCount ? `${jobCount} jobs open · មើលការងារ` : "មើលការងារ · See jobs"}
          </button>
        </div>
      </section>

      {open && (
        <div className="fixed inset-0 z-[90] bg-slate-900/60 sm:flex sm:items-center sm:justify-center sm:p-4" onClick={close}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" className="flex h-full w-full flex-col bg-white sm:h-auto sm:max-h-[92vh] sm:max-w-2xl sm:rounded-2xl sm:shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              {step !== "list" && step !== "done" ? (
                <button onClick={back} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Back">
                  ←
                </button>
              ) : null}
              <div className="flex-1 text-base font-bold text-slate-900">
                JOIN Yai · <span className="font-semibold text-slate-600">{tx(step === "form" ? S.apply : S.jobs, l)}</span>
              </div>
              <div className="flex overflow-hidden rounded-lg border border-slate-300 text-xs font-semibold">
                {(["km", "en", "zh"] as UiLang[]).map((x) => (
                  <button key={x} onClick={() => setL(x)} className={`px-2 py-1 ${l === x ? "bg-yai-navy text-white" : "bg-white text-slate-600"}`}>
                    {x === "km" ? "ខ្មែរ" : x === "en" ? "EN" : "中文"}
                  </button>
                ))}
              </div>
              <button onClick={close} className="rounded-full p-1.5 text-xl leading-none text-slate-500 hover:bg-slate-100" aria-label="Close">
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {step === "list" && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">
                    <Two b={S.pick} l={l} />
                  </p>
                  {list.length === 0 && <p className="py-8 text-center text-slate-400">{tx(S.none, l)}</p>}
                  {list.map((p) => {
                    const sal = salaryText(p.salary);
                    return (
                      <div key={p.no} className="rounded-2xl border border-slate-200 p-3">
                        <div className="mb-2 flex flex-wrap items-baseline gap-x-2 text-xs text-slate-500">
                          <span className="font-bold text-slate-800">{p.company || "TEST FACTORY CO LTD"}</span>
                          <span>· {tx(S.closes, l)} {l === "km" ? dateKm(p.closing_at) : dateEn(p.closing_at)}</span>
                          {sal && <span className="font-semibold text-emerald-700">· {sal.en.replace("Salary ", "")}</span>}
                        </div>
                        {p.status !== "open" ? (
                          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
                            <Two b={S.closed} l={l} />
                          </p>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {p.titles.map((t) => (
                              <button
                                key={t.en + t.km}
                                onClick={() => {
                                  setPick({ post: p, title: t });
                                  setWho(null);
                                  setStep("who");
                                }}
                                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left hover:border-yai-orange hover:bg-orange-50"
                              >
                                <span>
                                  <span className="block text-[15px] font-bold text-slate-900">{titleTop(t)}</span>
                                  {titleTop(t) !== t.en && <span className="block text-xs text-slate-500">{t.en}</span>}
                                </span>
                                <span className="text-yai-orange">›</span>
                              </button>
                            ))}
                          </div>
                        )}
                        <button onClick={() => setPosterOf(posterOf === p.no ? "" : p.no)} className="mt-2 text-xs font-semibold text-yai-blue underline">
                          {tx(posterOf === p.no ? S.hide : S.poster, l)}
                        </button>
                        {posterOf === p.no && (
                          <div className="mt-2 flex justify-center">
                            <ScaledPoster post={p} maxWidth={380} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {step === "who" && pick && (
                <div className="mx-auto max-w-md">
                  <div className="mb-4 rounded-xl bg-orange-50 px-3 py-2">
                    <div className="text-xs text-slate-500">{pick.post.company || "TEST FACTORY CO LTD"}</div>
                    <div className="font-bold text-slate-900">
                      {titleTop(pick.title)} {titleTop(pick.title) !== pick.title.en && <span className="font-normal text-slate-500">· {pick.title.en}</span>}
                    </div>
                  </div>
                  {who?.known ? (
                    <div className="space-y-3">
                      <p className="text-xl font-bold text-slate-900">
                        {tx(S.welcome, l)}
                        {who.first_name ? `, ${who.first_name}` : ""}!
                      </p>
                      {who.applied.length > 0 && (
                        <div className="rounded-xl border border-slate-200 p-3 text-sm">
                          <div className="mb-1 text-slate-500">{tx(S.appliedFor, l)}:</div>
                          {who.applied.map((x) => (
                            <div key={x.post_no + x.position} className="font-semibold text-slate-800">
                              {x.position} <span className="font-mono text-xs text-slate-400">{x.post_no}</span>
                            </div>
                          ))}
                          {who.applied.some((x) => x.post_no === pick.post.no) && <div className="mt-2 text-xs text-amber-700">{tx(S.again, l)}</div>}
                        </div>
                      )}
                      <button onClick={() => setStep("form")} className="w-full rounded-xl bg-yai-orange py-3 font-bold text-white">
                        {tx(S.cont, l)}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={identify} className="space-y-3">
                      <p className="font-bold text-slate-900">
                        <Two b={S.reach} l={l} big />
                      </p>
                      <p className="text-xs text-slate-500">{tx(S.reachHint, l)}</p>
                      <input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder={`${tx(S.phone, l)} · 012 345 678`} inputMode="tel" autoComplete="tel" className={FIELD} />
                      <input value={contact.telegram} onChange={(e) => setContact({ ...contact, telegram: e.target.value })} placeholder={`${tx(S.telegram, l)} · @username`} className={FIELD} />
                      <input value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder={tx(S.email, l)} type="email" autoComplete="email" className={FIELD} />
                      <input value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                      {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
                      <button disabled={busy || !(contact.phone || contact.telegram || contact.email)} className="w-full rounded-xl bg-yai-orange py-3 font-bold text-white disabled:opacity-50">
                        {busy ? "…" : tx(S.create, l)}
                        {l !== "en" && !busy && <span className="ml-1 font-normal opacity-80">· {S.create.en}</span>}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {step === "form" && pick && (
                <ApplyForm
                  post={pick.post}
                  title={pick.title}
                  contact={{ phone: contact.phone, telegram: contact.telegram, email: contact.email }}
                  l={l}
                  onDone={(no, updated) => {
                    setDone({ no, updated });
                    setStep("done");
                  }}
                />
              )}

              {step === "done" && (
                <div className="py-10 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div>
                  <p className="text-xl font-bold text-slate-900">{tx(S.thanks, l)}</p>
                  {l !== "en" && <p className="text-slate-500">{S.thanks.en}</p>}
                  <p className="mt-2 text-sm text-slate-600">{tx(S.next, l)}</p>
                  {done && <p className="mt-1 font-mono text-xs text-slate-400">{done.no}</p>}
                  <button onClick={() => setStep("list")} className="mt-6 rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700">
                    {tx(S.more, l)}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
