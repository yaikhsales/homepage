/* HR PA → Ministry Tasks (HR Compliance Hub). Answers "what is due this week?", "who is missing documents?" and "status of the … request"
 * from /api/ministry-tasks, the same data and the same counts as the page. Same role rule: when the page is set to "Other staff", or the
 * person asks as a worker, no employee name is requested or shown. Never states a fee, date or rule from the model. */
import { daysBetween, dShort, list, openLink } from "../pa-skill-kit";
import { ministryRole, roleHeaders } from "../../yhr/ministry-tasks";

export const roleGet = (url) => fetch(url, { headers: roleHeaders(ministryRole()), cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

const RE = {
  missing: /missing (documents?|files?|papers?)|(documents?|files?|papers?) (are |is )?(still )?missing|ខ្វះឯកសារ|ឯកសារខ្វះ|缺(少)?.{0,4}(文件|资料|证件)|thiếu.{0,8}(giấy tờ|hồ sơ|tài liệu)|kulang.{0,12}(dokumento|papeles)|dokumen.{0,12}(hilang|kurang|belum)/,
  week: /due (in )?this week|to do this week|this week'?s? tasks|tasks? (for )?this week|(កំណត់|ត្រូវធ្វើ).{0,14}សប្ដាហ៍នេះ|សប្តាហ៍នេះ.{0,14}(កំណត់|ត្រូវធ្វើ)|(本周|这周|这个星期).{0,8}(到期|要做|待办|截止)|(đến hạn|phải làm|cần làm).{0,10}tuần này|tuần này.{0,12}(đến hạn|phải làm|cần làm)|(due|gagawin|dapat gawin).{0,14}ngayong linggo|(perlu dibuat|tamat|tarikh akhir).{0,12}minggu ini/,
  status: /status|approved yet|submitted yet|ស្ថានភាព|状态|进度|trạng thái|tình trạng|katayuan/,
  whole: /ministry tasks?|កិច្ចការ.{0,8}ក្រសួង|部委任务/,
};
const OTHER = /evaluat|probation review|payment|salary|payroll bill|contract|invoice|order|shipment|gate pass|leave/;
const STOP = new Set("the of a an for and or to in on is what how my our request requests task tasks status ministry update company worker workers new with that".split(" "));
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u1780-\u17ff\u4e00-\u9fff ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
const ALIAS = [[/\bot\b|ម៉ោងបន្ថែម|加班|tăng ca|kerja lebih masa/, "lacms-ot"], [/day off|sunday/, "lacms-dayoff"], [/holiday/, "lacms-holiday"], [/shop steward|ប្រតិភូ/, "lacms-steward"], [/internal (work )?(rules?|regulation)|បទបញ្ជាផ្ទៃក្នុង/, "lacms-rules"], [/labou?r book|worker card|សៀវភៅការងារ/, "lacms-labour-book"], [/health (check|cert)|medical|កាយសម្បទា/, "lacms-health"], [/payroll data/, "lacms-payroll-data"],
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
  const named = /ministry|lacms|fwcms|sicms|ក្រសួង|部委/.test(t);
  if (RE.missing.test(t) && !/onboard|recruit|candidate|supplier|audit/.test(t)) return "missing";
  if (RE.week.test(t) && (here || named || !OTHER.test(t))) return "week";
  if (RE.status.test(t) && (here || named || ALIAS.some(([re]) => re.test(t)) ) && !OTHER.test(t)) return "status";
  if (RE.whole.test(t)) return "all";
  return null;
}

/* A Khmer question gets a Khmer answer: the names come from the menu, the sentences from here. */
const KM_ST = { "Not started": "មិនទាន់ចាប់ផ្ដើម", Preparing: "កំពុងរៀបចំ", Submitted: "បានដាក់", Approved: "បានអនុម័ត", Rejected: "ត្រូវបានបដិសេធ", Expired: "ផុតសុពលភាព" };
const T = {
  en: { retry: "The ministry tasks did not load just now. Please ask again in a moment.", hidden: "an employee (name for HR only)", end: "\n\n(Sample data. Nothing is sent to the ministry from here.)", week: "Ministry tasks to do this week", noWeek: "Nothing to do this week.", late: (n) => `${n} days overdue`, today: "today", left: (n) => `${n} days left`,
    missing: "Missing documents", company: "Company or request", noMissing: "No missing documents.", docs: (n) => `${n} documents`, lock: "Employee names are for authorised HR only.", sent: "submitted", expired: "expired", expires: "expires", by: "prepare by", days: (n) => `${n} days`, none: "Not started: no request yet.",
    all: "Ministry Tasks", reqs: (n) => `${n} requests`, sum: (a, b, c) => `To do this week: ${a} · missing documents: ${b} · expiring in 90 days: ${c} (all systems)` },
  km: { retry: "កិច្ចការក្រសួងមិនទាន់ផ្ទុកបានទេ។ សូមសួរម្ដងទៀតបន្តិចក្រោយ។", hidden: "បុគ្គលិកម្នាក់ (ឈ្មោះសម្រាប់ HR ប៉ុណ្ណោះ)", end: "\n\n(ទិន្នន័យគំរូ។ គ្មានអ្វីត្រូវបានផ្ញើទៅក្រសួងពីទីនេះទេ។)", week: "កិច្ចការក្រសួងត្រូវធ្វើសប្ដាហ៍នេះ", noWeek: "គ្មានអ្វីត្រូវធ្វើសប្ដាហ៍នេះទេ។", late: (n) => `ហួសកំណត់ ${n} ថ្ងៃ`, today: "ថ្ងៃនេះ", left: (n) => `នៅសល់ ${n} ថ្ងៃ`,
    missing: "ឯកសារខ្វះ", company: "ក្រុមហ៊ុន ឬសំណើ", noMissing: "គ្មានឯកសារខ្វះទេ។", docs: (n) => `ឯកសារ ${n}`, lock: "ឈ្មោះបុគ្គលិកសម្រាប់ HR ដែលមានសិទ្ធិប៉ុណ្ណោះ។", sent: "បានដាក់ថ្ងៃ", expired: "ផុតសុពលភាពថ្ងៃ", expires: "ផុតកំណត់ថ្ងៃ", by: "រៀបចំត្រឹម", days: (n) => `${n} ថ្ងៃ`, none: "មិនទាន់ចាប់ផ្ដើម៖ មិនទាន់មានសំណើទេ។",
    all: "កិច្ចការជាមួយក្រសួង", reqs: (n) => `សំណើ ${n}`, sum: (a, b, c) => `ត្រូវធ្វើសប្ដាហ៍នេះ៖ ${a} · ឯកសារខ្វះ៖ ${b} · ផុតកំណត់ក្នុង ៩០ ថ្ងៃ៖ ${c} (គ្រប់ប្រព័ន្ធ)` },
};

export async function ministrySkill(raw, kind) {
  const km = /[\u1780-\u17ff]/.test(String(raw)), L = km ? T.km : T.en, nm = (x) => (km ? x.km : x.en), stat = (s) => (km ? KM_ST[s] || s : s);
  const j = await roleGet("/api/ministry-tasks");
  const link = openLink("/hr-compliance-hub?ministry=home", "Ministry Tasks"), fn = "Ministry Tasks";
  if (!j?.ok) return { text: L.retry, fn, link };
  const t = String(raw).toLowerCase(), hr = j.role === "hr";
  const task = (k) => j.menu.tasks.find((x) => x.key === k), rec = (id) => j.records.find((x) => x.id === id);
  const name = (no) => (hr ? j.people.find((p) => p.no === no)?.name_en || no : L.hidden);
  const label = (r, k) => `${nm(task(k))}${r?.label ? ` (${r.label})` : ""} · ${task(k).system}`;
  const end = L.end;
  if (kind === "week") {
    const xs = j.home.todo;
    return { fn, link, text: `📋 ${L.week}: ${xs.length}\n\n${xs.length ? list(xs.map((x) => `• ${label(rec(x.record), x.task)} · ${dShort(x.due_on)} · ${x.days < 0 ? L.late(-x.days) : x.days === 0 ? L.today : L.left(x.days)}`), 10) : `• ${L.noWeek}`}${end}` };
  }
  if (kind === "missing") {
    const xs = j.home.missing, by = {};
    xs.forEach((x) => { const k = x.employee ? name(x.employee) : L.company; (by[k] = by[k] || []).push(`${nm(j.menu.docs[x.doc])} (${nm(task(x.task))})`); });
    return { fn, link, text: `📄 ${L.missing}: ${xs.length}\n\n${xs.length ? list(Object.entries(by).map(([k, v]) => `• ${k}: ${hr ? [...new Set(v)].join("; ") : L.docs(v.length)}`), 12) : `• ${L.noMissing}`}${hr ? "" : `\n\n🔒 ${L.lock}`}${end}` };
  }
  if (kind === "status") {
    const x = findTask(t, j.menu.tasks);
    if (x) {
      const rs = j.records.filter((r) => r.task === x.key).sort((a, b) => String(b.due_on || b.start_on || b.submitted_on || "").localeCompare(String(a.due_on || a.start_on || a.submitted_on || "")));
      return { fn, link, text: `🏛️ ${nm(x)} · ${x.system}\n\n${rs.length ? list(rs.map((r) => `• ${r.label || nm(x)}: **${stat(r.status)}**${r.submitted_on ? ` · ${L.sent} ${dShort(r.submitted_on)}` : ""}${r.expiry_on ? ` · ${r.expiry_on < j.today ? L.expired : L.expires} ${dShort(r.expiry_on)}` : ""}${r.due_on && ["Not started", "Preparing", "Rejected"].includes(r.status) ? ` · ${L.by} ${dShort(r.due_on)} (${L.days(daysBetween(j.today, r.due_on))})` : ""}`), 6) : `• ${L.none}`}${end}` };
    }
  }
  const sys = (t.match(/lacms|fwcms|sicms/) || [""])[0].toUpperCase();
  if ((sys && !j.menu.live.includes(sys)) || (kind === "status" && !sys && !RE.whole.test(t))) return null; // another HR PA skill knows this one
  const rs = j.records.filter((r) => !sys || r.system === sys), n = {};
  rs.forEach((r) => { n[r.status] = (n[r.status] || 0) + 1; });
  return { fn, link, text: `🏛️ ${L.all}${sys ? ` · ${sys}` : ""}: ${L.reqs(rs.length)}\n\n${j.menu.statuses.filter((s) => n[s]).map((s) => `• ${stat(s)}: ${n[s]}`).join("\n")}\n\n${L.sum(j.home.todo.length, j.home.missing.length, j.home.expiring.length)}${end}` };
}
