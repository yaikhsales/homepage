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
  [/quota|កូតា|配额|hạn ngạch|kuota/, "fwcms-quota"], [/self.?declaration|ស្វ័យប្រកាស/, "sicms-declare"]];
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

export async function ministrySkill(raw, kind) {
  const j = await roleGet("/api/ministry-tasks");
  const link = openLink("/hr-compliance-hub?ministry=home", "Ministry Tasks"), fn = "Ministry Tasks";
  if (!j?.ok) return { text: "The ministry tasks did not load just now. Please ask again in a moment.", fn, link };
  const t = String(raw).toLowerCase(), hr = j.role === "hr";
  const task = (k) => j.menu.tasks.find((x) => x.key === k), rec = (id) => j.records.find((x) => x.id === id);
  const name = (no) => (hr ? j.people.find((p) => p.no === no)?.name_en || no : "an employee (name for HR only)");
  const label = (r, k) => `${task(k).en}${r?.label ? ` (${r.label})` : ""} · ${task(k).system}`;
  const end = "\n\n(Sample data. Nothing is sent to the ministry from here.)";
  if (kind === "week") {
    const xs = j.home.todo;
    return { fn, link, text: `📋 Ministry tasks to do this week: ${xs.length}\n\n${xs.length ? list(xs.map((x) => `• ${label(rec(x.record), x.task)} · ${dShort(x.due_on)} · ${x.days < 0 ? `${-x.days} days overdue` : x.days === 0 ? "today" : `${x.days} days left`}`), 10) : "• Nothing to do this week."}${end}` };
  }
  if (kind === "missing") {
    const xs = j.home.missing, by = {};
    xs.forEach((x) => { const k = x.employee ? name(x.employee) : "Company or request"; (by[k] = by[k] || []).push(`${j.menu.docs[x.doc].en} (${task(x.task).en})`); });
    return { fn, link, text: `📄 Missing documents: ${xs.length}\n\n${xs.length ? list(Object.entries(by).map(([k, v]) => `• ${k}: ${hr ? [...new Set(v)].join("; ") : `${v.length} documents`}`), 12) : "• No missing documents."}${hr ? "" : "\n\n🔒 Employee names are for authorised HR only."}${end}` };
  }
  if (kind === "status") {
    const x = findTask(t, j.menu.tasks);
    if (x) {
      const rs = j.records.filter((r) => r.task === x.key).sort((a, b) => String(b.due_on || b.start_on || b.submitted_on || "").localeCompare(String(a.due_on || a.start_on || a.submitted_on || "")));
      return { fn, link, text: `🏛️ ${x.en} · ${x.system}\n\n${rs.length ? list(rs.map((r) => `• ${r.label || x.en}: **${r.status}**${r.submitted_on ? ` · submitted ${dShort(r.submitted_on)}` : ""}${r.expiry_on ? ` · ${r.expiry_on < j.today ? "expired" : "expires"} ${dShort(r.expiry_on)}` : ""}${r.due_on && ["Not started", "Preparing", "Rejected"].includes(r.status) ? ` · prepare by ${dShort(r.due_on)} (${daysBetween(j.today, r.due_on)} days)` : ""}`), 6) : "• Not started: no request yet."}${end}` };
    }
  }
  const sys = (t.match(/lacms|fwcms|sicms/) || [""])[0].toUpperCase();
  if ((sys && !j.menu.live.includes(sys)) || (kind === "status" && !sys && !RE.whole.test(t))) return null; // another HR PA skill knows this one
  const rs = j.records.filter((r) => !sys || r.system === sys), n = {};
  rs.forEach((r) => { n[r.status] = (n[r.status] || 0) + 1; });
  return { fn, link, text: `🏛️ Ministry Tasks${sys ? ` · ${sys}` : ""}: ${rs.length} requests\n\n${j.menu.statuses.filter((s) => n[s]).map((s) => `• ${s}: ${n[s]}`).join("\n")}\n\nTo do this week: ${j.home.todo.length} · missing documents: ${j.home.missing.length} · expiring in 90 days: ${j.home.expiring.length} (all systems)${end}` };
}
