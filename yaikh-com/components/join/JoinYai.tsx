"use client";

/* JOIN Yai — the job posts factories share from YHR → Recruitment.
 *
 * Lists the open poster posts. A shared link (yaikh.com/join/<no>) opens the
 * home page with that post already open here: its poster and the apply form.
 * Applications go to /api/join/apply and appear in the factory's Received
 * Applicants tab. Khmer above English, as on every Yai page. */

import { useEffect, useRef, useState } from "react";
import { ScaledPoster } from "./JobPoster";
import { COMPANY, dateEn, dateKm, type JobPost } from "@/lib/job-post";

type Post = JobPost & { no: string; status: string; company?: string; title?: string };

const FIELD =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 placeholder-slate-400 focus:border-yai-blue focus:outline-none focus:ring-2 focus:ring-yai-blue/20";

function ApplyForm({ post, onDone }: { post: Post; onDone: (no: string) => void }) {
  const [f, setF] = useState({ name_kh: "", name_en: "", sex: "", phone: "", email: "", telegram: "", position: post.titles[0]?.en || post.titles[0]?.km || "", note: "", website: "" });
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/join/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, post_no: post.no, consent }),
      });
      const j = await r.json();
      if (!r.ok || !j?.ok) setError(j?.error || "Could not send. Please try again.");
      else onDone(j.no);
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-lg font-bold text-slate-900">ដាក់ពាក្យ</p>
      <p className="mb-4 text-sm text-slate-500">Apply for this job</p>

      <label className="mb-1 block text-sm font-semibold text-slate-700">មុខតំណែង · Position</label>
      <select value={f.position} onChange={set("position")} className={`${FIELD} mb-3`}>
        {post.titles.map((t) => (
          <option key={t.en || t.km} value={t.en || t.km}>
            {t.km}
            {t.en ? ` (${t.en})` : ""}
          </option>
        ))}
      </select>

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <input className={FIELD} value={f.name_kh} onChange={set("name_kh")} maxLength={120} placeholder="ឈ្មោះ (ខ្មែរ) · Name in Khmer" />
        <input className={FIELD} value={f.name_en} onChange={set("name_en")} maxLength={120} placeholder="Name in English" />
      </div>
      <div className="mb-3 flex gap-2">
        {[
          ["F", "ស្រី · Female"],
          ["M", "ប្រុស · Male"],
        ].map(([v, l]) => (
          <label key={v} className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${f.sex === v ? "border-yai-blue bg-yai-blue text-white" : "border-slate-300 text-slate-700"}`}>
            <input type="radio" name="sex" value={v} checked={f.sex === v} onChange={set("sex")} className="sr-only" />
            {l}
          </label>
        ))}
      </div>
      <input className={`${FIELD} mb-3`} value={f.phone} onChange={set("phone")} required maxLength={40} inputMode="tel" placeholder="លេខទូរស័ព្ទ · Phone" />
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <input className={FIELD} value={f.telegram} onChange={set("telegram")} maxLength={80} placeholder="Telegram (optional)" />
        <input className={FIELD} type="email" value={f.email} onChange={set("email")} maxLength={200} placeholder="Email (optional)" />
      </div>
      <textarea className={`${FIELD} mb-3`} rows={3} value={f.note} onChange={set("note")} maxLength={500} placeholder="បទពិសោធន៍ការងារ · Your work experience (optional)" />

      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="jy-website">Website</label>
        <input id="jy-website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} />
      </div>

      <label className="mb-3 flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-yai-orange" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          ខ្ញុំយល់ព្រមឱ្យក្រុមហ៊ុនទាក់ទងមកខ្ញុំអំពីការងារនេះ។
          <br />
          <span className="text-slate-500">I agree the company may contact me about this job.</span>
        </span>
      </label>

      {error && <p className="mb-3 text-sm font-semibold text-rose-600">{error}</p>}
      <button type="submit" disabled={saving} className="w-full rounded-lg bg-yai-orange py-3 font-bold text-white transition hover:opacity-90 disabled:opacity-50">
        {saving ? "កំពុងផ្ញើ… · Sending…" : "ផ្ញើពាក្យ · Send application"}
      </button>
    </form>
  );
}

export default function JoinYai() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [openNo, setOpenNo] = useState<string | null>(null);
  const [linked, setLinked] = useState<Post | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const m = /^\/join\/(JP-\d{4}-\d{3,4})\/?$/.exec(window.location.pathname);
    const want = m ? decodeURIComponent(m[1]) : null;
    fetch("/api/job-postings?kind=poster&status=open")
      .then((r) => r.json())
      .then((j) => setPosts(j?.ok ? j.items : []))
      .catch(() => setPosts([]));
    if (want) {
      setOpenNo(want);
      fetch(`/api/job-postings?no=${encodeURIComponent(want)}`)
        .then((r) => r.json())
        .then((j) => j?.ok && setLinked(j.item))
        .catch(() => {});
    }
  }, []);

  // A shared link: bring the section into view once the post is on screen.
  useEffect(() => {
    if (linked && ref.current) setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
  }, [linked]);

  const list = posts || [];
  const open = (linked && linked.no === openNo ? linked : list.find((p) => p.no === openNo)) || null;

  return (
    <section id="join" ref={ref} className="scroll-mt-24 bg-gradient-to-b from-slate-50 to-white py-16 lg:py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-10">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-yai-orange">JOIN Yai</p>
        <h2 className="mt-1 text-3xl font-bold text-slate-900 lg:text-4xl">ឱកាសការងារ</h2>
        <p className="mt-1 text-lg text-slate-600">Jobs at factories that run on Yai</p>

        {open ? (
          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)]">
            <ScaledPoster post={open} />
            <div>
              {open.status !== "open" ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
                  <p className="text-lg font-bold">ការជ្រើសរើសនេះបានបិទហើយ</p>
                  <p className="text-sm text-slate-500">This job post is closed.</p>
                </div>
              ) : done ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                  <p className="text-xl font-bold text-emerald-800">សូមអរគុណ! ពាក្យរបស់អ្នកបានទទួលហើយ។</p>
                  <p className="text-emerald-700">Thank you — your application was received.</p>
                  <p className="mt-3 text-sm text-slate-600">
                    {COMPANY.name} នឹងទាក់ទងអ្នកឆាប់ៗ · will contact you soon. Ref <b>{done}</b>
                  </p>
                </div>
              ) : (
                <ApplyForm post={open} onDone={setDone} />
              )}
              {list.length > 1 && (
                <button onClick={() => { setOpenNo(null); setDone(null); }} className="mt-4 text-sm font-semibold text-yai-blue underline">
                  មើលការងារផ្សេងទៀត · See other jobs
                </button>
              )}
            </div>
          </div>
        ) : posts === null ? (
          <p className="mt-8 text-slate-500">…</p>
        ) : list.length === 0 ? (
          <p className="mt-8 text-slate-500">មិនទាន់មានការងារបើកនៅពេលនេះទេ · No open jobs right now.</p>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <button key={p.no} onClick={() => setOpenNo(p.no)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <p className="text-xs font-bold text-slate-400">{p.company || COMPANY.name} · {p.no}</p>
                {p.titles.map((t) => (
                  <p key={t.en || t.km} className="mt-1">
                    <span className="font-bold text-slate-900">{t.km}</span>
                    {t.en && <span className="text-slate-500"> ({t.en})</span>}
                  </p>
                ))}
                <p className="mt-3 text-sm text-yai-orange">
                  ផុតកំណត់ {dateKm(p.closing_at)} · Closes {dateEn(p.closing_at)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
