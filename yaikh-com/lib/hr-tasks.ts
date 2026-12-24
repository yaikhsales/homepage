/* HR PA › Task, every YHR module (Gamini 2026-12-24). The M4 feed only knew resignations, org changes, leave and temp workers.
 *
 * One task per module, never one per record: "Overtime requests to approve: 149" opens OT Management. Each figure is read from the
 * module's own API (the one its page uses), so the task and the page always show the same number. Nothing is written.
 * `titles` holds the same line in km / zh / vi / tl / ms; the Task tab shows the one of the site language.
 * kind "approval" = someone waits for a decision; "todo" = HR has something to do or a date is near.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
type Lang = "en" | "km" | "zh" | "vi" | "tl" | "ms";
type Tpl = [string, string, string, string, string, string]; // en, km, zh, vi, tl, ms — {n}, {a}, {b}, {d}, {w} are filled in
const LANGS: Lang[] = ["en", "km", "zh", "vi", "tl", "ms"];

const T: Record<string, Tpl> = {
  leave: ["Leave requests to approve: {n} (supervisor {a} · HR {b})", "សំណើច្បាប់រង់ចាំអនុម័ត៖ {n} (ប្រធានផ្នែក {a} · HR {b})", "待批请假：{n}（主管 {a} · 人事 {b}）", "Đơn nghỉ phép chờ duyệt: {n} (giám sát {a} · HR {b})", "Leave na aaprubahan: {n} (supervisor {a} · HR {b})", "Permohonan cuti untuk diluluskan: {n} (penyelia {a} · HR {b})"],
  ot: ["Overtime requests to approve: {n}", "សំណើម៉ោងបន្ថែមរង់ចាំអនុម័ត៖ {n}", "待批加班申请：{n}", "Yêu cầu tăng ca chờ duyệt: {n}", "Mga request sa overtime na aaprubahan: {n}", "Permohonan kerja lebih masa untuk diluluskan: {n}"],
  scans: ["Attendance to review before payroll: {n} (missed scans {a} · late or early {b})", "វត្តមានត្រូវពិនិត្យមុនបើកប្រាក់ខែ៖ {n} (ភ្លេចស្កេន {a} · យឺត ឬចេញមុន {b})", "发薪前待审考勤：{n}（漏打卡 {a} · 迟到早退 {b}）", "Chấm công cần xem trước khi tính lương: {n} (quên quét {a} · muộn hoặc về sớm {b})", "Attendance na susuriin bago ang payroll: {n} (walang scan {a} · late o maagang umuwi {b})", "Kehadiran untuk disemak sebelum gaji: {n} (imbasan tertinggal {a} · lewat atau awal {b})"],
  gate: ["Gate passes to approve: {n}", "លិខិតចេញក្រៅរង់ចាំអនុម័ត៖ {n}", "待批出门条：{n}", "Giấy ra cổng chờ duyệt: {n}", "Mga gate pass na aaprubahan: {n}", "Pas keluar untuk diluluskan: {n}"],
  renew: ["Contract renewals to confirm: {n}", "ការបន្តកិច្ចសន្យារង់ចាំបញ្ជាក់៖ {n}", "待确认续签合同：{n}", "Gia hạn hợp đồng chờ xác nhận: {n}", "Mga renewal ng kontrata na kukumpirmahin: {n}", "Pembaharuan kontrak untuk disahkan: {n}"],
  contracts: ["Contracts to decide: {n} (ended {a} · end within 30 days {b})", "កិច្ចសន្យាត្រូវសម្រេច៖ {n} (ផុតកំណត់ {a} · ផុតក្នុង 30 ថ្ងៃ {b})", "待处理合同：{n}（已到期 {a} · 30 天内到期 {b}）", "Hợp đồng cần quyết định: {n} (đã hết hạn {a} · hết hạn trong 30 ngày {b})", "Mga kontratang pagpapasyahan: {n} (tapos na {a} · matatapos sa 30 araw {b})", "Kontrak untuk diputuskan: {n} (tamat {a} · tamat dalam 30 hari {b})"],
  visas: ["Visa renewals to submit: {n} · first: {w}, visa ends {d}", "ទិដ្ឋាការត្រូវដាក់បន្ត៖ {n} · ដំបូង៖ {w} ផុតកំណត់ {d}", "待提交签证续期：{n} · 最先：{w}，{d} 到期", "Gia hạn thị thực cần nộp: {n} · đầu tiên: {w}, hết hạn {d}", "Mga visa renewal na isusumite: {n} · una: {w}, matatapos {d}", "Pembaharuan visa untuk dihantar: {n} · pertama: {w}, tamat {d}"],
  passports: ["Passport batches open: {n} · passports still to collect {a}", "បាច់លិខិតឆ្លងដែនកំពុងបើក៖ {n} · នៅត្រូវប្រមូល {a}", "进行中的护照批次：{n} · 待收护照 {a}", "Lô hộ chiếu đang mở: {n} · hộ chiếu còn phải thu {a}", "Mga bukas na batch ng pasaporte: {n} · kokolektahin pa {a}", "Kelompok pasport terbuka: {n} · pasport belum dikutip {a}"],
  workpermits: ["Work permits {d} not applied: {n} foreign staff", "ប័ណ្ណការងារ {d} មិនទាន់ដាក់ស្នើ៖ បុគ្គលិកបរទេស {n} នាក់", "{d} 年工作证未申请：{n} 名外籍员工", "Giấy phép lao động {d} chưa nộp: {n} nhân viên nước ngoài", "Hindi pa na-apply na work permit {d}: {n} dayuhang staff", "Permit kerja {d} belum dimohon: {n} kakitangan asing"],
  permits: ["Factory permits: {a} expired · {b} end within 30 days", "លិខិតអនុញ្ញាតរោងចក្រ៖ ផុតកំណត់ {a} · ផុតក្នុង 30 ថ្ងៃ {b}", "工厂许可证：已过期 {a} · 30 天内到期 {b}", "Giấy phép nhà máy: hết hạn {a} · hết hạn trong 30 ngày {b}", "Mga permit ng pabrika: expired {a} · matatapos sa 30 araw {b}", "Permit kilang: tamat {a} · tamat dalam 30 hari {b}"],
  ministry: ["Ministry tasks this week: {n} ({a} overdue) · missing documents {b}", "កិច្ចការក្រសួងសប្តាហ៍នេះ៖ {n} (ហួសកំណត់ {a}) · ឯកសារខ្វះ {b}", "本周部委事务：{n}（逾期 {a}）· 缺少文件 {b}", "Việc với Bộ tuần này: {n} (quá hạn {a}) · thiếu giấy tờ {b}", "Mga gawain sa ministri ngayong linggo: {n} ({a} overdue) · kulang na dokumento {b}", "Tugasan kementerian minggu ini: {n} ({a} tertunggak) · dokumen tiada {b}"],
  idcards: ["ID cards: {a} to print · {b} to hand out", "កាតបុគ្គលិក៖ ត្រូវបោះពុម្ព {a} · ត្រូវប្រគល់ {b}", "工牌：待打印 {a} · 待发放 {b}", "Thẻ nhân viên: cần in {a} · cần phát {b}", "Mga ID card: ipi-print {a} · ibibigay {b}", "Kad pekerja: untuk dicetak {a} · untuk diserah {b}"],
  resignpay: ["Resign payments: {a} to approve · {b} to pay", "ប្រាក់បញ្ចប់ការងារ៖ ត្រូវអនុម័ត {a} · ត្រូវបង់ {b}", "离职结算：待批 {a} · 待付 {b}", "Thanh toán nghỉ việc: chờ duyệt {a} · chờ trả {b}", "Bayad sa pagbibitiw: aaprubahan {a} · babayaran {b}", "Bayaran peletakan jawatan: untuk lulus {a} · untuk bayar {b}"],
  evals: ["Evaluations overdue: {n}", "ការវាយតម្លៃហួសកំណត់៖ {n}", "逾期评估：{n}", "Đánh giá quá hạn: {n}", "Mga overdue na ebalwasyon: {n}", "Penilaian tertunggak: {n}"],
  training: ["Mandatory training: {a} certificates expired · {b} people miss a program", "វគ្គចាំបាច់៖ វិញ្ញាបនបត្រផុតកំណត់ {a} · {b} នាក់ខ្វះវគ្គ", "必修培训：{a} 张证书过期 · {b} 人缺少课程", "Đào tạo bắt buộc: {a} chứng chỉ hết hạn · {b} người thiếu chương trình", "Sapilitang training: {a} sertipiko expired · {b} tao ang may kulang na programa", "Latihan wajib: {a} sijil tamat · {b} orang belum lengkap program"],
  interviews: ["Interviews scheduled: {n}", "សម្ភាសន៍បានកំណត់៖ {n}", "已安排面试：{n}", "Phỏng vấn đã lên lịch: {n}", "Mga nakaiskedyul na interview: {n}", "Temu duga dijadualkan: {n}"],
  candidates: ["New applications to read: {n}", "ពាក្យសុំថ្មីត្រូវអាន៖ {n}", "待查看新申请：{n}", "Đơn ứng tuyển mới cần xem: {n}", "Mga bagong aplikasyon na babasahin: {n}", "Permohonan baharu untuk dibaca: {n}"],
  induction: ["Onboarding files not finished: {n}", "ឯកសារចូលធ្វើការមិនទាន់ចប់៖ {n}", "未完成入职资料：{n}", "Hồ sơ nhận việc chưa xong: {n}", "Mga onboarding file na hindi pa tapos: {n}", "Fail kemasukan belum siap: {n}"],
  nssf: ["NSSF for {d} not paid yet", "ប.ស.ស ខែ {d} មិនទាន់បង់", "{d} 社保尚未缴纳", "NSSF tháng {d} chưa nộp", "Hindi pa bayad ang NSSF ng {d}", "NSSF {d} belum dibayar"],
  payroll: ["Payroll bill waiting for Finance: {w} · due {d}", "វិក្កយបត្រប្រាក់ខែរង់ចាំហិរញ្ញវត្ថុ៖ {w} · ត្រឹម {d}", "工资单等待财务：{w} · 截止 {d}", "Bảng lương chờ Tài chính: {w} · hạn {d}", "Payroll bill na hinihintay ang Finance: {w} · due {d}", "Bil gaji menunggu Kewangan: {w} · tarikh akhir {d}"],
  speakup: ["Speak Up cases open: {n}", "ករណី Speak Up នៅបើក៖ {n}", "未结 Speak Up 个案：{n}", "Vụ Speak Up đang mở: {n}", "Mga bukas na Speak Up case: {n}", "Kes Speak Up terbuka: {n}"],
  devices: ["Face machines or HR cameras not active: {w}", "ម៉ាស៊ីនស្កេនមុខ ឬកាមេរ៉ា HR មិនដំណើរការ៖ {w}", "人脸机或人事摄像头未启用：{w}", "Máy quét mặt hoặc camera HR không hoạt động: {w}", "Hindi aktibong face machine o HR camera: {w}", "Mesin muka atau kamera HR tidak aktif: {w}"],
};
const fill = (s: string, v: R) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? 0));

const day = 864e5;
const ppToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const gap = (a: string, b: string) => Math.round((Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / day);
const HUB = "/dashboard/hr-compliance-hub";
const AUD: Record<string, string[]> = { chemical: ["Finishing", "Warehouse", "Maintenance", "QC"], machine_safety: ["Sewing", "Cutting", "Finishing", "Maintenance"] }; // who needs it: same rule as the PA's training answer

async function build(origin: string): Promise<R[]> {
  const get = async (u: string, headers: Record<string, string> = {}): Promise<R | null> => {
    try { const r = await fetch(`${origin}/api/${u}`, { cache: "no-store", headers, signal: AbortSignal.timeout(20000) }); const j = r.ok ? await r.json() : null; return j?.ok ? j : null; } catch { return null; }
  };
  const today = ppToday(), ms = `${today.slice(0, 7)}-01`;
  const [leave, ot, missed, gate, ct, visa, permits, mt, ids, rp, pe, tr, iv, cand, ind, nssf, sb, su, fm, cam] = await Promise.all([
    get("hr-leave?inbox=all"), get(`hr-attendance?ot=1&from=${ms}&to=${today}`), get("hr-attendance?review=missed"), get("hr-gate-pass?inbox=1"), get("contracts"),
    get("hr-visas"), get("hr-permits"), get("ministry-tasks", { "x-demo-role": "hr" }), get("hr-idcards"), get("hr-resign-payments"), get("hr-perf-evals"), get("hr-training"),
    get("interviews"), get("candidates"), get("induction"), get("hr-nssf-months"), get("salary-bills"), get("speak-up"), get("hr-face-machines"), get("hr-cctv"),
  ]);
  const out: R[] = [];
  const add = (key: string, kind: "approval" | "todo", n: number, v: R, link: string, from: string, o: { high?: boolean; due?: string } = {}) => {
    if (!(n > 0)) return;
    const vals = { n, ...v };
    out.push({
      id: `yhr-${key}`, dept: "hr", kind, title: fill(T[key][0], vals), titles: Object.fromEntries(LANGS.slice(1).map((l, i) => [l, fill(T[key][i + 1], vals)])),
      count: n, due: o.due || null, priority: o.high ? "high" : "normal", status: "open", from, requester: "", refs: [], link, source: "yhr",
    });
  };
  const items = (j: R | null): R[] => j?.items || [];
  const num = (xs: R[], f: (x: R) => boolean) => xs.filter(f).length;

  const lv = items(leave), sup = num(lv, (x) => x.status === "pending_supervisor"), hr = num(lv, (x) => x.status === "pending_hr");
  add("leave", "approval", sup + hr, { a: sup, b: hr }, "/dashboard/hr-leave-management", "Leave Management", { high: lv.some((x) => String(x.status).startsWith("pending") && gap(today, x.from) <= 2) });
  add("ot", "approval", Number(ot?.kpi?.pending || 0), {}, "/dashboard/hr-ot-management", "OT Management", { high: true });
  const ms1 = Number(missed?.counts?.missed?.pending || 0), ms2 = Number(missed?.counts?.approval?.pending || 0);
  add("scans", "approval", ms1 + ms2, { a: ms1, b: ms2 }, "/dashboard/attendance-hub?view=review", "Attendance Hub", { high: true });
  add("gate", "approval", num(items(gate), (x) => x.status === "pending"), {}, "/dashboard/attendance-hub", "Gate pass");
  const cs = items(ct);
  add("renew", "approval", num(cs, (x) => x.status === "Renewal pending"), {}, "/dashboard/onboarding?view=contracts", "Contract Management", { high: true });
  const ended = num(cs, (x) => x.status === "Expired"), soon = num(cs, (x) => x.status === "Expiring soon" && x.days_left >= 0 && x.days_left <= 30);
  add("contracts", "todo", ended + soon, { a: ended, b: soon }, "/dashboard/onboarding?view=contracts", "Contract Management", { high: ended > 0 });

  const fs = items(visa), vs = fs.filter((f) => f.visa?.state !== "submitted" && f.visa?.submit_by <= today).sort((a, b) => a.visa.days_left - b.visa.days_left);
  if (vs[0]) add("visas", "todo", vs.length, { w: vs[0].name_en, d: vs[0].visa.to }, `${HUB}?part=expiry&view=staff`, "HR Compliance Hub", { high: true, due: vs[0].visa.submit_by });
  const pb = (visa?.batches || []).filter((b: R) => b.status !== "returned");
  add("passports", "todo", pb.length, { a: pb.reduce((s: number, b: R) => s + b.people.filter((p: R) => !p.collected).length, 0) }, `${HUB}?part=expiry&view=batches`, "HR Compliance Hub", { due: pb.map((b: R) => b.submit_date).sort()[0] });
  const ny = Number(today.slice(0, 4)) + 1;
  add("workpermits", "todo", num(fs, (f) => !f.permit?.next_year), { d: ny }, `${HUB}?part=expiry&view=quota`, "HR Compliance Hub", { due: `${today.slice(0, 4)}-12-31`, high: today.slice(5, 7) === "12" });
  const pe1 = Number(permits?.counts?.expired || 0), pe2 = Number(permits?.counts?.expiring30 || 0);
  add("permits", "todo", pe1 + pe2, { a: pe1, b: pe2 }, "/dashboard/permit-management", "Permit Management", { high: pe1 > 0 });
  const todo = mt?.home?.todo || [];
  add("ministry", "todo", todo.length, { a: num(todo, (x) => x.days < 0), b: (mt?.home?.missing || []).length }, `${HUB}?part=tasks`, "HR Compliance Hub", { high: todo.some((x: R) => x.days <= 1), due: todo[0]?.due_on });

  const ci = items(ids), p1 = num(ci, (x) => x.status === "requested"), p2 = num(ci, (x) => x.status === "printed");
  add("idcards", "todo", p1 + p2, { a: p1, b: p2 }, "/dashboard/hr-idcards", "ID Card");
  const ri = items(rp), r1 = num(ri, (x) => x.status === "pending"), r2 = num(ri, (x) => x.status === "approved");
  add("resignpay", "approval", r1 + r2, { a: r1, b: r2 }, "/dashboard/resign-payment", "Resign Payment", { high: true });
  const over = (pe?.due || []).filter((x: R) => !x.done && x.days < 0);
  add("evals", "todo", over.length, {}, "/dashboard/hr-perf-eval", "Performance Evaluation", { due: over.map((x: R) => x.due).sort()[0] });
  if (tr) {
    const pass = new Map<string, string | null>(), at = new Map<string, string>();
    (tr.sessions || []).forEach((s: R) => s.status === "done" && (s.attendees || []).forEach((a: R) => { const k = `${s.program}|${a.employee_no}`; if (a.result === "pass" && !((at.get(k) || "") > s.date)) { at.set(k, s.date); pass.set(k, a.expires || null); } }));
    let exp = 0; const none = new Set<string>();
    (tr.programs || []).filter((p: R) => p.mandatory).forEach((p: R) => (tr.people || []).forEach((e: R) => {
      if ((e.hire_date && e.hire_date > today) || (AUD[p.key] && !AUD[p.key].includes(e.section || ""))) return;
      const k = `${p.key}|${e.no}`;
      if (!pass.has(k)) { if (!e.hire_date || gap(e.hire_date, today) > 30) none.add(String(e.no)); } else if (pass.get(k) && String(pass.get(k)) < today) exp += 1;
    }));
    add("training", "todo", exp + none.size, { a: exp, b: none.size }, "/dashboard/hr-training", "Training Record", { high: exp > 0 });
  }
  const sch = items(iv).filter((x) => x.status === "scheduled");
  add("interviews", "todo", sch.length, {}, "/dashboard/recruitment", "Recruitment", { due: sch.map((x) => new Date(Date.parse(x.scheduled_at) + 7 * 3600e3).toISOString().slice(0, 10)).sort()[0] });
  add("candidates", "todo", num(items(cand), (x) => x.stage === "received"), {}, "/dashboard/recruitment", "Recruitment");
  add("induction", "todo", num(items(ind), (x) => x.status !== "complete"), {}, "/dashboard/onboarding", "Employee Profile");
  if (nssf) { // last month's contribution, once that month is over
    const d = new Date(`${ms}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 1); const last = d.toISOString().slice(0, 7);
    if (!items(nssf).some((x) => x.ym === last && x.status === "paid")) add("nssf", "todo", 1, { d: last }, "/dashboard/gov-agent/nssf", "NSSF", { high: true });
  }
  const bill = items(sb).filter((x) => x.due && x.status !== "Paid" && gap(today, x.due) > -60).sort((a, b) => String(a.due).localeCompare(b.due));
  if (bill[0]) add("payroll", "todo", bill.length, { w: bill[0].no, d: bill[0].due }, "/dashboard/payroll-bill", "Payroll Bill", { high: gap(today, bill[0].due) <= 3, due: bill[0].due });
  add("speakup", "todo", num(items(su), (x) => !["resolved", "closed"].includes(x.status)), {}, "/dashboard/speak-up", "Speak Up", { high: true });
  const off = [...items(fm), ...items(cam)].filter((x) => x.status !== "active");
  add("devices", "todo", off.length, { w: off.map((x) => x.name).join(", ") }, "/dashboard/hr-settings", "HR Settings", { high: true });
  return out.sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "high" ? -1 : 1));
}

/** Shared reading: a minute old at most while someone looks; an older one is shown at once and refreshed behind it. */
let last: { at: number; rows: R[] } | null = null, busy: Promise<R[]> | null = null;
async function rows(): Promise<R[]> {
  if (last && Date.now() - last.at < 60_000) return last.rows;
  busy ||= build(`http://127.0.0.1:${process.env.PORT || 3000}`).then((r) => { if (r.length || !last) last = { at: Date.now(), rows: r }; return r; }).finally(() => { busy = null; });
  if (last) { busy.catch(() => undefined); return last.rows; }
  return Promise.race([busy.catch(() => []), new Promise<R[]>((ok) => setTimeout(() => ok([]), 7000))]);
}

/** Adds the YHR module tasks to an HR feed. Big Brain ("all") keeps its own list. */
export async function withHrTasks<S extends R>(skills: S, pa: string): Promise<S> {
  if (!skills || pa !== "hr") return skills;
  try {
    const extra = await rows(); if (!extra.length) return skills;
    const have = new Set((skills.tasks || []).map((t: R) => t.id));
    const mine = extra.filter((t) => !have.has(t.id));
    const tasks = [...mine, ...(skills.tasks || [])];
    return { ...skills, tasks, tasks_count: tasks.length, approvals_count: tasks.filter((t: R) => t.kind === "approval").length, badge: tasks.length };
  } catch { return skills; }
}
