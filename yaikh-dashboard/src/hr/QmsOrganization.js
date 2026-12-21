import React from "react";
import { Bot, Users } from "lucide-react";
import { useTranslation } from "../translate/TranslationContext";

export const QMS_AREAS = [
  {title: "Sample Room Quality Leader", detail: "Sample-room quality coverage; checker allocation to confirm."},
  {title: "Warehouse · Fabric Quality Leader", detail: "Fabric warehouse quality, QA audit coverage and brand QO follow-up."},
  {title: "Warehouse · Accessory Quality Leader", detail: "Accessory warehouse quality, QA audit coverage and brand QO follow-up."},
  {title: "Fabric Inspection & Cutting Quality Leader", detail: "Covers fabric inspection and cutting. Cutting has 3–5 quality checkers; fabric-inspection checker allocation to confirm. QA auditors cover cutting quality audits."},
  {title: "Printing & Embroidery Quality Leader", detail: "Printing and embroidery quality coverage; checker allocation to confirm."},
  {title: "Sewing Quality Leaders · 2", detail: "7 sewing lines (L01–L07, about 22–24 operators each). One leader covers L01–L04, the other L05–L07. Each line has 2–3 checkers (14–21 line checkers total)."},
  {title: "Finishing Quality Leader", detail: "2 finishing lines; one leader with 6–10 quality checkers."},
  {title: "Packaging Quality Leader", detail: "1 quality leader with 3–5 packing checkers. QA audit and brand QO final-quality follow-up."},
  {title: "Loading Quality Leader", detail: "1 quality leader; loading quality and final hand-off. Checker allocation to confirm."}
];
function Role({title, detail}) { return <div className="rounded-lg border border-sky-500/40 bg-slate-800 p-3"><h4 className="flex items-start gap-2 text-sm font-bold text-white"><Users size={16} className="mt-0.5 shrink-0 text-sky-300" />{title}</h4><p className="mt-1 text-sm text-slate-300">{detail}</p></div>; }
const INTRO = {
  en: "Planning structure for a factory of about 370 staff (7 sewing lines) and three brands. These are standard staffing ranges, not a confirmed employee roster.",
  km: "រចនាសម្ព័ន្ធផែនការសម្រាប់រោងចក្រដែលមានបុគ្គលិកប្រហែល 370 នាក់ (ខ្សែដេរ 7) និងម៉ាកចំនួនបី។ ទាំងនេះជាជួរបុគ្គលិកស្តង់ដារ មិនមែនជាបញ្ជីបុគ្គលិកដែលបានបញ្ជាក់ទេ។",
  zh: "约 370 名员工（7 条缝制线）、三个品牌的工厂规划结构。以下为标准人员配置范围，并非已确认的员工名册。",
};
export default function QmsOrganization() {
  const { language } = useTranslation();
  return <section aria-label="YQMS department structure" className="mt-4 rounded-xl border border-sky-500/40 bg-slate-900/70 p-4">
    <h3 className="text-lg font-black text-white">YQMS · Quality Department</h3><p className="mt-1 text-sm text-slate-300">{INTRO[language] || INTRO.en}</p>
    <div className="mx-auto mt-4 max-w-2xl"><Role title="Quality Manager" detail="Owns the whole quality department, quality standards, staffing and escalation. Quality release requires the designated authorized human approver." /><div className="mx-auto h-5 w-0 border-l-2 border-slate-500" /><Role title="Senior Quality Supervisor · 1" detail="Responsible for internal quality. Coordinates area leaders, audits and follow-up." /></div>
    <div className="mt-4 border-t-2 border-slate-600 pt-4"><h4 className="mb-3 font-bold text-white">Area quality leaders → quality teams</h4><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{QMS_AREAS.map(area => <Role key={area.title} title={area.title} detail={area.detail} />)}</div></div>
    <div className="mt-4 grid gap-3 md:grid-cols-2"><Role title="QA · Quality Auditors · about 3 total" detail="Shared across warehouse, cutting, sewing and packing under the area quality leaders. These come from the department total, not three auditors per area." /><Role title="QO · Brand Quality Coordinators · 3 total" detail="One QO represents each of the three brands and follows final quality, mainly in warehouse and packaging. Each QO has 1–2 support workers (3–6 total), separate from line checkers." /></div>
    <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100"><strong>Staffing summary</strong><p className="mt-1">Sewing: 7 lines × 2–3 checkers = 14–21 checkers under 2 leaders. Finishing 6–10, packing 3–5, cutting 3–5 checkers. Quality department total about 40–55 people. QA and QO are counted once for the department, not again for every area.</p></div>
    <div className="mt-4 rounded-lg border border-violet-400/50 bg-violet-500/10 p-3"><h4 className="flex items-center gap-2 font-bold text-violet-200"><Bot size={18} />YQMS AI Agent · Mobile AI Agent · Web AI Agent</h4><p className="mt-1 text-sm text-slate-300">AI support for inspection records, quality trends and follow-up, coordinated with Management Dashboard, System Analysis and SOP Director AI agents. AI agents are excluded from human headcount and do not hold human QA release authority.</p></div>
  </section>;
}
