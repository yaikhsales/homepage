// YTM training demo — seed data for TEST FACTORY CO., LTD.
// The shape follows the factory's machine-control module (machine types with Khmer / Chinese / English names,
// buildings, sewing lines and stations, repair tickets with wait / repair minutes, PM schedules, stock takes,
// oil-leak reports, PC & IT assets). Every person, ID, phone, machine number and figure here is invented.
// The same seed is exported for Yai Training on mac.tl, so both show the same numbers on the same day.

export const FACTORY = "TEST FACTORY CO., LTD.";

// ---------- deterministic random ----------
export const mulberry = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pad = (n, w) => String(n).padStart(w, "0");

// ---------- machine types (main groups) ----------
export const TYPES = [
  { code: "CG", km: "ផ្នែកតុកាត់", zh: "切割台部分", en: "Cutting" },
  { code: "IG", km: "ផ្នែកអ៊ុត", zh: "熨烫部", en: "Ironing section" },
  { code: "PG", km: "ផ្នែកវេចខ្ចប់", zh: "包装工段", en: "Packing" },
  { code: "SG", km: "ប្រភេទម៉ាស៊ីនដេរ", zh: "衣车", en: "Sewing machine" },
  { code: "PO", km: "ផលិតកម្មផ្សេង", zh: "生產－其他", en: "Production Other" },
  { code: "NP", km: "ប្រភេទម៉ាស៊ីនមិនផលិត", zh: "非生产设备", en: "Non production machine" },
  { code: "WG", km: "ផ្នែកបោកគក់", zh: "洗水部", en: "Washing" },
  { code: "SA", km: "គ្រឿងបន្លាស់ដេរ & ផ្សេង", zh: "車縫配件", en: "Sewing Accessories" },
  { code: "WE", km: "ផ្នែកឃ្លាំង", zh: "仓库", en: "Warehouse" },
  { code: "QA", km: "ផ្នែកធានាគុណភាព", zh: "品质保证部", en: "Quality Assurance (QA)" },
];

// subtypes: code, type, km, zh, en, powered (has a motor / electrics), oil (oil-lubricated head), PM days, models
const SG_MODELS = { LS: ["JUKI DDL-9000C", "Brother S-7300A", "Jack A4F"], OL: ["Pegasus M952", "Siruba 747K", "JUKI MO-6814S"], CS: ["Pegasus W664", "Yamato VC2700", "Siruba F007K"], OT: ["Kansai DFB-1404", "JUKI LK-1900B", "Brother RH-9820"] };
export const SUBTYPES = [
  ["SGLS-1N", "SG", "ម៉ាស៊ីនម្ជុល១", "平车", "1 needle lockstitch Machine", 1, 1, 30, "LS", 18],
  ["SGLS-1NPBN", "SG", "ម៉ាស៊ីនម្ជុលមួយសំបុក", "平车防鳥巢", "1 needle lockstitch Machine Prevent Bird Nest", 1, 1, 30, "LS", 4],
  ["SGLS-2N", "SG", "ម៉ាស៊ីនម្ជុល២ សោគា", "双针平车", "2 needle lockstitch Machine", 1, 1, 30, "LS", 3],
  ["SGLS-ET", "SG", "ម៉ាស៊ីនម្ជុល1មានកាំបិតកាត់ (DDPC)", "带刀單針平车", "Lockstitch Machine with Vertical Edge Trimmer", 1, 1, 30, "LS", 2],
  ["SGOL-4T", "SG", "ម៉ាស៊ីនផុងអំបោះ៤ ធម្មតា", "四线钑骨车", "4 thread overlock machine", 1, 1, 21, "OL", 16],
  ["SGOL-5T", "SG", "ម៉ាស៊ីនផុងអំបោះ៥", "五线钑骨车", "5 thread overlock machine", 1, 1, 21, "OL", 4],
  ["SGOL-4TS", "SG", "ម៉ាស៊ីនផុងអំបោះ4ក្បាលតូច", "四线小嘴钑骨车", "Small Cylinder-bed, 4 thread overlock Machine 14-16 cm", 1, 1, 21, "OL", 3],
  ["SGOL-3TS", "SG", "ម៉ាស៊ីនផុងអំបោះ៣ក្បាលតូច", "三线小嘴钑骨车", "Small Cylinder-bed, 3 thread overlock Machine 14-16 cm", 1, 1, 21, "OL", 2],
  ["SGCS-CB", "SG", "ម៉ាស៊ីនអូសក្បាលមធ្យម", "冚车中方头", "Cylinder-bed, Top & Bottom Coverstitch Machine", 1, 1, 21, "CS", 14],
  ["SGCS-FB", "SG", "ម៉ាស៊ីនអូសម៉ាលី", "拉冚车", "Flat-bed, Top & Bottom Coverstitch Machine for collarette attaching", 1, 1, 21, "CS", 4],
  ["SGCS-SCB", "SG", "ម៉ាស៊ីនគុណអូសក្បាលតូច", "电子小头冚车", "Small Cylinder-bed, Top and Bottom Coverstitch Machine 27-29cm", 1, 1, 21, "CS", 3],
  ["SGCS-LHT", "SG", "ម៉ាស៊ីនគុណជៀជើងកាំបិទឆ្វេងអូតូ", "电子左切刀冚车", "Cylinder-bed Coverstitch for hemming (left hand fabric trimmer)", 1, 1, 21, "CS", 3],
  ["SGCS-CBCS", "SG", "ម៉ាស៊ីនគុណអូសថ្នេរញឹកកន្ទុយ", "冚车中方头密縫", "Flatlock dense stitching", 1, 1, 21, "CS", 2],
  ["SGOT-4N6T", "SG", "ម៉ាស៊ីនអោបអំបោះ៦", "四针六线车", "4 Needle 6 Thread Flat-seamer machine", 1, 1, 21, "OT", 8],
  ["SGOT-BT", "SG", "ម៉ាស៊ីនសាប់អូតូ", "电子打枣车", "Computer-controlled, High-speed, Bartacking Sewing System", 1, 1, 45, "OT", 4],
  ["SGOT-BNH", "SG", "ម៉ាស៊ីនស្រេះរន្ធឡេវ", "钮门车", "Button Holing Machine", 1, 1, 45, "OT", 2],
  ["SGOT-BNS", "SG", "ម៉ាស៊ីនវាយឡេវ", "釘钮机", "Button Sewing Machine", 1, 1, 45, "OT", 2],
  ["SGOT-MNDC", "SG", "ម៉ាស៊ីនអូសចង្កេះ", "裤头车", "Multi needle double chain stitch machine", 1, 1, 30, "OT", 2],
  ["SGOT-BS", "SG", "ម៉ាស៊ីនឆឹត", "挑脚车", "Blind stitch machine", 1, 1, 30, "OT", 1],
  ["SGZZ-1N", "SG", "ម៉ាស៊ីនម្ជុល១ ស៊ីសាក់", "單針人字车", "1 needle lockstitch Zigzag stitching machine", 1, 1, 30, "LS", 1],
  ["SGDC-2N", "SG", "ម៉ាស៊ីនផ្កាដូងម្ជុល២", "双针锁链车", "2 needle double chainstitch machine", 1, 1, 30, "OT", 1],
  ["SGAT-EJ", "SG", "ម៉ាស៊ីនអូតូដេរកៅស៊ូ", "自动接橡筋机", "Auto elastic joining machine", 1, 1, 45, "OT", 1],
  ["CGAFT", "CG", "តុកាត់", "拉布枱", "Air flotation table", 1, 0, 90, null, 0],
  ["CGAT-FC", "CG", "ម៉ាស៊ីនតុកាត់ អូតូ", "自動裁床", "Auto Cutter Machine", 1, 1, 30, null, 0],
  ["CGAT-FS", "CG", "ម៉ាស៊ីនអូសក្រណាត់", "拉布机", "Fabric Spreading Machine", 1, 1, 30, null, 0],
  ["CGCC", "CG", "ម៉ូទ័រកាត់ដៃអូតូ", "电剪", "Cloth Cutter", 1, 1, 30, null, 0],
  ["CGBK", "CG", "ម៉ាស៊ីនកាត់ស្ពៃ", "帶刀裁剪机", "Band Knife Machine", 1, 1, 30, null, 0],
  ["CGFM", "CG", "ម៉ាស៊ីនអ៊ុតកៅស៊ូ", "粘衬机", "Fusing Machine", 1, 0, 60, null, 0],
  ["CGHT-AP", "CG", "ម៉ាស៊ីនអ៊ុតផ្លាក់", "烫标机", "Heat Transfer Label Machine Auto Picker", 1, 0, 60, null, 0],
  ["IGIT", "IG", "តាបអ៊ុត", "烫台", "Ironing Table", 1, 0, 60, null, 0],
  ["PGMD", "PG", "ម៉ាស៊ីនពិនិត្យម្ជុល", "验针机", "Metal Detector", 1, 0, 90, null, 0],
  ["PGCD", "PG", "ម៉ាស៊ីនពិនិត្យកាតុង", "纸箱验针机", "Carton Metal Detector", 1, 0, 90, null, 0],
  ["PGBM", "PG", "ម៉ាស៊ីនរុំកាតុង", "打包机", "Packing Belt Machine", 1, 1, 60, null, 0],
  ["POCB", "PO", "ខ្សែក្រវាត់ដឹកជញ្ជូន", "输送带", "Conveyor belt", 1, 1, 60, null, 0],
  ["NPCR", "NP", "ម៉ាស៊ីនបង្ហាប់ខ្យល់", "空压机", "Compressor", 1, 1, 30, null, 0],
  ["NPGR", "NP", "ម៉ាស៊ីនភ្លើង", "发电机", "Generator", 1, 1, 30, null, 0],
  ["NPAC", "NP", "ម៉ាស៊ីនត្រជាក់", "空调", "Air Conditioner", 1, 0, 90, null, 0],
  ["NPDM", "NP", "ម៉ាស៊ីនចម្រោះទឹកផឹក", "饮水机", "Drinking Water Filter Machine", 1, 0, 90, null, 0],
  ["WGWM", "WG", "ម៉ាស៊ីនបោកគក់", "洗衣机", "Washing Machine", 1, 1, 60, null, 0],
  ["SAWT", "SA", "តុដេរ (ដៃ)", "手工台", "Manual work table", 0, 0, 180, null, 0],
  ["SATF", "SA", "តុពិនិត្យ (ដៃ)", "检查台", "Manual trimming / checking table", 0, 0, 180, null, 0],
  ["WETR", "WE", "រទេះរុញ (ដៃ)", "手推车", "Hand trolley", 0, 0, 180, null, 0],
  ["QAFI", "QA", "ម៉ាស៊ីនពិនិត្យក្រណាត់", "验布机", "Fabric Inspection Machine", 1, 1, 60, null, 0],
].map(([code, type, km, zh, en, powered, oil, pm, models, w]) => ({ code, type, km, zh, en, powered: !!powered, oil: !!oil, pmDays: pm, models: models ? SG_MODELS[models] : null, w }));
export const SUB = Object.fromEntries(SUBTYPES.map((s) => [s.code, s]));
const OTHER_MODELS = { CG: ["Eastman Blue Streak II", "Hoshi HS-750", "Kuris Auto-C 6"], IG: ["Steam-Pro IT-1200"], PG: ["Hashima HN-770", "Tech-Detect TD-9"], PO: ["Flexline 30m"], NP: ["Atlas GA-37", "Denyo DCA-150", "Daikin FTKC", "AquaPure 300"], WG: ["Primus FS-40"], SA: ["Local made"], WE: ["Local made"], QA: ["Inspecto FI-180"] };

// ---------- repair problems (checklist) and solutions ----------
export const PROBLEMS = [
  { code: "SM1", no: "YTM-RC-202601-0007", name: "SM1-换款调车 ដូរម៉ូតសេរ៉េម៉ាស៊ីន", en: "Style change machine set-up", w: 1, oil: false, sew: true },
  { code: "SM2", no: "YTM-RC-202601-0006", name: "SM2-跳线 លោតអំបោះ", en: "Skipped stitch", w: 26, oil: false, sew: true },
  { code: "SM3", no: "YTM-RC-202601-0005", name: "SM3-断线 ដាច់អំបោះ", en: "Thread breaking", w: 19, oil: false, sew: true },
  { code: "SM4", no: "YTM-RC-202601-0004", name: "SM4-断针 បាក់ម្ជុល", en: "Needle broken", w: 7, oil: false, sew: true },
  { code: "SM5", no: "YTM-RC-202601-0003", name: "SM5-调线迹 សេរ៉េថ្នេរ", en: "Stitch adjustment", w: 2, oil: false, sew: true },
  { code: "SM6", no: "YTM-RC-202601-0008", name: "SM6-焊压脚针板 ជើងសង្កត់/បន្ទះម្ជុល", en: "Presser foot / needle plate (attachments)", w: 2, oil: false, sew: true },
  { code: "SM7", no: "YTM-RC-202601-0002", name: "SM7-其他问题 បញ្ហាផ្សេងៗ", en: "Other problems", w: 36, oil: false, sew: false },
  { code: "SM8", no: "YTM-RC-202601-0001", name: "SM8-漏油 ហូរប្រេង", en: "Oil leak", w: 1.2, oil: true, sew: true },
  { code: "EL1", no: "YTM-RC-202601-0011", name: "ខូចម៉ូទ័រ / Broken Motor", en: "Broken motor", w: 0.6, oil: false, sew: false },
  { code: "EL2", no: "YTM-RC-202601-0012", name: "ខូចកុងតាក់ / Broken switch", en: "Broken switch", w: 0.6, oil: false, sew: false },
  { code: "EL3", no: "YTM-RC-202601-0013", name: "Counter / Sensor", en: "Counter / sensor fault", w: 0.4, oil: false, sew: false },
  { code: "EL4", no: "YTM-RC-202601-0014", name: "បែកទុយយោខ្យល់ / Air duct burst", en: "Air duct burst", w: 0.3, oil: false, sew: false },
  { code: "EL5", no: "YTM-RC-202601-0015", name: "ដាច់ខ្សែពាន / Belt broken / 皮带断了", en: "Belt broken", w: 0.5, oil: false, sew: false },
  { code: "CT1", no: "YTM-RC-202601-0016", name: "ដូរកាំបិត / Change the blade / 换刀片", en: "Change the blade", w: 0.5, oil: false, sew: false, cut: true },
];
export const PROB = Object.fromEntries(PROBLEMS.map((p) => [p.code, p]));
export const SOLUTIONS = ["Adjust / re-set (調較零件 សេរ៉េគ្រឿងបន្លាស់)", "Replace Spare Part", "Waiting Spare Part", "Replace Machine", "Clean & oil", "Re-thread & tension set"];
export const CONDITIONS = ["Good", "Fair", "Poor"];

// ---------- buildings, lines, stations ----------
export const BUILDINGS = [
  { id: "WH", name: "ឃ្លាំងម៉ាស៊ីន 衣车仓库", en: "Machine Warehouse", area: "Warehouse", lines: ["Machine Warehouse A", "Machine Warehouse B", "Machine Warehouse C"] },
  { id: "A", name: "អគារ A - A 区", en: "Building A", area: "Sewing", lines: ["Line 1", "Line 2", "Line 3"] },
  { id: "B", name: "អគារ B - B 区", en: "Building B", area: "Sewing", lines: ["Line 4", "Line 5"] },
  { id: "C", name: "អគារ C - C 区", en: "Building C", area: "Sewing", lines: ["Line 6", "Line 7"] },
  { id: "D", name: "អគារ D - D 区", en: "Building D", area: "Cutting · Heat transfer · Packing · Sample", lines: ["Cutting", "Heat Transfer", "Packing", "Sample Room", "QA Room", "Utility"] },
  { id: "SC", name: "ឃ្លាំងអេតចាយ 报废仓库", en: "Scrap Warehouse", area: "Scrap", lines: ["Scrap"] },
];
/** Bin-based blocks: every non-sewing area is split into bins (A1, A2 … each holding a set number of machines) so
 *  a person can walk straight to the bin. Sewing lines keep their line + station. A–C also get a "Spare Area". */
export const EXTRA_BLOCKS = { A: ["Spare Area"], B: ["Spare Area"], C: ["Spare Area"] };
export const blocksOf = (b) => [...((BUILDING[b] || {}).lines || []), ...(EXTRA_BLOCKS[b] || [])];
export const isBinBlock = (b, line) => !["A", "B", "C"].includes(b) || (EXTRA_BLOCKS[b] || []).includes(line);
export const BIN_PREFIX = { "Machine Warehouse A": "A", "Machine Warehouse B": "B", "Machine Warehouse C": "C", Cutting: "CT", "Heat Transfer": "HT", Packing: "PK", "Sample Room": "SR", "QA Room": "QA", Utility: "UT", Scrap: "S" };
export const binPrefix = (b, line) => (line === "Spare Area" ? b + "S" : BIN_PREFIX[line] || line.slice(0, 2).toUpperCase());
export const STATIONS = 34; // a sewing line has two rows of 17 stations (R01–R34) along the conveyor
export const st = (n) => "R" + pad(n, 2);
export const BUILDING = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
export const lineBuilding = (line) => (BUILDINGS.find((b) => b.lines.includes(line)) || {}).id;

// ---------- people (all invented) ----------
const MECH = [
  ["TF2104", "Keo Sokha", "Mechanic Supervisor"], ["TF2117", "Chan Vibol", "Mechanic Leader A"], ["TF2133", "Mao Rithy", "Mechanic Leader B"],
  ["TF2148", "Pich Vuthy", "Mechanic Leader C"], ["TF2156", "Ouk Piseth", "Mechanic"], ["TF2162", "Heng Bunthoeun", "Mechanic"],
  ["TF2179", "Yim Sambath", "Mechanic"], ["TF2185", "Prak Visal", "Mechanic"], ["TF2191", "Touch Chamroeun", "Mechanic"],
  ["TF2208", "Vann Sitha", "Mechanic"], ["TF2214", "Nget Ratanak", "Mechanic"], ["TF2227", "Seng Kimhour", "Mechanic"],
  ["TF2233", "Lim Chhayly", "Mechanic"], ["TF2246", "Noun Sovanna", "Mechanic"], ["TF2252", "Ros Phearum", "Mechanic"],
  ["TF2268", "Chhun Vathana", "Mechanic"], ["TF2271", "Phan Daravuth", "Mechanic"], ["TF2289", "Zhang Wei", "Technician (Auto machines)"],
];
export const MECHANICS = MECH.map(([id, name, role], i) => ({ id, name, role, phone: "0xx-xxx-" + (300 + i), lines: [], building: i === 0 ? "All" : i <= 3 ? ["A", "B", "C"][i - 1] : ["A", "B", "C", "D"][i % 4] }));
MECHANICS.forEach((m) => { if (m.building === "All") m.lines = ["All lines"]; else m.lines = (BUILDING[m.building] || { lines: [] }).lines.filter((_, j) => m.role.startsWith("Mechanic Leader") || j % 4 === MECHANICS.indexOf(m) % 4); });
// Line setup (Gamini 2026-12-30): each sewing line has its own mechanic; the supervisor is the mechanic-in-charge who may reassign.
export const LINE_SETUP = Object.fromEntries(BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).flatMap((b) => { const ms = MECHANICS.filter((m) => m.role === "Mechanic" && m.building === b.id); return b.lines.map((l, i) => [l, ms[i % ms.length]]); }));
export const IN_CHARGE = MECHANICS[0];
// the sewing worker at a station (made-up names, always the same one for a station)
const FAM = ["Chea", "Sok", "Keo", "Meas", "Prum", "Yin", "Mom", "Tes", "Orn", "Heng", "Sam", "Chhim", "Nov"]; const GIV = ["Sreynich", "Channa", "Sokha", "Pheap", "Kunthy", "Davin", "Sreymao", "Vanna", "Ratha", "Chantrea", "Sopheap", "Maly", "Theary", "Samnang", "Nary", "Kolab", "Sina"];
export const workerOf = (line, station) => { const l = Number(String(line).replace(/\D/g, "")); const n = Number(String(station).replace(/\D/g, "")); if (!l || !n) return null; const k = l * 34 + n; return { id: "TF" + (6000 + k), name: FAM[(k * 5) % 13] + " " + GIV[(k * 3) % 17] }; };
const REP = ["Srey Leakhena", "Chea Sreypov", "Dy Sokunthea", "Mean Chanthy", "Phal Sreymom", "Kong Rachana", "Tep Sophorn", "Ung Malika", "Sao Kunthea", "Long Sreyneang",
  "Meas Davy", "Yous Lina", "Chhay Sopheak", "Rin Chanmony", "Pov Sreyroth", "Kao Vanny", "Thy Somaly", "Hak Pisey", "Nuon Sreyka", "Oum Raksa",
  "Bun Kanika", "Soy Sreylin", "Huot Chenda", "Sim Nita", "Loch Bopha", "Nhim Sokleng", "Vy Channary", "Khiev Rotha", "Eng Sreyda", "Moeun Tola"];
export const REPORTERS = REP.map((name, i) => ({ id: "TF" + (5100 + i * 7), name, role: i % 5 === 0 ? "QC Inspector" : "Line Leader", line: "Line " + ((i % 7) + 1) }));
export const DEMO_USER = { id: "TF0001", name: "Demo User", role: "Factory Manager" };

export const SUPPLIERS = [
  { alias: "GNM", name: "Golden Needle Machinery Co., Ltd." }, { alias: "MSE", name: "Mekong Sewing Equipment" }, { alias: "AIS", name: "Angkor Industrial Supply" },
  { alias: "DMR", name: "Delta Machine Rental" }, { alias: "PTP", name: "Phnom Penh Tech Parts" }, { alias: "RSM", name: "River Side Machinery" },
];
export const FACTORIES = ["TEST FACTORY 2 (Kampong Speu)", "Partner Garment A (demo)", "Delta Machine Rental — depot", "Golden Needle — service centre"];
export const BRANDS = ["JUKI", "Brother", "Jack", "Pegasus", "Siruba", "Kansai Special", "Yamato", "Eastman", "Hashima", "Atlas", "Daikin", "Local made"];
export const MOTORS = ["Servo (direct drive)", "Servo (belt)", "Clutch motor", "Stepper (auto)", "None (manual)"];

// ---------- the seed ----------
const DAY = 864e5;
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
export const dayKey = (d = new Date()) => isoDay(d.getTime() - d.getTimezoneOffset() * 60000);

export function buildSeed(now = Date.now()) {
  const R = mulberry(20261221);
  const ri = (a, b) => Math.floor(a + R() * (b - a + 1));
  const pick = (xs) => xs[Math.floor(R() * xs.length)];
  const wpick = (xs) => { const tot = xs.reduce((s, x) => s + x.w, 0); let r = R() * tot; for (const x of xs) { r -= x.w; if (r <= 0) return x; } return xs[xs.length - 1]; };
  const today0 = new Date(dayKey(new Date(now)) + "T00:00:00").getTime();
  const seq = {};
  const sgW = SUBTYPES.filter((s) => s.type === "SG" && s.w > 0);
  const machines = [];
  const mk = (sub, b, line, station, extra = {}) => {
    const s = SUB[sub]; seq[sub] = (seq[sub] || 0) + 1;
    const model = s.models ? pick(s.models) : pick(OTHER_MODELS[s.type] || ["Local made"]);
    const brand = model.split(" ")[0] === "Local" ? "Local made" : model.split(" ")[0] === "Kansai" ? "Kansai Special" : model.split(" ")[0];
    const r = R(); const owned = r < 0.76 ? "Buy" : r < 0.95 ? "Rent" : "Lend";
    const entry = isoDay(today0 - ri(owned === "Buy" ? 300 : 20, owned === "Buy" ? 2400 : 400) * DAY);
    // last PM inside its interval for ~94 % of machines; ~6 % are late by 1–12 days
    const late = s.powered && R() < 0.045;
    const lastPm = isoDay(today0 - (late ? s.pmDays + ri(1, 12) : ri(0, s.pmDays - 1)) * DAY);
    const m = {
      no: `TF-${sub}-${pad(seq[sub], 5)}`, sub, type: s.type, brand, model, serial: (brand.slice(0, 2) + pad(ri(100000, 999999), 6)).toUpperCase(),
      motor: !s.powered ? "None (manual)" : s.type === "SG" ? (R() < 0.8 ? "Servo (direct drive)" : "Servo (belt)") : sub.startsWith("CGAT") ? "Stepper (auto)" : "Servo (belt)",
      owned, supplier: pick(SUPPLIERS).name, asset: "FA-" + entry.slice(0, 4) + "-" + pad(ri(1, 9999), 4), payDate: entry, entry,
      rate: owned === "Rent" ? [0.8, 1, 1.2, 1.5][ri(0, 3)] : 0, active: b === "SC" ? "Inactive" : "Active",
      building: b, line, station, usage: b === "WH" ? "Remain" : b === "SC" ? "Scrap" : "In Used",
      state: "Normal", pmDays: s.pmDays, lastPm, checklist: "MC-" + sub.split("-")[0], repairChecklist: "RC-" + s.type, ...extra,
    };
    machines.push(m); return m;
  };
  // 7 sewing lines (L01–L07, ~23 sewers each): 23–30 machines each, two rows of stations, a typical knit line recipe
  BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).forEach((b) => b.lines.forEach((line) => {
    const n = ri(23, 30); const used = new Set();
    for (let k = 0; k < n; k++) {
      let stn; do { stn = ri(1, STATIONS); } while (used.has(stn)); used.add(stn);
      mk(wpick(sgW).code, b.id, line, st(stn));
    }
  }));
  // building D rooms
  [["Cutting", ["CGAFT", "CGAFT", "CGAFT", "CGAT-FC", "CGAT-FS", "CGAT-FS", "CGCC", "CGCC", "CGCC", "CGBK", "CGFM"]],
    ["Heat Transfer", ["CGHT-AP", "CGHT-AP", "CGHT-AP", "CGHT-AP", "CGFM"]], ["Packing", ["PGMD", "PGMD", "PGCD", "PGBM", "IGIT", "IGIT", "IGIT", "IGIT", "SATF", "SATF", "WETR"]],
    ["Sample Room", ["SGLS-1N", "SGLS-1N", "SGOL-4T", "SGOL-4T", "SGCS-CB", "SGOT-4N6T", "SAWT", "SAWT"]], ["QA Room", ["QAFI", "QAFI", "SATF"]],
    ["Utility", ["NPCR", "NPCR", "NPGR", "NPAC", "NPAC", "NPAC", "NPDM", "NPDM", "WGWM", "POCB"]]].forEach(([line, subs]) =>
    subs.forEach((sub) => mk(sub, "D", line, "")));
  // warehouse stock (remain), spare areas in A–C, scrap
  [["Machine Warehouse A", 34], ["Machine Warehouse B", 28], ["Machine Warehouse C", 22]].forEach(([line, n]) => { for (let k = 0; k < n; k++) mk(wpick(sgW).code, "WH", line, ""); });
  ["A", "B", "C"].forEach((b) => { for (let k = 0; k < 4 + ri(0, 3); k++) mk(wpick(sgW).code, b, "Spare Area", "", { usage: "Remain" }); });
  for (let k = 0; k < 6; k++) mk(wpick(sgW).code, "SC", "Scrap", "", { active: "Inactive" });
  // bins: [building, block, bins, capacity] — machines of each block fill its bins in order
  const BIN_PLAN = [["WH", "Machine Warehouse A", 4, 10], ["WH", "Machine Warehouse B", 4, 10], ["WH", "Machine Warehouse C", 4, 10],
    ["A", "Spare Area", 3, 8], ["B", "Spare Area", 3, 8], ["C", "Spare Area", 3, 8],
    ["D", "Cutting", 3, 6], ["D", "Heat Transfer", 2, 6], ["D", "Packing", 3, 6], ["D", "Sample Room", 2, 6], ["D", "QA Room", 1, 6], ["D", "Utility", 3, 6], ["SC", "Scrap", 2, 10]];
  const bins = [];
  BIN_PLAN.forEach(([b, line, n, cap]) => {
    const codes = Array.from({ length: n }, (_, i) => binPrefix(b, line) + (i + 1));
    codes.forEach((code) => bins.push({ id: b + "|" + line + "|" + code, building: b, block: line, bin: code, cap }));
    const ms = machines.filter((m) => m.building === b && m.line === line);
    ms.forEach((m, i) => { m.station = codes[Math.min(n - 1, Math.floor((i * n) / ms.length))]; });
  });
  // a few machines with no PM due yet (new) and a few PM today
  const onLine = machines.filter((m) => m.usage === "In Used" && SUB[m.sub].powered);
  for (let k = 0; k < 7; k++) { const m = onLine[ri(0, onLine.length - 1)]; m.lastPm = isoDay(today0 - m.pmDays * DAY); }

  // ---------- repair history (last ~95 days), ~10 a day ----------
  const mechs = MECHANICS.filter((m) => m.role !== "Mechanic Supervisor");
  const lineMechs = (line) => { const b = lineBuilding(line); const xs = mechs.filter((m) => m.building === b); return xs.length ? xs : mechs; };
  const sewing = machines.filter((m) => m.usage === "In Used" && m.type === "SG");
  const otherPowered = machines.filter((m) => m.usage === "In Used" && m.type !== "SG" && SUB[m.sub].powered);
  const repairs = [];
  let rn = 0;
  for (let d = 95; d >= 0; d--) {
    const dayStart = today0 - d * DAY; const n = d === 0 ? ri(5, 8) : ri(6, 14);
    for (let k = 0; k < n; k++) {
      const sew = R() < 0.9; const m = sew ? sewing[ri(0, sewing.length - 1)] : otherPowered[ri(0, otherPowered.length - 1)];
      const pool = PROBLEMS.filter((p) => (sew ? !p.cut : !p.sew && (!p.cut || m.type === "CG")) && (!p.oil || SUB[m.sub].oil));
      const p = wpick(pool);
      const t = dayStart + (7 * 3600 + ri(0, 9.5 * 3600)) * 1000;
      if (d === 0 && t > now - 50 * 60000) continue; // today's history ends before the open tickets
      const wait = ri(1, 12) + (R() < 0.08 ? ri(5, 20) : 0); const fix = ri(3, 18) + (R() < 0.15 ? ri(8, 40) : 0) + (p.code === "EL1" || p.code === "SM8" ? ri(20, 60) : 0);
      const mech = pick(lineMechs(m.line));
      repairs.push({
        id: "RT-" + isoDay(t).replace(/-/g, "").slice(2) + "-" + pad(++rn, 4), machine: m.no, sub: m.sub, problem: p.code, solution: p.code === "SM8" ? "Replace Spare Part" : pick(SOLUTIONS.slice(0, 2).concat(SOLUTIONS.slice(4))),
        reporter: pick(REPORTERS).name, reporterId: null, mechanic: mech.name, mechanicId: mech.id, completedBy: mech.name,
        reportedAt: t, arrivedAt: t + wait * 60000, completedAt: t + (wait + fix) * 60000, building: m.building, line: m.line, station: m.station,
        mc: pick(["Good", "Good", "Good", "Fair"]), oil: SUB[m.sub].oil ? pick(["Good", "Good", "Fair"]) : "N/A", motor: pick(["Good", "Good", "Good", "Fair"]), eff: ri(88, 100),
        status: "Completed", remark: "",
      });
    }
  }
  repairs.forEach((r) => { r.reporterId = (REPORTERS.find((x) => x.name === r.reporter) || {}).id; });
  // live tickets: 2 waiting, 2 being repaired, 2 where the mechanic asked the shop for a part (timers run from these times)
  const on = (line, sub) => sewing.find((m) => m.line === line && m.sub.startsWith(sub) && ![17, 61, 104, 150].some((i) => sewing[i] === m));
  const live = [[sewing[17], "SM2", 3], [sewing[61], "SM3", 9], [sewing[104], "SM7", 7, true], [sewing[150], "SM4", 14, true], [on("Line 3", "SGCS"), "SM2", 26, true, "SP-017"], [on("Line 6", "SGOL"), "SM5", 41, true, "SP-008"]].filter((x) => x[0]);
  live.forEach(([m, pc, mins, started, part], i) => {
    const t = now - mins * 60000; const mech = LINE_SETUP[m.line] || lineMechs(m.line)[0];
    repairs.push({ id: "RT-" + dayKey().replace(/-/g, "").slice(2) + "-" + pad(++rn, 4), machine: m.no, sub: m.sub, problem: pc, solution: "", reporter: REPORTERS[(i * 7) % 30].name, reporterId: REPORTERS[(i * 7) % 30].id,
      mechanic: started ? mech.name : "", mechanicId: started ? mech.id : "", completedBy: "", reportedAt: t, arrivedAt: started ? t + 2 * 60000 : null, completedAt: null,
      building: m.building, line: m.line, station: m.station, mc: "", oil: "", motor: "", eff: null, status: started ? "Repairing" : "Waiting Repair", remark: "", ...(part ? { part } : {}) });
    m.state = started ? "Repairing" : "Waiting Repair";
  });

  // ---------- maintenance history (each machine's last PM, plus the one before for most) ----------
  const maint = [];
  let mn = 0;
  machines.filter((m) => m.usage !== "Scrap" && SUB[m.sub].powered).forEach((m) => {
    const mech = pick(lineMechs(m.line));
    [m.lastPm, isoDay(new Date(m.lastPm).getTime() - m.pmDays * DAY)].forEach((d, j) => {
      if (j === 1 && R() < 0.3) return;
      const t = new Date(d + "T00:00:00").getTime() + (8 * 3600 + ri(0, 8 * 3600)) * 1000;
      if (t > now) return;
      maint.push({ id: "MT-" + d.replace(/-/g, "").slice(2) + "-" + pad(++mn, 4), machine: m.no, sub: m.sub, date: t, scheduled: d, mechanic: mech.name, mechanicId: mech.id, checklist: m.checklist,
        mc: pick(["Good", "Good", "Fair"]), oil: SUB[m.sub].oil ? pick(["Good", "Good", "Fair"]) : "N/A", motor: pick(["Good", "Good", "Fair"]), eff: ri(90, 100), remark: "", building: m.building, line: m.line, station: m.station });
    });
  });
  maint.sort((a, b) => b.date - a.date);

  // ---------- oil-leak reports (sewing heads only) ----------
  const oilMachines = sewing.filter((m) => SUB[m.sub].oil);
  const oil = Array.from({ length: 22 }, (_, i) => {
    const m = oilMachines[ri(0, oilMachines.length - 1)]; const t = today0 - ri(1, 92) * DAY + ri(8, 16) * 3600000;
    return { id: "OL-" + pad(i + 1, 4), machine: m.no, sub: m.sub, problem: pick(["Oil leak under the bed", "Oil drip on fabric", "Oil seal worn", "Oil tank over-filled"]), reporter: pick(REPORTERS).name, reportedAt: t, status: "Completed", completedAt: t + ri(20, 240) * 60000, mechanic: pick(mechs).name, building: m.building, line: m.line, station: m.station };
  }).sort((a, b) => b.reportedAt - a.reportedAt);
  { const m = oilMachines[33]; oil.unshift({ id: "OL-" + pad(23, 4), machine: m.no, sub: m.sub, problem: "Oil drip on fabric", reporter: REPORTERS[4].name, reportedAt: now - 26 * 60000, status: "Reported", completedAt: null, mechanic: "", building: m.building, line: m.line, station: m.station }); }

  // ---------- broken needle log ----------
  const needles = repairs.filter((r) => r.problem === "SM4").slice(-40).map((r, i) => ({ id: "BN-" + pad(i + 1, 4), machine: r.machine, line: r.line, station: r.station, at: r.reportedAt, pieces: R() < 0.95 ? "All pieces found" : "1 piece missing — garments held & metal-detected", reporter: r.reporter, mechanic: r.mechanic, qc: pick(REPORTERS.filter((x) => x.role === "QC Inspector")).name })).reverse();

  // ---------- stock-take sessions ----------
  const stockTakes = [["A", "Line 3", "SG", 6], ["B", "Line 4", "SG", 13], ["WH", "", "SG", 20], ["D", "Cutting", "CG", 34]].map(([b, line, type, ago], i) => {
    const exp = machines.filter((m) => m.building === b && (!line || m.line === line) && m.type === type);
    const missing = exp.filter(() => R() < 0.04).map((m) => m.no);
    return { id: "STK-" + pad(i + 1, 4), date: isoDay(today0 - ago * DAY), building: b, line, type, by: pick(mechs).name, expected: exp.map((m) => m.no), scanned: exp.map((m) => m.no).filter((x) => !missing.includes(x)), status: "Completed" };
  });

  // ---------- temporary line assignments ----------
  const temps = Array.from({ length: 7 }, (_, i) => {
    const m = machines.filter((x) => x.building === "WH")[i * 3]; const tl = "Line " + ri(1, 7);
    return { id: "TMP-" + pad(i + 1, 4), machine: m.no, sub: m.sub, remain: machines.filter((x) => x.building === "WH" && x.sub === m.sub).length, building: lineBuilding(tl), line: tl, by: pick(mechs).name, at: today0 - ri(0, 9) * DAY, status: i < 2 ? "Pending" : i < 5 ? "Assigned" : "Returned" };
  });

  // ---------- machine moves / factory transfers ----------
  const moves = Array.from({ length: 30 }, (_, i) => {
    const m = machines[ri(0, machines.length - 1)]; const to = pick(BUILDINGS.filter((b) => b.id !== "SC")); const tl = pick(to.lines);
    return { id: "MV-" + pad(i + 1, 4), machine: m.no, sub: m.sub, from: (BUILDING[m.building] || {}).en + " · " + m.line, to: to.en + " · " + tl, by: pick(mechs).name, at: today0 - ri(0, 60) * DAY + ri(8, 16) * 3600000, reason: pick(["Style change", "Line balance", "Back from repair", "New order", "Return to warehouse"]) };
  }).sort((a, b) => b.at - a.at);
  const factoryOut = Array.from({ length: 9 }, (_, i) => {
    const m = machines.filter((x) => x.owned !== "Buy")[i]; return { id: "TO-" + pad(i + 1, 4), machine: m.no, sub: m.sub, owned: m.owned, kind: i < 5 ? "Return To Owner" : "Warehouse", to: m.owned === "Rent" ? "Delta Machine Rental — depot" : pick(FACTORIES), truck: "3A-" + ri(1000, 9999), invoice: "INV-TO-" + pad(ri(100, 999), 4), date: isoDay(today0 - ri(3, 80) * DAY), returnDate: isoDay(today0 + ri(10, 90) * DAY), remark: "" };
  });
  const factoryIn = Array.from({ length: 8 }, (_, i) => {
    const m = machines.filter((x) => x.owned !== "Buy")[20 + i]; return { id: "RI-" + pad(i + 1, 4), machine: m.no, sub: m.sub, owned: m.owned, from: m.owned === "Rent" ? "Delta Machine Rental — depot" : pick(FACTORIES), building: m.building, condition: pick(["Good", "Good", "Need service"]), truck: "2B-" + ri(1000, 9999), invoice: "INV-RI-" + pad(ri(100, 999), 4), date: isoDay(today0 - ri(3, 120) * DAY), remark: "" };
  });

  // ---------- invoices, rental payments, sales ----------
  const invoices = SUPPLIERS.slice(0, 5).flatMap((s, i) => [0, 1].map((k) => {
    const ms = machines.filter((m) => m.supplier === s.name && m.owned === "Buy").slice(k * 6, k * 6 + ri(3, 6));
    return { id: "MI-" + pad(i * 2 + k + 1, 4), invoice: "SI-" + (2025 + k) + "-" + pad(ri(100, 999), 4), supplier: s.name, date: isoDay(today0 - ri(30, 700) * DAY), machines: ms.map((m) => m.no), amount: ms.length * [420, 650, 980, 1450][ri(0, 3)], receipts: ri(1, 2) };
  }));
  const sales = Array.from({ length: 4 }, (_, i) => ({ id: "MS-" + pad(i + 1, 4), invoice: "SO-2026-" + pad(ri(10, 99), 3), buyer: pick(SUPPLIERS).name, date: isoDay(today0 - ri(20, 200) * DAY), machines: machines.filter((m) => m.building === "SC").slice(i, i + 1 + (i % 2)).map((m) => m.no), unit: [35, 50, 60, 80][i], status: ["Paid", "Paid", "Unpaid", "Paid"][i], note: "Old machine sold for parts" }));
  const payments = machines.filter((m) => m.owned === "Rent").slice(0, 40).map((m, i) => ({ id: "RP-" + pad(i + 1, 4), machine: m.no, lastPaid: isoDay(today0 - ri(5, 35) * DAY), status: R() < 0.8 ? "Paid" : "Due" }));

  // ---------- requests (rent / lend / buy / return) ----------
  const requests = Array.from({ length: 9 }, (_, i) => ({
    id: String(1796000000000 + i * 123456789 + ri(0, 99999)), from: isoDay(today0 + ri(-20, 10) * DAY), to: isoDay(today0 + ri(15, 120) * DAY), supplier: pick(SUPPLIERS).name,
    type: pick(["Rent", "Rent", "Lend", "Buy", "Return"]), status: i < 3 ? "Pending" : i < 6 ? "Approved" : i < 8 ? "Completed" : "Rejected", items: [{ sub: pick(sgW).code, qty: ri(1, 8) }, ...(R() < 0.5 ? [{ sub: pick(sgW).code, qty: ri(1, 4) }] : [])],
    note: pick(["New order needs more flat-seamers", "Short-term peak for YAIAA50", "Replace old overlocks", "Sample room extra machines", "Return after season"]), by: i % 3 === 0 ? DEMO_USER.name : pick(MECHANICS).name, actionBy: i < 3 ? "" : MECHANICS[0].name, at: today0 - ri(0, 40) * DAY,
  }));

  // ---------- PC & IT assets ----------
  const DEPTS = ["HR", "Accounting", "Merchandising", "Planning", "Production", "QA", "CE / IE", "Warehouse", "Mechanic", "IT", "Admin", "Compliance", "Cutting", "Packing"];
  const ITK = [["PC-LP", "កុំព្យូទ័រយួរដៃ", "Laptop", "PC", 22], ["PC-DS", "កុំព្យូទ័រលើតុ", "Desktop", "PC", 18], ["PC-DS-MINI", "កុំព្យូទ័រលើតុ(ខ្នាតតូច)", "Mini desktop", "PC", 8], ["DYJ-A3", "ម៉ាស៊ីនព្រីន A3", "Printer A3", "DYJ", 6], ["IPAD", "ថេប្លេត", "iPad / tablet", "IPAD", 14], ["SCN", "ម៉ាស៊ីនស្កេន", "Barcode scanner", "SCN", 8], ["SW", "Switch", "Network switch", "SW", 4]];
  const staff = ["Sok Dalin", "Chan Sreyneth", "Lim Vannak", "Heng Malis", "Mao Sopheara", "Keo Rathana", "Pich Sovann", "Ros Leakena", "Seng Pheakdey", "Touch Rina", "Ouk Vicheka", "Yim Sreyroth", "Nget Chenda", "Vann Thida", "Prak Monika", "Chhun Kosal"];
  const it = []; let itn = 0;
  ITK.forEach(([code, km, en, cat, n]) => { for (let k = 0; k < n; k++) { const dept = pick(DEPTS); const assigned = R() < 0.82; it.push({ no: `TF-${code}-${pad(k + 1, 5)}`, cat, code, km, en, brand: pick(cat === "PC" ? ["Dell", "Lenovo", "HP", "Asus"] : cat === "DYJ" ? ["Epson", "Canon"] : cat === "IPAD" ? ["Apple", "Samsung"] : cat === "SCN" ? ["Zebra", "Honeywell"] : ["TP-Link", "Cisco"]), model: "Model " + String.fromCharCode(65 + ri(0, 6)) + ri(100, 999), desk: cat === "PC" ? "PC-" + (400 + ++itn) : "", dept: assigned ? dept : "IT", user: assigned ? pick(staff) : "", ip: cat === "PC" || cat === "SW" ? "192.168." + ri(10, 30) + "." + ri(2, 250) : "", condition: pick(["Good", "Good", "Good", "Fair", "Damaged"]), status: assigned ? "Assigned" : pick(["In stock", "In stock", "Repair"]), since: isoDay(today0 - ri(5, 700) * DAY), accessories: cat === "PC" ? pick(["Mouse, keyboard", "Mouse, keyboard, monitor", "Charger, bag", "—"]) : "—", issues: R() < 0.1 ? ["Slow start-up"] : [] }); } });

  // ---------- assisted automation methods (ideas / plans) ----------
  const plans = [
    ["Auto hemming template for sleeve hem", 62, 86, "Saves 0.08 SAM per piece on Line 5", "Completed"], ["Folder attachment for neck binding", 55, 80, "One less operator on Line 3 binding", "In Progress"],
    ["Pocket setter template (jogger side pocket)", 48, 75, "Even quality, 20 % faster", "In Progress"], ["Elastic auto-joiner on waistband", 50, 82, "Removes manual elastic joint", "Planning"],
    ["Laser-cut template for placket", 0, 0, "Needs template cutter time", "Have Problem"], ["Magnetic seam guide for overlock", 70, 84, "Fewer re-works on side seam", "Completed"],
    ["Auto thread trimmer retrofit (old lockstitch)", 60, 78, "Cuts trimming time", "Draft"], ["Puller on flat-seamer for leggings", 58, 81, "Straighter seams, less fatigue", "Planning"],
  ].map(([title, before, after, gain, status], i) => ({ id: "PP-" + pad(i + 1, 4), title, by: pick([...MECHANICS.slice(0, 5).map((m) => m.name), "IE Dara", "IE Vuthy"]), before, after, gain, status, target: isoDay(today0 + ri(-30, 60) * DAY), likes: ri(0, 14), type: pick(["Template", "Attachment", "Machine upgrade", "Jig"]), line: "Line " + ri(1, 7), desc: "Idea logged by the mechanic team; before vs after use % measured on one style." }));

  // ---------- mechanic evaluations ----------
  const evals = mechs.map((m, i) => ({ id: "EV-" + pad(i + 1, 4), mechanicId: m.id, mechanic: m.name, line: m.lines.slice(0, 2).join(" ") || m.building, period: dayKey().slice(0, 7), progress: ri(60, 100), score: ri(68, 97), status: i % 4 === 0 ? "Draft" : "Submitted" }));

  // ---------- master data / admin ----------
  const checklists = Object.values(SUBTYPES.reduce((acc, s) => { const k = "MC-" + s.code.split("-")[0]; if (!acc[k]) acc[k] = { no: k, name: (s.type === "SG" ? s.en.split(" ").slice(0, 3).join(" ") : s.en) + " — PM template", type: s.type, freq: s.pmDays <= 21 ? "Every 3 weeks" : s.pmDays <= 30 ? "Monthly" : s.pmDays <= 60 ? "Every 2 months" : "Quarterly", steps: s.oil ? ["Clean lint and dust", "Check oil level and oil flow", "Check needle bar / looper timing", "Check belts, motor and pedal", "Test-sew and sign off"] : s.powered ? ["Clean", "Check wiring and switch", "Check moving parts", "Test run and sign off"] : ["Check frame and surface", "Check wheels / legs", "Sign off"], status: "Active" }; return acc; }, {}));
  const users = [DEMO_USER, ...MECHANICS, ...REPORTERS].map((u, i) => ({ id: u.id, name: u.name, username: u.name.toLowerCase().replace(/[^a-z]+/g, "."), email: u.name.toLowerCase().replace(/[^a-z]+/g, ".") + "@testfactory.demo", job: u.role, role: u.role.startsWith("Mechanic Leader") || u.role === "Mechanic Supervisor" ? "Mechanic Leader" : u.role.startsWith("Mechanic") || u.role.startsWith("Technician") ? "Mechanic" : u.role === "Factory Manager" ? "Admin" : u.role === "QC Inspector" ? "QC Supervisor" : "Line Leader", status: "Active", created: isoDay(today0 - (400 - i * 7) * DAY) }));
  const roles = ["Admin", "Factory Manager", "Mechanic Leader", "Mechanic", "Line Leader", "QC Supervisor", "QA Supervisor", "Cutting Worker", "Security", "IT"].map((r, i) => ({ id: i + 1, name: r, desc: r === "Admin" ? "Full access" : r.startsWith("Mechanic") ? "Repair, maintenance, transfers" : r === "Line Leader" ? "Report problems, scan oil leak" : "View and report", status: "Active" }));
  const alarms = BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).map((b, i) => ({ id: i + 1, name: b.en + " long-downtime alarm", ip: "192.168.20." + (31 + i), port: 8080, init: 15, interval: 5, repeat: 3, on: 10 }));
  const lang = [["dashboard", "Dashboard", "ផ្ទាំងគ្រប់គ្រង", "仪表板"], ["waiting_repair", "Waiting Repair", "រង់ចាំជួសជុល", "等待维修"], ["repairing", "Repairing", "កំពុងជួសជុល", "维修中"], ["line_layout", "Line Layouts", "ប្លង់ក្រុមដេរ", "生产线布局"], ["machine_stock_take", "Machine Stock Take", "រាប់ស្តុកម៉ាស៊ីន", "机器盘点"], ["scan_maintenance", "Scan Maintenance", "ត្រួតពិនិត្យម៉ាស៊ីនដោយប្រើ QR", "扫码保养"], ["oil_leak", "Oil leak", "ហូរប្រេង", "漏油"], ["mechanic", "Mechanic", "ជាងជួសជុល", "机修"], ["report", "Reports", "របាយការណ៍", "报表"], ["building", "Building", "អគារ", "大楼"]].map(([key, en, km, zh], i) => ({ id: i + 1, key, en, km, zh }));
  const sessions = [...MECHANICS.slice(0, 10), ...REPORTERS.slice(0, 12)].map((u, i) => ({ id: u.id, name: u.name, status: i < 14 ? "Online" : "Offline", ip: "10.10." + ri(1, 9) + "." + ri(10, 240), device: pick(["Android phone", "Android phone", "iPad", "Windows PC"]), last: now - ri(0, i < 14 ? 30 : 3000) * 60000 }));
  const planTypes = ["Template", "Attachment", "Machine upgrade", "Jig"].map((t, i) => ({ id: i + 1, type: t, names: t, desc: t + " ideas from the mechanic and IE teams", status: "Active" }));
  const importMethods = ["Excel import", "Manual entry", "Scan on receive"].map((n, i) => ({ id: i + 1, name: n, created: isoDay(today0 - (200 - i * 40) * DAY) }));
  const assetTypes = ["Production machine", "Non-production machine", "IT asset", "Tool"].map((n, i) => ({ id: i + 1, name: n, created: isoDay(today0 - (300 - i * 30) * DAY) }));
  const sops = [{ id: 1, title: "YTM — How to report a broken machine", type: "PDF", uploaded: isoDay(today0 - 40 * DAY) }, { id: 2, title: "YTM — Mechanic repair & PM guide", type: "PDF", uploaded: isoDay(today0 - 25 * DAY) }];
  const notifications = [
    { id: 1, at: now - 3 * 60000, text: "Waiting Repair — machine reported on a sewing line", link: "/" },
    { id: 2, at: now - 26 * 60000, text: "Oil leak reported — check the dashboard list", link: "/" },
    { id: 3, at: now - 4 * 3600000, text: "Machine request waiting for your review", link: "/requests/review" },
    { id: 4, at: now - 22 * 3600000, text: "Stock take completed — Building B Line 4", link: "/report/machine-stock-take" },
  ].map((n) => ({ ...n, seen: false }));

  // Every sewing station is filled — 34 machines on each line (Gamini 2026-12-22). Added last, so everything
  // seeded above (repairs, PM, stock takes …) stays exactly as before; these machines just join the lines.
  const FILL = ["SGLS-1N", "SGOL-4T", "SGCS-CB", "SGLS-1N", "SGOT-4N6T", "SGOL-4T", "SGLS-1N", "SGCS-CB", "SGLS-2N", "SGOL-4T", "SGCS-FB", "SGOT-BT"].filter((x) => SUB[x]);
  BUILDINGS.filter((b) => ["A", "B", "C"].includes(b.id)).forEach((b) => b.lines.forEach((line, li) => {
    const used = new Set(machines.filter((m) => m.building === b.id && m.line === line).map((m) => m.station));
    for (let k = 1; k <= STATIONS; k += 1) if (!used.has(st(k))) mk(FILL[(k + li * 5) % FILL.length], b.id, line, st(k));
  }));
  return { v: 6, day: dayKey(new Date(now)), seededAt: now, bins, machines, repairs, maint, oil, needles, stockTakes, temps, moves, factoryOut, factoryIn, invoices, sales, payments, requests, it, plans, evals, checklists, users, roles, alarms, lang, sessions, planTypes, importMethods, assetTypes, sops, notifications, departments: DEPTS.map((d, i) => ({ id: i + 1, name: d, code: d.replace(/[^A-Z]/g, "").slice(0, 3) || d.slice(0, 3).toUpperCase(), assets: it.filter((x) => x.dept === d).length, status: "Active" })) };
}
