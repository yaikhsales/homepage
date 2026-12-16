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
 * Tabs: Upcoming · Waiting for result · Passed · Failed / Talent Pool · All.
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

const bucketOf = (iv, now) => {
  if (iv.status === "cancelled" || iv.status === "rescheduled") return null;
  const rec = recOf(iv);
  if (rec === "pass") return "passed";
  if (rec === "fail") return "failed";
  if (!rec && iv.status === "scheduled" && new Date(iv.scheduled_at).getTime() > now) return "upcoming";
  return "waiting";
};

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

/* ─────────────── Page ─────────────── */
const Interview = ({ onBack }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("waiting");
  const [ivs, setIvs] = useState([]);
  const [cands, setCands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useState("");
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const tabPicked = useRef(false);

  const load = useCallback(() => {
    Promise.all([
      fetch("/api/interviews").then((r) => r.json()).catch(() => null),
      fetch("/api/candidates").then((r) => r.json()).catch(() => null),
    ]).then(([a, b]) => {
      if (a?.ok) setIvs(a.items || []);
      if (b?.ok) setCands(b.items || []);
      setLoading(false);
    });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const candOf = useMemo(() => {
    const m = new Map(cands.map((c) => [c.no, c]));
    return (iv) => m.get(iv.candidate_no) || null;
  }, [cands]);

  const now = Date.now();
  const rows = useMemo(() => {
    const out = { upcoming: [], waiting: [], passed: [], failed: [], all: [] };
    ivs.forEach((iv) => {
      out.all.push(iv);
      const b = bucketOf(iv, now);
      if (b) out[b].push(iv);
    });
    out.upcoming.sort((x, y) => new Date(x.scheduled_at) - new Date(y.scheduled_at));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ivs]);

  // First load: open the busiest useful tab (waiting first, then upcoming).
  useEffect(() => {
    if (loading || tabPicked.current) return;
    tabPicked.current = true;
    if (!rows.waiting.length) setTab(rows.upcoming.length ? "upcoming" : rows.passed.length ? "passed" : "all");
  }, [loading, rows]);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const cancelIv = async (iv) => {
    if (!window.confirm(`Cancel the interview with ${iv.candidate_name || iv.candidate_no}?`)) return;
    await fetch("/api/interviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: iv.no, status: "cancelled" }) }).catch(() => {});
    if (iv.candidate_no) {
      await fetch("/api/candidates", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ no: iv.candidate_no, stage: "received", note: `Interview ${iv.no} cancelled` }) }).catch(() => {});
    }
    flash("Interview cancelled — back in Received Applicants");
    load();
  };

  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const shown = rows[tab] || [];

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
                <span className={`text-xs ${on ? "text-blue-600" : "text-slate-400"}`}>({rows[t.id].length})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50/40">
        <div className="p-6 lg:p-8">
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
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading…</td>
                  </tr>
                )}
                {!loading && shown.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      {tab === "upcoming" ? "No interviews booked ahead. Book one from Recruitment → Received Applicants." : "Nobody here yet."}
                    </td>
                  </tr>
                )}
                {shown.map((iv, i) => {
                  const c = candOf(iv) || { name_en: iv.candidate_name || iv.candidate_no };
                  const [ml, mt] = MODE_BADGE[iv.mode] || ["INTERVIEW", "bg-slate-100 text-slate-600 border-slate-200"];
                  const rec = recOf(iv);
                  const res = iv.result;
                  const off = iv.status === "cancelled" || iv.status === "rescheduled";
                  const future = iv.status === "scheduled" && new Date(iv.scheduled_at).getTime() > now;
                  const menu = [];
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
                              {rec && REC_BADGE[res.recommendation] && (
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
        </div>
      </div>

      {open && (
        <ResultModal
          iv={open}
          cand={candOf(open)}
          onClose={() => setOpen(null)}
          onSaved={(item, stage) => {
            const who = open.candidate_name || open.candidate_no;
            setOpen(null);
            flash(stage === "onboarding" ? `${who} passed → Onboarding Confirm` : stage === "talent_pool" ? `${who} → Talent Pool` : stage === "archived" ? `${who} → Archived` : `Result saved for ${who}`);
            if (item) setIvs((cur) => cur.map((x) => (x.no === item.no ? item : x)));
            load();
          }}
        />
      )}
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
