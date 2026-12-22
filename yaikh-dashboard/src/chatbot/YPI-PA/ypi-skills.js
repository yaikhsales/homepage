/* YPI PA skills — Sample Plan, BOM Status, Material Portal, Tech-pack, Marker & Cut Plan, Costing and the Section
 * Plan hand-off to 4DP (/dashboard/ypi/…, /dashboard/4dp/line-plan-ta). Every figure comes from the screen data those
 * pages show (POST /api/m1/sim/view); see ../pa-sim-skills.js for the method. Fake demo data. */
import { makeDeptPa, simView, tile, tiles, rowsOf, num, clip, byCol, bullets, kvLine, thisMonth } from "../pa-sim-skills";

const Y = (view, pick) => simView("ypi", view, pick ? { pick } : {});
const opts = (v) => (Array.isArray(v?.picker?.options) ? v.picker.options : []);
const ORDER_RE = /\bYAI[A-Z]{2}\d{2}\b/i;
const orderIn = (t) => (String(t).match(ORDER_RE) || [])[0]?.toUpperCase() || null;
const tones = (os) => byCol(os.map((o) => ({ tone: o.tone || "grey" })), "tone").map(([k, n]) => `${k} ${n}`).join(" · ");

const skills = [
  {
    key: "samples", topic: "Sample & buyer approval status", fn: "Sample Plan", path: "/ypi/sample-plan",
    re: /sample|buyer approval|approved by|pp sample|fit sample|គំរូ|样衣|样品|mẫu|sample|sampel/,
    count: async () => opts(await Y("sample-plan")).filter((o) => o.tone !== "green").length,
    async run(t) {
      const o = orderIn(t);
      const v = await Y("sample-plan", o); if (!v) return null;
      const os = opts(v); const open = os.filter((x) => x.tone !== "green");
      return {
        head: `🧷 **Sample & buyer approval status** — orders with samples still to approve: ${open.length} · orders with every sample approved: ${os.length - open.length} of ${os.length}`,
        body: `${v.title}: ${kvLine(tiles(v))}\n${bullets(rowsOf(v).map((r) => `${r.stage} · ${r.date || "—"} · ${clip(r.status, 70)}`), 7)}\n\n${bullets(open.map((x) => `${x.name} · ${clip(x.sub, 70)}`), 6)}`,
        fn: o ? `Sample Plan ${o}` : "Sample Plan", path: "/ypi/sample-plan",
      };
    },
  },
  {
    key: "sourcing", topic: "Material sourcing coordination", fn: "BOM Status", path: "/ypi/bom-status",
    re: /sourcing|bom|book(ed|ing)?|material|trims?|label|accessor|សម្ភារៈ|物料|采购|vật tư|materyales|bahan/,
    count: async () => Number(tile(await Y("bom-status"), "Late")) || 0,
    async run() {
      const v = await Y("bom-status"); if (!v) return null;
      const late = rowsOf(v).filter((r) => /^late/.test(String(r.status)));
      return {
        head: `🧶 **Material sourcing coordination** — late: ${num(tile(v, "Late"))} · fully booked: ${num(tile(v, "Fully booked"))} · in progress: ${num(tile(v, "In progress"))} of ${num(tile(v, "Orders"))} orders`,
        body: bullets(late.map((r) => `${r.order} · ${r.customer} · cutting ${r.cutting} · booked ${r.booked} · ${clip(r.status, 70)}`), 10),
      };
    },
  },
  {
    key: "pos", topic: "Purchase orders & invoices", fn: "Material Portal", path: "/ypi/material-portal",
    re: /purchase order|\bpos?\b|invoice|material portal|po check|value booked|ការបញ្ជាទិញ|វិក្កយបត្រ|采购订单|发票|đơn mua|hóa đơn|invoice|invois/,
    count: async () => opts(await Y("material-portal")).filter((o) => o.tone === "red").length,
    async run(t) {
      const o = orderIn(t);
      const [v, lg] = await Promise.all([Y("material-portal", o), simView("mrp", "logistics", { month: thisMonth() })]);
      if (!v) return null;
      const os = opts(v); const red = os.filter((x) => x.tone === "red");
      return {
        head: `🧾 **Purchase orders & invoices** — orders late on booking: ${red.length} of ${os.length} · material POs: ${num(tile(lg, "Material POs"))} · documents complete: ${num(tile(lg, "Documents complete"))}`,
        body: `${v.title}: ${kvLine(tiles(v))}\n\n${bullets(red.map((x) => `${x.name} · ${clip(x.sub, 70)} · ${x.count} of ${x.of}`), 8)}`,
        fn: o ? `Material Portal ${o}` : "Material Portal",
      };
    },
  },
  {
    key: "techpack", topic: "Latest tech-packs (3-lang)", fn: "Tech-pack", path: "/ypi/techpack",
    re: /tech.?pack|spec sheet|measurement|ឯកសារបច្ចេកទេស|工艺包|tech-pack|teknikal/,
    count: async () => Number(tile(await Y("techpack"), "Not started")) || 0,
    async run(t) {
      const o = orderIn(t);
      const v = await Y("techpack", o); if (!v) return null;
      const os = opts(v); const draft = os.filter((x) => x.tone !== "green");
      return {
        head: `📘 **Latest tech-packs (3-lang)** — not started: ${num(tile(v, "Not started"))} · in progress: ${num(tile(v, "In progress"))} · completed: ${num(tile(v, "Completed"))} of ${num(tile(v, "Orders"))}`,
        body: `${v.title}${v.progress ? ` · ${v.progress.complete} of ${v.progress.of} completed` : ""}\n\n${bullets(draft.map((x) => `${x.name} · ${clip(x.sub, 70)} · ${x.count ?? 0} of ${x.of ?? 11}`), 8)}`,
        fn: o ? `Tech-pack ${o}` : "Tech-pack",
      };
    },
  },
  {
    key: "cutting", topic: "Cutting-team briefing", fn: "Marker & Cut Plan", path: "/ypi/cut-plan",
    re: /cutting|cut plan|marker|lays?\b|briefing|កាត់|裁剪|唛架|cắt|sơ đồ|pagputol|potong/,
    count: async () => opts(await Y("cut-plan")).filter((o) => o.tone === "amber").length,
    async run(t) {
      const o = orderIn(t);
      const v = await Y("cut-plan", o); if (!v) return null;
      const os = opts(v);
      return {
        head: `✂️ **Cutting-team briefing** — orders cutting now: ${os.filter((x) => x.tone === "amber").length} · orders cut: ${os.filter((x) => x.tone === "green").length} · orders to cut: ${os.filter((x) => !x.tone || x.tone === "grey").length}`,
        body: `${v.title}: ${kvLine(tiles(v))}\n${byCol(rowsOf(v), "status").map(([k, n]) => `${k} ${n}`).join(" · ")}\n\n${bullets(os.filter((x) => x.tone === "amber").map((x) => `${x.name} · ${clip(x.sub, 70)} · ${x.count} of ${x.of}`), 8)}`,
        fn: o ? `Cut Plan ${o}` : "Marker & Cut Plan",
      };
    },
  },
  {
    key: "handoff", topic: "Handoff to 4DP planning", fn: "Section Plan", path: "/4dp/line-plan-ta",
    re: /hand.?off|hand.?over|4dp|section plan|ready to sew|ប្រគល់|移交|bàn giao|paglipat|serahan/,
    count: async () => rowsOf(await simView("4dp", "line-plan-ta", { month: thisMonth() })).filter((r) => r.status !== "ready").length,
    async run() {
      const v = await simView("4dp", "line-plan-ta", { month: thisMonth() }); if (!v) return null;
      const rs = rowsOf(v); const open = rs.filter((r) => r.status !== "ready");
      return {
        head: `🤝 **Handoff to 4DP planning** — ready: ${rs.length - open.length} · on track: ${open.length} of ${rs.length} orders`,
        body: bullets(open.map((r) => `${r.order} · ${clip(r.style, 40)} · ${r.lines} · PP sample ${r.pp_sample} · marker ${r.marker} · cutting ${r.cutting} · sewing ${r.sewing_start}`), 10),
      };
    },
  },
  {
    key: "costing", fn: "Garment Costing", path: "/ypi/costing",
    re: /cost|fob|margin|price|quotation|ថ្លៃ|成本|报价|giá|gastos|kos|harga/,
    async run(t) {
      const o = orderIn(t);
      const v = await Y("costing", o); if (!v) return null;
      const os = opts(v);
      return {
        head: `💲 **Garment costing** — orders under the brand target: ${os.filter((x) => x.tone === "green").length} · orders over the brand target: ${os.filter((x) => x.tone === "red").length} of ${os.length} (${tones(os)})`,
        body: `${v.title}: ${kvLine(tiles(v))}\n\n${bullets(os.filter((x) => x.tone === "red").map((x) => `${x.name} · ${clip(x.sub, 80)}`), 8)}`,
        fn: o ? `Costing ${o}` : "Garment Costing",
      };
    },
  },
  {
    key: "overview", fn: "BOM Status", path: "/ypi/bom-status",
    re: /overview|summary|status|everything|ypi|ទិដ្ឋភាព|概况|tổng quan|buod|gambaran/,
    async run() {
      const [b, tp, sp, cp] = await Promise.all([Y("bom-status"), Y("techpack"), Y("sample-plan"), Y("cut-plan")]);
      if (!b) return null;
      return {
        head: `🧭 **YPI overview** — late: ${num(tile(b, "Late"))} · orders with samples still to approve: ${opts(sp).filter((x) => x.tone !== "green").length} · not started: ${num(tile(tp, "Not started"))}`,
        body: [`BOM Status: ${kvLine(tiles(b))}`, `Tech-pack: ${kvLine(tiles(tp))}`, `${cp?.title || "Cut plan"}: ${kvLine(tiles(cp))}`].join("\n"),
      };
    },
  },
];

export const ypiPa = makeDeptPa({ slug: "ypi", pageName: "YPI pre-production", skills, overview: "overview",
  urgent: async () => { const r = rowsOf(await Y("bom-status")).find((x) => /^late/.test(String(x.status))); return r ? `${r.order} — ${clip(r.status, 90)} · cutting ${r.cutting}` : ""; } });
if (typeof window !== "undefined") window.__yaiYpiPa = ypiPa;
