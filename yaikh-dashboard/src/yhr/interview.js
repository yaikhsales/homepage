/* YHR → Interview (rebuilt 2026-12-16 in the new Recruitment look).
 *
 * Lists the interviews booked from Recruitment (Mongo `interviews`, booked via
 * the Recruitment "Interview" button: call in / Teams / Zoom) and collects the
 * interviewer's RESULT after the interview:
 *   interviewer · scores 1–5 (Experience, Skills, Communication, Attitude,
 *   Language) · overall · notes · recommendation Pass / Hold / Fail.
 *
 * Saving the result = PATCH /api/interviews {no, result}. Then, the same flow
 * as Recruitment: Pass → candidate stage "onboarding" (Onboarding Confirm),
 * Fail → "talent_pool" or "archived", Hold → stays waiting.
 *
 * Tabs: Upcoming · Waiting for result · Passed · Failed / Talent Pool · All —
 * paged on the server (GET /api/interviews?tab=…&limit=25&cursor=…, Load more),
 * with search (name / phone) and position / date / result filters.
 * Invite status (email / Telegram, sent at booking) shows under each slot.
 * Notes: recording (Opus ~24 kbps, applicant consent first) → the M4 makes
 * short Q/A notes in Khmer · English · 中文 (/api/interviews/audio, /ai).
 * Fonts, tabs, table, chips and avatars copy yhr/recruitment.js.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardPen,
  ExternalLink,
  FileText,
  Hourglass,
  Layers,
  MessageCircle,
  MoreVertical,
  Phone,
  Sparkles,
  Video,
  X,
  XCircle,
  PauseCircle,
  Archive,
  UserRound,
  Search,
  Send,
  Mail,
  AlertTriangle,
  Download,
  NotebookText,
} from "lucide-react";
import GeneralAIAgent from "../general-ag";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";

const COMPANY = "TEST FACTORY CO LTD";

const MODE_BADGE = {
  onsite: ["CALL IN", "bg-amber-50 text-amber-700 border-amber-200"],
  teams: ["TEAMS", "bg-indigo-50 text-indigo-700 border-indigo-200"],
  zoom: ["ZOOM", "bg-sky-50 text-sky-700 border-sky-200"],
};

const REC_BADGE = {
  pass: ["PASS", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  hold: ["HOLD", "bg-amber-50 text-amber-700 border-amber-200"],
  fail: ["FAIL", "bg-rose-50 text-rose-700 border-rose-200"],
};

const CRITERIA = [
  { id: "experience", en: "Experience", km: "បទពិសោធន៍" },
  { id: "skills", en: "Skills", km: "ជំនាញ" },
  { id: "communication", en: "Communication", km: "ការប្រាស្រ័យទាក់ទង" },
  { id: "attitude", en: "Attitude", km: "អាកប្បកិរិយា" },
  { id: "language", en: "Language", km: "ភាសា" },
];

const TABS = [
  { id: "upcoming", label: "Upcoming", icon: CalendarClock },
  { id: "waiting", label: "Waiting for result", icon: Hourglass },
  { id: "passed", label: "Passed", icon: CheckCircle2 },
  { id: "failed", label: "Failed / Talent Pool", icon: Sparkles },
  { id: "all", label: "All", icon: Layers },
];

const AVATAR_TONES = ["bg-sky-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-teal-500"];

const fmtSlot = (iso) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });

const recOf = (iv) => iv.result?.recommendation || (iv.outcome === "pass" || iv.outcome === "fail" ? iv.outcome : null);

function Avatar({ doc, idx }) {
  const name = doc.name_en || doc.name_kh || "?";
  const [broken, setBroken] = useState(false);
  const src = doc.photo_id ? `/api/join/file?id=${doc.photo_id}` : doc.photo_url;
  if (src && !broken) return <img src={src} alt="" onError={() => setBroken(true)} className="w-11 h-11 rounded-full object-cover border border-slate-200" />;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className={`w-11 h-11 rounded-full ${AVATAR_TONES[idx % AVATAR_TONES.length]} text-white flex items-center justify-center font-bold text-sm shrink-0`}>
      {initials || "?"}
    </div>
  );
}

function RowMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  if (!items.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700">
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-48 rounded-xl border border-slate-200 bg-white shadow-xl py-1">
          {items.map((it) => (
            <button
              key={it.label}
              onClick={() => {
                setOpen(false);
                it.run();
              }}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              {it.icon && <it.icon size={14} />} {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ScoreBar({ value }) {
  const pct = Math.max(0, Math.min(100, (Number(value) / 5) * 100));
  const tone = value >= 4 ? "bg-emerald-500" : value >= 3 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-bold text-slate-800">{Number(value).toFixed(1)}</span>
      <span className="text-xs text-slate-400">/ 5</span>
    </div>
  );
}

/* After the interview: the interviewer fills this in. */
function ResultModal({ iv, cand, onClose, onSaved }) {
  const prev = iv.result || {};
  const [interviewer, setInterviewer] = useState(prev.interviewer || iv.line_leader || iv.created_by || localStorage.getItem("yai-acct-name") || "");
  const [scores, setScores] = useState(() => Object.fromEntries(CRITERIA.map((c) => [c.id, prev.scores?.[c.id] || 0])));
  const [notes, setNotes] = useState(prev.notes || "");
  const [rec, setRec] = useState(prev.recommendation || "");
  const [failTo, setFailTo] = useState("talent_pool");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const filled = CRITERIA.every((c) => scores[c.id] >= 1);
  const overall = filled ? Math.round((CRITERIA.reduce((a, c) => a + scores[c.id], 0) / CRITERIA.length) * 10) / 10 : null;
  const name = cand?.name_en || cand?.name_kh || iv.candidate_name || iv.candidate_no;
  const [ml, mt] = MODE_BADGE[iv.mode] || ["INTERVIEW", "bg-slate-100 text-slate-600 border-slate-200"];

  const save = async () => {
    setErr("");
    if (!interviewer.trim()) return setErr("Give the interviewer's name.");
    if (!filled) return setErr("Score every line from 1 to 5.");
    if (!rec) return setErr("Pick Pass, Hold or Fail.");
    setBusy(true);
    try {
      const res = await fetch("/api/interviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no: iv.no, result: { interviewer: interviewer.trim(), scores, overall, notes, recommendation: rec } }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) throw new Error(j.error || "Not saved");
      const stage = rec === "pass" ? "onboarding" : rec === "fail" ? failTo : null;
      if (stage && iv.candidate_no) {
        await fetch("/api/candidates", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ no: iv.candidate_no, stage, note: `Interview ${iv.no}: ${rec.toUpperCase()} (${overall}/5)`, by: interviewer.trim() }),
        });
      }
      onSaved(j.item, stage);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-slate-900/40 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
          <Avatar doc={cand || { name_en: name }} idx={0} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-800 truncate">{name}</div>
            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span>{iv.position || cand?.position || "—"}</span>
              <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${mt}`}>{ml}</span>
              <span>{iv.scheduled_at ? fmtSlot(iv.scheduled_at) : ""}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Interview result · លទ្ធផលសម្ភាសន៍</div>
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Interviewer</span>
            <input value={interviewer} onChange={(e) => setInterviewer(e.target.value)} maxLength={80} placeholder="Who did the interview" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>

          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
            {CRITERIA.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{c.en}</div>
                  <div className="text-[11px] text-slate-400">{c.km}</div>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setScores((s) => ({ ...s, [c.id]: n }))}
                      className={`w-8 h-8 rounded-lg border text-sm font-bold transition ${scores[c.id] === n ? "bg-blue-600 border-blue-600 text-white" : scores[c.id] > n ? "bg-blue-50 border-blue-200 text-blue-700" : "border-slate-200 text-slate-500 hover:border-blue-300"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50/70">
              <div className="text-sm font-bold text-slate-800">Overall</div>
              {overall ? <ScoreBar value={overall} /> : <span className="text-xs text-slate-400">Score every line</span>}
            </div>
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Notes</span>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={1000} placeholder="Strengths, concerns, salary talk, start date…" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>

          <div>
            <span className="text-sm font-semibold text-slate-700">Recommendation</span>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {[
                ["pass", "Pass", CheckCircle2, "bg-emerald-600 border-emerald-600 text-white", "border-emerald-200 text-emerald-700 hover:bg-emerald-50"],
                ["hold", "Hold", PauseCircle, "bg-amber-500 border-amber-500 text-white", "border-amber-200 text-amber-700 hover:bg-amber-50"],
                ["fail", "Fail", XCircle, "bg-rose-600 border-rose-600 text-white", "border-rose-200 text-rose-700 hover:bg-rose-50"],
              ].map(([id, label, Icon, on, off]) => (
                <button key={id} onClick={() => setRec(id)} className={`rounded-lg border px-3 py-2 text-sm font-bold flex items-center justify-center gap-1.5 ${rec === id ? on : off}`}>
                  <Icon size={15} /> {label}
                </button>
              ))}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              {rec === "pass" && "Moves to Onboarding Confirm."}
              {rec === "hold" && "Stays in Waiting for result until you decide."}
              {rec === "fail" && (
                <div className="flex items-center gap-2">
                  Then:
                  {[
                    ["talent_pool", "Talent Pool"],
                    ["archived", "Archive"],
                  ].map(([id, label]) => (
                    <button key={id} onClick={() => setFailTo(id)} className={`rounded-full border px-2.5 py-0.5 font-semibold ${failTo === id ? "bg-fuchsia-600 border-fuchsia-600 text-white" : "border-slate-300 text-slate-600"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {err && <div className="rounded-lg bg-rose-50 text-rose-700 text-sm px-3 py-2">{err}</div>}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={save} disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
            {busy ? "Saving…" : "Save result"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Co-pilot notes + recording ─────────────── */
const LANGS = [
  ["km", "ខ្មែរ"],
  ["en", "English"],
  ["zh", "中文"],
];
const AI_LABEL = {
  waiting_m4: ["Audio saved · notes will be made on the M4", "bg-slate-100 text-slate-600 border-slate-200"],
  queued: ["Queued on the M4", "bg-sky-50 text-sky-700 border-sky-200"],
  transcribing: ["Transcribing…", "bg-indigo-50 text-indigo-700 border-indigo-200"],
  summarising: ["Summarising…", "bg-violet-50 text-violet-700 border-violet-200"],
  done: ["Notes ready", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  failed: ["M4 could not make the notes", "bg-rose-50 text-rose-700 border-rose-200"],
};
const BUSY = ["queued", "transcribing", "summarising"];

function Recorder({ iv, onSaved }) {
  const [agreed, setAgreed] = useState(false);
  const [rec, setRec] = useState(null);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const chunks = useRef([]);
  const timer = useRef(null);

  useEffect(() => () => {
    clearInterval(timer.current);
    if (rec && rec.state !== "inactive") rec.stop();
  }, [rec]);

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
        const blob = new Blob(chunks.current, { type: mr.mimeType || "audio/webm" });
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("no", iv.no);
          fd.append("consent", "yes");
          fd.append("by", localStorage.getItem("yai-acct-name") || "");
          fd.append("file", blob, `${iv.no}.webm`);
          const r = await fetch("/api/interviews/audio", { method: "POST", body: fd });
          const j = await r.json();
          if (!r.ok || !j.ok) throw new Error(j.error || "Upload failed");
          onSaved();
        } catch (e) {
          setErr(e.message);
        }
        setBusy(false);
        setRec(null);
      };
      mr.start(5000);
      setRec(mr);
      setSecs(0);
      // The server takes up to 35 min (15 MB); stop there by ourselves.
      timer.current = setInterval(() => setSecs((s) => {
        if (s + 1 >= 35 * 60 && mr.state === "recording") mr.stop();
        return s + 1;
      }), 1000);
    } catch (e) {
      setErr(e.name === "NotAllowedError" ? "Allow the microphone in the browser to record." : e.message);
    }
  };

  const mmss = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
      {!rec && !busy && (
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>
            <span className="block">អ្នកដាក់ពាក្យយល់ព្រមឱ្យថតសំឡេងការសម្ភាសន៍នេះ ដើម្បីធ្វើកំណត់ត្រា។ សំឡេងនឹងត្រូវលុបចោលក្រោយ ៩០ ថ្ងៃ។</span>
            <span className="block text-slate-500">The applicant agrees this interview is recorded for notes. The audio is deleted after 90 days.</span>
          </span>
        </label>
      )}
      <div className="flex items-center gap-3">
        {!rec ? (
          <button
            onClick={start}
            disabled={!agreed || busy}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40 flex items-center gap-2"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white" /> {busy ? "Uploading…" : "Record"}
          </button>
        ) : (
          <button onClick={() => rec.stop()} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-white" /> Stop & save
          </button>
        )}
        {rec && (
          <span className="flex items-center gap-2 text-sm font-semibold text-rose-600">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" /> Recording {mmss}
          </span>
        )}
      </div>
      {err && <div className="text-sm text-rose-700">{err}</div>}
    </div>
  );
}

function NotesModal({ iv, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [lang, setLang] = useState("km");
  const c = iv.cand || { name_en: iv.candidate_name };
  const name = c.name_en || c.name_kh || iv.candidate_no;

  const load = useCallback(() => {
    fetch(`/api/interviews/ai?no=${encodeURIComponent(iv.no)}`)
      .then((r) => r.json())
      .then((j) => j?.ok && setData(j))
      .catch(() => {});
  }, [iv.no]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!data?.ai || !BUSY.includes(data.ai.status)) return;
    const t = setTimeout(load, 5000);
    return () => clearTimeout(t);
  }, [data, load]);

  const tr = data?.transcript;
  const ready = tr?.status === "ready" && tr.sections?.length;
  const [aiLabel, aiTone] = AI_LABEL[data?.ai?.status] || [];

  const download = () => {
    const lines = [`${COMPANY} — Interview notes`, `${name} · ${iv.position || ""} · ${iv.no}`, iv.scheduled_at ? fmtSlot(iv.scheduled_at) : "", ""];
    tr.sections.forEach((s) => {
      lines.push(`== ${s.title[lang] || s.title.en} ==`);
      s.points.forEach((p) => {
        lines.push(`Q: ${p.q[lang] || p.q.en}`);
        lines.push(`A: ${p.a[lang] || p.a.en}`);
        lines.push("");
      });
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${iv.no}-notes-${lang}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <div className="fixed inset-0 z-[300] bg-slate-900/40 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-[640px] max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3 shrink-0">
          <Avatar doc={c} idx={0} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-800 truncate">Interview notes · {name}</div>
            <div className="text-xs text-slate-500">
              {iv.position || "—"} · {iv.no}
              {iv.scheduled_at ? ` · ${fmtSlot(iv.scheduled_at)}` : ""}
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-2 shrink-0 flex-wrap">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            {LANGS.map(([id, label]) => (
              <button key={id} onClick={() => setLang(id)} className={`px-3 py-1.5 text-sm font-semibold ${lang === id ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                {label}
              </button>
            ))}
          </div>
          {aiLabel && <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${aiTone}`}>{aiLabel}{data?.ai?.progress ? ` ${data.ai.progress}%` : ""}</span>}
          {data?.ai?.status === "failed" && data.ai.error && <span className="text-[11px] text-rose-700">({String(data.ai.error)})</span>}
          {ready && (
            <button onClick={download} className="ml-auto rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1">
              <Download size={13} /> Download .txt
            </button>
          )}
        </div>

        <div className="px-5 py-3 overflow-y-auto flex-1 space-y-3">
          {!data && <div className="py-8 text-center text-slate-400 text-sm">Loading…</div>}
          {data && ready &&
            tr.sections.map((s) => (
              <div key={s.key}>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">{s.title[lang] || s.title.en}</div>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {s.points.map((p, i) => (
                    <div key={i} className="px-3 py-2 text-sm">
                      <div className="text-slate-500">
                        <span className="font-bold text-slate-700">Q:</span> {p.q[lang] || p.q.en}
                      </div>
                      <div className="text-slate-800">
                        <span className="font-bold text-emerald-700">A:</span> {p.a[lang] || p.a.en}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          {data && !ready && (
            <div className="text-sm text-slate-500 py-2">
              {data.audio
                ? "The recording is saved. The point-by-point notes (Khmer · English · 中文) appear here when the M4 has made them."
                : "No notes yet. Record the interview below; the M4 turns it into short point-by-point notes in Khmer, English and 中文."}
            </div>
          )}
          {data?.audio && (
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Recording</div>
              <audio controls preload="none" src={`/api/interviews/audio?no=${encodeURIComponent(iv.no)}`} className="w-full h-9" />
            </div>
          )}
          {data && !ready && (
            <Recorder
              iv={iv}
              onSaved={() => {
                load();
                onChanged();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

const INVITE = {
  sent: (v) => [v.channel === "telegram" ? "Sent on Telegram" : "Sent by email", "text-emerald-700", v.channel === "telegram" ? Send : Mail],
  not_configured: () => ["Not sent (email setup needed)", "text-amber-700", AlertTriangle],
  telegram_setup_needed: () => ["Not sent (Telegram setup needed)", "text-amber-700", AlertTriangle],
  no_channel: () => ["No email / Telegram — call them", "text-slate-500", Phone],
  failed: () => ["Invite failed — resend", "text-rose-700", AlertTriangle],
};
const fmtShort = (d) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Phnom_Penh" });

/* ─────────────── Page ─────────────── */
const EMPTY_FILTERS = { q: "", position: "", from: "", to: "", result: "" };

const Interview = ({ onBack }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("waiting");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [positions, setPositions] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [qInput, setQInput] = useState("");
  const [open, setOpen] = useState(null);
  const [notes, setNotes] = useState(null);
  const [toast, setToast] = useState("");
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const tabPicked = useRef(false);
  const seq = useRef(0);

  const url = useCallback(
    (cur) => {
      const p = new URLSearchParams({ tab, limit: "25" });
      Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
      if (cur) p.set("cursor", cur);
      return `/api/interviews?${p}`;
    },
    [tab, filters],
  );

  const load = useCallback(() => {
    const my = ++seq.current;
    setLoading(true);
    fetch(url(null))
      .then((r) => r.json())
      .then((j) => {
        if (my !== seq.current || !j?.ok) return;
        setItems(j.items || []);
        setCursor(j.next_cursor || null);
        if (j.counts) setCounts(j.counts);
        if (j.positions) setPositions(j.positions);
        // First load: open the most useful tab that has something in it.
        if (!tabPicked.current) {
          tabPicked.current = true;
          if (!j.counts?.waiting) {
            const t = j.counts?.upcoming ? "upcoming" : j.counts?.passed ? "passed" : "all";
            if (t !== tab) setTab(t);
          }
        }
      })
      .catch(() => {})
      .finally(() => my === seq.current && setLoading(false));
  }, [url, tab]);
  useEffect(() => {
    load();
  }, [load]);

  const loadMore = () => {
    if (!cursor) return;
    setMore(true);
    fetch(url(cursor))
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok) return;
        setItems((cur) => [...cur, ...(j.items || [])]);
        setCursor(j.next_cursor || null);
      })
      .catch(() => {})
      .finally(() => setMore(false));
  };

  // Search box: wait until typing stops.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === qInput.trim() ? f : { ...f, q: qInput.trim() })), 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const patch = (body) => fetch("/api/interviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

  const cancelIv = async (iv) => {
    if (!window.confirm(`Cancel the interview with ${iv.candidate_name || iv.candidate_no}?`)) return;
    await patch({ no: iv.no, status: "cancelled" }).catch(() => {});
    if (iv.candidate_no) {
      await fetch("/api/candidates", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: iv.candidate_no, stage: "received", note: `Interview ${iv.no} cancelled` }) }).catch(() => {});
    }
    flash("Interview cancelled — back in Received Applicants");
    load();
  };

  const resend = async (iv) => {
    const j = await patch({ no: iv.no, resend_invite: true }).catch(() => null);
    const inv = j?.item?.invite;
    flash(inv?.status === "sent" ? "Invite sent" : inv ? (INVITE[inv.status] || INVITE.failed)(inv)[0] : "Could not send");
    load();
  };

  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const now = Date.now();
  const filtered = Object.values(filters).some(Boolean);
  const sel = "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700";

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Interviews</h2>
            <div className="text-xs text-slate-400">{COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/dashboard/recruitment")} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1">
            <ExternalLink size={13} /> Book in Recruitment
          </button>
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training">
            <Video size={18} className="text-blue-600" />
          </button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training">
            <FileText size={18} className="text-blue-600" />
          </button>
        </div>
      </div>

      {/* Tabs wrap instead of scrolling, so none hide under the docked PA panel. */}
      <div className="px-4 lg:px-6 border-b border-slate-100 bg-white shrink-0">
        <div className="flex flex-wrap gap-x-1">
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-3 text-sm font-semibold border-b-2 transition ${on ? "border-blue-600 text-blue-700 bg-blue-50/50" : "border-transparent text-slate-500 hover:text-slate-800"}`}
              >
                <t.icon size={15} /> {t.label}
                <span className={`text-xs ${on ? "text-blue-600" : "text-slate-400"}`}>({counts[t.id] ?? "…"})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50/40">
        <div className="p-6 lg:p-8 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Search name or phone" className={`${sel} pl-8 w-56`} />
            </div>
            <select value={filters.position} onChange={(e) => setFilters((f) => ({ ...f, position: e.target.value }))} className={sel}>
              <option value="">All positions</option>
              {positions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} className={sel} title="From" />
            <span className="text-slate-400 text-sm">–</span>
            <input type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} className={sel} title="To" />
            <select value={filters.result} onChange={(e) => setFilters((f) => ({ ...f, result: e.target.value }))} className={sel}>
              <option value="">Any result</option>
              <option value="pending">No result yet</option>
              <option value="pass">Pass</option>
              <option value="hold">Hold</option>
              <option value="fail">Fail</option>
            </select>
            {filtered && (
              <button
                onClick={() => {
                  setQInput("");
                  setFilters(EMPTY_FILTERS);
                }}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3">Applicant / Contact</th>
                  <th className="text-left px-5 py-3">Position</th>
                  <th className="text-left px-5 py-3">Interview</th>
                  <th className="text-left px-5 py-3">Interviewer</th>
                  <th className="text-left px-5 py-3">Result</th>
                  <th className="text-right px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading && !items.length && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading…</td>
                  </tr>
                )}
                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      {filtered ? "Nothing matches these filters." : tab === "upcoming" ? "No interviews booked ahead. Book one from Recruitment → Received Applicants." : "Nobody here yet."}
                    </td>
                  </tr>
                )}
                {items.map((iv, i) => {
                  const c = iv.cand || { name_en: iv.candidate_name || iv.candidate_no, phone: iv.candidate_phone };
                  const [ml, mt] = MODE_BADGE[iv.mode] || ["INTERVIEW", "bg-slate-100 text-slate-600 border-slate-200"];
                  const rec = recOf(iv);
                  const res = iv.result;
                  const off = iv.status === "cancelled" || iv.status === "rescheduled" || iv.status === "archived";
                  const future = iv.status === "scheduled" && new Date(iv.scheduled_at).getTime() > now;
                  const inv = iv.invite && (INVITE[iv.invite.status] || INVITE.failed)(iv.invite);
                  const notesReady = iv.transcript?.status === "ready";
                  const aiBusy = iv.ai && BUSY.includes(iv.ai.status);
                  const menu = [];
                  if (!off && iv.mode) menu.push({ label: iv.invite?.status === "sent" ? "Resend invite" : "Send invite", icon: Send, run: () => resend(iv) });
                  if (iv.candidate_no) menu.push({ label: "Open in Recruitment", icon: ExternalLink, run: () => navigate("/dashboard/recruitment") });
                  if (!off && !rec) menu.push({ label: "Cancel interview", icon: Archive, run: () => cancelIv(iv) });
                  return (
                    <tr key={iv.no || i} className={`border-t border-slate-100 hover:bg-slate-50/60 ${off ? "opacity-50" : ""}`}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar doc={c} idx={i} />
                          <div>
                            <div className="font-bold text-slate-800 cursor-pointer hover:text-blue-700" onClick={() => !off && setOpen(iv)}>
                              {c.name_en || c.name_kh}
                              {c.name_en && c.name_kh && c.name_kh !== c.name_en && <span className="font-normal text-slate-400"> · {c.name_kh}</span>}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1">
                              <Phone size={11} /> {c.phone || "—"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {iv.position || c.position || <span className="text-slate-400">Not specified</span>}
                        <div className="text-xs text-slate-400 font-mono">{iv.no}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${mt}`}>{ml}</span>
                          {off && <span className="rounded-md border px-1.5 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-500 border-slate-200">{iv.status.toUpperCase()}</span>}
                        </div>
                        <div className="mt-1 font-semibold text-slate-700">{iv.scheduled_at ? fmtSlot(iv.scheduled_at) : "—"}</div>
                        <div className="text-xs text-slate-500 max-w-[200px] truncate">
                          {iv.mode === "onsite" ? iv.location : iv.meeting_link ? (
                            <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="text-blue-600 underline">Join link</a>
                          ) : iv.mode ? "Link not added yet" : iv.location || ""}
                        </div>
                        {inv && (
                          <div className={`text-[11px] flex items-center gap-1 ${inv[1]}`} title={iv.invite.to || ""}>
                            {React.createElement(inv[2], { size: 11 })} {inv[0]} · {fmtShort(iv.invite.at)}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {res?.interviewer || iv.line_leader || iv.created_by ? (
                          <div className="flex items-center gap-1.5">
                            <UserRound size={14} className="text-slate-400" /> {res?.interviewer || iv.line_leader || iv.created_by}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {res ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <ScoreBar value={res.overall} />
                              {REC_BADGE[res.recommendation] && (
                                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide ${REC_BADGE[res.recommendation][1]}`}>{REC_BADGE[res.recommendation][0]}</span>
                              )}
                            </div>
                            {res.notes && <div className="text-xs text-slate-500 max-w-[260px] truncate" title={res.notes}>{res.notes}</div>}
                          </div>
                        ) : rec ? (
                          <span className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wide ${REC_BADGE[rec][1]}`}>{REC_BADGE[rec][0]}</span>
                        ) : (
                          <span className="text-xs text-slate-400">{future ? "After the interview" : "No result yet"}</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {!off && future && iv.meeting_link && (
                            <a href={iv.meeting_link} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-1.5 text-xs font-bold flex items-center gap-1 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100">
                              <Video size={13} /> Join
                            </a>
                          )}
                          {!off && !future && (
                            <button onClick={() => setNotes(iv)} className="rounded-lg border px-3 py-1.5 text-xs font-bold flex items-center gap-1 border-slate-200 bg-white text-slate-700 hover:bg-slate-50" title={notesReady ? "Notes ready" : aiBusy ? "The M4 is making the notes" : "Record or read the notes"}>
                              <NotebookText size={13} /> Notes
                              {notesReady && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                              {aiBusy && <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />}
                            </button>
                          )}
                          {!off && (
                            <button
                              onClick={() => setOpen(iv)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-bold flex items-center gap-1 ${res ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                            >
                              <ClipboardPen size={13} /> {res ? "Edit result" : "Enter result"}
                            </button>
                          )}
                          <RowMenu items={menu} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {cursor && (
            <div className="text-center">
              <button onClick={loadMore} disabled={more} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                {more ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      </div>

      {open && (
        <ResultModal
          iv={open}
          cand={open.cand}
          onClose={() => setOpen(null)}
          onSaved={(item, stage) => {
            const who = open.candidate_name || open.candidate_no;
            setOpen(null);
            flash(stage === "onboarding" ? `${who} passed → Onboarding Confirm` : stage === "talent_pool" ? `${who} → Talent Pool` : stage === "archived" ? `${who} → Archived` : `Result saved for ${who}`);
            load();
          }}
        />
      )}
      {notes && <NotesModal iv={notes} onClose={() => setNotes(null)} onChanged={load} />}
      {toast && <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[160] rounded-full bg-slate-900 text-white px-4 py-2 text-sm shadow-lg">{toast}</div>}

      <button onClick={() => setIsBotOpen(true)} className="fixed bottom-8 right-8 z-[150] w-14 h-14 bg-blue-600 text-white rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all flex items-center justify-center group">
        <MessageCircle className="w-7 h-7 group-hover:rotate-12 transition-transform" />
      </button>
      {isBotOpen && <GeneralAIAgent onClose={() => setIsBotOpen(false)} moduleContext="Interview" />}
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
};

export default Interview;
