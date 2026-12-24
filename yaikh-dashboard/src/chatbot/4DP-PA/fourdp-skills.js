/* 4DP PA skills — Master Plan, Unit Plan, Line Plan, Section Plan, TEC TV, MRP TV and the live lines
 * (/dashboard/4dp/…). Every figure comes from the screen data those pages show (POST /api/m1/sim/view);
 * see ../pa-sim-skills.js for the method. Fake demo data. */
import { makeDeptPa, simView, tile, tiles, rowsOf, num, clip, byCol, bullets, kvLine, thisMonth, dayNo, todayNo } from "../pa-sim-skills";
import { lineOf } from "../pa-skill-kit";

const V = (view, monthly = true) => simView("4dp", view, monthly ? { month: thisMonth() } : {});
const LINES = ["L01", "L02", "L03", "L04", "L05", "L06", "L07"];
const L = (x) => `L${String(x).replace(/\D/g, "").padStart(2, "0")}`;
const statusLine = (rows, col = "status", n = 8) => byCol(rows, col, n).map(([k, n2]) => `${clip(k, 60)} ${n2}`).join(" · ");

/** Per line: the last planned end date and the runs starting soon (Line Plan rows). */
function lineLoad(rows) {
  const t = todayNo();
  return LINES.map((l) => {
    const rs = rows.filter((r) => r.line === l && r.status !== "finished");
    const last = rs.reduce((m, r) => Math.max(m, dayNo(r.end) || 0), 0);
    const lastTxt = rs.find((r) => dayNo(r.end) === last)?.end || "—";
    return { line: l, runs: rs.length, last, lastTxt, free: last && last - t < 14, soon: rs.filter((r) => r.status === "next" && dayNo(r.start) - t >= 0 && dayNo(r.start) - t <= 7) };
  });
}
const atRisk = (r) => r.status === "waiting for fabric" && dayNo(r.sewing_start) - todayNo() <= 14;
const exSoon = (r) => r.status !== "shipped" && dayNo(r.ex_factory) - todayNo() >= 0 && dayNo(r.ex_factory) - todayNo() <= 7;

const skills = [
  {
    key: "capacity", topic: "Capacity plan", fn: "Line Plan", path: "/4dp/line-plan",
    re: /capacity|new order|(take|accept)\b.{0,24}\border|free line|lines?\b.{0,12}\bfree|open line|loaded|load\b|សមត្ថភាព|产能|năng lực|kapasidad|kapasiti/,
    count: async () => lineLoad(rowsOf(await V("line-plan"))).filter((x) => x.free).length,
    async run() {
      const v = await V("line-plan"); if (!v) return null;
      const ld = lineLoad(rowsOf(v));
      return {
        head: `📊 **Capacity plan** — lines with open capacity within 14 days: ${ld.filter((x) => x.free).length} of ${ld.length}`,
        body: `${kvLine(tiles(v))}\n\n${bullets(ld.map((x) => `${x.line} · loaded until ${x.lastTxt} · ${x.runs} line runs${x.free ? " · open capacity within 14 days" : ""}`), 8)}`,
      };
    },
  },
  {
    key: "factory", topic: "Factory plan", fn: "Master Plan", path: "/4dp/master-plan",
    re: /factory plan|master plan|\brisk|(late|delayed) orders?|orders?\b.{0,20}\b(late|delay\w*|behind)|យឺត|延误|延迟|building|bldg|waiting for fabric|ផែនការរោងចក្រ|总计划|工厂计划|kế hoạch tổng|plano ng pabrika|pelan induk|pelan kilang/,
    count: async () => rowsOf(await V("master-plan")).filter(atRisk).length,
    async run() {
      const v = await V("master-plan"); if (!v) return null;
      const rs = rowsOf(v); const risk = rs.filter(atRisk).sort((a, b) => dayNo(a.sewing_start) - dayNo(b.sewing_start));
      return {
        head: `🏢 **Factory plan** — waiting for fabric, sewing within 14 days: ${risk.length} of ${num(tile(v, "Orders"))} orders`,
        body: `${kvLine(tiles(v))}\nBy status: ${statusLine(rs)}\nBy factory: ${byCol(rs, "factory").map(([k, n]) => `${k} ${n}`).join(" · ")}\n\n${bullets(risk.map((r) => `${r.order} · ${r.customer} · ${clip(r.style, 40)} · ${num(r.pieces)} pcs · sewing ${r.sewing_start} · ${r.factory}`), 8)}`,
      };
    },
  },
  {
    key: "sales", topic: "Sales situation", fn: "Master Plan", path: "/4dp/master-plan",
    re: /sales|customer|ex-?factory|ship|deliver|buyer|លក់|អតិថិជន|销售|客户|出厂|bán hàng|khách hàng|benta|customer|jualan|pelanggan/,
    count: async () => rowsOf(await V("master-plan")).filter(exSoon).length,
    async run() {
      const v = await V("master-plan"); if (!v) return null;
      const rs = rowsOf(v); const soon = rs.filter(exSoon).sort((a, b) => dayNo(a.ex_factory) - dayNo(b.ex_factory));
      const cust = {}; rs.forEach((r) => { const c = (cust[r.customer] = cust[r.customer] || { o: 0, p: 0, s: 0 }); c.o += 1; c.p += Number(r.pieces) || 0; if (r.status === "shipped") c.s += 1; });
      return {
        head: `💼 **Sales situation** — ex-factory in the next 7 days, not shipped yet: ${soon.length} orders`,
        body: `By customer:\n${bullets(Object.entries(cust).sort((a, b) => b[1].p - a[1].p).map(([k, c]) => `${k} · ${c.o} orders · ${num(c.p)} pcs · shipped ${c.s}`), 6)}\n\n${bullets(soon.map((r) => `${r.order} · ${r.customer} · ${clip(r.style, 40)} · ${num(r.pieces)} pcs · ex-factory ${r.ex_factory} · ${r.status}`), 8)}`,
      };
    },
  },
  {
    key: "planning", topic: "Planning situation", fn: "TEC TV", path: "/4dp/tec-tv",
    re: /planning|readiness|ready for line|preparation|pp meeting|pp sample|tec\b|unit plan|section plan|ការត្រៀម|准备|sẵn sàng|kahandaan|kesediaan/,
    count: async () => Number(tile(await V("tec-tv", false), "In preparation")) || 0,
    async run() {
      const [tec, unit, ta] = await Promise.all([V("tec-tv", false), V("unit-plan"), V("line-plan-ta")]);
      if (!tec) return null;
      const prep = rowsOf(tec).filter((r) => r.status !== "ready for line");
      return {
        head: `🗂️ **Planning situation** — styles in preparation: ${num(tile(tec, "In preparation"))} · ready for line: ${num(tile(tec, "Ready for line"))} of ${num(tile(tec, "Styles"))}`,
        body: `Unit Plan: ${kvLine(tiles(unit))}\nSection plan: ${statusLine(rowsOf(ta))}\n\n${bullets(prep.map((r) => `${r.order} · ${clip(r.style, 40)} · ${r.line} · sewing ${r.sewing_start} · PP sample ${r.pp_sample} · marker ${r.marker} · PP meeting ${r.pp_meeting}`), 10)}`,
      };
    },
  },
  {
    key: "arrivals", fn: "MRP TV", path: "/4dp/mrp-tv",
    re: /arriv|fabric coming|mrp tv|container|due today|មកដល់|到货|hàng về|pagdating|ketibaan/,
    async run() {
      const v = await V("mrp-tv", false); if (!v) return null;
      const near = rowsOf(v).filter((r) => /TODAY|TOMORROW/.test(String(r.day)));
      return { head: `🚚 **Arrivals to FC** — ${kvLine(tiles(v))}`, body: bullets(near.map((r) => `${r.day} · ${r.order} · ${r.customer} · ${clip(r.material, 55)}`), 10) };
    },
  },
  {
    key: "line", topic: "Line plan", fn: "Line Plan", path: "/4dp/line-plan",
    re: /line plan|\bline\b|\blines\b|running today|changeover|next style|starts?\b|next week|ខ្សែ|产线|chuyền|linya|barisan|talian/,
    count: async () => lineLoad(rowsOf(await V("line-plan"))).reduce((s, x) => s + x.soon.length, 0),
    async run(t) {
      const v = await V("line-plan"); if (!v) return null;
      const want = lineOf(t); const l = want ? L(want) : null;
      const rs = rowsOf(v).filter((r) => !l || r.line === l);
      const ld = lineLoad(rowsOf(v)).filter((x) => !l || x.line === l);
      const soon = ld.flatMap((x) => x.soon);
      const run = rs.filter((r) => r.status === "running today");
      return {
        head: `🧵 **Line plan**${l ? ` ${l}` : ""} — running today: ${run.length} · starting in the next 7 days: ${soon.length}`,
        body: `${kvLine(tiles(v))}\n\nRunning today:\n${bullets(run.map((r) => `${r.factory} ${r.line} · ${r.order} · ${r.garment} · ${num(r.per_day)} pcs a day · ${r.start} → ${r.end}`), l ? 10 : 7)}\n\nStarting in the next 7 days:\n${bullets(soon.map((r) => `${r.line} · ${r.order} · ${r.customer} · ${r.garment} · ${num(r.pieces)} pcs · starts ${r.start}`), 8)}`,
        path: l ? `/4dp/line/${l}` : "/4dp/line-plan", fn: l ? `${l} live` : "Line Plan",
      };
    },
  },
  {
    key: "overview", fn: "Master Plan", path: "/4dp/master-plan",
    re: /overview|summary|status|everything|4dp|ទិដ្ឋភាព|概况|tổng quan|buod|gambaran/,
    async run() {
      const [m, lp, tec] = await Promise.all([V("master-plan"), V("line-plan"), V("tec-tv", false)]);
      if (!m) return null;
      return {
        head: `🧭 **4DP overview** — waiting for fabric, sewing within 14 days: ${rowsOf(m).filter(atRisk).length} · ex-factory in the next 7 days: ${rowsOf(m).filter(exSoon).length} · in preparation: ${num(tile(tec, "In preparation"))}`,
        body: [`Master Plan: ${kvLine(tiles(m))}`, `By status: ${statusLine(rowsOf(m))}`, `Line Plan: ${kvLine(tiles(lp))}`, `TEC TV: ${kvLine(tiles(tec))}`].join("\n"),
      };
    },
  },
];

export const fourdpPa = makeDeptPa({ slug: "4dp", pageName: "4DP planning", skills, overview: "overview",
  urgent: async () => { const r = rowsOf(await V("master-plan")).filter(atRisk).sort((a, b) => dayNo(a.sewing_start) - dayNo(b.sewing_start))[0]; return r ? `${r.order} — waiting for fabric, sewing ${r.sewing_start} (${r.factory})` : ""; } });
if (typeof window !== "undefined") window.__yai4dpPa = fourdpPa;
