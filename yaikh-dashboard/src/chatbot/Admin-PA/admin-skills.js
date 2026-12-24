/* Admin PA skills (2026-12-22): every Admin question answered from the same records as the Admin chips and pages —
 * the chip topics' own lists (/api/notifications/admin/items: support tickets, meeting rooms, gate passes, visitors,
 * Y Shop orders), /api/car-bookings, /api/fire-alarm-events, /api/cctv-incidents, the Y Shop stock list and the PA's
 * task feed (/api/m1/pa/skills). Same shape as CSR-PA/csr-skills.js, 6 languages (admin-i18n.js). Fake demo data only. */
import { getJ, ppToday, dShort } from "../pa-skill-kit";
import { makePaAnswer, paFeed, bulletsOf } from "../pa-answer-runner";
import { tr } from "./admin-i18n";
import { lowStockProducts, healthyStockProducts } from "../../y-shop/y-shop-data";

const bullets = bulletsOf(tr);
const clip = (s, n = 70) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const feed = () => paFeed("admin");
const topic = async (name) => { const d = await getJ(`/api/notifications/admin/items?topic=${encodeURIComponent(name)}`, 30e3); if (!d?.ok || !Array.isArray(d.items)) throw new Error("records not read"); return d.items; }; // never a false "0"
const allStock = () => [...lowStockProducts, ...healthyStockProducts];
const belowMin = () => allStock().filter((p) => Number(p.inStock) <= Number(p.min));
const items = async (u) => { const d = await getJ(u, 30e3); if (!Array.isArray(d?.items)) throw new Error("records not read"); return d.items; };

const SK = {
  async tickets(L) {
    const xs = await topic("Open support tickets");
    const c = (s) => xs.filter((x) => x.status === s).length;
    return { text: `🎫 **${tr(L, "tkTitle", { n: xs.length, o: c("Open"), a: c("Assigned"), p: c("InProgress") })}**\n${bullets(L, xs.map((x) => `${x.no} · ${clip(x.subject || x.description, 60)}${x.dept ? ` · ${x.dept}` : ""}${x.nature ? ` · ${x.nature}` : ""} · ${x.status}`), 10)}`, fn: "Support Ticket", path: "/ticket" };
  },
  async meetings(L) {
    const xs = await topic("Meeting room bookings");
    const today = xs.filter((x) => /^today/i.test(x.no || "") || x.date === ppToday()).length;
    return { text: `📅 **${tr(L, "mrTitle", { n: xs.length, t: today, m: xs.length - today })}**\n${bullets(L, xs.map((x) => `${x.no} · ${clip(x.description || x.title, 80)}`), 10)}`, fn: "Meeting Room", path: "/admin/meeting-rooms" };
  },
  async gatePasses(L) {
    const xs = await topic("Gate passes today");
    return { text: `🛂 **${tr(L, "gpTitle", { n: xs.length })}**\n${bullets(L, xs.map((x) => `${x.no} · ${clip(x.description, 90)}`), 10)}`, fn: "Gate Pass", path: "/admin/gate-pass" };
  },
  async visitors(L) {
    const xs = await topic("Visitors today");
    return { text: `🧑‍💼 **${tr(L, "viTitle", { n: xs.length })}**\n${bullets(L, xs.map((x) => `${x.no} · ${clip(x.description, 90)}`), 10)}`, fn: "Gate Pass", path: "/admin/gate-pass" };
  },
  async shopOrders(L) {
    const xs = await topic("Y Shop orders");
    return { text: `🛒 **${tr(L, "soTitle", { n: xs.length })}**\n${bullets(L, xs.map((x) => `${x.no || x.title} · ${clip(x.description, 80)} · ${x.status}`), 10)}`, fn: "Y Shop", path: "/y-shop" };
  },
  async belowMin(L) {
    const xs = belowMin();
    return { text: `📦 **${tr(L, "bmTitle", { n: xs.length, all: allStock().length })}**\n${bullets(L, xs.map((p) => `${p.name} · ${p.inStock} ${p.unit} (min ${p.min}, max ${p.max}) · ${p.department}`), 12)}`, fn: "Y Shop", path: "/y-shop" };
  },
  async stock(L) {
    const all = allStock(); const bm = belowMin();
    const by = {}; all.forEach((p) => { by[p.department || "Other"] = (by[p.department || "Other"] || 0) + 1; });
    return { text: `📦 **${tr(L, "stTitle", { all: all.length, n: bm.length, h: all.length - bm.length })}**\n${bullets(L, Object.entries(by).map(([k, n]) => `${k}: ${n} items`), 12)}`, fn: "Y Shop", path: "/y-shop" };
  },
  async cars(L) {
    const xs = (await items("/api/car-bookings")).filter((x) => x.status !== "closed");
    return { text: `🚗 **${tr(L, "carTitle", { n: xs.length, p: xs.filter((x) => x.status === "pending").length })}**\n${bullets(L, xs.map((x) => `${x.date} ${x.start}–${x.end} · ${x.vehicle} · ${x.driver} · ${clip(x.purpose, 45)} · ${x.status}`), 10)}`, fn: "Car Booking", path: "/car-booking" };
  },
  async fire(L) {
    const xs = await items("/api/fire-alarm-events");
    const open = xs.filter((x) => x.status !== "closed");
    return { text: `🔥 **${tr(L, "fireTitle", { n: open.length, all: xs.length })}**\n${bullets(L, xs.map((x) => `${x.no} · ${x.type} · ${x.location} · ${clip(x.note || x.trigger, 55)} · ${x.status}`), 10)}`, fn: "Fire Alarm", path: "/fire-alarm" };
  },
  async cctv(L) {
    const xs = await items("/api/cctv-incidents");
    return { text: `📹 **${tr(L, "cctvTitle", { n: xs.filter((x) => x.status === "open").length, all: xs.length })}**\n${bullets(L, xs.map((x) => `${x.no} · ${x.camera} · ${x.type} · ${clip(x.note, 55)} · ${x.status}${x.priority ? ` · ${x.priority}` : ""}`), 10)}`, fn: "CCTV", path: "/cctv" };
  },
  async tasks(L) {
    const s = await feed(); const xs = s?.tasks || []; const al = s?.alerts || [];
    const lines = [...xs.map((x) => `${x.priority === "high" ? "⚠️ " : ""}${clip(x.title, 110)}${x.due ? ` · due ${x.due}` : ""}`), ...al.map((a) => `${a.severity === "red" ? "🔴" : "🟠"} ${clip(a.label, 110)}`)];
    return { text: `✅ **${tr(L, "apprTitle", { n: xs.length, a: s?.approvals_count ?? xs.filter((x) => x.kind === "approval").length, al: al.length })}**\n${bullets(L, lines, 12)}`, fn: "Admin", path: "/admin/tickets" };
  },
  async overview(L) {
    const [tk, mr, gp, vi, so, cars, fire, cctv] = await Promise.all([topic("Open support tickets"), topic("Meeting room bookings"), topic("Gate passes today"), topic("Visitors today"), topic("Y Shop orders"),
      items("/api/car-bookings"), items("/api/fire-alarm-events"), items("/api/cctv-incidents")]);
    return { text: [
      `🏢 **${tr(L, "ovTitle", { d: dShort(ppToday()) })}**`,
      `• ${tr(L, "ovTk", { n: tk.length })}`, `• ${tr(L, "ovMr", { n: mr.length })}`, `• ${tr(L, "ovGp", { n: gp.length, v: vi.length })}`,
      `• ${tr(L, "ovShop", { n: so.length, b: belowMin().length })}`, `• ${tr(L, "ovCar", { n: cars.filter((x) => x.status === "pending").length })}`,
      `• ${tr(L, "ovSafe", { f: fire.filter((x) => x.status !== "closed").length, c: cctv.filter((x) => x.status === "open").length })}`,
    ].join("\n"), fn: "Admin", path: "/admin/tickets" };
  },
};

/* Question → skill, in English, Khmer, Chinese, Vietnamese, Tagalog and Malay; the first match wins. */
const ROUTES = [
  ["belowMin", /below min|low stock|(running|are|is) low\b|reorder|need (to )?buy|ក្រោមអប្បបរមា|ស្តុកទាប|低于最低|低库存|补货|dưới mức tối thiểu|sắp hết hàng|mababa sa minimum|bawah (paras )?minimum|stok rendah/],
  ["shopOrders", /shop orders?|y shop order|ការបញ្ជាទិញ y shop|y shop 订单|đơn y shop|order sa y shop|pesanan y shop/],
  ["stock", /\bstock\b|inventory|y shop|ស្តុក|库存|tồn kho|imbentaryo|stok/],
  ["tickets", /ticket|support|helpdesk|សំបុត្រ|ជំនួយ|工单|支持|phiếu hỗ trợ|yêu cầu hỗ trợ|tiket|sokongan/],
  ["cars", /\bcars?\b|vehicle|driver|trip|រថយន្ត|ឡាន|用车|车辆|司机|\bxe\b|tài xế|sasakyan|kotse|kereta|kenderaan|pemandu/],
  ["fire", /fire|alarm|smoke|evacuat|drill|អគ្គិភ័យ|ភ្លើង|火警|火灾|消防|cháy|báo cháy|sunog|kebakaran|penggera/],
  ["cctv", /cctv|camera|កាមេរ៉ា|监控|摄像|kamera/],
  ["meetings", /meeting|room|booking|បន្ទប់ប្រជុំ|ប្រជុំ|会议室|会议|phòng họp|cuộc họp|pulong|silid|mesyuarat|bilik/],
  ["visitors", /visitor|guest|ភ្ញៀវ|访客|khách|bisita|pelawat|tetamu/],
  ["gatePasses", /gate|pass\b|passes|ច្រកចេញចូល|ប័ណ្ណចេញចូល|出门证|门禁|giấy ra vào|cổng|tarangkahan|gate pass|pintu pagar|pas/],
  ["tasks", /tasks?|to approve|approv|alerts?|urgent|កិច្ចការ|អនុម័ត|ការជូនដំណឹង|任务|审批|预警|nhiệm vụ|phê duyệt|cảnh báo|gawain|aprubahan|alerto|tugas|kelulusan|amaran/],
  ["overview", /overview|summary|status|admin|សង្ខេប|ទិដ្ឋភាព|រដ្ឋបាល|概况|行政|tổng quan|hành chính|buod|ringkasan|gambaran|pentadbiran/],
];
const route = (raw) => { const t = String(raw || "").toLowerCase().trim(); for (const [k, re] of ROUTES) if (re.test(t)) return [k, t]; return [null, t]; };

export const adminPa = makePaAnswer({
  pa: "admin", pageName: "Admin — tickets, rooms, gate passes, cars, fire alarm, CCTV and the Y Shop", SK, route, tr,
  pageSkills: { "y-shop": "belowMin", ticket: "tickets", "meeting-room": "meetings", "car-booking": "cars", "fire-alarm": "fire", cctv: "cctv", gatepass: "gatePasses" },
  overview: "overview", factKeys: ["overview", "tickets", "meetings", "gatePasses", "visitors", "cars", "fire", "cctv", "belowMin", "tasks"],
});
if (typeof window !== "undefined") window.__yaiAdminPa = { ask: (q, ui = "en") => adminPa.answer(q, [], ui), route };
