/* Department PA skills on the simulated factory (Gamini 2026-12-22: "this skill must be available in all PAs in the
 * demo factory"). The same method as HR-PA/hr-skills.js and CSR-PA/csr-skills.js, shared by the Production, MRP, 4DP
 * and YPI PAs (Production-PA/, MRP-PA/, 4DP-PA/, YPI-PA/):
 *  • every figure is read from the SAME screen data the pages show (POST /api/m1/sim/view {module, view}), so the
 *    PA's numbers match the screens — the page's own summary tiles first, then counts from its rows;
 *  • answers in the person's language (en · km · zh · vi · tl · ms), at once, from our own templates and the titles and
 *    labels below (our own translations — no outside AI; the M4 only sees questions no skill covers, m4-gate.js);
 *  • every answer ends with "Open →" to the page; the chips' badges and the greeting's "Waiting now" use the same
 *    counts the chip answers lead with.
 * All data is fake demo data. */
import { BASE, ppToday, localizeLabels, langOf6, siteName } from "./pa-skill-kit";
import { phrases } from "./pa-words";
import { m4Words, generalReply } from "./m4-gate";

const API = (process.env.REACT_APP_M1_LLM_URL || "/api/m1").replace(/\/$/, "");
const vCache = new Map();
/** One screen's data, exactly as the page asks for it (60 s cache; one retry so a slow read never becomes "0"). */
export function simView(module, view, extra = {}) {
  const body = { module, view, ...extra, chat: true }; // chat: our server gives today's last reading, with its time, when the live one is slow
  const key = JSON.stringify(body);
  const hit = vCache.get(key);
  if (hit && Date.now() - hit.at < 60e3) return hit.p.then(noteRead);
  const once = () => {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
    return fetch(`${API}/sim/view`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      // the old demo snapshot (x-yai-host "snapshot") is never mixed with live figures: treated as no answer
      .then((r) => (r.headers.get("x-yai-host") === "snapshot" ? null : r.json())).then((j) => (j && j.ok !== false ? j : null)).catch(() => null).finally(() => clearTimeout(tm));
  };
  const p = once().then((v) => v || once());
  const rec = { at: Date.now(), p };
  vCache.set(key, rec);
  p.then((v) => {
    if (!v) { vCache.delete(key); return; }
    if (v.read_at && Date.now() - v.read_at > 120e3) rec.at = Date.now() - 50e3; // an older reading: ask again after 10 s
  });
  return p.then(noteRead);
}
/* When each reading handed out was taken: an answer built on one older than 2 minutes says its time. */
const USED = [];
const noteRead = (v) => { if (v?.read_at) { USED.push([Date.now(), v.read_at]); if (USED.length > 200) USED.splice(0, 100); } return v; };
export const READ_LINE = {
  en: "🕒 Figures read at {t} today. Ask again for the latest.", km: "🕒 តួលេខអាននៅម៉ោង {t} ថ្ងៃនេះ។ សូមសួរម្តងទៀតដើម្បីបានតួលេខចុងក្រោយ។", zh: "🕒 数据读取于今天 {t}。再问一次可获取最新数据。",
  vi: "🕒 Số liệu đọc lúc {t} hôm nay. Hỏi lại để có số mới nhất.", tl: "🕒 Binasa ang mga numero noong {t} ngayong araw. Magtanong muli para sa pinakabago.", ms: "🕒 Angka dibaca pada {t} hari ini. Tanya semula untuk yang terkini.",
};
export const readLine = (at, lang) => (at ? `${(READ_LINE[lang] || READ_LINE.en).replace("{t}", new Date(at + 7 * 3600e3).toISOString().slice(11, 16))}\n\n` : "");
/** A chat was opened: our server reads the slow screens ahead (at most once in 10 minutes for everybody). */
export const warmSim = () => { try { fetch(`${API}/sim/view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"warm":true}' }).catch(() => {}); } catch { /* offline */ } };
export const thisMonth = () => ppToday().slice(0, 7);
/** A page's own summary tile value by its label. */
export const tile = (v, label) => (v?.summary || []).find((x) => x.label === label)?.value;
/** All summary tiles of a page as [label, value] pairs. */
export const tiles = (v, skip = []) => (v?.summary || []).filter((x) => !skip.includes(x.label)).map((x) => [x.label, x.value]);
export const rowsOf = (v) => (Array.isArray(v?.rows) ? v.rows : []);
export const num = (n) => (typeof n === "number" ? n.toLocaleString("en-US") : n == null || n === "" ? "—" : String(n));
export const clip = (s, n = 70) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
/** "status → count" pairs of one column, most first. */
export const byCol = (rows, col, n = 8) => {
  const m = {}; rows.forEach((r) => { const k = String(r[col] ?? "").trim(); if (k) m[k] = (m[k] || 0) + 1; });
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n);
};
/** Day number of "22 Dec 2026" / "2026-12-22" (UTC days), for date windows. */
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
export function dayNo(s) {
  const x = String(s || "").trim();
  let m = x.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5;
  m = x.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  if (m && MON[m[2].toLowerCase()] !== undefined) return Date.UTC(+m[3], MON[m[2].toLowerCase()], +m[1]) / 864e5;
  return NaN;
}
export const todayNo = () => dayNo(ppToday());

/* ───────────── language ───────────── */
export const LANGS = ["en", "km", "zh", "vi", "tl", "ms"];
const LI = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
/** The person's language: the question's script / words first, then the PA's language switch. */
export function deptLang(raw, uiLang) {
  const s = String(raw || "");
  const l = langOf6(s);
  if (l !== "en") return l;
  const t = s.toLowerCase();
  if (/\b(bao nhiêu|những|khi nào|hôm nay|dây chuyền)\b/.test(t)) return "vi";
  if (/\b(berapa|bila|apakah|hari ini|bulan ini|tunjukkan|senarai|pesanan|kain|barisan|talian|pengeluaran|bahan)\b/.test(t)) return "ms";
  if (/\b(ilan|ano|anong|kailan|mga|ngayon|ngayong|ipakita|alin|linya|produksyon|tela|order)\b/.test(t) && /\b(ilan|ano|anong|kailan|mga|ngayon|ngayong|ipakita|alin|linya|produksyon|tela)\b/.test(t)) return "tl";
  const u = String(uiLang || "en").toLowerCase();
  return u === "kh" || u === "km" ? "km" : u === "ch" || u === "zh" ? "zh" : LANGS.includes(u) ? u : "en";
}

/* Words of these screens in the five other PA languages (our own translations): [km, zh, vi, tl, ms].
   Longest phrases are replaced first; codes (YAIAA58, L03, PO-…), names and numbers are never touched. */
const PH = {
  // titles / headings
  "production status": ["ស្ថានភាពផលិតកម្ម", "生产状态", "tình trạng sản xuất", "katayuan ng produksyon", "status pengeluaran"],
  "today's production plan": ["ផែនការផលិតកម្មថ្ងៃនេះ", "今日生产计划", "kế hoạch sản xuất hôm nay", "plano ng produksyon ngayon", "pelan pengeluaran hari ini"],
  "wip by line": ["ការងារកំពុងផលិតតាមខ្សែ", "各产线在制品", "WIP theo chuyền", "WIP ayon sa linya", "WIP mengikut barisan"],
  "cutting throughput": ["លទ្ធផលកាត់", "裁剪产出", "sản lượng cắt", "output ng cutting", "keluaran pemotongan"],
  "finishing throughput": ["លទ្ធផលបញ្ចប់", "后整产出", "sản lượng hoàn thiện", "output ng finishing", "keluaran kemasan"],
  "shipping out": ["ការដឹកចេញ", "出货", "xuất hàng", "paglabas ng kargamento", "penghantaran keluar"],
  "machines on the lines": ["ម៉ាស៊ីននៅលើខ្សែ", "产线设备", "máy trên chuyền", "mga makina sa linya", "mesin di barisan"],
  "line quality": ["គុណភាពខ្សែ", "产线质量", "chất lượng chuyền", "kalidad ng linya", "kualiti barisan"],
  "material plan": ["ផែនការសម្ភារៈ", "物料计划", "kế hoạch vật tư", "plano ng materyales", "pelan bahan"],
  "bom review": ["ការពិនិត្យ BOM", "BOM 审核", "rà soát BOM", "pagsusuri ng BOM", "semakan BOM"],
  "stock alerts": ["ការជូនដំណឹងស្តុក", "库存预警", "cảnh báo tồn kho", "alerto sa stock", "amaran stok"],
  "supplier orders": ["ការបញ្ជាទិញពីអ្នកផ្គត់ផ្គង់", "供应商订单", "đơn hàng nhà cung cấp", "mga order sa supplier", "pesanan pembekal"],
  "reorder points": ["ចំណុចបញ្ជាទិញឡើងវិញ", "再订货点", "điểm đặt hàng lại", "reorder point", "titik pesanan semula"],
  "ordered vs required": ["បានបញ្ជាទិញ ធៀបនឹងតម្រូវការ", "订购量对比需求量", "đã đặt so với cần", "na-order kumpara sa kailangan", "dipesan berbanding diperlukan"],
  "arrivals to fc": ["ការមកដល់ឃ្លាំង FC", "到达 FC 仓库", "hàng về kho FC", "pagdating sa FC", "ketibaan ke FC"],
  "customs clearance": ["ការបោសសម្អាតគយ", "清关", "thông quan", "customs clearance", "pelepasan kastam"],
  "fabric receiving": ["ការទទួលក្រណាត់", "面料收货", "nhận vải", "pagtanggap ng tela", "penerimaan kain"],
  "fabric inspection": ["ការត្រួតពិនិត្យក្រណាត់", "面料检验", "kiểm tra vải", "inspeksyon ng tela", "pemeriksaan kain"],
  "fabric test": ["តេស្តក្រណាត់", "面料测试", "thử nghiệm vải", "pagsusuri ng tela", "ujian kain"],
  "fabric issuing": ["ការបញ្ចេញក្រណាត់", "面料发放", "cấp phát vải", "paglabas ng tela", "pengeluaran kain"],
  "consumption": ["ការប្រើប្រាស់", "用量", "định mức", "konsumo", "penggunaan"],
  "mrp overview": ["ទិដ្ឋភាពទូទៅ MRP", "MRP 概况", "tổng quan MRP", "buod ng MRP", "gambaran MRP"],
  "capacity plan": ["ផែនការសមត្ថភាព", "产能计划", "kế hoạch năng lực", "plano ng kapasidad", "pelan kapasiti"],
  "factory plan": ["ផែនការរោងចក្រ", "工厂计划", "kế hoạch nhà máy", "plano ng pabrika", "pelan kilang"],
  "line plan": ["ផែនការខ្សែ", "产线计划", "kế hoạch chuyền", "plano ng linya", "pelan barisan"],
  "sales situation": ["ស្ថានភាពលក់", "销售情况", "tình hình bán hàng", "sitwasyon ng benta", "situasi jualan"],
  "planning situation": ["ស្ថានភាពផែនការ", "计划情况", "tình hình kế hoạch", "sitwasyon ng pagpaplano", "situasi perancangan"],
  "technical readiness": ["ការត្រៀមបច្ចេកទេស", "技术准备", "sẵn sàng kỹ thuật", "kahandaang teknikal", "kesediaan teknikal"],
  "section plan": ["ផែនការផ្នែក", "工段计划", "kế hoạch công đoạn", "plano ng seksyon", "pelan seksyen"],
  "4dp overview": ["ទិដ្ឋភាពទូទៅ 4DP", "4DP 概况", "tổng quan 4DP", "buod ng 4DP", "gambaran 4DP"],
  "sample & buyer approval status": ["ស្ថានភាពគំរូ និងការអនុម័តពីអ្នកទិញ", "样衣与买家确认状态", "tình trạng mẫu và duyệt của khách", "katayuan ng sample at pag-apruba ng buyer", "status sampel dan kelulusan pembeli"],
  "material sourcing coordination": ["ការសម្របសម្រួលការរកសម្ភារៈ", "物料采购协调", "điều phối nguồn vật tư", "koordinasyon ng sourcing ng materyales", "penyelarasan sumber bahan"],
  "purchase orders & invoices": ["ការបញ្ជាទិញ និងវិក្កយបត្រ", "采购订单与发票", "đơn mua hàng và hóa đơn", "mga purchase order at invoice", "pesanan belian dan invois"],
  "latest tech-packs (3-lang)": ["ឯកសារបច្ចេកទេសចុងក្រោយ (៣ ភាសា)", "最新工艺包（三语）", "tech-pack mới nhất (3 ngôn ngữ)", "pinakabagong tech-pack (3 wika)", "tech-pack terkini (3 bahasa)"],
  "cutting-team briefing": ["ការណែនាំក្រុមកាត់", "裁剪组交底", "hướng dẫn tổ cắt", "briefing ng cutting team", "taklimat pasukan potong"],
  "handoff to 4dp planning": ["ការប្រគល់ទៅផែនការ 4DP", "移交 4DP 计划", "bàn giao cho kế hoạch 4DP", "paglipat sa pagpaplano ng 4DP", "serahan kepada perancangan 4DP"],
  "garment costing": ["ការគណនាថ្លៃសម្លៀកបំពាក់", "成衣成本核算", "tính giá thành may", "costing ng damit", "kos pakaian"],
  "ypi overview": ["ទិដ្ឋភាពទូទៅ YPI", "YPI 概况", "tổng quan YPI", "buod ng YPI", "gambaran YPI"],
  // labels on the screens and in the answers
  "rolls received, last 7 days": ["រមូរដែលបានទទួល ៧ ថ្ងៃចុងក្រោយ", "近 7 天收到的布卷", "cuộn đã nhận 7 ngày qua", "rolyong natanggap, huling 7 araw", "gulungan diterima, 7 hari lepas"],
  "rolls issued to cutting today": ["រមូរបញ្ចេញទៅកាត់ថ្ងៃនេះ", "今日发往裁剪的布卷", "cuộn cấp cho cắt hôm nay", "rolyong ibinigay sa cutting ngayon", "gulungan dikeluarkan ke potong hari ini"],
  "pieces cut today": ["ចំនួនកាត់ថ្ងៃនេះ", "今日裁片数", "số chiếc cắt hôm nay", "piraso na na-cut ngayon", "helai dipotong hari ini"],
  "pieces sewn today": ["ចំនួនដេររួចថ្ងៃនេះ", "今日缝制件数", "số chiếc may hôm nay", "piraso na natahi ngayon", "helai dijahit hari ini"],
  "stations needing attention": ["ស្ថានីយដែលត្រូវយកចិត្តទុកដាក់", "需要关注的工位", "trạm cần chú ý", "mga istasyon na kailangang tingnan", "stesen perlu perhatian"],
  "stations": ["ស្ថានីយ", "工位", "trạm", "mga istasyon", "stesen"],
  "checks": ["ការត្រួតពិនិត្យ", "核对", "đối chiếu", "mga tseke", "semakan"],
  "lines running today": ["ខ្សែដំណើរការថ្ងៃនេះ", "今日运行产线", "chuyền chạy hôm nay", "linyang tumatakbo ngayon", "barisan berjalan hari ini"],
  "line runs today": ["ការរត់ខ្សែថ្ងៃនេះ", "今日产线排程", "lượt chuyền hôm nay", "takbo ng linya ngayon", "larian barisan hari ini"],
  "target per day": ["គោលដៅក្នុងមួយថ្ងៃ", "日目标", "mục tiêu mỗi ngày", "target bawat araw", "sasaran sehari"],
  "output so far": ["លទ្ធផលរហូតមកដល់ពេលនេះ", "目前产量", "sản lượng đến giờ", "output sa ngayon", "keluaran setakat ini"],
  "target so far": ["គោលដៅរហូតមកដល់ពេលនេះ", "目前目标", "mục tiêu đến giờ", "target sa ngayon", "sasaran setakat ini"],
  "lines behind target": ["ខ្សែដែលនៅក្រោយគោលដៅ", "落后目标的产线", "chuyền chậm so với mục tiêu", "linyang huli sa target", "barisan di belakang sasaran"],
  "behind target": ["នៅក្រោយគោលដៅ", "落后目标", "chậm mục tiêu", "huli sa target", "di belakang sasaran"],
  "on target": ["តាមគោលដៅ", "达标", "đạt mục tiêu", "nasa target", "mencapai sasaran"],
  "efficiency": ["ប្រសិទ្ធភាព", "效率", "hiệu suất", "kahusayan", "kecekapan"],
  "defects today": ["ពិការភាពថ្ងៃនេះ", "今日疵点", "lỗi hôm nay", "depekto ngayon", "kecacatan hari ini"],
  "machines down": ["ម៉ាស៊ីនខូច", "停机设备", "máy hỏng", "sirang makina", "mesin rosak"],
  "machines offline": ["ម៉ាស៊ីនមិនដំណើរការ", "离线设备", "máy ngừng", "makinang offline", "mesin luar talian"],
  "operators": ["កម្មករ", "操作工", "công nhân", "mga operator", "operator"],
  "sewing wip on the hangers": ["ការងារដេរកំពុងផលិតលើព្យួរ", "吊挂上的缝制在制品", "WIP may trên móc treo", "WIP ng pananahi sa hanger", "WIP jahitan di penyangkut"],
  "panels on cut-panel trolleys": ["បន្ទះលើរទេះបន្ទះកាត់", "裁片车上的裁片", "chi tiết trên xe bán thành phẩm", "panel sa trolley", "panel di troli"],
  "end-of-line qc pass rate": ["អត្រាជាប់ QC ចុងខ្សែ", "线尾 QC 合格率", "tỷ lệ đạt QC cuối chuyền", "pass rate ng end-of-line QC", "kadar lulus QC hujung barisan"],
  "orders": ["ការបញ្ជាទិញ", "订单", "đơn hàng", "mga order", "pesanan"],
  "pieces": ["ចំនួន", "件数", "số chiếc", "piraso", "helai"],
  "fabric rolls": ["រមូរក្រណាត់", "布卷", "cuộn vải", "rolyo ng tela", "gulungan kain"],
  "fabric (t)": ["ក្រណាត់ (តោន)", "面料（吨）", "vải (tấn)", "tela (t)", "kain (t)"],
  "orders still waiting for materials": ["ការបញ្ជាទិញដែលនៅរង់ចាំសម្ភារៈ", "仍在等物料的订单", "đơn còn chờ vật tư", "mga order na naghihintay ng materyales", "pesanan masih menunggu bahan"],
  "fully booked": ["បានកក់ពេញ", "已全部订购", "đã đặt đủ", "buong naka-book", "ditempah penuh"],
  "in progress": ["កំពុងដំណើរការ", "进行中", "đang thực hiện", "isinasagawa", "dalam proses"],
  "lots on hold": ["ឡូតដែលផ្អាក", "暂扣批次", "lô bị giữ", "lot na naka-hold", "lot ditahan"],
  "pass rate": ["អត្រាជាប់", "合格率", "tỷ lệ đạt", "pass rate", "kadar lulus"],
  "rolls inspected (last 10 days)": ["រមូរបានត្រួតពិនិត្យ (១០ ថ្ងៃចុងក្រោយ)", "已检验布卷（近 10 天）", "cuộn đã kiểm (10 ngày qua)", "rolyong na-inspect (huling 10 araw)", "gulungan diperiksa (10 hari lepas)"],
  "average points / 100 sq yd": ["ពិន្ទុមធ្យម / 100 sq yd", "平均分 / 100 平方码", "điểm trung bình / 100 sq yd", "average na puntos / 100 sq yd", "purata mata / 100 sq yd"],
  "lots tested (last 10 days)": ["ឡូតបានតេស្ត (១០ ថ្ងៃចុងក្រោយ)", "已测试批次（近 10 天）", "lô đã thử (10 ngày qua)", "lot na nasubok (huling 10 araw)", "lot diuji (10 hari lepas)"],
  "lots with a weight issue": ["ឡូតមានបញ្ហាទម្ងន់", "克重有问题的批次", "lô lỗi trọng lượng", "lot na may problema sa timbang", "lot ada isu berat"],
  "lots with a shrinkage or shade issue": ["ឡូតមានបញ្ហារួញ ឬពណ៌", "缩水或色差有问题的批次", "lô lỗi co rút hoặc màu", "lot na may problema sa pag-urong o kulay", "lot ada isu pengecutan atau warna"],
  "containers (last 7 days, next 2)": ["កុងតឺន័រ (៧ ថ្ងៃចុងក្រោយ ២ ថ្ងៃខាងមុខ)", "集装箱（近 7 天，未来 2 天）", "container (7 ngày qua, 2 ngày tới)", "container (huling 7 araw, susunod na 2)", "kontena (7 hari lepas, 2 hari depan)"],
  "rolls received": ["រមូរដែលបានទទួល", "已收布卷", "cuộn đã nhận", "rolyong natanggap", "gulungan diterima"],
  "ai vision count matches": ["ការរាប់ដោយ AI ត្រូវគ្នា", "AI 视觉点数一致", "đếm bằng AI khớp", "tugma ang bilang ng AI", "kiraan AI sepadan"],
  "containers held": ["កុងតឺន័រដែលបានឃាត់", "被扣集装箱", "container bị giữ", "container na naka-hold", "kontena ditahan"],
  "material pos": ["PO សម្ភារៈ", "物料采购单", "PO vật tư", "mga PO ng materyales", "PO bahan"],
  "at sea / on the road": ["នៅលើសមុទ្រ / តាមផ្លូវ", "海运中 / 陆运中", "trên biển / trên đường", "nasa dagat / nasa daan", "di laut / di jalan"],
  "documents complete": ["ឯកសារពេញលេញ", "单据齐全", "chứng từ đầy đủ", "kumpleto ang dokumento", "dokumen lengkap"],
  "not received yet": ["មិនទាន់ទទួល", "尚未收货", "chưa nhận", "hindi pa natatanggap", "belum diterima"],
  "orders checked": ["ការបញ្ជាទិញបានពិនិត្យ", "已核对订单", "đơn đã kiểm", "mga order na na-check", "pesanan disemak"],
  "correct": ["ត្រឹមត្រូវ", "正确", "đúng", "tama", "betul"],
  "to check": ["ត្រូវពិនិត្យ", "待核对", "cần kiểm", "susuriin", "perlu disemak"],
  "due today": ["ដល់ថ្ងៃនេះ", "今日到达", "đến hôm nay", "darating ngayon", "tiba hari ini"],
  "next 7 days": ["៧ ថ្ងៃខាងមុខ", "未来 7 天", "7 ngày tới", "susunod na 7 araw", "7 hari akan datang"],
  "fabric rolls coming": ["រមូរក្រណាត់កំពុងមក", "在途布卷", "cuộn vải sắp về", "rolyo ng telang darating", "gulungan kain akan tiba"],
  "in transit (all)": ["កំពុងដឹកជញ្ជូន (ទាំងអស់)", "在途（全部）", "đang vận chuyển (tất cả)", "nasa biyahe (lahat)", "dalam transit (semua)"],
  "shipments": ["ការដឹកជញ្ជូន", "货运", "lô hàng", "mga kargamento", "penghantaran"],
  "clearing now": ["កំពុងបោសសម្អាត", "正在清关", "đang thông quan", "kasalukuyang kini-clear", "sedang dilepaskan"],
  "declarations filed": ["ប្រកាសបានដាក់", "已申报", "tờ khai đã nộp", "deklarasyong naisumite", "pengisytiharan difailkan"],
  "garment lines": ["ខ្សែសម្លៀកបំពាក់", "成衣行", "dòng sản phẩm", "linya ng damit", "baris pakaian"],
  "rolls issued": ["រមូរបានបញ្ចេញ", "已发布卷", "cuộn đã cấp", "rolyong naibigay", "gulungan dikeluarkan"],
  "rolls still in the warehouse": ["រមូរនៅក្នុងឃ្លាំង", "仍在仓库的布卷", "cuộn còn trong kho", "rolyong nasa bodega pa", "gulungan masih di gudang"],
  "lots issued / total": ["ឡូតបានបញ្ចេញ / សរុប", "已发批次 / 总数", "lô đã cấp / tổng", "lot na naibigay / kabuuan", "lot dikeluarkan / jumlah"],
  "line runs": ["ការរត់ខ្សែ", "产线排程", "lượt chuyền", "takbo ng linya", "larian barisan"],
  "lines": ["ខ្សែ", "产线", "chuyền", "mga linya", "barisan"],
  "factories": ["អគារ", "厂房", "nhà xưởng", "mga gusali", "bangunan"],
  "customers": ["អតិថិជន", "客户", "khách hàng", "mga customer", "pelanggan"],
  "tasks": ["កិច្ចការ", "任务", "công việc", "mga gawain", "tugas"],
  "styles": ["ម៉ូដ", "款式", "mã hàng", "mga istilo", "gaya"],
  "ready for line": ["រួចរាល់សម្រាប់ខ្សែ", "可上线", "sẵn sàng lên chuyền", "handa para sa linya", "sedia untuk barisan"],
  "in preparation": ["កំពុងរៀបចំ", "准备中", "đang chuẩn bị", "inihahanda", "dalam persediaan"],
  "open capacity within 14 days": ["សមត្ថភាពទំនេរក្នុង ១៤ ថ្ងៃ", "14 天内有空余产能", "còn năng lực trong 14 ngày", "bakanteng kapasidad sa loob ng 14 araw", "kapasiti kosong dalam 14 hari"],
  "loaded until": ["មានការងាររហូតដល់", "排产至", "đã xếp đến", "may load hanggang", "dimuatkan hingga"],
  "starting in the next 7 days": ["ចាប់ផ្តើមក្នុង ៧ ថ្ងៃខាងមុខ", "未来 7 天开始", "bắt đầu trong 7 ngày tới", "magsisimula sa susunod na 7 araw", "bermula dalam 7 hari akan datang"],
  "ex-factory in the next 7 days": ["ចេញពីរោងចក្រក្នុង ៧ ថ្ងៃខាងមុខ", "未来 7 天出厂", "xuất xưởng trong 7 ngày tới", "ex-factory sa susunod na 7 araw", "keluar kilang dalam 7 hari akan datang"],
  "not shipped yet": ["មិនទាន់ដឹកចេញ", "尚未出货", "chưa xuất", "hindi pa naipapadala", "belum dihantar"],
  "waiting for fabric, sewing within 14 days": ["រង់ចាំក្រណាត់ ដេរក្នុង ១៤ ថ្ងៃ", "等面料，14 天内开缝", "chờ vải, may trong 14 ngày", "naghihintay ng tela, tahi sa loob ng 14 araw", "menunggu kain, jahit dalam 14 hari"],
  "orders with every sample approved": ["ការបញ្ជាទិញដែលគំរូទាំងអស់បានអនុម័ត", "样衣全部确认的订单", "đơn đã duyệt hết mẫu", "mga order na aprubado ang lahat ng sample", "pesanan semua sampel diluluskan"],
  "orders with samples still to approve": ["ការបញ្ជាទិញដែលគំរូនៅរង់ចាំអនុម័ត", "样衣仍待确认的订单", "đơn còn mẫu chờ duyệt", "mga order na may sample pang aaprubahan", "pesanan dengan sampel belum diluluskan"],
  "sample stages": ["ដំណាក់កាលគំរូ", "样衣阶段", "giai đoạn mẫu", "mga yugto ng sample", "peringkat sampel"],
  "order value": ["តម្លៃការបញ្ជាទិញ", "订单金额", "giá trị đơn", "halaga ng order", "nilai pesanan"],
  "fob a set": ["FOB មួយឈុត", "每套 FOB", "FOB mỗi bộ", "FOB bawat set", "FOB satu set"],
  "margin": ["ប្រាក់ចំណេញ", "利润率", "biên lợi nhuận", "margin", "margin"],
  "brand target": ["គោលដៅម៉ាក", "品牌目标价", "giá mục tiêu", "target ng brand", "sasaran jenama"],
  "cost per minute": ["ថ្លៃក្នុងមួយនាទី", "每分钟成本", "chi phí mỗi phút", "gastos bawat minuto", "kos seminit"],
  "orders under the brand target": ["ការបញ្ជាទិញក្រោមគោលដៅម៉ាក", "低于品牌目标价的订单", "đơn dưới giá mục tiêu", "mga order na mas mababa sa target", "pesanan bawah sasaran jenama"],
  "orders over the brand target": ["ការបញ្ជាទិញលើសគោលដៅម៉ាក", "高于品牌目标价的订单", "đơn vượt giá mục tiêu", "mga order na lampas sa target", "pesanan melebihi sasaran jenama"],
  "markers": ["ម៉ាកឃ័រ", "唛架", "sơ đồ", "mga marker", "marker"],
  "lays": ["ស្រទាប់", "铺布床", "bàn trải", "mga lay", "hamparan"],
  "average marker efficiency": ["ប្រសិទ្ធភាពម៉ាកឃ័រមធ្យម", "平均唛架利用率", "hiệu suất sơ đồ trung bình", "average na kahusayan ng marker", "purata kecekapan marker"],
  "order qty": ["បរិមាណបញ្ជាទិញ", "订单数量", "số lượng đơn", "dami ng order", "kuantiti pesanan"],
  "orders cutting now": ["ការបញ្ជាទិញកំពុងកាត់", "正在裁剪的订单", "đơn đang cắt", "mga order na kini-cut ngayon", "pesanan sedang dipotong"],
  "orders cut": ["ការបញ្ជាទិញកាត់រួច", "已裁完订单", "đơn đã cắt", "mga order na na-cut", "pesanan siap dipotong"],
  "orders to cut": ["ការបញ្ជាទិញត្រូវកាត់", "待裁订单", "đơn chờ cắt", "mga order na ika-cut", "pesanan untuk dipotong"],
  "completed": ["បានបញ្ចប់", "已完成", "đã hoàn thành", "kumpleto", "selesai"],
  "not started": ["មិនទាន់ចាប់ផ្តើម", "未开始", "chưa bắt đầu", "hindi pa nasisimulan", "belum bermula"],
  "booked": ["បានកក់", "已订购", "đã đặt", "naka-book", "ditempah"],
  "approvals pending": ["ការអនុម័តកំពុងរង់ចាំ", "待审批", "chờ duyệt", "nakabinbing pag-apruba", "kelulusan belum selesai"],
  "value booked": ["តម្លៃបានកក់", "已订购金额", "giá trị đã đặt", "halagang naka-book", "nilai ditempah"],
  "materials (bom lines)": ["សម្ភារៈ (ជួរ BOM)", "物料（BOM 行）", "vật tư (dòng BOM)", "materyales (linya ng BOM)", "bahan (baris BOM)"],
  "documents missing": ["ឯកសារខ្វះ", "缺少单据", "thiếu chứng từ", "kulang ang dokumento", "dokumen tiada"],
  "status": ["ស្ថានភាព", "状态", "trạng thái", "katayuan", "status"],
  "fabric warehouse": ["ឃ្លាំងក្រណាត់", "面料仓库", "kho vải", "bodega ng tela", "gudang kain"],
  "rolls in the warehouse": ["រមូរក្នុងឃ្លាំង", "仓库内卷数", "số cuộn trong kho", "mga rolyo sa bodega", "gulungan dalam gudang"],
  "cages in use / free": ["ទ្រុងកំពុងប្រើ / ទំនេរ", "使用中 / 空闲笼位", "lồng đang dùng / trống", "mga cage na gamit / bakante", "sangkar diguna / kosong"],
  "tonnes": ["តោន", "吨", "tấn", "tonelada", "tan"],
  "total value": ["តម្លៃសរុប", "总价值", "tổng giá trị", "kabuuang halaga", "jumlah nilai"],
  "value on hold": ["តម្លៃផ្អាក", "暂扣价值", "giá trị bị giữ", "halagang naka-hold", "nilai ditahan"],
  "value of returned fabric": ["តម្លៃក្រណាត់ត្រឡប់", "退回面料价值", "giá trị vải trả lại", "halaga ng ibinalik na tela", "nilai kain dipulangkan"],
  "value of damaged fabric": ["តម្លៃក្រណាត់ខូច", "损坏面料价值", "giá trị vải hỏng", "halaga ng sirang tela", "nilai kain rosak"],
  "by status": ["តាមស្ថានភាព", "按状态", "theo trạng thái", "ayon sa katayuan", "mengikut status"],
  "by factory": ["តាមអគារ", "按厂房", "theo nhà xưởng", "ayon sa gusali", "mengikut bangunan"],
  "by customer": ["តាមអតិថិជន", "按客户", "theo khách hàng", "ayon sa customer", "mengikut pelanggan"],
  "by line": ["តាមខ្សែ", "按产线", "theo chuyền", "ayon sa linya", "mengikut barisan"],
  "needs attention": ["ត្រូវយកចិត្តទុកដាក់", "需要关注", "cần chú ý", "kailangang tingnan", "perlu perhatian"],
  "late": ["យឺត", "延迟", "trễ", "huli", "lewat"],
  "next": ["បន្ទាប់", "下一个", "tiếp theo", "susunod", "seterusnya"],
  // status words on the screens
  "waiting for fabric": ["រង់ចាំក្រណាត់", "等面料", "chờ vải", "naghihintay ng tela", "menunggu kain"],
  "fabric in-house, waiting to cut": ["ក្រណាត់មកដល់ រង់ចាំកាត់", "面料已到厂，待裁剪", "vải đã về, chờ cắt", "nasa pabrika ang tela, naghihintay ma-cut", "kain sudah tiba, menunggu dipotong"],
  "finishing and final inspection": ["បញ្ចប់ និងត្រួតពិនិត្យចុងក្រោយ", "后整与终检", "hoàn thiện và kiểm cuối", "finishing at final inspection", "kemasan dan pemeriksaan akhir"],
  "running today": ["ដំណើរការថ្ងៃនេះ", "今日运行", "chạy hôm nay", "tumatakbo ngayon", "berjalan hari ini"],
  "received at the fc warehouse": ["បានទទួលនៅឃ្លាំង FC", "已到 FC 仓库", "đã nhận tại kho FC", "natanggap sa bodega ng FC", "diterima di gudang FC"],
  "in production at the supplier": ["កំពុងផលិតនៅអ្នកផ្គត់ផ្គង់", "供应商生产中", "đang sản xuất tại nhà cung cấp", "ginagawa pa sa supplier", "dalam pengeluaran di pembekal"],
  "at the port or border, in customs clearance": ["នៅកំពង់ផែ ឬព្រំដែន កំពុងបោសសម្អាតគយ", "在港口或边境清关中", "tại cảng hoặc cửa khẩu, đang thông quan", "nasa pantalan o hangganan, sa customs clearance", "di pelabuhan atau sempadan, dalam pelepasan kastam"],
  "customs cleared, on the truck to the factory": ["បានបោសសម្អាតគយ កំពុងដឹកមករោងចក្រ", "已清关，卡车运往工厂", "đã thông quan, đang chở về nhà máy", "na-clear na, nasa trak papuntang pabrika", "sudah dilepaskan, dalam lori ke kilang"],
  "at sea": ["នៅលើសមុទ្រ", "海运中", "trên biển", "nasa dagat", "di laut"],
  "on the road": ["តាមផ្លូវ", "陆运中", "trên đường", "nasa daan", "di jalan"],
  "waiting for inspection": ["រង់ចាំការត្រួតពិនិត្យ", "待检验", "chờ kiểm tra", "naghihintay ng inspeksyon", "menunggu pemeriksaan"],
  "held for negotiation": ["ផ្អាកសម្រាប់ការចរចា", "暂扣待协商", "giữ lại để thương lượng", "naka-hold para sa negosasyon", "ditahan untuk rundingan"],
  "in the lab": ["នៅមន្ទីរពិសោធន៍", "实验室中", "trong phòng thí nghiệm", "nasa lab", "di makmal"],
  "count mismatch": ["ចំនួនមិនត្រូវគ្នា", "数量不符", "lệch số lượng", "hindi tugma ang bilang", "kiraan tidak sepadan"],
  "issuing today": ["កំពុងបញ្ចេញថ្ងៃនេះ", "今日发放中", "đang cấp hôm nay", "ibinibigay ngayon", "dikeluarkan hari ini"],
  "cutting now": ["កំពុងកាត់", "正在裁剪", "đang cắt", "kini-cut ngayon", "sedang dipotong"],
  "all booked": ["កក់គ្រប់", "全部已订", "đã đặt hết", "naka-book lahat", "semua ditempah"],
  "on track": ["តាមផែនការ", "正常推进", "đúng tiến độ", "nasa iskedyul", "mengikut jadual"],
  "ready": ["រួចរាល់", "就绪", "sẵn sàng", "handa", "sedia"],
  "shipped": ["បានដឹកចេញ", "已出货", "đã xuất", "naipadala", "dihantar"],
  "sewing": ["កំពុងដេរ", "缝制中", "đang may", "tinatahi", "sedang dijahit"],
  "cutting": ["កំពុងកាត់", "裁剪中", "đang cắt", "kini-cut", "sedang dipotong"],
  "finished": ["បានបញ្ចប់", "已完成", "đã xong", "tapos na", "selesai"],
  "pass": ["ជាប់", "合格", "đạt", "pasado", "lulus"],
  "fail": ["ធ្លាក់", "不合格", "không đạt", "bagsak", "gagal"],
  "red": ["ក្រហម", "红", "đỏ", "pula", "merah"],
  "amber": ["លឿង", "黄", "vàng", "dilaw", "kuning"],
  "green": ["បៃតង", "绿", "xanh", "berde", "hijau"],
  "tomorrow": ["ថ្ងៃស្អែក", "明天", "ngày mai", "bukas", "esok"],
  "pcs": ["ឯកតា", "件", "chiếc", "pcs", "helai"],
  "rolls": ["រមូរ", "卷", "cuộn", "rolyo", "gulungan"],
  "of": ["ក្នុងចំណោម", "/", "trên", "sa", "daripada"],
};
const PH_RE = new RegExp(`(?<![A-Za-z0-9-])(${Object.keys(PH).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ /g, "\\s+")).join("|")})(?![A-Za-z0-9-])`, "gi");
/** English template → the person's language (phrases of these screens, then the shared labels); codes stay. */
export function loc(text, lang) {
  const li = LI[lang];
  if (li === undefined) return String(text || "");
  const out = phrases(text, lang).replace(/\[[^\]]*\]\([^)]*\)|[^[]+|\[/g, (seg) => {
    if (seg.startsWith("[") && seg.includes("](")) return seg; // links are rendered separately
    return seg.replace(PH_RE, (m, _g, at, all) => {
      if (all.slice(at + m.length, at + m.length + 2) === " →") return m;
      const tr = PH[m.toLowerCase().replace(/\s+/g, " ")];
      return tr ? (tr[li] === "/" ? "/" : tr[li]) : m;
    });
  });
  return localizeLabels(out, lang);
}

const OPEN = { en: "Open", km: "បើក", zh: "打开", vi: "Mở", tl: "Buksan", ms: "Buka" };
const MORE = { en: "… and {n} more", km: "… និង {n} ទៀត", zh: "… 另有 {n} 项", vi: "… và {n} mục nữa", tl: "… at {n} pa", ms: "… dan {n} lagi" };
const SLOW = { en: "The {p} screen is slow to load right now — please ask again in a moment.", km: "អេក្រង់ {p} កំពុងផ្ទុកយឺត — សូមសួរម្តងទៀតបន្តិចទៀត។", zh: "{p} 页面现在加载较慢，请稍后再问。", vi: "Màn hình {p} đang tải chậm — vui lòng hỏi lại sau giây lát.", tl: "Mabagal mag-load ang {p} ngayon — pakitanong ulit mamaya.", ms: "Skrin {p} lambat dimuatkan sekarang — sila tanya semula sebentar lagi." };
const NONE = { en: "none", km: "គ្មាន", zh: "无", vi: "không có", tl: "wala", ms: "tiada" };
export const linkOf = (lang, label, path) => `\n\n[${OPEN[lang] || OPEN.en} → ${siteName(lang, label)}](${BASE}${path})`;
export const bullets = (xs, n = 8, lang = "en") => (xs.length
  ? xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n${(MORE[lang] || MORE.en).replace("{n}", xs.length - n)}` : "")
  : `• ${NONE[lang] || NONE.en}`);
/** "Label value · Label value" from [label, value] pairs. */
export const kvLine = (pairs) => pairs.filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k}: ${num(v)}`).join(" · ");

/* ───────────── M4 wording (same rules as the HR and CSR PAs) ───────────── */
const nums = (x) => (String(x).replace(/\[[^\]]*\]\([^)]*\)/g, "").match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[,.]$/, "").replace(/,/g, ""));
/** Keep the M4 wording only when it is in the asked language and its figures are the records' figures. */
function m4Ok(w, lang, headline, facts) {
  if (!w) return false;
  const script = lang === "km" ? /[\u1780-\u17FF]/ : lang === "zh" ? /[\u4E00-\u9FFF]/ : null;
  if (script && !script.test(w)) return false;
  if (lang !== "en" && ((w.match(/\b(the|and|of|which|is|are|orders?|lines?|today)\b/gi) || []).length >= 3)) return false;
  const head = nums(headline); const known = new Set(nums(facts)); const said = nums(w);
  return head.every((n) => said.includes(n)) && said.every((n) => known.has(n));
}

/**
 * One department PA built from skills. Each skill: { key, re, topic?, fn, path, run(t) → {head, body} | null,
 * count?(): number } — `head` is the headline (English, with the figures), `body` the detail lines.
 * Returns { answer, counts, route, ask }.
 */
const PAGE_Q = /summari[sz]e|this page|what page|which page|ទំព័រនេះ|这个页面|本页|trang này|pahinang ito|halaman ini/i;
export function makeDeptPa({ slug, pageName, skills, overview, urgent }) {
  const byKey = Object.fromEntries(skills.map((s) => [s.key, s]));
  function route(raw) {
    const t = String(raw || "").toLowerCase().replace(/^\[topic: ([^\]]+)\]\s*/, "$1 ").trim();
    const topic = skills.find((s) => s.topic && t.startsWith(s.topic.toLowerCase()));
    if (topic) return [topic, t];
    for (const s of skills) if (s.re && s.re.test(t)) return [s, t];
    return [null, t];
  }
  async function run(s, t) {
    const t0 = Date.now();
    const a = await s.run(t).catch(() => null);
    if (!a) return null;
    const oldest = Math.min(...USED.filter(([when]) => when >= t0).map(([, at]) => at));
    return { head: a.head, body: a.body || "", fn: a.fn || s.fn, path: a.path || s.path, readAt: Number.isFinite(oldest) && Date.now() - oldest > 120e3 ? oldest : 0 };
  }
  const textOf = (a, lang) => { const en = `${a.head}${a.body ? `\n\n${a.body}` : ""}`; return lang === "en" ? en : loc(en, lang); };
  /** The badge / "Waiting now" figure of every topic chip — the same figure its answer leads with. */
  async function counts() {
    const out = {};
    await Promise.all(skills.filter((s) => s.topic && s.count).map(async (s) => { const n = await s.count().catch(() => null); if (Number.isFinite(n)) out[s.topic] = n; }));
    return out;
  }
  async function answer(message, history = [], uiLang = "en", opts = {}) { // opts: see records-first.js
    const raw = String(message || "").trim();
    if (!raw || /\btasks? (and|&) alerts\b|\bmy (tasks|approvals)\b|^tasks?\??$|កិច្ចការ|任务|nhiệm vụ|gawain|tugas/i.test(raw.replace(/^\[topic: [^\]]+\]/i, ""))) return null; // tasks & approvals: the shared PA path
    const lang = deptLang(raw.replace(/^\[topic: [^\]]+\]\s*/i, ""), uiLang);
    const [hit, t] = route(raw);
    const s = hit || (PAGE_Q.test(raw) ? byKey[overview] : null); // "Summarize this page": the overview, no M4 job
    if (s) {
      const a = await run(s, t);
      if (!a) return { text: (SLOW[lang] || SLOW.en).replace("{p}", s.fn) + linkOf(lang, s.fn, s.path), source: "slow" };
      const link = linkOf(lang, a.fn, a.path);
      if (lang === "en") return { text: readLine(a.readAt, "en") + textOf(a, "en") + link, source: "records" };
      return { text: readLine(a.readAt, lang) + textOf(a, lang) + link, source: "template" }; // our own words: no M4 job for what the records answer
    }
    if (opts.skillOnly) return null;
    const gen = await generalReply(raw, lang, history);
    if (gen) return gen;
    if (!overview) return null;
    // No skill for it: the PA's overview figures go to the M4 as FACTS; the overview itself if the M4 is busy.
    const o = await run(byKey[overview], "");
    if (!o) return null;
    const facts = `ANSWER FROM THE RECORDS (${pageName} of TEST FACTORY CO LTD; answer the question from these only):\n${textOf(o, "en").replace(/\*\*/g, "")}`;
    const w = await m4Words({ pa: slug, page: pageName, question: raw, facts, lang });
    if (w && m4Ok(w, lang, "", facts)) return { text: w, source: "m4" };
    return { text: textOf(o, lang) + linkOf(lang, o.fn, o.path), source: "template" };
  }
  /** Test hook: the same path as the chat. */
  const ask = (q, uiLang = "en") => answer(q, [], uiLang);
  /** The greeting's "Most urgent" line, from the same screens. */
  const urgentLine = () => (urgent ? urgent().catch(() => "") : Promise.resolve(""));
  return { answer, counts, urgent: urgentLine, route: (q) => route(q)[0]?.key || null, ask, skills: byKey };
}
