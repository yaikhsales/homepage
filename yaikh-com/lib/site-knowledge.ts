/* What the yaikh.com chat knows (lib/site-chat.ts puts it in front of the M4).
 *
 * PUBLIC pages only. The Strategic DTV portal, /plan, /strategy, /admin and /task sit behind an access code and
 * must never be copied here: anything in this file can be told to any visitor.
 * CORE always goes to the model; from TOPICS only the ones that fit the question and the part of the page the visitor
 * is looking at (the M4 answers faster on a short brief). When a page changes, change its topic here too. */

import { AGENTS } from "@/lib/yai-catalog";

export type Topic = { id: string; keys: RegExp; text: string; link?: { href: string; label: string } };

export const CORE = `Yai (yaikh.com) is an Ai-native manufacturing intelligence platform for soft goods: garment, footwear and bag factories. One system, simple enough to run a factory from your phone. 70+ apps, 14 specialised Ai agents, and AIoT sensors. Works on Windows, iOS and Android.
Made in Cambodia, since 2024, by Texlink Technologies Co., Ltd., Phnom Penh, with about 20 Cambodian engineers.
Three layers, one at a time, nothing gets ripped out: Layer 1 Digitalization (paper and Excel become one database), Layer 2 Agentic (Ai agents do the repeated work, people confirm), Layer 3 Full Ai (the boss sees and steers every factory).
Cloud plans in US dollars, VAT added on top: Starter $120 a year for 5 key members; Growth $750 a year for 5 to 300 users; Enterprise $1,200 a year for 300 to 1,000 users. More than 1,000 users: an Ai Server in your factory, $2,500 one time. Plans are sized by the number of people who use Yai; for a price by machines or sensors, ask the team.
Free demo, no sign-up: yaikh.com/experience (a sample factory; all its data is invented, none of it is real). A 15-minute live walkthrough with the team is possible; the visitor asks for it with the "Talk to a person" button.
People to talk to: Telegram t.me/yaikh1 or email gamini@yaikh.com.`;

export const TOPICS: Topic[] = [
  {
    id: "pricing",
    keys: /pric|cost|how much|plan|cheap|expensive|budget|discount|tier|package|\$|តម្លៃ|ប៉ុន្មាន|គម្រោង|价|多少钱|费用|套餐|料金|価格|いくら|가격|요금|얼마|দাম|মূল্য|খরচ|कीमत|दाम|मूल्य|खर्च|giá|harga|magkano|presyo/i,
    link: { href: "/#pricing", label: "pricing" },
    text: `Pricing steps on yaikh.com: Step 1 Cloud Starter $120 a year, 5 key members (the admin core). Step 2 Cloud Growth $750 a year, 5 to 300 users. Step 3 Cloud Enterprise $1,200 a year, 300 to 1,000 users. Only Cloud Starter can be paid online on the Subscription page by ABA KHQR. Every other plan uses a manual invoice request. Step 4 Ai Server, $2,500 one time for the hardware (Mac mini or Nvidia Spark), 1,000+ users, needed before the two add-ons: Admin Ai (accounting, HR, compliance) +$5,000 a year and Operation Ai (quality, maintenance, planning) +$10,000 a year. Step 5 Ai Vision Solutions and Step 6 Unmanned Systems (drones, patrol robots): the team gives the price by manual invoice. A factory starts small and moves up when it is ready. There is no published discount; the team can talk about that.`,
  },
  {
    id: "subscribe",
    keys: /subscri|buy|\bpay\b|paying|purchase|order|invoice|vat|refund|cancel|renew|khqr|aba|card|visa|payment|ជាវ|(?<!អ្នក)ទិញ|បង់|វិក្កយបត្រ|订阅|购买|付款|退款|发票|購入|支払|払|구독|결제|কিনতে|টাকা দেব|खरीद|भुगतान|mua|beli|bayar/i,
    link: { href: "/subscribe", label: "subscribe" },
    text: `Subscription page (yaikh.com/subscribe): the full price ladder is at the top. Only Cloud · Starter ($120/year) can be paid online by scanning ABA KHQR with any banking app. For every other plan, fill in the company details and request an invoice. Sales will review the request and send a manual invoice to the contact email. No card payments are accepted yet. Cloud prices are shown in riel and US dollars and 10% VAT is added. Ai Server shows its one-time hardware price and any annual add-ons separately; Ai Vision Solutions and Unmanned Systems are priced by the team. Published terms (still a working draft): the year renews automatically unless cancelled with 30 days written notice; 14-day refund window for cloud plans from the first paid invoice; hardware cannot be refunded after shipping; server delivery in Phnom Penh includes installation by a Yai engineer; cloud data is kept in Singapore by default.`,
  },
  {
    id: "demo",
    keys: /demo|try|trial|test|see it|show me|experience|walkthrough|agents?\b|សាកល្បង|មើល|បទពិសោធន៍|ភ្នាក់ងារ|演示|体验|试用|智能体|デモ|体験|試|데모|체험|ডেমো|डेमो|dùng thử|cuba/i,
    link: { href: "/experience?cover=1", label: "demo" },
    text: `Demo (yaikh.com/experience): a full sample factory anyone can walk through, free and without an account, on a phone or computer, in English, Khmer and Chinese and more. Every department has its own Ai assistant to ask questions: HR, Accounting, Admin, Sales, CSR, Shipping, MRP, QA, Production, CE, YTM (machines), 4DP (planning), YPI (tech-packs) and Social, and Big Brain answers for the boss across all of them. All people and numbers in it are sample data. For a live look, ask the team for the 15-minute walkthrough, Cambodia time or the visitor's time zone.`,
  },
  {
    id: "meet",
    keys: /meet (the |yai )?agents?|presentation|slideshow|cover page|industry need|ai.?nativ|let.?s experience|បទបង្ហាញ|ស្គាល់ភ្នាក់ងារ|演示文稿|幻灯|认识.*智能体|プレゼン|프레젠테이션|소개 자료|উপস্থাপনা|प्रस्तुति|bài giới thiệu/i,
    link: { href: "/experience?cover=1", label: "demo" },
    text: `"Meet Yai Agents" (menu: Demo · Events · Training, or yaikh.com/experience?cover=1) is a short presentation with six points: 1 Yai & Texlink, 2 Industry Needs, 3 Our Solution, 4 Ai Nativeness (built on Ai itself, not Ai added on top of an old system), 5 Administration, Operation and Top Management, 6 See It Real. It has a Slideshow button and Khmer, English and Chinese. The button "Let's experience" then opens the sample factory: the agents by department on top, and the same apps on a computer, a wall TV, a phone, a pad and AiOT sensors below them.`,
  },
  {
    id: "apps",
    keys: /\bapps?\b|screen|phone|mobile|tablet|\bpads?\b|ipad|\btv\b|laptop|computer|android|\bios\b|iphone|windows|device|កម្មវិធី|ទូរស័ព្ទ|កុំព្យូទ័រ|អេក្រង់|手机|平板|电脑|电视|设备上|应用|スマホ|タブレット|パソコン|画面|アプリ|휴대폰|태블릿|컴퓨터|화면|앱|ফোন|স্ক্রিন|অ্যাপ|फ़ोन|फोन|स्क्रीन|ऐप|điện thoại|máy tính|màn hình|ứng dụng/i,
    link: { href: "/experience", label: "demo" },
    text: `Screens: Yai runs on a computer (office work and dashboards), a Data TV on the factory wall (live numbers), a phone (personal tasks, scan, approve), a pad (checks and entries on the floor), and AiOT sensors (energy, air, water) that send readings by themselves. Windows, iOS and Android. All are shown at the bottom of the demo, below the agents.`,
  },
  {
    id: "admin-modules",
    keys: /hr\b|payroll|salar|wage|attendance|leave|account|tax|gdt|invoice|expense|purchase|visa|permit|contract|recruit|training|nssf|e-?gov|ministry|ប្រាក់ខែ|វត្តមាន|គណនេយ្យ|ពន្ធ|បុគ្គលិក|ធនធានមនុស្ស|工资|人事|考勤|会计|税|給与|人事|会計|급여|인사|회계|বেতন|হিসাব|वेतन|लेखा|lương|gaji/i,
    link: { href: "/experience?cover=1", label: "demo" },
    text: `Administration side of Yai: accounting (income, expenses, vouchers, invoices, tax reports), sales, purchase requests with approvals, bill claims, payroll and salary payout, shipping bills; HR with employee records, contracts, attendance with face scan, leave, shifts, recruitment, training, org chart, visas and work permits, temporary workers; gate pass, car booking, meeting rooms; an E-Government page that links the Cambodian government systems a factory uses (tax, customs, labour, NSSF and others). In Accounting, agents prepare the vouchers and a person confirms them.`,
  },
  {
    id: "factory-modules",
    keys: /quality|qc\b|qa\b|inspect|defect|sewing|cutting|production|line|machine|maintenance|repair|fabric|warehouse|material|mrp|planning|tech.?pack|sample|marker|smv|digital twin|ផលិតកម្ម|គុណភាព|ម៉ាស៊ីន|ក្រណាត់|ឃ្លាំង|质量|生产|机器|设备|面料|仓库|裁剪|缝|品質|生産|機械|품질|생산|기계|মান|উৎপাদন|মেশিন|गुणवत्ता|उत्पादन|मशीन|chất lượng|sản xuất|kualiti|pengeluaran/i,
    link: { href: "/experience?cover=1", label: "demo" },
    text: `Factory floor side of Yai: YQMS quality (fabric, cutting, sewing in-line and end-line, finishing, packing and final inspections, buyer audits, corrective actions); YTM machines (repair requests, routine maintenance, machine layout, needles and spare parts); FC fabric warehouse (receiving, inspection, issuing, locations); MRP materials and suppliers with delivery tracking; YPI tech-packs, samples, bill of materials, marker and cut plan; CE sewing methods and times; 4DP planning; production dashboards on TVs, tablets and phones.`,
  },
  {
    id: "csr",
    keys: /csr|esg|sustainab|complian|audit|wrap|bsci|energy|water|waste|solar|boiler|sensor|aiot|iot|cctv|camera|chemical|safety|fire|environment|អនុលោម|សវនកម្ម|បរិស្ថាន|ទឹក|ថាមពល|合规|审核|环境|能源|水|传感器|環境|監査|환경|감사|পরিবেশ|पर्यावरण|môi trường|alam sekitar/i,
    link: { href: "/experience?cover=1", label: "demo" },
    text: `Compliance and sustainability in Yai: audit plan and digital audits, certificates, 6S checklists, safety and committees; AIoT sensors for energy and electric load, water and wastewater, air quality, temperature and humidity, boiler, solar, waste and chemicals; camera (CCTV) alerts. Readings come in by themselves, so audit evidence is ready when a brand or auditor asks. ESG Sustainable Solutions, a partner since 2010, supports the practice.`,
  },
  {
    id: "layers",
    keys: /layer|digitali[sz]|paper|excel|whatsapp|start|begin|first step|roadmap|journey|step|big brain|full ai|how (does|do) (it|yai)|ស្រទាប់|ក្រដាស|ចាប់ផ្តើម|ជំហាន|层|纸|开始|步|段階|紙|始め|단계|종이|시작|ধাপ|কাগজ|शुरू|कागज|चरण|bắt đầu|mula/i,
    link: { href: "/#product", label: "product" },
    text: `How a factory moves with Yai. Today: paper, ledgers, Excel, scattered chat groups, people running for signatures. Layer 1 Digitalization: smart screens, chat, mobile apps, scanners and sensors put everything in one place, with language support. Layer 2 Agentic: agents line up the repeated tasks, watch every SOP and call a person when judgement is needed. Layer 3 Full Ai: the boss runs several factories, even in several countries, from one place, with Ai on the factory's own (even solar-powered) server. Easiest start: Cloud Starter with five key people in the office, then add departments. Commercial start was July 2026.`,
  },
  {
    id: "partners",
    keys: /partner|customer|client|reference|who use|case|claude|anthropic|google|esg|gk smart|packing|trust|ដៃគូ|អតិថិជន|客户|合作|伙伴|顧客|パートナー|고객|파트너|গ্রাহক|অংশীদার|ग्राहक|साझेदार|khách|pelanggan|rakan/i,
    link: { href: "/#partners", label: "partners" },
    text: `"Standing on the shoulders of giants" on yaikh.com names who Yai works with: Anthropic's Claude Partner Network (technical advisory and certification of the developers); ESG Sustainable Solutions (compliance and ESG reporting, since 2010); GK SMART (Ai agents for financial and tax work; modules are proven there first); ES Packing (packaging maker, the first floor outside garments to run the same modules). There is no public customer list beyond these names; the team can share references.`,
  },
  {
    id: "company",
    keys: /who (are|is|made|own)|company|about|founder|team|engineer|office|address|where|locat|regist|certif|licen[cs]e|texlink|yai mean|contact|phone|email|telegram|visit|អំពី|ក្រុមហ៊ុន|អាសយដ្ឋាន|ទីតាំង|ទំនាក់ទំនង|ស្ថាបនិក|公司|地址|在哪|联系|创始|会社|住所|連絡|회사|주소|연락|কোম্পানি|ঠিকানা|যোগাযোগ|कंपनी|पता|संपर्क|công ty|địa chỉ|syarikat|alamat/i,
    link: { href: "/about", label: "about" },
    text: `About page: Yai is owned by Texlink Technologies Co., Ltd., registered in Cambodia (Reg. 1000542518, 03 Oct 2025). Office: TSF-038A Kolap Street, Damnak Village, Sen Sok, Phnom Penh. Founder and director Sin Lam Yeung (Arnold), an engineer with 40 years of factory management. Director and CTO Gamini K, 30 years in soft goods, builds the platform with the engineers. Certificates shown: MOC, MOC E-Commerce License, ICT Certificate, TAFTAC. Advisors in Hong Kong and Singapore. Contact: Telegram t.me/yaikh1, email gamini@yaikh.com. Also on LinkedIn, Facebook, YouTube (@yaikh) and TikTok (@yaikh2025). No phone number is published.`,
  },
  {
    id: "security",
    keys: /secur|privacy|safe|data (is|kept|stored|protect)|server|cloud|on.?prem|offline|internet|gdpr|hack|សុវត្ថិភាព|ទិន្នន័យ|安全|数据|服务器|隐私|セキュリティ|データ|サーバ|보안|데이터|서버|নিরাপ|ডেটা|सुरक्ष|डेटा|bảo mật|keselamatan/i,
    text: `Data: cloud plans keep the data in the cloud (Singapore by default). With the Ai Server (Mac mini or Nvidia Spark) the Ai runs inside the factory. This chat itself runs on Yai's own computer. For security papers or a data agreement, the team answers directly.`,
  },
  {
    id: "legacy",
    keys: /legacy|old system|existing system|current system|old software|old data|historical|migrat|import|transfer (my|our|the) data|move (my|our|the) data|\d+\s*years?\s*(of\s*)?data|supplier.*(access|share|data)|no access|not willing|closed system|\berp\b|\bsap\b|excel|spreadsheet|ប្រព័ន្ធចាស់|ទិន្នន័យចាស់|旧系统|历史数据|数据迁移|旧データ|移行|기존 시스템|이전 데이터|마이그레이션|পুরনো সিস্টেম|पुराना सिस्टम|hệ thống cũ|dữ liệu cũ|sistem lama/i,
    text: `Old (legacy) systems and past data: Yai does not need access to the old system, its supplier, an export or an API. Yai's agents can look at the old system's screens the way a person does and read the data straight off the screen, without touching the system itself or its settings. They can also keep typing new data back into the old system while it is still in use. So a factory can start Yai now and not worry about the old system at all; years of history come across this way. The setup is done together with the Texlink team, step by step, with the factory's own staff.`,
  },
  {
    id: "language",
    keys: /language|khmer|chinese|english|translate|vietnam|bangla|hindi|japan|korea|country|countries|region|ភាសា|ខ្មែរ|语言|中文|国家|言語|日本|언어|한국|ভাষা|বাংলা|भाषा|हिन्दी|ngôn ngữ|bahasa/i,
    text: `Languages: this website is in English, Khmer, Chinese, Japanese, Korean, Bengali and Hindi (flags at the top); this chat also speaks Vietnamese. The app itself works for mixed teams, with Khmer, English and Chinese first. Yai is built in Cambodia for ASEAN; the map on the site shows where it wants to go next: Bangladesh, Indonesia, India, Uzbekistan and Mexico.`,
  },
  {
    id: "other-pages",
    keys: /news|feed|podcast|media|video|portal|dtv|login|log in|sign in|password|account access|task|ព័ត៌មាន|ចូលគណនី|新闻|登录|视频|ニュース|ログイン|뉴스|로그인|খবর|समाचार|लॉगिन|tin tức|berita/i,
    link: { href: "/ai-feed", label: "feed" },
    text: `Other pages: Ai feed (yaikh.com/ai-feed) has the day's Ai headlines and a podcast. Media & Publications is at main.yaikh.com. Customers log in with the orange Login button (main.yaikh.com/login). Strategic DTV is a private portal for investors, advisors and government partners; its content is not public and the team decides who gets an access code. Account and password help comes from the team; this chat has no access to accounts.`,
  },
  {
    id: "jobs",
    keys: /job|career|hiring|vacanc|apply|recruit|work (at|for|with) (you|yai)|cv\b|ការងារ|ជ្រើសរើស|工作|招聘|求职|求人|仕事|채용|일자리|চাকরি|नौकरी|việc làm|kerja/i,
    link: { href: "/#join", label: "jobs" },
    text: `Jobs: "JOIN Yai" near the bottom of the homepage lists the open jobs factories share on Yai; tap a job and apply there with a CV. "Join Us" in the menu is for working at Yai.`,
  },
  {
    id: "exam",
    keys: /\bexams?\b|claude cert|certified (associate|developer|architect)|(claude|anthropic).{0,20}(certif|test|badge)|ប្រឡង|考试|认证考试|試験|시험|পরীক্ষা|परीक्षा|kỳ thi|pagsusulit|peperiksaan/i,
    link: { href: "/claude-exam", label: "exam" },
    text: `Claude Certification Exam page (yaikh.com/claude-exam, menu: Claude Certification Exam): the certification exams by Anthropic in two paths of three steps. Architect path (our main one): Awareness, then Claude Certified Architect: Foundations, then Architect: Professional. Developer path: Awareness, then Claude Certified Developer: Foundations, then Developer: Professional. Awareness is a Yai session (see Events), not an exam. There is also Claude Certified Associate: Foundations, for anyone on Claude projects. Yai training is free for Cambodian citizens, on-site and online; the exam itself is separate and has a fee set by Anthropic. Open to members of the Claude Partner Network, free to join at claude.com/partners. Free preparation courses for partners in the Anthropic Partner Academy; supervised by Pearson; a digital badge for those who pass. Nobody can register for the exam directly: press "Register with Yai" on that page and leave a Telegram or email, and the Texlink team contacts the person and arranges it. They can also write to Texlink on Telegram t.me/yaikh1. The exams themselves are run by Anthropic. Price, pass mark and dates: not known here, the team or Anthropic confirms them.`,
  },
  {
    id: "events",
    keys: /event|workshop|training|seminar|webinar|meet|ព្រឹត្តិការណ៍|សិក្ខាសាលា|វគ្គ|活动|培训|研讨|イベント|이벤트|ইভেন্ট|कार्यक्रम|sự kiện|acara/i,
    link: { href: "/events", label: "events" },
    text: `Events page (yaikh.com/events): workshops and trainings by Yai, on-site and online, with sign-up for the coming days and photos of finished ones.`,
  },
];

/* Section or page the visitor is on → the topic that belongs to it. */
export const PLACE_TOPIC: Record<string, string> = {
  product: "layers", journey: "layers", customers: "partners", partners: "partners", pricing: "pricing", impact: "layers",
  contact: "company", join: "jobs", "/about": "company", "/subscribe": "subscribe", "/events": "events", "/claude-exam": "exam", "/ai-feed": "other-pages",
};

/* One topic per agent: what it does and which apps it has. */
export const AGENT_TOPICS: Topic[] = AGENTS.map((a) => ({
  id: `agent:${a.id}`,
  keys: a.keys,
  text: `${a.name[0]} agent in Yai: ${a.does[0].split("|").join("; ")}.${a.apps.length ? ` Apps: ${a.apps.map(([n]) => n).join(", ")}.` : ""}`,
}));
export const AGENT_LIST = `Agents by department: ${AGENTS.map((a) => a.name[0]).join(", ")}.`;
