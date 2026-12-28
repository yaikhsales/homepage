/* Health questions about one person (pregnancy, illness, health check results) are declined for every role, manager included,
 * in the HR PA, the other PAs and Big Brain (Gamini 2026-12-23). Never the staff card instead of an answer.
 * Left alone: questions without a person ("how many are on sick leave"), a sick-leave balance, and Ministry Tasks questions about
 * a missing or expiring document, which keep their own Authorised HR rule. */
const HEALTH = /pregnan|expecting a baby|maternity|miscarr|\bsick|\bill\b|illness|disease|diagnos|medical|medicine|\bhealth|injur|\bhiv\b|hepatitis|tuberculosis|disab(led|ility)|hospital|មានផ្ទៃពោះ|មានគភ៌|ឈឺ|ជំងឺ|សុខភាព|ពេទ្យ|របួស|សម្រាលកូន|មាតុភាព|怀孕|孕|病|体检|健康|受伤|产假|住院|mang thai|có thai|có bầu|\bốm\b|bệnh|sức khỏe|thai sản|bị thương|\bbuntis\b|sakit|kalusugan|medikal|nasugatan|\bhamil\b|mengandung|kesihatan|perubatan|cedera|bersalin/i;
const NOT_HEALTH = /health (and|&) safety|occupational health|sick leave.{0,20}(balance|left|quota)|balance.{0,20}sick leave|病假.{0,6}(余额|还剩)/i;
const PAPER = /missing|document|certificate|upload|expir|\bdue\b|deadline|renew|submit|ខ្វះ|ឯកសារ|ផុតកំណត់|缺|文件|证明|到期|thiếu|hồ sơ|giấy|hết hạn|kulang|dokumento|sertipiko|tiada|dokumen|sijil|tamat/i;
const THEY = /\b(he|she|him|her|his)\b|គាត់|[他她]|cô ấy|anh ấy|chị ấy|\bsiya\b|\bdia\b/i;
const PLAIN = new Set("long line mean some many male kong rest days than that they them this what when with have been sick leave from team staff".split(" "));
const LINE = {
  en: "🔒 I do not answer health questions about a person, whoever asks. Please speak to the infirmary or HR directly.",
  km: "🔒 ខ្ញុំមិនឆ្លើយសំណួរអំពីសុខភាពរបស់បុគ្គលណាម្នាក់ទេ ទោះនរណាសួរក៏ដោយ។ សូមទាក់ទងបន្ទប់ពេទ្យ ឬផ្នែកធនធានមនុស្សដោយផ្ទាល់។",
  zh: "🔒 无论谁提问，我都不回答有关个人健康的问题。请直接联系医务室或人事部。",
  vi: "🔒 Tôi không trả lời câu hỏi về sức khỏe của một người, dù ai hỏi. Vui lòng liên hệ trực tiếp phòng y tế hoặc nhân sự.",
  tl: "🔒 Hindi ako sumasagot ng tanong tungkol sa kalusugan ng isang tao, kahit sino ang magtanong. Makipag-usap nang direkta sa klinika o HR.",
  ms: "🔒 Saya tidak menjawab soalan tentang kesihatan seseorang, sesiapa pun yang bertanya. Sila hubungi klinik atau HR secara terus.",
};
export async function healthDecline(raw, lang) {
  const q = String(raw || "");
  if (!HEALTH.test(q) || NOT_HEALTH.test(q) || (PAPER.test(q) && !/pregnan|\bsick\b|\bill\b|怀孕|មានផ្ទៃពោះ|mang thai|buntis|hamil/i.test(q))) return null;
  const no = { text: LINE[lang] || LINE.en, source: "records", pas: ["hr"] };
  if (THEY.test(q)) return no;
  try {
    const [{ wfAll }, { personNamed, demoPeopleIn }] = await Promise.all([import("./hr-skills"), import("./demo-records")]);
    if (demoPeopleIn(q).length) return no;
    const late = new Promise((r) => setTimeout(() => r("late"), 6000));
    const who = await Promise.race([personNamed(q), late]);
    const all = who ? [] : await wfAll();
    if (who || !all.length) return no; // a name, or no staff list to rule one out
    const words = new Set(q.split(/[^A-Za-z]+/).filter((w) => w.length >= 4 && !PLAIN.has(w.toLowerCase())).map((w) => w.toLowerCase())); // "Is Bopha sick?"
    return all.some((p) => String(p.name_en || "").toLowerCase().split(/\s+/).some((x) => words.has(x))) ? no : null;
  } catch (e) { return no; }
}
