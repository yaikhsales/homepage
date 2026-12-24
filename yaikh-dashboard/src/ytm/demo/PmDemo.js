// YTM guided PM Demo (Gamini 2026-12-24): opened by the "PM Demo" button beside the Schedule Maintenances calendar —
// the calendar itself is not changed. Five scenes: 1 the supervisor reviews the calendar and assigns a machine ·
// 2 the mechanic scans it (machine stopped for PM) · 3 the machine's own checklist, step by step, in sync with the
// phone · 4 the completion form (only when every step is ticked) · 5 the calendar shows it Done and Maintenance
// Histories gets the record. The record goes into this visitor's own demo data (marked DEMO); the next PM date is
// the existing rule, last PM + maintenance frequency. Reset Demo takes out only the demo's record.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Bell, CalendarDays, Camera, History } from "lucide-react";
import { useYtm, getYtm, completePm, resetDemoRecords, nextPm, pmState, isoD, today0 } from "../ytmStore";
import { SUB, MECHANICS, BUILDING, CONDITIONS, TYPES } from "../ytmSeed";
import { Mono, Badge } from "../ytmUi";
import { Stage, SewingStation, Person, Desk, Phone, Subtitle, Controls, DemoShell, usePlayer, useSubLang } from "./demoKit";

const MECH = MECHANICS[4]; const SUP = MECHANICS[0];
const SCENES = ["Calendar review", "Scan Maintenance", "Checklist", "Complete PM", "Calendar & history"];
const STEP_TR = {
  "Clean lint and dust": ["សម្អាតសំឡី និងធូលី", "清理棉絮和灰尘", "brush"], "Check oil level and oil flow": ["ពិនិត្យកម្រិតប្រេង និងលំហូរប្រេង", "检查油位和油路", "oil"],
  "Check needle bar / looper timing": ["ពិនិត្យការកំណត់ពេលដងម្ជុល និង looper", "检查针杆／弯针定时", "wrench"], "Check belts, motor and pedal": ["ពិនិត្យខ្សែពាន ម៉ូទ័រ និងឈ្នាន់", "检查皮带、马达和踏板", "torch"],
  "Test-sew and sign off": ["ដេរសាកល្បង ហើយចុះហត្ថលេខា", "试缝并签字确认", "sew"], Clean: ["សម្អាត", "清洁", "brush"], "Check wiring and switch": ["ពិនិត្យខ្សែភ្លើង និងកុងតាក់", "检查线路和开关", "torch"],
  "Check moving parts": ["ពិនិត្យគ្រឿងដែលមានចលនា", "检查活动部件", "wrench"], "Test run and sign off": ["ដំណើរការសាកល្បង ហើយចុះហត្ថលេខា", "试运行并签字确认", "sew"],
  "Check frame and surface": ["ពិនិត្យតួ និងផ្ទៃ", "检查机架和表面", "torch"], "Check wheels / legs": ["ពិនិត្យកង់ / ជើង", "检查轮子／支脚", "wrench"], "Sign off": ["ចុះហត្ថលេខា", "签字确认", "sew"],
};
/** The flat-seamer Gamini named, else another machine with the same subtype, else any oil-head machine in use. */
function pickMachine(s) {
  const ok = (m) => SUB[m.sub].powered && m.usage !== "Scrap";
  return s.machines.find((m) => m.no === "TF-SGOT-4N6T-00015" && ok(m)) || s.machines.find((m) => m.sub === "SGOT-4N6T" && m.usage === "In Used") || s.machines.find((m) => ok(m) && SUB[m.sub].oil && m.usage === "In Used");
}
const dueToday = (s) => s.machines.filter((m) => SUB[m.sub].powered && m.usage !== "Scrap" && ["Late", "Today"].includes(pmState(m)));

export default function PmDemo({ onClose }) {
  const s = useYtm(); const nav = useNavigate(); const [lang, setLang] = useSubLang();
  const [m] = useState(() => pickMachine(getYtm()));
  useEffect(() => { resetDemoRecords("pm"); }, []); // start clean: only an earlier demo record goes
  const live = m && s.machines.find((x) => x.no === m.no);
  const cl = m && s.checklists.find((c) => c.no === m.checklist);
  const stepsCl = (cl && cl.steps) || [];
  const [ticks, setTicks] = useState({}); const [f, setF] = useState({ mechanicId: MECH.id, mc: "Good", oil: m && SUB[m.sub].oil ? "Good" : "N/A", motor: "Good", eff: 98, remark: "", photo: "" });
  const [role, setRole] = useState(null); const rec = useRef(null); const before = useRef(null);
  if (!before.current && m) { const st0 = getYtm(); before.current = { due: dueToday(st0).length, state: pmState(m), sched: isoD(nextPm(m)), last: m.lastPm }; }

  const STEPS = useMemo(() => {
    const no = m ? m.no : ""; const name = m ? SUB[m.sub].en : "";
    const out = [
      { scene: 0, role: "Supervisor", view: "calendar", ms: 7500, say: { en: `The maintenance supervisor reviews the PM calendar. Today's due machines are listed; the supervisor picks ${no}, the ${name}.`, km: `អ្នកគ្រប់គ្រងការថែទាំពិនិត្យប្រតិទិន PM។ ម៉ាស៊ីនដល់ពេលថែទាំថ្ងៃនេះត្រូវបានបង្ហាញ ហើយជ្រើសរើស ${no}។`, zh: `维修主管查看保养日历，列出今天到期的机器，并选择 ${no}（${SUB[m ? m.sub : "SGOT-4N6T"]?.zh || ""}）。` } },
      { scene: 0, role: "Mechanic", view: "task", ms: 6000, say: { en: "Mechanic Piseth gets the PM task on his phone, with the line, the station and the checklist number.", km: "ជាងជួសជុល ពិសិដ្ឋ ទទួលបានការងារ PM នៅលើទូរស័ព្ទ ជាមួយខ្សែ ទីតាំង និងលេខបញ្ជីត្រួតពិនិត្យ។", zh: "机修 Piseth 在手机上收到保养任务，包括生产线、位置和检查表编号。" } },
      { scene: 1, role: "Mechanic", view: "scan", ms: 7500, say: { en: "At the machine he scans the QR. YTM shows the machine, its frequency, last PM and scheduled date — and the machine is stopped for the service.", km: "នៅម៉ាស៊ីន គាត់ស្កេន QR។ YTM បង្ហាញព័ត៌មានម៉ាស៊ីន ប្រេកង់ថែទាំ PM ចុងក្រោយ និងថ្ងៃកំណត់ — ហើយម៉ាស៊ីនត្រូវបានបញ្ឈប់សម្រាប់ការថែទាំ។", zh: "他在机器旁扫描二维码。YTM 显示机器信息、保养频率、上次保养和计划日期——机器停机保养。" } },
    ];
    stepsCl.forEach((x, k) => { const tr = STEP_TR[x] || [x, x]; out.push({ scene: 2, role: "Mechanic", view: "check", k, ms: 5200, say: { en: `Checklist ${k + 1} of ${stepsCl.length}: ${x}. He ticks it on the phone when done.`, km: `បញ្ជីត្រួតពិនិត្យ ${k + 1}/${stepsCl.length}៖ ${tr[0]}។ ធ្វើរួច គាត់គូសនៅលើទូរស័ព្ទ។`, zh: `检查表 ${k + 1}/${stepsCl.length}：${tr[1]}。完成后在手机上勾选。` } }); });
    out.push({ scene: 3, role: "Mechanic", view: "form", ms: 7500, say: { en: "Every step is ticked, so Complete is enabled. He records efficiency, machine, oil and motor condition, a remark and an optional photo.", km: "គ្រប់ជំហានត្រូវបានគូស ដូច្នេះប៊ូតុង បញ្ចប់ អាចចុចបាន។ គាត់កត់ប្រសិទ្ធភាព ស្ថានភាពម៉ាស៊ីន ប្រេង ម៉ូទ័រ កំណត់សម្គាល់ និងរូបថត (បើមាន)។", zh: "所有步骤已勾选，“完成”按钮可用。他记录效率、机器、油和马达状况、备注以及可选照片。" } });
    out.push({ scene: 4, role: "Supervisor", view: "done", ms: 9000, say: { en: "Saved. On the calendar the task turns from Due to Done, the counts update, the next PM date is set and the record is in Maintenance Histories.", km: "បានរក្សាទុក។ នៅលើប្រតិទិន ការងារប្តូរពី ដល់ពេល ទៅ រួចរាល់ ចំនួនធ្វើបច្ចុប្បន្នភាព ថ្ងៃ PM បន្ទាប់ត្រូវបានកំណត់ ហើយកំណត់ត្រាមាននៅក្នុងប្រវត្តិថែទាំ។", zh: "已保存。日历上任务从“到期”变为“完成”，数量更新，设定下次保养日期，记录进入保养历史。" } });
    return out;
  }, [m, stepsCl.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const fRef = useRef(f); fRef.current = f;
  const apply = (j) => { if (!m) return; if (STEPS[j] && STEPS[j].view === "done" && !rec.current) { const r = completePm(m.no, fRef.current, { demo: true }); if (r) rec.current = r.id; } };
  const p = usePlayer(STEPS, apply); const st = STEPS[p.i];
  useEffect(() => { setRole(null); if (st.view === "check") { setTicks((x) => ({ ...x, ...Object.fromEntries(stepsCl.slice(0, st.k).map((_, k) => [k, true])) })); const t = setTimeout(() => setTicks((x) => ({ ...x, [st.k]: true })), 2600); return () => clearTimeout(t); } if (st.view === "form") setTicks(Object.fromEntries(stepsCl.map((_, k) => [k, true]))); return undefined; }, [p.i]); // eslint-disable-line react-hooks/exhaustive-deps
  const allTicked = stepsCl.length > 0 && stepsCl.every((_, k) => ticks[k]);
  const reset = () => { resetDemoRecords("pm"); rec.current = null; setTicks({}); setF((x) => ({ ...x, remark: "", photo: "" })); p.restart(); };
  const close = () => onClose(rec.current);
  const record = rec.current && s.maint.find((x) => x.id === rec.current);

  if (!m) return <DemoShell title="PM Demo" tag="DEMO" onClose={close} scene={<div className="p-6 text-slate-700">No machine with a PM plan found.</div>} phone={null} lang={lang} setLang={setLang} controls={<Controls p={p} steps={STEPS} scenes={SCENES} onReset={reset} onClose={close} />} />;

  // ---------- the factory ----------
  const tool = st.view === "check" ? (STEP_TR[stepsCl[st.k]] || [])[2] || "wrench" : null;
  const stopped = p.i >= 2 && st.view !== "done";
  const stage = (() => {
    if (st.scene === 0 || st.scene === 4) return <Stage place="office" caption={"Scene " + (st.scene + 1) + " · " + SCENES[st.scene]}>
      <Desk x={560} y={400} screen={<MiniCal m={live || m} before={before.current} done={!!record} />} />
      <Person kind="supervisor" pose={st.view === "task" ? "stand" : "point"} x={410} y={402} s={1.15} />
      {st.view === "task" && <><Person kind="mechanic" flip pose="scan" x={720} y={404} s={1.05} phone /><g transform="translate(706 106)"><circle r="11" fill="#7c3aed" style={{ animation: "ytd-pulse .6s ease-in-out infinite" }} /><text y="4" fontSize="12" fill="#fff" textAnchor="middle" fontWeight="800">PM</text></g></>}
    </Stage>;
    const mx = st.view === "scan" ? 420 : tool === "torch" ? 385 : tool === "sew" ? 205 : 400;
    return <Stage place="floor" view="60 140 560 315" sign={`BUILDING ${m.building} · ${m.line.toUpperCase()}`} caption={"Scene " + (st.scene + 1) + " · " + SCENES[st.scene] + (st.view === "check" ? " · " + (st.k + 1) + "/" + stepsCl.length : "")}>
      <SewingStation x={300} y={400} light={stopped ? "off" : "green"} running={tool === "sew"} flat label={m.no} stopped={stopped && tool !== "sew"} scanning={st.view === "scan"} />
      {tool === "brush" && [0, 1, 2, 3, 4].map((k) => <circle key={k} cx={300 + k * 6} cy={300 - (k % 2) * 6} r="2.2" fill="#e5e7eb" style={{ animation: `ytd-dust 1.1s ${k * 0.2}s ease-out infinite` }} />)}
      {tool === "oil" && [0, 1, 2].map((k) => <ellipse key={k} cx="322" cy="290" rx="1.8" ry="2.6" fill="#b45309" style={{ animation: `ytd-drop 1s ${k * 0.33}s ease-in infinite` }} />)}
      {tool === "wrench" && <g><rect x="250" y="236" width="70" height="20" rx="4" fill="#0f172acc" /><text x="285" y="250" fontSize="10" fill="#a7f3d0" textAnchor="middle" fontWeight="700">timing ✓ 0.0 mm</text></g>}
      <g style={{ transform: `translate(${mx}px, 0px)`, transition: "transform 2.6s ease-in-out" }}>
        <Person kind="mechanic" flip={tool !== "sew"} pose={tool === "sew" ? "sit" : tool === "torch" ? "bend" : tool ? "work" : "scan"} x={0} y={402} s={1.08} phone={!tool} tool={tool === "sew" ? null : tool} />
      </g>
      {st.view === "form" && <g><rect x="390" y="146" width="220" height="56" rx="12" fill="#065f46e6" /><text x="500" y="170" fontSize="13" fill="#fff" textAnchor="middle" fontWeight="800">ALL {stepsCl.length} STEPS DONE</text><text x="500" y="189" fontSize="11" fill="#d1fae5" textAnchor="middle">fill the form to complete the PM</text></g>}
    </Stage>;
  })();

  // ---------- the phone ----------
  const box = "rounded-xl bg-white border border-slate-200 p-3";
  const myRole = role || st.role;
  const Facts = () => { const mm2 = live || m; const rows = [["Machine No", <Mono v={mm2.no} />], ["Machine name", SUB[mm2.sub].en], ["Type", (TYPES.find((t) => t.code === mm2.type) || {}).en || mm2.type], ["Subtype", mm2.sub], ["Brand", mm2.brand], ["Model", mm2.model], ["Serial No", mm2.serial], ["Asset No", mm2.asset || "—"], ["Building", (BUILDING[mm2.building] || {}).en], ["Line", mm2.line], ["Location", mm2.station], ["Frequency", "Every " + mm2.pmDays + " days"], ["Last PM", record ? before.current.last : mm2.lastPm], ["Scheduled", before.current.sched], ["PM status", <Badge v={record ? "Completed" : before.current.state} />], ["Checklist No", mm2.checklist]];
    return <div className="grid grid-cols-2 gap-x-3 gap-y-1">{rows.map(([k, v]) => <div key={k} className="min-w-0"><div className="text-[10px] uppercase font-semibold text-slate-500">{k}</div><div className="text-[12px] font-medium truncate">{v}</div></div>)}</div>; };
  const Check = ({ upto }) => <div className={box}><div className="text-[11px] uppercase font-semibold text-slate-500 mb-1">Checklist {m.checklist} — {cl ? cl.name : ""}</div>{stepsCl.map((x, k) => <label key={k} className={"flex items-center gap-2 py-1.5 border-b border-slate-100 text-[12.5px] " + (upto === k ? "bg-amber-50 -mx-1 px-1 rounded font-semibold" : "")}><input type="checkbox" className="w-4 h-4" checked={!!ticks[k]} onChange={() => setTicks((t) => ({ ...t, [k]: !t[k] }))} />{k + 1}. {x}{ticks[k] && <CheckCircle2 size={14} className="ml-auto text-emerald-600" />}</label>)}<div className="mt-1 text-[11px] text-slate-500">{Object.values(ticks).filter(Boolean).length} / {stepsCl.length} done</div></div>;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const sel = (k, opts) => <select value={f[k]} onChange={set(k)} className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 bg-white text-[12.5px]">{opts.map((o) => <option key={o.v || o} value={o.v || o}>{o.l || o}</option>)}</select>;
  const view = (v) => {
    if (myRole !== st.role) return <div className={box}><div className="font-semibold mb-1">{myRole} view</div>{myRole === "Supervisor" ? <><div>Due or late today: <b>{dueToday(s).length}</b></div><div className="mt-1">{m.no}: <Badge v={record ? "Completed" : before.current.state} /></div></> : myRole === "Mechanic" ? <><div>My PM task: <Mono v={m.no} /></div><div className="mt-1 text-slate-500">{record ? "Done — record " + record.id : "Open · checklist " + m.checklist}</div></> : <div className="text-slate-500">The operator's machine is {stopped ? "stopped for PM — use the spare machine" : "running"}.</div>}</div>;
    if (v === "calendar") return <><div className="flex items-center gap-1 font-semibold"><CalendarDays size={15} /> PM calendar · today</div><div className="grid grid-cols-3 gap-1 text-center text-[11px]">{[["Due / late", before.current.due, "text-amber-700"], ["This machine", before.current.state, "text-red-600"], ["Freq.", m.pmDays + " d", "text-slate-700"]].map(([k, v2, c]) => <div key={k} className={box + " !p-1.5"}>{k}<br /><b className={c}>{v2}</b></div>)}</div>
      <div className={box + " ring-2 ring-orange-300"}><div className="flex items-center gap-2"><Mono v={m.no} /><Badge v={before.current.state} /></div><div className="text-[12px] mt-1">{SUB[m.sub].en}</div><div className="text-[11.5px] text-slate-500">{m.line} · {m.station} · last PM {m.lastPm} · scheduled {before.current.sched}</div></div>
      <button onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-[#2469df] text-white font-bold py-2.5">Assign to {MECH.name}</button><div className="text-[11px] text-slate-500 text-center">Signed in as {SUP.name} · {SUP.role}</div></>;
    if (v === "task") return <><div className="rounded-xl bg-violet-600 text-white p-3 flex gap-2"><Bell size={18} className="shrink-0" /><div><b>New PM task</b><br />{m.no} · {m.line} {m.station}<br /><span className="text-[11px] text-violet-100">Checklist {m.checklist} · assigned by {SUP.name} · demo — nothing is sent</span></div></div><button onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-orange-500 text-white font-bold py-2.5">Go & scan the machine</button></>;
    if (v === "scan") return <div className={box}><div className="flex items-center gap-1 text-emerald-700 font-bold mb-2"><CheckCircle2 size={15} /> Machine found · stopped for PM</div><Facts /></div>;
    if (v === "check") return <><div className={box + " !p-2 text-[12px]"}><Mono v={m.no} /> · machine stopped</div><Check upto={st.k} /></>;
    if (v === "form") return <><Check /><div className={box + " space-y-2"}>
      <label className="block text-[11.5px] font-semibold text-slate-600">Mechanic{sel("mechanicId", MECHANICS.slice(1, 10).map((x) => ({ v: x.id, l: x.id + " " + x.name })))}</label>
      <div className="grid grid-cols-2 gap-2"><label className="block text-[11.5px] font-semibold text-slate-600">Efficiency %<input type="number" min="1" max="100" value={f.eff} onChange={set("eff")} className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-[12.5px]" /></label><label className="block text-[11.5px] font-semibold text-slate-600">Machine{sel("mc", CONDITIONS)}</label><label className="block text-[11.5px] font-semibold text-slate-600">Oil{sel("oil", SUB[m.sub].oil ? CONDITIONS : ["N/A"])}</label><label className="block text-[11.5px] font-semibold text-slate-600">Motor{sel("motor", CONDITIONS)}</label></div>
      <input value={f.remark} onChange={set("remark")} placeholder="Remarks (optional)" className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-[12.5px]" />
      <label className="flex items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-2 text-[11.5px] text-slate-500 cursor-pointer"><Camera size={15} />{f.photo ? "📷 " + f.photo : "Photo (optional) — stays on this device"}<input type="file" accept="image/*" className="hidden" onChange={(e) => setF((x) => ({ ...x, photo: e.target.files?.[0]?.name || "" }))} /></label>
      <button disabled={!allTicked || !(Number(f.eff) >= 1 && Number(f.eff) <= 100)} onClick={() => p.go(p.i + 1)} className="w-full rounded-lg bg-emerald-600 text-white font-bold py-2.5 disabled:opacity-50">{allTicked ? "Complete" : "Tick every step to complete"}</button></div></>;
    if (v === "done") return record ? <><div className={box}><div className="flex items-center gap-2 text-emerald-700 font-bold"><CheckCircle2 size={17} /> PM saved</div><div className="mt-1">Record <Mono v={record.id} /></div><div className="text-[12px]">{m.no} · by {record.mechanic}</div><div className="text-[12px]">M/C {record.mc} · Oil {record.oil} · Motor {record.motor} · Eff. {record.eff}%</div></div>
      <div className="grid grid-cols-3 gap-1 text-center text-[11px]">{[["Due / late", before.current.due + " → " + dueToday(s).length], ["Status", "Done"], ["Next PM", isoD(nextPm(live || m))]].map(([k, v2]) => <div key={k} className={box + " !p-1.5"}>{k}<br /><b className="text-emerald-700">{v2}</b></div>)}</div>
      <div className="text-[11px] text-slate-500">Next PM = last PM ({(live || m).lastPm}) + {m.pmDays} days.</div>
      <button onClick={close} className="w-full rounded-lg bg-[#2469df] text-white font-bold py-2.5 flex items-center justify-center gap-1"><CalendarDays size={15} /> Back to the calendar</button>
      <button onClick={() => { const id = rec.current; onClose(id); nav("/dashboard/ytm/mechanic/maintenance-histories?hl=" + id); }} className="w-full rounded-lg bg-white border border-slate-300 font-bold py-2.5 flex items-center justify-center gap-1"><History size={15} /> Open Maintenance Histories</button></> : <div className={box}>Saving…</div>;
    return null;
  };
  const phone = <Phone role={myRole}><div key={p.i + myRole} className="ytd-in space-y-2">{view(st.view)}</div></Phone>;
  return <DemoShell title="YTM · Preventive Maintenance Demo" tag="DEMO · your own sample data" onClose={close} lang={lang} setLang={setLang}
    scene={stage} phone={phone} roles={["Supervisor", "Mechanic", "Operator"]} role={myRole} onRole={(r) => setRole(r === st.role ? null : r)}
    subtitle={<Subtitle step={st} lang={lang} />}
    side={<div className="hidden lg:flex items-center gap-2 text-[11.5px] text-white/60">Machine <span className="font-mono text-white/90">{m.no}</span> · {SUB[m.sub].en} · checklist {m.checklist} ({stepsCl.length} steps)<span className="ml-auto">Step {p.i + 1} / {STEPS.length}</span></div>}
    controls={<Controls p={p} steps={STEPS} scenes={SCENES} onReset={reset} onClose={close} />} />;
}

/** The office monitor: this month's calendar with today's cell (Due → Done) — a picture, not the real calendar. */
function MiniCal({ m, before, done }) {
  const t0 = today0(); const d = new Date(t0); const first = new Date(d.getFullYear(), d.getMonth(), 1); const off = first.getDay(); const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return <g>
    <rect width="168" height="100" fill="#f8fafc" />
    <text x="4" y="8" fontSize="6" fontWeight="700" fill="#1e3a6e">PM calendar · {d.toLocaleString("en-GB", { month: "long", year: "numeric" })}</text>
    {Array.from({ length: days }, (_, i) => { const k = i + off; const x = 4 + (k % 7) * 23.4, y = 12 + Math.floor(k / 7) * 14.5; const today = i + 1 === d.getDate(); return <g key={i} transform={`translate(${x} ${y})`}><rect width="22" height="13.5" rx="1.5" fill={today ? (done ? "#d1fae5" : "#fef3c7") : "#fff"} stroke={today ? (done ? "#10b981" : "#f59e0b") : "#e2e8f0"} strokeWidth={today ? 1.1 : 0.5} style={today ? { animation: "ytd-pulse 1.2s ease-in-out infinite" } : null} /><text x="2" y="5" fontSize="4" fill="#64748b">{i + 1}</text>{today && <text x="11" y="11" fontSize="4.4" fontWeight="700" fill={done ? "#047857" : "#b45309"} textAnchor="middle">{done ? "Done ✓" : before.due + " due"}</text>}</g>; })}
    <text x="4" y="97" fontSize="4.5" fill="#64748b">{m.no} · {done ? "PM done today" : "selected for PM"}</text>
  </g>;
}
