/* YTM PA skills (2026-12-22, the HR / CSR method). Each skill reads the SAME demo store the YTM pages use
 * (ytm/ytmStore getYtm, Machine Management mmOf, the TV board rules, the YAI suggestion), so the PA's figures
 * match the screens: Dashboard, Machine Management (request, TV board, needle control, spare parts, purchase),
 * Repair, Routine Maintenance (calendar), oil leaks, changeovers, machine look-up. Six languages, every answer
 * with an Open → link. Fake demo data only; no outside AI. */
import { skillAnswer, bulletsOf, clip } from "../pa-skill-answer";
import { T, vocab } from "./ytm-i18n";

const B = "/ytm";
let mods = null;
const load = async () => {
  if (mods) return mods;
  const [st, seed, mm, sug, board, plan] = await Promise.all([import("../../ytm/ytmStore"), import("../../ytm/ytmSeed"), import("../../ytm/YtmMachineMgmt"), import("../../ytm/ytmSuggest"), import("../../ytm/YtmBoard"), import("../../ytm/ytmPlan")]);
  mods = { st, seed, mm, sug, board, plan };
  return mods;
};
const day = (t) => new Date(t).toLocaleDateString("en-CA");
const dm = (t) => new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
const L = bulletsOf(T);
const lineNo = (t) => { const m = String(t).match(/(?:line|ខ្សែ(?:សង្វាក់)?|线|chuyền|linya|barisan|talian)\s*(?:no\.?\s*)?(\d{1,2})|(\d{1,2})\s*(?:号线|线)/i); return m ? `Line ${m[1] || m[2]}` : null; };

const SK = {
  async overview(lang) {
    const { st, mm } = await load(); const s = st.getYtm(); const c = st.ytmCounts(); const m = mm.mmOf(s);
    const open = st.openRepairs(); const wait = open.filter((r) => r.status === "Waiting Repair").length;
    const req = m.mreqs.filter((r) => r.status !== "Done").length;
    const lines = [`Oil leak reports open: ${c["Oil leak reports"]}`, `Needle quarantine: ${m.issues.filter((x) => x.status === "Quarantine").length}`, `Spare parts below minimum: ${m.spares.filter((p) => p.qty < p.min).length}`];
    return { text: `🛠️ **${T(lang, "overview", { total: s.machines.length, down: open.length, wait, rep: open.length - wait, late: c["Late maintenance alerts"], week: c["Maintenance schedule"], req })}**\n${L(lang, lines)}`, fn: "YTM Dashboard", path: `${B}/dashboard` };
  },
  async downtime(lang) {
    const { st, seed } = await load(); const open = st.openRepairs(); const now = Date.now();
    const wait = open.filter((r) => r.status === "Waiting Repair").length;
    const xs = open.map((r) => `${r.machine} · ${r.line} ${r.station} · ${(seed.PROB[r.problem] || {}).en || r.problem} · ${r.status} ${st.mins(now - r.reportedAt)} min${r.mechanic ? ` · mechanic ${r.mechanic}` : ""}`);
    return { text: `🔴 **${T(lang, "downtime", { n: open.length, wait, rep: open.length - wait })}**\n${L(lang, xs, 10)}`, fn: "Repair Machine", path: `${B}/dashboard` };
  },
  async queue(lang) {
    const { st, seed } = await load(); const q = st.openRepairs().filter((r) => r.status === "Waiting Repair"); const now = Date.now();
    const xs = q.map((r) => `${r.machine} · ${r.line} ${r.station} · ${(seed.PROB[r.problem] || {}).en || r.problem} · ${st.mins(now - r.reportedAt)} min · reported by ${r.reporter}`);
    return { text: `⏳ **${T(lang, "queue", { n: q.length })}**\n${L(lang, xs, 10)}`, fn: "Repair Machine", path: `${B}/mechanic/repair` };
  },
  async today(lang) {
    const { st, seed } = await load(); const s = st.getYtm(); const t0 = st.today0();
    const done = s.repairs.filter((r) => r.status === "Completed" && r.reportedAt >= t0);
    const open = st.openRepairs().length;
    const avg = done.length ? Math.round(done.reduce((a, r) => a + (r.completedAt - r.reportedAt), 0) / done.length / 60000) : 0;
    const by = {}; done.forEach((r) => { const k = (seed.PROB[r.problem] || {}).en || r.problem; by[k] = (by[k] || 0) + 1; });
    const xs = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`);
    return { text: `🔧 **${T(lang, "today", { done: done.length, open, avg })}**\n${L(lang, xs, 8)}`, fn: "Repair report", path: `${B}/report/repair-ticket-list` };
  },
  async problems(lang) {
    const { st, seed } = await load(); const s = st.getYtm(); const t = st.today0() - 30 * 864e5;
    const rs = s.repairs.filter((r) => r.reportedAt >= t);
    const by = {}; rs.forEach((r) => { const k = (seed.PROB[r.problem] || {}).en || r.problem; if (!by[k]) by[k] = { n: 0, min: 0 }; by[k].n += 1; by[k].min += r.completedAt ? (r.completedAt - r.reportedAt) / 60000 : 0; });
    const xs = Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k}: ${v.n} tickets · ${Math.round(v.min)} min`);
    return { text: `📊 **${T(lang, "problems", { n: rs.length })}**\n${L(lang, xs, 8)}`, fn: "Machine problem report", path: `${B}/report/machine-problem-report` };
  },
  async pmLate(lang) {
    const { st, seed } = await load(); const s = st.getYtm(); const t0 = st.today0();
    const late = s.machines.filter((m) => st.pmState(m) === "Late").map((m) => ({ m, d: Math.round((t0 - st.nextPm(m).getTime()) / 864e5) })).sort((a, b) => b.d - a.d);
    const xs = late.map(({ m, d }) => `${m.no} · ${(seed.SUB[m.sub] || {}).en || m.sub} · ${m.line} ${m.station} · PM due ${day(st.nextPm(m))} · late by ${d} days`);
    return { text: `⚠️ **${T(lang, "pmLate", { n: late.length })}**\n${L(lang, xs, 10)}`, fn: "Routine Maintenance", path: `${B}/mechanic/maintenance` };
  },
  async pmDue(lang) {
    const { st, seed } = await load(); const s = st.getYtm();
    const k = (xs) => s.machines.filter((m) => xs.includes(st.pmState(m)));
    const today = k(["Today"]), week = k(["Today", "This Week"]), month = k(["Today", "This Week", "This Month"]);
    const xs = week.sort((a, b) => st.nextPm(a) - st.nextPm(b)).map((m) => `${m.no} · ${(seed.SUB[m.sub] || {}).en || m.sub} · ${m.line} ${m.station} · PM due ${day(st.nextPm(m))}`);
    return { text: `🗓️ **${T(lang, "pmDue", { today: today.length, week: week.length, month: month.length, late: k(["Late"]).length })}**\n${L(lang, xs, 10)}`, fn: "Routine Maintenance calendar", path: `${B}/mechanic/maintenance` };
  },
  async oil(lang) {
    const { st } = await load(); const s = st.getYtm(); const open = s.oil.filter((o) => o.status !== "Completed");
    const xs = open.map((o) => `${o.id} · ${o.machine} · ${o.line || ""} ${o.station || ""} · ${o.problem} · reported by ${o.reporter}`);
    return { text: `🛢️ **${T(lang, "oil", { n: open.length, all: s.oil.length })}**\n${L(lang, xs)}`, fn: "Oil leak report", path: `${B}/report/machine-oil-leak-problem-report` };
  },
  async mreq(lang, t) {
    const { st, mm, sug } = await load(); const s = st.getYtm(); const m = mm.mmOf(s);
    const open = m.mreqs.filter((r) => r.status !== "Done"); const ln = lineNo(t);
    const row = (r) => `${r.id} · ${r.line} ${r.station} · ${sug.typeCode(r.sub)} · ${r.style} · ${r.status} · need by ${dm(r.need)}`;
    if (ln) {
      const xs = open.filter((r) => r.line === ln); const b = (xs[0] || m.mreqs.find((r) => r.line === ln) || {}).building;
      const sp = (m.styles || {})[`${b}|${ln}`] || {};
      // by style, then by machine type — the "By line & style" view of the Machine request page
      const bySt = {}; xs.forEach((r) => { const k = r.style || "—"; (bySt[k] = bySt[k] || {}); bySt[k][r.sub] = (bySt[k][r.sub] || 0) + 1; });
      const plan = sug.stockPlan(s, m, st.today0()); const src = {}; xs.forEach((r) => { const a = plan.alloc[r.id]; if (a) src[a.kind] = (src[a.kind] || 0) + 1; });
      const NM = { wh: "warehouse", change: "changeover", borrow: "borrow", borrowed: "borrowed", buy: "buy", rent: "rent", order: "on order" };
      const head = Object.entries(bySt).map(([k, t]) => `${k}: ${Object.values(t).reduce((a, n) => a + n, 0)} machines — ${Object.entries(t).sort((a, c) => c[1] - a[1]).map(([sub, n]) => `${n} × ${sug.typeCode(sub)}`).join(", ")}`);
      if (Object.keys(src).length) head.push(`Stock: ${Object.entries(src).map(([k, n]) => `${NM[k] || k} ${n}`).join(" · ")}`);
      return { text: `🧵 **${T(lang, "mreqLine", { line: ln, n: xs.length, run: sp.running || "—", next: sp.next || "—", start: sp.start ? dm(sp.start) : "—" })}**\n${L(lang, [...head, ...xs.map(row)], 18)}`, fn: "Machine request", path: `${B}/machine-request` };
    }
    const by = {}; open.forEach((r) => { by[r.line] = (by[r.line] || 0) + 1; });
    const xs = Object.entries(by).sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true })).map(([k, n]) => { const r = open.find((x) => x.line === k); return `${k}: ${n} machines · ${r.style} · need by ${dm(r.need)}`; });
    const n = (k) => open.filter((r) => r.status === k).length;
    return { text: `🧵 **${T(lang, "mreq", { n: open.length, rq: n("Requested"), as: n("Mechanic Assigned"), mv: n("Moved") })}**\n${L(lang, xs, 10)}`, fn: "Machine request", path: `${B}/machine-request` };
  },
  async needle(lang) {
    const { st, mm } = await load(); const m = mm.mmOf(st.getYtm()); const t0 = st.today0();
    const today = m.issues.filter((x) => x.at >= t0); const q = m.issues.filter((x) => x.status === "Quarantine");
    const q3 = q.filter((x) => x.at < t0 - 2 * 864e5).length;
    const xs = [...q.map((x) => `${x.id} · ${x.line} ${x.station} · ${x.needle} · quarantine · piece missing · ${dm(x.at)}`), ...m.needleStock.filter((n) => n.qty < n.min).map((n) => `${n.name}: ${n.qty} in stock · minimum ${n.min}`)];
    return { text: `🪡 **${T(lang, "needle", { n: today.length, q: q.length, q3, low: m.needleStock.filter((n) => n.qty < n.min).length })}**\n${L(lang, xs)}`, fn: "Needle control", path: `${B}/needle-control` };
  },
  async spares(lang) {
    const { st, mm } = await load(); const m = mm.mmOf(st.getYtm()); const low = m.spares.filter((p) => p.qty < p.min);
    const xs = low.map((p) => `${p.code} ${p.name} · ${p.qty} ${p.unit} in stock · minimum ${p.min} · bin ${p.bin}`);
    return { text: `🔩 **${T(lang, "spares", { n: low.length, all: m.spares.length })}**\n${L(lang, xs)}`, fn: "Spare parts", path: `${B}/spare-parts` };
  },
  async purchase(lang) {
    const { st, mm } = await load(); const m = mm.mmOf(st.getYtm());
    const xs = m.prs.map((p) => `${p.id} · ${p.kind} · ${p.items.map((i) => `${i.qty} × ${i.name}`).join(", ")} · $${p.items.reduce((a, i) => a + i.qty * i.price, 0).toFixed(2)} · ${p.status}${p.po ? ` · ${p.po}` : ""}`);
    return { text: `🧾 **${T(lang, "purchase", { n: m.prs.length, open: m.prs.filter((p) => p.status !== "Received").length, rcv: m.prs.filter((p) => p.status === "Received").length })}**\n${L(lang, xs)}`, fn: "Purchase", path: `${B}/purchase` };
  },
  async plan(lang) {
    // the Machine request page's plan: sections 2 + 4 (same machinePlan, so the figures match that screen)
    const { st, mm, plan } = await load(); const s = st.getYtm(); const p = plan.machinePlan(s, mm.mmOf(s), st.today0());
    const need = p.rows.filter((r) => r.total > 0); const gap = need.filter((r) => r.gap > 0);
    const ST = { short: "short", decide: "to decide", planned: "planned", covered: "covered" };
    const xs = [...gap.map((r) => `${plan.typeCode(r.sub)} ${plan.shortName(r.sub)}: in use ${r.inUse} · next +${r.next}${r.then ? ` · then +${r.then}` : ""} · inside the factory ${r.internal + r.idle} · gap ${r.gap} → ${ST[r.status] || r.status}${r.status === "short" || r.status === "decide" ? ` ${r.statusN}` : ""} · YAI: internal ${r.yai.internal}, borrow ${r.yai.borrow}, rent ${r.yai.rent}, buy ${r.yai.buy}`),
      ...p.weeks.map((w) => `${w.label}: internal ${w.internal} · borrow ${w.borrow} · rent ${w.rent} · buy ${w.buy} · total ${w.total}`)];
    const n = (k) => need.reduce((a, r) => a + r[k], 0);
    return { text: `🗓️ **${T(lang, "plan", { next: n("next"), d1: p.d1, then: n("then"), d2: p.d2, gap: n("gap"), types: gap.length, undec: p.rows.reduce((a, r) => a + (r.status === "short" || r.status === "decide" ? r.statusN : 0), 0), int: p.tot.internal, bor: p.tot.borrow, rent: p.tot.rent, buy: p.tot.buy })}**\n${L(lang, xs, 14)}`, fn: "Machine request", path: `${B}/machine-request` };
  },
  async suggest(lang) {
    const { st, mm, sug } = await load(); const s = st.getYtm(); const items = sug.machineSuggestions(s, mm.mmOf(s), st.today0());
    const short = items.filter((x) => x.kind === "short");
    // the Machine request page's stock check strip — same stockPlan, so the figures match that screen
    const plan = sug.stockPlan(s, mm.mmOf(s), st.today0());
    const rows = plan.groups.map((g) => ({ g, sh: g.reqs.length - g.picked - g.change })).filter((x) => x.sh > 0).sort((a, b) => b.sh - a.sh);
    const yai = (g) => [g.idleUse ? `borrow ${g.idleUse}` : "", g.buy ? `buy ${g.buy}` : "", g.rent ? `rent ${g.rent}` : "", g.borrowed ? `${g.borrowed} borrowed` : "", g.ordered ? `${g.ordered} on order` : ""].filter(Boolean).join(" + ") || "covered";
    const stock = rows.map(({ g, sh }) => `Stock check ${sug.typeCode(g.sub)}: requested ${g.reqs.length} · warehouse ${g.picked} · changeover ${g.change} · short ${sh} → ${yai(g)}`);
    const xs = [...stock, ...items.filter((x) => x.kind !== "short" || !rows.length).map((x) => x.text)];
    return { text: `💡 **${T(lang, "suggest", { short: short.length, buy: short.reduce((a, x) => a + x.buy, 0), rent: short.reduce((a, x) => a + x.rent, 0), ok: items.length - short.length })}**\n${L(lang, xs)}\nBuy ≈ $${sug.PRICE.buy} each · rent ≈ $${sug.PRICE.rentMonth} / month`, fn: "TV board", path: `${B}/machine-board` };
  },
  async board(lang) {
    const { st, mm, board } = await load(); const s = st.getYtm(); const b = board.boardStats(s, mm.mmOf(s));
    const by = {}; b.outList.forEach((x) => { by[x.line] = (by[x.line] || 0) + 1; });
    const xs = Object.entries(by).map(([k, n]) => `${k}: ${n} machines to warehouse`);
    return { text: `📺 **${T(lang, "board", { total: b.total, run: b.run, red: b.red, yel: b.yel, out: b.out })}**\n${L(lang, xs)}`, fn: "TV board", path: `${B}/machine-board` };
  },
  async change(lang) {
    const { st, mm } = await load(); const m = mm.mmOf(st.getYtm()); const live = m.change.plans.filter((p) => p.status !== "Done");
    const xs = live.map((p) => `${p.id} · ${p.line} · ${p.style} · ${dm(p.date)} · ${p.out.length} off the line, ${p.in.length} into the line`);
    return { text: `🔁 **${T(lang, "change", { n: live.length, out: live.reduce((a, p) => a + p.out.length, 0), in: live.reduce((a, p) => a + p.in.length, 0) })}**\n${L(lang, xs)}`, fn: "Pre-production plans", path: `${B}/pre-production-plans` };
  },
  async machine(lang, t, raw) {
    const { st, seed } = await load(); const no = (String(raw).match(/TF-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3,5}/i) || [""])[0].toUpperCase();
    const m = st.findMachine(no);
    if (!m) return { text: `🔎 **${T(lang, "noMachine", { no })}**`, fn: "Machines", path: `${B}/mechanic/machines` };
    const s = st.getYtm(); const rs = s.repairs.filter((r) => r.machine === m.no);
    const xs = [`${m.brand} ${m.model} · serial ${m.serial} · owned ${m.owned}`, `Last PM ${m.lastPm} · next PM ${day(st.nextPm(m))} (${st.pmState(m)})`, `Repairs: ${rs.length} tickets${rs.length ? ` · last ${day(rs[rs.length - 1].reportedAt)} ${(seed.PROB[rs[rs.length - 1].problem] || {}).en || ""}` : ""}`];
    return { text: `🔎 **${T(lang, "machine", { no: m.no, type: (seed.SUB[m.sub] || {}).en || m.sub, place: st.placeEn(m), state: m.state })}**\n${L(lang, xs)}`, fn: "Machine info", path: `${B}/mechanic/machines/info?m=${encodeURIComponent(m.no)}` };
  },
  async inventory(lang) {
    const { st, seed } = await load(); const s = st.getYtm(); const ms = s.machines.filter((m) => m.usage !== "Scrap");
    const sew = ms.filter((m) => ["A", "B", "C"].includes(m.building) && /^Line/.test(m.line)).length, wh = ms.filter((m) => m.building === "WH").length;
    const by = {}; ms.forEach((m) => { const k = (seed.SUB[m.sub] || {}).en || m.sub; by[k] = (by[k] || 0) + 1; });
    const xs = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`);
    return { text: `🏭 **${T(lang, "inventory", { n: ms.length, sew, wh, other: ms.length - sew - wh })}**\n${L(lang, xs, 10)}`, fn: "Machines", path: `${B}/mechanic/machines` };
  },
};

const ROUTES = [
  [/\btf-[a-z0-9]+(?:-[a-z0-9]+)*-\d{3,5}\b/, "machine"],
  [/machine plan|adding plan|weekly plan|machine adding|next requirement|requirement|ផែនការ(?:បន្ថែម)?ម៉ាស៊ីន|ផែនការប្រចាំសប្តាហ៍|តម្រូវការបន្ទាប់|设备计划|加机计划|每周计划|后续需求|kế hoạch (?:thêm )?máy|kế hoạch tuần|nhu cầu tiếp theo|plano ng (?:dagdag na )?makina|lingguhang plano|pelan (?:tambah )?mesin|pelan mingguan|keperluan seterusnya/, "plan"],
  [/yai suggest|suggestion|advice|buy or rent|rent or buy|need to (buy|rent)|should (we|i) (buy|rent)|not enough machine|short(age)? of machine|machines? short|ការណែនាំ|ទិញ\s*ឬ\s*ជួល|ខ្វះម៉ាស៊ីន|建议|买还是租|租还是买|不够|gợi ý|mua hay thuê|thiếu máy|mungkahi|bumili o umupa|kulang na makina|cadangan|beli atau sewa|kekurangan mesin/, "suggest"],
  [/tv board|machine board|\bboard\b|ក្តារ|看板|bảng tv|papan tv/, "board"],
  [/changeover|change ?over|style change|ប្តូរម៉ូដ|换款|chuyển mã|pagpapalit ng estilo|pertukaran gaya/, "change"],
  [/machine request|new machine|request(ed)? machine|machines? (for|per|by) (the )?(new )?(style|line)|new style|ស្នើសុំម៉ាស៊ីន|ម៉ាស៊ីនថ្មី|机器申请|新机器|新款|yêu cầu máy|máy mới|hiling na makina|bagong makina|permintaan mesin|mesin baharu/, "mreq"],
  [/needle|ម្ជុល|针|\bkim\b|karayom|jarum/, "needle"],
  [/\boil\b|ប្រេង|油|\bdầu\b|langis|minyak/, "oil"],
  [/spare|\bparts?\b|គ្រឿងបន្លាស់|备件|零件|phụ tùng|piyesa|alat ganti/, "spares"],
  [/purchase|\bprs?\b|\bpos?\b|ការទិញ|សំណើទិញ|采购|mua hàng|đề nghị mua|pagbili|pembelian/, "purchase"],
  [/(late|overdue|missed|behind).{0,30}(maint|\bpm\b|service)|(maint|\bpm\b|service).{0,30}(late|overdue)|not yet complete|ថែទាំ.{0,20}(យឺត|ហួស)|(យឺត|ហួស).{0,20}ថែទាំ|保养.{0,6}(逾期|过期|超期)|(逾期|过期).{0,6}保养|bảo trì.{0,20}trễ|trễ.{0,20}bảo trì|huli.{0,30}(maintenance|pm)|lewat.{0,30}penyelenggaraan|penyelenggaraan.{0,30}lewat/, "pmLate"],
  [/maint|\bpm\b|calendar|servic|ថែទាំ|保养|维护|bảo trì|penyelenggaraan/, "pmDue"],
  [/queue|waiting (for )?(a )?(repair|mechanic)|waiting repair|no mechanic|រង់ចាំជួសជុល|រង់ចាំជាង|等待维修|等机修|排队|chờ sửa|chờ thợ|naghihintay|menunggu (baiki|mekanik)/, "queue"],
  [/repair(s|ed)? today|fixed today|done today|finished today|average (repair|downtime)|mttr|repair time|ជួសជុល.{0,20}ថ្ងៃនេះ|今天.{0,6}(维修|修)|(维修|修).{0,6}今天|sửa.{0,20}hôm nay|naayos.{0,20}ngayon|(pembaikan|dibaiki).{0,20}hari ini/, "today"],
  [/problem|cause|reason|why .*(break|down)|most common|បញ្ហា|问题|原因|vấn đề|nguyên nhân|lỗi|problema|sanhi|masalah|punca/, "problems"],
  [/\bdown\b|downtime|broken|repair|breakdown|stopped|not working|ខូច|ជួសជុល|停机|坏|维修|hỏng|\bsửa|\bsira\b|ayos|pagkukumpuni|rosak|baiki|pembaikan/, "downtime"],
  [/how many machines|machine count|total machines|inventory|machines? (do we|we) have|warehouse|ម៉ាស៊ីនប៉ុន្មាន|ម៉ាស៊ីនសរុប|多少台|几台|机器总数|bao nhiêu máy|tổng số máy|ilang makina|berapa (buah )?mesin/, "inventory"],
  [/overview|summary|status|today|dashboard|សង្ខេប|ថ្ងៃនេះ|概况|总结|今天|今日|tổng quan|hôm nay|buod|ngayon|ringkasan|hari ini/, "overview"],
];
const route = (t) => (ROUTES.find(([re]) => re.test(t)) || [])[1] || null;

const CFG = { pa: "ytm", pageName: "YTM — Machine Management", T, vocab, route, skills: SK, overview: "overview", factsKeys: ["overview", "downtime", "pmDue", "pmLate", "mreq", "needle", "spares", "purchase", "suggest", "plan", "board"] };
export const ytmPaAnswer = (message, history, uiLang) => skillAnswer(CFG, message, history, uiLang);
export const ytmRoute = route;
if (typeof window !== "undefined") window.__yaiYtmPa = { ask: (q, l) => ytmPaAnswer(q, [], l || "en"), route };
export { clip };
