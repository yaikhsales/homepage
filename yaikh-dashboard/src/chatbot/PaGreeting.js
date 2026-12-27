// The PA's opening message (Gamini 2026-12-21): every department PA opens with its name and role, a 2–3 line live
// summary from its own records (topic counts, tasks, approvals, alerts) and then its chips — never a blank body.
// In the PA's selected language (en / kh / ch). Figures come from the same feeds as the chips and the Task view.
import React from "react";
import { D as EGOV, egovLang } from "./EGov-PA/egov-text";
import { EGOV_CARDS } from "../data/egov";

const ROLE = {
  hr: ["people, attendance, leave and training", "បុគ្គលិក វត្តមាន ការឈប់សម្រាក និងការបណ្តុះបណ្តាល", "人员、考勤、请假和培训"],
  accounting: ["bills, claims, purchase requests and payments", "វិក្កយបត្រ ការទាមទារ សំណើទិញ និងការទូទាត់", "账单、报销、采购申请和付款"],
  admin: ["support tickets, rooms, gate passes, cars and the Y Shop", "សំបុត្រជំនួយ បន្ទប់ប្រជុំ ប័ណ្ណចេញចូល រថយន្ត និង Y Shop", "支持工单、会议室、出门证、车辆和 Y Shop"],
  csr: ["air, water, energy, chemicals and compliance audits", "ខ្យល់ ទឹក ថាមពល សារធាតុគីមី និងសវនកម្មអនុលោមភាព", "空气、用水、能源、化学品和合规审核"],
  shipping: ["deliveries, customs and containers", "ការដឹកជញ្ជូន គយ និងកុងតឺន័រ", "交货、清关和集装箱"],
  mrp: ["materials, supplier orders and stock alerts", "សម្ភារៈ ការបញ្ជាទិញពីអ្នកផ្គត់ផ្គង់ និងការជូនដំណឹងស្តុក", "物料、供应商订单和库存预警"],
  qa: ["inspections, AQL tests and customer complaints", "ការត្រួតពិនិត្យ តេស្ត AQL និងពាក្យបណ្តឹងអតិថិជន", "检验、AQL 测试和客户投诉"],
  production: ["output, WIP by line and production status", "ផលិតផល ការងារកំពុងផលិតតាមខ្សែ និងស្ថានភាពផលិតកម្ម", "产量、各产线在制品和生产状态"],
  ce: ["standard times, line balancing and productivity", "ពេលវេលាស្តង់ដារ តុល្យភាពខ្សែផលិតកម្ម និងផលិតភាព", "标准工时、产线平衡和生产效率"],
  ytm: ["machine repairs, downtime and spare parts", "ការជួសជុលម៉ាស៊ីន ពេលម៉ាស៊ីនឈប់ និងគ្រឿងបន្លាស់", "设备维修、停机和备件"],
  "4dp": ["the master plan, capacity and line plans", "ផែនការមេ សមត្ថភាព និងផែនការខ្សែផលិតកម្ម", "总计划、产能和产线计划"],
  ypi: ["tech-packs, samples and buyer approvals", "ឯកសារបច្ចេកទេស គំរូ និងការអនុម័តពីអ្នកទិញ", "工艺包、样衣和买家确认"],
  social: ["the factory's social media posts", "ការបង្ហោះលើបណ្តាញសង្គមរបស់រោងចក្រ", "工厂的社交媒体发布"],
  sales: ["clients, contracts, subscriptions and follow-ups", "អតិថិជន កិច្ចសន្យា ការជាវ និងការតាមដាន", "客户、合同、订阅和跟进"],
};

const L = (code) => (code === "kh" || code === "km" ? 1 : code === "ch" || code === "zh" ? 2 : 0);

const TXT = [
  {
    hi: (n, r) => `Hi, I'm the ${n} — I look after ${r}.`,
    open: (xs) => `Waiting now: ${xs}.`,
    work: (tk, ap, al, red) => `My task list: ${tk} tasks${ap ? ` (${ap} need your approval)` : ""} · ${al} alerts${red ? `, ${red} red` : ""}.`,
    top: (x) => `Most urgent: ${x}`,
    ask: "Tap a chip below or ask me anything.",
    loading: "Reading today's records…",
  },
  {
    hi: (n, r) => `សួស្តី ខ្ញុំជា ${n} — ខ្ញុំមើលការខុសត្រូវ ${r}។`,
    open: (xs) => `កំពុងរង់ចាំ៖ ${xs}។`,
    work: (tk, ap, al, red) => `ការងាររបស់ខ្ញុំ៖ ${tk} កិច្ចការ${ap ? ` (${ap} ត្រូវការការអនុម័តរបស់អ្នក)` : ""} · ${al} ការជូនដំណឹង${red ? ` (${red} ក្រហម)` : ""}។`,
    top: (x) => `បន្ទាន់បំផុត៖ ${x}`,
    ask: "ចុចប៊ូតុងខាងក្រោម ឬសួរខ្ញុំអ្វីក៏បាន។",
    loading: "កំពុងអានកំណត់ត្រាថ្ងៃនេះ…",
  },
  {
    hi: (n, r) => `您好，我是 ${n}，负责${r}。`,
    open: (xs) => `待处理：${xs}。`,
    work: (tk, ap, al, red) => `我的任务：${tk} 项${ap ? `（${ap} 项待您审批）` : ""} · ${al} 条预警${red ? `（${red} 条红色）` : ""}。`,
    top: (x) => `最紧急：${x}`,
    ask: "点击下方按钮，或直接问我。",
    loading: "正在读取今天的记录…",
  },
];

/* counts: {topic: n} from /api/notifications/<slug>; chips: the live chips (labels may carry counts, e.g. "On leave 5");
   skills: the Task view's feed. */
export default function PaGreeting({ slug, name, langCode, counts, chips, skills, urgent: urgentLine, t = (s) => s }) {
  if (slug === "egov") { // no records to count: who it is and what to ask, in the six site languages
    const E = EGOV[egovLang(langCode)];
    return (
      <div className="pa-greeting rounded-2xl rounded-tl-sm bg-white/90 border border-slate-200 shadow-sm px-3.5 py-3 text-[13px] leading-snug text-slate-700 space-y-1.5">
        <div className="font-semibold text-slate-800">{egovHi(E)}</div>
        <div className="text-slate-500">{E.ask}</div>
      </div>
    );
  }
  const i = L(langCode);
  const T = TXT[i];
  const role = (ROLE[slug] || [])[i] || "";
  const topics = Object.entries(counts || {}).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]).slice(0, 4)
    .map(([k, n]) => `${t(k)} ${n}`);
  const chipCounts = topics.length ? [] : (chips || []).map((c) => String(c.label || "")).filter((l) => /\d/.test(l) && !/^\+/.test(l)).slice(0, 4).map((l) => t(l));
  const open = [...topics, ...chipCounts].join(" · ");
  const tasks = skills?.tasks_count ?? (skills?.tasks || []).length;
  const alerts = (skills?.alerts || []).length;
  const red = (skills?.alerts || []).filter((a) => a.severity === "red").length;
  const urgent = urgentLine || (skills?.alerts || []).find((a) => a.severity === "red")?.label || (skills?.tasks || []).find((x) => x.priority === "high")?.title || "";
  const clip = (s, n = 110) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  return (
    <div className="pa-greeting rounded-2xl rounded-tl-sm bg-white/90 border border-slate-200 shadow-sm px-3.5 py-3 text-[13px] leading-snug text-slate-700 space-y-1.5">
      <div className="font-semibold text-slate-800">{T.hi(name, role)}</div>
      {open && <div>{T.open(open)}</div>}
      {skills && !skills.offline && (tasks > 0 || alerts > 0) && <div>{T.work(tasks, skills.approvals_count || 0, alerts, red)}</div>}
      {urgent && i === 0 && <div className="text-[12px] text-rose-700">{T.top(clip(urgent))}</div>}
      {!open && !skills && <div className="text-slate-400">{T.loading}</div>}
      <div className="text-slate-500">{T.ask}</div>
    </div>
  );
}

/* A plain greeting ("hi", "hello", "សួស្តី", "你好" …) — answered locally, at once. */
export const isGreetingText = (m) =>
  /^\s*(hi+|hello|hey|hiya|yo|good (morning|afternoon|evening)|morning|សួស្តី|ជំរាបសួរ|អរុណសួស្តី|你好|您好|嗨|哈喽)[\s!.,?។！。]*$/i.test(String(m || ""));

const egovHi = (E) => E.hi.replace("{n}", new Set(EGOV_CARDS.map((c) => c.title)).size);

const HELLO = [
  (n, r) => `Hi! I'm the ${n} — I look after ${r}. Ask me about anything open today, or tap a chip.`,
  (n, r) => `សួស្តី! ខ្ញុំជា ${n} — ខ្ញុំមើលការខុសត្រូវ ${r}។ សួរខ្ញុំអំពីការងារថ្ងៃនេះ ឬចុចប៊ូតុងខាងក្រោម។`,
  (n, r) => `您好！我是 ${n}，负责${r}。可以问我今天的待办事项，或点击下方按钮。`,
];
export function greetingReply(slug, name, langCode, message) {
  if (slug === "egov") {
    const E = EGOV[/[\u1780-\u17FF]/.test(message || "") ? "km" : /[\u4E00-\u9FFF]/.test(message || "") ? "zh" : egovLang(langCode)];
    return `${egovHi(E)} ${E.ask}`;
  }
  const i = /[\u1780-\u17FF]/.test(message || "") ? 1 : /[\u4E00-\u9FFF]/.test(message || "") ? 2 : L(langCode);
  return HELLO[i](name, (ROLE[slug] || [])[i] || "");
}
