/* YHR → HR Compliance Hub → point 5 (Gamini 2026-12-16; moved into the hub 2026-12-24: one place, no separate tile).
 * The hub draws the title and the tab row and passes `view`; /dashboard/visa-work-permit opens the hub here.
 * Demo company TEST FACTORY CO LTD.
 * Tabs:
 *   Foreigners       — every foreign employee: FAKE passport, join date, current visa
 *                      (type, from–to, months, days left, submit-by), work permit, quota.
 *                      Open a row for the full visa history (1st visa, each extension).
 *   Calendar         — month view: visa expiries, renewal submission dates (expiry minus
 *                      N days, default 21), work-permit expiries and passport collections;
 *                      plus a 12-month strip of expiries. Click a day for the people.
 *   Passport batches — passports HR gathers to hand to immigration together:
 *                      collected / handed over / returned, who holds each passport now;
 *                      suggested batches for renewals that fall close together.
 *   Quota & permits  — foreign employment quota (≤10% of Cambodian staff) vs used,
 *                      next year's request, and each person's employment card.
 * API: /api/hr-visas.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users, Clock, ChevronDown, ChevronRight, ChevronLeft, AlertTriangle, Sparkles, BookUser, ShieldCheck, Plus, X, Search,
} from "lucide-react";
import { usePaPageContext } from "../chatbot/page-context";
import { useTranslation } from "../translate/TranslationContext";

// lines with a number or a date in them: the page translator matches whole texts only, so these are written here [en, km, zh, vi, tl, ms]
const LC = { kh: 1, ch: 2, vn: 3, ph: 4, my: 5, km: 1, zh: 2, vi: 3, tl: 4, ms: 5 };
const VT = {
  weeks: ["{n} weeks", "{n} សប្តាហ៍", "{n} 周", "{n} tuần", "{n} linggo", "{n} minggu"],
  quota: ["quota {a}/{b} · {c} Cambodian staff", "កូតា {a}/{b} · បុគ្គលិកខ្មែរ {c}", "配额 {a}/{b} · 柬埔寨员工 {c}", "hạn ngạch {a}/{b} · {c} nhân viên Campuchia", "quota {a}/{b} · {c} Cambodian staff", "kuota {a}/{b} · {c} kakitangan Kemboja"],
  notsub: ["{n} not submitted", "មិនទាន់ដាក់ {n}", "{n} 份未提交", "{n} chưa nộp", "{n} hindi pa naisusumite", "{n} belum dihantar"],
  renewed: ["{a}/{b} renewed for {y}", "បានបន្តសម្រាប់ {y}៖ {a}/{b}", "{y} 年已续 {a}/{b}", "đã gia hạn cho {y}: {a}/{b}", "{a}/{b} na-renew para sa {y}", "{a}/{b} dibaharui untuk {y}"],
  visas: ["{n} visas · {e} extensions", "ទិដ្ឋាការ {n} · ការបន្ត {e}", "签证 {n} · 延期 {e}", "{n} thị thực · {e} lần gia hạn", "{n} visa · {e} extension", "{n} visa · {e} lanjutan"],
  next: ["{y}: {s}", "{y}៖ {s}", "{y}：{s}", "{y}: {s}", "{y}: {s}", "{y}: {s}"],
  withHr: ["with HR", "នៅ HR", "在人事部", "ở phòng nhân sự", "nasa HR", "di HR"], withImm: ["with immigration", "នៅអន្តោប្រវេសន៍", "在移民局", "ở cơ quan xuất nhập cảnh", "nasa immigration", "di imigresen"],
  applied: ["applied", "បានដាក់ស្នើ", "已申请", "đã nộp", "naka-apply na", "telah dimohon"], notapplied: ["not applied", "មិនទាន់ដាក់ស្នើ", "未申请", "chưa nộp", "hindi pa naka-apply", "belum dimohon"], issued: ["issued", "បានចេញ", "已发", "đã cấp", "naibigay na", "dikeluarkan"],
  a1: ["Visa expired {n} days ago", "ទិដ្ឋាការផុតកំណត់ {n} ថ្ងៃមុន", "签证已过期 {n} 天", "Thị thực đã hết hạn {n} ngày trước", "Nag-expire ang visa {n} araw na ang nakalipas", "Visa tamat {n} hari lalu"],
  a2: ["Visa ends in {n} days — not submitted (submit by {d})", "ទិដ្ឋាការផុតក្នុង {n} ថ្ងៃ — មិនទាន់ដាក់ (ដាក់ត្រឹម {d})", "签证 {n} 天后到期 — 未提交（须在 {d} 前提交）", "Thị thực hết hạn sau {n} ngày — chưa nộp (nộp trước {d})", "Matatapos ang visa sa loob ng {n} araw — hindi pa naisusumite (isumite bago {d})", "Visa tamat dalam {n} hari — belum dihantar (hantar sebelum {d})"],
  a3: ["Passport expires {d} ({n} days) — renew at the embassy before the next visa", "លិខិតឆ្លងដែនផុតកំណត់ {d} ({n} ថ្ងៃ) — បន្តនៅស្ថានទូតមុនទិដ្ឋាការបន្ទាប់", "护照 {d} 到期（{n} 天）— 下次签证前到使馆续期", "Hộ chiếu hết hạn {d} ({n} ngày) — gia hạn tại đại sứ quán trước lần thị thực tới", "Mag-e-expire ang passport sa {d} ({n} araw) — i-renew sa embahada bago ang susunod na visa", "Pasport tamat {d} ({n} hari) — baharui di kedutaan sebelum visa seterusnya"],
  a4: ["No valid {n} work permit", "គ្មានប័ណ្ណការងារ {n} ដែលមានសុពលភាព", "没有有效的 {n} 年工作证", "Không có giấy phép lao động {n} còn hiệu lực", "Walang valid na work permit para sa {n}", "Tiada permit kerja {n} yang sah"],
  a5: ["{n} work permit applied {d} — card not issued yet", "បានដាក់ស្នើប័ណ្ណការងារ {n} នៅ {d} — មិនទាន់ចេញប័ណ្ណ", "{n} 年工作证已于 {d} 申请 — 尚未发证", "Giấy phép lao động {n} đã nộp {d} — chưa được cấp thẻ", "Naka-apply ang work permit {n} noong {d} — wala pang card", "Permit kerja {n} dimohon {d} — kad belum dikeluarkan"],
  a6: ["{n} work permit renewal not applied yet", "មិនទាន់ដាក់ស្នើបន្តប័ណ្ណការងារ {n}", "{n} 年工作证续期尚未申请", "Chưa nộp gia hạn giấy phép lao động {n}", "Hindi pa naka-apply ang renewal ng work permit {n}", "Pembaharuan permit kerja {n} belum dimohon"],
};
const fill = (lang, k, v = {}) => VT[k][LC[lang] || 0].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
/** An alert line from /api/hr-visas in the page's language; a line of another shape stays as it came. */
const alertText = (lang, text) => {
  for (const k of ["a1", "a2", "a3", "a4", "a5", "a6"]) {
    const names = [...VT[k][0].matchAll(/\{(\w)\}/g)].map((m) => m[1]), m = text.match(new RegExp(`^${VT[k][0].replace(/[()]/g, "\\$&").replace(/\{\w\}/g, "(.*?)")}$`));
    if (m) return fill(lang, k, Object.fromEntries(names.map((n, i) => [n, m[i + 1]])));
  }
  return text;
};

const COMPANY = "TEST FACTORY CO LTD";
const API = "/api/hr-visas";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const D = (s) => new Date(`${s}T00:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => iso(new Date(D(s).getTime() + n * 864e5));
const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(2, 4)}` : "—");
const fmtShort = (s) => (s ? `${s.slice(8, 10)} ${MONTHS[Number(s.slice(5, 7)) - 1]}` : "—");

const STATE = {
  valid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  submitted: "bg-blue-50 text-blue-700 border-blue-200",
  expiring: "bg-amber-50 text-amber-700 border-amber-200",
  expired: "bg-rose-50 text-rose-700 border-rose-200",
  applied: "bg-blue-50 text-blue-700 border-blue-200",
  missing: "bg-rose-50 text-rose-700 border-rose-200",
};
const Chip = ({ s, children }) => <span className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap ${STATE[s] || "bg-slate-100 text-slate-600 border-slate-200"}`}>{children || s}</span>;

function Card({ title, sub, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      {title && <div className="flex items-baseline justify-between mb-2"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600">{title}</h3>{sub && <span className="text-[10px] text-slate-400">{sub}</span>}</div>}
      {children}
    </div>
  );
}

export default function VisaWorkPermit({ view: tab, setView: setTab, onData }) {
  const { language } = useTranslation(), vt = (k, v) => fill(language, k, v);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [month, setMonth] = useState(null); // "YYYY-MM"
  const [day, setDay] = useState(null);
  const [newBatch, setNewBatch] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(() => {
    fetch(API).then((r) => r.json()).then((d) => {
      if (!d.ok) throw new Error(d.error || "Could not load");
      setData(d); setErr(""); onData?.(d);
      setMonth((m) => m || d.today.slice(0, 7));
    }).catch((e) => setErr(`Could not load the visa list — ${e.message}`));
  }, [onData]);
  useEffect(() => { load(); }, [load]);

  const act = async (key, method, body) => {
    setBusy(key);
    try {
      const r = await fetch(API, json(method, body)); const d = await r.json();
      if (!d.ok) alert(d.error || "Could not save"); else load();
      return d;
    } catch (e) { alert("Network problem — try again."); } finally { setBusy(""); }
  };

  const today = data?.today;
  const items = useMemo(() => data?.items || [], [data]);
  const byNo = useMemo(() => new Map(items.map((f) => [f.employee_no, f])), [items]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((f) => !s || [f.name_en, f.name_zh, f.position, f.department, f.nationality_name, f.passport.no].some((x) => String(x || "").toLowerCase().includes(s)))
      .sort((a, b) => a.visa.days_left - b.visa.days_left);
  }, [items, q]);
  const alerts = useMemo(() => items.flatMap((f) => f.alerts.map((a) => ({ ...a, f }))).sort((a, b) => (a.level === b.level ? 0 : a.level === "red" ? -1 : 1)), [items]);

  // ---- calendar events
  const events = useMemo(() => {
    const ev = [];
    items.forEach((f) => {
      ev.push({ date: f.visa.to, kind: "visa", f, text: `Visa ends (${f.visa.type}, ${f.visa.months} mo)` });
      if (f.visa.state !== "submitted" && f.visa.state !== "expired") ev.push({ date: f.visa.submit_by, kind: "submit", f, text: `Submit renewal (visa ends ${fmtShort(f.visa.to)})` });
      if (f.permit.this_year?.to) ev.push({ date: f.permit.this_year.to, kind: "permit", f, text: `Work permit ${f.permit.this_year.year} ends` });
      if (f.passport.days_left <= 365) ev.push({ date: f.passport.expiry, kind: "passport", f, text: "Passport expires" });
    });
    (data?.batches || []).forEach((b) => {
      if (b.status === "returned") return;
      ev.push({ date: b.collect_date, kind: "collect", b, text: `${b.no}: collect ${b.people.length} passports` });
      ev.push({ date: b.submit_date, kind: "handover", b, text: `${b.no}: hand to immigration` });
    });
    return ev;
  }, [items, data]);
  const evByDay = useMemo(() => { const m = new Map(); events.forEach((e) => { if (!m.has(e.date)) m.set(e.date, []); m.get(e.date).push(e); }); return m; }, [events]);
  const strip = useMemo(() => {
    if (!today) return [];
    const y = Number(today.slice(0, 4)), mo = Number(today.slice(5, 7)) - 1;
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(y, mo + i, 1)); const key = iso(d).slice(0, 7);
      return { key, label: `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`, n: items.filter((f) => f.visa.to.startsWith(key)).length, s: items.filter((f) => f.visa.submit_by.startsWith(key) && f.visa.state !== "submitted").length };
    });
  }, [items, today]);

  // ---- suggested batches: not submitted, not in a batch, submit-by within 90 days, grouped within 10 days
  const suggestions = useMemo(() => {
    if (!today) return [];
    const pend = items.filter((f) => f.visa.state !== "submitted" && !f.passport.batch && diff(today, f.visa.submit_by) <= 90).sort((a, b) => (a.visa.submit_by < b.visa.submit_by ? -1 : 1));
    const groups = [];
    pend.forEach((f) => {
      const g = groups[groups.length - 1];
      if (g && diff(g.first, f.visa.submit_by) <= 10) g.people.push(f); else groups.push({ first: f.visa.submit_by, people: [f] });
    });
    return groups.map((g) => {
      const submit = g.first < today ? today : g.first;
      const collect = addDays(submit, -1) < today ? today : addDays(submit, -1);
      return { ...g, submit, collect };
    });
  }, [items, today]);

  usePaPageContext(data ? {
    page: "HR Compliance Hub · Visas, Permits & Expiry", tab,
    summary: `Visa & work permit, ${today}: ${items.length} foreign staff, quota ${data.quota?.usedTotal}/${data.quota?.cap} (10% rule). Alerts: ${alerts.slice(0, 8).map((a) => `${a.f.name_en}: ${a.text}`).join("; ") || "none"}.`,
  } : null);
  const askPa = () => {
    const text = [
      `Visa & work permit status for ${COMPANY} on ${today}: ${items.length} foreign staff, quota ${data.quota.usedTotal}/${data.quota.cap} (10% rule).`,
      `Alerts: ${alerts.map((a) => `${a.f.name_en}: ${a.text}`).join("; ") || "none"}.`,
      "What should HR do this week, in order?",
    ].join("\n");
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text } })), 400);
  };

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const kpis = data ? [
    { icon: Users, label: "Foreign staff", value: items.length, sub: vt("quota", { a: data.quota.usedTotal, b: data.quota.cap, c: data.headcount.cambodian }), tone: data.quota.usedTotal >= data.quota.cap ? "text-rose-600" : "text-slate-800" },
    { icon: Clock, label: "Visas end ≤ 30 days", value: items.filter((f) => f.visa.days_left <= 30).length, sub: vt("notsub", { n: items.filter((f) => f.visa.days_left <= 30 && f.visa.state !== "submitted").length }), tone: "text-amber-600" },
    { icon: BookUser, label: "Passports away", value: items.filter((f) => f.passport.holder !== "Employee").length, sub: "with HR or immigration", tone: "text-indigo-600" },
    { icon: ShieldCheck, label: `Work permit ${today?.slice(0, 4)}`, value: items.filter((f) => f.permit.state === "valid" || f.permit.state === "expiring").length, sub: vt("renewed", { a: items.filter((f) => f.permit.next_year).length, b: items.length, y: Number(today?.slice(0, 4)) + 1 }), tone: "text-emerald-600" },
  ] : [];

  return (
    <div className="space-y-3 text-slate-900">
      {data && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-600" title="Renewal submission date = visa expiry minus this">Submit
            <select value={data.settings.submit_days_before} onChange={(e) => act("set", "PATCH", { settings: { submit_days_before: Number(e.target.value) } })} className={inputCls}>
              {[14, 21, 28, 35, 42].map((n) => <option key={n} value={n}>{vt("weeks", { n: n / 7 })}</option>)}
            </select>before expiry
          </label>
          <button onClick={askPa} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"><Sparkles size={14} /> <span>Ask HR PA about visas</span></button>
        </div>
      )}
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {data && tab === "list" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {kpis.map((k) => (
                <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 flex items-center gap-3">
                  <k.icon size={22} className={k.tone} />
                  <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`text-xl font-black ${k.tone}`}>{k.value}</div><div className="text-[10px] text-slate-400 truncate">{k.sub}</div></div>
                </div>
              ))}
            </div>
            {alerts.length > 0 && (
              <Card title={`Alerts (${alerts.length})`} sub="visa ≤30 days not submitted · passport ≤6 months · work permit">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-4 gap-y-1">
                  {alerts.slice(0, showAll ? 99 : 6).map((a, i) => (
                    <button key={i} onClick={() => setOpen(a.f.employee_no)} className="flex items-start gap-2 text-left text-xs hover:bg-slate-50 rounded px-1 py-0.5">
                      <AlertTriangle size={13} className={`mt-0.5 shrink-0 ${a.level === "red" ? "text-rose-500" : "text-amber-500"}`} />
                      <span><b>{a.f.name_en}</b> — {alertText(language, a.text)}</span>
                    </button>
                  ))}
                </div>
                {alerts.length > 6 && <button onClick={() => setShowAll(!showAll)} className="mt-1 text-xs font-semibold text-indigo-600 hover:underline">{showAll ? "Show fewer" : `Show all ${alerts.length}`}</button>}
              </Card>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, nationality, passport" className={`${inputCls} pl-7 w-60`} />
              </div>
              <span className="text-xs text-slate-400">Sorted by days left · passport numbers are FAKE demo data</span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 whitespace-nowrap">
                  <tr>
                    <th className="text-left font-bold px-2 py-2"></th>
                    <th className="text-left font-bold px-2 py-2">Name · position</th>
                    <th className="text-left font-bold px-2 py-2">Passport</th>
                    <th className="text-left font-bold px-2 py-2">Joined</th>
                    <th className="text-left font-bold px-2 py-2">Current visa</th>
                    <th className="text-right font-bold px-2 py-2">Days left</th>
                    <th className="text-left font-bold px-2 py-2">Submit by</th>
                    <th className="text-left font-bold px-2 py-2">Work permit</th>
                    <th className="text-left font-bold px-2 py-2">Quota</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((f) => {
                    const isOpen = open === f.employee_no;
                    return (
                      <React.Fragment key={f.employee_no}>
                        <tr onClick={() => setOpen(isOpen ? null : f.employee_no)} className={`border-t border-slate-100 cursor-pointer ${isOpen ? "bg-indigo-50/50" : "hover:bg-indigo-50/40"}`}>
                          <td className="pl-3 pr-0 py-1.5 text-slate-400">{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                          <td className="px-2 py-1.5">
                            <div className="font-bold text-slate-800">{f.name_en}{f.name_zh ? <span className="font-normal text-slate-400"> {f.name_zh}</span> : null}</div>
                            <div className="text-[10px] text-slate-400">{f.position} · {f.department} · {f.nationality_name}</div>
                          </td>
                          <td className="px-2 py-1.5">
                            <div className="font-mono text-[11px]">{f.passport.no}</div>
                            <div className={`text-[10px] whitespace-nowrap ${f.passport.days_left <= 183 ? "text-rose-600 font-bold" : "text-slate-400"}`}>exp {fmt(f.passport.expiry)}</div>
                            {f.passport.holder !== "Employee" && <div className="text-[10px] text-indigo-600 font-bold whitespace-nowrap">{f.passport.holder === "Immigration agent" ? vt("withImm") : f.passport.holder === "HR" ? vt("withHr") : `with ${f.passport.holder}`}</div>}
                          </td>
                          <td className="px-2 py-1.5 text-slate-600 whitespace-nowrap">{fmt(f.join_date)}</td>
                          <td className="px-2 py-1.5">
                            <div className="whitespace-nowrap"><b>{f.visa.type}</b> {f.visa.months} mo · {fmtShort(f.visa.from)} → {fmt(f.visa.to)}</div>
                            <div className="text-[10px] text-slate-400">{vt("visas", { n: f.visas.length, e: f.extensions })}</div>
                          </td>
                          <td className="px-2 py-1.5 text-right"><Chip s={f.visa.state}>{f.visa.days_left < 0 ? "expired" : `${f.visa.days_left} d`}</Chip>{f.visa.state === "submitted" && <div className="text-[10px] text-indigo-600">submitted</div>}</td>
                          <td className={`px-2 py-1.5 ${f.visa.state !== "submitted" && f.visa.submit_by <= today ? "text-rose-600 font-bold" : "text-slate-600"}`}>{f.visa.state === "submitted" ? "—" : <span className="whitespace-nowrap">{fmt(f.visa.submit_by)}</span>}</td>
                          <td className="px-2 py-1.5">
                            <Chip s={f.permit.state}>{f.permit.state}</Chip>
                            <div className="text-[10px] text-slate-400 whitespace-nowrap">{vt("next", { y: f.permit.next_year?.year || Number(today.slice(0, 4)) + 1, s: f.permit.next_year ? (VT[f.permit.next_year.status] ? vt(f.permit.next_year.status) : f.permit.next_year.status) : vt("notapplied") })}</div>
                          </td>
                          <td className="px-2 py-1.5 text-slate-600 capitalize">{f.quota_cat}</td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-indigo-50/30">
                            <td></td>
                            <td colSpan={8} className="px-2 pb-3 pt-1">
                              <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                                <div className="xl:col-span-2 rounded-lg border border-slate-200 bg-white">
                                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-slate-500 border-b border-slate-100">Visa history — {f.visas.length} visas ({f.extensions} extensions)</div>
                                  <table className="w-full text-[11px]">
                                    <thead className="text-[10px] text-slate-400"><tr><th className="text-left px-3 py-1">#</th><th className="text-left px-2">Visa</th><th className="text-left px-2">From</th><th className="text-left px-2">To</th><th className="text-right px-2">Months</th><th className="text-right px-3">Fee</th></tr></thead>
                                    <tbody>
                                      {[...f.visas].reverse().map((v) => (
                                        <tr key={v.n} className={`border-t border-slate-50 ${v.n === f.visas.length ? "font-bold text-slate-800" : "text-slate-600"}`}>
                                          <td className="px-3 py-0.5">{v.n === 1 ? "1st" : v.n === 2 ? "2nd" : v.n === 3 ? "3rd" : `${v.n}th`}</td>
                                          <td className="px-2">{v.label}</td><td className="px-2">{fmt(v.from)}</td><td className="px-2">{fmt(v.to)}</td>
                                          <td className="px-2 text-right">{v.months}</td><td className="px-3 text-right">${v.fee}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                <div className="space-y-2">
                                  <div className="rounded-lg border border-slate-200 bg-white p-2 text-[11px]">
                                    <div className="text-[10px] font-black uppercase tracking-wide text-slate-500 mb-1">Work permit / employment card</div>
                                    {[...f.workPermits].reverse().map((w) => (
                                      <div key={w.year} className="flex items-center gap-2 py-0.5"><b className="w-9">{w.year}</b>{(() => { const st = w.status === "issued" && w.to < today ? "expired" : w.status; return <Chip s={st === "expired" ? "" : st === "issued" ? "valid" : st}>{st}</Chip>; })()}<span className="font-mono text-[10px] text-slate-400 truncate">{w.card_no || (w.applied_on ? `applied ${fmtShort(w.applied_on)}` : "")}</span></div>
                                    ))}
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-2 flex flex-wrap gap-1.5">
                                    {f.visa.state !== "submitted" && <button disabled={!!busy} onClick={(e) => { e.stopPropagation(); act("sub", "POST", { action: "submit", employee_no: f.employee_no }); }} className="px-2 py-1 rounded bg-lime-600 text-white text-[11px] font-bold">Mark renewal submitted</button>}
                                    {[6, 12].map((m) => <button key={m} disabled={!!busy} onClick={(e) => { e.stopPropagation(); if (window.confirm(`Record a new ${m}-month EB extension for ${f.name_en}, from ${fmt(addDays(f.visa.to, 1))}?`)) act("ren", "POST", { action: "renew", employee_no: f.employee_no, months: m }); }} className="px-2 py-1 rounded border border-slate-300 text-[11px] font-bold hover:bg-slate-50">+ {m}-month extension</button>)}
                                    {!f.permit.next_year && <button disabled={!!busy} onClick={(e) => { e.stopPropagation(); act("wp", "POST", { action: "permit", employee_no: f.employee_no, year: Number(today.slice(0, 4)) + 1 }); }} className="px-2 py-1 rounded border border-emerald-300 text-emerald-700 text-[11px] font-bold hover:bg-emerald-50">Apply {Number(today.slice(0, 4)) + 1} work permit</button>}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {data && tab === "cal" && month && (() => {
          const [y, m] = month.split("-").map(Number);
          const first = new Date(Date.UTC(y, m - 1, 1));
          const start = (first.getUTCDay() + 6) % 7; // Monday first
          const nDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
          const cells = [...Array(start).fill(null), ...Array.from({ length: nDays }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
          const go = (k) => { const d = new Date(Date.UTC(y, m - 1 + k, 1)); setMonth(iso(d).slice(0, 7)); setDay(null); };
          const dayEv = day ? evByDay.get(day) || [] : [];
          const KIND = { visa: ["bg-rose-500", "Visa ends"], submit: ["bg-amber-500", "Submit by"], permit: ["bg-violet-500", "Permit ends"], passport: ["bg-slate-500", "Passport"], collect: ["bg-indigo-500", "Collect passports"], handover: ["bg-indigo-600", "Hand to immigration"] };
          return (
            <div className="space-y-3">
              <Card title="Visa expiries by month" sub="dark = visas ending · light = renewals to submit (not yet submitted)">
                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1">
                  {strip.map((s) => (
                    <button key={s.key} onClick={() => { setMonth(s.key); setDay(null); }} className={`rounded-lg border px-1 py-1 text-center ${s.key === month ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}>
                      <div className="text-[10px] text-slate-500">{s.label}</div>
                      <div className="text-sm font-black text-rose-600">{s.n || "·"}</div>
                      <div className="text-[10px] text-amber-600">{s.s ? `${s.s} to submit` : " "}</div>
                    </button>
                  ))}
                </div>
              </Card>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <button onClick={() => go(-1)} className="p-1 rounded hover:bg-slate-100"><ChevronLeft size={16} /></button>
                    <div className="font-black text-sm w-32 text-center">{MONTHS[m - 1]} {y}</div>
                    <button onClick={() => go(1)} className="p-1 rounded hover:bg-slate-100"><ChevronRight size={16} /></button>
                    <div className="ml-auto flex flex-wrap gap-2 text-[10px] text-slate-500">{Object.entries(KIND).map(([k, [c, l]]) => <span key={k} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${c}`} />{l}</span>)}</div>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-[10px] text-slate-400 font-bold mb-1">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="text-center">{d}</div>)}</div>
                  <div className="grid grid-cols-7 gap-1">
                    {cells.map((c, i) => {
                      if (!c) return <div key={`e${i}`} />;
                      const ev = evByDay.get(c) || [];
                      const counts = {}; ev.forEach((e) => { counts[e.kind] = (counts[e.kind] || 0) + 1; });
                      return (
                        <button key={c} onClick={() => setDay(c)} className={`h-[58px] rounded-lg border text-left p-1 flex flex-col ${c === day ? "border-indigo-500 bg-indigo-50" : c === today ? "border-indigo-300" : "border-slate-100 hover:bg-slate-50"}`}>
                          <span className={`text-[11px] font-bold ${c === today ? "text-indigo-600" : "text-slate-600"}`}>{Number(c.slice(8))}</span>
                          <span className="flex flex-wrap gap-0.5 mt-auto">
                            {Object.entries(counts).map(([k, n]) => <span key={k} className={`${KIND[k][0]} text-white rounded px-1 text-[9px] font-bold`}>{n}</span>)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Card title={day ? fmt(day) : "Pick a day"} sub={day ? `${dayEv.length} item${dayEv.length === 1 ? "" : "s"}` : ""}>
                  {!day && <div className="text-xs text-slate-400">Click a day to see whose visa ends, who must submit, work-permit ends and passport collections.</div>}
                  {day && !dayEv.length && <div className="text-xs text-slate-400">Nothing on this day.</div>}
                  <div className="space-y-1.5">
                    {dayEv.map((e, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${KIND[e.kind][0]}`} />
                        {e.f ? (
                          <button onClick={() => { setTab("list"); setOpen(e.f.employee_no); }} className="text-left hover:underline"><b>{e.f.name_en}</b> <span className="text-slate-500">· {e.f.position}</span><div className="text-[11px] text-slate-500">{e.text}</div></button>
                        ) : (
                          <button onClick={() => setTab("batch")} className="text-left hover:underline"><b>{e.text}</b><div className="text-[11px] text-slate-500">{e.b.people.map((p) => byNo.get(p.employee_no)?.name_en || p.employee_no).join(", ")}</div></button>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          );
        })()}

        {data && tab === "batch" && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
            <div className="xl:col-span-2 space-y-3">
              {(data.batches || []).map((b) => (
                <div key={b.no} className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-slate-100">
                    <b className="text-sm">{b.no}</b>
                    <Chip s={b.status === "returned" ? "valid" : b.status === "with immigration" ? "submitted" : b.status === "collecting" ? "expiring" : ""}>{b.status}</Chip>
                    <span className="text-xs text-slate-500">Collect {fmt(b.collect_date)} · hand to immigration {fmt(b.submit_date)}</span>
                    <span className="ml-auto text-[11px] text-slate-400">{b.people.filter((p) => p.collected).length}/{b.people.length} collected</span>
                  </div>
                  {b.note && <div className="px-3 pt-1.5 text-[11px] text-slate-500">{b.note}</div>}
                  <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="text-left font-bold px-3 py-2">Person</th><th className="text-left px-2">Passport</th><th className="text-left px-2">Visa ends</th><th className="text-center px-2">Collected</th><th className="text-center px-2">Handed over</th><th className="text-center px-2">Returned</th><th className="text-left px-3">Holds it now</th></tr></thead>
                    <tbody>
                      {b.people.map((p) => {
                        const f = byNo.get(p.employee_no);
                        const holder = p.returned ? "Employee" : p.handed ? "Immigration agent" : p.collected ? "HR" : "Employee";
                        return (
                          <tr key={p.employee_no} className="border-t border-slate-100 hover:bg-indigo-50/40">
                            <td className="px-3 py-1.5"><b>{f?.name_en || p.employee_no}</b><div className="text-[10px] text-slate-400">{f?.position}</div></td>
                            <td className="px-2 font-mono text-[11px]">{f?.passport.no}</td>
                            <td className="px-2">{f ? fmt(f.visa.to) : "—"}</td>
                            {["collected", "handed", "returned"].map((s) => (
                              <td key={s} className="px-2 text-center"><input type="checkbox" checked={!!p[s]} disabled={!!busy} onChange={(e) => act(`${b.no}${p.employee_no}${s}`, "PATCH", { batch: b.no, employee_no: p.employee_no, step: s, value: e.target.checked })} className="w-4 h-4 accent-indigo-600" /></td>
                            ))}
                            <td className={`px-3 text-[11px] font-bold ${holder === "Employee" ? "text-slate-500" : holder === "HR" ? "text-amber-600" : "text-indigo-600"}`}>{holder}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table></div>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              <Card title="Suggested batches" sub="renewals due within 90 days, grouped when ≤10 days apart">
                {!suggestions.length && <div className="text-xs text-slate-400">No renewals waiting for a batch.</div>}
                <div className="space-y-2">
                  {suggestions.map((g, i) => (
                    <div key={i} className="rounded-lg border border-slate-200 p-2 text-xs">
                      <div className="flex items-center"><b>Hand over {fmt(g.submit)}</b><span className="ml-auto text-[10px] text-slate-400">{g.people.length} passport{g.people.length === 1 ? "" : "s"}</span></div>
                      <div className="text-[11px] text-slate-500 my-1">{g.people.map((f) => `${f.name_en} (visa ${fmtShort(f.visa.to)})`).join(", ")}</div>
                      <button onClick={() => setNewBatch({ collect_date: g.collect, submit_date: g.submit, employee_nos: g.people.map((f) => f.employee_no) })} className="px-2 py-1 rounded bg-lime-600 text-white text-[11px] font-bold flex items-center gap-1"><Plus size={12} /> Create batch</button>
                    </div>
                  ))}
                </div>
              </Card>
              <Card title="How it works">
                <ul className="text-[11px] text-slate-600 list-disc pl-4 space-y-0.5">
                  <li>Renewals go in {data.settings.submit_days_before / 7} weeks before the visa ends (change it at the top).</li>
                  <li>HR collects the passports the day before, hands them to the immigration agent, and ticks each one back when it returns.</li>
                  <li>Ticking "Handed over" marks that person's renewal as submitted.</li>
                </ul>
              </Card>
            </div>
          </div>
        )}

        {data && tab === "quota" && (() => {
          const yr = Number(today.slice(0, 4));
          const qs = data.settings.quota || [];
          const cur = qs.find((x) => x.year === yr), nxt = qs.find((x) => x.year === yr + 1);
          const QC = data.quotaCats;
          return (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              <div className="space-y-3">
                <Card title={`Foreign employment quota ${yr}`} sub={cur?.note}>
                  <div className="flex items-end gap-3 mb-2">
                    <div><div className="text-3xl font-black text-slate-800">{data.quota.usedTotal}<span className="text-base text-slate-400">/{cur?.approved ?? data.quota.cap}</span></div><div className="text-[11px] text-slate-500">foreign staff / approved quota</div></div>
                    <div className={`ml-auto text-right ${data.quota.usedTotal >= (cur?.approved ?? data.quota.cap) ? "text-rose-600" : "text-emerald-600"}`}><div className="text-xl font-black">{Math.max(0, (cur?.approved ?? data.quota.cap) - data.quota.usedTotal)}</div><div className="text-[10px] font-bold uppercase">slots left</div></div>
                  </div>
                  <div className="text-[11px] text-slate-500 mb-2">10% rule: {data.headcount.cambodian} Cambodian staff → cap {data.quota.cap}</div>
                  {Object.entries(QC).map(([k, c]) => {
                    const used = data.quota.used[k] || 0, cap = cur?.[k] ?? data.quota.capBy[k];
                    return (
                      <div key={k} className="flex items-center gap-2 text-[11px] py-0.5">
                        <span className="w-28">{c.en} ({c.pct}%)</span>
                        <span className="flex-1 h-3 bg-slate-100 rounded overflow-hidden"><span className={`block h-full ${used > cap ? "bg-rose-500" : "bg-indigo-500"}`} style={{ width: `${Math.min(100, (used / Math.max(1, cap)) * 100)}%` }} /></span>
                        <b className="w-10 text-right">{used}/{cap}</b>
                      </div>
                    );
                  })}
                </Card>
                {nxt && (
                  <Card title={`Quota request ${yr + 1}`}>
                    <div className="flex items-center gap-2 text-xs mb-1"><Chip s={nxt.status === "approved" ? "valid" : "submitted"}>{nxt.status}</Chip><span>requested <b>{nxt.requested}</b> (office {nxt.office} · skilled {nxt.skilled} · unskilled {nxt.unskilled})</span></div>
                    <div className="text-[11px] text-slate-500">Submitted {fmt(nxt.submitted_on)}. {nxt.note}</div>
                  </Card>
                )}
                <Card title="Rule & sources" sub="training figures — confirm with HR / a labour adviser">
                  <div className="text-[11px] text-slate-600 mb-1">{data.quota.rule}</div>
                  {data.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="block text-[11px] text-indigo-600 hover:underline truncate">{s.label}</a>)}
                  <div className="text-[10px] text-slate-400 mt-1">{data.fees.note}</div>
                </Card>
              </div>
              <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white">
                <div className="px-3 py-2 border-b border-slate-100 text-xs font-black uppercase tracking-wide text-slate-600">Work permit / employment card status</div>
                <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr><th className="text-left font-bold px-3 py-2">Person</th><th className="text-left px-2">Quota</th><th className="text-left px-2">{yr} card</th><th className="text-left px-2">Status</th><th className="text-left px-2">Ends</th><th className="text-left px-2">{yr + 1} renewal</th><th></th></tr></thead>
                  <tbody>
                    {[...items].sort((a, b) => (a.permit.state === b.permit.state ? 0 : a.permit.state === "applied" || a.permit.state === "missing" ? -1 : 1)).map((f) => (
                      <tr key={f.employee_no} className="border-t border-slate-100 hover:bg-indigo-50/40">
                        <td className="px-3 py-1.5"><b>{f.name_en}</b><div className="text-[10px] text-slate-400">{f.position}</div></td>
                        <td className="px-2 capitalize">{f.quota_cat}</td>
                        <td className="px-2 font-mono text-[10px]">{f.permit.this_year?.card_no || "—"}</td>
                        <td className="px-2"><Chip s={f.permit.state}>{f.permit.state}</Chip></td>
                        <td className="px-2">{fmt(f.permit.this_year?.to)}</td>
                        <td className="px-2">{f.permit.next_year ? <Chip s="applied">{f.permit.next_year.status} {fmtShort(f.permit.next_year.applied_on)}</Chip> : <span className="text-amber-600 font-bold text-[11px]">not applied</span>}</td>
                        <td className="px-2 text-right">{!f.permit.next_year && <button disabled={!!busy} onClick={() => act("wp", "POST", { action: "permit", employee_no: f.employee_no, year: yr + 1 })} className="px-2 py-0.5 rounded border border-emerald-300 text-emerald-700 text-[10px] font-bold hover:bg-emerald-50">Apply</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
                <div className="px-3 py-2 text-[10px] text-slate-400">Employment cards run to 31 Dec each year. The FWCMS tasks read this list to file renewals.</div>
              </div>
            </div>
          );
        })()}

      {newBatch && (
        <div className="fixed inset-0 z-[300] bg-black/30 flex items-center justify-center p-4" onClick={() => setNewBatch(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center mb-3"><h3 className="font-black">New passport batch</h3><button onClick={() => setNewBatch(null)} className="ml-auto p-1 rounded hover:bg-slate-100"><X size={16} /></button></div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <label className="text-[11px] text-slate-500">Collect passports<input type="date" value={newBatch.collect_date} onChange={(e) => setNewBatch({ ...newBatch, collect_date: e.target.value })} className={`${inputCls} w-full`} /></label>
              <label className="text-[11px] text-slate-500">Hand to immigration<input type="date" value={newBatch.submit_date} onChange={(e) => setNewBatch({ ...newBatch, submit_date: e.target.value })} className={`${inputCls} w-full`} /></label>
            </div>
            <div className="max-h-56 overflow-y-auto border border-slate-100 rounded-lg mb-3">
              {items.filter((f) => f.visa.state !== "submitted").map((f) => (
                <label key={f.employee_no} className="flex items-center gap-2 px-2 py-1 text-xs border-b border-slate-50">
                  <input type="checkbox" checked={newBatch.employee_nos.includes(f.employee_no)} onChange={(e) => setNewBatch({ ...newBatch, employee_nos: e.target.checked ? [...newBatch.employee_nos, f.employee_no] : newBatch.employee_nos.filter((n) => n !== f.employee_no) })} className="accent-indigo-600" />
                  <b>{f.name_en}</b><span className="text-slate-400">visa {fmtShort(f.visa.to)}</span>{f.passport.batch && <span className="ml-auto text-[10px] text-amber-600">in {f.passport.batch}</span>}
                </label>
              ))}
            </div>
            <button disabled={!!busy || !newBatch.employee_nos.length} onClick={async () => { const d = await act("nb", "POST", { action: "batch", ...newBatch }); if (d?.ok) { setNewBatch(null); setTab("batch"); } }} className="w-full py-2 rounded-lg bg-lime-600 text-white text-sm font-bold disabled:opacity-50">Create batch ({newBatch.employee_nos.length})</button>
          </div>
        </div>
      )}
    </div>
  );
}
