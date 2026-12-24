/* MRP PA skills — MRP screens (/dashboard/mrp/…) and the FC fabric store it owns (/dashboard/fc/…), plus the YPI
 * BOM Status. Every figure comes from the screen data those pages show (POST /api/m1/sim/view); see
 * ../pa-sim-skills.js for the method. Fake demo data. */
import { makeDeptPa, simView, tile, tiles, rowsOf, num, clip, byCol, bullets, kvLine, thisMonth } from "../pa-sim-skills";

const M = (view) => simView("mrp", view, { month: thisMonth() });
const MD = (view) => simView("mrp", view); // daily screens
const FC = (view) => simView("fc", view);
const statusLine = (rows, col = "status", n = 6) => byCol(rows, col, n).map(([k, n2]) => `${clip(k, 60)} ${n2}`).join(" · ");
const notFull = (r) => { const m = String(r.materials || "").match(/(\d+) of (\d+)/); return m ? Number(m[1]) < Number(m[2]) : false; };
const notReceived = (r) => !/^received/.test(String(r.status || ""));
const failLot = (r) => /^fail|on hold/.test(String(r.result || r.status || ""));

const skills = [
  {
    key: "warehouse", fn: "Warehouse Map", path: "/fc/warehouse-tracking",
    re: /warehouse|how much (fabric|stock)|fabric stock|in stock|ឃ្លាំង|仓库|库存|trong kho|tồn kho|bodega|gudang/,
    async run() {
      const v = await FC("warehouse"); if (!v) return null;
      const by = {}; (v.cages || []).forEach((c) => { if (!c.fabric) return; const b = (by[c.fabric] = by[c.fabric] || { r: 0, kg: 0 }); b.r += Number(c.rolls) || 0; b.kg += Number(c.kg) || 0; });
      return { head: `🏬 **Fabric warehouse** — rolls in the warehouse: ${num(tile(v, "Rolls in the warehouse"))} · tonnes: ${num(tile(v, "Tonnes"))}`,
        body: `${kvLine(tiles(v, ["Rolls in the warehouse", "Tonnes"]))}\n\n${bullets(Object.entries(by).sort((a, b) => b[1].kg - a[1].kg).map(([k, b]) => `${k} · ${num(b.r)} rolls · ${num(Math.round(b.kg))} kg`), 8)}` };
    },
  },
  {
    key: "plan", topic: "Material plan", fn: "Material Orders", path: "/mrp/orders",
    re: /material plan|material orders?|materials?\b(?!.*(supplier|po))|deliveries received|ផែនការសម្ភារៈ|物料计划|kế hoạch vật tư|plano ng materyales|pelan bahan/,
    count: async () => rowsOf(await M("orders")).filter(notFull).length,
    async run() {
      const v = await M("orders"); if (!v) return null;
      const rs = rowsOf(v); const wait = rs.filter(notFull);
      return {
        head: `🧶 **Material plan** — orders still waiting for materials: ${wait.length} of ${rs.length}`,
        body: `${kvLine(tiles(v))}\n\n${bullets(wait.map((r) => `${r.order} · ${r.customer} · ${clip(r.style, 40)} · ${num(r.pieces)} pcs · ${r.materials} · cutting ${r.cutting}`), 8)}`,
      };
    },
  },
  {
    key: "bom", topic: "BOM review", fn: "BOM Status", path: "/ypi/bom-status",
    re: /\bboms?\b|book(ed|ing)?|bill of material|approvals? pending|ការកក់|订购|物料清单|đặt hàng vật tư|booking|tempahan/,
    count: async () => Number(tile(await simView("ypi", "bom-status"), "Late")) || 0,
    async run() {
      const v = await simView("ypi", "bom-status"); if (!v) return null;
      const late = rowsOf(v).filter((r) => /^late/.test(String(r.status)));
      return {
        head: `🧾 **BOM review** — late: ${num(tile(v, "Late"))} · fully booked: ${num(tile(v, "Fully booked"))} · in progress: ${num(tile(v, "In progress"))} of ${num(tile(v, "Orders"))} orders`,
        body: bullets(late.map((r) => `${r.order} · ${r.customer} · cutting ${r.cutting} · booked ${r.booked} · ${clip(r.status, 70)}`), 10),
      };
    },
  },
  {
    key: "stock", topic: "Stock alerts", fn: "Fabric Inspection", path: "/fc/fabric-inspection",
    re: /stock alert|alert|on hold|held|hold\b|quarantin|ការជូនដំណឹង|ផ្អាក|预警|暂扣|cảnh báo|bị giữ|alerto|naka-hold|amaran|ditahan/,
    count: async () => Number(tile(await FC("fabric-inspection"), "Lots on hold")) || 0,
    async run() {
      const [ins, test, rec] = await Promise.all([FC("fabric-inspection"), FC("fabric-test"), FC("fabric-receiving")]);
      if (!ins) return null;
      const lots = {}; rowsOf(ins).filter(failLot).forEach((r) => { const k = `${r.order} · lot ${r.lot}`; if (!lots[k]) lots[k] = clip(r.result, 80); });
      const tf = rowsOf(test).filter((r) => /^fail/.test(String(r.result)));
      const mm = rowsOf(rec).filter((r) => /mismatch/.test(String(r.status)));
      return {
        head: `🚨 **Stock alerts** — lots on hold: ${num(tile(ins, "Lots on hold"))} · lots with a weight issue: ${num(tile(test, "Lots with a weight issue"))} · lots with a shrinkage or shade issue: ${num(tile(test, "Lots with a shrinkage or shade issue"))} · containers held: ${num(tile(rec, "Containers held"))}`,
        body: `Fabric inspection:\n${bullets(Object.entries(lots).map(([k, v]) => `${k} · ${v}`), 8)}\n\nFabric test:\n${bullets(tf.map((r) => `${r.order} · lot ${r.lot} · ${clip(r.fabric, 40)} · ${clip(r.result, 60)}`), 6)}${mm.length ? `\n\nFabric receiving:\n${bullets(mm.map((r) => `${r.container} · ${r.order} · lot ${r.lot} · ${clip(r.status, 70)}`), 4)}` : ""}`,
      };
    },
  },
  {
    key: "suppliers", topic: "Supplier orders", fn: "Logistics", path: "/mrp/logistics",
    re: /supplier|\bpos?\b|purchase order|logistic|on the way|eta|document|អ្នកផ្គត់ផ្គង់|供应商|采购单|nhà cung cấp|supplier|pembekal/,
    count: async () => rowsOf(await M("logistics")).filter(notReceived).length,
    async run() {
      const v = await M("logistics"); if (!v) return null;
      const open = rowsOf(v).filter(notReceived);
      const docs = rowsOf(v).filter((r) => r.documents && !/complete|^(\d+) of \1$/.test(String(r.documents)));
      return {
        head: `📑 **Supplier orders** — not received yet: ${open.length} of ${num(tile(v, "Material POs"))} material POs · documents complete: ${num(tile(v, "Documents complete"))}`,
        body: `${kvLine(tiles(v))}\n\n${bullets(open.map((r) => `${r.po} · ${r.order} · ${clip(r.material, 50)} · ${clip(r.supplier, 40)} · ETA ${r.eta || "—"} · ${r.status}`), 8)}${docs.length ? `\n\nDocuments missing:\n${bullets(docs.map((r) => `${r.po} · ${r.order} · ${clip(r.documents, 60)}`), 5)}` : ""}`,
      };
    },
  },
  {
    key: "reorder", topic: "Reorder points", fn: "Ordered vs Required", path: "/mrp/check",
    re: /reorder|ordered vs|required|shortage|enough (fabric|material)|over.?order|under.?order|តម្រូវការ|需求|短缺|thiếu|kulang|kekurangan/,
    count: async () => Number(tile(await M("check"), "To check")) || 0,
    async run() {
      const v = await M("check"); if (!v) return null;
      const bad = rowsOf(v).filter((r) => r.result !== "correct");
      return {
        head: `📐 **Reorder points** — ordered vs required: ${num(tile(v, "Correct"))} correct · ${num(tile(v, "To check"))} to check of ${num(tile(v, "Orders checked"))} orders checked`,
        body: bullets(bad.map((r) => `${r.order} · ${clip(r.style, 40)} · required ${num(r.required_kg)} kg · ordered ${num(r.ordered_kg)} kg · ${r.difference} · ${r.result}`), 8),
      };
    },
  },
  {
    key: "arrivals", fn: "Arrival Board", path: "/mrp/board",
    re: /arriv|due today|coming|container|in transit|tomorrow|incoming|មកដល់|到货|到达|hàng về|pagdating|ketibaan|tiba/,
    async run() {
      const v = await MD("board"); if (!v) return null;
      const near = rowsOf(v).filter((r) => /TODAY|TOMORROW/.test(String(r.day)));
      return {
        head: `🚚 **Arrivals to FC** — due today: ${num(tile(v, "Due today"))} · next 7 days: ${num(tile(v, "Next 7 days"))} · fabric rolls coming: ${num(tile(v, "Fabric rolls coming"))}`,
        body: `${kvLine(tiles(v))}\n\n${bullets(near.map((r) => `${r.day} · ${r.order} · ${r.customer} · ${clip(r.material, 55)} · ${r.by || ""}${r.container ? ` · ${r.container}` : ""}`), 10)}`,
      };
    },
  },
  {
    key: "customs", fn: "Customs Clearance", path: "/mrp/customs",
    re: /customs|clearance|declaration|port|border|គយ|海关|清关|hải quan|thông quan|aduana|kastam/,
    async run() {
      const v = await MD("customs"); if (!v) return null;
      const now = rowsOf(v).filter((r) => /customs clearance/.test(String(r.status)));
      return {
        head: `🛃 **Customs clearance** — clearing now: ${num(tile(v, "Clearing now"))} · declarations filed: ${num(tile(v, "Declarations filed"))} of ${num(tile(v, "Shipments"))} shipments`,
        body: `${statusLine(rowsOf(v))}\n\n${bullets(now.map((r) => `${r.shipment} · ${r.order} · ${clip(r.contents, 50)} · ${r.port} · declaration ${r.declaration}`), 8)}`,
      };
    },
  },
  {
    key: "receiving", fn: "Fabric Receiving", path: "/fc/fabric-receiving",
    re: /receiv|mismatch|unload|cage|ទទួល|收货|nhận hàng|tanggap|terima/,
    async run() {
      const v = await FC("fabric-receiving"); if (!v) return null;
      const mm = rowsOf(v).filter((r) => /mismatch|survey/.test(String(r.status)));
      return { head: `📥 **Fabric receiving** — ${kvLine(tiles(v))}`, body: `${statusLine(rowsOf(v))}\n\n${bullets(mm.map((r) => `${r.date} · ${r.container} · ${r.order} · lot ${r.lot} · ${clip(r.status, 70)}`), 8)}` };
    },
  },
  {
    key: "inspection", fn: "Fabric Inspection", path: "/fc/fabric-inspection",
    re: /inspect|4.?point|points|pass rate|ត្រួតពិនិត្យ|检验|kiểm tra|inspeksyon|pemeriksaan/,
    async run() {
      const v = await FC("fabric-inspection"); if (!v) return null;
      const lots = {}; rowsOf(v).filter(failLot).forEach((r) => { const k = `${r.order} · lot ${r.lot}`; if (!lots[k]) lots[k] = clip(r.result, 80); });
      return { head: `🔍 **Fabric inspection** — ${kvLine(tiles(v))}`, body: bullets(Object.entries(lots).map(([k, x]) => `${k} · ${x}`), 10) };
    },
  },
  {
    key: "test", fn: "Fabric Test", path: "/fc/fabric-test",
    re: /\btest|shrink|shade|gsm|weight|lab\b|តេស្ត|测试|缩水|色差|thử|pagsubok|ujian/,
    async run() {
      const v = await FC("fabric-test"); if (!v) return null;
      const f = rowsOf(v).filter((r) => /^fail/.test(String(r.result)));
      return { head: `🧪 **Fabric test** — ${kvLine(tiles(v))}`, body: `${statusLine(rowsOf(v), "result")}\n\n${bullets(f.map((r) => `${r.order} · lot ${r.lot} · ${clip(r.fabric, 40)} · ${clip(r.result, 60)}`), 8)}` };
    },
  },
  {
    key: "issuing", fn: "Fabric Issuing", path: "/fc/fabric-issuing",
    re: /issu|release|to cutting|បញ្ចេញ|发放|发料|cấp phát|labas|keluar/,
    async run() {
      const v = await FC("fabric-issuing"); if (!v) return null;
      const opts = v.picker?.options || [];
      return { head: `📤 **Fabric issuing** — ${v.title}: ${kvLine(tiles(v))}`, body: bullets(opts.filter((o) => o.tone === "amber").map((o) => `${o.name} · ${o.sub}`), 8) };
    },
  },
  {
    key: "consumption", fn: "Consumption", path: "/mrp/consumption",
    re: /consumption|usage|wastage|thread|ការប្រើប្រាស់|用量|định mức|konsumo|penggunaan/,
    async run() {
      const v = await M("consumption"); if (!v) return null;
      return { head: `📏 **Consumption** — ${kvLine(tiles(v))}`, body: bullets(rowsOf(v).map((r) => `${r.order} · ${r.garment} · ${num(r.pieces)} pcs · ${clip(r.fabric, 40)} · ${r.fabric_g} g · wastage ${r.wastage} · thread ${r.thread_m} m`), 8) };
    },
  },
  {
    key: "overview", fn: "Material Orders", path: "/mrp/orders",
    re: /overview|summary|status|everything|mrp|ទិដ្ឋភាព|概况|tổng quan|buod|gambaran/,
    async run() {
      const [o, l, b, c, ins] = await Promise.all([M("orders"), M("logistics"), MD("board"), M("check"), FC("fabric-inspection")]);
      if (!o) return null;
      return {
        head: `🧭 **MRP overview** — orders still waiting for materials: ${rowsOf(o).filter(notFull).length} · lots on hold: ${num(tile(ins, "Lots on hold"))} · due today: ${num(tile(b, "Due today"))}`,
        body: [`Material Orders: ${kvLine(tiles(o))}`, `Logistics: ${kvLine(tiles(l))}`, `Arrival Board: ${kvLine(tiles(b))}`, `Ordered vs Required: ${kvLine(tiles(c))}`, `Fabric Inspection: ${kvLine(tiles(ins))}`].join("\n"),
      };
    },
  },
];

export const mrpPa = makeDeptPa({ slug: "mrp", pageName: "MRP & FC", skills, overview: "overview",
  urgent: async () => { const r = rowsOf(await simView("ypi", "bom-status")).find((x) => /^late/.test(String(x.status))); return r ? `${r.order} — ${clip(r.status, 90)} · cutting ${r.cutting}` : ""; } });
if (typeof window !== "undefined") window.__yaiMrpPa = mrpPa;
