/* YHR → Resign (Gamini 2026-12-16): everyone who left, and the patterns behind it,
 * so management gets leads on what to do. Three tabs:
 *   Dashboard     — KPIs, insights / action needed, charts (department/line, reason,
 *                   province, tenure, monthly trend), confidential harassment cases.
 *   Master list   — every departure with search, filters and CSV export; open one to edit.
 *   By department — department → line → people who left, with counts and rates.
 * "+ Add resignation" picks an active person; the API keeps workforce, contract and
 * induction status in step. "Ask HR PA" opens the HR PA with the dashboard summary.
 * API: /api/hr-resignations.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, FileText, Video, Search, Download, Plus, X, Lock, AlertTriangle, Sparkles, TrendingDown, Users, Clock, MapPin, ChevronRight,
} from "lucide-react";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import ResignRequests, { useResignRequests } from "./resign-requests";

const COMPANY = "TEST FACTORY CO LTD";
const json = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const DAY = 864e5;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const shiftDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const months = (days) => (days == null ? "—" : days < 60 ? `${days} d` : `${(days / 30.4).toFixed(1)} mo`);
const BANDS = [
  { key: "lt3", label: "< 3 months", max: 91 },
  { key: "3to6", label: "3–6 months", max: 183 },
  { key: "6to12", label: "6–12 months", max: 365 },
  { key: "1to2", label: "1–2 years", max: 730 },
  { key: "gt2", label: "2+ years", max: Infinity },
];
const bandOf = (d) => (d == null ? null : BANDS.find((b) => d < b.max)?.key);
const ACTION = {
  supervisor: "review the supervisor and talk to the line confidentially",
  harassment: "open a confidential investigation now",
  better_pay: "compare the pay grade with nearby factories",
  workload: "review OT hours and line targets",
  transport: "check transport / bus routes",
  home_province: "recruit closer to the factory or add transport",
  abroad: "talk to workers about migration plans; review pay and seniority",
  health: "check the clinic, pregnancy and nursing support",
  family: "check childcare and leave policy",
  abandoned: "follow up no-shows in the first week",
};
const lineKey = (r) => (r.line ? `${r.department} · ${r.line}` : r.department);

function Bars({ rows, max, color = "bg-indigo-500", onPick, unit = "" }) {
  const top = max || Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="space-y-1">
      {rows.map((r) => (
        <button key={r.key} onClick={() => onPick && onPick(r.key)} className={`w-full flex items-center gap-2 text-left group ${onPick ? "" : "cursor-default"}`}>
          <span className="w-32 shrink-0 truncate text-[11px] text-slate-600 group-hover:text-slate-900" title={r.label}>{r.label}</span>
          <span className="flex-1 h-3.5 bg-slate-100 rounded overflow-hidden"><span className={`block h-full ${r.color || color} rounded`} style={{ width: `${(r.n / top) * 100}%` }} /></span>
          <span className="w-8 text-right text-[11px] font-bold text-slate-700">{r.n}{unit}</span>
        </button>
      ))}
      {!rows.length && <div className="text-xs text-slate-400 py-2">No data in this period.</div>}
    </div>
  );
}

function Card({ title, sub, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      <div className="flex items-baseline justify-between mb-2"><h3 className="text-xs font-black uppercase tracking-wide text-slate-600">{title}</h3>{sub && <span className="text-[10px] text-slate-400">{sub}</span>}</div>
      {children}
    </div>
  );
}

export default function Resign({ onBack }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  // Resign lives under HR Settings (Gamini 12-21): Settings › Resign opens a tab here via ?tab=dashboard|list|dept (&add=1).
  const qs = new URLSearchParams(window.location.search);
  const [tab, setTab] = useState(() => (["dashboard", "list", "dept", "requests"].includes(qs.get("tab")) ? qs.get("tab") : "dashboard"));
  const rq = useResignRequests();
  const rqPending = (rq.items || []).filter((i) => String(i.status).startsWith("pending")).length;
  const [period, setPeriod] = useState(365);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(() => qs.get("add") === "1");
  const [showCases, setShowCases] = useState(false);
  const [f, setF] = useState({ q: "", dept: "", reason: "", province: "", type: "", from: "", to: "" });
  const [deptPick, setDeptPick] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const load = useCallback(() => fetch("/api/hr-resignations").then((r) => r.json()).then((d) => {
    if (!d?.ok) throw new Error(d?.error || "The server did not answer.");
    setErr(""); setData(d);
  }).catch((e) => setErr(e?.message && !/JSON|fetch/i.test(e.message) ? e.message : "Could not load the resign list.")), []);
  useEffect(() => { load(); }, [load]);

  const toSettings = () => navigate("/dashboard/hr-settings?tab=resign");
  const handleBack = toSettings;
  const items = data?.items || [];
  const today = data?.today || new Date().toISOString().slice(0, 10);
  const R = useMemo(() => Object.fromEntries((data?.reasons || []).map((r) => [r.key, r])), [data]);
  const T = useMemo(() => Object.fromEntries((data?.types || []).map((r) => [r.key, r])), [data]);
  const KM = useMemo(() => Object.fromEntries((data?.provinces || []).map(([km, en]) => [en, km])), [data]);
  const inPeriod = useMemo(() => items.filter((r) => daysBetween(r.last_day, today) <= period && r.last_day <= today), [items, period, today]);

  // ---- dashboard numbers
  const stats = useMemo(() => {
    const month = today.slice(0, 7);
    const thisMonth = items.filter((r) => r.last_day.slice(0, 7) === month).length;
    const hc = data?.headcount?.total || 0;
    const turnover = hc ? (inPeriod.length / (hc + inPeriod.length / 2)) * 100 : 0;
    const ten = inPeriod.map((r) => r.tenure_days).filter((x) => x != null);
    const avgTen = ten.length ? Math.round(ten.reduce((a, b) => a + b, 0) / ten.length) : null;
    const count = (key) => { const m = new Map(); inPeriod.forEach((r) => { const k = key(r); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
    const byReason = count((r) => r.reason);
    const byLine = count(lineKey);
    const byProv = count((r) => r.province);
    const byBand = BANDS.map((b) => ({ key: b.key, label: b.label, n: inPeriod.filter((r) => bandOf(r.tenure_days) === b.key).length }));
    const trend = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i);
      const k = d.toISOString().slice(0, 7);
      trend.push({ k, label: d.toLocaleString("en", { month: "short", timeZone: "UTC" }), n: items.filter((r) => r.last_day.slice(0, 7) === k).length });
    }
    const harassment = items.filter((r) => r.confidential || r.reason === "harassment");
    return { thisMonth, turnover, avgTen, byReason, byLine, byProv, byBand, trend, harassment, hc };
  }, [items, inPeriod, data, today]);

  const insights = useMemo(() => {
    const out = [];
    const last30 = items.filter((r) => daysBetween(r.last_day, today) <= 30 && r.last_day <= today);
    const groups = new Map();
    last30.forEach((r) => { const k = lineKey(r); groups.set(k, [...(groups.get(k) || []), r]); });
    [...groups.entries()].filter(([, rs]) => rs.length >= 4).sort((a, b) => b[1].length - a[1].length).forEach(([k, rs]) => {
      const m = new Map(); rs.forEach((r) => m.set(r.reason, (m.get(r.reason) || 0) + 1));
      const [topR, topN] = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
      out.push({ level: "high", title: `${k}: ${rs.length} resignations in 30 days`, body: `${topN} citing ${R[topR]?.en?.toLowerCase() || topR}`, action: ACTION[topR] || "talk to the line and the supervisor" });
    });
    const last90 = items.filter((r) => daysBetween(r.last_day, today) <= 90 && r.last_day <= today);
    if (last90.length >= 8) {
      const m = new Map(); last90.forEach((r) => r.province && m.set(r.province, (m.get(r.province) || 0) + 1));
      const top = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] / last90.length >= 0.22) {
        // Province patterns are about where people live: leave line issues (supervisor, harassment) to the line cards.
        const why = new Map(); last90.filter((r) => r.province === top[0] && !["supervisor", "harassment"].includes(r.reason)).forEach((r) => why.set(r.reason, (why.get(r.reason) || 0) + 1));
        const topWhy = [...why.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        const provAction = { transport: "check the worker truck / bus route from this province", home_province: "recruit and keep people from this province — transport, housing, home-visit leave", abroad: "talk to workers from this province about migration plans" };
        out.push({ level: "mid", title: `${top[0]}: ${top[1]} of ${last90.length} leavers in 90 days (${Math.round((top[1] / last90.length) * 100)}%)`, body: topWhy ? `Most say: ${R[topWhy]?.en?.toLowerCase()}` : "Mixed reasons", action: provAction[topWhy] || "check transport and recruitment from this province" });
      }
      const early = last90.filter((r) => r.tenure_days != null && r.tenure_days < 91).length;
      if (early / last90.length >= 0.25) out.push({ level: "mid", title: `${early} of ${last90.length} leavers stayed under 3 months`, body: "Early leaving points at hiring or the first weeks", action: "review the induction, the first-week buddy and the line placement" });
      const ab = last90.filter((r) => r.type === "abandoned").length;
      if (ab >= 3) out.push({ level: "low", title: `${ab} abandoned without notice in 90 days`, body: "No notice means no handover and a final-pay question", action: ACTION.abandoned });
    }
    const openCases = stats.harassment.filter((r) => daysBetween(r.last_day, today) <= 180).length;
    if (openCases) out.unshift({ level: "conf", title: `${openCases} harassment case${openCases > 1 ? "s" : ""} in 6 months`, body: "Confidential — HR managers only", action: ACTION.harassment });
    return out;
  }, [items, today, R, stats.harassment]);

  const summary = useMemo(() => {
    const top = (arr, n, lab) => arr.slice(0, n).map(([k, v]) => `${lab ? lab(k) : k} ${v}`).join(", ");
    return [
      `Resign dashboard, ${COMPANY}, last ${period === 365 ? "12 months" : `${period} days`}:`,
      `${inPeriod.length} people left; ${stats.thisMonth} this month; turnover ${stats.turnover.toFixed(1)}%; average tenure ${months(stats.avgTen)}.`,
      `Top reasons: ${top(stats.byReason, 4, (k) => R[k]?.en || k)}.`,
      `Top lines/departments: ${top(stats.byLine, 4)}.`,
      `Top provinces: ${top(stats.byProv, 4)}.`,
      insights.length ? `Flags: ${insights.map((i) => i.title).join("; ")}.` : "",
      "What should management do first? Give 3–5 concrete actions.",
    ].filter(Boolean).join("\n");
  }, [inPeriod, stats, insights, R, period]);

  const askPa = () => {
    try { sessionStorage.setItem("yai-pa-prefill", JSON.stringify({ bot: "hr-bot", text: summary, at: Date.now() })); } catch (e) {}
    window.dispatchEvent(new CustomEvent("yai:open-pa", { detail: { bot: "hr-bot" } }));
    setTimeout(() => window.dispatchEvent(new CustomEvent("yai:pa-prefill", { detail: { bot: "hr-bot", text: summary } })), 400);
    try { navigator.clipboard?.writeText(summary); } catch (e) {}
  };

  // ---- master list
  const list = useMemo(() => {
    const s = f.q.trim().toLowerCase();
    return items.filter((r) => (!s || [r.name_en, r.name_kh, r.employee_no, r.position, r.line].some((x) => String(x || "").toLowerCase().includes(s)))
      && (!f.dept || r.department === f.dept) && (!f.reason || r.reason === f.reason) && (!f.province || r.province === f.province)
      && (!f.type || r.type === f.type) && (!f.from || r.last_day >= f.from) && (!f.to || r.last_day <= f.to));
  }, [items, f]);
  const depts = useMemo(() => [...new Set(items.map((r) => r.department))].sort(), [items]);
  const exportCsv = () => {
    const cols = ["no", "employee_no", "name_en", "name_kh", "department", "line", "position", "join_date", "last_day", "tenure_days", "type", "reason", "note", "province", "notice_given", "exit_notes", "final_pay"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = list.map((r) => cols.map((c) => esc(c === "type" ? T[r.type]?.en : c === "reason" ? R[r.reason]?.en : c === "final_pay" ? r.final_pay?.status : c === "notice_given" ? (r.notice_given ? "yes" : "no") : r[c])).join(","));
    const blob = new Blob(["﻿" + [cols.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `resignations-${today}.csv`; a.click();
  };

  // ---- by department
  const deptRows = useMemo(() => {
    const m = new Map();
    inPeriod.forEach((r) => { const d = m.get(r.department) || { dept: r.department, n: 0, lines: new Map(), people: [] }; d.n++; d.people.push(r); if (r.line) d.lines.set(r.line, (d.lines.get(r.line) || 0) + 1); m.set(r.department, d); });
    const hc = data?.headcount || { byDept: {}, byLine: {} };
    return [...m.values()].map((d) => ({ ...d, hc: hc.byDept[d.dept] || 0, rate: ((d.n / ((hc.byDept[d.dept] || 0) + d.n / 2 || 1)) * 100), lines: [...d.lines.entries()].map(([l, n]) => ({ l, n, hc: hc.byLine[`${d.dept}|${l}`] || 0 })).sort((a, b) => b.n - a.n) })).sort((a, b) => b.n - a.n);
  }, [inPeriod, data]);
  const deptSel = deptRows.find((d) => d.dept === deptPick) || deptRows[0];

  const inputCls = "rounded-lg border border-slate-200 px-2 py-1.5 text-xs bg-white";
  const reasonLabel = (k) => R[k]?.en || k;

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
              <button onClick={toSettings} className="hover:text-indigo-600 hover:underline">HR Settings</button><ChevronRight size={12} /><span className="text-slate-500">Resign</span>
            </div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">Resign</h2>
            <div className="text-xs text-slate-400">{COMPANY}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedVideo("/assets/short-video-training/new-updated-vd/YHR.mp4")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Video Training"><Video size={18} className="text-blue-600" /></button>
          <button onClick={() => setSelectedDocument("/assets/report-training/yhr-report.xlsx")} className="p-2 hover:bg-slate-200 rounded-lg border border-slate-300 bg-white" title="Report Training"><FileText size={18} className="text-blue-600" /></button>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-2 border-b border-slate-100 bg-white shrink-0 flex flex-wrap items-center gap-2">
        {[["dashboard", "Dashboard"], ["list", `Master list (${items.length})`], ["dept", "By department"], ["requests", `Resignation requests${rqPending ? ` (${rqPending})` : ""}`]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{l}</button>
        ))}
        {tab !== "list" && (
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className={`${inputCls} ml-2`}>
            <option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={180}>Last 6 months</option><option value={365}>Last 12 months</option>
          </select>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button onClick={askPa} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50"><Sparkles size={15} /> Ask HR PA</button>
          <button onClick={() => setAdding(true)} disabled={!data} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold bg-rose-600 text-white hover:bg-rose-700"><Plus size={15} /> Add resignation</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center gap-3">{err}<button onClick={() => { setErr(""); load(); }} className="ml-auto px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">Retry</button></div>}
        {!data && !err && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}

        {tab === "requests" && <ResignRequests items={rq.items} load={rq.load} reasonLabel={reasonLabel} onApproved={load} />}
        {data && tab === "dashboard" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                { icon: TrendingDown, label: "Left this month", value: stats.thisMonth, sub: `${inPeriod.length} in period`, c: "text-rose-600" },
                { icon: Users, label: "Turnover", value: `${stats.turnover.toFixed(1)}%`, sub: `of ${stats.hc} active staff`, c: "text-amber-600" },
                { icon: Clock, label: "Average tenure", value: months(stats.avgTen), sub: "of those who left", c: "text-indigo-600" },
                { icon: AlertTriangle, label: "Top reason", value: reasonLabel(stats.byReason[0]?.[0]) || "—", sub: stats.byReason[0] ? `${stats.byReason[0][1]} people` : "", c: "text-slate-800", small: true },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-3">
                  <k.icon size={22} className={k.c} />
                  <div className="min-w-0"><div className="text-[10px] font-bold uppercase text-slate-400">{k.label}</div><div className={`${k.small ? "text-sm" : "text-xl"} font-black truncate ${k.c}`}>{k.value}</div><div className="text-[10px] text-slate-400">{k.sub}</div></div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
              <Card title="Insights · action needed" sub={`${insights.length} flags`} className="xl:col-span-1">
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {insights.map((i, n) => (
                    <div key={n} className={`rounded-lg border p-2 ${i.level === "conf" ? "border-rose-300 bg-rose-50" : i.level === "high" ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                      <div className="flex items-center gap-1.5 text-xs font-black text-slate-800">{i.level === "conf" ? <Lock size={13} className="text-rose-600" /> : <AlertTriangle size={13} className={i.level === "high" ? "text-amber-600" : "text-slate-400"} />}{i.title}</div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{i.body}</div>
                      <div className="text-[11px] font-bold text-indigo-700 mt-0.5">→ {i.action}</div>
                      {i.level === "conf" && <button onClick={() => setShowCases(true)} className="mt-1 text-[11px] font-bold text-rose-700 underline">Open confidential cases (HR managers)</button>}
                    </div>
                  ))}
                  {!insights.length && <div className="text-xs text-slate-400">No warning patterns right now.</div>}
                </div>
              </Card>
              <Card title="By department / line" sub="click to filter the list">
                <Bars rows={stats.byLine.slice(0, 10).map(([k, n]) => ({ key: k, label: k, n }))} color="bg-indigo-500" onPick={(k) => { setF({ ...f, dept: k.split(" · ")[0], q: k.split(" · ")[1] || "" }); setTab("list"); }} />
              </Card>
              <Card title="By reason">
                <Bars rows={stats.byReason.map(([k, n]) => ({ key: k, label: reasonLabel(k), n, color: k === "harassment" ? "bg-rose-500" : k === "supervisor" ? "bg-amber-500" : "bg-sky-500" }))} onPick={(k) => { setF({ ...f, reason: k }); setTab("list"); }} />
              </Card>
              <Card title="By home province" sub="top 10">
                <Bars rows={stats.byProv.slice(0, 10).map(([k, n]) => ({ key: k, label: `${k} · ${KM[k] || ""}`, n }))} color="bg-emerald-500" onPick={(k) => { setF({ ...f, province: k }); setTab("list"); }} />
              </Card>
              <Card title="By tenure when leaving">
                <Bars rows={stats.byBand} color="bg-violet-500" />
              </Card>
              <Card title="Monthly trend" sub="last 12 months">
                <div className="flex items-end gap-1 h-[120px] pt-2">
                  {stats.trend.map((m) => { const top = Math.max(1, ...stats.trend.map((x) => x.n)); return (
                    <div key={m.k} className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-[10px] font-bold text-slate-600">{m.n || ""}</span>
                      <span className="w-full rounded-t bg-rose-400" style={{ height: `${(m.n / top) * 85}%`, minHeight: m.n ? 3 : 0 }} />
                      <span className="text-[9px] text-slate-400 mt-0.5">{m.label}</span>
                    </div>
                  ); })}
                </div>
              </Card>
            </div>
          </div>
        )}

        {data && tab === "list" && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative"><Search size={14} className="absolute left-2 top-2 text-slate-400" /><input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Name, ID, line…" className={`${inputCls} pl-7 w-44`} /></div>
              <select value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value })} className={inputCls}><option value="">All departments</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
              <select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={inputCls}><option value="">All reasons</option>{(data.reasons || []).map((r) => <option key={r.key} value={r.key}>{r.en}</option>)}</select>
              <select value={f.province} onChange={(e) => setF({ ...f, province: e.target.value })} className={inputCls}><option value="">All provinces</option>{(data.provinces || []).map(([km, en]) => <option key={en} value={en}>{en} · {km}</option>)}</select>
              <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={inputCls}><option value="">All types</option>{(data.types || []).map((t) => <option key={t.key} value={t.key}>{t.en}</option>)}</select>
              <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className={inputCls} title="From" />
              <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className={inputCls} title="To" />
              {Object.values(f).some(Boolean) && <button onClick={() => setF({ q: "", dept: "", reason: "", province: "", type: "", from: "", to: "" })} className="text-xs text-slate-500 underline">Clear</button>}
              <span className="text-xs text-slate-400">{list.length} shown</span>
              <button onClick={exportCsv} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50"><Download size={14} /> Export CSV</button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500"><tr>
                  {["Name", "Department / line", "Title", "Joined", "Last day", "Tenure", "Type", "Reason", "Province", "Notice", "Final pay"].map((h) => <th key={h} className="text-left font-bold px-2 py-2">{h}</th>)}
                </tr></thead>
                <tbody>
                  {list.slice(0, 400).map((r) => (
                    <tr key={r.no} onClick={() => setOpen(r)} className="border-t border-slate-100 hover:bg-indigo-50/40 cursor-pointer">
                      <td className="px-2 py-1.5"><div className="font-bold text-slate-800 flex items-center gap-1">{r.confidential && <Lock size={11} className="text-rose-600" />}{r.name_en}</div><div className="text-[10px] text-slate-400">{r.name_kh} · {r.employee_no}</div></td>
                      <td className="px-2 py-1.5">{r.department}{r.line ? ` · ${r.line}` : ""}</td>
                      <td className="px-2 py-1.5 text-slate-600">{r.position}</td>
                      <td className="px-2 py-1.5 text-slate-500">{r.join_date || "—"}</td>
                      <td className="px-2 py-1.5 font-semibold">{r.last_day}</td>
                      <td className="px-2 py-1.5">{months(r.tenure_days)}</td>
                      <td className="px-2 py-1.5"><span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${r.type === "abandoned" ? "bg-amber-100 text-amber-700" : r.type === "terminated" ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{T[r.type]?.en || r.type}</span></td>
                      <td className="px-2 py-1.5">{r.confidential ? <span className="text-rose-700 font-bold flex items-center gap-1"><Lock size={11} /> Confidential</span> : reasonLabel(r.reason)}</td>
                      <td className="px-2 py-1.5">{r.province || "—"}</td>
                      <td className="px-2 py-1.5">{r.notice_given ? "Yes" : <span className="text-amber-600">No</span>}</td>
                      <td className="px-2 py-1.5">{r.final_pay?.status === "paid" ? <span className="text-emerald-600 font-bold">Paid</span> : r.final_pay?.status === "approved" ? <span className="text-indigo-600 font-bold">Approved</span> : <span className="text-slate-500">Pending</span>}{r.final_pay?.amount ? <div className="text-[10px] text-slate-400">${Number(r.final_pay.amount).toFixed(2)}</div> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!list.length && <div className="text-center text-slate-400 text-sm py-8">Nobody matches these filters.</div>}
            </div>
          </div>
        )}

        {data && tab === "dept" && (
          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-3">
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              {deptRows.map((d) => (
                <button key={d.dept} onClick={() => setDeptPick(d.dept)} className={`w-full text-left px-3 py-2 border-b border-slate-100 flex items-center gap-2 ${deptSel?.dept === d.dept ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                  <div className="flex-1 min-w-0"><div className="text-sm font-bold text-slate-800">{d.dept}</div><div className="text-[10px] text-slate-400">{d.hc} active now · rate {d.rate.toFixed(0)}%</div></div>
                  <span className="text-sm font-black text-rose-600">{d.n}</span><ChevronRight size={14} className="text-slate-300" />
                </button>
              ))}
              {!deptRows.length && <div className="text-xs text-slate-400 p-4">Nobody left in this period.</div>}
            </div>
            {deptSel && (
              <div className="space-y-3">
                {deptSel.lines.length > 0 && (
                  <Card title={`${deptSel.dept} · lines`} sub="left in period / active now">
                    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-2">
                      {deptSel.lines.map((l) => (
                        <div key={l.l} className={`rounded-lg border px-2 py-1.5 ${l.n >= 4 ? "border-amber-300 bg-amber-50" : "border-slate-200"}`}>
                          <div className="text-xs font-bold text-slate-700">{l.l}</div>
                          <div className="text-[11px]"><b className="text-rose-600">{l.n}</b> <span className="text-slate-400">/ {l.hc} now</span></div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
                <Card title={`${deptSel.dept} · people who left`} sub={`${deptSel.people.length}`}>
                  <div className="divide-y divide-slate-100">
                    {deptSel.people.sort((a, b) => (a.last_day < b.last_day ? 1 : -1)).map((r) => (
                      <button key={r.no} onClick={() => setOpen(r)} className="w-full text-left py-1.5 flex items-center gap-3 hover:bg-slate-50">
                        <span className="w-40 truncate text-xs font-bold text-slate-800 flex items-center gap-1">{r.confidential && <Lock size={11} className="text-rose-600" />}{r.name_en}</span>
                        <span className="w-20 text-[11px] text-slate-500">{r.line || "—"}</span>
                        <span className="w-24 text-[11px]">{r.last_day}</span>
                        <span className="w-20 text-[11px]">{months(r.tenure_days)}</span>
                        <span className="flex-1 text-[11px] text-slate-600 truncate">{r.confidential ? "Confidential" : reasonLabel(r.reason)}</span>
                        <span className="text-[11px] text-slate-500">{r.province}</span>
                      </button>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      {open && <Detail r={open} data={data} onClose={() => setOpen(null)} onSaved={() => { load(); setOpen(null); }} navigate={navigate} />}
      {adding && data && <AddResign data={data} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
      {showCases && (
        <div className="fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-4" onClick={() => setShowCases(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-1"><Lock size={18} className="text-rose-600" /><h3 className="font-black text-slate-800">Confidential harassment cases</h3><button onClick={() => setShowCases(false)} className="ml-auto"><X size={18} /></button></div>
            <p className="text-[11px] text-rose-700 mb-3">HR managers only. Open in the demo so everyone can see how it works.</p>
            {stats.harassment.map((r) => (
              <button key={r.no} onClick={() => { setShowCases(false); setOpen(r); }} className="w-full text-left rounded-lg border border-rose-200 bg-rose-50 p-2 mb-2">
                <div className="text-xs font-bold">{r.name_en} · {r.department}{r.line ? ` · ${r.line}` : ""} · left {r.last_day}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{r.exit_notes || r.note}</div>
              </button>
            ))}
          </div>
        </div>
      )}
      {selectedVideo && <VideoViewer videoPath={selectedVideo} onClose={() => setSelectedVideo(null)} />}
      {selectedDocument && <DocumentViewer documentUrl={selectedDocument} onClose={() => setSelectedDocument(null)} />}
    </div>
  );
}

function Detail({ r, data, onClose, onSaved, navigate }) {
  const [v, setV] = useState({ type: r.type, reason: r.reason, note: r.note || "", exit_notes: r.exit_notes || "", notice_given: !!r.notice_given, province: r.province || "", last_day: r.last_day });
  const [msg, setMsg] = useState("");
  const save = async () => {
    setMsg("Saving…");
    const d = await fetch("/api/hr-resignations", json("PATCH", { no: r.no, ...v })).then((x) => x.json()).catch(() => null);
    if (d?.ok) onSaved(); else setMsg(d?.error || "Could not save.");
  };
  const ic = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs";
  return (
    <div className="fixed inset-0 z-[300] bg-black/40 flex justify-end" onClick={onClose}>
      <div className="w-full max-w-md bg-white h-full overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-2">
          <div><div className="text-[10px] text-slate-400">{r.no} · {r.employee_no}</div><h3 className="text-lg font-black text-slate-800 flex items-center gap-1.5">{r.confidential && <Lock size={15} className="text-rose-600" />}{r.name_en}</h3><div className="text-xs text-slate-500">{r.name_kh} · {r.position} · {r.department}{r.line ? ` · ${r.line}` : ""}</div></div>
          <button onClick={onClose} className="ml-auto"><X size={18} /></button>
        </div>
        {r.confidential && <div className="mt-2 rounded-lg bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-700 flex gap-1.5"><Lock size={13} /> Confidential case — HR managers only. Keep the details off shared screens.</div>}
        <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
          <div><span className="text-slate-400">Joined</span><div className="font-semibold">{r.join_date || "—"}</div></div>
          <div><span className="text-slate-400">Tenure</span><div className="font-semibold">{months(r.tenure_days)}</div></div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <label className="text-[10px] font-bold uppercase text-slate-500">Last day<input type="date" className={ic} value={v.last_day} onChange={(e) => setV({ ...v, last_day: e.target.value })} /></label>
          <label className="text-[10px] font-bold uppercase text-slate-500">Type<select className={ic} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{data.types.map((t) => <option key={t.key} value={t.key}>{t.en} · {t.km}</option>)}</select></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Reason<select className={ic} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })}>{data.reasons.map((t) => <option key={t.key} value={t.key}>{t.en} · {t.km} · {t.zh}</option>)}</select></label>
          <label className="text-[10px] font-bold uppercase text-slate-500">Home province<select className={ic} value={v.province} onChange={(e) => setV({ ...v, province: e.target.value })}><option value="">—</option>{data.provinces.map(([km, en]) => <option key={en} value={en}>{en} · {km}</option>)}</select></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 flex items-end gap-2 pb-1.5"><input type="checkbox" checked={v.notice_given} onChange={(e) => setV({ ...v, notice_given: e.target.checked })} /> Notice given</label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Note<textarea rows={2} className={ic} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Exit interview notes<textarea rows={4} className={ic} value={v.exit_notes} onChange={(e) => setV({ ...v, exit_notes: e.target.value })} /></label>
          <div className="text-[10px] font-bold uppercase text-slate-500">Final pay<div className="text-xs normal-case font-semibold text-slate-700 py-1.5 capitalize">{r.final_pay?.status || "pending"}{r.final_pay?.amount ? ` · $${Number(r.final_pay.amount).toFixed(2)}` : ""}</div></div>
          <button onClick={() => navigate("/dashboard/resign-payment")} className="self-end mb-0.5 text-xs font-bold text-indigo-700 underline text-left">Open Resign Payment →</button>
        </div>
        <div className="flex items-center gap-2 mt-4">
          <span className="text-xs text-slate-500">{msg}</span>
          <button onClick={onClose} className="ml-auto px-3 py-1.5 rounded-lg text-sm border border-slate-200">Cancel</button>
          <button onClick={save} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-indigo-600 text-white">Save</button>
        </div>
      </div>
    </div>
  );
}

function AddResign({ data, onClose, onSaved }) {
  const [people, setPeople] = useState(null);
  const [q, setQ] = useState("");
  const [p, setP] = useState(null);
  const [v, setV] = useState({ last_day: new Date().toISOString().slice(0, 10), type: "resigned", reason: "", province: "", notice_given: true, note: "", exit_notes: "" });
  const [msg, setMsg] = useState("");
  useEffect(() => { fetch("/api/hr-resignations?people=1").then((r) => r.json()).then((d) => setPeople(d?.people || [])).catch(() => setPeople([])); }, []);
  const hits = useMemo(() => { const s = q.trim().toLowerCase(); return s ? (people || []).filter((x) => [x.name_en, x.name_kh, x.no, x.line, x.section].some((y) => String(y || "").toLowerCase().includes(s))).slice(0, 8) : []; }, [people, q]);
  const pick = (x) => { setP(x); setQ(""); setV((cur) => ({ ...cur, province: x.province || cur.province })); };
  const save = async () => {
    if (!p) return setMsg("Pick the person who left.");
    if (!v.reason) return setMsg("Pick a reason.");
    setMsg("Saving…");
    const d = await fetch("/api/hr-resignations", json("POST", { employee_no: p.no, ...v })).then((x) => x.json()).catch(() => null);
    if (d?.ok) onSaved(); else setMsg(d?.error || "Could not save.");
  };
  const ic = "w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs";
  return (
    <div className="fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-xl p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-3"><h3 className="font-black text-slate-800">Add resignation</h3><button onClick={onClose} className="ml-auto"><X size={18} /></button></div>
        {p ? (
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex items-center gap-2 mb-3">
            <div><div className="text-sm font-bold">{p.name_en} <span className="text-slate-400 font-normal">{p.name_kh}</span></div><div className="text-[11px] text-slate-500">{p.no} · {p.section}{p.line ? ` · ${p.line}` : ""} · {p.position} · joined {p.hire_date || "—"}</div></div>
            <button onClick={() => setP(null)} className="ml-auto text-xs text-slate-500 underline">Change</button>
          </div>
        ) : (
          <div className="relative mb-3">
            <Search size={14} className="absolute left-2 top-2 text-slate-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={people ? "Find the person — name, ID, line…" : "Loading staff…"} className={`${ic} pl-7`} />
            {hits.length > 0 && (
              <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {hits.map((x) => <button key={x.no} onClick={() => pick(x)} className="w-full text-left px-3 py-1.5 hover:bg-indigo-50 text-xs"><b>{x.name_en}</b> <span className="text-slate-400">{x.name_kh} · {x.no} · {x.section}{x.line ? ` · ${x.line}` : ""}</span></button>)}
              </div>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[10px] font-bold uppercase text-slate-500">Last day<input type="date" className={ic} value={v.last_day} onChange={(e) => setV({ ...v, last_day: e.target.value })} /></label>
          <label className="text-[10px] font-bold uppercase text-slate-500">Type<select className={ic} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value, notice_given: e.target.value === "abandoned" ? false : v.notice_given, reason: e.target.value === "abandoned" && !v.reason ? "abandoned" : v.reason })}>{data.types.map((t) => <option key={t.key} value={t.key}>{t.en} · {t.km}</option>)}</select></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Reason<select className={ic} value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })}><option value="">Pick a reason</option>{data.reasons.map((t) => <option key={t.key} value={t.key}>{t.en} · {t.km} · {t.zh}</option>)}</select></label>
          {v.reason === "harassment" && <div className="col-span-2 rounded-lg bg-rose-50 border border-rose-200 p-2 text-[11px] text-rose-700 flex gap-1.5"><Lock size={13} /> This will be a confidential case — only HR managers see the details.</div>}
          <label className="text-[10px] font-bold uppercase text-slate-500">Home province<select className={ic} value={v.province} onChange={(e) => setV({ ...v, province: e.target.value })}><option value="">—</option>{data.provinces.map(([km, en]) => <option key={en} value={en}>{en} · {km}</option>)}</select></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 flex items-end gap-2 pb-1.5"><input type="checkbox" checked={v.notice_given} onChange={(e) => setV({ ...v, notice_given: e.target.checked })} /> Notice given</label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Note<input className={ic} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></label>
          <label className="text-[10px] font-bold uppercase text-slate-500 col-span-2">Exit interview notes<textarea rows={3} className={ic} value={v.exit_notes} onChange={(e) => setV({ ...v, exit_notes: e.target.value })} /></label>
        </div>
        <div className="flex items-center gap-2 mt-3">
          <span className="text-xs text-slate-500">{msg}</span>
          <span className="text-[10px] text-slate-400 ml-auto mr-2 flex items-center gap-1"><MapPin size={11} /> Saving marks them resigned in the workforce, contract and onboarding.</span>
          <button onClick={save} className="px-3 py-1.5 rounded-lg text-sm font-bold bg-rose-600 text-white">Save</button>
        </div>
      </div>
    </div>
  );
}
