/* "What is the difference between Yai and the HR system we have?" (Gamini, 2026-12-28)
 *
 * Yai starts from the systems the visitor may know in THEIR country, then says what Yai does that these usually do not,
 * then asks which one they use. The names were looked up on 2026-12-28 (vendors' own pages): systems sold there, not a
 * ranking. Say "usually" about them and never that a named one lacks something: they change, and some scan faces too.
 * To add a point: one more line in SAY for each language, and the same in HR_COMPARE. */
import type { Topic } from "@/lib/site-knowledge";
import type { ChatLang } from "@/lib/site-chat";

const SYSTEMS: Record<string, string[]> = {
  KH: ["CheckinMe", "MiHCM", "Better HR"],
  VN: ["MISA AMIS", "Base HRM"],
  BD: ["HR Sheba", "Jibika Plexus", "PiHR"],
  IN: ["Keka", "greytHR"],
  CN: ["DingTalk (钉钉)", "Yonyou (用友)", "Kingdee (金蝶)"],
};
const NAMED: Array<[RegExp, string]> = [[/cambodia|កម្ពុជា|柬埔寨/i, "KH"], [/vi[eệ]t ?nam|越南/i, "VN"], [/bangladesh|বাংলাদেশ|孟加拉/i, "BD"], [/\bindia\b|भारत|印度(?!尼)/i, "IN"], [/\bchina\b|中国/i, "CN"]];
const BY_LANG: Partial<Record<ChatLang, string>> = { km: "KH", vi: "VN" };
/** The country they name, else the one they visit from, else the one their language belongs to. */
export const systemsFor = (said: string, country: string, lang: ChatLang) =>
  SYSTEMS[NAMED.find(([re]) => re.test(said))?.[1] ?? (country || BY_LANG[lang] || "")] ?? [];

// People type fast: "diffrence", "difrent", "old and new systems" count too.
const DIFF = /\bd[ie]f+\w*r\w*n\w*|\bold\b.{0,16}\bnew\b|\bnew\b.{0,16}\bold\b|\bvs\.?\b|versus|compar|better than|(big|any|no|what|real) change|same (as|thing)|what('s| is) new|(old|existing|current|traditional|normal|other) (\w+ )?(system|software|program)s?|why (yai|yhr|switch|change|should)|ខុសគ្នា|ខុសពី|ប្រៀបធៀប|ប្រព័ន្ធចាស់|区别|不同|不一样|对比|相比|旧系统|違い|違う|比較|차이|다른 점|비교|পার্থক্য|তুলনা|আলাদা|अंतर|फ़र्क|फर्क|तुलना|khác|so sánh|kaibahan|pagkakaiba|beza|banding/i;
/** "It is almost the same as mine, why should I buy?" */
const DOUBT = /\bsame\b|similar|nothing (\w+ )?(new|special|change)|\b(no|not|don'?t|cannot|can'?t)\b.{0,24}\b(new|change|changes|difference|different|special)\b|\bnot? need (it|this|that|yai|another|a new|to (buy|change|switch))\b|don'?t need (it|this|that|yai|another|a new|to (buy|change|switch))\b|why .{0,30}\b(buy|need|pay|switch|change|spend)\b|already (have|has|got|use|using)|ដូចគ្នា|ដូច.{0,10}ដែរ|គ្មានអ្វីថ្មី|មិនឃើញ.{0,14}(ខុស|ថ្មី)|ហេតុអ្វី.{0,24}(ទិញ|ត្រូវការ|ប្តូរ)|មាន.{0,16}រួចហើយ|差不多|一样(?!吗)|没(有)?(什么)?(新|区别|不同)|为什么.{0,10}(买|换|需要)|已经有|同じ|変わらない|なぜ.{0,12}(買|必要)|똑같|비슷|새로운 게 없|왜.{0,12}(사야|필요|바꿔)|একই|নতুন কিছু (নেই|না)|কেন.{0,16}কিন|एक जैसा|वही|कुछ नया नहीं|क्यों.{0,16}(खरीद|ज़रूरत)|giống|không có gì mới|tại sao.{0,16}(mua|cần|đổi)|pareho|walang bago|bakit.{0,16}(bibili|kailangan)|\bsama\b|tiada yang baru|kenapa.{0,16}(beli|perlu)/i;
const HR = /\by?hr\b|human resource|payroll|attendance|face.?(scan|id)|recruit|ធនធានមនុស្ស|បុគ្គលិក|វត្តមាន|人事|人力|考勤|勤怠|인사|근태|এইচআর|হাজিরা|एचआर|हाज़िरी|nhân sự|chấm công/i;
const MOVING_DATA = /\bdata\b|import|migrat|transfer|export|ទិន្នន័យ|数据|データ|데이터|ডেটা|डेटा|dữ liệu/i; // that is the "legacy" topic
/** "Can we bring the data from our old HR system?" */
export const isMovingData = (s: string) => MOVING_DATA.test(s) && /(old|existing|current|previous|legacy|past|other)\b.{0,24}(system|software|program|data)|(bring|move|import|migrat|transfer|load|copy)\w*.{0,30}\bdata|ប្រព័ន្ធចាស់|ទិន្នន័យចាស់|旧系统|历史数据|旧数据|導入|移行|기존|이전|পুরনো|पुरान|cũ\b|lama\b|luma/i.test(s);
export const VENDOR = /checkin ?me|mihcm|better ?hr|zk ?teco|misa|base ?hrm|hr sheba|jibika|pihr|\bkeka\b|greythr|dingtalk|钉钉|yonyou|用友|kingdee|金蝶/i;
/** What this message is: a question about the difference, a doubt ("nothing new"), or neither. `talk`: HR was the subject just before. */
export function hrTalk(last: string, talk: boolean, onHrPage: boolean): "compare" | "doubt" | "" {
  if (isMovingData(last) || !(HR.test(last) || talk || onHrPage) || last.length > 240) return "";
  return DOUBT.test(last) ? "doubt" : DIFF.test(last) ? "compare" : "";
}
export const aboutHr = (s: string) => HR.test(s);
/** Already said in this conversation: the M4 goes on from there instead of repeating it. */
export const saidCompare = (yai: string) => yai.includes("ZKTeco");

/* The answer to a doubt: agree, then a test the visitor can hold against their own system. */
const DOUBT_SAY: Record<ChatLang, string> = {
  en: `Fair point. Records, leave and payslips look the same in every HR system. So test yours: if it already does these four, you do not need to buy.
- **Unknown face on camera:** it warns security, not only scans at the gate.
- **200 job applications:** it sorts them, and keeps the past ones ready to call back.
- **Friday afternoon:** it shows who will be away on Monday, so you can balance the lines.
- **Payday:** the salary bill is approved online and paid from the company bank account, with no Excel by email.
The new part is who does this work: your HR team, or Yai. Which of the four does your team still do by hand?`,
  km: `ត្រឹមត្រូវហើយ។ ឯកសារបុគ្គលិក ច្បាប់ឈប់សម្រាក និងប័ណ្ណប្រាក់ខែ មើលទៅដូចគ្នានៅគ្រប់ប្រព័ន្ធ HR។ ដូច្នេះសូមសាកល្បងប្រព័ន្ធរបស់អ្នក៖ បើវាធ្វើបួនចំណុចនេះរួចហើយ អ្នកមិនចាំបាច់ទិញទេ។
- **មុខមិនស្គាល់នៅលើកាមេរ៉ា៖** វាជូនដំណឹងសន្តិសុខ មិនមែនត្រឹមតែស្កេននៅច្រកចូលទេ។
- **ពាក្យសុំការងារ 200៖** វាតម្រៀបឱ្យ ហើយរក្សាទុកបេក្ខជនចាស់ៗ ដើម្បីហៅមកវិញ។
- **រសៀលថ្ងៃសុក្រ៖** វាបង្ហាញថានរណានឹងអវត្តមាននៅថ្ងៃចន្ទ ដើម្បីរៀបចំខ្សែផលិតកម្មឱ្យមានតុល្យភាព។
- **ថ្ងៃបើកប្រាក់ខែ៖** បញ្ជីប្រាក់ខែអនុម័តតាមអនឡាញ ហើយបើកពីគណនីធនាគារក្រុមហ៊ុន ដោយមិនផ្ញើ Excel តាមអ៊ីមែល។
អ្វីដែលថ្មីគឺអ្នកណាធ្វើការងារនេះ៖ ក្រុម HR របស់អ្នក ឬ Yai។ ក្នុងបួនចំណុចនេះ ក្រុមរបស់អ្នកនៅធ្វើដោយដៃមួយណា?`,
  zh: `您说得对。员工档案、请假和工资单，每套人事系统看起来都差不多。那就拿您的系统试一试：如果下面四件事它都已经能做，您就不需要买。
- **摄像头看到陌生面孔：** 它会提醒保安，而不只是在门口刷脸。
- **200 份求职申请：** 它自动整理，并保留以往的应聘者，随时可以再联系。
- **周五下午：** 它告诉您周一谁不在，方便提前平衡产线。
- **发薪日：** 工资单在线审批，从公司银行账户发放，不用再邮件传 Excel。
真正新的是由谁来做这些事：您的人事团队，还是 Yai。这四件里，哪一件您的团队还在手工做？`,
  ja: `おっしゃる通りです。従業員記録、休暇、給与明細は、どの人事システムでも似ています。では、いまのシステムで試してみてください。次の四つがもうできているなら、買う必要はありません。
- **カメラに知らない顔：** 入口のスキャンだけでなく、警備に知らせる。
- **200 件の応募：** 自動で整理し、過去の応募者にもまた声をかけられる。
- **金曜の午後：** 月曜に誰がいないかが分かり、ラインを調整できる。
- **給料日：** 給与をオンラインで承認し、会社の銀行口座から支払う。Excel のメールは不要。
新しいのは、この仕事を誰がするかです。人事チームか、Yai か。四つのうち、いまも手作業なのはどれですか？`,
  ko: `맞는 말씀입니다. 직원 기록, 휴가, 급여명세서는 어느 인사 시스템이나 비슷합니다. 그럼 지금 쓰시는 시스템을 시험해 보세요. 아래 네 가지를 이미 하고 있다면 사실 필요가 없습니다.
- **카메라에 모르는 얼굴:** 출입구 스캔만이 아니라 보안 담당자에게 알려 줍니다.
- **지원서 200장:** 알아서 정리하고, 지난 지원자도 남겨 두어 다시 연락할 수 있습니다.
- **금요일 오후:** 월요일에 누가 없는지 보여 주어 라인을 미리 조정합니다.
- **급여일:** 온라인으로 승인하고 회사 은행 계좌에서 지급합니다. Excel 메일은 없습니다.
새로운 점은 이 일을 누가 하느냐입니다. 인사팀인지, Yai인지. 네 가지 중 아직 손으로 하는 일은 무엇인가요?`,
  bn: `ঠিক বলেছেন। কর্মীর তথ্য, ছুটি আর পেস্লিপ সব HR সিস্টেমেই প্রায় একই রকম। তাহলে আপনারটা পরীক্ষা করুন: এই চারটি কাজ যদি আগেই করে, তবে কেনার দরকার নেই।
- **ক্যামেরায় অচেনা মুখ:** শুধু গেটে স্ক্যান নয়, নিরাপত্তাকে জানায়।
- **200টি চাকরির আবেদন:** সাজিয়ে দেয়, আর আগের প্রার্থীদের রেখে দেয় যাতে আবার ডাকা যায়।
- **শুক্রবার বিকেল:** সোমবার কে থাকবে না তা দেখায়, যাতে লাইন ব্যালেন্স করা যায়।
- **বেতনের দিন:** বেতনের বিল অনলাইনে অনুমোদন হয়ে কোম্পানির ব্যাংক অ্যাকাউন্ট থেকে যায়, Excel ইমেইল ছাড়াই।
নতুন বিষয় হলো কাজটা কে করে: আপনার HR টিম, নাকি Yai। চারটির মধ্যে কোনটি এখনও হাতে করেন?`,
  hi: `आपकी बात सही है। कर्मचारी रिकॉर्ड, छुट्टी और पेस्लिप हर HR सिस्टम में एक जैसे दिखते हैं। तो अपने सिस्टम को परखिए: अगर वह ये चार काम पहले से करता है, तो आपको खरीदने की ज़रूरत नहीं।
- **कैमरे पर अनजान चेहरा:** सिर्फ़ गेट पर स्कैन नहीं, सुरक्षा को चेतावनी देता है।
- **नौकरी के 200 आवेदन:** उन्हें छाँटता है, और पुराने उम्मीदवारों को रखता है ताकि फिर बुला सकें।
- **शुक्रवार की दोपहर:** दिखाता है कि सोमवार को कौन नहीं आएगा, ताकि लाइन बैलेंस हो सके।
- **वेतन का दिन:** सैलरी बिल ऑनलाइन मंज़ूर होता है और कंपनी के बैंक खाते से भुगतान होता है, Excel ईमेल के बिना।
नई बात यह है कि यह काम कौन करता है: आपकी HR टीम, या Yai। इन चार में से कौन सा काम आपकी टीम अब भी हाथ से करती है?`,
  vi: `Bạn nói đúng. Hồ sơ nhân viên, nghỉ phép và phiếu lương thì hệ thống nhân sự nào cũng giống nhau. Vậy hãy thử hệ thống của bạn: nếu nó đã làm được bốn việc này, bạn không cần mua.
- **Khuôn mặt lạ trên camera:** báo cho bảo vệ, không chỉ quét ở cổng.
- **200 hồ sơ xin việc:** tự sắp xếp, và giữ lại ứng viên cũ để gọi lại.
- **Chiều thứ Sáu:** cho biết thứ Hai ai vắng, để bạn cân bằng chuyền.
- **Ngày trả lương:** bảng lương duyệt trực tuyến và trả từ tài khoản ngân hàng công ty, không gửi Excel qua email.
Điểm mới là ai làm những việc này: phòng nhân sự của bạn, hay Yai. Trong bốn việc, việc nào đội của bạn vẫn làm bằng tay?`,
  tl: `Tama ka. Halos pare-pareho ang records, leave at payslip sa lahat ng HR system. Kaya subukan ang sa inyo: kung ginagawa na nito ang apat na ito, hindi ninyo kailangang bumili.
- **Hindi kilalang mukha sa camera:** binabalaan ang security, hindi lang scan sa gate.
- **200 aplikasyon:** inaayos nito, at itinatago ang mga dating aplikante para matawagan ulit.
- **Biyernes ng hapon:** ipinapakita kung sino ang wala sa Lunes, para mabalanse ang mga linya.
- **Araw ng sahod:** online ang pag-apruba at binabayaran mula sa bank account ng kumpanya, walang Excel sa email.
Ang bago ay kung sino ang gumagawa nito: ang HR team ninyo, o si Yai. Alin sa apat ang mano-mano pa rin sa inyo?`,
  ms: `Betul. Rekod pekerja, cuti dan slip gaji nampak sama dalam semua sistem HR. Jadi uji sistem anda: jika ia sudah buat empat perkara ini, anda tidak perlu membeli.
- **Wajah tidak dikenali pada kamera:** ia memberi amaran kepada pengawal, bukan sekadar imbasan di pintu.
- **200 permohonan kerja:** ia menyusunnya, dan menyimpan pemohon lama supaya boleh dihubungi semula.
- **Petang Jumaat:** ia menunjukkan siapa yang tiada pada hari Isnin, supaya barisan pengeluaran boleh diimbangkan.
- **Hari gaji:** bil gaji diluluskan dalam talian dan dibayar dari akaun bank syarikat, tanpa Excel melalui e-mel.
Yang baharu ialah siapa yang membuat kerja ini: pasukan HR anda, atau Yai. Antara empat ini, yang mana masih dibuat secara manual?`,
};
export const hrDoubt = (lang: ChatLang) => DOUBT_SAY[lang];
export const saidDoubt = (yai: string) => Object.values(DOUBT_SAY).some((t) => yai.startsWith(t.slice(0, 30)));

const or = (xs: string[], sep: string, last: string) => (xs.length > 1 ? xs.slice(0, -1).join(sep) + last + xs[xs.length - 1] : xs[0]);
type Say = { sep: string; or: string; known: string; none: string; rest: string };
const SAY: Record<ChatLang, Say> = {
  en: { sep: ", ", or: " or ",
    known: "You may know {s}, or a ZKTeco face machine with Excel.", none: "You may have an HR program, or a ZKTeco face machine with Excel.",
    rest: `They usually record: one scan at the gate, then reports. Yai does the work with you:
- **Attendance and security:** Ai vision on your cameras knows your registered workers, helps check a missed scan, and warns security about an unknown face.
- **Hiring:** the HR agent designs the job ad with an apply link, sorts the applications, and keeps past applicants so you can call them back.
- **Leave and absence:** workers ask for leave on their phone and supervisors approve it, so you see early who will be away on Monday and can balance the lines.
- **Payroll:** the salary bill is approved online and paid from your business bank account. Head office asks the HR agent instead of emailing Excel.
One factory grew from 1,000 to 3,000 workers with the same 4 people in HR.
Which system do you use today?` },
  km: { sep: " ", or: " ឬ ",
    known: "អ្នកប្រហែលជាស្គាល់ {s} ឬម៉ាស៊ីនស្កេនមុខ ZKTeco ជាមួយ Excel។", none: "អ្នកប្រហែលជាមានកម្មវិធី HR ឬម៉ាស៊ីនស្កេនមុខ ZKTeco ជាមួយ Excel។",
    rest: `ជាធម្មតា ប្រព័ន្ធទាំងនេះគ្រាន់តែកត់ត្រា៖ ស្កេនម្តងនៅច្រកចូល រួចចេញរបាយការណ៍។ Yai ជួយធ្វើការងារជាមួយអ្នក៖
- **វត្តមាន និងសន្តិសុខ៖** Ai មើលតាមកាមេរ៉ា ស្គាល់កម្មករដែលបានចុះឈ្មោះ ជួយពិនិត្យពេលភ្លេចស្កេន ហើយជូនដំណឹងសន្តិសុខពេលឃើញមុខមិនស្គាល់។
- **ការជ្រើសរើសបុគ្គលិក៖** ភ្នាក់ងារ HR រចនាប្រកាសការងារជាមួយតំណដាក់ពាក្យ តម្រៀបពាក្យសុំ ហើយរក្សាទុកបេក្ខជនចាស់ៗ ដើម្បីហៅមកវិញបាន។
- **ច្បាប់ឈប់សម្រាក និងអវត្តមាន៖** កម្មករសុំច្បាប់តាមទូរស័ព្ទ ប្រធានក្រុមអនុម័ត ដូច្នេះអ្នកដឹងមុនថាថ្ងៃចន្ទនរណាអវត្តមាន ហើយអាចរៀបចំខ្សែផលិតកម្មឱ្យមានតុល្យភាព។
- **ប្រាក់ខែ៖** បញ្ជីប្រាក់ខែត្រូវបានអនុម័តតាមអនឡាញ ហើយបើកពីគណនីធនាគារអាជីវកម្មរបស់អ្នក។ ការិយាល័យកណ្តាលសួរភ្នាក់ងារ HR ជំនួសឱ្យការផ្ញើ Excel តាមអ៊ីមែល។
រោងចក្រមួយបានកើនពីកម្មករ 1,000 ទៅ 3,000 នាក់ ដោយនៅតែមានបុគ្គលិក HR 4 នាក់ដដែល។
សព្វថ្ងៃអ្នកប្រើប្រព័ន្ធមួយណា?` },
  zh: { sep: "、", or: " 或 ",
    known: "您可能用过 {s}，或者 ZKTeco（中控）人脸机加 Excel。", none: "您可能有一套人事软件，或者 ZKTeco（中控）人脸机加 Excel。",
    rest: `这些系统通常只是记录：门口刷一次脸，然后出报表。Yai 会和您一起把事情做完：
- **考勤与安保：**摄像头上的 Ai 视觉认得已登记的员工，漏打卡时帮忙核对，看到陌生面孔会提醒保安。
- **招聘：**HR 智能体设计带申请链接的招聘海报，整理收到的申请，并保留以往的应聘者，需要时可以再联系。
- **请假与缺勤：**工人用手机请假，主管审批，您可以提前知道周一谁不在，及时调整产线平衡。
- **工资：**工资单在线审批，从公司的银行账户直接发放。总部直接问 HR 智能体，不用再邮件传 Excel。
有一家工厂从 1,000 人增长到 3,000 人，人事部仍然是原来的 4 个人。
您现在用的是哪一套系统？` },
  ja: { sep: "、", or: " や ",
    known: "{s}、または ZKTeco の顔認証機と Excel をご存じかもしれません。", none: "人事ソフト、または ZKTeco の顔認証機と Excel をお使いかもしれません。",
    rest: `こうした仕組みは、入口で一度スキャンして集計する「記録」が中心です。Yai は仕事そのものを一緒に進めます。
- **勤怠と警備：** カメラの Ai が登録済みの従業員を見分け、打刻漏れの確認を助け、知らない顔があれば警備に知らせます。
- **採用：** HR エージェントが応募リンク付きの求人広告を作り、応募を整理します。過去の応募者も残るので、後から声をかけられます。
- **休暇と欠勤：** 従業員はスマホで休暇を申請し、上司が承認します。月曜に誰がいないかが早く分かり、ラインの調整ができます。
- **給与：** 給与はオンラインで承認し、会社の銀行口座から支払います。本社は Excel をメールする代わりに HR エージェントに聞けます。
ある工場は 1,000 人から 3,000 人に増えましたが、人事は同じ 4 人のままです。
いまはどのシステムをお使いですか？` },
  ko: { sep: ", ", or: " 또는 ",
    known: "{s}, 아니면 ZKTeco 얼굴 인식기와 Excel을 아실 수도 있겠네요.", none: "인사 프로그램이나 ZKTeco 얼굴 인식기와 Excel을 쓰고 계실 수도 있겠네요.",
    rest: `이런 시스템은 보통 기록만 합니다. 출입구에서 한 번 스캔하고 보고서를 냅니다. Yai는 일을 함께 합니다.
- **근태와 보안:** 카메라의 Ai가 등록된 직원을 알아보고, 누락된 출근 기록 확인을 돕고, 모르는 얼굴이 보이면 보안 담당자에게 알립니다.
- **채용:** HR 에이전트가 지원 링크가 있는 채용 공고를 만들고 지원서를 정리합니다. 지난 지원자도 남아 있어 다시 연락할 수 있습니다.
- **휴가와 결근:** 직원은 휴대폰으로 휴가를 신청하고 관리자가 승인합니다. 월요일에 누가 없는지 미리 알고 라인을 조정할 수 있습니다.
- **급여:** 급여를 온라인으로 승인하고 회사 은행 계좌에서 바로 지급합니다. 본사는 Excel을 메일로 주고받는 대신 HR 에이전트에게 물어봅니다.
한 공장은 1,000명에서 3,000명으로 커졌지만 인사팀은 그대로 4명입니다.
지금은 어떤 시스템을 쓰고 계세요?` },
  bn: { sep: ", ", or: " বা ",
    known: "আপনি হয়তো {s} চেনেন, অথবা Excel-এর সাথে ZKTeco ফেস মেশিন।", none: "আপনার হয়তো কোনো HR সফটওয়্যার আছে, অথবা Excel-এর সাথে ZKTeco ফেস মেশিন।",
    rest: `এগুলো সাধারণত শুধু রেকর্ড রাখে: গেটে একবার স্ক্যান, তারপর রিপোর্ট। Yai আপনার সাথে কাজটাই করে:
- **হাজিরা ও নিরাপত্তা:** ক্যামেরার Ai ভিশন নিবন্ধিত কর্মীদের চেনে, স্ক্যান বাদ গেলে যাচাইয়ে সাহায্য করে, আর অচেনা মুখ দেখলে নিরাপত্তাকে জানায়।
- **নিয়োগ:** HR এজেন্ট আবেদনের লিংকসহ চাকরির বিজ্ঞাপন বানায়, আবেদন সাজায়, আর আগের প্রার্থীদের রেখে দেয় যাতে আবার ডাকতে পারেন।
- **ছুটি ও অনুপস্থিতি:** কর্মীরা ফোনে ছুটি চান, সুপারভাইজার অনুমোদন করেন, তাই সোমবার কে থাকবে না তা আগেই জেনে লাইন ব্যালেন্স করতে পারেন।
- **বেতন:** বেতনের বিল অনলাইনে অনুমোদন হয় এবং আপনার ব্যবসায়িক ব্যাংক অ্যাকাউন্ট থেকে দেওয়া হয়। হেড অফিস Excel ইমেইল না করে HR এজেন্টকে জিজ্ঞেস করে।
একটি কারখানা 1,000 থেকে 3,000 কর্মী হয়েছে, HR-এ এখনও সেই 4 জনই।
এখন কোন সিস্টেম ব্যবহার করছেন?` },
  hi: { sep: ", ", or: " या ",
    known: "आप शायद {s} को जानते हों, या Excel के साथ ZKTeco फेस मशीन।", none: "आपके पास शायद कोई HR सॉफ़्टवेयर हो, या Excel के साथ ZKTeco फेस मशीन।",
    rest: `ये आम तौर पर सिर्फ़ रिकॉर्ड रखते हैं: गेट पर एक स्कैन, फिर रिपोर्ट। Yai आपके साथ काम करता है:
- **हाज़िरी और सुरक्षा:** कैमरों पर Ai विज़न पंजीकृत कर्मचारियों को पहचानता है, छूटे स्कैन की जाँच में मदद करता है, और अनजान चेहरा दिखे तो सुरक्षा को बताता है।
- **भर्ती:** HR एजेंट आवेदन लिंक वाला नौकरी का विज्ञापन बनाता है, आवेदन छाँटता है, और पुराने उम्मीदवारों को रखता है ताकि आप उन्हें फिर बुला सकें।
- **छुट्टी और अनुपस्थिति:** कर्मचारी फ़ोन पर छुट्टी माँगते हैं और सुपरवाइज़र मंज़ूर करते हैं, इसलिए सोमवार को कौन नहीं आएगा यह पहले पता चलता है और लाइन बैलेंस हो जाती है।
- **वेतन:** सैलरी बिल ऑनलाइन मंज़ूर होता है और आपके बिज़नेस बैंक खाते से भुगतान होता है। हेड ऑफ़िस Excel ईमेल करने के बजाय HR एजेंट से पूछता है।
एक फैक्ट्री 1,000 से 3,000 कर्मचारियों तक बढ़ी, HR में वही 4 लोग हैं।
आज आप कौन सा सिस्टम इस्तेमाल करते हैं?` },
  vi: { sep: ", ", or: " hoặc ",
    known: "Có thể bạn đã biết {s}, hoặc máy chấm công khuôn mặt ZKTeco kèm Excel.", none: "Có thể bạn đang có phần mềm nhân sự, hoặc máy chấm công khuôn mặt ZKTeco kèm Excel.",
    rest: `Các hệ thống này thường chỉ ghi lại: quét một lần ở cổng rồi ra báo cáo. Yai làm việc cùng bạn:
- **Chấm công và an ninh:** Ai nhìn qua camera nhận ra công nhân đã đăng ký, giúp kiểm tra khi quên quét, và báo bảo vệ khi thấy khuôn mặt lạ.
- **Tuyển dụng:** trợ lý HR thiết kế tin tuyển dụng kèm đường dẫn ứng tuyển, sắp xếp hồ sơ, và giữ lại ứng viên cũ để bạn gọi lại khi cần.
- **Nghỉ phép và vắng mặt:** công nhân xin nghỉ trên điện thoại, quản lý duyệt, nên bạn biết sớm thứ Hai ai vắng để cân bằng chuyền.
- **Lương:** bảng lương được duyệt trực tuyến và trả từ tài khoản ngân hàng của công ty. Văn phòng chính hỏi trợ lý HR thay vì gửi Excel qua email.
Một nhà máy đã tăng từ 1.000 lên 3.000 công nhân mà phòng nhân sự vẫn là 4 người đó.
Hiện nay bạn đang dùng hệ thống nào?` },
  tl: { sep: ", ", or: " o ",
    known: "Baka kilala mo ang {s}, o ZKTeco face machine na may Excel.", none: "Baka may HR program kayo, o ZKTeco face machine na may Excel.",
    rest: `Kadalasan, nagtatala lang ang mga iyon: isang scan sa gate, tapos report. Si Yai, kasama ninyo sa mismong trabaho:
- **Attendance at seguridad:** kilala ng Ai vision sa mga camera ang mga rehistradong manggagawa, tumutulong mag-check kapag may nalimutang scan, at nagbababala sa security kapag may mukhang hindi kilala.
- **Hiring:** ang HR agent ang nagdidisenyo ng job ad na may apply link, nag-aayos ng mga aplikasyon, at nagtatago ng mga dating aplikante para matawagan ulit.
- **Leave at pagliban:** sa phone humihingi ng leave ang manggagawa at supervisor ang nag-aapruba, kaya maaga ninyong alam kung sino ang wala sa Lunes at maibabalanse ang mga linya.
- **Payroll:** online ang pag-apruba ng salary bill at binabayaran mula sa business bank account ninyo. Nagtatanong ang head office sa HR agent sa halip na mag-email ng Excel.
May isang pabrikang lumaki mula 1,000 hanggang 3,000 manggagawa na iyon pa ring 4 na tao ang nasa HR.
Anong system ang gamit ninyo ngayon?` },
  ms: { sep: ", ", or: " atau ",
    known: "Anda mungkin kenal {s}, atau mesin wajah ZKTeco dengan Excel.", none: "Anda mungkin ada program HR, atau mesin wajah ZKTeco dengan Excel.",
    rest: `Biasanya sistem itu hanya merekod: satu imbasan di pintu, kemudian laporan. Yai membuat kerja bersama anda:
- **Kehadiran dan keselamatan:** Ai pada kamera kenal pekerja berdaftar, membantu menyemak imbasan yang tertinggal, dan memberi amaran kepada pengawal jika ada wajah yang tidak dikenali.
- **Pengambilan pekerja:** ejen HR mereka iklan kerja dengan pautan permohonan, menyusun permohonan, dan menyimpan pemohon lama supaya boleh dihubungi semula.
- **Cuti dan ketidakhadiran:** pekerja memohon cuti melalui telefon dan penyelia meluluskannya, jadi anda tahu awal siapa yang tiada pada hari Isnin dan boleh mengimbangkan barisan pengeluaran.
- **Gaji:** bil gaji diluluskan dalam talian dan dibayar dari akaun bank perniagaan anda. Ibu pejabat bertanya kepada ejen HR, tidak perlu menghantar Excel melalui e-mel.
Sebuah kilang berkembang daripada 1,000 kepada 3,000 pekerja dengan 4 orang HR yang sama.
Sistem mana yang anda guna sekarang?` },
};
export function hrCompare(lang: ChatLang, systems: string[]): string {
  const t = SAY[lang];
  return `${systems.length ? t.known.replace("{s}", or(systems, t.sep, t.or)) : t.none} ${t.rest}`;
}

/** For the M4, when the talk goes on from there. */
export const hrCompareTopic = (systems: string[], told: boolean): Topic => ({
  id: "hr-compare", keys: DIFF,
  text: `Yai HR next to the HR systems a factory may already have${systems.length ? ` (sold in the visitor's country: ${systems.join(", ")}; also ZKTeco face machines and Excel)` : " (an HR program, a ZKTeco face machine, Excel)"}. Those usually record: a face or finger scan at one machine or phone, then reports. What Yai adds: (1) Ai vision on the factory's cameras: it knows the registered workers, a missed scan can be checked against the camera before it is approved, and security is warned about a face it does not know. (2) Hiring: the HR agent designs the job ad, posts it with an apply link for Facebook or Telegram, reads and sorts the applications; interviews and onboarding follow in the same place, and past applicants stay in a talent pool to be called back. (3) Leave on the phone: every worker asks for leave in the mobile app and the supervisor approves it in the system; the requests feed the reports, so management can estimate absence for the coming week and balance the lines before Monday. Sudden absence without notice can go down, as long as supervisors keep the discipline. (4) Payroll: attendance and leave flow into it, the salary bill is approved online, and pay goes out from the factory's business bank account; workers then have a clear pay record, which can help them get services from the bank (do not name a bank or promise a benefit). (5) Accountants and head office ask the HR agent for figures, analysis and budget instead of paperwork and Excel by email. (6) One factory that uses Yai grew from 1,000 to 3,000 workers with the same 4 people in HR (do not name it, say no more about it). A person at the factory always decides. In the demo, open YHR: AI Cam, Recruitment, Apply Leave, Payroll Approval.
${told ? `HOW TO GO ON: the visitor has already read the points above, so never list them again. If they name their system: say it can stay while they start, do not criticise it or claim to know what it lacks, then tell in one or two sentences what one normal morning looks like with Yai (who is away is known before work starts because leave was asked on the phone, a missed scan is checked on the camera, the salary bill waits for approval online), and ask ONE question about how they do one of these today. If they see no difference: agree honestly that records, leave and payslips look alike in every system, say the difference is who does the work, prove it with ONE of the points told as a small story, and ask ONE question. If they say their system already does all of this: be glad for them and honest that HR alone is then no reason to change; the difference left is that in Yai, HR sits in one system with production, quality, machines, compliance and accounting, so an absence on Monday is seen by the line plan and the payroll at once; ask which department still runs on paper or Excel. Never say Yai is not the right fit. Statements first, then the question; never two choices in a question.` : "Lead with what is new here, not with a list of modules: records, contracts and leave exist in every HR system."}`,
});
