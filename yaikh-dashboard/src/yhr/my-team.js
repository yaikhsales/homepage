/* YHR → My Team (Gamini 2026-12-16): the signed-in user's OWN team as an org chart —
 * for an HR user that is the HR team (HR Manager → HR Supervisor → officers, payroll,
 * compliance, recruiter). Each card: initials, name, title, today's status and
 * Payslip · Profile · Leave. A team leave calendar on top shows who is off each day.
 * Demo has no login, so "Viewing as" picks the team (HR by default, or any department /
 * sewing line). People = the demo workforce (/api/workforce-master, fake names only).
 * Leave = /api/hr-leave (Leave app): approved + pending requests for the month; Sundays and
 * public holidays are not leave days. The Leave button opens the Leave app on that person.
 * The 1,032-person simulated directory stays one click away.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Receipt, UserRound, CalendarX2, X, ExternalLink } from "lucide-react";
import { PayslipViewer } from "./payslip-viewer";

const COMPANY = "TEST FACTORY CO LTD";
const HR_KEY = "team:HR";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = () => new Date().toISOString().slice(0, 10);
const titleCase = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const initials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const COLORS = ["bg-indigo-500", "bg-emerald-500", "bg-sky-500", "bg-rose-500", "bg-amber-500", "bg-violet-500", "bg-teal-500", "bg-fuchsia-500"];
const colorOf = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const titleOf = (p) => (p.position && p.position !== "undefined" ? p.position : titleCase(p.skill_grade && p.skill_grade !== "undefined" ? p.skill_grade : "Staff"));

const isHr = (p) => p.section === "HR" || p.team === "HR" || /\b(HR|Payroll|Recruit)/i.test(p.position || "") || p.position === "Compliance Officer";
const teamKey = (p) => (p.section === "Sewing" && p.line ? `Sewing · ${p.line}` : p.section || "Other");
function rank(p) {
  const s = `${p.position || ""} ${p.skill_grade || ""}`;
  if (/general manager/i.test(s)) return 0;
  if (/manager/i.test(s)) return 1;
  if (/supervisor/i.test(s)) return 2;
  if (/leader|line_leader|team lead/i.test(s)) return 3;
  return 4;
}
const LEVEL = ["Executive", "Manager", "Supervisor", "Leader", "Team"];

function normLeave(x) {
  const emp = x.employee_no || x.emp_no || x.no;
  const from = String(x.from || x.start_date || x.start || x.date || "").slice(0, 10);
  const to = String(x.to || x.end_date || x.end || from).slice(0, 10);
  const status = String(x.status || "approved").toLowerCase();
  if (!emp || !from || /reject|cancel/.test(status)) return null;
  return { emp, from, to, type: titleCase(x.type || x.leave_type || "Leave"), status, pending: /pending/.test(status), half: x.half_day || null, days: x.days, absent: /absent|awol/i.test(x.type || x.leave_type || "") };
}

export default function MyTeam({ onBack }) {
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [err, setErr] = useState(false);
  const [team, setTeam] = useState(HR_KEY);
  const [leave, setLeave] = useState({ state: "loading", items: [], holidays: [] });
  const [pop, setPop] = useState(null); // { kind, person }
  const ym = today().slice(0, 7);
  const days = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();

  useEffect(() => {
    fetch("/api/workforce-master?status=active")
      .then((r) => r.json())
      .then((j) => { if (!j?.ok) throw new Error(); setPeople((j.items || []).filter((p) => p.status === "active" || p.status === "leave")); })
      .catch(() => setErr(true));
    fetch(`/api/hr-leave?from=${ym}-01&to=${ym}-${String(days).padStart(2, "0")}&status=approved,pending_supervisor,pending_hr`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => setLeave({ state: j?.ok === false ? "missing" : "ok", items: (j.items || []).map(normLeave).filter(Boolean), holidays: (j.holidays || []).map((h) => h.date) }))
      .catch(() => setLeave({ state: "missing", items: [], holidays: [] }));
  }, [ym, days]);

  const teams = useMemo(() => {
    const m = new Map();
    people.forEach((p) => { const k = teamKey(p); m.set(k, (m.get(k) || 0) + 1); });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  }, [people]);
  const members = useMemo(() => {
    const list = team === HR_KEY ? people.filter(isHr) : people.filter((p) => teamKey(p) === team);
    return list.sort((a, b) => rank(a) - rank(b) || String(a.name_en).localeCompare(String(b.name_en)));
  }, [people, team]);
  const levels = useMemo(() => {
    const out = [];
    members.forEach((p) => { const r = rank(p); (out[r] ||= []).push(p); });
    return out.map((list, r) => list && { r, list }).filter(Boolean);
  }, [members]);
  const head = members[0];

  const leaveOf = (no) => leave.items.filter((l) => l.emp === no);
  const offDay = (d) => new Date(`${d}T00:00:00`).getDay() === 0 || leave.holidays.includes(d);
  const leaveOn = (p, d) => (offDay(d) ? null : leaveOf(p.no).find((l) => l.from <= d && d <= l.to));
  const statusOn = (p, d) => {
    const hit = leaveOn(p, d);
    if (hit) return hit.absent ? "absent" : "leave";
    if (d === today() && p.status === "leave") return "leave";
    return "present";
  };
  const CHIP = { present: "bg-emerald-50 text-emerald-700 border-emerald-200", leave: "bg-amber-50 text-amber-700 border-amber-200", absent: "bg-rose-50 text-rose-700 border-rose-200" };
  const LABEL = { present: "Present", leave: "On leave", absent: "Absent" };
  const counts = members.reduce((c, p) => { const s = statusOn(p, today()); c[s] = (c[s] || 0) + 1; return c; }, {});
  const handleBack = () => (onBack ? onBack() : navigate(-1));
  const btn = "flex-1 flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[11px] font-bold border";

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-[50] font-sans text-slate-900 overflow-hidden">
      <div className="px-6 lg:px-8 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3 bg-white shrink-0">
        <button onClick={handleBack} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 border border-slate-100 shadow-sm"><ArrowLeft size={20} /></button>
        <div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight uppercase">My Team</h2>
          <div className="text-xs text-slate-400">ក្រុមរបស់ខ្ញុំ · {COMPANY}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Viewing as</span>
          <select value={team} onChange={(e) => setTeam(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-700" title="Demo: pick whose team to see">
            <option value={HR_KEY}>HR team (HR user)</option>
            {teams.map(([k, n]) => <option key={k} value={k}>{k} ({n})</option>)}
          </select>
          <button onClick={() => navigate("/dashboard/hr/employees")} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50" title="Simulated 1,032-person directory and org chart"><ExternalLink size={13} /> Full directory</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 px-4 lg:px-6 py-3">
        {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Could not load the team. Reload to try again.</div>}
        {!err && !people.length && <div className="text-center text-slate-400 text-sm py-10">Loading…</div>}
        {!!members.length && (
          <>
            {/* KPIs */}
            <div className="flex flex-wrap items-center gap-2 mb-3 text-sm">
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2"><span className="text-slate-500">Team</span> <b>{members.length}</b></div>
              {["present", "leave", "absent"].map((s) => <div key={s} className={`rounded-xl border px-3 py-2 ${CHIP[s]}`}>{LABEL[s]} today <b>{counts[s] || 0}</b></div>)}
              {head && <div className="text-xs text-slate-500 ml-1">Viewing as <b className="text-slate-700">{head.name_en}</b> · {titleOf(head)}</div>}
            </div>

            {/* Team leave calendar */}
            <div className="rounded-xl border border-slate-200 bg-white mb-4 overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap items-center gap-2">
                <div className="font-bold text-sm">ប្រតិទិនច្បាប់ក្រុម · Team leave calendar — {MONTHS[Number(ym.slice(5, 7)) - 1]} {ym.slice(0, 4)}</div>
                <span className="ml-auto flex items-center gap-2 text-[11px] text-slate-500"><i className="inline-block w-3 h-3 rounded bg-amber-300" /> on leave <i className="inline-block w-3 h-3 rounded bg-rose-400" /> absent <i className="inline-block w-3 h-3 rounded bg-amber-100 border border-amber-300" /> pending <i className="inline-block w-3 h-3 rounded bg-slate-100 border border-slate-200" /> Sunday / holiday</span>
              </div>
              {leave.state === "missing" && <div className="px-3 py-1.5 text-[12px] bg-amber-50 text-amber-800 border-b border-amber-100">Leave data could not be loaded — everyone shows present.</div>}
              <div className="overflow-x-auto">
                <table className="text-[11px] border-collapse">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-white text-left px-2 py-1 font-semibold text-slate-500 min-w-[150px]">Name</th>
                      {Array.from({ length: days }, (_, i) => {
                        const d = `${ym}-${String(i + 1).padStart(2, "0")}`;
                        const sun = offDay(d);
                        return <th key={d} className={`w-6 text-center font-semibold ${d === today() ? "text-indigo-700" : sun ? "text-slate-300" : "text-slate-500"}`}>{i + 1}</th>;
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((p) => (
                      <tr key={p.no} className="border-t border-slate-50">
                        <td className="sticky left-0 bg-white px-2 py-0.5 whitespace-nowrap font-semibold text-slate-700">{p.name_en}</td>
                        {Array.from({ length: days }, (_, i) => {
                          const d = `${ym}-${String(i + 1).padStart(2, "0")}`;
                          const hit = leaveOn(p, d);
                          const cls = hit ? (hit.absent ? "bg-rose-400" : hit.pending ? "bg-amber-100 border border-amber-300" : "bg-amber-300") : offDay(d) ? "bg-slate-100" : "";
                          return <td key={d} className={`p-0 ${d === today() ? "ring-1 ring-inset ring-indigo-300" : ""}`}><div className={`w-6 h-5 ${cls}`} title={hit ? `${p.name_en}: ${hit.type}${hit.half ? ` (${hit.half})` : ""} ${hit.from}${hit.to !== hit.from ? ` → ${hit.to}` : ""} · ${hit.status.replace(/_/g, " ")}` : undefined} /></td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Org chart */}
            <div className="flex flex-col items-center gap-0">
              {levels.map(({ r, list }, li) => (
                <React.Fragment key={r}>
                  {li > 0 && <div className="w-px h-5 bg-slate-300" />}
                  <div className="w-full">
                    <div className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">{LEVEL[r]}</div>
                    <div className="flex flex-wrap justify-center gap-3">
                      {list.map((p) => {
                        const s = statusOn(p, today());
                        return (
                          <div key={p.no} className="w-[200px] rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
                            <div className="flex items-center gap-2">
                              <div className={`w-10 h-10 shrink-0 rounded-full ${colorOf(p.no)} text-white flex items-center justify-center font-black text-sm`}>{initials(p.name_en)}</div>
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-slate-800 truncate">{p.name_en}</div>
                                <div className="text-[11px] text-slate-500 truncate">{p.name_kh && p.name_kh !== p.name_en ? p.name_kh : p.no}</div>
                              </div>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between gap-1">
                              <div className="text-[11px] font-semibold text-slate-600 truncate">{titleOf(p)}</div>
                              <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-bold ${CHIP[s]}`}>{LABEL[s]}</span>
                            </div>
                            <div className="mt-2 flex gap-1">
                              <button onClick={() => setPop({ kind: "payslip", person: p })} className={`${btn} border-indigo-200 text-indigo-700 hover:bg-indigo-50`}><Receipt size={12} /> Payslip</button>
                              <button onClick={() => setPop({ kind: "profile", person: p })} className={`${btn} border-slate-200 text-slate-600 hover:bg-slate-50`}><UserRound size={12} /> Profile</button>
                              <button onClick={() => navigate(`/dashboard/hr-leave?emp=${encodeURIComponent(p.no)}&tab=me`)} className={`${btn} border-amber-200 text-amber-700 hover:bg-amber-50`}><CalendarX2 size={12} /> Leave</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </div>
            <div className="mt-4 text-[11px] text-slate-400 text-center">Demo people (fake names). On the real system My Team is the signed-in user's own team.</div>
          </>
        )}
      </div>

      {pop && (
        <div className="yai-pa-popup fixed inset-0 z-[300] bg-black/40 flex items-center justify-center p-3" onClick={() => setPop(null)}>
          <div className={`bg-white rounded-2xl w-full ${pop.kind === "payslip" ? "max-w-[860px] max-h-[94vh]" : "max-w-md"} flex flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
              <div className="font-black uppercase tracking-tight">{pop.kind === "payslip" ? "Payslip" : pop.kind === "profile" ? "Profile" : "Leave"}</div>
              <div className="text-xs text-slate-400 truncate">{pop.person.name_en} · {pop.person.no}</div>
              <button onClick={() => setPop(null)} className="ml-auto p-1 text-slate-400 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
            </div>
            {pop.kind === "payslip" && <PayslipViewer key={pop.person.no} person={pop.person} />}
            {pop.kind === "profile" && (
              <div className="p-4 grid grid-cols-2 gap-3 text-sm">
                {[["ឈ្មោះ", "Name", pop.person.name_en], ["ឈ្មោះខ្មែរ", "Khmer name", pop.person.name_kh], ["អត្តលេខ", "Employee ID", pop.person.no], ["មុខតំណែង", "Position", titleOf(pop.person)],
                  ["ផ្នែក", "Department", pop.person.section], ["ខ្សែ", "Line", pop.person.line], ["ថ្ងៃចូលធ្វើការ", "Start date", pop.person.hire_date], ["ភេទ", "Sex", pop.person.sex],
                  ["សញ្ជាតិ", "Nationality", pop.person.nationality], ["ប.ស.ស", "NSSF no.", pop.person.nssf_no], ["កិច្ចសន្យា", "Contract", pop.person.contract_type && pop.person.contract_type !== "undefined" ? titleCase(pop.person.contract_type) : ""]].map(([km, en, v]) => (
                  <div key={en}><div className="text-[11px] text-slate-500 leading-tight">{km}</div><div className="text-[12px] text-slate-600">{en}</div><div className="font-bold text-slate-800">{v || "—"}</div></div>
                ))}
              </div>
            )}
            {pop.kind === "leave" && (
              <div className="p-4 text-sm">
                {leave.state === "missing" ? <div className="text-slate-500">The Leave app (hr_leave) is being built. {pop.person.name_en}'s leave balance and requests will show here once it is live.</div>
                  : leaveOf(pop.person.no).length === 0 ? <div className="text-slate-500">No leave this month.</div>
                  : leaveOf(pop.person.no).map((l, i) => <div key={i} className="flex justify-between border-b border-slate-100 py-1.5"><span className="font-semibold">{l.type}</span><span className="text-slate-600">{l.from}{l.to !== l.from ? ` → ${l.to}` : ""} · {l.status.replace(/_/g, " ")}</span></div>)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
