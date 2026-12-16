/* YHR → Visa and Work Permit (Gamini 2026-12-16), demo company TEST FACTORY CO LTD.
 *
 *   hr_foreigners        one doc per foreign employee: passport, visas[] (1st visa +
 *                        each extension), workPermits[] (employment card per year),
 *                        renewal (next visa submission), quota category.
 *   hr_passport_batches  passports HR collects to hand to immigration together
 *                        (collected / handed over / returned, who holds each now).
 *   hr_visa_settings     { _id: "settings", submit_days_before, quota: [{ year, … }] }
 *
 * All passport numbers are FAKE (DEMO + country + 7 digits). Fees are demo figures.
 * Quota rule (Prakas 196 MLVT, 2014): foreign staff ≤ 10% of Cambodian staff
 * (office 3% · skilled 6% · unskilled 1%); extra quota needs a justified request;
 * the yearly request window is 1 Sep – 30 Nov for the following year.
 * Sources: dfdl.com (2027 Foreign Employee Quota Application), kpmg.com/kh (MLVT
 * Notification 025/26, 31 Aug 2026). Checked 2026-12-16 — training figures,
 * confirm with HR / a labour adviser.
 */
import type { Db } from "mongodb";

export const FOREIGNERS = "hr_foreigners";
export const BATCHES = "hr_passport_batches";
export const SETTINGS = "hr_visa_settings";

export const NATIONALITY: Record<string, { en: string; km: string; zh: string; flag: string }> = {
  CN: { en: "Chinese", km: "ចិន", zh: "中国", flag: "🇨🇳" },
  KR: { en: "Korean", km: "កូរ៉េ", zh: "韩国", flag: "🇰🇷" },
  MY: { en: "Malaysian", km: "ម៉ាឡេស៊ី", zh: "马来西亚", flag: "🇲🇾" },
  LK: { en: "Sri Lankan", km: "ស្រីលង្កា", zh: "斯里兰卡", flag: "🇱🇰" },
  PH: { en: "Filipino", km: "ហ្វីលីពីន", zh: "菲律宾", flag: "🇵🇭" },
  VN: { en: "Vietnamese", km: "វៀតណាម", zh: "越南", flag: "🇻🇳" },
};

export const QUOTA_CATS = {
  office: { en: "Office", km: "ការិយាល័យ", zh: "办公室", pct: 3 },
  skilled: { en: "Skilled", km: "ជំនាញ", zh: "技术", pct: 6 },
  unskilled: { en: "Unskilled", km: "គ្មានជំនាញ", zh: "非技术", pct: 1 },
} as const;
export type QuotaCat = keyof typeof QUOTA_CATS;

export const QUOTA_SOURCES = [
  { label: "DFDL — Cambodia: 2027 Foreign Employee Quota Application Window", url: "https://www.dfdl.com/insights/legal-and-tax-updates/cambodia-2027-foreign-employee-quota-application/" },
  { label: "KPMG Cambodia — MLVT Notification No. 025/26 (31 Aug 2026)", url: "https://kpmg.com/kh/en/insights/2026/09/mlvt-notification-no--025-26-dated-31-august-2026-on-the-applica.html" },
];

export const VISA_FEE: Record<number, number> = { 1: 35, 3: 80, 6: 155, 12: 285 }; // demo figures
export const PERMIT_FEE = 100; // demo figure, per employment card per year

export type Visa = { n: number; type: string; label: string; from: string; to: string; months: number; fee: number };
/** Same statuses as mac.tl: none | applied | approved | issued | renewing | cancelled ("expired" is worked out from `to`). */
export const PERMIT_STATUSES = ["none", "applied", "approved", "issued", "renewing", "cancelled"] as const;
export const VISA_TYPES = ["EB", "EG", "ER", "ES", "E", "K", "T", "other"] as const;
export type Permit = { year: number; card_no: string; from: string; to: string; status: (typeof PERMIT_STATUSES)[number]; fee: number; applied_on?: string };
export type Foreigner = {
  employee_no: string; name_en: string; name_zh?: string; nationality: string; position: string; department: string;
  join_date: string; quota_cat: QuotaCat;
  passport: { no: string; issued: string; expiry: string; holder: "Employee" | "HR" | "Immigration agent" };
  visas: Visa[]; workPermits: Permit[];
  renewal: { status: "none" | "submitted"; submitted_on?: string; batch?: string };
  demo: true;
};

// ---- date helpers (UTC, YYYY-MM-DD)
const D = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => iso(new Date(D(s).getTime() + n * 864e5));
export const addMonths = (s: string, n: number) => { const d = D(s); d.setUTCMonth(d.getUTCMonth() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((D(b).getTime() - D(a).getTime()) / 864e5);

/** Build the visa history backwards from the current visa's end date: each
 *  extension `months` long (newest first from `pattern`, then 12), down to the
 *  join date; whatever is left at the start is the 1st visa. */
function history(join: string, currentTo: string, pattern: number[]): Visa[] {
  const ext: { from: string; to: string; months: number }[] = [];
  let to = currentTo; let i = 0;
  for (;;) {
    const m = pattern[i] ?? 12;
    const from = addDays(addMonths(to, -m), 1);
    if (daysBetween(join, from) < 20) break;
    ext.push({ from, to, months: m });
    to = addDays(from, -1); i++;
  }
  const firstMonths = Math.max(1, Math.round(daysBetween(join, to) / 30.4));
  const all = [{ from: join, to, months: firstMonths }, ...ext.reverse()];
  return all.map((v, k) => ({
    n: k + 1,
    type: k === 0 ? "E" : "EB",
    label: k === 0 ? "E visa (business, on arrival)" : `EB extension ${k}`,
    from: v.from, to: v.to, months: v.months, fee: VISA_FEE[v.months] ?? Math.round(v.months * 24),
  }));
}

function permits(join: string, cardSeed: number, renew2027: "applied" | "none" | "valid2026only", today: string): Permit[] {
  const out: Permit[] = [];
  const y0 = Number(join.slice(0, 4)), y1 = Number(today.slice(0, 4));
  for (let y = y0; y <= y1; y++) {
    const from = y === y0 ? join : `${y}-01-15`;
    out.push({ year: y, card_no: `DEMO-WP-${y}-${String(cardSeed + y).padStart(5, "0")}`, from, to: `${y}-12-31`, status: "issued", fee: PERMIT_FEE });
  }
  if (renew2027 === "applied") out.push({ year: y1 + 1, card_no: "", from: `${y1 + 1}-01-01`, to: `${y1 + 1}-12-31`, status: "applied", fee: PERMIT_FEE, applied_on: addDays(today, -6) });
  return out;
}

type SeedRow = {
  no: string; name_en: string; name_zh?: string; nat: string; sex: "M" | "F"; dob: string; position: string; section: string;
  join: string; to: string; pattern?: number[]; cat: QuotaCat; pp: string; ppExp: string; renew2027: "applied" | "none";
  submitted?: string; newPermit?: boolean;
};

// 14 foreign staff. EMP-2026-0007 / 0009 already exist; EMP-2026-1096 (GM) becomes foreign; the rest are new.
export const SEED: SeedRow[] = [
  { no: "EMP-2026-1096", name_en: "Chen Guoqiang", name_zh: "陈国强", nat: "CN", sex: "M", dob: "1974-05-21", position: "General Manager", section: "Management", join: "2020-12-10", to: "2027-01-08", cat: "office", pp: "DEMOCN4031872", ppExp: "2031-08-14", renew2027: "applied" },
  { no: "EMP-2026-0007", name_en: "Liu Wei", name_zh: "刘伟", nat: "CN", sex: "M", dob: "1981-02-03", position: "Assistant Production Manager", section: "Production", join: "2019-09-23", to: "2027-01-15", cat: "skilled", pp: "DEMOCN2276519", ppExp: "2029-03-30", renew2027: "applied" },
  { no: "EMP-2026-0009", name_en: "Kim Min-jun", nat: "KR", sex: "M", dob: "1985-11-17", position: "Quality Coordinator", section: "QC", join: "2020-04-11", to: "2027-01-12", cat: "skilled", pp: "DEMOKR7714023", ppExp: "2030-06-01", renew2027: "applied" },
  { no: "EMP-2026-2001", name_en: "Park Ji-hoon", nat: "KR", sex: "M", dob: "1988-07-09", position: "Cutting Manager", section: "Cutting", join: "2023-06-05", to: "2026-12-30", pattern: [6, 6], cat: "skilled", pp: "DEMOKR5520981", ppExp: "2032-01-19", renew2027: "applied", submitted: "2026-12-09" },
  { no: "EMP-2026-2002", name_en: "Wang Fang", name_zh: "王芳", nat: "CN", sex: "F", dob: "1990-04-26", position: "Merchandiser", section: "Merchandising", join: "2024-02-19", to: "2027-02-18", cat: "office", pp: "DEMOCN6609134", ppExp: "2033-09-02", renew2027: "none" },
  { no: "EMP-2026-2003", name_en: "Zhang Wei", name_zh: "张伟", nat: "CN", sex: "M", dob: "1994-12-05", position: "Merchandiser", section: "Merchandising", join: "2025-08-04", to: "2027-02-03", pattern: [6, 6], cat: "office", pp: "DEMOCN8812450", ppExp: "2034-05-11", renew2027: "none" },
  { no: "EMP-2026-2004", name_en: "Huang Lei", name_zh: "黄磊", nat: "CN", sex: "M", dob: "1979-09-14", position: "Mechanic Manager", section: "Maintenance", join: "2022-11-14", to: "2027-03-10", cat: "skilled", pp: "DEMOCN3390716", ppExp: "2028-02-20", renew2027: "none" },
  { no: "EMP-2026-2005", name_en: "Tan Wei Ming", nat: "MY", sex: "M", dob: "1987-03-30", position: "Planning Officer", section: "Planning", join: "2024-05-20", to: "2027-05-19", cat: "office", pp: "DEMOMY1145862", ppExp: "2030-10-08", renew2027: "none" },
  { no: "EMP-2026-2006", name_en: "Lim Chee Keong", nat: "MY", sex: "M", dob: "1976-01-12", position: "Shipping Manager", section: "Shipping", join: "2021-07-01", to: "2027-06-30", cat: "office", pp: "DEMOMY9023317", ppExp: "2029-12-24", renew2027: "applied" },
  { no: "EMP-2026-2007", name_en: "Nimal Perera", nat: "LK", sex: "M", dob: "1983-06-18", position: "Packing Manager", section: "Finishing", join: "2023-01-09", to: "2027-01-08", cat: "skilled", pp: "DEMOLK4478205", ppExp: "2031-04-03", renew2027: "none" },
  { no: "EMP-2026-2008", name_en: "Kasun Fernando", nat: "LK", sex: "M", dob: "1989-10-02", position: "Compliance Manager", section: "Compliance", join: "2025-03-03", to: "2027-03-02", cat: "office", pp: "DEMOLK2201576", ppExp: "2027-04-30", renew2027: "none" },
  { no: "EMP-2026-2009", name_en: "Maria Santos", nat: "PH", sex: "F", dob: "1992-08-23", position: "IT Manager", section: "Office", join: "2025-10-06", to: "2027-05-05", pattern: [6, 6, 6], cat: "office", pp: "DEMOPH6634019", ppExp: "2032-07-15", renew2027: "none" },
  { no: "EMP-2026-2010", name_en: "Nguyen Van Hai", nat: "VN", sex: "M", dob: "1991-05-07", position: "Production Supervisor", section: "Production", join: "2026-09-14", to: "2026-12-28", pattern: [3], cat: "skilled", pp: "DEMOVN7756302", ppExp: "2035-02-27", renew2027: "none", newPermit: true },
  { no: "EMP-2026-2011", name_en: "Rey Dela Cruz", nat: "PH", sex: "M", dob: "1986-02-14", position: "Mechanic", section: "Maintenance", join: "2024-11-18", to: "2027-11-17", cat: "unskilled", pp: "DEMOPH3318840", ppExp: "2027-05-22", renew2027: "none" },
];

/** Seed the demo once (idempotent): foreign staff in workforce_master, the GM
 *  becomes foreign, hr_foreigners, settings and two passport batches. */
export async function ensureVisaSeed(db: Db, today: string) {
  if ((await db.collection(FOREIGNERS).estimatedDocumentCount()) > 0) return;
  const now = new Date();
  const wf = db.collection("workforce_master");
  // the GM is a foreigner in the demo (was "Keo Kanha", joined 2025)
  const gm = await wf.findOne({ no: "EMP-2026-1096" });
  if (gm && gm.name_en === "Keo Kanha") {
    await wf.updateOne({ no: "EMP-2026-1096" }, { $set: { name_en: "Chen Guoqiang", name_kh: "ចេន គួឈាំង", name_zh: "陈国强", nationality: "CN", hire_date: "2020-12-10", dob: "1974-05-21", updatedAt: now } });
    await db.collection("contracts").updateMany({ employee_no: "EMP-2026-1096" }, { $set: { name_en: "Chen Guoqiang", name_kh: "ចេន គួឈាំង" } });
  }
  for (const s of SEED) {
    if (s.no === "EMP-2026-1096") continue;
    const set: Record<string, unknown> = { nationality: s.nat, position: s.position, updatedAt: now };
    await wf.updateOne({ no: s.no }, {
      $set: set,
      $setOnInsert: { no: s.no, name_en: s.name_en, name_kh: "", name_zh: s.name_zh || "", sex: s.sex, dob: s.dob, hire_date: s.join, line: null, section: s.section, status: "active", nssf_no: null, demo: true, seed: "visa-demo", createdAt: now },
    }, { upsert: true });
  }
  const docs: Foreigner[] = SEED.map((s, i) => {
    const visas = history(s.join, s.to, s.pattern || []);
    let wp = permits(s.join, 1000 + i * 37, s.renew2027, today);
    if (s.newPermit) wp = [{ year: Number(today.slice(0, 4)), card_no: "", from: s.join, to: `${today.slice(0, 4)}-12-31`, status: "applied", fee: PERMIT_FEE, applied_on: addDays(s.join, 9) }];
    return {
      employee_no: s.no, name_en: s.name_en, name_zh: s.name_zh, nationality: s.nat, position: s.position, department: s.section,
      join_date: s.join, quota_cat: s.cat,
      passport: { no: s.pp, issued: addMonths(s.ppExp, -120), expiry: s.ppExp, holder: s.submitted ? "Immigration agent" : "Employee" },
      visas, workPermits: wp,
      renewal: s.submitted ? { status: "submitted", submitted_on: s.submitted, batch: "PB-2026-12" } : { status: "none" },
      demo: true,
    };
  });
  await db.collection(FOREIGNERS).insertMany(docs.map((d) => ({ ...d, createdAt: now, updatedAt: now })));
  await db.collection(SETTINGS).updateOne({ _id: "settings" as unknown as never }, {
    $setOnInsert: {
      submit_days_before: 21,
      quota: [
        { year: 2026, approved: 14, office: 4, skilled: 8, unskilled: 2, status: "approved", note: "Approved by MLVT, Feb 2026" },
        { year: 2027, approved: 0, requested: 16, office: 5, skilled: 9, unskilled: 2, status: "submitted", submitted_on: "2026-11-24", note: "Includes an extra-quota request with justification (new production supervisor). Window 1 Sep – 30 Nov 2026." },
      ],
    },
  }, { upsert: true });
  await db.collection(BATCHES).insertMany([
    {
      no: "PB-2026-12", collect_date: "2026-12-08", submit_date: "2026-12-09", status: "with immigration",
      people: [{ employee_no: "EMP-2026-2001", collected: true, handed: true, returned: false }],
      note: "Park Ji-hoon — visa ends 30 Dec. Agent expects the passport back around 23 Dec.", demo: true, createdAt: now,
    },
    {
      no: "PB-2026-13", collect_date: "2026-12-17", submit_date: "2026-12-18", status: "collecting",
      people: ["EMP-2026-1096", "EMP-2026-2007", "EMP-2026-0009", "EMP-2026-0007", "EMP-2026-2010"].map((n, k) => ({ employee_no: n, collected: k < 2, handed: false, returned: false })),
      note: "January visa renewals + Nguyen Van Hai (late — visa ends 28 Dec).", demo: true, createdAt: now,
    },
  ]);
}

/** One-time alignment with mac.tl names (permit "valid"/"expired" → "issued", batches PB-YYYY-NN). */
export async function alignVisaNames(db: Db) {
  const col = db.collection(FOREIGNERS);
  if (await col.countDocuments({ "workPermits.status": { $in: ["valid", "expired"] } })) {
    await col.updateMany({}, { $set: { "workPermits.$[w].status": "issued" } }, { arrayFilters: [{ "w.status": { $in: ["valid", "expired"] } }] });
  }
  for (const b of await db.collection(BATCHES).find({ no: { $regex: "^PB-\\d{4}-\\d{3}$" } }).toArray()) {
    const no = `PB-${String(b.no).slice(3, 7)}-${String(Number(String(b.no).slice(-3))).padStart(2, "0")}`;
    await db.collection(BATCHES).updateOne({ _id: b._id }, { $set: { no } });
    await col.updateMany({ "renewal.batch": b.no }, { $set: { "renewal.batch": no } });
  }
}

export const holderOf = (p: { collected?: boolean; handed?: boolean; returned?: boolean }) =>
  p.returned ? "Employee" : p.handed ? "Immigration agent" : p.collected ? "HR" : "Employee";
