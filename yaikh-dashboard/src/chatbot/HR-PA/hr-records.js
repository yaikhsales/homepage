/* HR PA: the YHR records that had no answer of their own (Gamini 2026-12-24: "read data of all part YHR").
 *
 * Pay grades and pay profiles, skill grades, face machines and cameras, departments and job titles, interviews, passports, passport
 * batches, work permits and quota, OT requests, pay adjustments, onboarding files, legal documents count, leave and pay rules,
 * canteen, Speak Up counts, and the Task list itself. Same APIs as the pages, no model. Every answer is written in the asker's
 * language here, so it is `final`. A figure the records do not have is said to be missing, never guessed.
 */
import { getJ, dShort, usd, usd0, countBy, topCounts, openLink, ymName } from "../pa-skill-kit";
import { tr, roleGet } from "./ministry-skill";

const IDX = { en: 0, km: 1, zh: 2, vi: 3, tl: 4, ms: 5 };
const X = {
  grades: ["Pay grades", "កម្រិតប្រាក់ខែ", "薪级", "Bậc lương", "Mga pay grade", "Gred gaji"], month: ["month", "ខែ", "月", "tháng", "buwan", "bulan"],
  basic: ["Basic salary", "ប្រាក់ខែគោល", "基本工资", "Lương cơ bản", "Basic na sahod", "Gaji pokok"], total: ["Total with allowances", "សរុបជាមួយប្រាក់ឧបត្ថម្ភ", "含津贴合计", "Tổng cả phụ cấp", "Kabuuan kasama ang allowance", "Jumlah dengan elaun"],
  grade: ["Grade", "កម្រិត", "级别", "Bậc", "Grade", "Gred"], titles: ["Job titles", "មុខតំណែង", "职位", "Chức danh", "Mga job title", "Jawatan"],
  allow: ["Allowances", "ប្រាក់ឧបត្ថម្ភ", "津贴", "Phụ cấp", "Mga allowance", "Elaun"], ot: ["Overtime", "ម៉ោងបន្ថែម", "加班", "Tăng ca", "Overtime", "Kerja lebih masa"],
  none: ["none", "គ្មាន", "无", "không có", "wala", "tiada"], skills: ["Skill grades", "កម្រិតជំនាញ", "技能等级", "Bậc kỹ năng", "Mga skill grade", "Gred kemahiran"],
  people: ["people", "នាក់", "人", "người", "tao", "orang"], noone: ["No one recorded yet", "មិនទាន់មានកត់ត្រា", "尚无记录", "Chưa có ai", "Wala pang nakatala", "Belum ada rekod"],
  face: ["Face machines", "ម៉ាស៊ីនស្កេនមុខ", "人脸考勤机", "Máy quét khuôn mặt", "Mga face machine", "Mesin imbas muka"], cam: ["HR cameras", "កាមេរ៉ា HR", "人事摄像头", "Camera HR", "Mga HR camera", "Kamera HR"],
  active: ["active", "ដំណើរការ", "启用", "đang hoạt động", "aktibo", "aktif"], off: ["not active", "មិនដំណើរការ", "未启用", "không hoạt động", "hindi aktibo", "tidak aktif"],
  depts: ["Departments", "ផ្នែក", "部门", "Phòng ban", "Mga departamento", "Jabatan"], iv: ["Interviews", "ការសម្ភាសន៍", "面试", "Phỏng vấn", "Mga interview", "Temu duga"],
  sched: ["scheduled", "បានកំណត់", "已安排", "đã lên lịch", "nakaiskedyul", "dijadualkan"], done: ["done", "រួចរាល់", "已完成", "đã xong", "tapos na", "selesai"],
  week: ["This week", "សប្តាហ៍នេះ", "本周", "Tuần này", "Ngayong linggo", "Minggu ini"], next: ["Next", "បន្ទាប់", "接下来", "Tiếp theo", "Susunod", "Seterusnya"], last: ["Last held", "ចុងក្រោយ", "最近", "Gần nhất", "Huling ginawa", "Terakhir"],
  pp: ["Passports", "លិខិតឆ្លងដែន", "护照", "Hộ chiếu", "Mga pasaporte", "Pasport"], in12: ["expire within 12 months", "ផុតកំណត់ក្នុង 12 ខែ", "12 个月内到期", "hết hạn trong 12 tháng", "matatapos sa 12 buwan", "tamat dalam 12 bulan"],
  away: ["Not with the employee", "មិននៅជាមួយបុគ្គលិក", "不在员工手中", "Không ở chỗ nhân viên", "Wala sa empleyado", "Tiada pada pekerja"], expires: ["expires", "ផុតកំណត់", "到期", "hết hạn", "matatapos", "tamat"],
  batch: ["Passport batches", "បាច់លិខិតឆ្លងដែន", "护照批次", "Lô hộ chiếu", "Mga batch ng pasaporte", "Kelompok pasport"], collected: ["collected", "បានប្រមូល", "已收", "đã thu", "nakolekta", "dikutip"], hand: ["hand to immigration", "ប្រគល់អន្តោប្រវេសន៍", "交移民局", "nộp xuất nhập cảnh", "ibigay sa immigration", "serah kepada imigresen"],
  wp: ["Work permits", "ប័ណ្ណការងារ", "工作证", "Giấy phép lao động", "Mga work permit", "Permit kerja"], notyet: ["Not applied", "មិនទាន់ដាក់ស្នើ", "未申请", "Chưa nộp", "Hindi pa na-apply", "Belum dimohon"], applied: ["applied", "បានដាក់ស្នើ", "已申请", "đã nộp", "na-apply na", "dimohon"],
  rule10: ["limit by the 10% rule", "កម្រិតតាមច្បាប់ 10%", "10% 规则上限", "giới hạn theo quy tắc 10%", "limit ayon sa 10% rule", "had mengikut peraturan 10%"],
  quota: ["Foreign staff quota", "កូតាបុគ្គលិកបរទេស", "外籍员工配额", "Hạn ngạch người nước ngoài", "Quota ng dayuhang staff", "Kuota kakitangan asing"], used: ["used", "បានប្រើ", "已用", "đã dùng", "nagamit", "digunakan"], camb: ["Cambodian staff", "បុគ្គលិកខ្មែរ", "柬埔寨员工", "Nhân viên Campuchia", "Cambodian staff", "Kakitangan Kemboja"],
  visa: ["Visa", "ទិដ្ឋាការ", "签证", "Thị thực", "Visa", "Visa"], ends: ["ends", "ផុត", "到期", "hết hạn", "matatapos", "tamat"], submit: ["submit renewal by", "ដាក់បន្តត្រឹម", "续期提交截止", "nộp gia hạn trước", "isumite ang renewal bago", "hantar pembaharuan sebelum"], submitted: ["renewal submitted", "បានដាក់បន្ត", "已提交续期", "đã nộp gia hạn", "naisumite na ang renewal", "pembaharuan dihantar"], days: ["days", "ថ្ងៃ", "天", "ngày", "araw", "hari"],
  otreq: ["Overtime requests waiting for approval", "សំណើម៉ោងបន្ថែមរង់ចាំអនុម័ត", "待批加班申请", "Yêu cầu tăng ca chờ duyệt", "Mga request sa overtime na naghihintay", "Permohonan kerja lebih masa menunggu"], bydept: ["By department", "តាមផ្នែក", "按部门", "Theo phòng ban", "Ayon sa departamento", "Mengikut jabatan"], bydate: ["By date", "តាមថ្ងៃ", "按日期", "Theo ngày", "Ayon sa petsa", "Mengikut tarikh"], bywhy: ["Reasons", "មូលហេតុ", "原因", "Lý do", "Mga dahilan", "Sebab"],
  adj: ["Pay adjustments", "ការកែប្រែប្រាក់ខែ", "工资调整", "Điều chỉnh lương", "Mga pay adjustment", "Pelarasan gaji"], onb: ["Onboarding files", "ឯកសារចូលធ្វើការ", "入职资料", "Hồ sơ nhận việc", "Mga onboarding file", "Fail kemasukan"], complete: ["complete", "ពេញលេញ", "完整", "hoàn tất", "kumpleto", "lengkap"], draft: ["not finished", "មិនទាន់ចប់", "未完成", "chưa xong", "hindi pa tapos", "belum siap"],
  docs: ["Legal documents in the HR Compliance Hub", "ឯកសារច្បាប់ក្នុងមជ្ឈមណ្ឌលអនុលោមភាព HR", "人事合规中心的法律文件", "Văn bản pháp lý trong Trung tâm tuân thủ HR", "Mga legal na dokumento sa HR Compliance Hub", "Dokumen undang-undang di Hab Pematuhan HR"], bytype: ["By type", "តាមប្រភេទ", "按类型", "Theo loại", "Ayon sa uri", "Mengikut jenis"], newest: ["Newest", "ថ្មីបំផុត", "最新", "Mới nhất", "Pinakabago", "Terbaharu"],
  rules: ["Pay and leave rules kept in HR Settings", "ច្បាប់ប្រាក់ខែ និងច្បាប់ឈប់សម្រាកក្នុងការកំណត់ HR", "人事设置中的工资与休假规则", "Quy định lương và nghỉ phép trong Cài đặt HR", "Mga tuntunin sa sahod at leave sa HR Settings", "Peraturan gaji dan cuti dalam Tetapan HR"], checked: ["last checked", "ពិនិត្យចុងក្រោយ", "最近核对", "kiểm tra lần cuối", "huling sinuri", "disemak terakhir"],
  confirm: ["Training figures. Confirm with HR before use.", "តួលេខសម្រាប់ហ្វឹកហាត់។ សូមបញ្ជាក់ជាមួយ HR មុនប្រើ។", "培训数据，使用前请向人事确认。", "Số liệu đào tạo. Hãy xác nhận với HR trước khi dùng.", "Mga numerong pang-training. Kumpirmahin sa HR bago gamitin.", "Angka latihan. Sahkan dengan HR sebelum digunakan."],
  canteen: ["The records have no canteen meal count per day. The Canteen page shows sample orders only.", "កំណត់ត្រាមិនមានចំនួនអាហារតាមថ្ងៃទេ។ ទំព័រអាហារដ្ឋានបង្ហាញតែការកម្ម៉ង់គំរូ។", "记录中没有每日用餐人数，食堂页面只显示示例订单。", "Hồ sơ không có số suất ăn mỗi ngày. Trang Căng tin chỉ hiển thị đơn mẫu.", "Walang bilang ng pagkain kada araw sa records. Sample na order lang ang nasa Canteen page.", "Rekod tiada bilangan hidangan harian. Halaman Kantin hanya menunjukkan pesanan contoh."],
  speak: ["Speak Up cases", "ករណី Speak Up", "Speak Up 个案", "Vụ Speak Up", "Mga Speak Up case", "Kes Speak Up"], open: ["open", "នៅបើក", "未结", "đang mở", "bukas", "terbuka"], closed: ["closed", "បានបិទ", "已结", "đã đóng", "sarado", "ditutup"],
  onleave: ["On approved leave", "ឈប់សម្រាកដោយអនុម័ត", "已批准请假", "Nghỉ phép đã duyệt", "Naka-approve na leave", "Cuti diluluskan"],
  tasks: ["Tasks for HR", "កិច្ចការសម្រាប់ HR", "人事任务", "Việc của HR", "Mga gawain ng HR", "Tugasan HR"], approve: ["To approve", "រង់ចាំអនុម័ត", "待审批", "Chờ duyệt", "Aaprubahan", "Untuk diluluskan"], todo: ["To do", "ត្រូវធ្វើ", "待办", "Cần làm", "Gagawin", "Perlu dibuat"],
  type: ["Type", "ប្រភេទ", "类型", "Loại", "Uri", "Jenis"], more: ["more", "ទៀត", "更多", "nữa", "pa", "lagi"], bonus: ["bonus", "រង្វាន់", "奖金", "thưởng", "bonus", "bonus"], union: ["union fee", "ថ្លៃសហជីព", "工会费", "phí công đoàn", "union fee", "yuran kesatuan"], advance: ["advance", "បុរេប្រទាន", "预支", "tạm ứng", "advance", "pendahuluan"], deduct: ["deduction", "កាត់", "扣款", "khấu trừ", "kaltas", "potongan"],
};
const w = (L, k) => X[k][IDX[L] ?? 0];
/** The record's own name in the asker's language: Khmer and Chinese are stored; the others go through the site dictionary. */
const nm = (L, x) => (L === "km" && x.km) || (L === "zh" && x.zh) || (L === "en" ? x.en : tr(L, x.en));
const cut = (L, xs, n) => xs.slice(0, n).join("\n") + (xs.length > n ? `\n• +${xs.length - n} ${w(L, "more")}` : "");
const HUB = "/hr-compliance-hub?part=expiry";
const out = (text, fn, path, label = fn) => ({ text, fn, final: true, link: openLink(path, label) });
const best = (t, xs, name) => xs.map((x) => [x, name(x).filter(Boolean).map((s) => String(s).toLowerCase()).filter((s) => s.length > 2 && t.includes(s)).sort((a, b) => b.length - a.length)[0]]).filter(([, h]) => h).sort((a, b) => b[1].length - a[1].length).map(([x]) => x)[0];
const names = async () => { const j = await getJ("/api/workforce-master?status=active"); return new Map((j?.items || []).map((p) => [p.no, p])); };

async function payGrades(c) {
  const [g, p] = await Promise.all([getJ("/api/hr-pay-grades"), getJ("/api/hr-pay-profiles")]); if (!g?.items) return null;
  const { L, t } = c, P = p?.items || [], code = (t.match(/\bg\s?([1-9])\b/) || [])[1], one = best(t, P, (x) => [x.en, x.km, x.zh]);
  const line = (x) => `• **${x.code}** · ${nm(L, x)}: ${usd0(x.from)}–${usd0(x.to)} / ${w(L, "month")} · ${w(L, "titles")}: ${(x.titles || []).length}`;
  if (one) {
    const gr = g.items.find((x) => (x.titles || []).includes(one.key)), al = (one.allowances || []).filter((a) => a.on);
    return out(`💵 **${nm(L, one)}** · ${tr(L, one.dept)}\n• ${w(L, "basic")}: ${usd(one.basic)} / ${w(L, "month")}\n• ${w(L, "total")}: ${usd(one.total)}\n• ${w(L, "grade")}: ${gr ? `${gr.code} · ${nm(L, gr)} (${usd0(gr.from)}–${usd0(gr.to)})` : w(L, "none")}\n• ${w(L, "allow")}: ${al.map((a) => `${nm(L, a)}${a.amount ? ` ${usd(a.amount)}` : ""}`).join(" · ") || w(L, "none")}${one.ot?.eligible ? `\n• ${w(L, "ot")}: ${one.ot.normal}% · ${one.ot.night}%` : ""}\n\n${w(L, "confirm")}`, "HR Settings · Pay & benefits", "/hr-settings", "HR Settings");
  }
  if (/allowance|ឧបត្ថម្ភ|津贴|phụ cấp|elaun/.test(t) && p?.allowances) return out(`💵 **${w(L, "allow")}: ${p.allowances.length}**\n${p.allowances.map((a) => `• ${nm(L, a)}${a.amount ? `: ${usd(a.amount)}` : ""}`).join("\n")}\n\n${w(L, "confirm")}`, "HR Settings · Pay & benefits", "/hr-settings", "HR Settings");
  const xs = code ? g.items.filter((x) => x.code === `G${code}`) : g.items, by = new Map(P.map((x) => [x.key, x]));
  return out(`💵 **${w(L, "grades")}: ${xs.length}**\n${xs.map((x) => line(x) + (code ? `\n  ${(x.titles || []).map((k) => (by.get(k) ? nm(L, by.get(k)) : k)).join(", ")}` : "")).join("\n")}`, "HR Settings · Pay grades", "/hr-settings", "HR Settings");
}
async function skillGrades(c) {
  const j = await getJ("/api/hr-skills"); if (!j?.items) return null;
  const { L, t } = c, one = best(t, j.items, (x) => [x.en, x.km, x.zh, ...String(x.en).split(/[/(]/).map((s) => s.replace(")", "").trim())]);
  if (one) { const by = await names(); return out(`🧵 **${nm(L, one)}: ${one.people.length} ${w(L, "people")}**\n${one.people.map((n) => { const p = by.get(n); return `• ${p ? [p.name_en, tr(L, p.position || p.section || ""), p.line].filter(Boolean).join(" · ") : n}`; }).join("\n") || `• ${w(L, "noone")}`}`, "HR Settings · Skills", "/hr-settings", "HR Settings"); }
  const cats = (j.cats || []).map((k) => [k, j.items.filter((x) => x.cat === k.id)]).filter(([, xs]) => xs.length);
  return out(`🧵 **${w(L, "skills")}: ${j.items.length}**\n${cats.map(([k, xs]) => `• ${nm(L, k)}: ${xs.map((x) => `${nm(L, x)} (${x.people.length})`).join(", ")}`).join("\n")}`, "HR Settings · Skills", "/hr-settings", "HR Settings");
}
async function devices(c) {
  const [f, k] = await Promise.all([getJ("/api/hr-face-machines"), getJ("/api/hr-cctv")]); const { L, t } = c;
  const cam = /cctv|camera|កាមេរ៉ា|摄像|监控|kamera/.test(t), face = /face|machine|មុខ|人脸|考勤机|khuôn mặt|muka/.test(t) || !cam;
  const block = (key, xs, more) => { const on = xs.filter((x) => x.status === "active").length; return `**${w(L, key)}: ${xs.length} · ${w(L, "active")} ${on} · ${w(L, "off")} ${xs.length - on}**\n${xs.map((x) => `• ${x.status === "active" ? "🟢" : "🔴"} ${tr(L, x.name)}${more(x)}`).join("\n")}`; };
  const a = []; if (face && f?.items) a.push(`🪪 ${block("face", f.items, (x) => ` · ${tr(L, x.place)}${x.departments?.length ? ` · ${x.departments.map((d) => tr(L, d)).join(", ")}` : ""}`)}`);
  if (cam && k?.items) a.push(`📷 ${block("cam", k.items, (x) => ` · ${tr(L, x.area)}`)}`);
  return a.length ? out(a.join("\n\n"), "HR Settings", "/hr-settings") : null;
}
async function deptTitles(c) {
  const [d, j] = await Promise.all([getJ("/api/hr-departments"), getJ("/api/job-titles")]); if (!d?.items) return null;
  const { L, t } = c, T = (j?.items || []).filter((x) => x.active !== false), one = best(t, d.items, (x) => [x.name, x.km, x.zh]) || (c.dept && d.items.find((x) => x.name === c.dept));
  if (one) { const xs = T.filter((x) => x.dept === one.name); return out(`🏷️ **${nm(L, { ...one, en: one.name })} · ${w(L, "titles")}: ${xs.length}**\n${xs.map((x) => `• ${nm(L, x)}`).join("\n") || `• ${w(L, "none")}`}${one.teams?.length ? `\n\n${one.teams.map((x) => x.name || x).join(", ")}` : ""}`, "HR Settings · Job titles", "/hr-settings", "HR Settings"); }
  return out(`🏷️ **${w(L, "depts")}: ${d.items.length} · ${w(L, "titles")}: ${T.length}**\n${d.items.map((x) => `• ${nm(L, { ...x, en: x.name })}: ${T.filter((y) => y.dept === x.name).length}`).join("\n")}`, "HR Settings", "/hr-settings");
}
async function interviews(c) {
  const j = await getJ("/api/interviews"); if (!j?.items) return null; const { L, today, t } = c;
  const day = (x) => new Date(Date.parse(x.scheduled_at) + 7 * 3600e3).toISOString().slice(0, 10), wk = (n) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + n); return d.toISOString().slice(0, 10); };
  const xs = j.items.filter((x) => x.scheduled_at && x.status !== "archived").sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)), week = xs.filter((x) => day(x) >= wk(0) && day(x) <= wk(6)), sch = xs.filter((x) => x.status === "scheduled"), dn = xs.filter((x) => x.status === "done");
  const row = (x) => `• ${dShort(day(x))} · ${x.candidate_name} · ${tr(L, x.position)} · ${w(L, x.status === "done" ? "done" : "sched")}${x.outcome ? ` · ${tr(L, x.outcome === "pass" ? "Passed" : x.outcome === "fail" ? "Failed" : x.outcome)}` : ""}`;
  const today1 = /today|ថ្ងៃនេះ|今天|hôm nay|hari ini/.test(t) ? xs.filter((x) => day(x) === today) : null;
  return out(`🗣️ **${w(L, "iv")} · ${today1 ? dShort(today) : w(L, "week")}: ${(today1 || week).length}** · ${w(L, "sched")} ${sch.length} · ${w(L, "done")} ${dn.length}\n${cut(L, (today1 || week).map(row), 12) || `• ${w(L, "none")}`}\n\n${w(L, "last")}:\n${cut(L, dn.slice(-3).reverse().map(row), 3)}`, "Recruitment", "/recruitment");
}
async function foreign(c, what, person) {
  const v = await getJ("/api/hr-visas"); if (!v?.items) return null; const { L, today } = c, xs = v.items, yr = Number(today.slice(0, 4));
  if (person) {
    const f = xs.find((x) => x.employee_no === person.no); if (!f) return null;
    return out(`🛂 **${f.name_en}** · ${tr(L, f.position)}\n• ${w(L, "visa")}: ${f.visa.type} · ${w(L, "ends")} ${dShort(f.visa.to)} (${f.visa.days_left} ${w(L, "days")}) · ${f.visa.state === "submitted" ? w(L, "submitted") : `${w(L, "submit")} ${dShort(f.visa.submit_by)}`}\n• ${w(L, "pp")}: ${w(L, "expires")} ${dShort(f.passport.expiry)} · ${tr(L, f.passport.holder)}\n• ${w(L, "wp")} ${yr}: ${tr(L, f.permit.state)} · ${yr + 1}: ${f.permit.next_year ? w(L, "applied") : w(L, "notyet")}`, "HR Compliance Hub", `${HUB}&view=staff`);
  }
  if (what === "batch") return out(`🛂 **${w(L, "batch")}: ${v.batches.filter((b) => b.status !== "returned").length}**\n${v.batches.map((b) => `• ${b.no} · ${b.people.filter((p) => p.collected).length}/${b.people.length} ${w(L, "collected")} · ${w(L, "hand")} ${dShort(b.submit_date)} · ${b.people.map((p) => xs.find((f) => f.employee_no === p.employee_no)?.name_en || p.employee_no).join(", ")}`).join("\n")}`, "HR Compliance Hub", `${HUB}&view=batches`);
  if (what === "quota") {
    const q = v.quota, cur = (v.settings.quota || []).find((x) => x.year === yr);
    return out(`🌏 **${w(L, "quota")} ${yr}: ${q.usedTotal}/${cur?.approved ?? q.cap} ${w(L, "used")}**\n• ${w(L, "camb")}: ${v.headcount.cambodian} · ${w(L, "rule10")}: ${q.cap}\n${Object.entries(v.quotaCats).map(([k, x]) => `• ${(q.used[k] || 0) > (cur?.[k] ?? q.capBy[k]) ? "🔴 " : ""}${tr(L, x.en)} (${x.pct}%): ${q.used[k] || 0}/${cur?.[k] ?? q.capBy[k]}`).join("\n")}`, "HR Compliance Hub", `${HUB}&view=quota`);
  }
  if (what === "wp") {
    const no = xs.filter((f) => !f.permit.next_year);
    return out(`🪪 **${w(L, "wp")} ${yr}: ${xs.filter((f) => ["valid", "expiring"].includes(f.permit.state)).length}/${xs.length}** · ${yr + 1}: ${xs.length - no.length} ${w(L, "applied")}\n\n${w(L, "notyet")} (${yr + 1}): ${no.length}\n${cut(L, no.map((f) => `• ${f.name_en} · ${tr(L, f.position)} · ${w(L, "ends")} ${dShort(f.permit.this_year?.to)}`), 14)}`, "HR Compliance Hub", `${HUB}&view=quota`);
  }
  const soon = xs.filter((f) => f.passport.days_left <= 365).sort((a, b) => a.passport.days_left - b.passport.days_left), away = xs.filter((f) => f.passport.holder !== "Employee"), nx = [...xs].sort((a, b) => a.passport.days_left - b.passport.days_left).slice(0, 3);
  const row = (f) => `• ${f.passport.days_left < 183 ? "🔴 " : ""}${f.name_en} · ${w(L, "expires")} ${dShort(f.passport.expiry)} (${f.passport.days_left} ${w(L, "days")})`;
  return out(`🛂 **${w(L, "pp")}: ${soon.length} ${w(L, "in12")}** (${xs.length})\n${(soon.length ? soon : nx).map(row).join("\n")}\n\n${w(L, "away")}: ${away.length}\n${away.map((f) => `• ${f.name_en} · ${tr(L, f.passport.holder)}`).join("\n")}`, "HR Compliance Hub", `${HUB}&view=staff`);
}
async function otRequests(c) {
  const j = await getJ(`/api/hr-attendance?ot=1&from=${c.today.slice(0, 7)}-01&to=${c.today}`, 120e3); if (!j) return null; const { L } = c;
  const who = new Map((j.people || []).map((p) => [p.no, p])), all = (j.requests || []).filter((r) => r.status === "pending"), xs = all.filter((r) => { const p = who.get(r.employee_no); return !(c.dept && p?.dept !== c.dept && p?.section !== c.dept) && !(c.line && p?.line !== c.line); });
  const loc = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${tr(L, k)} ${n}`).join(" · ");
  return out(`⏱️ **${w(L, "otreq")}: ${c.dept || c.line ? xs.length : j.kpi?.pending ?? xs.length}**${c.dept || c.line ? ` · ${[c.dept && tr(L, c.dept), c.line].filter(Boolean).join(" · ")}` : ""}\n\n${dShort(j.from)} – ${dShort(j.to)}: ${xs.length}\n• ${w(L, "bydept")}: ${loc(countBy(xs, (r) => who.get(r.employee_no)?.dept || "Other")) || w(L, "none")}\n• ${w(L, "bydate")}: ${Object.entries(countBy(xs, (r) => r.date)).sort((a, b) => b[0].localeCompare(a[0])).map(([d, n]) => `${dShort(d)} ${n}`).join(" · ")}\n• ${w(L, "bywhy")}: ${loc(countBy(xs, (r) => r.reason))}\n\n${cut(L, xs.map((r) => `• ${who.get(r.employee_no)?.name || r.employee_no} · ${dShort(r.date)} · ${r.start}–${r.end}`), 6)}`, "OT Management", "/hr-ot-management");
}
async function adjustments(c) {
  const ym = c.month || c.today.slice(0, 7), j = await getJ(`/api/hr-pay-adjustments?ym=${ym}`); if (!j?.items) return null; const { L } = c, by = await names();
  const part = (x) => [["one_time_bonus", "bonus"], ["mid_advance", "advance"], ["other_deduction", "deduct"], ["union_fee_1", "union"]].filter(([k]) => x[k]).map(([k, l]) => `${w(L, l)} ${usd(x[k])}`).join(" · ");
  return out(`🧾 **${w(L, "adj")} · ${ymName(ym)}: ${j.items.length}**\n${j.items.map((x) => `• ${by.get(x.employee_no)?.name_en || x.employee_no} · ${part(x)}${x.note ? ` · ${tr(L, x.note)}` : ""}`).join("\n") || `• ${w(L, "none")}`}`, "Payroll", "/payroll");
}
async function onboarding(c) {
  const j = await getJ("/api/induction"); if (!j?.items) return null; const { L } = c, open = j.items.filter((x) => x.status !== "complete"), dn = j.items.filter((x) => x.status === "complete");
  const row = (x) => `• ${x.name_en || x.no} · ${tr(L, x.position || "")}${x.start_date ? ` · ${dShort(x.start_date)}` : ""}`;
  return out(`📋 **${w(L, "onb")}: ${j.items.length} · ${w(L, "complete")} ${dn.length} · ${w(L, "draft")} ${open.length}**\n\n${w(L, "draft")}:\n${cut(L, open.map(row), 8) || `• ${w(L, "none")}`}\n\n${w(L, "complete")}:\n${cut(L, dn.map(row), 6)}`, "Employee Profile", "/onboarding");
}
async function legalCount(c) {
  const j = await roleGet("/api/hr-compliance-hub"); if (!j?.ok) return null; const { L } = c, xs = j.items.filter((x) => x.kind === "doc").sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return out(`📚 **${w(L, "docs")}: ${xs.length}**\n• ${w(L, "bytype")}: ${Object.entries(countBy(xs, (x) => x.type)).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${tr(L, k)} ${n}`).join(" · ")}\n• ${topCounts(countBy(xs, (x) => x.system))}\n\n${w(L, "newest")}:\n${xs.slice(0, 5).map((x) => `• ${dShort(x.date)} · ${L === "km" ? x.title_km || x.title : x.title || x.title_km}`).join("\n")}`, "HR Compliance Hub", "/hr-compliance-hub?part=docs");
}
async function rules(c, only) {
  const p = await getJ("/api/hr-pay-profiles"); if (!p?.lawNotes) return null; const { L } = c, xs = only ? p.lawNotes.filter((x) => only.test(x.en)) : p.lawNotes;
  return out(`📘 **${w(L, "rules")}**\n${(xs.length ? xs : p.lawNotes).map((x) => `• ${nm(L, x)}`).join("\n")}\n\n${w(L, "confirm")} (${w(L, "checked")} ${dShort(p.lastChecked)})`, "HR Settings · Pay & benefits", "/hr-settings", "HR Settings");
}
async function speakUp(c) {
  const j = await getJ("/api/speak-up"); if (!j?.items) return null; const { L } = c, op = j.items.filter((x) => !["resolved", "closed"].includes(x.status));
  return out(`🗣️ **${w(L, "speak")}: ${j.items.length} · ${w(L, "open")} ${op.length} · ${w(L, "closed")} ${j.items.length - op.length}**\n• ${w(L, "type")}: ${Object.entries(countBy(j.items, (x) => x.category)).map(([k, n]) => `${tr(L, k)} ${n}`).join(" · ")}`, "Speak Up", "/speak-up"); // counts only: what a worker wrote stays on its page
}
async function tasks(c, part) {
  let f = typeof window !== "undefined" && window.__yaiPaFeed?.hr?.at > Date.now() - 90e3 ? window.__yaiPaFeed.hr.raw : null;
  if (!f) f = await fetch("/api/m1/pa/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pa: "hr" }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!f?.ok) return null;
  if (!part) f = (await import("./demo-records")).hrFeed(f); // the same list as the Task view
  const { L, t } = c, xs = (f.tasks || []).filter((x) => !part || String(x.id).startsWith(part)), say = (x) => `• ${x.priority === "high" ? "🔴 " : ""}${x.titles?.[L] || tr(L, x.title)}`, ap = xs.filter((x) => x.kind === "approval"), td = xs.filter((x) => x.kind !== "approval"), onlyA = /approv|អនុម័ត|审批|待批|duyệt|aprub|lulus/.test(t);
  if (part) return out(`✅ **${w(L, "approve")}: ${xs.length}**\n${cut(L, xs.map(say), 12) || `• ${w(L, "none")}`}`, "YHR", part === "hr-temp" ? "/hr/temp-workers" : "/hr/org-chart", part === "hr-temp" ? "Temp Worker" : "Org Chart");
  return out(`✅ **${w(L, "tasks")}: ${xs.length}**\n\n**${w(L, "approve")} (${ap.length})**\n${cut(L, ap.map(say), 14) || `• ${w(L, "none")}`}${onlyA ? "" : `\n\n**${w(L, "todo")} (${td.length})**\n${cut(L, td.map(say), 20) || `• ${w(L, "none")}`}`}`, "YHR", "/yhr");
}

const PASS = /passport|លិខិតឆ្លងដែន|护照|hộ chiếu|pasaporte|pasport/, WP = /work permit|employment card|labou?r card|ប័ណ្ណការងារ|工作证|工作许可|giấy phép lao động|permit kerja/, VISA = /visa|ទិដ្ឋាការ|签证|thị thực/;
const LEAVE = /leave|ឈប់សម្រាក|ច្បាប់|请假|休假|nghỉ|bakasyon|cuti/;
async function leaveAhead(c) {
  const add = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10), { L, t, today } = c;
  const wk = /week|សប្តាហ៍|周|tuần|linggo|minggu/.test(t), mon = add(today, 7 - ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7)), a = wk ? mon : add(today, 1), b = wk ? add(mon, 6) : a;
  const years = [...new Set([a.slice(0, 4), b.slice(0, 4)])], regs = await Promise.all(years.map((y) => getJ(`/api/hr-leave?register=${y}`, 120e3))); if (!regs.some(Boolean)) return null;
  const xs = [...new Map(regs.flatMap((r) => r?.items || []).map((x) => [x.no, x])).values()].filter((x) => x.from <= b && x.to >= a && !(c.dept && x.department !== c.dept) && !(c.line && x.line !== c.line)), ok = xs.filter((x) => x.status === "approved"), wait = xs.filter((x) => String(x.status).startsWith("pending"));
  const row = (x) => `• ${x.name_en} · ${tr(L, x.department)} · ${tr(L, x.type)} · ${dShort(x.from)} – ${dShort(x.to)}`;
  return out(`🌴 **${w(L, "onleave")} · ${dShort(a)}${wk ? ` – ${dShort(b)}` : ""}: ${ok.length}**\n${cut(L, ok.map(row), 12) || `• ${w(L, "none")}`}${wait.length ? `\n\n${w(L, "approve")}: ${wait.length}\n${cut(L, wait.map(row), 8)}` : ""}`, "Leave Management", "/hr-leave-management");
}
/** A person's visa, passport and work permit in one card. */
export const personVisa = (c, p) => (PASS.test(c.t) || WP.test(c.t) || VISA.test(c.t) ? foreign(c, "", p) : null);

const LEGAL_LIST = /(how many|list|all|number of|summary).{0,20}legal doc|legal documents?( in| list|\s*$)|ឯកសារច្បាប់(ប៉ុន្មាន|ទាំងអស់|\s*$)|法律文件|văn bản pháp lý|legal na dokumento|dokumen undang/;
/** "How many legal documents" is a count; "find the Prakas on …" stays with legal-docs-skill.js. */
export const legalList = (t, lang) => (LEGAL_LIST.test(t) ? legalCount({ L: lang || "en" }) : null);

/** Returns an answer for a YHR record question, or null when hr-skills.js has its own skill for it. */
export async function hrRecords(c0) {
  const t = c0.t, c = { ...c0, L: c0.lang || "en" };
  if (/(my|our|hr|open|pending|all)?\s*\b(tasks?|to.?do)\b(?!.*(ministry|fwcms|lacms|sicms))|what (should|do) (i|hr|we) (do|approve)|what (is|are|'s) (waiting|pending)|waiting for (my|hr) approval|needs? my approval|កិច្ចការ(?!.*ក្រសួង)|待办|任务|gawain|tugasan|việc cần làm/.test(t) && !/ministry|fwcms|lacms|sicms|compliance|ក្រសួង|部委|kementerian|ministri|bộ lao/.test(t)) return tasks(c);
  if (LEAVE.test(t) && /tomorrow|next week|ស្អែក|សប្តាហ៍ក្រោយ|明天|下周|ngày mai|tuần sau|bukas|susunod na linggo|esok|minggu depan/.test(t)) return leaveAhead(c);
  if (/temp(orary)?.?(worker|staff)|agency worker|កម្មករបណ្តោះអាសន្ន|临时工|lao động tạm|công nhân thời vụ|pansamantalang|pekerja sementara/.test(t)) return tasks(c, "hr-temp");
  if (/org(ani[sz]ation)? ?chart|promotion|transfer request|តារាងអង្គការ|តម្លើងតំណែង|组织架构|晋升|调岗|sơ đồ tổ chức|thăng chức|carta organisasi|kenaikan pangkat/.test(t)) return tasks(c, "hr-org");
  if (/canteen|meals? (today|count|served)|lunch|អាហារដ្ឋាន|食堂|用餐|căng tin|kantin/.test(t) && !/face|camera|cctv|machine|scan/.test(t)) return out(`🍚 ${w(c.L, "canteen")}`, "Canteen", "/canteen");
  if (/face (machine|scan|recogn|device)|scan machine|cctv|camera|ម៉ាស៊ីនស្កេន|កាមេរ៉ា|人脸|考勤机|摄像|máy quét|kamera|mesin (imbas|muka)/.test(t)) return devices(c);
  if (/(passport|លិខិតឆ្លងដែន|护照|hộ chiếu|pasaporte|pasport).{0,20}(batch|collect|បាច់|批次|lô|kelompok)|batch.{0,14}(passport|pasaporte|pasport)|lô hộ chiếu/.test(t)) return foreign(c, "batch");
  if (/\bquota\b|កូតា|配额|hạn ngạch|kuota/.test(t)) return foreign(c, "quota");
  if (PASS.test(t) && !VISA.test(t)) return foreign(c, "pass");
  if (WP.test(t) && !VISA.test(t)) return foreign(c, "wp");
  if (/skill grade|skill matrix|skills? (list|record)|which skills|who can (run|use|operate|sew|do)|who (knows|speaks)|trained on .*machine|កម្រិតជំនាញ|技能等级|谁会|bậc kỹ năng|gred kemahiran|skills?\s*$/.test(t)) return skillGrades(c);
  if (/pay grade|salary grade|grade level|pay scale|salary (range|scale|for|of)|basic (salary|pay|wage)|allowances?\b|កម្រិតប្រាក់ខែ|ប្រាក់ខែគោល|ប្រាក់ឧបត្ថម្ភ|薪级|基本工资|津贴|bậc lương|lương cơ bản|phụ cấp|gred gaji|gaji pokok|elaun|\bg[1-4]\b/.test(t)) return payGrades(c);
  if (/(ot|overtime|ម៉ោងបន្ថែម|加班|tăng ca|lebih masa).{0,30}(request|approv|waiting|pending|អនុម័ត|待批|申请|审批|duyệt|aprub|lulus)|(request|approv|pending|待批|chờ duyệt).{0,24}(\bot\b|overtime|加班|tăng ca)/.test(t) && !/permit|អនុញ្ញាត|许可/.test(t)) return otRequests(c);
  if (/interview|សម្ភាស|面试|phỏng vấn|temu ?duga/.test(t)) return interviews(c);
  if (/pay adjust|salary adjust|one.?time bonus|union fee|mid.?month advance|កែប្រែប្រាក់ខែ|工资调整|điều chỉnh lương|pelarasan/.test(t)) return adjustments(c);
  if (/onboarding|induction (file|status|draft|record)|មិនទាន់ចូលធ្វើការ|入职(资料|手续|状态)|hồ sơ nhận việc|fail kemasukan/.test(t)) return onboarding(c);
  if (/job titles?|positions? (in|of|list)|list of (positions|departments)|^\s*(the |all |our )?departments?\s*$|how many departments|department list|មុខតំណែង|职位|部门(列表|有哪些)|chức danh|phòng ban|jawatan (di|apa)|jabatan\s*$/.test(t)) return deptTitles(c);
  if (/leave (policy|rule|entitlement|type)|types? of leave|annual leave (rule|entitle|policy)|how many days.{0,12}(annual )?leave|គោលការណ៍ច្បាប់|休假(政策|规定)|年假(规定|多少天)|chính sách nghỉ|dasar cuti|patakaran sa leave/.test(t)) return rules(c, /leave|maternity|nursing|holiday/i);
  if (/pay (rule|polic)|minimum wage|ot rate|overtime rate|night (work|shift) (rate|pay)|ប្រាក់ឈ្នួលអប្បបរមា|អប្បបរមា.*ប្រាក់|ប្រាក់ខែអប្បបរមា|最低工资|加班费率|lương tối thiểu|minimum na sahod|gaji minimum/.test(t)) return rules(c, /minimum|rate/.test(t) ? new RegExp(/minimum|អប្បបរមា|最低|tối thiểu/.test(t) ? "minimum" : "overtime|night", "i") : null);
  if (/speak.?up|grievance|complaint|បណ្តឹង|申诉|投诉|khiếu nại|reklamo|aduan/.test(t)) return speakUp(c);
  return null;
}
