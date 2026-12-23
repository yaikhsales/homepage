/* HR PA → Ministry Tasks (HR Compliance Hub). Answers "what is due this week?", "who is missing documents?" and "status of the … request"
 * from /api/ministry-tasks, the same data and the same counts as the page. Same role rule: when the page is set to "Other staff", or the
 * person asks as a worker, no employee name is requested or shown. Never states a fee, date or rule from the model. */
import { answerLang, daysBetween, dShort, openLink } from "../pa-skill-kit";
import { translateSiteText } from "../../translate/siteText";
import { ministryRole, roleHeaders } from "../../yhr/ministry-tasks";

export const roleGet = (url) => fetch(url, { headers: roleHeaders(ministryRole()), cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

const RE = {
  missing: /missing (documents?|files?|papers?)|(documents?|files?|papers?) (are |is )?(still )?missing|ខ្វះឯកសារ|ឯកសារខ្វះ|缺(少)?.{0,4}(文件|资料|证件)|thiếu.{0,8}(giấy tờ|hồ sơ|tài liệu)|kulang.{0,12}(dokumento|papeles)|dokumen.{0,12}(hilang|kurang|belum)|(belum ada|kurang|tiada|tidak cukup).{0,6}dokumen/,
  week: /due (in )?this week|to do this week|this week'?s? tasks|tasks? (for )?this week|(កំណត់|ត្រូវធ្វើ|ក្រសួង).{0,18}សប្[តដ]ាហ៍នេះ|សប្[តដ]ាហ៍នេះ.{0,18}(កំណត់|ត្រូវធ្វើ|ក្រសួង)|(本周|这周|这个星期).{0,8}(到期|要做|要办|待办|截止|部委)|部委.{0,8}(本周|这周)|(đến hạn|phải làm|cần làm).{0,10}tuần này|tuần này.{0,12}(đến hạn|phải làm|cần làm)|(due|gagawin|dapat gawin|gawain|ministry).{0,20}ngayong linggo|(perlu dibuat|tamat|tarikh akhir|tugas kementerian).{0,12}minggu ini/,
  status: /status|approved yet|submitted yet|ស្ថានភាព|状态|进度|trạng thái|tình trạng|katayuan|kedudukan/,
  whole: /ministry tasks?|កិច្ចការ.{0,8}ក្រសួង|部委(任务|事项)|(công )?việc với bộ|gawain.{0,8}ministry|tugas kementerian/,
};
const OTHER = /evaluat|probation review|payment|salary|payroll bill|contract|invoice|order|shipment|gate pass|leave/;
const STOP = new Set("the of a an for and or to in on is what how my our request requests task tasks status ministry update company worker workers new with that".split(" "));
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u1780-\u17ff\u4e00-\u9fff ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
const ALIAS = [[/\bot\b|ម៉ោងបន្ថែម|加班|tăng ca|obertaym|overtime|lebih masa/, "lacms-ot"], [/day off|sunday/, "lacms-dayoff"], [/holiday/, "lacms-holiday"], [/shop steward|ប្រតិភូ/, "lacms-steward"], [/internal (work )?(rules?|regulation)|បទបញ្ជាផ្ទៃក្នុង/, "lacms-rules"], [/labou?r book|worker card|សៀវភៅការងារ/, "lacms-labour-book"], [/health (check|cert)|medical|កាយសម្បទា/, "lacms-health"], [/payroll data/, "lacms-payroll-data"],
  [/quota|កូតា|配额|hạn ngạch|kuota/, "fwcms-quota"], [/correction|finding|ចំណុចមិនត្រឹមត្រូវ|整改/, "sicms-fix"], [/inspection result|លទ្ធផលអធិការកិច្ច|检查结果/, "sicms-results"], [/self.?declaration|ស្វ័យប្រកាស/, "sicms-declare"]];
function findTask(t, tasks) {
  for (const [re, key] of ALIAS) if (re.test(t)) { const x = tasks.find((y) => y.key === key); if (x) return x; }
  const w = words(t); let best = null, top = 1;
  for (const x of tasks) { const n = words(x.en).filter((y) => w.includes(y)).length; if (n > top) { best = x; top = n; } }
  return best;
}

/** Returns the kind of question, or null when another skill should answer. */
export function ministryKind(t, page) {
  const here = /compliance-hub/.test(page?.key || page?.path || "");
  const named = /ministry|lacms|fwcms|sicms|ក្រសួង|部委|với bộ|kementerian/.test(t);
  if (RE.missing.test(t) && !/onboard|recruit|candidate|supplier|audit/.test(t)) return "missing";
  if (RE.week.test(t) && (here || named || !OTHER.test(t))) return "week";
  if (RE.status.test(t) && (here || named || ALIAS.some(([re]) => re.test(t)) ) && !OTHER.test(t)) return "status";
  if (RE.whole.test(t)) return "all";
  return null;
}

/* The answer is written here in the language of the question, so no model rewords it. Task, document and request names use the page's own
 * translations (translate/siteTranslationsMIN.json); Khmer names come from the menu. */
export const tr = (lang, s) => (lang === "en" ? s : translateSiteText(lang, s));
const T = {
  en: { retry: "The ministry tasks did not load just now. Please ask again in a moment.", hidden: "an employee (name for HR only)", end: "Sample data. Nothing is sent to the ministry from here.", week: "Ministry tasks to do this week", noWeek: "Nothing to do this week.", late: (n) => `${n} days overdue`, today: "today", left: (n) => `${n} days left`,
    missing: "Missing documents", company: "Company or request", noMissing: "No missing documents.", docs: (n) => `${n} documents`, lock: "Employee names are for authorised HR only.", sent: "submitted", expired: "expired", expires: "expires", by: "prepare by", days: (n) => `${n} days`, none: "Not started: no request yet.", more: (n) => `and ${n} more`, open: "Open",
    all: "Ministry Tasks", reqs: (n) => `${n} requests`, sum: (a, b, c) => `To do this week: ${a} · missing documents: ${b} · expiring in 90 days: ${c} (all systems)`,
    hub: "HR Compliance Hub (sample data)", dl: (a, b) => `Deadlines: ${a} overdue · ${b} due within 30 days`, ex: (a, b) => `Document expiry: ${a} expired · ${b} within 90 days`, ago: (n) => `expired ${n} days ago`, proto: "Prototype: sample dates, not official deadlines. For laws, ask “find the Prakas on …”.", nothing: "none" },
  km: { retry: "កិច្ចការក្រសួងមិនទាន់ផ្ទុកបានទេ។ សូមសួរម្ដងទៀតបន្តិចក្រោយ។", hidden: "បុគ្គលិកម្នាក់ (ឈ្មោះសម្រាប់ HR ប៉ុណ្ណោះ)", end: "ទិន្នន័យគំរូ។ គ្មានអ្វីត្រូវបានផ្ញើទៅក្រសួងពីទីនេះទេ។", week: "កិច្ចការក្រសួងត្រូវធ្វើសប្ដាហ៍នេះ", noWeek: "គ្មានអ្វីត្រូវធ្វើសប្ដាហ៍នេះទេ។", late: (n) => `ហួសកំណត់ ${n} ថ្ងៃ`, today: "ថ្ងៃនេះ", left: (n) => `នៅសល់ ${n} ថ្ងៃ`,
    missing: "ឯកសារខ្វះ", company: "ក្រុមហ៊ុន ឬសំណើ", noMissing: "គ្មានឯកសារខ្វះទេ។", docs: (n) => `ឯកសារ ${n}`, lock: "ឈ្មោះបុគ្គលិកសម្រាប់ HR ដែលមានសិទ្ធិប៉ុណ្ណោះ។", sent: "បានដាក់ថ្ងៃ", expired: "ផុតសុពលភាពថ្ងៃ", expires: "ផុតកំណត់ថ្ងៃ", by: "រៀបចំត្រឹម", days: (n) => `${n} ថ្ងៃ`, none: "មិនទាន់ចាប់ផ្ដើម៖ មិនទាន់មានសំណើទេ។", more: (n) => `និង ${n} ទៀត`, open: "បើក",
    all: "កិច្ចការជាមួយក្រសួង", reqs: (n) => `សំណើ ${n}`, sum: (a, b, c) => `ត្រូវធ្វើសប្ដាហ៍នេះ៖ ${a} · ឯកសារខ្វះ៖ ${b} · ផុតកំណត់ក្នុង 90 ថ្ងៃ៖ ${c} (គ្រប់ប្រព័ន្ធ)`,
    hub: "មជ្ឈមណ្ឌលអនុលោមភាពធនធានមនុស្ស (ទិន្នន័យគំរូ)", dl: (a, b) => `កាលកំណត់៖ ហួសកំណត់ ${a} · ដល់កំណត់ក្នុង 30 ថ្ងៃ ${b}`, ex: (a, b) => `ឯកសារផុតសុពលភាព៖ ផុតហើយ ${a} · ក្នុង 90 ថ្ងៃ ${b}`, ago: (n) => `ផុតសុពលភាព ${n} ថ្ងៃមុន`, proto: "គំរូសាកល្បង៖ កាលបរិច្ឆេទគំរូ មិនមែនកាលកំណត់ផ្លូវការទេ។", nothing: "គ្មាន" },
  zh: { retry: "部委任务暂时无法加载，请稍后再问。", hidden: "一名员工（姓名仅限人事查看）", end: "示例数据。此处不会向部委提交任何内容。", week: "本周要办的部委任务", noWeek: "本周没有待办。", late: (n) => `已逾期 ${n} 天`, today: "今天", left: (n) => `还剩 ${n} 天`,
    missing: "缺少的文件", company: "公司或申请", noMissing: "没有缺少的文件。", docs: (n) => `${n} 份文件`, lock: "员工姓名仅限授权人事查看。", sent: "提交于", expired: "已到期", expires: "到期日", by: "准备截止", days: (n) => `${n} 天`, none: "未开始：还没有申请。", more: (n) => `还有 ${n} 项`, open: "打开",
    all: "部委任务", reqs: (n) => `${n} 项申请`, sum: (a, b, c) => `本周待办：${a} · 缺少文件：${b} · 90 天内到期：${c}（所有系统）`,
    hub: "人事合规中心（示例数据）", dl: (a, b) => `截止日期：${a} 项逾期 · ${b} 项在 30 天内到期`, ex: (a, b) => `证件到期：${a} 份已过期 · ${b} 份在 90 天内到期`, ago: (n) => `已过期 ${n} 天`, proto: "原型：示例日期，不是官方截止日期。", nothing: "无" },
  vi: { retry: "Chưa tải được công việc với Bộ. Vui lòng hỏi lại sau.", hidden: "một nhân viên (tên chỉ dành cho nhân sự)", end: "Dữ liệu mẫu. Không có gì được gửi tới Bộ từ đây.", week: "Công việc với Bộ cần làm tuần này", noWeek: "Tuần này không có việc cần làm.", late: (n) => `quá hạn ${n} ngày`, today: "hôm nay", left: (n) => `còn ${n} ngày`,
    missing: "Giấy tờ còn thiếu", company: "Công ty hoặc yêu cầu", noMissing: "Không thiếu giấy tờ.", docs: (n) => `${n} giấy tờ`, lock: "Tên nhân viên chỉ dành cho nhân sự được phép.", sent: "nộp ngày", expired: "đã hết hạn ngày", expires: "hết hạn ngày", by: "chuẩn bị trước", days: (n) => `${n} ngày`, none: "Chưa bắt đầu: chưa có yêu cầu.", more: (n) => `và ${n} mục nữa`, open: "Mở",
    all: "Công việc với Bộ", reqs: (n) => `${n} yêu cầu`, sum: (a, b, c) => `Cần làm tuần này: ${a} · thiếu giấy tờ: ${b} · hết hạn trong 90 ngày: ${c} (mọi hệ thống)`,
    hub: "Trung tâm tuân thủ nhân sự (dữ liệu mẫu)", dl: (a, b) => `Thời hạn: ${a} quá hạn · ${b} đến hạn trong 30 ngày`, ex: (a, b) => `Giấy tờ hết hạn: ${a} đã hết hạn · ${b} trong 90 ngày`, ago: (n) => `đã hết hạn ${n} ngày`, proto: "Bản thử: ngày mẫu, không phải thời hạn chính thức.", nothing: "không có" },
  tl: { retry: "Hindi na-load ang mga gawain sa Ministry. Pakitanong ulit mamaya.", hidden: "isang empleyado (pangalan para sa HR lang)", end: "Sample data. Walang ipinapadala sa Ministry mula rito.", week: "Mga gawain sa Ministry ngayong linggo", noWeek: "Walang gagawin ngayong linggo.", late: (n) => `${n} araw nang lampas`, today: "ngayon", left: (n) => `${n} araw na lang`,
    missing: "Kulang na dokumento", company: "Kompanya o request", noMissing: "Walang kulang na dokumento.", docs: (n) => `${n} dokumento`, lock: "Ang pangalan ng empleyado ay para sa awtorisadong HR lang.", sent: "isinumite noong", expired: "nag-expire noong", expires: "mag-e-expire sa", by: "ihanda bago ang", days: (n) => `${n} araw`, none: "Hindi pa nasimulan: wala pang request.", more: (n) => `at ${n} pa`, open: "Buksan",
    all: "Mga Gawain sa Ministry", reqs: (n) => `${n} request`, sum: (a, b, c) => `Gagawin ngayong linggo: ${a} · kulang na dokumento: ${b} · mag-e-expire sa loob ng 90 araw: ${c} (lahat ng system)`,
    hub: "HR Compliance Hub (sample data)", dl: (a, b) => `Mga deadline: ${a} lampas na · ${b} sa loob ng 30 araw`, ex: (a, b) => `Pag-expire ng dokumento: ${a} expired na · ${b} sa loob ng 90 araw`, ago: (n) => `${n} araw nang expired`, proto: "Prototype: sample na petsa, hindi opisyal na deadline.", nothing: "wala" },
  ms: { retry: "Tugas kementerian belum dapat dimuatkan. Sila tanya lagi sebentar nanti.", hidden: "seorang pekerja (nama untuk HR sahaja)", end: "Data contoh. Tiada apa-apa dihantar kepada kementerian dari sini.", week: "Tugas kementerian minggu ini", noWeek: "Tiada tugas minggu ini.", late: (n) => `lewat ${n} hari`, today: "hari ini", left: (n) => `tinggal ${n} hari`,
    missing: "Dokumen yang belum ada", company: "Syarikat atau permohonan", noMissing: "Semua dokumen lengkap.", docs: (n) => `${n} dokumen`, lock: "Nama pekerja untuk HR yang dibenarkan sahaja.", sent: "dihantar pada", expired: "tamat pada", expires: "tamat tempoh pada", by: "sediakan sebelum", days: (n) => `${n} hari`, none: "Belum mula: belum ada permohonan.", more: (n) => `dan ${n} lagi`, open: "Buka",
    all: "Tugas Kementerian", reqs: (n) => `${n} permohonan`, sum: (a, b, c) => `Perlu dibuat minggu ini: ${a} · dokumen belum ada: ${b} · tamat dalam 90 hari: ${c} (semua sistem)`,
    hub: "Hab Pematuhan HR (data contoh)", dl: (a, b) => `Tarikh akhir: ${a} lewat · ${b} dalam 30 hari`, ex: (a, b) => `Dokumen tamat tempoh: ${a} sudah tamat · ${b} dalam 90 hari`, ago: (n) => `tamat ${n} hari lalu`, proto: "Prototaip: tarikh contoh, bukan tarikh akhir rasmi.", nothing: "tiada" },
};
const MON3 = { tl: "Ene Peb Mar Abr May Hun Hul Ago Set Okt Nob Dis".split(" "), ms: "Jan Feb Mac Apr Mei Jun Jul Ogos Sep Okt Nov Dis".split(" ") };
const KM_MON = "មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ".split(" ");
/** 2026-12-08 as the reader writes it. */
function dayIn(d, lang) {
  if (!d || lang === "en") return dShort(d);
  const [y, m, n] = String(d).slice(0, 10).split("-").map(Number);
  if (lang === "km") return `${n} ${KM_MON[m - 1]} ${y}`;
  if (lang === "zh") return `${y}年${m}月${n}日`;
  if (lang === "vi") return `${String(n).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
  return `${n} ${MON3[lang][m - 1]} ${y}`;
}
/** The six-language wording for one question: { lang, L, end, cut(), link() }. ctxLang = the PA's language switch for an English question. */
export function hubWords(raw, ctxLang) {
  const lang = answerLang(raw, ctxLang), L = T[lang];
  const cut = (xs, n) => xs.slice(0, n).join("\n") + (xs.length > n ? `\n• … ${L.more(xs.length - n)}` : "");
  return { lang, L, day: (d) => dayIn(d, lang), end: `\n\n(${L.end})`, cut, link: (path, label) => openLink(path, tr(lang, label)).replace("[Open →", `[${L.open} →`) };
}

export async function ministrySkill(raw, kind, ctxLang) {
  const { lang, L, day, end, cut, link: openIn } = hubWords(raw, ctxLang), nm = (x) => (lang === "km" ? x.km : tr(lang, x.en)), stat = (s) => tr(lang, s), final = true;
  const j = await roleGet("/api/ministry-tasks");
  const link = openIn("/hr-compliance-hub?ministry=home", "Ministry Tasks"), fn = "Ministry Tasks";
  if (!j?.ok) return { text: L.retry, fn, link, final };
  const t = String(raw).toLowerCase(), hr = j.role === "hr";
  const task = (k) => j.menu.tasks.find((x) => x.key === k), rec = (id) => j.records.find((x) => x.id === id);
  const name = (no) => (hr ? j.people.find((p) => p.no === no)?.name_en || no : L.hidden);
  const label = (r, k) => `${nm(task(k))}${r?.label ? ` (${tr(lang, r.label)})` : ""} · ${task(k).system}`;
  if (kind === "week") {
    const xs = j.home.todo;
    return { fn, link, final, text: `📋 ${L.week}: ${xs.length}\n\n${xs.length ? cut(xs.map((x) => `• ${label(rec(x.record), x.task)} · ${day(x.due_on)} · ${x.days < 0 ? L.late(-x.days) : x.days === 0 ? L.today : L.left(x.days)}`), 10) : `• ${L.noWeek}`}${end}` };
  }
  if (kind === "missing") {
    const xs = j.home.missing, by = {};
    xs.forEach((x) => { const k = x.employee ? name(x.employee) : L.company; (by[k] = by[k] || []).push(`${nm(j.menu.docs[x.doc])} (${nm(task(x.task))})`); });
    return { fn, link, final, text: `📄 ${L.missing}: ${xs.length}\n\n${xs.length ? cut(Object.entries(by).map(([k, v]) => `• ${k}: ${hr ? [...new Set(v)].join("; ") : L.docs(v.length)}`), 12) : `• ${L.noMissing}`}${hr ? "" : `\n\n🔒 ${L.lock}`}${end}` };
  }
  if (kind === "status") {
    const x = findTask(t, j.menu.tasks) || j.menu.tasks.find((y) => lang !== "en" && t.includes(nm(y).toLowerCase()));
    if (x) {
      const rs = j.records.filter((r) => r.task === x.key).sort((a, b) => String(b.due_on || b.start_on || b.submitted_on || "").localeCompare(String(a.due_on || a.start_on || a.submitted_on || "")));
      return { fn, link, final, text: `🏛️ ${nm(x)} · ${x.system}\n\n${rs.length ? cut(rs.map((r) => `• ${r.label ? tr(lang, r.label) : nm(x)}: **${stat(r.status)}**${r.submitted_on ? ` · ${L.sent} ${day(r.submitted_on)}` : ""}${r.expiry_on ? ` · ${r.expiry_on < j.today ? L.expired : L.expires} ${day(r.expiry_on)}` : ""}${r.due_on && ["Not started", "Preparing", "Rejected"].includes(r.status) ? ` · ${L.by} ${day(r.due_on)} (${L.days(daysBetween(j.today, r.due_on))})` : ""}`), 6) : `• ${L.none}`}${end}` };
    }
  }
  const sys = (t.match(/lacms|fwcms|sicms/) || [""])[0].toUpperCase();
  if ((sys && !j.menu.live.includes(sys)) || (kind === "status" && !sys && !RE.whole.test(t))) return null; // another HR PA skill knows this one
  const rs = j.records.filter((r) => !sys || r.system === sys), n = {};
  rs.forEach((r) => { n[r.status] = (n[r.status] || 0) + 1; });
  return { fn, link, final, text: `🏛️ ${L.all}${sys ? ` · ${sys}` : ""}: ${L.reqs(rs.length)}\n\n${j.menu.statuses.filter((s) => n[s]).map((s) => `• ${stat(s)}: ${n[s]}`).join("\n")}\n\n${L.sum(j.home.todo.length, j.home.missing.length, j.home.expiring.length)}${end}` };
}
