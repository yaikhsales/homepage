// YTM guided Repair Demo (Gamini 2026-12-24): the whole machine-repair life cycle in five scenes, factory on the left
// and the phone app on the right — 1 Scan Report · 2 Scan Repair · 3 Repair (timer) · 4 Scan Completed + confirmation ·
// 5 Management report. Every step writes a real ticket into this visitor's own YTM demo data (marked DEMO), so the
// Repair Ticket List and dashboards update; Reset Demo takes out only what the demo added. No real message is sent.
// The demo clock is sped up: the ticket's times are set inside the last half hour so every duration is real and
// none is in the future.
// On the live repair layout the demo runs docked beside the board (dock): the same steps, and onLive tells the board
// which machine and ticket to follow and the demo clock, so its colour, counters and timer move with the story.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ScanLine, Bell, Wrench, ShieldCheck, ClipboardList, BarChart3 } from "lucide-react";
import { useYtm, getYtm, reportProblem, acceptRepair, completeRepair, confirmRepair, resetDemoRecords, probText, solsOf } from "../ytmStore";
import { SUB, MECHANICS, REPORTERS, BUILDING, SOLUTIONS } from "../ytmSeed";
import { Mono } from "../ytmUi";
import { ProblemPicker, MachineFacts, RepairForm, Timeline, StatusChip, checkRepairForm, newRepairForm, waitMin, repairMin, totalMin } from "../ytmRepair";
import { Stage, SewingStation, Person, Desk, Phone, Subtitle, Controls, DemoShell, usePlayer, useSubLang, fmtClock, mm } from "./demoKit";

const MIN = 60000;
const OPERATOR = REPORTERS[1]; const MECH = MECHANICS[4]; const SUP = MECHANICS[0];
const SCENES = ["Scan Report", "Scan Repair", "Repair", "Scan Completed", "Management report"];
const T = { report: 0, accept: 6, done: 23, close: 26 }; // demo-clock minutes after the report
const DEF_PROBS = ["SM2", "SM3"]; const DEF_REMARK = "Skipping on the side seam, thread keeps breaking";
const DEF_SOLS = [SOLUTIONS[5], SOLUTIONS[0]];

const STEPS = [
  { scene: 0, role: "Reporter", ms: 6500, view: "home", t: -1, say: { en: "Building A, Line A-03. Operator Sreypov is sewing when her machine starts skipping stitches.", km: "អគារ A ខ្សែ A-03។ ប្រតិបត្តិករ ស្រីពៅ កំពុងដេរ ស្រាប់តែម៉ាស៊ីនរបស់នាងលោតអំបោះ។", zh: "A栋 A-03线。操作员 Sreypov 正在车缝，机器开始跳线。" } },
  { scene: 0, role: "Reporter", ms: 6500, view: "scan", t: -1, say: { en: "She opens YTM on her phone and scans the QR sticker on the machine. The machine details fill in by themselves.", km: "នាងបើក YTM នៅលើទូរស័ព្ទ ហើយស្កេន QR នៅលើម៉ាស៊ីន។ ព័ត៌មានម៉ាស៊ីនបង្ហាញឡើងដោយស្វ័យប្រវត្តិ។", zh: "她在手机上打开 YTM，扫描机器上的二维码，机器信息自动显示。" } },
  { scene: 0, role: "Reporter", ms: 7000, view: "problems", t: -1, say: { en: "She ticks what is wrong — skipped stitch and thread breaking — and adds a short remark.", km: "នាងគូសបញ្ហា — លោតអំបោះ និងដាច់អំបោះ — ហើយសរសេរកំណត់សម្គាល់ខ្លីមួយ។", zh: "她勾选问题——跳线和断线——并写下简短备注。" } },
  { scene: 0, role: "Reporter", ms: 7000, view: "reported", t: 0, say: { en: "Submitted. YTM opens a repair ticket, the machine turns Waiting Repair (red) and the line mechanics are notified.", km: "បានបញ្ជូន។ YTM បង្កើតសំបុត្រជួសជុល ម៉ាស៊ីនប្តូរទៅ រង់ចាំជួសជុល (ក្រហម) ហើយជាងជួសជុលទទួលបានដំណឹង។", zh: "已提交。YTM 生成维修工单，机器变为待维修（红色），并通知本线机修。" } },
  { scene: 1, role: "Mechanic", ms: 6500, view: "notify", t: 1, say: { en: "In the mechanic room, Piseth's phone buzzes: a new Waiting Repair ticket on Line A-03. The waiting time is already counting.", km: "នៅបន្ទប់ជាង ទូរស័ព្ទរបស់ ពិសិដ្ឋ រោទ៍៖ មានសំបុត្ររង់ចាំជួសជុលថ្មីនៅខ្សែ A-03។ ពេលរង់ចាំកំពុងរាប់។", zh: "在机修房，Piseth 的手机响起：A-03 线有新的待维修工单，等待时间已经开始计算。" } },
  { scene: 1, role: "Mechanic", ms: 6000, view: "ticket", t: 4, say: { en: "He walks to the line. The operator waits beside her machine.", km: "គាត់ដើរទៅខ្សែដេរ។ ប្រតិបត្តិកររង់ចាំនៅក្បែរម៉ាស៊ីន។", zh: "他走到生产线，操作员在机器旁等待。" } },
  { scene: 1, role: "Mechanic", ms: 6500, view: "accept", t: 6, say: { en: "He scans the same QR, checks the problem and taps Accept & Start Repair. The waiting time stops and the repair timer starts.", km: "គាត់ស្កេន QR ដដែល ពិនិត្យបញ្ហា ហើយចុច ទទួល និងចាប់ផ្តើមជួសជុល។ ពេលរង់ចាំឈប់ ហើយម៉ោងជួសជុលចាប់ផ្តើម។", zh: "他扫描同一个二维码，查看问题，点击“接受并开始维修”。等待计时停止，维修计时开始。" } },
  { scene: 2, role: "Mechanic", ms: 8000, view: "repairing", t: 6, say: { en: "Repairing (yellow). He re-threads, sets the tension and adjusts the machine — the timer shows how long it is down.", km: "កំពុងជួសជុល (ពណ៌លឿង)។ គាត់ដាក់អំបោះឡើងវិញ កែតឹងអំបោះ និងកែតម្រូវម៉ាស៊ីន — ម៉ោងបង្ហាញរយៈពេលម៉ាស៊ីនឈប់។", zh: "维修中（黄色）。他重新穿线、调整线张力并校正机器——计时器显示停机时长。" } },
  { scene: 3, role: "Mechanic", ms: 7500, view: "complete", t: 23, say: { en: "Fixed. He scans again and fills in the completion form: solutions, efficiency, and the machine, oil and motor condition.", km: "ជួសជុលរួច។ គាត់ស្កេនម្តងទៀត ហើយបំពេញទម្រង់បញ្ចប់៖ ដំណោះស្រាយ ប្រសិទ្ធភាព និងស្ថានភាពម៉ាស៊ីន ប្រេង និងម៉ូទ័រ។", zh: "修好了。他再次扫码，填写完工表：解决方法、效率，以及机器、油和马达状况。" } },
  { scene: 3, role: "Supervisor", ms: 7000, view: "confirm", t: 23, say: { en: "The operator test-sews and the supervisor confirms the repair on the phone. The machine is running again (green).", km: "ប្រតិបត្តិករដេរសាកល្បង ហើយអ្នកគ្រប់គ្រងបញ្ជាក់ការជួសជុលនៅលើទូរស័ព្ទ។ ម៉ាស៊ីនត្រឡប់មកធម្មតាវិញ (បៃតង)។", zh: "操作员试车缝，主管在手机上确认维修。机器恢复正常（绿色）。" } },
  { scene: 4, role: "Supervisor", ms: 9000, view: "report", t: 26, say: { en: "Ticket closed. Management sees it at once: the new ticket in the Repair Ticket List with waiting, repair and total time, and the dashboard updated.", km: "សំបុត្រត្រូវបានបិទ។ ថ្នាក់គ្រប់គ្រងឃើញភ្លាមៗ៖ សំបុត្រថ្មីក្នុងបញ្ជីសំបុត្រជួសជុល ជាមួយពេលរង់ចាំ ពេលជួសជុល និងពេលសរុប ហើយផ្ទាំងគ្រប់គ្រងបានធ្វើបច្ចុប្បន្នភាព។", zh: "工单已关闭。管理层立即看到：新工单出现在维修工单列表中，显示等待、维修和总时长，仪表板同步更新。" } },
];

/** A sewing machine on Line A in use, with no open ticket — the demo's machine. */
function pickMachine(s) {
  const free = (m) => SUB[m.sub].powered && m.type === "SG" && m.usage === "In Used" && !s.repairs.some((r) => !r.demo && r.machine === m.no && r.status !== "Completed");
  return s.machines.find((m) => free(m) && m.building === "A" && m.sub === "SGLS-1N") || s.machines.find((m) => free(m) && m.building === "A") || s.machines.find(free);
}
/** 0→1 over ms while active (for the repair timer and the scan animation). */
function useProgress(active, ms) {
  const [v, setV] = useState(0);
  useEffect(() => { if (!active) { setV(0); return undefined; } let raf; const t0 = performance.now(); const tick = (t) => { const x = Math.min(1, (t - t0) / ms); setV(x); if (x < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [active, ms]);
  return v;
}

/** The story says "Line A-03"; name the line the demo machine really stands on, as the board shows it. */
const onLine = (say, line) => { const n = String(line).replace(/^Line /, ""); return { en: say.en.replace(/Line A-03/g, line), km: say.km.replace(/A-03/g, n), zh: say.zh.replace(/A-03/g, n) }; };

export default function RepairDemo({ onClose, dock = false, onLive }) {
  const s = useYtm(); const nav = useNavigate(); const [lang, setLang] = useSubLang();
  const [m, setM] = useState(() => pickMachine(getYtm()));
  useEffect(() => { resetDemoRecords("repair"); }, []); // start clean: only earlier demo tickets go
  const [probs, setProbs] = useState([]); const [remark, setRemark] = useState(""); const [mech, setMech] = useState(MECH.id);
  const [f, setF] = useState(() => newRepairForm(m)); const [err, setErr] = useState(""); const [role, setRole] = useState(null);
  const tid = useRef(null); const S = useRef(0); const touched = useRef({});
  const tk = tid.current && s.repairs.find((r) => r.id === tid.current);
  const live = m && s.machines.find((x) => x.no === m.no);

  const apply = (j) => {
    if (!m) return;
    if (j === 3) { S.current = Date.now() - 27 * MIN; const r = reportProblem(m.no, probsRef.current.length ? probsRef.current : DEF_PROBS, OPERATOR.name, remarkRef.current || DEF_REMARK, { demo: true, at: S.current }); if (r && r !== "open") tid.current = r.id; }
    if (!tid.current) return;
    if (j === 7) acceptRepair(tid.current, mechRef.current, { at: S.current + T.accept * MIN });
    if (j === 9) { const ff = checkRepairForm(fRef.current) ? { ...newRepairForm(m), solutions: DEF_SOLS } : fRef.current; completeRepair(tid.current, { ...ff, solutions: ff.solutions.filter((x) => x !== "Waiting Spare Part") }, { at: S.current + T.done * MIN }); }
    if (j === 10) confirmRepair(tid.current, SUP.name, { at: S.current + T.close * MIN });
  };
  const probsRef = useRef(probs); probsRef.current = probs; const remarkRef = useRef(remark); remarkRef.current = remark; const mechRef = useRef(mech); mechRef.current = mech; const fRef = useRef(f); fRef.current = f;
  const p = usePlayer(STEPS, apply); const st = STEPS[p.i];
  useEffect(() => { setRole(null); }, [p.i]);

  // the forms fill themselves (one tick at a time) unless the visitor already changed them
  useEffect(() => {
    const ts = [];
    if (st.view === "problems" && !touched.current.p && !probs.length) { ts.push(setTimeout(() => setProbs(["SM2"]), 900), setTimeout(() => setProbs(DEF_PROBS), 1900), setTimeout(() => setRemark(DEF_REMARK), 3000)); }
    if (st.view === "complete" && !touched.current.f && !f.solutions.length) { ts.push(setTimeout(() => setF((x) => ({ ...x, solutions: [DEF_SOLS[0]] })), 900), setTimeout(() => setF((x) => ({ ...x, solutions: DEF_SOLS, remark: "Re-threaded, tension and hook timing set" })), 2000)); }
    return () => ts.forEach(clearTimeout);
  }, [p.i]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { resetDemoRecords("repair"); tid.current = null; touched.current = {}; const mm2 = pickMachine(getYtm()); setM(mm2); setProbs([]); setRemark(""); setF(newRepairForm(mm2)); setErr(""); p.restart(); };
  const close = () => onClose(tid.current);
  const timer = useProgress(st.view === "repairing", (st.ms || 8000) - 800);
  const scanP = useProgress(st.view === "scan" || st.view === "accept", 1600);
  // the board beside a docked demo: machine, ticket and the demo's own time (it runs on while the mechanic works)
  const nowDemo = S.current ? S.current + (st.view === "repairing" ? T.accept + timer * (T.done - T.accept) : Math.max(0, st.t)) * MIN : 0;
  const no = m ? m.no : null; const nowSec = S.current + Math.floor((nowDemo - S.current) / 1000) * 1000; // whole demo seconds since the report
  useEffect(() => { if (onLive) onLive({ no, ticket: tid.current, now: nowSec }); }, [no, nowSec, p.i]); // eslint-disable-line react-hooks/exhaustive-deps
  // leaving in the middle must not leave a made-up breakdown on the live board
  useEffect(() => () => { if (dock && tid.current && getYtm().repairs.some((r) => r.id === tid.current && r.status !== "Completed")) resetDemoRecords("repair"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const clock = st.t >= 0 && S.current ? fmtClock(S.current + st.t * MIN) + " (demo clock)" : "";

  if (!m) return <DemoShell dock={dock} title="Repair Demo" tag="DEMO" onClose={close} scene={<div className="p-6 text-slate-700">No free machine for the demo — press Reset Demo.</div>} phone={null} subtitle={null} lang={lang} setLang={setLang} controls={<Controls p={p} steps={STEPS} scenes={SCENES} onReset={reset} onClose={close} />} />;

  // ---------- the factory ----------
  const light = !tk ? (st.scene === 0 && p.i < 3 ? "green" : "red") : tk.status === "Waiting Repair" ? "red" : tk.status === "Repairing" ? "amber" : "green";
  const sign = `BUILDING ${m.building} · ${m.line.toUpperCase()}`;
  const stage = (() => {
    const station = (extra) => <SewingStation x={300} y={400} light={light} running={p.i === 0 || st.view === "confirm"} label={m.no} scanning={(st.view === "scan" || st.view === "accept") && scanP < 1} {...extra} />;
    const mechX = st.view === "notify" ? 690 : st.view === "ticket" ? 470 : 420;
    if (st.scene === 4) return <Stage place="office" caption="Scene 5 · Management report">
      <Desk x={560} y={400} screen={<MiniDash tk={tk} />} />
      <Person kind="supervisor" pose="point" x={400} y={402} s={1.15} />
    </Stage>;
    return <Stage place={st.scene === 1 ? "mroom" : "floor"} view={st.scene === 1 ? "60 100 740 416" : "60 130 600 338"} sign={sign} caption={"Scene " + (st.scene + 1) + " · " + SCENES[st.scene]}>
      {station()}
      {/* operator: sits and sews, stands to scan, waits, test-sews */}
      {p.i === 0 || st.view === "confirm" ? <Person kind="operator" pose="sit" x={205} y={402} s={1.05} />
        : st.view === "scan" || st.view === "problems" || st.view === "reported" ? <Person kind="operator" pose="scan" x={232} y={402} s={1.05} phone />
          : <Person kind="operator" pose="stand" x={160} y={404} s={1.05} />}
      {/* mechanic */}
      {st.scene >= 1 && st.scene <= 3 && <g style={{ transform: `translate(${st.view === "repairing" ? 395 : st.view === "confirm" ? 470 : mechX}px, 0px)`, transition: "transform 4.2s linear" }}>
        <Person kind="mechanic" flip pose={st.view === "ticket" ? "walk" : st.view === "repairing" ? "work" : st.view === "notify" ? "scan" : st.view === "accept" || st.view === "complete" ? "scan" : "stand"} x={0} y={402} s={1.08} phone={st.view !== "repairing"} tool={st.view === "repairing" ? "screwdriver" : null} />
        {st.view === "notify" && <g transform="translate(-14 -298)"><circle r="11" fill="#ef4444" style={{ animation: "ytd-pulse .6s ease-in-out infinite" }} /><text y="4" fontSize="12" fill="#fff" textAnchor="middle" fontWeight="800">!</text></g>}
      </g>}
      {/* supervisor arrives to confirm */}
      {st.view === "confirm" && <Person kind="supervisor" flip pose="tablet" x={560} y={402} s={1.08} tool="tablet" />}
      {st.view === "repairing" && <g><rect x="440" y="150" width="200" height="74" rx="12" fill="#0f172ae6" /><text x="540" y="176" fontSize="12" fill="#fcd34d" textAnchor="middle" fontWeight="700">REPAIRING · {m.no}</text><text x="540" y="210" fontSize="30" fill="#fff" textAnchor="middle" fontWeight="800" fontFamily="monospace">{mm(timer * (T.done - T.accept) * MIN)}</text></g>}
      {st.view === "reported" && <g><rect x="410" y="160" width="230" height="56" rx="12" fill="#b91c1ce6" /><text x="525" y="184" fontSize="13" fill="#fff" textAnchor="middle" fontWeight="800">WAITING REPAIR</text><text x="525" y="204" fontSize="11" fill="#fee2e2" textAnchor="middle">{tk ? tk.id : ""} · mechanics notified</text></g>}
    </Stage>;
  })();

  // ---------- the phone ----------
  const myRole = role || st.role;
  const banner = st.view === "notify" && myRole === "Mechanic" ? <span className="flex items-start gap-2"><Bell size={16} className="text-amber-300 shrink-0" /><span><b>Waiting Repair — {m.no}</b><br />{tk ? probText(tk) : ""} · {m.line} {m.station}<br /><span className="text-slate-400 text-[10.5px]">Demo notification — nothing is sent</span></span></span> : null;
  const phone = <Phone fill={dock} role={myRole} notice={banner}><div key={p.i + myRole} className="ytd-in space-y-2">{role && role !== st.role ? <RoleView role={role} tk={tk} m={live || m} /> : stepView(st.view)}</div></Phone>;

  function stepView(v) {
    const box = "rounded-xl bg-white border border-slate-200 p-3";
    if (v === "home") return <div className="grid grid-cols-2 gap-2">{[["Report Broken Machine", "red", true], ["Scan Repair", "slate"], ["Scan Maintenance", "slate"], ["My Tickets", "slate"]].map(([t, c, hot]) => <div key={t} className={"rounded-xl border p-3 text-center font-semibold " + (hot ? "border-red-300 bg-red-50 text-red-700 ring-2 ring-red-300 animate-pulse" : "bg-white border-slate-200 text-slate-700")}><ScanLine className="mx-auto mb-1" size={22} />{t}</div>)}<div className="col-span-2 text-[11.5px] text-slate-500 mt-1">Signed in as {OPERATOR.name} · {m.line}</div></div>;
    if (v === "scan") return <>{scanP < 1 ? <div className="relative mx-auto h-56 w-56 rounded-xl bg-slate-800 overflow-hidden"><div className="absolute inset-6 border-2 border-cyan-300 rounded-lg" /><div className="absolute left-6 right-6 h-0.5 bg-cyan-300 shadow-[0_0_8px_#22d3ee]" style={{ top: 24 + scanP * 176 }} /><div className="absolute bottom-2 w-full text-center text-[11px] text-cyan-100">Point at the QR on the machine…</div></div>
      : <div className={box}><div className="flex items-center gap-1 text-emerald-700 font-bold mb-2"><CheckCircle2 size={15} /> Machine found</div><MachineFacts m={live || m} reporter={OPERATOR.name} cols="" /></div>}</>;
    if (v === "problems") return <><div className={box + " !p-2"}><div className="text-[11px] text-slate-500"><Mono v={m.no} /> · {SUB[m.sub].en}</div></div><ProblemPicker narrow m={m} value={probs} onChange={(x) => { touched.current.p = true; setProbs(x); }} /><input value={remark} onChange={(e) => { touched.current.p = true; setRemark(e.target.value); }} placeholder="Remark (optional)" className="w-full rounded-lg border border-slate-300 px-2 py-2 text-[12.5px]" /><button disabled={!probs.length} onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-red-600 text-white font-bold py-2.5 disabled:opacity-50">{probs.length ? "Submit report (" + probs.length + ")" : "Tick at least one problem"}</button></>;
    if (v === "reported") return tk ? <div className={box}><div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 size={18} /> Report sent</div><div className="mt-2 space-y-1"><div>Ticket <Mono v={tk.id} /></div><div>{fmtClock(tk.reportedAt)} (demo clock)</div><div>Status <StatusChip r={tk} /></div><div className="text-slate-600">{probText(tk)}</div><div className="text-slate-500 text-[11.5px]">Machine {m.no} is now Waiting Repair. The mechanics of Building {m.building} are notified (demo — no real message).</div></div></div> : <div className={box}>Machine already has an open ticket.</div>;
    if (v === "notify" || v === "ticket") return <><div className="flex gap-1">{[["Waiting", "bg-red-600", 1], ["Repairing", "bg-white", 0], ["Completed", "bg-white", 0]].map(([k, c, n]) => <span key={k} className={"flex-1 rounded-lg text-center py-1 text-[11.5px] font-semibold " + (c === "bg-white" ? "bg-white border border-slate-200 text-slate-600" : "bg-red-600 text-white")}>{k} {n ? "(1)" : ""}</span>)}</div>
      {tk && <div className={box + " border-l-4 !border-l-red-500"}><div className="flex items-center gap-2"><Mono v={tk.machine} /><StatusChip r={tk} /><b className="ml-auto text-red-600 tabular-nums">{st.t - T.report} min</b></div><div className="mt-1 font-semibold">{probText(tk)}</div><div className="text-[11.5px] text-slate-500">{(BUILDING[tk.building] || {}).en} · {tk.line} · {tk.station}<br />Reported by {tk.reporter} · {fmtClock(tk.reportedAt)}</div>{tk.remark && <div className="mt-1 text-[11.5px] italic text-slate-600">“{tk.remark}”</div>}</div>}
      {v === "ticket" && <div className="rounded-lg bg-blue-50 border border-blue-200 p-2 text-[12px] text-blue-800">Go to {m.line} · {m.station}, then scan the machine QR to accept.</div>}</>;
    if (v === "accept") return tk && <><div className={box}><div className="flex items-center gap-2 mb-1"><Mono v={tk.machine} /><StatusChip r={tk} /></div><div className="font-semibold">{probText(tk)}</div><div className="text-[11.5px] text-slate-500">Waiting {st.t - T.report} min · reported by {tk.reporter}</div></div>
      <label className="block text-[11.5px] font-semibold text-slate-600">Mechanic who takes the job<select value={mech} onChange={(e) => setMech(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-2 bg-white">{MECHANICS.slice(1, 10).map((x) => <option key={x.id} value={x.id}>{x.id} {x.name}</option>)}</select></label>
      <button onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-orange-500 text-white font-bold py-2.5 flex items-center justify-center gap-1"><Wrench size={15} /> Accept & Start Repair</button></>;
    if (v === "repairing") return tk && <div className={box + " border-l-4 !border-l-amber-500"}><div className="flex items-center gap-2"><Mono v={tk.machine} /><StatusChip r={tk} /></div><div className="mt-2 text-center"><div className="text-[11px] uppercase text-slate-500 font-semibold">Repair timer</div><div className="text-[34px] font-extrabold tabular-nums font-mono">{mm(timer * (T.done - T.accept) * MIN)}</div></div><div className="grid grid-cols-2 gap-2 text-[11.5px]"><div className="rounded bg-slate-50 p-1.5">Mechanic<br /><b>{tk.mechanic}</b></div><div className="rounded bg-slate-50 p-1.5">Response time<br /><b>{waitMin(tk)} min</b></div><div className="rounded bg-slate-50 p-1.5">Start<br /><b>{fmtClock(tk.arrivedAt)}</b></div><div className="rounded bg-slate-50 p-1.5">Machine<br /><b>Repairing</b></div></div></div>;
    if (v === "complete") return tk && <><div className={box + " !p-2"}><Mono v={tk.machine} /> · repair {T.done - T.accept} min</div><div className={box}><RepairForm narrow m={m} f={f} setF={(fn) => { touched.current.f = true; setF(fn); }} err={err} /></div>
      <button onClick={() => { const e = checkRepairForm(f); if (f.solutions.includes("Waiting Spare Part")) { setErr("In this demo the part is in stock — untick Waiting Spare Part to finish (in the real flow the ticket would stay Repairing)."); return; } setErr(e); if (!e) p.go(p.i + 1); }} className="w-full rounded-lg bg-emerald-600 text-white font-bold py-2.5 flex items-center justify-center gap-1"><CheckCircle2 size={15} /> Complete repair</button></>;
    if (v === "confirm") return tk && <><div className={box}><div className="flex items-center gap-2"><Mono v={tk.machine} /><StatusChip r={tk} /></div><div className="mt-1 text-[12px]">Solutions: {solsOf(tk).join(", ")}</div><div className="text-[12px]">M/C {tk.mc} · Oil {tk.oil} · Motor {tk.motor} · Eff. {tk.eff}%</div></div><div className={box}><Timeline r={tk} compact /></div>
      <button disabled={!!tk.closedAt} onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-[#2469df] text-white font-bold py-2.5 flex items-center justify-center gap-1 disabled:opacity-60"><ShieldCheck size={15} /> Confirm & close ticket</button><div className="text-[11px] text-slate-500 text-center">Signed in as {SUP.name} · {SUP.role}</div></>;
    if (v === "report") return tk && <><div className={box}><div className="flex items-center gap-2"><Mono v={tk.id} /><StatusChip r={tk} /></div><div className="mt-2 grid grid-cols-3 gap-1 text-center text-[11px]">{[["Waiting", waitMin(tk)], ["Repair", repairMin(tk)], ["Total", totalMin(tk)]].map(([k, v2]) => <div key={k} className="rounded bg-slate-50 p-1.5">{k}<br /><b className="text-[15px]">{v2} min</b></div>)}</div></div><div className={box}><Timeline r={tk} compact /></div>
      <button onClick={() => { close(); nav("/dashboard/ytm/report/repair-ticket-list?hl=" + tk.id); }} className="w-full rounded-lg bg-[#2469df] text-white font-bold py-2.5 flex items-center justify-center gap-1"><ClipboardList size={15} /> Open Repair Ticket List</button>
      <button onClick={() => { close(); nav("/dashboard/ytm/mechanic/repair?hl=" + tk.id); }} className="w-full rounded-lg bg-white border border-slate-300 font-bold py-2.5 flex items-center justify-center gap-1"><BarChart3 size={15} /> Show on the live layout</button></>;
    return null;
  }

  return <DemoShell dock={dock} title="YTM · Machine Repair Demo" tag="DEMO · your own sample data" onClose={close} clock={clock} lang={lang} setLang={setLang}
    scene={stage} phone={phone} roles={["Reporter", "Mechanic", "Supervisor"]} role={myRole} onRole={(r) => setRole(r === st.role ? null : r)}
    subtitle={<Subtitle step={{ ...st, say: onLine(st.say, m.line) }} lang={lang} />}
    side={<div className="hidden lg:flex items-center gap-2 text-[11.5px] text-white/60">Machine <span className="font-mono text-white/90">{m.no}</span> · {SUB[m.sub].en} · {m.line} {m.station}{tk && <> · ticket <span className="font-mono text-white/90">{tk.id}</span></>}<span className="ml-auto">Step {p.i + 1} / {STEPS.length}</span></div>}
    controls={<Controls p={p} steps={STEPS} scenes={SCENES} onReset={reset} onClose={close} />} />;
}

/** What each role sees right now, when the visitor switches role in the middle of a scene. */
function RoleView({ role, tk, m }) {
  const box = "rounded-xl bg-white border border-slate-200 p-3";
  if (!tk) return <div className={box}><div className="font-semibold">{role}</div><div className="text-slate-500 mt-1">{role === "Reporter" ? "No report yet — scan the machine to report it." : role === "Mechanic" ? "No waiting tickets. Every machine on the line is running." : "All machines normal. 0 open tickets on Line " + m.line + "."}</div><div className="mt-2"><MachineFacts m={m} cols="" /></div></div>;
  if (role === "Reporter") return <><div className={box}><div className="text-[11px] text-slate-500 uppercase font-semibold">My report</div><div className="flex items-center gap-2 mt-1"><Mono v={tk.id} /><StatusChip r={tk} /></div><div className="mt-1">{probText(tk)}</div></div><div className={box}><Timeline r={tk} compact /></div><div className="text-[11.5px] text-slate-500">You see each step as the mechanic works.</div></>;
  if (role === "Mechanic") return <><div className="text-[11px] text-slate-500 uppercase font-semibold">My tickets</div><div className={box + " border-l-4 " + (tk.status === "Waiting Repair" ? "!border-l-red-500" : tk.status === "Repairing" ? "!border-l-amber-500" : "!border-l-emerald-500")}><div className="flex items-center gap-2"><Mono v={tk.machine} /><StatusChip r={tk} /></div><div className="mt-1 font-semibold">{probText(tk)}</div><div className="text-[11.5px] text-slate-500">{tk.line} · {tk.station} · {tk.reporter}</div>{tk.mechanic && <div className="text-[11.5px]">Mechanic {tk.mechanic}</div>}</div></>;
  return <><div className="text-[11px] text-slate-500 uppercase font-semibold">Line {tk.line} today</div><div className={box}><div className="flex items-center gap-2"><Mono v={tk.id} /><StatusChip r={tk} /></div><Timeline r={tk} compact /></div><div className={box + " text-[12px]"}>Waiting {waitMin(tk) ?? "—"} min · repair {repairMin(tk) ?? "—"} min</div></>;
}

/** The office monitor in scene 5 (SVG). */
function MiniDash({ tk }) {
  const s = useYtm(); const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const today = s.repairs.filter((r) => r.reportedAt >= t0.getTime());
  const k = [["Tickets", today.length, "#2469df"], ["Waiting", today.filter((r) => r.status === "Waiting Repair").length, "#ef4444"], ["Repairing", today.filter((r) => r.status === "Repairing").length, "#f59e0b"], ["Done", today.filter((r) => r.status === "Completed").length, "#10b981"]];
  const bars = useMemo(() => { const o = {}; today.forEach((r) => { o[r.line] = (o[r.line] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5); }, [today]);
  const max = Math.max(1, ...bars.map((b) => b[1]));
  return <g>
    <rect width="168" height="100" fill="#f8fafc" />
    {k.map(([l, v, c], i) => <g key={l} transform={`translate(${4 + i * 41} 4)`}><rect width="38" height="24" rx="2" fill="#fff" stroke={c} strokeWidth=".8" /><text x="19" y="9" fontSize="5" fill="#64748b" textAnchor="middle">{l}</text><text x="19" y="20" fontSize="9" fill={c} textAnchor="middle" fontWeight="800">{v}</text></g>)}
    {bars.map(([l, v], i) => <g key={l} transform={`translate(4 ${34 + i * 8})`}><text y="5" fontSize="4.5" fill="#334155">{l}</text><rect x="26" width={(v / max) * 60} height="5" fill={tk && l === tk.line ? "#10b981" : "#93c5fd"} /></g>)}
    {tk && <g transform="translate(96 34)"><rect width="68" height="40" rx="2" fill="#ecfdf5" stroke="#10b981" strokeWidth="1" style={{ animation: "ytd-pulse 1.2s ease-in-out infinite" }} /><text x="4" y="9" fontSize="5" fill="#065f46" fontWeight="700">NEW · {tk.id}</text><text x="4" y="18" fontSize="4.6" fill="#065f46">{tk.machine}</text><text x="4" y="26" fontSize="4.6" fill="#065f46">wait {waitMin(tk)} · repair {repairMin(tk) ?? "—"} min</text><text x="4" y="34" fontSize="4.6" fill="#065f46">{tk.closedAt ? "Closed" : tk.status}</text></g>}
    <text x="4" y="96" fontSize="4.5" fill="#94a3b8">Repair dashboard · today</text>
  </g>;
}
