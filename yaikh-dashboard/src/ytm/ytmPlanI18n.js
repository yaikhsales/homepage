// YTM machine plan — the YTM PA's planning chat in six languages (our own templates, no outside AI).
// {slots} take figures, dates and machine codes as the plan computes them; numbers are never reworded.
import { SUB } from "./ytmSeed";
import { shortName, typeCode } from "./ytmPlan";

const D = {
  en: {
    hello: "{n} machine type(s) are not fully covered inside the factory: {list}. Pick one, or type your decision.",
    allCovered: "Every machine type is covered inside the factory — nothing to decide. The weekly plan is ready.",
    ex1: "{type}: needed {next} by {d1}{then} — {total} in all.",
    then: ", then {n} more by {d}",
    ex2: "Inside the factory: {wh} in the warehouse, {ch} freed by style changeovers, {idle} idle on other lines (borrow).",
    ex3: "Still short: {gap}. Rent ≈ ${rm} a month each (one style run ≈ ${run}); buy ${buy} each — buying pays for itself after about {pb} months of rent.",
    ex4: "YAI suggests: internal {i} + borrow {b} + rent {r} + buy {y}.",
    ex5: "Tell me your decision, e.g. “take {i} internal, rent {gap}”.",
    covered: "{type} is covered inside the factory: internal {i} + borrow {b}. Nothing to decide.",
    saved: "Saved — {type}: internal {i}, borrow {b}, rent {r}, buy {y}. The weekly plan is updated.",
    left: "{n} still to decide for {type}.",
    capInt: "Only {n} can come from inside the factory, so I used {n}.",
    capAll: "{type} needs {n} machines in all, so I used {n}.",
    askType: "Which machine type? Not covered yet: {list}.",
    noNums: "I didn't catch the numbers. Say e.g. “take {i} internal, rent {gap}”, or tap a button.",
    undone: "Undone — the decision for {type} is removed.",
    noUndo: "Nothing to undo.",
    reset: "Demo reset — every decision, the plan and the requests raised from it are removed.",
    generated: "Raised {list} — see Purchase. The plan shows them as on order.",
    noGen: "Nothing to raise yet — decide rent or buy for a machine type first.",
    allDone: "Every machine type is decided. Tap “Generate purchase request” to raise the PRs.",
    accept: "Accept YAI", rentAll: "Rent all {n}", buyAll: "Buy all {n}", nextGap: "Next gap", undo: "Undo",
    ph: "Tell YTM PA your decision, e.g. take 10 internal, rent 2", send: "Send", thinking: "YTM PA is checking…",
  },
  km: {
    hello: "ប្រភេទម៉ាស៊ីន {n} មិនទាន់គ្រប់គ្រាន់ក្នុងរោងចក្រ៖ {list}។ សូមជ្រើសមួយ ឬវាយការសម្រេចចិត្តរបស់អ្នក។",
    allCovered: "ប្រភេទម៉ាស៊ីនទាំងអស់មានគ្រប់ក្នុងរោងចក្រ — គ្មានអ្វីត្រូវសម្រេច។ ផែនការប្រចាំសប្តាហ៍រួចរាល់។",
    ex1: "{type}៖ ត្រូវការ {next} ត្រឹម {d1}{then} — សរុប {total}។",
    then: " បន្ទាប់មក {n} ទៀតត្រឹម {d}",
    ex2: "ក្នុងរោងចក្រ៖ {wh} នៅឃ្លាំង, {ch} ទំនេរពីការប្តូរម៉ូដ, {idle} ទំនេរនៅខ្សែផ្សេង (ខ្ចី)។",
    ex3: "នៅខ្វះ៖ {gap}។ ជួល ≈ ${rm} ក្នុងមួយខែ/គ្រឿង (ម៉ូដមួយ ≈ ${run}); ទិញ ${buy}/គ្រឿង — ការទិញស្មើនឹងថ្លៃជួលប្រហែល {pb} ខែ។",
    ex4: "YAI ណែនាំ៖ ផ្ទៃក្នុង {i} + ខ្ចី {b} + ជួល {r} + ទិញ {y}។",
    ex5: "សូមប្រាប់ការសម្រេចចិត្ត ឧ. «យកផ្ទៃក្នុង {i} ជួល {gap}»។",
    covered: "{type} មានគ្រប់ក្នុងរោងចក្រ៖ ផ្ទៃក្នុង {i} + ខ្ចី {b}។ គ្មានអ្វីត្រូវសម្រេច។",
    saved: "បានរក្សាទុក — {type}៖ ផ្ទៃក្នុង {i}, ខ្ចី {b}, ជួល {r}, ទិញ {y}។ ផែនការប្រចាំសប្តាហ៍បានធ្វើបច្ចុប្បន្នភាព។",
    left: "{type} នៅសល់ {n} ត្រូវសម្រេច។",
    capInt: "អាចយកពីក្នុងរោងចក្របានតែ {n} ដូច្នេះខ្ញុំប្រើ {n}។",
    capAll: "{type} ត្រូវការសរុប {n} គ្រឿង ដូច្នេះខ្ញុំប្រើ {n}។",
    askType: "ប្រភេទម៉ាស៊ីនណា? មិនទាន់គ្រប់៖ {list}។",
    noNums: "ខ្ញុំមិនយល់ចំនួន។ សូមនិយាយ ឧ. «យកផ្ទៃក្នុង {i} ជួល {gap}» ឬចុចប៊ូតុង។",
    undone: "បានមិនធ្វើវិញ — ការសម្រេចសម្រាប់ {type} ត្រូវបានលុប។",
    noUndo: "គ្មានអ្វីត្រូវមិនធ្វើវិញ។",
    reset: "កំណត់សាកល្បងឡើងវិញ — ការសម្រេច ផែនការ និងសំណើដែលបានបង្កើតត្រូវបានលុប។",
    generated: "បានបង្កើត {list} — មើលការទិញ។ ផែនការបង្ហាញថាកំពុងបញ្ជាទិញ។",
    noGen: "មិនទាន់មានអ្វីត្រូវបង្កើត — សូមសម្រេចជួល ឬទិញជាមុនសិន។",
    allDone: "ប្រភេទម៉ាស៊ីនទាំងអស់បានសម្រេច។ ចុច «បង្កើតសំណើទិញ» ដើម្បីបង្កើត PR។",
    accept: "យល់ព្រមតាម YAI", rentAll: "ជួលទាំងអស់ {n}", buyAll: "ទិញទាំងអស់ {n}", nextGap: "ខ្វះបន្ទាប់", undo: "មិនធ្វើវិញ",
    ph: "ប្រាប់ YTM PA ពីការសម្រេច ឧ. យកផ្ទៃក្នុង 10 ជួល 2", send: "ផ្ញើ", thinking: "YTM PA កំពុងពិនិត្យ…",
  },
  zh: {
    hello: "{n} 种机型在厂内无法完全满足：{list}。请选一种，或直接输入您的决定。",
    allCovered: "所有机型都可在厂内满足 — 无需决定。每周计划已就绪。",
    ex1: "{type}：{d1} 前需要 {next} 台{then} — 共 {total} 台。",
    then: "，之后 {d} 前再要 {n} 台",
    ex2: "厂内可用：仓库 {wh} 台，换款释放 {ch} 台，其他产线闲置 {idle} 台（借用）。",
    ex3: "仍缺：{gap} 台。租用约 ${rm}/台/月（一个款式周期约 ${run}）；购买 ${buy}/台 — 约 {pb} 个月的租金就等于买价。",
    ex4: "YAI 建议：内部 {i} + 借用 {b} + 租用 {r} + 购买 {y}。",
    ex5: "请告诉我您的决定，例如“内部 {i}，租 {gap}”。",
    covered: "{type} 厂内即可满足：内部 {i} + 借用 {b}。无需决定。",
    saved: "已保存 — {type}：内部 {i}，借用 {b}，租用 {r}，购买 {y}。每周计划已更新。",
    left: "{type} 还有 {n} 台待决定。",
    capInt: "厂内最多只能提供 {n} 台，已按 {n} 台计。",
    capAll: "{type} 一共只需 {n} 台，已按 {n} 台计。",
    askType: "哪种机型？尚未满足：{list}。",
    noNums: "没有识别到数量。请说例如“内部 {i}，租 {gap}”，或点按钮。",
    undone: "已撤销 — {type} 的决定已删除。",
    noUndo: "没有可撤销的内容。",
    reset: "演示已重置 — 所有决定、计划及由此提交的申请均已删除。",
    generated: "已提交 {list} — 见采购。计划中显示为已下单。",
    noGen: "暂无可提交内容 — 请先决定租用或购买。",
    allDone: "所有机型已决定。点击“生成采购申请”提交请购单。",
    accept: "采纳 YAI 建议", rentAll: "全部租用 {n}", buyAll: "全部购买 {n}", nextGap: "下一个缺口", undo: "撤销",
    ph: "告诉 YTM PA 您的决定，例如：内部 10，租 2", send: "发送", thinking: "YTM PA 正在核对…",
  },
  vi: {
    hello: "{n} loại máy chưa đủ trong nhà máy: {list}. Chọn một loại, hoặc nhập quyết định của bạn.",
    allCovered: "Mọi loại máy đều đủ trong nhà máy — không cần quyết định. Kế hoạch theo tuần đã sẵn sàng.",
    ex1: "{type}: cần {next} trước {d1}{then} — tổng {total}.",
    then: ", sau đó thêm {n} trước {d}",
    ex2: "Trong nhà máy: {wh} trong kho, {ch} có từ chuyển mã, {idle} đang rảnh ở chuyền khác (mượn).",
    ex3: "Còn thiếu: {gap}. Thuê ≈ ${rm}/tháng/máy (một mã hàng ≈ ${run}); mua ${buy}/máy — tiền thuê khoảng {pb} tháng bằng giá mua.",
    ex4: "YAI đề xuất: nội bộ {i} + mượn {b} + thuê {r} + mua {y}.",
    ex5: "Hãy cho tôi quyết định, ví dụ “lấy {i} nội bộ, thuê {gap}”.",
    covered: "{type} đủ trong nhà máy: nội bộ {i} + mượn {b}. Không cần quyết định.",
    saved: "Đã lưu — {type}: nội bộ {i}, mượn {b}, thuê {r}, mua {y}. Kế hoạch theo tuần đã cập nhật.",
    left: "Còn {n} cần quyết định cho {type}.",
    capInt: "Chỉ có {n} máy từ trong nhà máy, nên tôi dùng {n}.",
    capAll: "{type} cần tổng cộng {n} máy, nên tôi dùng {n}.",
    askType: "Loại máy nào? Chưa đủ: {list}.",
    noNums: "Tôi chưa hiểu số lượng. Hãy nói ví dụ “lấy {i} nội bộ, thuê {gap}”, hoặc bấm nút.",
    undone: "Đã hoàn tác — quyết định cho {type} đã bị xóa.",
    noUndo: "Không có gì để hoàn tác.",
    reset: "Đã đặt lại demo — mọi quyết định, kế hoạch và yêu cầu đã tạo đều bị xóa.",
    generated: "Đã tạo {list} — xem Mua hàng. Kế hoạch hiển thị là đang đặt.",
    noGen: "Chưa có gì để tạo — hãy quyết định thuê hoặc mua trước.",
    allDone: "Mọi loại máy đã được quyết định. Bấm “Tạo đề nghị mua” để tạo PR.",
    accept: "Đồng ý YAI", rentAll: "Thuê hết {n}", buyAll: "Mua hết {n}", nextGap: "Thiếu tiếp theo", undo: "Hoàn tác",
    ph: "Nói quyết định với YTM PA, ví dụ: lấy 10 nội bộ, thuê 2", send: "Gửi", thinking: "YTM PA đang kiểm tra…",
  },
  tl: {
    hello: "{n} uri ng makina ang kulang pa sa loob ng pabrika: {list}. Pumili ng isa, o i-type ang iyong desisyon.",
    allCovered: "Lahat ng uri ng makina ay sapat sa loob ng pabrika — walang kailangang desisyunan. Handa na ang lingguhang plano.",
    ex1: "{type}: kailangan ng {next} bago {d1}{then} — {total} lahat.",
    then: ", tapos {n} pa bago {d}",
    ex2: "Sa loob ng pabrika: {wh} sa bodega, {ch} mula sa palit-estilo, {idle} na idle sa ibang linya (hiram).",
    ex3: "Kulang pa: {gap}. Upa ≈ ${rm} kada buwan bawat isa (isang style run ≈ ${run}); bili ${buy} bawat isa — katumbas ng mga {pb} buwang upa.",
    ex4: "Mungkahi ng YAI: loob {i} + hiram {b} + upa {r} + bili {y}.",
    ex5: "Sabihin ang iyong desisyon, hal. “kunin ang {i} sa loob, upa {gap}”.",
    covered: "Sapat ang {type} sa loob ng pabrika: loob {i} + hiram {b}. Walang kailangang desisyunan.",
    saved: "Na-save — {type}: loob {i}, hiram {b}, upa {r}, bili {y}. Na-update ang lingguhang plano.",
    left: "{n} pa ang dapat desisyunan para sa {type}.",
    capInt: "{n} lang ang makukuha sa loob ng pabrika, kaya {n} ang ginamit ko.",
    capAll: "{n} makina lang ang kailangan ng {type}, kaya {n} ang ginamit ko.",
    askType: "Aling uri ng makina? Kulang pa: {list}.",
    noNums: "Hindi ko nakuha ang bilang. Sabihin hal. “kunin ang {i} sa loob, upa {gap}”, o pindutin ang button.",
    undone: "Na-undo — tinanggal ang desisyon para sa {type}.",
    noUndo: "Walang ia-undo.",
    reset: "Na-reset ang demo — tinanggal ang lahat ng desisyon, ang plano at ang mga request na nagawa mula rito.",
    generated: "Nagawa ang {list} — tingnan ang Pagbili. Naka-order na sila sa plano.",
    noGen: "Wala pang gagawin — magdesisyon muna kung upa o bili.",
    allDone: "Nadesisyunan na ang lahat ng uri ng makina. Pindutin ang “Gumawa ng purchase request” para sa mga PR.",
    accept: "Tanggapin ang YAI", rentAll: "Upahan lahat {n}", buyAll: "Bilhin lahat {n}", nextGap: "Susunod na kulang", undo: "I-undo",
    ph: "Sabihin sa YTM PA ang desisyon, hal. kunin ang 10 sa loob, upa 2", send: "Ipadala", thinking: "Sinusuri ng YTM PA…",
  },
  ms: {
    hello: "{n} jenis mesin belum cukup dalam kilang: {list}. Pilih satu, atau taip keputusan anda.",
    allCovered: "Semua jenis mesin cukup dalam kilang — tiada yang perlu diputuskan. Pelan mingguan sudah sedia.",
    ex1: "{type}: perlu {next} sebelum {d1}{then} — {total} semuanya.",
    then: ", kemudian {n} lagi sebelum {d}",
    ex2: "Dalam kilang: {wh} di gudang, {ch} daripada pertukaran gaya, {idle} terbiar di barisan lain (pinjam).",
    ex3: "Masih kurang: {gap}. Sewa ≈ ${rm} sebulan setiap satu (satu gaya ≈ ${run}); beli ${buy} setiap satu — sama dengan sewa kira-kira {pb} bulan.",
    ex4: "Cadangan YAI: dalaman {i} + pinjam {b} + sewa {r} + beli {y}.",
    ex5: "Beritahu keputusan anda, cth. “ambil {i} dalaman, sewa {gap}”.",
    covered: "{type} cukup dalam kilang: dalaman {i} + pinjam {b}. Tiada yang perlu diputuskan.",
    saved: "Disimpan — {type}: dalaman {i}, pinjam {b}, sewa {r}, beli {y}. Pelan mingguan dikemas kini.",
    left: "{n} lagi perlu diputuskan untuk {type}.",
    capInt: "Hanya {n} boleh diambil dari dalam kilang, jadi saya guna {n}.",
    capAll: "{type} perlukan {n} mesin semuanya, jadi saya guna {n}.",
    askType: "Jenis mesin yang mana? Belum cukup: {list}.",
    noNums: "Saya tak dapat bilangannya. Sebut cth. “ambil {i} dalaman, sewa {gap}”, atau tekan butang.",
    undone: "Dibuat asal — keputusan untuk {type} dibuang.",
    noUndo: "Tiada apa untuk dibuat asal.",
    reset: "Demo diset semula — semua keputusan, pelan dan permintaan yang dibuat daripadanya dibuang.",
    generated: "Dibuat {list} — lihat Pembelian. Pelan menunjukkannya dalam pesanan.",
    noGen: "Belum ada apa untuk dibuat — putuskan sewa atau beli dahulu.",
    allDone: "Semua jenis mesin sudah diputuskan. Tekan “Jana permintaan pembelian” untuk membuat PR.",
    accept: "Terima YAI", rentAll: "Sewa semua {n}", buyAll: "Beli semua {n}", nextGap: "Kekurangan seterusnya", undo: "Buat asal",
    ph: "Beritahu YTM PA keputusan anda, cth. ambil 10 dalaman, sewa 2", send: "Hantar", thinking: "YTM PA sedang menyemak…",
  },
};
export const LANGS6 = ["en", "km", "zh", "vi", "tl", "ms"];
export const pt = (lang, key, v = {}) => {
  const L = D[lang] || D.en; const s = L[key] !== undefined ? L[key] : D.en[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] !== undefined ? String(v[k]) : ""));
};
/** A machine type in the reader's language, with its code. */
export const typeName = (lang, sub) => {
  const s = SUB[sub] || {}; const code = typeCode(sub);
  if (lang === "km" && s.km) return `${s.km} (${code})`;
  if (lang === "zh" && s.zh) return `${s.zh}（${code}）`;
  return `${shortName(sub)} (${code})`;
};

// ---------- reading a decision typed in any of the six languages ----------
const KW = {
  internal: "internal|inside|in-house|in house|warehouse|ផ្ទៃក្នុង|ក្នុងរោងចក្រ|ឃ្លាំង|内部|厂内|仓库|nội bộ|trong nhà máy|kho|sa loob|loob|dalaman|dalam kilang|gudang",
  borrow: "borrow|ខ្ចី|借用|借|mượn|hiram|hiramin|pinjam",
  rent: "rent|hire|lease|ជួល|租用|租|thuê|upa|upahan|renta|sewa",
  buy: "buy|purchase|ទិញ|购买|买|购|mua|bili|bilhin|beli",
};
const ALL = "all|ទាំងអស់|全部|hết|tất cả|lahat|semua";
const KMDIG = { "០": "0", "១": "1", "២": "2", "៣": "3", "៤": "4", "៥": "5", "៦": "6", "៧": "7", "៨": "8", "៩": "9" };
export const normDigits = (t) => String(t || "").replace(/[០-៩]/g, (c) => KMDIG[c]);
const grab = (t, kw) => {
  const a = t.match(new RegExp(`(?:${kw})\\s*(?:all\\s*)?[:=x×]?\\s*(\\d+)`, "i"));
  if (a) return Number(a[1]);
  const b = t.match(new RegExp(`(\\d+)\\s*(?:x|×)?\\s*(?:machines?\\s*|units?\\s*|គ្រឿង\\s*|台\\s*|máy\\s*|makina\\s*|mesin\\s*)?(?:${kw})`, "i"));
  if (b) return Number(b[1]);
  if (new RegExp(`(?:${kw})\\s*(?:${ALL})|(?:${ALL})\\s*(?:${kw})`, "i").test(t)) return "all";
  return null;
};
/** { internal, borrow, rent, buy } (numbers, "all" or null) plus intent flags. */
export function parseDecision(raw) {
  const t = normDigits(raw).toLowerCase();
  const out = {}; let any = false;
  Object.entries(KW).forEach(([k, kw]) => { const v = grab(t, kw); out[k] = v; if (v !== null) any = true; });
  out.any = any;
  out.accept = /^\s*(ok|okay|yes|accept|agree|go|yai|sure|fine)\b|accept yai|យល់ព្រម|ព្រម|同意|接受|采纳|đồng ý|tanggapin|sige|^oo\b|setuju|terima/i.test(t);
  out.undo = /\bundo\b|មិនធ្វើវិញ|撤销|hoàn tác|i-undo|buat asal/i.test(t);
  out.reset = /\breset\b|កំណត់.*ឡើងវិញ|重置|đặt lại|i-reset|set semula/i.test(t);
  out.next = /\bnext\b|បន្ទាប់|下一|tiếp|susunod|seterusnya/i.test(t);
  out.generate = /generate|raise (the )?prs?|create (the )?prs?|បង្កើតសំណើទិញ|生成|tạo đề nghị|gumawa ng (purchase|pr)|jana/i.test(t);
  return out;
}
const ALIAS = [
  ["SGOT-4N6T", /4n6t|flat-?seamer|flatseamer|អោបអំបោះ|四针六线/i], ["SGOT-BT", /bartack|\bbt\b|打枣|សាប់/i], ["SGCS-CBCS", /flatlock|cbcs|密縫|ថ្នេរញឹក/i],
  ["SGCS-FB", /flat-?bed|csfb|拉冚|ម៉ាលី/i], ["SGCS-CB", /coverstitch|cover stitch|cscb|冚车|អូសក្បាល/i], ["SGOL-4T", /overlock|ol4t|4t\b|钑骨|ផុងអំបោះ/i],
  ["SGLS-2N", /2 ?needle lock|ls2n|双针平车/i], ["SGLS-1N", /lockstitch|lock stitch|ls1n|1n\b|平车|ម្ជុល១/i], ["SGOT-BNH", /button ?hol|buttonhole|bnh|钮门|រន្ធឡេវ/i],
  ["SGOT-BNS", /button ?sew|bns|釘钮|វាយឡេវ/i], ["SGZZ-1N", /zigzag|zz1n|人字|ស៊ីសាក់/i], ["SGDC-2N", /chain ?stitch|dc2n|锁链|ផ្កាដូង/i],
  ["SGOT-MNDC", /waistband|mndc|裤头|ចង្កេះ/i], ["SGOT-BS", /blind|挑脚|ឆឹត/i],
];
/** The machine type named in the text: a code (4N6T, OT4N6T, SGOT-4N6T) or a common name. */
export function typeIn(raw, subs) {
  const t = normDigits(raw); const up = t.toUpperCase().replace(/[\s-]/g, "");
  const byCode = subs.find((s) => up.includes(s.replace(/-/g, "")) || up.includes(typeCode(s))) || null;
  if (byCode) return byCode;
  const hit = ALIAS.find(([s, re]) => subs.includes(s) && re.test(t));
  return hit ? hit[0] : null;
}
