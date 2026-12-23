/* Production PA skills — YWIP Flow (/dashboard/ywip), the live sewing lines (/dashboard/4dp/line/L01…L07),
 * the 4DP Line Plan and the YPI cut plan. Every figure comes from the screen data those pages show
 * (POST /api/m1/sim/view); see ../pa-sim-skills.js for the method. Fake demo data. */
import { makeDeptPa, simView, tile, tiles, rowsOf, num, clip, byCol, bullets, kvLine, thisMonth } from "../pa-sim-skills";
import { lineOf } from "../pa-skill-kit";

const flow = () => simView("fc", "ywip-flow");
const LINES = ["L01", "L02", "L03", "L04", "L05", "L06", "L07"];
const live = (l) => simView("4dp", "line-live", { line: l });
const allLive = async () => (await Promise.all(LINES.map(live))).filter(Boolean);
const linePlan = () => simView("4dp", "line-plan", { month: thisMonth() });
const station = (f, from, to) => rowsOf(f).filter((r) => Number(r.no) >= from && Number(r.no) <= to);
const stLine = (r) => `${r.no} ${r.station} · ${r.status} · ${clip(r.headline, 80)}${r.figures ? ` · ${clip(r.figures, 90)}` : ""}`;
const notGreen = (rs) => rs.filter((r) => r.status && r.status !== "green");
const L = (x) => (/^L\d\d$/.test(x) ? x : `L${String(x).replace(/\D/g, "").padStart(2, "0")}`);

const behind = (x) => Number(x.output_now) < Number(x.target_now);
const lineRow = (x) => `${x.line} · ${x.order || "—"} ${x.garment || ""} · output so far ${num(x.output_now)} / target so far ${num(x.target_now)} · efficiency ${x.efficiency || "—"} · defects today ${num(x.defects)} · machines down ${num(x.machines_down)}${behind(x) ? " · behind target" : ""}`;

const skills = [
  {
    key: "machines", fn: "Sewing lines live", path: "/4dp/line/L01",
    re: /machine|breakdown|down\b|mechanic|ម៉ាស៊ីន|设备|机器|máy|makina|mesin/,
    async run() {
      const ls = await allLive(); if (!ls.length) return null;
      const down = ls.reduce((s, x) => s + (Number(x.machines_down) || 0), 0); const off = ls.reduce((s, x) => s + (Number(x.offline_machines) || 0), 0);
      return {
        head: `🛠️ **Machines on the lines** — machines down: ${down} · machines offline: ${off}`,
        body: bullets(ls.map((x) => `${x.line} · machines down ${num(x.machines_down)} · machines offline ${num(x.offline_machines)} · operators ${num(x.operators)} · ${x.layout_name || ""}`), 8),
      };
    },
  },
  {
    key: "quality", fn: "Sewing lines live", path: "/4dp/line/L01",
    re: /defect|quality|reject|end.of.line|qc\b|ពិការភាព|គុណភាព|疵点|质量|lỗi|chất lượng|depekto|kalidad|kecacatan|kualiti/,
    async run() {
      const [ls, f] = await Promise.all([allLive(), flow()]); if (!ls.length) return null; const eol = rowsOf(f).find((r) => Number(r.no) === 19);
      const d = ls.reduce((s, x) => s + (Number(x.defects) || 0), 0);
      return {
        head: `✅ **Line quality** — defects today: ${d} on ${ls.length} lines`,
        body: `${bullets(ls.sort((a, b) => b.defects - a.defects).map((x) => `${x.line} · defects today ${num(x.defects)} · ${x.order || "—"} ${x.garment || ""}`), 8)}${eol ? `\n\n19 ${eol.station}: ${clip(eol.headline, 90)} · ${clip(eol.figures, 100)}` : ""}`,
      };
    },
  },
  {
    key: "shipping", fn: "YWIP Flow", path: "/ywip",
    re: /ex-?factory|ship|finished.goods|container|sail|transit|export|ដឹកចេញ|出货|出厂|xuất|padala|hantar/,
    async run() {
      const f = await flow(); if (!f) return null;
      const rs = station(f, 27, 32);
      return { head: `🚢 **Shipping out** — stations needing attention: ${notGreen(rs).length} of ${rs.length}`, body: bullets(rs.map(stLine), 6) };
    },
  },
  {
    key: "cutting", topic: "Cutting throughput", fn: "YWIP Flow", path: "/ywip",
    re: /cutting|\bcut\b|lays?\b|marker|spread|relax|panel qc|កាត់|裁剪|裁片|cắt|pagputol|cut|potong/,
    count: async () => notGreen(station(await flow(), 7, 11)).length,
    async run() {
      const [f, cp] = await Promise.all([flow(), simView("ypi", "cut-plan")]); if (!f) return null;
      const rs = station(f, 7, 11);
      const st = byCol(rowsOf(cp), "status").map(([k, n]) => `${k} ${n}`).join(" · ");
      return {
        head: `✂️ **Cutting throughput** — pieces cut today: ${num(tile(f, "Pieces cut today"))} · rolls issued to cutting today: ${num(tile(f, "Rolls issued to cutting today"))} · stations needing attention: ${notGreen(rs).length}`,
        body: `${bullets(rs.map(stLine), 6)}${cp ? `\n\n${cp.title}: ${kvLine(tiles(cp))}${st ? ` · ${st}` : ""}` : ""}`,
      };
    },
  },
  {
    key: "finishing", topic: "Finishing throughput", fn: "YWIP Flow", path: "/ywip",
    re: /finish|press|iron|fold|pack|carton|final check|humidity|wash|បញ្ចប់|វេចខ្ចប់|后整|包装|hoàn thiện|đóng gói|tapos|pag-iimpake|kemasan|bungkus/,
    count: async () => notGreen(station(await flow(), 19, 26)).length,
    async run() {
      const f = await flow(); if (!f) return null;
      const rs = station(f, 19, 26);
      return { head: `📦 **Finishing throughput** — stations needing attention: ${notGreen(rs).length} of ${rs.length}`, body: bullets(rs.map(stLine), 8) };
    },
  },
  {
    key: "plan", topic: "Today's production plan", fn: "Line Plan", path: "/4dp/line-plan",
    re: /production plan|\bplan\b|schedule|today'?s plan|what .*(running|making)|target per day|ផែនការ|计划|kế hoạch|plano|pelan|rancangan/,
    count: async () => rowsOf(await linePlan()).filter((r) => r.status === "running today").length,
    async run(t) {
      const p = await linePlan(); if (!p) return null;
      const want = lineOf(t);
      let run = rowsOf(p).filter((r) => r.status === "running today");
      if (want) run = run.filter((r) => r.line === L(want.replace("Line-", "")));
      const target = run.reduce((s, r) => s + (Number(r.per_day) || 0), 0);
      const byF = byCol(run, "factory").map(([k, n]) => `${k} ${n}`).join(" · ");
      return {
        head: `📋 **Today's production plan** — line runs today: ${run.length}${want ? ` (${L(want.replace("Line-", ""))})` : ""} · target per day: ${num(target)} pcs`,
        body: `${kvLine(tiles(p))}${byF ? `\nBy factory: ${byF}` : ""}\n\n${bullets(run.sort((a, b) => `${a.factory}${a.line}`.localeCompare(`${b.factory}${b.line}`)).map((r) => `${r.factory} ${r.line} · ${r.order} · ${r.customer} · ${r.garment} · ${num(r.per_day)} pcs a day · SMV ${r.smv} · ${r.start} → ${r.end}`), 12)}`,
      };
    },
  },
  {
    key: "wip", topic: "WIP by line", fn: "Sewing lines live", path: "/4dp/line/L01",
    re: /\bwip\b|by line|line output|output|behind|efficien|hanger|line \d|ខ្សែ|产线|产量|在制|chuyền|sản lượng|linya|barisan|talian|keluaran/,
    count: async () => (await allLive()).filter(behind).length,
    async run(t) {
      const want = lineOf(t);
      const one = want && L(want.replace("Line-", ""));
      const [all, f] = await Promise.all([one && LINES.includes(one) ? live(one).then((x) => [x].filter(Boolean)) : allLive(), want ? null : flow()]); // one line asked: one screen
      const ls = all.filter((x) => !want || x.line === one);
      if (!ls.length) return null;
      const sew = rowsOf(f).find((r) => Number(r.no) === 18); const trol = rowsOf(f).find((r) => Number(r.no) === 16);
      const out = ls.reduce((s, x) => s + (Number(x.output_now) || 0), 0); const tgt = ls.reduce((s, x) => s + (Number(x.target_now) || 0), 0);
      return {
        head: `🧵 **WIP by line** — lines behind target: ${ls.filter(behind).length} of ${ls.length} · output so far ${num(out)} / target so far ${num(tgt)} pcs`,
        body: `${bullets(ls.map(lineRow), 8)}${sew && !want ? `\n\n18 ${sew.station}: ${clip(sew.headline, 90)} · ${clip(sew.figures, 140)}` : ""}${trol && !want ? `\n16 ${trol.station}: ${clip(trol.headline, 90)} · ${clip(trol.figures, 100)}` : ""}`,
        path: want ? `/4dp/line/${L(want.replace("Line-", ""))}` : "/ywip", fn: want ? `${L(want.replace("Line-", ""))} live` : "YWIP Flow",
      };
    },
  },
  {
    key: "status", topic: "Production status", fn: "YWIP Flow", path: "/ywip",
    re: /production status|status|overview|summary|ywip|flow|station|bottleneck|ស្ថានភាព|状态|概况|瓶颈|tình trạng|tổng quan|katayuan|buod|status|gambaran|\bproduction\b|ផលិតកម្ម|生产|sản xuất|produksyon|pengeluaran/,
    count: async () => notGreen(rowsOf(await flow())).length,
    async run() {
      const f = await flow(); if (!f) return null;
      const rs = rowsOf(f); const bad = notGreen(rs);
      const st = byCol(rs, "status").map(([k, n]) => `${k} ${n}`).join(" · ");
      return {
        head: `🏭 **Production status** — stations needing attention: ${bad.length} of ${rs.length} (${st})`,
        body: `${kvLine(tiles(f))}\n\n${bullets(bad.sort((a, b) => (a.status === "red" ? -1 : 1) - (b.status === "red" ? -1 : 1)).map(stLine), 10)}`,
      };
    },
  },
];

export const productionPa = makeDeptPa({ slug: "production", pageName: "Production — YWIP & sewing lines", skills, overview: "status",
  urgent: async () => { const r = rowsOf(await flow()).find((x) => x.status === "red"); return r ? `${r.no} ${r.station} — ${clip(r.headline, 90)}` : ""; } });
if (typeof window !== "undefined") window.__yaiProductionPa = productionPa;
