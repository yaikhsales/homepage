/* Words on the public event page, in the three languages its flags offer.
 * The event's own title is shown as entered — only the page's wording
 * changes. */

export type EvLang = "km" | "en" | "zh";
export const EV_LANGS: EvLang[] = ["km", "en", "zh"];

const S = {
  register: { en: "Register", km: "ចុះឈ្មោះ", zh: "报名" },
  name: { en: "Name", km: "ឈ្មោះ", zh: "姓名" },
  consent: {
    en: "Confirm — we may contact you by",
    km: "បញ្ជាក់ — យើងអាចទាក់ទងអ្នកតាម",
    zh: "确认 — 我们可以通过以下方式联系您",
  },
  email: { en: "Email", km: "អ៊ីមែល", zh: "电子邮件" },
  phone: { en: "Phone", km: "ទូរស័ព្ទ", zh: "电话" },
  telegram: { en: "Telegram", km: "តេឡេក្រាម", zh: "Telegram" },
  emailPh: { en: "Email", km: "អ៊ីមែល", zh: "电子邮件" },
  phonePh: { en: "+855 12 345 678", km: "+855 12 345 678", zh: "+855 12 345 678" },
  telegramPh: { en: "@yourname or +855 12 345 678", km: "@yourname ឬ +855 12 345 678", zh: "@yourname 或 +855 12 345 678" },
  emailHint: { en: "Example: yourname@gmail.com", km: "ឧទាហរណ៍៖ yourname@gmail.com", zh: "例如：yourname@gmail.com" },
  phoneHint: {
    en: "Example: +855 12 345 678 — start with +855, drop the first 0",
    km: "ឧទាហរណ៍៖ +855 12 345 678 — ចាប់ផ្ដើមដោយ +855 ហើយដកលេខ 0 ខាងមុខចេញ",
    zh: "例如：+855 12 345 678 — 以 +855 开头，去掉开头的 0",
  },
  telegramHint: {
    en: "Example: @yourname or +855 12 345 678",
    km: "ឧទាហរណ៍៖ @yourname ឬ +855 12 345 678",
    zh: "例如：@yourname 或 +855 12 345 678",
  },
  submit: { en: "Submit", km: "ដាក់ស្នើ", zh: "提交" },
  submitting: { en: "Submitting…", km: "កំពុងដាក់ស្នើ…", zh: "提交中…" },
  tickOne: {
    en: "Tick at least one way we may contact you.",
    km: "សូមជ្រើសរើសយ៉ាងហោចណាស់មធ្យោបាយមួយ ដើម្បីទាក់ទងអ្នក។",
    zh: "请至少勾选一种联系方式。",
  },
  network: {
    en: "Network error. Please try again.",
    km: "បញ្ហាបណ្ដាញ។ សូមព្យាយាមម្ដងទៀត។",
    zh: "网络错误，请重试。",
  },
  failed: {
    en: "Could not register just now. Please try again.",
    km: "មិនអាចចុះឈ្មោះបានទេឥឡូវនេះ។ សូមព្យាយាមម្ដងទៀត។",
    zh: "暂时无法报名，请重试。",
  },
  doneTitle: { en: "You are registered.", km: "អ្នកបានចុះឈ្មោះរួចរាល់។", zh: "报名成功。" },
  doneBody: { en: "We will be in touch.", km: "យើងនឹងទាក់ទងអ្នកឆាប់ៗនេះ។", zh: "我们会尽快与您联系。" },
  card: { en: "Attendance card", km: "កាតចូលរួម", zh: "出席卡" },
  checkIn: { en: "Check-in code", km: "លេខកូដចូល", zh: "签到码" },
  saveCard: { en: "Save card", km: "រក្សាទុកកាត", zh: "保存卡片" },
  saveHint: { en: "Tap Save card to keep it.", km: "សូមចុច «រក្សាទុកកាត» ដើម្បីរក្សាទុកកាតរបស់អ្នក។", zh: "请点“保存卡片”保留您的出席卡。" },
  holdHint: { en: "Or press and hold the card, then save the picture.", km: "ឬចុចសង្កត់លើកាត រួចរក្សាទុករូបភាព។", zh: "或长按卡片，保存图片。" },
  home: { en: "Back to home", km: "ត្រឡប់ទៅទំព័រដើម", zh: "返回首页" },
  map: { en: "map ↗", km: "ផែនទី ↗", zh: "地图 ↗" },
  online: { en: "Online · Teams", km: "អនឡាញ · Teams", zh: "线上 · Teams" },
  joinByLink: { en: "① Join by link", km: "① ចូលតាមតំណ", zh: "① 通过链接加入" },
  joinById: { en: "② Join by ID", km: "② ចូលដោយប្រើ ID", zh: "② 用会议 ID 加入" },
  joinByIdSteps: {
    en: "Google “join {platform} by ID” and follow the steps.",
    km: "ស្វែងរកក្នុង Google “join {platform} by ID” ហើយធ្វើតាមការណែនាំ។",
    zh: "在 Google 搜索“join {platform} by ID”，按提示操作。",
  },
  modeNew: { en: "New registration", km: "ចុះឈ្មោះថ្មី", zh: "新报名" },
  modeRecover: { en: "Recover my card", km: "យកកាតមកវិញ", zh: "找回出席卡" },
  recoverHelp: {
    en: "Lost your card? Enter the name, day and contact you used — you get the same card and code again.",
    km: "បាត់កាត? បញ្ចូលឈ្មោះ ថ្ងៃ និងព័ត៌មានទំនាក់ទំនងដែលអ្នកបានប្រើ — អ្នកនឹងទទួលបានកាត និងលេខកូដដដែលម្ដងទៀត។",
    zh: "出席卡丢了？输入报名时用的姓名、日期和联系方式，即可再次取得同一张卡和签到码。",
  },
  notFound: {
    en: "No sign-up found with these details for this day. Check the name and the email, phone or Telegram you used.",
    km: "រកមិនឃើញការចុះឈ្មោះដែលមានព័ត៌មាននេះសម្រាប់ថ្ងៃនេះទេ។ សូមពិនិត្យឈ្មោះ និងអ៊ីមែល ទូរស័ព្ទ ឬ Telegram ដែលអ្នកបានប្រើ។",
    zh: "找不到当天与这些信息相符的报名。请检查您使用的姓名及邮箱、电话或 Telegram。",
  },
  dupTitle: { en: "Are you sure you did not register before?", km: "តើអ្នកប្រាកដទេថា អ្នកមិនទាន់បានចុះឈ្មោះពីមុនមក?", zh: "您确定之前没有报名过吗？" },
  dupBody: {
    en: "This day already has a sign-up with the same email, phone or Telegram.",
    km: "ថ្ងៃនេះមានការចុះឈ្មោះរួចហើយ ដោយប្រើអ៊ីមែល ទូរស័ព្ទ ឬ Telegram ដូចគ្នា។",
    zh: "当天已有使用相同邮箱、电话或 Telegram 的报名。",
  },
  dupYes: { en: "Yes, I registered before — recover my card", km: "បាទ/ចាស ខ្ញុំបានចុះឈ្មោះរួចហើយ — យកកាតមកវិញ", zh: "是的，我报过名 — 找回出席卡" },
  dupNo: { en: "No — register me", km: "ទេ — ចុះឈ្មោះខ្ញុំ", zh: "没有 — 为我报名" },
  recovered: { en: "Here is your card again.", km: "នេះជាកាតរបស់អ្នកម្ដងទៀត។", zh: "这是您的出席卡。" },
  joinMeeting: { en: "Join the meeting", km: "ចូលរួមកិច្ចប្រជុំ", zh: "加入会议" },
  meetingId: { en: "Meeting ID", km: "លេខសម្គាល់កិច្ចប្រជុំ", zh: "会议 ID" },
  passcode: { en: "Passcode", km: "លេខសម្ងាត់", zh: "密码" },
  onlineWord: { en: "Online", km: "អនឡាញ", zh: "线上" },
  attend: { en: "I will attend — pick one day", km: "ខ្ញុំនឹងចូលរួមថ្ងៃ — ជ្រើសរើសតែមួយថ្ងៃ", zh: "我将参加 — 只选一天" },
  tickDay: {
    en: "Tick the day you will attend.",
    km: "សូមជ្រើសរើសថ្ងៃដែលអ្នកនឹងចូលរួម។",
    zh: "请勾选您参加的日期。",
  },
  dayDone: { en: "Successfully completed", km: "បានបញ្ចប់ដោយជោគជ័យ", zh: "圆满完成" },
  dayOver: {
    en: "This day is finished. Please pick a coming day.",
    km: "ថ្ងៃនេះបានបញ្ចប់ហើយ។ សូមជ្រើសរើសថ្ងៃបន្ទាប់។",
    zh: "这一天的活动已结束，请选择之后的日期。",
  },
  handouts: { en: "Handout", km: "ឯកសារចែកជូន", zh: "宣传单" },
  slides: { en: "Slides", km: "ស្លាយ", zh: "演示文稿" },
  slidesSoon: { en: "Slides open on", km: "ស្លាយបើកនៅ", zh: "演示文稿开放日期" },
  slidesClosed: { en: "Slides are no longer available.", km: "ស្លាយមិនអាចមើលបានទៀតទេ។", zh: "演示文稿已不再提供。" },
  morning: { en: "Coffee & snack", km: "កាហ្វេ និងអាហារសម្រន់", zh: "咖啡和点心" },
  lunch: { en: "Lunch", km: "អាហារថ្ងៃត្រង់", zh: "午餐" },
  afternoon: { en: "Afternoon tea", km: "តែពេលរសៀល", zh: "下午茶" },
} as const;

export type EvKey = keyof typeof S;
export function evT(lang: EvLang, key: EvKey): string {
  return S[key][lang];
}

const WD = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  km: ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"],
  zh: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
};
const MON = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  km: ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"],
};

function parts(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return { w: d.getDay(), day: d.getDate(), m: d.getMonth(), y: d.getFullYear() };
}

/** The event's dates in the chosen language. */
export function evDateRange(lang: EvLang, date: string, endDate?: string): string {
  const a = parts(date);
  if (!a) return date;
  const b = endDate && endDate > date ? parts(endDate) : null;

  if (lang === "zh") {
    const one = (p: NonNullable<typeof a>, withYear: boolean) =>
      `${withYear ? `${p.y}年` : ""}${p.m + 1}月${p.day}日（${WD.zh[p.w]}）`;
    if (!b) return one(a, true);
    return `${one(a, true)} – ${one(b, b.y !== a.y)}`;
  }

  const wd = WD[lang], mon = MON[lang];
  const one = (p: NonNullable<typeof a>) => `${wd[p.w]} ${p.day} ${mon[p.m]} ${p.y}`;
  if (!b) return one(a);
  if (a.y !== b.y) return `${one(a)} – ${one(b)}`;
  if (a.m !== b.m) return `${wd[a.w]} ${a.day} ${mon[a.m]} – ${one(b)}`;
  return `${wd[a.w]} ${a.day} – ${one(b)}`;
}

const MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** One day, short: "Fri 18 Dec 26" · "សុក្រ 18 ធ្នូ 26" · "12月18日（周五）".
 *  withYear=false drops the "26" when a year heading already says it. */
export function evDayShort(lang: EvLang, iso: string, withYear = true): string {
  const p = parts(iso);
  if (!p) return iso;
  const yy = withYear ? String(p.y).slice(2) : "";
  if (lang === "zh") return `${p.m + 1}月${p.day}日（${WD.zh[p.w]}）`;
  if (lang === "km") return `${WD.km[p.w]} ${p.day} ${MON.km[p.m]} ${yy}`.trim();
  return `${WD.en[p.w]} ${p.day} ${MON_SHORT[p.m]} ${yy}`.trim();
}

/** Every day an event runs, first to last (at most 31). */
export function eventDays(date: string, endDate?: string): string[] {
  const out = [date];
  if (!endDate || endDate <= date) return out;
  const d = new Date(`${date}T00:00:00Z`);
  for (let i = 0; i < 31; i++) {
    d.setUTCDate(d.getUTCDate() + 1);
    const iso = d.toISOString().slice(0, 10);
    if (iso > endDate) break;
    out.push(iso);
  }
  return out;
}
