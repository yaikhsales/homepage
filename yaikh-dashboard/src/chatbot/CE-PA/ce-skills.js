/* CE PA skills in six languages (2026-12-22, the HR / CSR method). Two sources, both the CE screens' own stores:
 *  • the classic CE screens (Standard Time, GSD, Product Development, Operation Breakdown, Line Balancing,
 *    Machine Layout / Inventory, Attendance) — the detail lines come from ce-pa.js A, unchanged;
 *  • the newer CE modules (Cut/Sew/Pack productivity, Style Costing, Cost Centers, CPM, Downtimes, Learning
 *    Curve, Skill Inventory, Machine Requirement / Allocation) — the same demo world as ce/v2/Preview.js,
 *    including what a visitor edited there (kept in this browser).
 * Every headline is our own template; non-English answers use the M4 only with the number guard. Open → links. */
import { skillAnswer, bulletsOf, lang6 } from "../pa-skill-answer";
import { A, loadCe, balanceOf, cePage } from "./ce-pa";
import { T, vocab } from "./ce-i18n";

const L = bulletsOf(T);
const f = (n, d = 1) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const ago = (date) => Math.floor((Date.now() - new Date(date).getTime()) / 864e5);
const today = () => new Date().toISOString().slice(0, 10);
/** the body lines of an A answer (its first line is replaced by our headline) */
const bodyOf = (s) => String(s).split("\n").slice(1).filter((l) => l.trim()).join("\n");
let V = null;
const v2 = async () => {
  if (V) return V;
  const [P, K, M] = await Promise.all([import("../../ce/v2/Preview"), import("../../ce/v2/kit"), import("../../ce/v2/Machine")]);
  V = { ...P.ceV2Data, rnd: K.rnd, daysAgo: K.daysAgo, wName: M.ceWorkerName };
  return V;
};

const SK = {
  /* ---- classic CE screens ---- */
  async std(lang) {
    const d = await loadCe(); const s = d.std.lib.filter((r) => r.smv != null);
    return { text: `📚 **${T(lang, "std", { n: d.std.lib.length, s: s.length, p: d.std.lib.length - s.length, avg: f(s.reduce((a, r) => a + r.smv, 0) / Math.max(1, s.length), 3) })}**\n${bodyOf(A.stdSummary(d))}`, fn: "Standard Time Library", path: "/ce/standard-time-library" };
  },
  async pending(lang) {
    const d = await loadCe();
    return { text: `⏳ **${T(lang, "pending", { n: d.std.lib.filter((r) => r.smv == null).length, all: d.std.lib.length })}**\n${bodyOf(A.pendingAi(d))}`, fn: "Standard Time Library", path: "/ce/standard-time-library" };
  },
  async topSmv(lang) {
    const d = await loadCe(); const s = d.std.lib.filter((r) => r.smv != null);
    return { text: `⏱ **${T(lang, "topSmv", { n: s.length, avg: f(s.reduce((a, r) => a + r.smv, 0) / Math.max(1, s.length), 3) })}**\n${bodyOf(A.topSmv(d)).split("\n").filter((l) => l.startsWith("•")).join("\n")}`, fn: "Standard Time Library", path: "/ce/standard-time-library" };
  },
  async stale(lang) {
    const d = await loadCe();
    return { text: `📅 **${T(lang, "stale", { n: d.std.lib.filter((r) => r.date && ago(r.date) > 30).length })}**\n${bodyOf(A.staleStudies(d)).split("\n").filter((l) => l.startsWith("•")).join("\n")}`, fn: "Standard Time Library", path: "/ce/standard-time-library" };
  },
  async gsd(lang) {
    const d = await loadCe();
    return { text: `🧩 **${T(lang, "gsd", { n: d.std.gsd.filter((c) => c.active && !c.verified).length, all: d.std.gsd.length })}**\n${bodyOf(A.gsdUnverified(d)).split("\n").filter((l) => l.startsWith("•")).join("\n")}`, fn: "GSD Code Master", path: "/ce/settings/gsd-codes" };
  },
  async styles(lang) {
    const d = await loadCe(); const c = (s) => d.prod.styles.filter((x) => x.status === s).length;
    return { text: `👕 **${T(lang, "styles", { n: d.prod.styles.length, dev: c("Development"), smp: c("Sampling"), apr: c("Approved") })}**\n${bodyOf(A.styles(d)).split("\n").filter((l) => l.startsWith("•")).join("\n")}`, fn: "Product Development", path: "/ce/product-development/operation-list" };
  },
  async drafts(lang) {
    const d = await loadCe();
    return { text: `📝 **${T(lang, "drafts", { n: d.prod.styles.reduce((a, s) => a + s.versions.filter((v) => v.status === "Draft").length, 0) })}**\n${bodyOf(A.drafts(d)).split("\n").filter((l) => l.startsWith("•")).join("\n")}`, fn: "Product Development", path: "/ce/product-development/operation-list" };
  },
  async breakdowns(lang) {
    const d = await loadCe();
    return { text: `🧾 **${T(lang, "breakdowns", { n: d.prod.breakdowns.length })}**\n${bodyOf(A.breakdowns(d))}`, fn: "Operation Breakdown", path: "/ce/operation-breakdown/list" };
  },
  async bottleneck(lang, t) {
    const d = await loadCe(); const page = cePage();
    const named = d.prod.breakdowns.find((b) => t.includes(String(b.style).toLowerCase()));
    if (page.line && !named) { // the "people for the target" screen: answer with the line the person is looking at
      const l = page.line, say = { en: `OP ${l.n} ${l.name} is the slowest: it makes ${l.makes} of ${l.target} pieces. It needs ${l.need} workers and has ${l.have}.`, km: `OP ${l.n} ${l.name} យឺតជាងគេ៖ ធ្វើបាន ${l.makes} ក្នុងចំណោម ${l.target} ផលិតផល។ ត្រូវការកម្មករ ${l.need} នាក់ មាន ${l.have} នាក់។`, zh: `OP ${l.n} ${l.name} 最慢：目标 ${l.target} 件，只能做 ${l.makes} 件。需要 ${l.need} 名工人，现有 ${l.have} 名。`, vi: `OP ${l.n} ${l.name} chậm nhất: làm được ${l.makes} / ${l.target} sản phẩm. Cần ${l.need} công nhân, hiện có ${l.have}.`, tl: `Pinakamabagal ang OP ${l.n} ${l.name}: ${l.makes} sa ${l.target} piraso ang nagagawa. Kailangan ng ${l.need} manggagawa, mayroong ${l.have}.`, ms: `OP ${l.n} ${l.name} paling lambat: menghasilkan ${l.makes} daripada ${l.target} helai. Perlu ${l.need} pekerja, ada ${l.have}.` };
      return { text: `🚧 **${say[lang] || say.en}**`, fn: "Line Balancing", path: "/ce/line-balancing" };
    }
    const b = named || d.prod.breakdowns.find((x) => x.id === page.section) || d.prod.breakdowns[0]; if (!b) return null;
    const x = balanceOf(d, b, page.operators || 28, page.minutes || 480, page.eff || 85);
    return { text: `🚧 **${T(lang, "bottleneck", { style: b.style, st: x.bottleneck.n, pct: f((x.max / x.takt) * 100, 0) })}**\n${A.bottleneck(d, { ...page, section: b.id }).split("\n").slice(1).join("\n")}`, fn: "Line Balancing", path: `/ce/line-balancing/${b.id}` };
  },
  async balance(lang) {
    const d = await loadCe(); const xs = d.prod.breakdowns.map((b) => balanceOf(d, b).bal);
    return { text: `⚖ **${T(lang, "balance", { best: f(Math.max(...xs)), low: f(Math.min(...xs)) })}**\n${bodyOf(A.allBalances(d))}`, fn: "Line Balancing", path: "/ce/line-balancing/day" };
  },
  async repair(lang) {
    const d = await loadCe();
    return { text: `🔧 **${T(lang, "repair", { n: d.mach.machines.filter((m) => m.status === "Maintenance").length, all: d.mach.machines.length })}**\n${bodyOf(A.repair(d))}`, fn: "Machine Inventory", path: "/ce/machine-inventory" };
  },
  async overdue(lang) {
    const d = await loadCe();
    return { text: `🛠 **${T(lang, "overdue", { n: d.mach.machines.filter((m) => ago(m.serviced) > 90).length })}**\n${bodyOf(A.overdue(d))}`, fn: "Machine Inventory", path: "/ce/machine-inventory" };
  },
  async inventory(lang) {
    const d = await loadCe(); const c = (s) => d.mach.machines.filter((m) => m.status === s).length;
    return { text: `🧵 **${T(lang, "inventory", { n: d.mach.machines.length, act: c("Active"), rep: c("Maintenance"), ina: c("Inactive"), on: d.mach.machines.filter((m) => /^Line/.test(m.location)).length })}**\n${bodyOf(A.inventory(d))}`, fn: "Machine Inventory", path: "/ce/machine-inventory" };
  },
  async attendance(lang, t) {
    const d = await loadCe(); const page = cePage(); const date = page.date || today();
    const per = d.mach.lines.filter((l) => l.slots.some((s) => s.worker)).filter((l) => page.sub !== "attendance" || l.name === page.section).map((l) => d.lineAttendance(l, date));
    const tot = per.reduce((a, x) => ({ s: a.s + x.staffed, p: a.p + x.present, l: a.l + x.late }), { s: 0, p: 0, l: 0 });
    const kind = /absent|អវត្តមាន|缺勤|vắng|wala|tidak hadir/.test(t) ? "absent" : /\blate\b|យឺត|迟到|trễ|huli|lewat/.test(t) ? "late" : null;
    return { text: `👥 **${T(lang, "attendance", { date, p: tot.p, s: tot.s, a: tot.s - tot.p, l: tot.l })}**\n${bodyOf(A.attendance(d, page, kind))}`, fn: "Machine Layout · Attendance", path: "/ce/machine-layout" };
  },
  async layout(lang) {
    const d = await loadCe();
    const m = d.mach.lines.reduce((a, l) => a + l.slots.filter((s) => s.machine).length, 0), w = d.mach.lines.reduce((a, l) => a + l.slots.filter((s) => s.worker).length, 0);
    return { text: `🏭 **${T(lang, "layout", { n: d.mach.lines.length, m, w })}**\n${bodyOf(A.layout(d))}`, fn: "Machine Layout", path: "/ce/machine-layout" };
  },
  async empty(lang) {
    const d = await loadCe();
    return { text: `⬜ **${T(lang, "empty", { n: d.mach.lines.reduce((a, l) => a + l.slots.filter((s) => !s.machine).length, 0) })}**\n${bodyOf(A.empty(d))}`, fn: "Machine Layout", path: "/ce/machine-layout" };
  },
  /* ---- the newer CE modules (ce/v2/Preview.js world) ---- */
  async productivity(lang) {
    const v = await v2(); const w = v.world(); const tot = (k) => w.lines.reduce((a, x) => a + x[k], 0);
    const eff = (w.lines.reduce((a, x) => a + x.out * x.smv, 0) / w.lines.reduce((a, x) => a + x.opers * v.MIN_DAY, 0)) * 100;
    const xs = w.lines.map((l) => `${l.name} · ${l.style} ${l.garment || ""} · cut ${l.cut} · sewn ${l.out} / target ${l.target} · packed ${l.pack} · efficiency ${f(l.eff)}%`);
    return { text: `📈 **${T(lang, "productivity", { cut: tot("cut").toLocaleString("en-US"), out: tot("out").toLocaleString("en-US"), target: tot("target").toLocaleString("en-US"), pack: tot("pack").toLocaleString("en-US"), eff: f(eff) })}**\n${L(lang, xs, 10)}`, fn: "Cut, Sew, Pack productivity", path: "/ce/productivity" };
  },
  async efficiency(lang) {
    const v = await v2(); const w = v.world(); const ls = [...w.lines].sort((a, b) => b.eff - a.eff);
    const eff = (w.lines.reduce((a, x) => a + x.out * x.smv, 0) / w.lines.reduce((a, x) => a + x.opers * v.MIN_DAY, 0)) * 100;
    const xs = ls.map((l) => `${l.name}: ${f(l.eff)}% · ${l.opers} operators · SMV ${f(l.smv, 3)}`);
    return { text: `⚡ **${T(lang, "efficiency", { eff: f(eff), best: `${ls[0].name} ${f(ls[0].eff)}%`, low: `${ls[ls.length - 1].name} ${f(ls[ls.length - 1].eff)}%` })}**\n${L(lang, xs, 10)}`, fn: "Team performance", path: "/ce/team-performance" };
  },
  async costing(lang) {
    const v = await v2(); const w = v.world(); const ov = v.lsGet("ce-v2-style-costing", {});
    const rows = w.prod.styles.map((s) => ({ s, c: v.costOf(s, w, ov[s.fsn] || {}) }));
    const xs = rows.map((r) => `${r.s.fsn} ${r.s.garment} · SMV ${f(r.c.smv, 3)} · CM $${f(r.c.cm, 2)} · FOB $${f(r.c.fob, 2)} · buyer price $${f(r.c.quote, 2)}${r.c.quote < r.c.fob ? " ⚠️" : ""}`);
    return { text: `💲 **${T(lang, "costing", { n: rows.length, fob: f(rows.reduce((a, r) => a + r.c.fob, 0) / rows.length, 2), cm: f(rows.reduce((a, r) => a + r.c.cm, 0) / rows.length, 2), below: rows.filter((r) => r.c.quote < r.c.fob).length })}**\n${L(lang, xs, 10)}`, fn: "Style Costing", path: "/ce/style-costing" };
  },
  async centers(lang) {
    const v = await v2(); const w = v.world(); const cc = v.centers(w);
    const tot = cc.reduce((a, c) => a + c.total, 0), dir = cc.filter((c) => c.kind === "Direct").reduce((a, c) => a + c.total, 0);
    const sam = w.lines.reduce((a, l) => a + l.out * v.DAYS * l.smv, 0);
    const xs = [...cc].sort((a, b) => b.total - a.total).map((c) => `${c.id} ${c.name} · ${c.kind} · ${c.head} heads · $${f(c.total, 0)}`);
    return { text: `🏦 **${T(lang, "centers", { tot: f(tot, 0), dir: f((dir / tot) * 100, 0), ind: f(((tot - dir) / tot) * 100, 0), cpsm: f(tot / Math.max(1, sam), 4) })}**\n${L(lang, xs, 10)}`, fn: "Cost Centers", path: "/ce/cost-centers" };
  },
  async cpm(lang) {
    const v = await v2(); const w = v.world(); const avg = w.lines.reduce((a, l) => a + l.ecpm, 0) / w.lines.length;
    const xs = w.lines.map((l) => `${l.name}: effective CPM $${f(l.ecpm, 4)} · CPM @100% $${f(l.cpm, 4)} · efficiency ${f(l.eff)}%`);
    return { text: `⏲ **${T(lang, "cpm", { avg: f(avg, 4), n: w.lines.length })}**\n${L(lang, xs, 10)}`, fn: "CPM", path: "/ce/cpm" };
  },
  async downtime(lang) {
    const v = await v2(); const w = v.world(); const chg = v.lsGet("ce-v2-downtimes", { added: [], edits: {}, deleted: [] });
    const all = [...(chg.added || []), ...v.downtimes(w)].filter((x) => !(chg.deleted || []).includes(x.id)).map((x) => ({ ...x, ...((chg.edits || {})[x.id] || {}) }));
    const min = all.reduce((a, x) => a + Number(x.min), 0);
    const by = Object.entries(all.reduce((a, x) => ({ ...a, [x.reason]: (a[x.reason] || 0) + Number(x.min) }), {})).sort((a, b) => b[1] - a[1]);
    const byLine = w.lines.map((l) => `${l.name}: ${all.filter((x) => x.line === l.name).reduce((a, x) => a + Number(x.min), 0)} min lost`);
    return { text: `⏸ **${T(lang, "downtime", { n: all.length, min, top: by[0] ? by[0][0] : "—" })}**\n${L(lang, [...by.slice(0, 5).map(([k, m]) => `${k}: ${m} min lost`), ...byLine], 14)}`, fn: "Downtimes", path: "/ce/downtimes" };
  },
  async learning(lang) {
    const v = await v2(); const w = v.world();
    const news = w.lines.flatMap((l) => l.slots.filter((s) => s.worker).slice(-3).map((s) => ({ l, s }))).slice(0, 10).map(({ l, s }) => {
      const days = 12 + Math.floor(v.rnd(s.worker + "d", 0, 18)), k = v.rnd(s.worker + "k", 6.5, 13);
      const pts = Array.from({ length: days }, (_, dd) => Math.max(15, 88 * (1 - Math.exp(-(dd + 1) / k)) + v.rnd(s.worker + dd, -5, 5)));
      return { name: v.wName(s.worker), line: l.name, op: s.op, days, now: pts[pts.length - 1], hit: pts.findIndex((p) => p >= 60) >= 0 };
    });
    const std = (d) => 88 * (1 - Math.exp(-Math.min(30, d) / 9));
    const slow = news.filter((n) => n.now - std(n.days) < -5);
    const xs = news.map((n) => `${n.name} · ${n.line} · ${n.op || ""} · day ${n.days} · ${Math.round(n.now)}% (curve ${Math.round(std(n.days))}%)${n.now - std(n.days) < -5 ? " · behind the curve" : ""}`);
    return { text: `📚 **${T(lang, "learning", { n: news.length, slow: slow.length, hit: news.filter((n) => n.hit).length })}**\n${L(lang, xs, 10)}`, fn: "Learning Curve", path: "/ce/learning-curve" };
  },
  async skills(lang) {
    const v = await v2(); const w = v.world(); const limit = v.daysAgo(365);
    const rows = w.lines.flatMap((l) => l.slots.filter((s) => s.worker).map((s) => ({ l, sk: v.skillsOf(s.worker, s.mtype), cert: v.daysAgo(Math.floor(v.rnd(s.worker + "c", 20, 400))) })));
    const n = (r) => r.sk.filter(Boolean).length;
    const xs = w.lines.map((l) => { const rs = rows.filter((r) => r.l === l); return `${l.name}: ${rs.length} operators · ${rs.filter((r) => n(r) >= 3).length} multi-skilled`; });
    return { text: `🧠 **${T(lang, "skills", { n: rows.length, multi: rows.filter((r) => n(r) >= 3).length, single: rows.filter((r) => n(r) <= 1).length, cert: rows.filter((r) => r.cert < limit).length })}**\n${L(lang, xs, 10)}`, fn: "Skill Inventory", path: "/ce/skill-inventory" };
  },
  async mreq(lang) {
    const v = await v2(); const w = v.world(); const pool = v.freePool(w.mach);
    const next = w.prod.styles.filter((s) => s.status !== "Approved" || !w.lines.some((l) => l.style === s.fsn));
    const st = next[0] || w.prod.styles[0]; const nd = v.need(v.opsOf(st));
    const rows = Object.entries(nd).map(([k, n]) => ({ k, n, free: pool[k] || 0, buy: Math.max(0, n - (pool[k] || 0)) }));
    const xs = rows.map((r) => `${r.k}: ${r.n} needed · ${r.free} free · ${r.buy} to buy`);
    return { text: `🪡 **${T(lang, "mreq", { style: `${st.fsn} ${st.garment}`, n: rows.reduce((a, r) => a + r.n, 0), free: rows.reduce((a, r) => a + Math.min(r.n, r.free), 0), buy: rows.reduce((a, r) => a + r.buy, 0) })}**\n${L(lang, xs, 12)}`, fn: "Machine Requirement", path: "/ce/machine-requirement" };
  },
  async alloc(lang) {
    const v = await v2(); const w = v.world();
    const rows = w.lines.map((l) => { const have = {}; l.slots.filter((x) => x.machine).forEach((x) => { have[x.mtype] = (have[x.mtype] || 0) + 1; }); const want = v.need(l.ops);
      const ks = [...new Set([...Object.keys(have), ...Object.keys(want)])]; const dd = ks.map((k) => (have[k] || 0) - (want[k] || 0));
      return { l, short: dd.filter((x) => x < 0).reduce((a, x) => a - x, 0), surplus: dd.filter((x) => x > 0).reduce((a, x) => a + x, 0) }; });
    const xs = rows.map((r) => `${r.l.name} · ${r.l.style} · short ${r.short} · surplus ${r.surplus}`);
    return { text: `🔀 **${T(lang, "alloc", { short: rows.reduce((a, r) => a + r.short, 0), surplus: rows.reduce((a, r) => a + r.surplus, 0), n: rows.length })}**\n${L(lang, xs, 10)}`, fn: "Machine Allocation", path: "/ce/machine-allocation" };
  },
};

const ROUTES = [
  [/bottleneck|slowest station|over takt|above takt|កកស្ទះ|ស្ទះ|瓶颈|điểm nghẽn|kesesakan/, "bottleneck"],
  [/style cost|costing|\bfob\b|\bcm\b|buyer price|quote|margin|ថ្លៃដើមតាមម៉ូដ|款式成本|成本核算|giá thành|gastos bawat estilo|kos gaya/, "costing"],
  [/cost cent|cost center|department cost|monthly cost|direct cost|indirect|មជ្ឈមណ្ឌលថ្លៃដើម|成本中心|月度成本|trung tâm chi phí|chi phí tháng|buwanang gastos|pusat kos|kos bulanan/, "centers"],
  [/\bcpm\b|cost per minute|per minute|ថ្លៃដើមក្នុងមួយនាទី|每分钟成本|chi phí mỗi phút|gastos bawat minuto|kos setiap minit/, "cpm"],
  [/downtime|stoppage|lost minutes|minutes lost|ពេលផ្អាក|停机|thời gian dừng|paghinto|masa henti/, "downtime"],
  [/learning curve|new operator|ខ្សែកោងការរៀន|学习曲线|新员工|đường cong học tập|công nhân mới|bagong operator|lengkung pembelajaran|operator baharu/, "learning"],
  [/skill|multi-?skill|certif|ជំនាញ|技能|kỹ năng|kasanayan|kemahiran/, "skills"],
  [/machine requirement|machines? (needed|need) for|next style|តម្រូវការម៉ាស៊ីន|机器需求|下一款|nhu cầu máy|mã tiếp theo|kailangang makina|keperluan mesin|gaya seterusnya/, "mreq"],
  [/allocation|short of machines|surplus|ការបែងចែកម៉ាស៊ីន|机器分配|phân bổ máy|alokasyon|peruntukan mesin/, "alloc"],
  [/productivity|output|how many (pcs|pieces)|sewn|packed|cut today|ផលិតភាព|ផលិតផល|产量|生产力|năng suất|sản lượng|produktibidad|produktiviti|pengeluaran/, "productivity"],
  [/line efficien|efficiency by line|which line.*(best|worst|efficien)|team performance|ប្រសិទ្ធភាពខ្សែ|产线效率|hiệu suất chuyền|efficiency ng linya|kecekapan barisan/, "efficiency"],
  [/balanc|takt|តុល្យភាព|平衡|cân bằng|imbangan/, "balance"],
  [/pending ai|not studied|no smv|without smv|need.*stud|រង់ចាំការសិក្សា|等待 ?ai|chờ nghiên cứu|naghihintay ng ai|menunggu kajian/, "pending"],
  [/older than|stale|re-?study|old stud|ចាស់ជាង|超过 ?30|quá 30|lampas 30|lebih 30/, "stale"],
  [/highest smv|longest|slowest op|heaviest op|top smv|smv ខ្ពស់|最高.*smv|smv.*最高|smv cao nhất|pinakamataas na smv|smv tertinggi/, "topSmv"],
  [/\bgsd\b|\btmu\b|unverified|verify/, "gsd"],
  [/repair|maintenance|broken|ជួសជុល|ខូច|维修|đang sửa|hỏng|inaayos|sira|dibaiki|rosak/, "repair"],
  [/overdue|service|ថែទាំ|保养|bảo dưỡng|serbisyo|servis/, "overdue"],
  [/absent|\blate\b|attendance|present|អវត្តមាន|វត្តមាន|យឺត|缺勤|考勤|迟到|出勤|vắng|chấm công|trễ|absent|attendance|huli|kehadiran|tidak hadir|lewat/, "attendance"],
  [/empty station|free station|open station|គ្មានម៉ាស៊ីន|没有机器|空工位|không có máy|walang makina|tiada mesin/, "empty"],
  [/approve|draft|version|អនុម័ត|批准|待批|duyệt|aprub|kelulusan/, "drafts"],
  [/in development|sampling|styles?\b|ម៉ូដ|款式|mã hàng|estilo|gaya/, "styles"],
  [/breakdown|ការបំបែក|工序分解|phân tích công đoạn|pecahan operasi/, "breakdowns"],
  [/inventory|how many machines|machine count|ម៉ាស៊ីនប៉ុន្មាន|多少台|bao nhiêu máy|ilang makina|berapa mesin/, "inventory"],
  [/layout|\blines?\b|ប្លង់|布局|sơ đồ|susun atur/, "layout"],
  [/standard time|\bsmv\b|library|ពេលស្តង់ដារ|标准工时|thời gian chuẩn|masa standard/, "std"],
];
const route = (t) => (ROUTES.find(([re]) => re.test(t)) || [])[1] || null;

const CFG = { pa: "ce", pageName: "CE — Industrial Engineering", T, vocab, route, skills: SK, overview: "std", factsKeys: ["std", "balance", "productivity", "costing", "centers", "downtime", "repair", "attendance"] };
/** CE answers in six languages; null when no CE skill fits (then ce-pa.js answers as before). */
export async function ceSkillAnswer(message, history, uiLang, opts = {}) {
  const raw = String(message || "").replace(/^\[Topic: ([^\]]+)\]\s*/, "$1 ").trim().toLowerCase();
  if (!route(raw) && (lang6(raw, uiLang) === "en" || /summari[sz]e|this page|ទំព័រនេះ|这个页面/.test(raw))) return null; // English page summaries and open questions stay with ce-pa.js
  // "Versions to approve" is a CE question (Product Development), not the PA task list
  return skillAnswer(CFG, String(message || "").replace(/\bto approve\b/i, "awaiting approval"), history, uiLang, opts);
}
if (typeof window !== "undefined") window.__yaiCePa = { ask: (q, l) => ceSkillAnswer(q, [], l || "en"), route };
