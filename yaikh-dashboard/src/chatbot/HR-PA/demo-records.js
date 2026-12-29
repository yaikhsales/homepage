/* HR PA on the HR demo's own people (Gamini 2026-12-28: "Yes, match them").
 *
 * The HR demo (src/yhr/demo) keeps one set of sample data in this browser: the 370 people of TEST FACTORY CO LTD and what visitors do with them.
 * The HR PA reads that same store here, so its chat, chips and Task list say what the cards say, and follow at once when
 * HR approves something. Written in the asker's language (en · km · zh · vi · tl · ms), no model and no server read.
 *   demoAnswer(raw, ctx) → { text, link }  the answer
 *                          { keep: true }  a subject with its own checked page: laws, HR Compliance Hub, Speak Up, leave and pay rules
 *                          null            no record for it: hr-pa.js asks the M4 with demoFacts()
 *   demoFeed(server)     → the Task view: the demo's waiting items, plus the HR Compliance Hub's own tasks
 * The old HR pages keep their own records, so the PA still reads those while one of them is on screen (isOldHrPage).
 * Since 2026-12-29 the YHR home opens those full pages, so the PA reads their records everywhere (usesFull), except on a short
 * screen or when "Quick demo" is chosen. Subjects only the short screens have (SHORT_ONLY) are answered from here in both. */
import {
  getHr, today, addDays, active, dayState, scanOf, lastWorkDays, alOf, person, ymOf, ymAdd, payLines, totalsOf, otPay, nssfFor, isWork,
  SHIFTS, DEPTS, pending, evalAvg, evalWho, leaveDaysIn,
} from "../../yhr/demo/store";
import { CARDS } from "../../yhr/demo/cards";
import { readMode } from "../../yhr/demo/full";
import { dShort, ymName, usd, countBy, monthIn, lineOf, openLink } from "../pa-skill-kit";
import { getPaPageContext } from "../page-context";
import { HR_WORDS as W, deptOf, kindOf, personIn } from "./hr-skills";
import { isLawQuestion } from "./legal-docs-skill";
import { ministryKind, tr } from "./ministry-skill";

/* ---------------- words: en, km, zh, vi, tl, ms ---------------- */
const IDX = { en: 0, km: 1, zh: 2, vi: 3, tl: 4, ms: 5 };
const X = {
  head: ["Headcount", "ចំនួនបុគ្គលិក", "在职人数", "Số nhân viên", "Bilang ng empleyado", "Bilangan pekerja"],
  people: ["people", "នាក់", "人", "người", "tao", "orang"], female: ["female", "ស្រី", "女", "nữ", "babae", "perempuan"], male: ["male", "ប្រុស", "男", "nam", "lalaki", "lelaki"],
  bydept: ["By department", "តាមផ្នែក", "按部门", "Theo phòng ban", "Ayon sa departamento", "Mengikut jabatan"], contract: ["Contract", "កិច្ចសន្យា", "合同", "Hợp đồng", "Kontrata", "Kontrak"],
  joined: ["New joiners (last 30 days)", "បុគ្គលិកថ្មី (៣០ ថ្ងៃចុងក្រោយ)", "新员工（最近 30 天）", "Nhân viên mới (30 ngày qua)", "Mga bagong empleyado (huling 30 araw)", "Pekerja baru (30 hari lepas)"],
  started: ["started", "ចូលធ្វើការ", "入职", "bắt đầu", "nagsimula", "mula kerja"], leader: ["Leader", "ប្រធាន", "上级", "Quản lý", "Lider", "Ketua"], shift: ["Shift", "វេន", "班次", "Ca", "Shift", "Syif"],
  none: ["none", "គ្មាน", "无", "không có", "wala", "tiada"], more: ["more", "ទៀត", "更多", "nữa", "pa", "lagi"],
  att: ["Attendance", "វត្តមាន", "考勤", "Chấm công", "Attendance", "Kehadiran"], atwork: ["at work", "មកធ្វើការ", "在岗", "đi làm", "pumasok", "bekerja"], of: ["of", "ក្នុងចំណោម", "/", "trên", "sa", "daripada"],
  present: ["Present", "មានវត្តមាន", "出勤", "Có mặt", "Present", "Hadir"], late: ["Late", "យឺត", "迟到", "Đi muộn", "Huli", "Lewat"], leave: ["On leave", "ឈប់សម្រាក", "请假", "Nghỉ phép", "Naka-leave", "Bercuti"],
  absent: ["Absent", "អវត្តមាន", "缺勤", "Vắng mặt", "Liban", "Tidak hadir"], miss: ["Missing scan", "ខ្វះការស្កេន", "漏打卡", "Thiếu lần quét", "Kulang na scan", "Imbasan tertinggal"], noscan: ["No scan yet", "មិនទាន់ស្កេន", "尚未打卡", "Chưa quét", "Wala pang scan", "Belum imbas"],
  soon: ["Starts later", "មិនទាន់ចូលធ្វើការ", "尚未入职", "Chưa bắt đầu làm", "Magsisimula pa lang", "Belum mula kerja"],
  dayoff: ["Day off", "ថ្ងៃឈប់", "休息日", "Ngày nghỉ", "Day off", "Hari rehat"], early: ["Left early", "ចេញមុនម៉ោង", "早退", "Về sớm", "Umalis nang maaga", "Balik awal"],
  in: ["in", "ចូល", "上班", "vào", "pasok", "masuk"], out: ["out", "ចេញ", "下班", "ra", "labas", "keluar"], last10: ["last 10 working days", "១០ ថ្ងៃធ្វើការចុងក្រោយ", "最近 10 个工作日", "10 ngày làm việc gần nhất", "huling 10 araw ng trabaho", "10 hari kerja lepas"], today: ["Today", "ថ្ងៃនេះ", "今天", "Hôm nay", "Ngayon", "Hari ini"],
  scans: ["Missing attendance to review", "វត្តមានខ្វះត្រូវពិនិត្យ", "待审核的漏打卡", "Chấm công thiếu cần xem", "Kulang na attendance na susuriin", "Kehadiran tertinggal untuk disemak"], camok: ["AI Cam checked", "AI Cam បានពិនិត្យ", "AI Cam 已查看", "Đã xem AI Cam", "Na-check sa AI Cam", "AI Cam disemak"], camno: ["AI Cam not checked yet", "មិនទាន់ពិនិត្យ AI Cam", "尚未查看 AI Cam", "Chưa xem AI Cam", "Hindi pa na-check sa AI Cam", "AI Cam belum disemak"],
  lvwait: ["Leave requests to approve", "សំណើច្បាប់រង់ចាំអនុម័ត", "待批请假", "Đơn nghỉ phép chờ duyệt", "Mga leave na aaprubahan", "Permohonan cuti untuk diluluskan"], lvon: ["On leave", "កំពុងឈប់សម្រាក", "请假中", "Đang nghỉ phép", "Naka-leave", "Sedang bercuti"], lvmon: ["Approved leave", "ច្បាប់បានអនុម័ត", "已批请假", "Nghỉ phép đã duyệt", "Aprubadong leave", "Cuti diluluskan"],
  al: ["Annual leave", "ច្បាប់ប្រចាំឆ្នាំ", "年假", "Phép năm", "Annual leave", "Cuti tahunan"], left: ["left", "នៅសល់", "剩余", "còn lại", "natitira", "baki"], used: ["used", "បានប្រើ", "已用", "đã dùng", "nagamit", "digunakan"], entitled: ["entitled", "មានសិទ្ធិ", "应有", "được hưởng", "karapatan", "kelayakan"], days: ["days", "ថ្ងៃ", "天", "ngày", "araw", "hari"], low: ["2 days or less left", "នៅសល់ 2 ថ្ងៃ ឬតិចជាង", "剩余 2 天或以下", "còn 2 ngày trở xuống", "2 araw o mas kaunti ang natitira", "baki 2 hari atau kurang"],
  lowest: ["Lowest balance", "សមតុល្យទាបបំផុត", "余额最少", "Số dư thấp nhất", "Pinakamababang balanse", "Baki terendah"], total: ["Total", "សរុប", "合计", "Tổng", "Kabuuan", "Jumlah"], reqs: ["Requests", "សំណើ", "申请", "Đơn", "Mga request", "Permohonan"],
  ot: ["Overtime", "ម៉ោងបន្ថែម", "加班", "Tăng ca", "Overtime", "Kerja lebih masa"], otwait: ["Overtime requests to approve", "សំណើម៉ោងបន្ថែមរង់ចាំអនុម័ត", "待批加班", "Yêu cầu tăng ca chờ duyệt", "Mga overtime na aaprubahan", "Kerja lebih masa untuk diluluskan"], cost: ["cost", "ចំណាយ", "费用", "chi phí", "gastos", "kos"], appr: ["Approved", "បានអនុម័ត", "已批准", "Đã duyệt", "Aprubado", "Diluluskan"],
  pay: ["Payroll", "បៀវត្សរ៍", "工资", "Bảng lương", "Payroll", "Gaji"], slip: ["Payslip", "ប័ណ្ណប្រាក់ខែ", "工资单", "Phiếu lương", "Payslip", "Slip gaji"], earned: ["Earned", "ទទួលបាន", "应发", "Thu nhập", "Kinita", "Pendapatan"], ded: ["Deductions", "កាត់", "扣款", "Khấu trừ", "Mga kaltas", "Potongan"], adv: ["Paid on the 25th", "បើកនៅថ្ងៃទី 25", "25 日已发", "Trả ngày 25", "Binayad sa ika-25", "Dibayar pada 25hb"], net: ["To pay", "ត្រូវបើក", "应付", "Còn phải trả", "Babayaran", "Untuk dibayar"], payday: ["Pay day", "ថ្ងៃបើកប្រាក់", "发薪日", "Ngày trả lương", "Araw ng sahod", "Hari gaji"],
  basic: ["Basic", "ប្រាក់គោល", "基本工资", "Lương cơ bản", "Basic", "Gaji pokok"], allow: ["Allowances", "ប្រាក់ឧបត្ថម្ភ", "津贴", "Phụ cấp", "Mga allowance", "Elaun"], tos: ["Tax on salary", "ពន្ធលើប្រាក់បៀវត្សរ៍", "工资税", "Thuế tiền lương", "Buwis sa sahod", "Cukai gaji"], payers: ["people pay it", "នាក់បង់", "人缴纳", "người nộp", "ang nagbabayad", "orang membayar"], months: ["The demo keeps payroll for", "ការសាកល្បងរក្សាបៀវត្សរ៍សម្រាប់", "演示保留的工资月份", "Bản demo giữ bảng lương của", "Ang demo ay may payroll para sa", "Demo menyimpan gaji bagi"],
  draft: ["Draft, not calculated yet", "សេចក្តីព្រាង មិនទាន់គណនា", "草稿，尚未计算", "Bản nháp, chưa tính", "Draft, hindi pa nakalkula", "Draf, belum dikira"], calc: ["Calculated, waiting for approval", "បានគណនា រង់ចាំអនុម័ត", "已计算，待批准", "Đã tính, chờ duyệt", "Nakalkula, naghihintay ng apruba", "Dikira, menunggu kelulusan"], slipno: ["The payslip opens after payroll is approved.", "ប័ណ្ណប្រាក់ខែបើកបន្ទាប់ពីអនុម័តបៀវត្សរ៍។", "工资批准后才能查看工资单。", "Phiếu lương mở sau khi bảng lương được duyệt.", "Magbubukas ang payslip kapag aprubado na ang payroll.", "Slip gaji dibuka selepas gaji diluluskan."],
  nssf: ["NSSF", "ប.ស.ស", "NSSF 社保", "NSSF", "NSSF", "NSSF"], emp: ["Employees pay", "បុគ្គលិកបង់", "员工缴纳", "Nhân viên đóng", "Bayad ng empleyado", "Pekerja bayar"], fac: ["Factory pays", "រោងចក្របង់", "工厂缴纳", "Nhà máy đóng", "Bayad ng pabrika", "Kilang bayar"], toreg: ["To register", "ត្រូវចុះបញ្ជី", "待登记", "Cần đăng ký", "Irerehistro", "Untuk didaftar"],
  entries: ["Benefits and deductions", "អត្ថប្រយោជន៍ និងការកាត់", "福利与扣款", "Phúc lợi và khấu trừ", "Mga benepisyo at kaltas", "Faedah dan potongan"], ben: ["benefit", "អត្ថប្រយោជន៍", "福利", "phúc lợi", "benepisyo", "faedah"], dd: ["deduction", "ការកាត់", "扣款", "khấu trừ", "kaltas", "potongan"], bypos: ["Basic pay by position", "ប្រាក់គោលតាមមុខតំណែង", "各职位基本工资", "Lương cơ bản theo chức danh", "Basic ayon sa posisyon", "Gaji pokok mengikut jawatan"], att10: ["attendance", "វត្តមាន", "全勤", "chuyên cần", "attendance", "kehadiran"], trans: ["transport", "ធ្វើដំណើរ", "交通", "đi lại", "transport", "pengangkutan"], meal: ["meal", "អាហារ", "餐补", "ăn", "pagkain", "makan"], sen: ["seniority", "អតីតភាព", "工龄", "thâm niên", "seniority", "kekananan"],
  rec: ["Recruitment", "ការជ្រើសរើស", "招聘", "Tuyển dụng", "Recruitment", "Pengambilan"], appl: ["applicants", "បេក្ខជន", "名应聘者", "ứng viên", "aplikante", "calon"], con: ["Contracts in Contract Center", "កិច្ចសន្យាក្នុង Contract Center", "合同中心的合同", "Hợp đồng trong Contract Center", "Mga kontrata sa Contract Center", "Kontrak dalam Contract Center"], signed: ["signed", "បានចុះហត្ថលេខា", "已签", "đã ký", "napirmahan", "ditandatangani"], tosign: ["to sign", "ត្រូវចុះហត្ថលេខា", "待签", "chờ ký", "pipirmahan", "untuk ditandatangani"], ends: ["ends", "ផុតកំណត់", "到期", "hết hạn", "matatapos", "tamat"], noend: ["no end date", "គ្មានថ្ងៃផុតកំណត់", "无固定期限", "không thời hạn", "walang petsa ng pagtatapos", "tiada tarikh tamat"], endin: ["Contracts ending", "កិច្ចសន្យាផុតកំណត់", "到期合同", "Hợp đồng hết hạn", "Mga kontratang matatapos", "Kontrak tamat"],
  res: ["Resign requests", "សំណើលាលែង", "辞职申请", "Đơn nghỉ việc", "Mga resign request", "Permohonan berhenti"], lastday: ["last day", "ថ្ងៃចុងក្រោយ", "最后工作日", "ngày cuối", "huling araw", "hari terakhir"], wait: ["waiting", "រង់ចាំ", "待处理", "đang chờ", "naghihintay", "menunggu"], nores: ["has no resign request", "មិនមានសំណើលាលែងទេ", "没有辞职申请", "không có đơn nghỉ việc", "ay walang resign request", "tiada permohonan berhenti"],
  id: ["ID cards", "កាតបុគ្គលិក", "工牌", "Thẻ nhân viên", "Mga ID card", "Kad pekerja"], issued: ["issued", "បានចេញ", "已发放", "đã cấp", "naibigay", "dikeluarkan"], toprint: ["to print", "ត្រូវបោះពុម្ព", "待打印", "cần in", "ipi-print", "untuk dicetak"], face: ["Face ID", "Face ID", "人脸识别", "Face ID", "Face ID", "Face ID"], enrolled: ["enrolled", "បានចុះឈ្មោះ", "已录入", "đã đăng ký", "naka-enroll", "didaftarkan"], toenrol: ["to enrol", "ត្រូវចុះឈ្មោះ", "待录入", "cần đăng ký", "ie-enroll", "untuk didaftarkan"],
  ev: ["Evaluations", "ការវាយតម្លៃ", "绩效评估", "Đánh giá", "Mga ebalwasyon", "Penilaian"], score: ["score", "ពិន្ទុ", "得分", "điểm", "iskor", "skor"], warn: ["Warnings", "ការព្រមាន", "警告", "Cảnh cáo", "Mga babala", "Amaran"], ack: ["employee has read it", "បុគ្គលិកបានអាន", "员工已阅", "nhân viên đã đọc", "nabasa ng empleyado", "pekerja telah membaca"],
  tr: ["Training", "ការបណ្តុះបណ្តាល", "培训", "Đào tạo", "Training", "Latihan"], planned: ["planned", "បានគ្រោង", "已安排", "đã lên lịch", "nakaplano", "dirancang"], done: ["done", "រួចរាល់", "已完成", "đã xong", "tapos na", "selesai"], who: ["invited", "បានអញ្ជើញ", "已邀请", "được mời", "inimbitahan", "dijemput"],
  hol: ["Next public holidays", "ថ្ងៃឈប់សម្រាកបន្ទាប់", "接下来的节假日", "Ngày lễ sắp tới", "Mga susunod na holiday", "Cuti umum akan datang"], tocheck: ["wait for the official calendar", "រង់ចាំប្រតិទិនផ្លូវការ", "待官方日历确认", "chờ lịch chính thức", "hintayin ang opisyal na kalendaryo", "tunggu kalendar rasmi"], sh: ["Shifts", "វេន", "班次", "Ca làm", "Mga shift", "Syif"],
  temp: ["Temporary worker requests", "សំណើកម្មករបណ្តោះអាសន្ន", "临时工申请", "Yêu cầu lao động tạm", "Mga request sa pansamantalang manggagawa", "Permohonan pekerja sementara"], team: ["Team", "ក្រុម", "团队", "Nhóm", "Team", "Pasukan"], org: ["Structure", "រចនាសម្ព័ន្ធ", "组织结构", "Cơ cấu", "Istruktura", "Struktur"], pos: ["Positions", "មុខតំណែង", "职位", "Chức danh", "Mga posisyon", "Jawatan"],
  approver: ["Who approves", "អ្នកអនុម័ត", "审批人", "Người duyệt", "Sino ang nag-aapruba", "Siapa meluluskan"], rep: ["HR report", "របាយការណ៍ HR", "人事报告", "Báo cáo nhân sự", "HR report", "Laporan HR"], gone: ["left the company", "បានចាកចេញ", "已离职", "đã nghỉ việc", "umalis na", "telah berhenti"], newm: ["New this month", "ថ្មីខែនេះ", "本月新增", "Mới trong tháng", "Bago ngayong buwan", "Baharu bulan ini"], y12: ["joined in the last 12 months", "ចូលធ្វើការក្នុង 12 ខែចុងក្រោយ", "最近 12 个月入职", "vào làm trong 12 tháng qua", "sumali sa huling 12 buwan", "menyertai dalam 12 bulan lepas"],
  tasks: ["Tasks", "កិច្ចការ", "待办", "Công việc", "Mga gawain", "Tugasan"], toapp: ["To approve", "រង់ចាំការអនុម័ត", "待审批", "Chờ duyệt", "Aaprubahan", "Untuk diluluskan"], todo: ["To do", "ត្រូវធ្វើ", "待处理", "Cần làm", "Gagawin", "Perlu dibuat"], log: ["Latest activity", "សកម្មភាពថ្មីៗ", "最近动态", "Hoạt động gần đây", "Pinakabagong aktibidad", "Aktiviti terkini"],
  here: ["You are on", "អ្នកនៅលើទំព័រ", "您所在页面", "Bạn đang ở", "Nasa pahina ka ng", "Anda berada di"],
  // {n} people, {x} what was asked
  nodata: ["The HR demo has no records for that. It holds {n} people with their attendance, leave, overtime, payroll, contracts, recruitment, training and resign requests.", "ការសាកល្បង HR មិនមានកំណត់ត្រាសម្រាប់រឿងនេះទេ។ វាមានបុគ្គលិក {n} នាក់ ជាមួយវត្តមាន ច្បាប់ ម៉ោងបន្ថែម បៀវត្សរ៍ កិច្ចសន្យា ការជ្រើសរើស ការបណ្តុះបណ្តាល និងសំណើលាលែង។", "人事演示中没有这方面的记录。演示包含 {n} 名员工的考勤、请假、加班、工资、合同、招聘、培训和辞职申请。", "Bản demo nhân sự không có hồ sơ về việc này. Bản demo có {n} người cùng chấm công, nghỉ phép, tăng ca, bảng lương, hợp đồng, tuyển dụng, đào tạo và đơn nghỉ việc.", "Walang rekord ang HR demo para rito. Mayroon itong {n} tao kasama ang attendance, leave, overtime, payroll, kontrata, recruitment, training at resign request nila.", "Demo HR tiada rekod untuk perkara itu. Ia mempunyai {n} orang dengan kehadiran, cuti, kerja lebih masa, gaji, kontrak, pengambilan, latihan dan permohonan berhenti."],
  noone: ["{x} is not one of the {n} people in the HR demo.", "{x} មិនមែនជាបុគ្គលិកម្នាក់ក្នុងចំណោម {n} នាក់នៃការសាកល្បង HR ទេ។", "{x} 不在人事演示的 {n} 名员工中。", "{x} không có trong {n} người của bản demo nhân sự.", "Wala si {x} sa {n} tao ng HR demo.", "{x} bukan salah seorang daripada {n} orang dalam demo HR."],
  noplace: ["The HR demo has no {x}. It has", "ការសាកល្បង HR មិនមាន {x} ទេ។ វាមាន", "人事演示中没有 {x}。现有", "Bản demo nhân sự không có {x}. Có", "Walang {x} sa HR demo. Mayroon itong", "Demo HR tiada {x}. Yang ada"],
  which: ["Which one do you mean?", "តើអ្នកចង់សួរអំពីនរណា?", "您指的是哪一位？", "Bạn muốn hỏi ai?", "Sino ang tinutukoy mo?", "Siapa yang anda maksudkan?"],
  asw: ["Viewing as a worker: {x}. I now show only your own payslip, leave, attendance and contract. Say \"view as HR\" to switch back.", "កំពុងមើលជាកម្មករ៖ {x}។ ឥឡូវខ្ញុំបង្ហាញតែប័ណ្ណប្រាក់ខែ ច្បាប់ វត្តមាន និងកិច្ចសន្យារបស់អ្នក។ សរសេរ \"view as HR\" ដើម្បីត្រឡប់វិញ។", "以员工身份查看：{x}。现在只显示您自己的工资单、请假、考勤和合同。输入 \"view as HR\" 可切换回来。", "Đang xem với tư cách nhân viên: {x}. Tôi chỉ hiển thị phiếu lương, nghỉ phép, chấm công và hợp đồng của bạn. Gõ \"view as HR\" để quay lại.", "Tinitingnan bilang manggagawa: {x}. Sariling payslip, leave, attendance at kontrata mo lang ang ipapakita ko. I-type ang \"view as HR\" para bumalik.", "Melihat sebagai pekerja: {x}. Saya hanya tunjukkan slip gaji, cuti, kehadiran dan kontrak anda. Taip \"view as HR\" untuk kembali."],
  ashr: ["Viewing as HR: every person and department is visible.", "កំពុងមើលជា HR៖ អាចមើលឃើញបុគ្គលិក និងផ្នែកទាំងអស់។", "以人事身份查看：可查看所有员工和部门。", "Đang xem với tư cách nhân sự: thấy mọi người và mọi phòng ban.", "Tinitingnan bilang HR: nakikita ang lahat ng tao at departamento.", "Melihat sebagai HR: semua orang dan jabatan kelihatan."],
  deny: ["As a worker you can only see your own records. Ask about your payslip, leave balance, attendance or contract.", "ក្នុងនាមជាកម្មករ អ្នកអាចមើលបានតែកំណត់ត្រារបស់ខ្លួនឯងប៉ុណ្ណោះ។ សូមសួរអំពីប័ណ្ណប្រាក់ខែ សមតុល្យច្បាប់ វត្តមាន ឬកិច្ចសន្យារបស់អ្នក។", "作为员工，您只能查看自己的记录。可以询问您的工资单、假期余额、考勤或合同。", "Là nhân viên, bạn chỉ xem được hồ sơ của mình. Hãy hỏi về phiếu lương, số ngày phép, chấm công hoặc hợp đồng của bạn.", "Bilang manggagawa, sariling rekord mo lang ang makikita mo. Magtanong tungkol sa iyong payslip, balanse ng leave, attendance o kontrata.", "Sebagai pekerja, anda hanya boleh melihat rekod sendiri. Tanya tentang slip gaji, baki cuti, kehadiran atau kontrak anda."],
};
const ST = { Present: "present", Late: "late", "On leave": "leave", Absent: "absent", "Missing scan": "miss", "Not yet": "noscan", "Day off": "dayoff", "Not started": "soon" };
const STATUS = {
  Pending: ["waiting", "រង់ចាំ", "待批", "chờ duyệt", "naghihintay", "menunggu"], "In review": ["in review", "កំពុងពិនិត្យ", "审核中", "đang xem xét", "sinusuri", "dalam semakan"], Approved: ["approved", "បានអនុម័ត", "已批准", "đã duyệt", "aprubado", "diluluskan"], Rejected: ["rejected", "បានបដិសេធ", "已拒绝", "bị từ chối", "tinanggihan", "ditolak"],
  Applied: ["applied", "បានដាក់ពាក្យ", "已申请", "đã nộp đơn", "nag-apply", "memohon"], "Profile ready": ["profile ready", "ប្រវត្តិរូបរួចរាល់", "资料已齐", "hồ sơ đã xong", "handa ang profile", "profil siap"], Passed: ["passed", "ជាប់", "已通过", "đạt", "pasado", "lulus"], "Not passed": ["not passed", "មិនជាប់", "未通过", "không đạt", "hindi pumasa", "tidak lulus"], Contract: ["contract", "កិច្ចសន្យា", "合同", "hợp đồng", "kontrata", "kontrak"], Hired: ["hired", "បានជួល", "已录用", "đã nhận", "natanggap", "diambil"],
  "Talent pool": ["talent pool", "បញ្ជីទុកសម្រាប់ពេលក្រោយ", "人才库", "nguồn ứng viên dự trữ", "talent pool", "senarai simpanan"], "Sent back": ["sent back", "បានផ្ញើត្រឡប់", "已退回", "đã trả lại", "ibinalik", "dikembalikan"], maternity: ["maternity", "សម្រាលកូន", "产假", "thai sản", "maternity", "bersalin"],
  annual: ["annual", "ប្រចាំឆ្នាំ", "年假", "phép năm", "annual", "tahunan"], sick: ["sick", "ឈឺ", "病假", "ốm", "sakit", "sakit"], special: ["special", "ពិសេស", "特别假", "đặc biệt", "espesyal", "khas"], unpaid: ["unpaid", "គ្មានប្រាក់ឈ្នួល", "无薪", "không lương", "walang bayad", "tanpa gaji"],
};
const DEPT_TR = { "Packing & Finishing": ["ផ្នែកវេចខ្ចប់ និងបញ្ចប់", "包装与后整", "Đóng gói và hoàn thiện", "Packing at Finishing", "Pembungkusan dan kemasan"] };

const fill = (s, v) => String(s).replace(/\{(\w)\}/g, (_, k) => v[k] ?? "");
/** The writer of one answer: words, names of departments and positions, short lists, all in one language. */
function pen(lang) {
  const i = IDX[lang] ?? 0;
  const w = (k, v) => fill((X[k] || [k])[i] ?? X[k][0], v || {});
  const st = (k) => (STATUS[k] ? STATUS[k][i] : k);
  const nm = (x) => (i && DEPT_TR[x] ? DEPT_TR[x][i - 1] : tr(lang, x));
  const cut = (xs, n = 10) => (xs.length ? xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n• … +${xs.length - n} ${w("more")}` : "") : `• ${w("none")}`);
  const map = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${nm(k)} ${n}`).join(" · ") || w("none");
  const at = (p) => [p.name, nm(p.dept), p.line].filter(Boolean).join(" · ");
  const n = (x) => (lang === "en" ? `${x} ${x === 1 ? "person" : "people"}` : lang === "zh" ? `${x} 人` : `${x} ${w("people")}`);
  const span = (a, b) => (a === b ? dShort(a) : `${dShort(a)} – ${dShort(b)}`);
  return { w, st, nm, cut, map, at, n, span };
}
const out = (text, card) => ({ text, card, link: card ? openLink(CARDS[card].full && usesFull() ? CARDS[card].full.replace("/dashboard", "") : `/yhr/${card}`, CARDS[card].title) : "" });
const first = (a, card) => ({ ...(typeof a === "string" ? out(a, card) : a), first: true });
/** The full pages' question for a card, for words only this file understands ("cuti menunggu kelulusan"). */
export const FULL_ASK = {
  "leave-management": "Pending leave approvals", "ot-management": "OT requests waiting for approval", "attendance-review": "Missed scans to review", "ai-cam": "Missed scans to review", "resign-requests": "Resignations waiting for approval",
  "attendance-hub": "Attendance today", recruitment: "Recruitment status", "contract-center": "Contracts", "training-management": "Mandatory trainings expired", "id-card-hub": "ID cards to print", "performance-evaluation": "Evaluations due",
  payroll: "Payroll this month", "payroll-approval": "Payroll this month", "nssf-management": "NSSF status", "public-holiday": "Upcoming holidays", "working-calendar": "Upcoming holidays", "working-schedule": "Shifts and departments",
  "benefit-deduction": "Benefits by contract type", report: "Turnover last 12 months", "activity-hub": "HR tasks",
};
const wait = (list) => list.filter((x) => x.status === "Pending" || x.status === "In review");

/* ---------------- who and where ---------------- */
const ME = "yai-hr-demo-me"; // the person the PA was switched to; the demo's own employee otherwise
const meOf = (s) => { let id = ""; try { id = localStorage.getItem(ME) || ""; } catch (e) { /* private mode */ } return s.people.find((p) => p.id === id) || person(s, s.me); };
const roleOf = () => { try { return localStorage.getItem("yai-pa-role") === "worker" ? "worker" : "hr"; } catch (e) { return "hr"; } };
const setAs = (role, id) => { try { localStorage.setItem("yai-pa-role", role); if (id) localStorage.setItem(ME, id); else if (role === "hr") localStorage.removeItem(ME); } catch (e) { /* private mode */ } };
const PLAIN = new Set("is are was were does did do has have had can could will would should what who when where which how show tell give find for of about on and the my to hi hello please employee worker leader named called".split(" "));

/** The people of the demo a question names: full name (English or Khmer), code (EMP-2026-0001), or a given name ("Is Bopha late?"). */
export function demoPeopleIn(raw, fullOnly) {
  const s = getHr(); const text = String(raw || ""); const t = text.toLowerCase();
  const code = (text.match(/EMP-(?:2026-)?(\d{4})(?![-\d])/i) || [])[1];
  if (code) return s.people.filter((p) => p.id === `EMP-2026-${code}`);
  const all = s.people.filter((p) => t.includes(p.name.toLowerCase()) || (p.kh && p.kh.length > 3 && text.includes(p.kh)));
  const full = all.filter((p) => !all.some((q) => q.name.length > p.name.length && q.name.startsWith(p.name))); // "Sok Dara" is not "Sok Dararith"
  if (full.length || fullOnly) return full;
  return s.people.filter((p) => {
    const given = p.name.split(" ").slice(1).join(" ");
    if (given.length < 3 || !t.includes(given.toLowerCase())) return false; // "na" is a word, not Li Na
    const m = text.match(new RegExp(`(?:([A-Za-z]+)\\s+)?\\b${given}\\b`, "i"));
    return m && !(m[1] && /^[A-Z]/.test(m[1]) && !PLAIN.has(m[1].toLowerCase())); // "Prum Malis" is not one of our Malis
  });
}
/** Is a person named in this question? For the callers that keep personal questions with the HR PA. */
export const personNamed = async (raw) => demoPeopleIn(raw, true)[0] || personIn(raw);

/* Pages of the older HR set: they show their own records, so the PA reads the same ones while such a page is open. */
const OLD = new Set("my-team my-payslip hr-leave hr-leave-management hr-ot-management my-resignation my-attendance attendance-hub checklist-attendance hr-calendar hr-settings hr-training training hr-perf-eval hr-idcards hr-reports hr-resign hr-benefit-deduction nssf benefit-profile payroll payroll-bill weekly-incentive permit-management resign-payment tax-on-salary salary-bill monthly-salary recruitment interview onboarding hr org-chart-master temp-worker-request".split(" "));
export const isOldHrPage = (page = getPaPageContext()) => OLD.has(page.key);
const cardOf = (page) => { const m = String(page?.path || "").match(/\/yhr\/([\w-]+)/); return m && CARDS[m[1]] ? m[1] : null; };
/** Does the PA read the full pages' records now? The same choice as the YHR home. */
export const usesFull = (page = getPaPageContext()) => isOldHrPage(page) || (readMode() === "full" && !cardOf(page));
const SHORT_ONLY = /warning|ព្រមាន|警告|cảnh cáo|babala|amaran|face ?id|enrol|who approves|approver|approval setting|អ្នកអនុម័ត|审批人|người duyệt|nag-aapruba|pelulus|temp(orary)?.?(worker|staff)|agency worker|កម្មករបណ្តោះអាសន្ន|临时工|lao động tạm|công nhân thời vụ|pansamantalang|pekerja sementara/i;
export const shortOnly = (raw) => SHORT_ONLY.test(String(raw || "")) && !isLawQuestion(raw);

/* ---------------- answers ---------------- */
// c: { s, L, d (today), dept, line, kind, month, t, P (pen) }
const inScope = (c, p) => !(c.dept && p.dept !== c.dept) && !(c.line && p.line !== c.line);
const scope = (c) => [c.dept && c.P.nm(c.dept), c.line].filter(Boolean).map((x) => ` · ${x}`).join("");
const mineIn = (c, list) => list.filter((x) => inScope(c, person(c.s, x.emp)));
const KIND = { fdc: "FDC", udc: "UDC", probation: "Probation", intern: "Intern" };

function headcount(c) {
  const { s, P } = c; const { w } = P;
  let xs = active(s).filter((p) => inScope(c, p)); const f = [];
  if (/\b(female|women|woman)\b|ស្រី|女|\bnữ\b|babae|perempuan/.test(c.t)) { xs = xs.filter((p) => p.sex === "F"); f.push(w("female")); } else if (/\b(male|men|man)\b|ប្រុស|男|\bnam\b|lalaki|lelaki/.test(c.t)) { xs = xs.filter((p) => p.sex === "M"); f.push(w("male")); }
  if (c.kind) { xs = xs.filter((p) => p.contract === KIND[c.kind]); f.push(KIND[c.kind]); }
  const sex = countBy(xs, (p) => p.sex);
  const few = c.dept || c.line || c.kind;
  return out(`👥 **${w("head")}${scope(c)}${f.map((x) => ` · ${x}`).join("")}: ${xs.length}** · ${sex.F || 0} ${w("female")}, ${sex.M || 0} ${w("male")}\n${few ? P.cut(xs.map((p) => `${p.name} · ${P.nm(p.pos)}${p.line && !c.line ? ` · ${p.line}` : ""}`), 12) : `• ${w("bydept")}: ${P.map(countBy(xs, (p) => p.dept))}`}\n• ${w("contract")}: ${P.map(countBy(xs, (p) => p.contract))}\n• ${w("joined")}: ${xs.filter((p) => p.hire >= addDays(c.d, -30) && p.hire <= c.d).length}`, "employee-center");
}
function joiners(c) {
  const xs = active(c.s).filter((p) => inScope(c, p) && p.hire >= addDays(c.d, -30) && p.hire <= c.d).sort((a, b) => b.hire.localeCompare(a.hire));
  return out(`🆕 **${c.P.w("joined")}: ${xs.length}**\n${c.P.cut(xs.map((p) => `${c.P.at(p)} · ${c.P.nm(p.pos)} · ${c.P.w("started")} ${dShort(p.hire)}`))}`, "employee-center");
}
function profile(c, p) {
  const { s, P } = c; const { w } = P; const al = alOf(s, p.id);
  return out(`🪪 **${p.name}** · ${p.id}\n• ${P.nm(p.pos)} · ${P.nm(p.dept)}${p.line ? ` · ${p.line}` : ""}${p.status === "Left" ? ` · ${w("gone")}` : ""}\n• ${w("started")} ${dShort(p.hire)} · ${w("contract")} ${p.contract}\n• ${w("leader")}: ${p.leader ? person(s, p.leader).name : "—"} · ${w("shift")}: ${SHIFTS[p.shift].join(" – ")}\n• ${w("al")}: ${al.left} ${w("days")} ${w("left")}\n• ${w("id")}: ${w(p.card === "Issued" ? "issued" : "toprint")} · ${w("face")}: ${w(p.face ? "enrolled" : "toenrol")}\n• ${w("today")}: ${w(ST[dayState(s, p, c.d)])}`, "employee-center");
}
const dayAsked = (c) => (/yesterday|ម្សិលមិញ|昨天|hôm qua|kahapon|semalam/.test(c.t) ? lastWorkDays(c.s, 4).find((d) => d < c.d) || c.d : c.d);
function attendance(c, what) {
  const { s, P } = c; const { w } = P; const d = dayAsked(c);
  const all = active(s).filter((p) => inScope(c, p)).map((p) => ({ p, st: dayState(s, p, d), x: scanOf(s, p.id, d) || {} }));
  const is = (...k) => all.filter((r) => k.includes(r.st));
  const head = `${w("att")} ${dShort(d)}${scope(c)}`;
  const work = is("Present", "Late").length;
  const sum = `${work} ${w("of")} ${all.length} ${w("atwork")} · ${w("late")} ${is("Late").length} · ${w("leave")} ${is("On leave").length} · ${w("absent")} ${is("Absent").length} · ${w("miss")} ${is("Missing scan").length}${is("Not yet").length ? ` · ${w("noscan")} ${is("Not yet").length}` : ""}${is("Day off").length ? ` · ${w("dayoff")} ${is("Day off").length}` : ""}`;
  const early = all.filter((r) => r.x.out && r.p.shift !== "Night" && r.x.out < SHIFTS[r.p.shift][1]);
  const row = (r) => `${P.at(r.p)}${r.x.in ? ` · ${w("in")} ${r.x.in}` : ""}${r.x.out ? ` · ${w("out")} ${r.x.out}` : ""}`;
  if (what === "late" || what === "early") { const xs = what === "late" ? is("Late") : early; return out(`${what === "late" ? "⏰" : "🚪"} **${w(what)} · ${dShort(d)}${scope(c)}: ${xs.length}**\n${P.cut(xs.map(row))}\n\n${head}: ${sum}`, "attendance-hub"); }
  if (what === "absent") {
    const xs = is("Absent"), ny = is("Not yet"), lv = is("On leave");
    return out(`❌ **${w("absent")} · ${dShort(d)}${scope(c)}: ${xs.length}**\n${xs.length ? `${P.cut(xs.map(row))}\n` : ""}${ny.length ? `\n${w("noscan")}: ${ny.length}\n${P.cut(ny.map((r) => `${P.at(r.p)} · ${w("shift")} ${SHIFTS[r.p.shift].join(" – ")}`))}\n` : ""}${lv.length ? `\n${w("leave")}: ${lv.length}\n${P.cut(lv.map((r) => P.at(r.p)))}\n` : ""}\n${head}: ${sum}`, "attendance-hub");
  }
  return out(`📋 **${head}: ${work} ${w("of")} ${all.length} ${w("atwork")}**\n• ${sum}${is("Late", "Missing scan").length ? `\n\n${P.cut(is("Late", "Missing scan").map((r) => `${row(r)} · ${w(ST[r.st])}`), 6)}` : ""}`, "attendance-hub");
}
function personAttendance(c, p) {
  const { s, P } = c; const { w } = P;
  const days = lastWorkDays(s, 11).filter((d) => d < c.d && isWork(s, d)).slice(0, 10);
  const n = countBy(days, (d) => dayState(s, p, d)); const x = scanOf(s, p.id, c.d) || {};
  const odd = days.filter((d) => ["Late", "Absent", "Missing scan"].includes(dayState(s, p, d)));
  return out(`🕘 **${p.name} · ${w("today")}: ${w(ST[dayState(s, p, c.d)])}**${x.in ? ` · ${w("in")} ${x.in}` : ""}${x.out ? ` · ${w("out")} ${x.out}` : ""}\n• ${w("last10")}: ${(n.Present || 0) + (n.Late || 0)} ${w("atwork")} · ${w("late")} ${n.Late || 0} · ${w("leave")} ${n["On leave"] || 0} · ${w("absent")} ${n.Absent || 0} · ${w("miss")} ${n["Missing scan"] || 0}${odd.length ? `\n\n${P.cut(odd.map((d) => { const y = scanOf(s, p.id, d) || {}; return `${dShort(d)} · ${w(ST[dayState(s, p, d)])}${y.in ? ` · ${w("in")} ${y.in}` : ""}${y.out ? ` · ${w("out")} ${y.out}` : ""}`; }), 6)}` : ""}`, "attendance-hub");
}
function review(c) {
  const { s, P } = c; const { w } = P; const xs = mineIn(c, wait(s.missing));
  return out(`🔎 **${w("scans")}${scope(c)}: ${xs.length}**\n${P.cut(xs.map((m) => `${P.at(person(s, m.emp))} · ${dShort(m.date)} · ${w(m.which)} ${m.time} · ${w(m.cam ? "camok" : "camno")}`))}`, "attendance-review");
}
function leaveWaiting(c) {
  const { s, P } = c; const xs = mineIn(c, wait(s.leave));
  return out(`📝 **${P.w("lvwait")}${scope(c)}: ${xs.length}**\n${P.cut(xs.map((l) => `${P.at(person(s, l.emp))} · ${P.st(l.type)} · ${P.span(l.from, l.to)} (${l.days} ${P.w("days")})`))}`, "leave-management");
}
function leaveOn(c) {
  const { s, P, t, d } = c; const add = addDays;
  const next = /next week|សប្តាហ៍ក្រោយ|下周|tuần sau|susunod na linggo|minggu depan/.test(t); const tom = /tomorrow|ស្អែក|明天|ngày mai|bukas|esok/.test(t);
  const mon = add(d, 7 - ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));
  const [a, b] = next ? [mon, add(mon, 6)] : tom ? [add(d, 1), add(d, 1)] : [d, d];
  const hit = mineIn(c, s.leave).filter((l) => l.from <= b && l.to >= a); const ok = hit.filter((l) => l.status === "Approved"), w8 = wait(hit);
  const row = (l) => `${P.at(person(s, l.emp))} · ${P.st(l.type)} · ${P.span(l.from, l.to)}`;
  return out(`🌴 **${P.w("lvon")} · ${P.span(a, b)}${scope(c)}: ${ok.length}**\n${P.cut(ok.map(row))}${w8.length ? `\n\n${P.w("lvwait")}: ${w8.length}\n${P.cut(w8.map(row))}` : ""}`, "leave-management");
}
function leaveMonth(c) {
  const { s, P } = c; const { w } = P; const ym = c.month || ymOf(c.d);
  const ok = mineIn(c, s.leave).filter((l) => l.status === "Approved" && leaveDaysIn(s, l, ym) > 0); // as the Report: a maternity leave over the whole month counts too
  const bal = active(s).filter((p) => inScope(c, p)).map((p) => ({ p, ...alOf(s, p.id) })).sort((a, b) => a.left - b.left);
  return out(`🌴 **${w("lvmon")} · ${ymName(ym)}${scope(c)}: ${ok.reduce((a, l) => a + leaveDaysIn(s, l, ym), 0)} ${w("days")}** · ${P.n(new Set(ok.map((l) => l.emp)).size)}\n${P.cut(ok.map((l) => `${P.at(person(s, l.emp))} · ${P.st(l.type)} · ${P.span(l.from, l.to)}`))}\n\n• ${w("lvwait")}: ${mineIn(c, wait(s.leave)).length}\n• ${w("al")} · ${w("left")}: ${bal.reduce((a, b) => a + b.left, 0)} ${w("days")} · ${w("low")}: ${bal.filter((b) => b.left <= 2).length}\n• ${w("lowest")}: ${bal.slice(0, 3).map((b) => `${b.p.name} ${b.left}`).join(" · ")}`, "manage-al-balance");
}
function leaveBalance(c, p) {
  const { s, P } = c; const { w } = P; const a = alOf(s, p.id); const mine = s.leave.filter((l) => l.emp === p.id);
  return out(`🌴 **${p.name} · ${w("al")}: ${a.left} ${w("days")} ${w("left")}**\n• ${w("entitled")} ${a.entitled} · ${w("used")} ${a.used} · ${w("wait")} ${a.pending}\n\n${w("reqs")}:\n${P.cut(mine.map((l) => `${P.st(l.type)} · ${P.span(l.from, l.to)} · ${P.st(l.status)}`), 5)}`, "leave-behavior");
}
function overtime(c, onlyWait) {
  const { s, P } = c; const { w } = P; const ym = c.month || ymOf(c.d); const w8 = mineIn(c, wait(s.ot));
  const rows = P.cut(w8.map((o) => `${P.at(person(s, o.emp))} · ${dShort(o.date)} · ${o.hours} h · ${o.reason}`));
  if (onlyWait) return out(`⏱️ **${w("otwait")}${scope(c)}: ${w8.length}**\n${rows}`, "ot-management");
  const ok = mineIn(c, s.ot).filter((o) => o.status === "Approved" && ymOf(o.date) === ym); const by = {}; ok.forEach((o) => { const k = person(s, o.emp).dept; by[k] = (by[k] || 0) + o.hours; });
  return out(`⏱️ **${w("ot")} · ${ymName(ym)}${scope(c)}: ${ok.reduce((a, o) => a + o.hours, 0)} h** · ${P.n(new Set(ok.map((o) => o.emp)).size)} · ${w("cost")} ${usd(ok.reduce((a, o) => a + otPay(s, o), 0))}\n• ${w("bydept")}: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, h]) => `${P.nm(k)} ${h} h`).join(" · ") || w("none")}${Object.keys(by).length > 8 ? " · …" : ""}\n\n${w("otwait")}: ${w8.length}\n${rows}`, "ot-management");
}
const payYm = (c) => (c.month && c.s.payroll[c.month] ? c.month : ymOf(c.d));
const payNote = (c) => (c.month && !c.s.payroll[c.month] ? `\n\n${c.P.w("months")} ${Object.keys(c.s.payroll).sort().map(ymName).join(", ")}.` : "");
const payState = (c, ym) => { const x = (c.s.payroll[ym] || {}).status; return x === "Approved" ? c.P.w("appr") : x === "Calculated" ? c.P.w("calc") : c.P.w("draft"); };
function payroll(c) {
  const { s, P } = c; const { w } = P; const ym = payYm(c); const lines = payLines(s, ym).filter((l) => inScope(c, person(s, l.id))); const t = totalsOf(lines);
  const by = {}; lines.forEach((l) => { by[l.dept] = (by[l.dept] || 0) + l.gross; });
  return out(`💰 **${w("pay")} · ${ymName(ym)}${scope(c)}: ${usd(t.gross)}** · ${P.n(lines.length)} · ${payState(c, ym)}\n• ${w("earned")} ${usd(t.gross)} · ${w("ded")} ${usd(t.total_ded)} · ${w("adv")} ${usd(t.advance)} · **${w("net")} ${usd(t.net)}**\n• ${w("bydept")}: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${P.nm(k)} ${usd(n)}`).join(" · ")}${Object.keys(by).length > 8 ? " · …" : ""}\n• ${w("payday")}: ${dShort(`${ymAdd(ym, 1)}-${String(s.settings.payDay).padStart(2, "0")}`)}${payNote(c)}`, "payroll");
}
function payslip(c, p) {
  const { s, P } = c; const { w } = P; const ym = payYm(c); const l = payLines(s, ym).find((x) => x.id === p.id);
  if (!l) return out(`🧾 ${p.name} · ${ymName(ym)}: ${w("none")}${payNote(c)}`, "payroll");
  const ok = (s.payroll[ym] || {}).status === "Approved";
  return out(`🧾 **${p.name} · ${w("slip")} ${ymName(ym)} · ${w("net")} ${usd(l.net)}**\n• ${w("earned")} ${usd(l.gross)}: ${w("basic")} ${usd(l.basic)} · ${w("allow")} ${usd(l.allow_total)} · ${w("ot")} ${usd(l.ot_pay)}${l.one_time_bonus ? ` · ${w("ben")} ${usd(l.one_time_bonus)}` : ""}\n• ${w("ded")} ${usd(l.total_ded)}: NSSF ${usd(l.nssf_emp)} · ${w("tos")} ${usd(l.tos)}${l.other_ded ? ` · ${w("dd")} ${usd(l.other_ded)}` : ""}\n• ${w("adv")}: ${usd(l.advance)}\n• ${payState(c, ym)}${ok ? "" : `. ${w("slipno")}`}${payNote(c)}`, ok ? "smart-payslip" : "payroll");
}
function salaryTax(c) {
  const { s, P } = c; const { w } = P; const ym = payYm(c); const lines = payLines(s, ym).filter((l) => l.tos > 0).sort((a, b) => b.tos - a.tos);
  return out(`🧮 **${w("tos")} · ${ymName(ym)}: ${usd(lines.reduce((a, l) => a + l.tos, 0))}** · ${lines.length} ${w("payers")}\n${P.cut(lines.map((l) => `${l.name_en} · ${usd(l.tos)}`), 6)}${payNote(c)}`, "payroll");
}
function nssf(c) {
  const { s, P } = c; const { w } = P; const ym = payYm(c); const rows = payLines(s, ym).map((l) => nssfFor(l.nssf_wage_khr / s.settings.rate, s.settings.rate, ym)); const sum = (k) => rows.reduce((a, r) => a + r[k], 0); const no = active(s).filter((p) => !p.nssf);
  return out(`🛡️ **${w("nssf")} · ${ymName(ym)}: ${usd(sum("total"))}** · ${P.n(rows.length)}\n• ${w("emp")} ${usd(sum("emp"))} · ${w("fac")} ${usd(sum("er"))}\n• ${w("toreg")}: ${no.length}${payNote(c)}${no.length ? `\n${P.cut(no.map(P.at))}` : ""}`, "nssf-management");
}
function entries(c, p) {
  const { s, P } = c; const { w } = P; const ym = payYm(c); const xs = s.entries.filter((e) => e.ym === ym && (!p || e.emp === p.id));
  const by = {}; xs.forEach((e) => { const k = `${e.kind === "benefit" ? "+" : "−"}${e.name}`; by[k] = by[k] || [0, 0]; by[k][0] += 1; by[k][1] += Number(e.amount); });
  const sum = !p && xs.length > 10 ? `${Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, [n, v]]) => `• ${tr(c.L, k.slice(1))}: ${n} · ${k[0]}${usd(v)}`).join("\n")}\n\n` : "";
  return out(`🎁 **${w("entries")} · ${ymName(ym)}${p ? ` · ${p.name}` : ""}: ${xs.length}**\n${sum}${P.cut(xs.map((e) => `${p ? "" : `${person(s, e.emp).name} · `}${w(e.kind === "benefit" ? "ben" : "dd")} · ${tr(c.L, e.name)} · ${usd(e.amount)}`))}${p ? `\n\n${w("allow")}: ${w("att10")} ${usd(p.allow.att)} · ${w("trans")} ${usd(p.allow.transport)} · ${w("meal")} ${usd(p.allow.meal)} · ${w("sen")} ${usd(p.allow.seniority)}` : ""}`, "benefit-deduction");
}
function basicPay(c) {
  const { s, P } = c; const by = {}; active(s).filter((p) => inScope(c, p)).forEach((p) => { (by[p.pos] = by[p.pos] || []).push(p.basic); });
  const rows = Object.entries(by).map(([k, xs]) => [k, Math.min(...xs), Math.max(...xs), xs.length]).sort((a, b) => a[1] - b[1]);
  return out(`💵 **${P.w("bypos")}${scope(c)}: ${rows.length}**\n${P.cut(rows.map(([k, a, b, n]) => `${P.nm(k)} (${n}): ${usd(a)}${b > a ? ` – ${usd(b)}` : ""}`), 24)}`, "employee-center");
}
function recruitment(c) {
  const { s, P } = c; const hit = s.applicants.find((a) => c.t.includes(a.name.toLowerCase())); const xs = hit ? [hit] : s.applicants;
  if (hit) return out(`🧑‍💼 **${hit.name}** · ${P.nm(hit.pos)}\n• ${P.st(hit.stage)} · ${dShort(hit.at)}\n• ${tr(c.L, hit.from)} · ${hit.exp}`, "recruitment");
  const by = countBy(xs, (a) => a.stage);
  return out(`🧑‍💼 **${P.w("rec")}: ${xs.length} ${P.w("appl")}** · ${Object.entries(by).map(([k, n]) => `${P.st(k)} ${n}`).join(" · ")}\n${P.cut(xs.map((a) => `${a.name} · ${P.nm(a.pos)} · ${P.st(a.stage)} · ${dShort(a.at)}`))}`, "recruitment");
}
function contracts(c, p) {
  const { s, P } = c; const { w } = P; const xs = s.contracts.filter((x) => (!p || x.emp === p.id) && (!c.kind || x.type === KIND[c.kind]) && !(c.dept && x.dept !== c.dept));
  const row = (x) => `${x.name} · ${P.nm(x.pos)} · ${x.type} · ${x.end ? `${w("ends")} ${dShort(x.end)}` : w("noend")} · ${w(x.status === "Signed" ? "signed" : "tosign")}`;
  if (p && !xs.length) return out(`📄 **${p.name} · ${w("contract")} ${p.contract}** · ${w("started")} ${dShort(p.hire)}`, "employee-center");
  if (!p && (c.month || /end|expir|finish|due|ផុត|到期|hết hạn|matatapos|tamat/.test(c.t))) { const ym = c.month || ymOf(c.d); const e = xs.filter((x) => ymOf(x.end || "") === ym); return out(`📄 **${w("endin")} · ${ymName(ym)}: ${e.length}**\n${P.cut(e.map(row))}\n\n${w("con")}: ${xs.length}\n${P.cut(xs.map(row), 6)}`, "contract-center"); }
  const staff = active(s).filter((q) => inScope(c, q));
  return out(`📄 **${w("con")}: ${xs.length}** · ${w("tosign")} ${xs.filter((x) => x.status !== "Signed").length}\n${P.cut(xs.map(row), 8)}${p ? "" : `\n\n${w("head")} ${staff.length}: ${P.map(countBy(staff, (q) => q.contract))}`}`, "contract-center");
}
function resign(c, p) {
  const { s, P } = c; const { w } = P; const xs = mineIn(c, s.resign).filter((r) => !p || r.emp === p.id);
  if (p && !xs.length) return out(`🚪 **${p.name}** ${w("nores")}.`, "resign-requests");
  return out(`🚪 **${w("res")}${scope(c)}: ${xs.length}** · ${wait(xs).length} ${w("wait")}\n${P.cut(xs.map((r) => `${P.at(person(s, r.emp))} · ${w("lastday")} ${dShort(r.last)} · ${P.st(r.status)}`))}${p ? "" : `\n\n• ${s.left.filter((x) => !c.dept || x.dept === c.dept).length} ${w("gone")}`}`, "resign-requests");
}
function cards(c) {
  const { s, P } = c; const { w } = P; const xs = active(s), no = xs.filter((p) => p.card !== "Issued");
  return out(`🪪 **${w("id")}: ${xs.length - no.length} ${w("issued")} · ${no.length} ${w("toprint")}**\n${P.cut(no.map(P.at))}`, "id-card-hub");
}
function faces(c) {
  const { s, P } = c; const { w } = P; const xs = active(s), no = xs.filter((p) => !p.face);
  return out(`😀 **${w("face")}: ${xs.length - no.length} ${w("enrolled")} · ${no.length} ${w("toenrol")}**\n${P.cut(no.map(P.at))}`, "face-id-center");
}
function evaluations(c, p) {
  const { s, P } = c; const { w } = P; const xs = s.evals.filter((e) => (p ? e.emp === p.id : inScope(c, evalWho(s, e))));
  return out(`📊 **${w("ev")}: ${xs.length}** · ${wait(xs).length} ${w("wait")}\n${P.cut(xs.map((e) => `${P.at(evalWho(s, e))} · ${tr(c.L, e.review)} · ${e.period} · ${w("score")} ${evalAvg(e).toFixed(1)} / 5 ${e.rating} · ${P.st(e.status)}`))}`, "performance-evaluation");
}
function warnings(c, p) {
  const { s, P } = c; const { w } = P; const xs = mineIn(c, s.warnings).filter((e) => !p || e.emp === p.id);
  return out(`⚠️ **${w("warn")}: ${xs.length}**\n${P.cut(xs.map((e) => `${P.at(person(s, e.emp))} · ${e.level} · ${dShort(e.date)} · ${e.reason}${e.ack ? ` · ${w("ack")}` : ""}`))}`, "employee-warning");
}
function training(c, p) {
  const { s, P } = c; const { w } = P; let xs = s.training.filter((x) => (!p || x.who.includes(p.id)) && (!(c.dept || c.line) || x.who.some((id) => inScope(c, person(s, id)))));
  if (/fire|drill|សមយុទ្ធ|អគ្គិភ័យ|消防|cháy|sunog|kebakaran/.test(c.t)) xs = xs.filter((x) => /fire/i.test(x.title));
  const over = (x) => x.when < c.d;
  xs = [...xs].sort((a, b) => over(a) - over(b) || (over(a) ? b.when.localeCompare(a.when) : a.when.localeCompare(b.when))); // the next ones first, then the latest
  return out(`🎓 **${w("tr")}${scope(c)}: ${xs.filter((x) => !over(x)).length} ${w("planned")} · ${xs.filter(over).length} ${w("done")}**\n${P.cut(xs.map((x) => `${dShort(x.when)} · ${x.title} · ${x.room} · ${over(x) ? `${x.done.length}/${x.who.length} ${w("done")}` : `${x.who.length} ${w("who")}`}`))}`, "training-management");
}
function holidays(c) {
  const { s, P } = c; const xs = s.holidays.filter((h) => h.date >= c.d).slice(0, 6);
  return out(`📅 **${P.w("hol")}**\n${P.cut(xs.map((h) => `${dShort(h.date)} · ${tr(c.L, h.name)}${h.confirm && h.date >= "2027" ? ` · ${P.w("tocheck")}` : ""}`))}\n\n• ${P.w("payday")}: ${dShort(nextPay(s, c.d))}`, "public-holiday");
}
const nextPay = (s, d) => { const dd = String(s.settings.payDay).padStart(2, "0"); const a = `${ymOf(d)}-${dd}`; return a >= d ? a : `${ymAdd(ymOf(d), 1)}-${dd}`; };
function shifts(c) {
  const { s, P } = c; const by = countBy(active(s), (p) => p.shift);
  return out(`🕗 **${P.w("sh")}: ${Object.keys(SHIFTS).length}**\n${P.cut(Object.entries(SHIFTS).map(([k, h]) => `${tr(c.L, k)} · ${h.join(" – ")} · ${P.n(by[k] || 0)}`))}`, "working-schedule");
}
function temps(c) {
  const { s, P } = c; const xs = s.temp.filter((r) => !c.dept || r.dept === c.dept);
  return out(`🧰 **${P.w("temp")}: ${xs.length}** · ${wait(xs).length} ${P.w("wait")}\n${P.cut(xs.map((r) => `${P.nm(r.dept)} · ${P.n(r.count)} · ${P.span(r.from, r.to)} · ${r.reason} · ${P.st(r.status)}`))}`, "activity-hub");
}
function team(c, me) {
  const { s, P } = c; const { w } = P; const lead = s.people.some((p) => p.leader === me.id);
  const xs = active(s).filter((p) => p.id !== me.id && (lead ? p.leader === me.id : p.leader && p.leader === me.leader));
  return out(`👥 **${w("team")} · ${me.name}: ${P.n(xs.length)}**\n${me.leader ? `• ${w("leader")}: ${person(s, me.leader).name}\n` : ""}${P.cut(xs.map((p) => `${p.name} · ${P.nm(p.pos)} · ${w(ST[dayState(s, p, c.d)])}`), 12)}`, "my-team");
}
function structure(c) {
  const { s, P } = c; const xs = active(s); const top = xs.find((p) => !p.leader);
  return out(`🏢 **${P.w("org")}: ${new Set(xs.map((p) => p.dept)).size} · ${P.n(xs.length)}**\n${top ? `• ${top.name} · ${P.nm(top.pos)}\n` : ""}${P.cut(DEPTS.map((d) => [d, xs.filter((p) => p.dept === d)]).filter(([, l]) => l.length).map(([d, l]) => `${P.nm(d)} (${l.length}): ${[...new Set(l.map((p) => P.nm(p.pos)))].slice(0, 5).join(", ")}`), 20)}`, "structure-management");
}
function approvers(c) {
  const { s, P } = c; const a = s.settings.approver;
  return out(`✅ **${P.w("approver")}**\n${P.cut([["lvwait", a.leave], ["otwait", a.ot], ["scans", a.missing], ["res", a.resign], ["pay", a.payroll], ["temp", a.temp]].map(([k, n]) => `${P.w(k)}: ${n}`))}`, "approval-settings");
}
function report(c) {
  const { s, P } = c; const { w } = P; const ym = ymOf(c.d); const xs = active(s); const g = totalsOf(payLines(s, ym)).gross;
  const lv = s.leave.filter((l) => l.status === "Approved").reduce((a, l) => a + leaveDaysIn(s, l, ym), 0), ot = s.ot.filter((o) => o.status === "Approved" && ymOf(o.date) === ym).reduce((a, o) => a + o.hours, 0);
  return out(`📈 **${w("rep")} · ${ymName(ym)}**\n• ${w("head")} ${xs.length} · ${w("newm")} ${xs.filter((p) => ymOf(p.hire) === ym).length}\n• ${xs.filter((p) => p.hire > addDays(c.d, -365)).length} ${w("y12")} · ${s.left.length} ${w("gone")} · ${w("res")} ${wait(s.resign).length}\n• ${w("lvmon")} ${lv} ${w("days")} · ${w("ot")} ${ot} h · ${w("pay")} ${usd(g)}`, "report");
}
const activity = (c) => out(`🗒️ **${c.P.w("log")}**\n${c.P.cut(c.s.log.slice(0, 6).map((l) => `${dShort(l.day)} ${l.at} · ${l.who} ${l.text}`), 6)}`, "activity-hub");
const nothing = (c) => out(`🤖 ${c.P.w("nodata", { n: active(c.s).length })}`, null);

/* ---------------- the Task view, chips and facts ---------------- */
const LANGS = ["km", "zh", "vi", "tl", "ms"];
const TASKS = { // card → [word, needs an approval, urgent]
  "leave-management": ["lvwait", 1, 1], "ot-management": ["otwait", 1, 1], "attendance-review": ["scans", 1, 1], "resign-requests": ["res", 1, 1], "activity-hub": ["temp", 1], "payroll-approval": ["calc", 1, 1], "performance-evaluation": ["ev", 1],
  recruitment: ["rec", 0], "contract-center": ["tosign", 0], "id-card-hub": ["id", 0], "face-id-center": ["face", 0], "nssf-management": ["nssf", 0],
};
function demoTasks() {
  const s = getHr(); const n = pending(s); const d = today();
  const from = { "leave-management": s.leave, "ot-management": s.ot, "attendance-review": s.missing, "resign-requests": s.resign, "performance-evaluation": s.evals };
  const line = (L, k) => {
    const P = pen(L); const [key] = TASKS[k];
    const lead = { "contract-center": `${P.w("contract")} · ${P.w("tosign")}`, "id-card-hub": `${P.w("id")} · ${P.w("toprint")}`, "face-id-center": `${P.w("face")} · ${P.w("toenrol")}`, "nssf-management": `${P.w("nssf")} · ${P.w("toreg")}`, "payroll-approval": `${P.w("pay")} ${ymName(ymOf(d))}` }[k] || P.w(key);
    const names = from[k] ? [...new Set(wait(from[k]).map((x) => (k === "performance-evaluation" ? evalWho(s, x) : person(s, x.emp)).name))].slice(0, 3).join(", ") : k === "payroll-approval" ? P.w("calc") : k === "activity-hub" ? wait(s.temp).map((r) => `${P.nm(r.dept)}, ${P.n(r.count)}`).join("; ") : "";
    return `${lead}: ${k === "payroll-approval" ? names : `${n[k]}${names ? ` (${names})` : ""}`}`;
  };
  return Object.keys(TASKS).filter((k) => n[k] > 0).map((k) => ({
    id: `yhr-demo-${k}`, dept: "hr", kind: TASKS[k][1] ? "approval" : "todo", title: line("en", k), titles: Object.fromEntries(LANGS.map((L) => [L, line(L, k)])), count: n[k], due: null,
    priority: TASKS[k][2] ? "high" : "normal", status: "open", from: CARDS[k].title, requester: "", refs: [], link: `/dashboard/yhr/${k}`, source: "yhr-demo",
  })).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "approval" ? -1 : 1));
}
const HUB_TASK = /^yhr-(visas|workpermits|passports|ministry)$/;
/** The HR feed: the demo's own waiting items and the HR Compliance Hub's tasks. The server's other people are left out. */
export function demoFeed(server) {
  const s = getHr(); const d = today();
  const tasks = [...demoTasks(), ...((server && server.tasks) || []).filter((t) => HUB_TASK.test(t.id))];
  const days = lastWorkDays(s, 11).filter((x) => x < d && isWork(s, x)).reverse(); const all = active(s);
  const out1 = days.map((x) => all.filter((p) => dayState(s, p, x) === "Absent").length); const sum = out1.reduce((a, b) => a + b, 0);
  return {
    ok: true, pa: "hr", as_of: new Date().toISOString(), simulated: true, badge: tasks.length, tasks, tasks_count: tasks.length, approvals_count: tasks.filter((t) => t.kind === "approval").length,
    alerts: [],
    reminders: [
      ...s.training.filter((x) => x.when >= d).map((x) => ({ id: `yhr-demo-${x.id}`, dept: "hr", type: "training", title: `${x.title} (${x.who.length} invited, ${x.room})`, when: dShort(x.when), at: x.when, link: "/dashboard/yhr/training-management" })),
      ...s.holidays.filter((h) => h.date >= d).slice(0, 2).map((h) => ({ id: `yhr-demo-${h.date}`, dept: "hr", type: "deadline", title: h.name, when: dShort(h.date), at: h.date, link: "/dashboard/yhr/public-holiday" })),
      { id: "yhr-demo-payday", dept: "hr", type: "deadline", title: "Pay day", when: dShort(nextPay(s, d)), at: nextPay(s, d), link: "/dashboard/yhr/payroll" },
    ].sort((a, b) => a.at.localeCompare(b.at)),
    forecasts: days.length ? [{ id: "yhr-demo-absence", dept: "hr", metric: "Absent", value: sum, unit: "", trend: null, text: `absent days in the last ${days.length} working days, ${all.length} people`, chart: { type: "bar", x: days.map(dShort), y: out1, unit: "absent" }, link: "/dashboard/yhr/attendance-hub" }] : [],
  };
}
/** The HR feed of the screens in use. On the full pages: the server's counts of those same pages (yaikh-com/lib/hr-tasks.ts); its other, simulated items are left out. */
const PAGE_TASK = /^(yhr-|resign-RQ-)/;
export function hrFeed(server, page) {
  const f = demoFeed(server);
  if (!usesFull(page)) return f;
  if (!server || !server.tasks || server.offline) return { ...f, offline: true, badge: 0, tasks: [], tasks_count: 0, approvals_count: 0 };
  const tasks = server.tasks.filter((t) => PAGE_TASK.test(t.id) && t.source !== "yhr-demo");
  const full = (x) => { const c = CARDS[String(x.link || "").split("/").pop()]; return c && c.full ? { ...x, link: c.full } : x; };
  return { ...f, badge: tasks.length, tasks, tasks_count: tasks.length, approvals_count: tasks.filter((t) => t.kind === "approval").length, reminders: f.reminders.map(full), forecasts: f.forecasts.map(full) };
}
async function hubTasks() {
  const f = typeof window !== "undefined" && window.__yaiPaFeed?.hr;
  if (f && f.raw && Date.now() - f.at < 90e3) return f.raw;
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 8000);
  return fetch("/api/m1/pa/skills", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pa: "hr" }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null).finally(() => clearTimeout(tm));
}
async function taskList(c) {
  const { P, L } = c; const f = demoFeed(await hubTasks()); const say = (x) => `${x.priority === "high" ? "🔴 " : ""}${x.titles?.[L] || x.title}`;
  const ap = f.tasks.filter((x) => x.kind === "approval"), td = f.tasks.filter((x) => x.kind !== "approval"); const only = /approv|អនុម័ត|审批|待批|duyệt|aprub|lulus/.test(c.t);
  if (only) return out(`✅ **${P.w("toapp")}: ${ap.length}**\n${P.cut(ap.map(say), 14)}`, "activity-hub");
  return out(`✅ **${P.w("tasks")}: ${f.tasks_count}**\n\n**${P.w("toapp")} (${ap.length})**\n${P.cut(ap.map(say), 14)}\n\n**${P.w("todo")} (${td.length})**\n${P.cut(td.map(say), 14)}`, "activity-hub");
}

const CARD_ASK = {
  "my-team": "My team", "daily-presence": "My attendance", "working-calendar": "Upcoming holidays", "apply-leave": "My leave balance", "leave-behavior": "My leave balance", "ot-request": "Overtime this month", "smart-payslip": "My payslip",
  "temp-worker-request": "Temporary worker requests", "request-resign": "My resignation status", recruitment: "Recruitment status", "contract-center": "Contracts", "training-management": "Training sessions", "employee-center": "Headcount", "id-card-hub": "ID cards to print",
  "face-id-center": "Face ID to enrol", "performance-evaluation": "Evaluations", "employee-warning": "Employee warnings", "resign-requests": "Resign requests", "ai-cam": "Missed scans to review", "attendance-hub": "Attendance today", "attendance-review": "Missed scans to review",
  "working-schedule": "Shifts", "public-holiday": "Upcoming holidays", "leave-management": "Pending leave approvals", "manage-al-balance": "Leave this month", "ot-management": "Overtime this month", "benefit-deduction": "Benefits and deductions", payroll: "Payroll this month",
  "payroll-approval": "Payroll this month", "nssf-management": "NSSF status", report: "HR report", "activity-hub": "HR tasks", "approval-settings": "Who approves", "structure-management": "Company structure", "yhr-settings": "Shifts",
};
/** The chips of the PA: the card on screen first, then the HR set with today's numbers. */
export async function demoChips(page) {
  const s = getHr(); const d = today(); const n = pending(s); const xs = active(s); const st = countBy(xs, (p) => dayState(s, p, d)); const f = demoFeed(await Promise.race([hubTasks(), new Promise((r) => setTimeout(() => r(null), 4000))]));
  const home = [
    { text: "HR tasks to approve", label: `To approve ${f.approvals_count}`, alert: f.approvals_count > 0 }, { text: "HR tasks", label: `Tasks ${f.tasks_count}` }, { text: "Headcount", label: `Headcount ${xs.length}` },
    { text: "Attendance today", label: `At work ${(st.Present || 0) + (st.Late || 0)}` }, { text: "Late today", label: `Late today ${st.Late || 0}`, alert: st.Late > 0 }, { text: "On leave today", label: `On leave ${st["On leave"] || 0}` }, { text: "Who is absent today", label: "Absent" },
    { text: "Pending leave approvals", label: `Leave to approve ${n["leave-management"]}`, alert: n["leave-management"] > 0 }, { text: "OT requests waiting for approval", label: `OT to approve ${n["ot-management"]}`, alert: n["ot-management"] > 0 }, { text: "Missed scans to review", label: `Missed scans ${n["attendance-review"]}`, alert: n["attendance-review"] > 0 },
    { text: "Resign requests", label: `Resign pending ${n["resign-requests"]}`, alert: n["resign-requests"] > 0 }, { text: "Payroll this month", label: "Payroll" }, { text: "TOS this month", label: "TOS" }, { text: "NSSF status", label: "NSSF" }, { text: "Benefits and deductions", label: "Benefits" },
    { text: "Recruitment status", label: `Recruitment ${n.recruitment}` }, { text: "Contracts", label: "Contracts" }, { text: "ID cards to print", label: `ID cards ${n["id-card-hub"]}` }, { text: "Face ID to enrol", label: `Face ID ${n["face-id-center"]}` }, { text: "Evaluations", label: `Evaluations ${n["performance-evaluation"]}` }, { text: "Employee warnings", label: "Warnings" },
    { text: "Training sessions", label: "Training" }, { text: "Temporary worker requests", label: `Temp workers ${n["activity-hub"]}` }, { text: "Leave this month", label: "Leave this month" }, { text: "Overtime this month", label: "Overtime" }, { text: "New joiners", label: "New joiners" }, { text: "Upcoming holidays", label: "Holidays" }, { text: "Shifts", label: "Shifts" }, { text: "Company structure", label: "Structure" }, { text: "HR report", label: "Report" }, { text: "Leave rules", label: "Leave rules" },
    { text: "Compliance deadlines due soon", label: "Compliance deadlines" }, { text: "Visas expiring this month", label: "Visas" }, { text: "Work permits not applied", label: "Work permits" }, { text: "Passports expiring", label: "Passports" }, { text: "Foreign staff quota", label: "Foreign quota" },
  ];
  const card = cardOf(page); const hub = page.key === "hr-compliance-hub" || page.key === "visa-work-permit";
  const own = (card ? [CARD_ASK[card]] : hub ? ["Compliance deadlines due soon", "Visas expiring this month", "Passports expiring", "Work permits not applied", "Foreign staff quota", "Passport batches", "How many legal documents"] : []).filter(Boolean).map((text) => ({ ...(home.find((x) => x.text === text) || { text, label: text }), page: true }));
  const seen = new Set(own.map((x) => x.text));
  return { page, chips: [...own, ...home.filter((x) => !seen.has(x.text))] };
}
const ctxOf = (raw, lang) => ({ s: getHr(), L: lang in IDX ? lang : "en", d: today(), t: String(raw || "").toLowerCase(), raw, P: pen(lang in IDX ? lang : "en"), month: null, dept: null, line: null, kind: null });
/** What the M4 may use for a question without a ready answer: the demo's figures, in English. */
export function demoFacts() {
  const c = ctxOf("", "en"); const all = active(c.s).filter((p) => /Manager|Supervisor/.test(p.pos)).map((p) => `${p.name}: ${p.pos}, ${p.dept}`).join("; ");
  return [`TODAY: ${c.d} (Phnom Penh). COMPANY: TEST FACTORY CO LTD, HR demo with ${active(c.s).length} made-up people.`, ...[headcount, attendance, leaveWaiting, leaveMonth, overtime, review, payroll, nssf, contracts, resign, recruitment, training, evaluations, warnings, temps, report].map((f) => f(c).text.replace(/\*\*/g, "")), `MANAGERS AND SUPERVISORS: ${all}`].join("\n\n").slice(0, 9000);
}

/* ---------------- which answer ---------------- */
const HUB = /visa|passport|work permit|employment card|\bquota\b|fwcms|lacms|sicms|foreign (staff|work|employ)|expat|ministry|compliance|legal doc|deadline|ទិដ្ឋាការ|លិខិតឆ្លងដែន|ប័ណ្ណការងារ|កូតា|បរទេស|ក្រសួង|អនុលោមភាព|ឯកសារច្បាប់|签证|护照|工作证|工作许可|配额|外籍|部委|合规|法律文件|thị thực|hộ chiếu|giấy phép lao động|hạn ngạch|nước ngoài|tuân thủ|văn bản pháp lý|pasaporte|dayuhan|pasport|permit kerja|kuota|kementerian|pematuhan/;
const RULE = /speak.?up|grievance|canteen|meals? (today|count|served)|បណ្តឹង|អាហារដ្ឋាន|申诉|食堂|khiếu nại|căng tin|reklamo|kantin|leave (policy|rule|entitlement|type)|types? of leave|annual leave (rule|entitle|policy)|គោលការណ៍ច្បាប់|休假(政策|规定)|年假(规定|多少天)|chính sách nghỉ|dasar cuti|pay (rule|polic)|minimum wage|ot rate|overtime rate|night (work|shift) (rate|pay)|ប្រាក់ឈ្នួលអប្បបរមា|ប្រាក់ខែអប្បបរមា|最低工资|加班费率|lương tối thiểu|minimum na sahod|gaji minimum/;
const NOT_HERE = /gate ?pass|skill (grade|matrix|test)|\bskills?\b|promotion|transfer request|(factory|ot|overtime|fire) permits?|permits? (expir|list|status|manage)|leave the (gate|factory)|លិខិតអនុញ្ញាតចេញ|កម្រិតជំនាញ|តម្លើងតំណែង|出门条|技能|晋升|giấy ra cổng|kỹ năng|thăng chức|kasanayan|kemahiran|kenaikan pangkat/;
const TASK_RE = /\b(tasks?|to.?do)\b|what (should|do) (i|hr|we) (do|approve)|what (is|are|'s) (waiting|pending)|waiting for (my|hr) approval|needs? my approval|កិច្ចការ|待办|任务|gawain|tugasan|việc cần làm/;
const ADVICE = /how (should|can|could|do) (we|i|hr) (reduce|improve|lower|cut|stop|keep|raise|motivate|avoid|solve|fix)|\badvice\b|\bsuggest|\brecommend|\bideas?\b|\bwhy (is|are|do|did)\b|ធ្វើដូចម្តេច|怎么(减少|改善|降低)|如何(减少|改善|降低)|làm (sao|thế nào) để|paano (bawasan|mapapabuti)|bagaimana (mengurangkan|memperbaiki)/;
const PAGE_RE = /what page|which page|this page|summari[sz]e|ទំព័រនេះ|这个页面|本页|trang này|pahinang ito|halaman ini/;
const HOLD = /pending|approv|waiting|រង់ចាំ|អនុម័ត|待批|待审|审批|chờ|duyệt|naghihintay|aprub|menunggu|lulus|request|សំណើ|申请|yêu cầu|đơn|permohonan/;

export async function demoAnswer(raw, { lang = "en", page = getPaPageContext(), plain = false } = {}) {
  const c = ctxOf(raw, lang); const { s, t, P } = c; const all = active(s).length;
  // Roles first: the demo has no login, the PA takes the person's word.
  if (/(view|switch|act|log ?in|sign in) (user )?(as|to) (a |an )?(hr|gm|manager|admin)\b|hr view/.test(t)) { setAs("hr"); return out(`🧑‍💼 ${P.w("ashr")}`, null); }
  const named = demoPeopleIn(raw);
  if (/(view|switch|act|log ?in|sign in) (user )?(as|to) |^i am |^i'm |worker view/.test(t) && (named.length === 1 || /worker|employee|staff/.test(t))) {
    const p = named[0] || person(s, s.me);
    if (p.dept === "HR" || /Manager/.test(p.pos)) { setAs("hr", p.id); return out(`🧑‍💼 **${p.name}** · ${P.nm(p.pos)}\n${P.w("ashr")}`, null); }
    setAs("worker", p.id); return out(`👷 ${P.w("asw", { x: `**${p.name}** (${p.id})` })}`, null);
  }
  const worker = roleOf() === "worker"; const me = meOf(s);
  // Subjects with their own checked page: answered from there, for every role.
  if (isLawQuestion(raw) || RULE.test(t)) return { keep: true };
  if (HUB.test(t) && !named.length) return worker ? out(`🔒 ${P.w("deny")}`, null) : /\bmy\b|របស់ខ្ញុំ|我的|của tôi|\bsaya\b/.test(t) && /visa|passport|permit|ទិដ្ឋាការ|លិខិតឆ្លងដែន|ប័ណ្ណ|签证|护照|工作证|thị thực|hộ chiếu|giấy phép|pasaporte|pasport/.test(t) ? profile(c, me) : { keep: true };
  if (named.length && !worker && W.recruit.test(t) && s.applicants.some((a) => t.includes(a.name.toLowerCase()))) return recruitment(c);
  // `first`: who and where. The 370 people, their jobs and places are the same on both sets of screens, so these come from here in both.
  if (named.length > 1) return first(`👥 ${P.w("which")}\n${P.cut(named.map((p) => `${P.at(p)} · ${P.nm(p.pos)} · ${p.id}`))}`, null);
  // A name that is not one of the 370 is said so, never answered with somebody else's or the company's figures.
  if (!named.length && !c.s.applicants.some((a) => t.includes(a.name.toLowerCase())) && /EMP-\d{4}|\b[A-Z][a-z]+ [A-Z][a-z]+/.test(raw)) {
    const old = await Promise.race([Promise.resolve(personIn(raw)).catch(() => null), new Promise((r) => setTimeout(() => r(null), 3000))]);
    const word = (i) => new Set(s.people.map((p) => p.name.split(" ")[i]));
    const fam = word(0); const given = word(1);
    const pair = [...raw.matchAll(/\b([A-Z][a-z]+)(?= ([A-Z][a-z]+)\b)/g)].map((m) => [m[1], m[2]]).find(([a, b]) => !PLAIN.has(a.toLowerCase()) && !PLAIN.has(b.toLowerCase()) && (fam.has(a) || given.has(b))); // a name that looks like ours, but nobody has it
    const x = (raw.match(/EMP-\d{4}[-\d]*/i) || [])[0] || (old && old.name_en) || (pair && pair.join(" "));
    if (x) return first(worker ? out(`🔒 ${P.w("deny")}`, null) : out(`🔎 ${P.w("noone", { x: `**${x}**`, n: all })}`, "employee-center"));
  }
  c.month = monthIn(t, c.d); c.kind = kindOf(t);
  const dp = /(packing|mechanic) office/.test(t) ? (/packing o/.test(t) ? "Packing Office" : "Mechanic Office") : /packing|វេចខ្ចប់|包装|đóng gói|pag-iimpake|pembungkusan/.test(t) ? "Finishing" : /\bIT\b/.test(raw) ? "IT" : deptOf(t);
  c.dept = { QC: "Quality", Finishing: "Packing & Finishing", Production: "Production Office" }[dp] || dp;
  if (c.dept === "HR" && !/(hr|human resources?) (dep|team|staff|people)|人事部|ផ្នែកធនធានមនុស្ស|phòng nhân sự|jabatan hr/.test(t)) c.dept = null; // "HR tasks" is not the HR department
  if ((c.dept === "Security" && W.nssf.test(t)) || (c.dept === "Quality" && /quality bonus/.test(t))) c.dept = null;
  const ln = lineOf(t) || ((t.match(/\bl ?0?(\d{1,2})\b/) || [])[1] ? `Line-${Number(t.match(/\bl ?0?(\d{1,2})\b/)[1])}` : null); c.line = ln;

  const mine = W.my.test(t) || worker || /\b(do|have|am|can) i\b|\bi have\b/.test(t); const p = named[0] || (mine && !TASK_RE.test(t) ? me : null);
  if (worker && named[0] && named[0].id !== me.id) return out(`🔒 ${P.w("deny")}`, null);
  const card = cardOf(page);
  if (PAGE_RE.test(t) && !named.length) {
    const title = card ? tr(c.L, CARDS[card].title) : page.key === "hr-compliance-hub" ? "" : "YHR";
    if (!title) return { keep: true };
    const a = card && CARD_ASK[card] ? await demoAnswer(CARD_ASK[card], { lang, page }) : worker ? profile(c, me) : await taskList(c);
    return { ...a, text: `📍 ${P.w("here")} **${title}**.\n\n${a.text}` };
  }
  if (p) {
    if (W.team.test(t)) return team(c, p);
    if (/benefit|deduction|allowance|bonus|អត្ថប្រយោជន៍|ឧបត្ថម្ភ|福利|津贴|扣款|phúc lợi|phụ cấp|khấu trừ|benepisyo|kaltas|faedah|elaun|potongan/.test(t)) return entries(c, p);
    if (W.pay.test(t) || /\btos\b|\btax\b|nssf|earn/.test(t)) return payslip(c, p);
    if (W.resign.test(t)) return resign(c, p);
    if (W.contract.test(t)) return contracts(c, p);
    if (W.leave.test(t) && !/left early|leave early/.test(t)) return leaveBalance(c, p);
    if (W.ot.test(t)) { const xs = s.ot.filter((o) => o.emp === p.id); return out(`⏱️ **${p.name} · ${P.w("ot")}: ${xs.length}**\n${P.cut(xs.map((o) => `${dShort(o.date)} · ${o.hours} h · ${P.st(o.status)}`))}`, "ot-management"); }
    if (W.att.test(t) || W.review.test(t)) return personAttendance(c, p);
    if (W.training.test(t)) return training(c, p);
    if (/warning|ព្រមាន|警告|cảnh cáo|babala|amaran/.test(t)) return warnings(c, p);
    if (W.perf.test(t)) return evaluations(c, p);
    if (named[0] || W.profile.test(t) || W.my.test(t)) return profile(c, p);
  }
  if (worker) {
    if (W.calendar.test(t)) return holidays(c);
    if (W.settings.test(t)) return shifts(c);
    return out(`🔒 ${P.w("deny")}`, null);
  }
  if (!plain && ADVICE.test(t)) return null; // advice is for the M4, with the demo's figures (plain: the M4 is busy, so the figures alone)
  const long = Math.max(0, ...active(s).map((x) => (t.includes(x.pos.toLowerCase()) ? x.pos.length : 0)));
  const role = active(s).filter((x) => (t.includes(x.pos.toLowerCase()) && x.pos.length === long) || (c.L !== "en" && raw.includes(P.nm(x.pos)))); // "Who is our HR manager?"
  if (role.length && (/who|name|ជានរណា|是谁|谁是|là ai|sino|siapa/.test(t) || /how many/.test(t) || W.headcount.test(t))) return role.length === 1 ? { ...profile(c, role[0]), first: true, person: role[0].name } : first(`👥 **${P.nm(role[0].pos)}: ${role.length}**\n${P.cut(role.map((x) => `${P.at(x)}`))}`, "employee-center");
  // A department or line the demo does not have.
  if (c.dept && !DEPTS.includes(c.dept)) return first(`🔎 ${P.w("noplace", { x: P.nm(c.dept) })}: ${DEPTS.map(P.nm).join(", ")}.`, "structure-management");
  const lines = [...new Set(active(s).map((x) => x.line).filter((x) => /^Line-/.test(x)))].sort((a, b) => a.slice(5) - b.slice(5));
  if (c.line && !lines.includes(c.line)) return first(`🔎 ${P.w("noplace", { x: c.line })}: ${lines[0]} – ${lines[lines.length - 1]}.`, "structure-management");

  if (TASK_RE.test(t)) return taskList(c);
  if (NOT_HERE.test(t)) return nothing(c);
  if (s.applicants.some((a) => t.includes(a.name.toLowerCase())) || W.recruit.test(t) || /interview|សម្ភាស|面试|phỏng vấn|temu ?duga/.test(t)) return recruitment(c);
  if (/new joiner|new hire|newly joined|who joined|joined this (month|week)|បុគ្គលិកថ្មី|新员工|nhân viên mới|bagong empleyado|pekerja baru/.test(t)) return joiners(c);
  if (/temp(orary)?.?(worker|staff)|agency worker|កម្មករបណ្តោះអាសន្ន|临时工|lao động tạm|công nhân thời vụ|pansamantalang|pekerja sementara/.test(t)) return temps(c);
  if (/face ?(id|machine|scan|recogn)|មុខ|人脸|khuôn mặt|muka/.test(t)) return faces(c);
  if (W.idcard.test(t)) return cards(c);
  if (/warning|ព្រមាន|警告|cảnh cáo|babala|amaran/.test(t)) return warnings(c);
  if (/who approves|approver|approval setting|អ្នកអនុម័ត|审批人|người duyệt|nag-aapruba|pelulus/.test(t)) return approvers(c);
  if (W.nssf.test(t)) return nssf(c);
  if (/\btos\b|tax on salary|salary tax|ពន្ធ|个税|工资税|thuế|buwis|cukai/.test(t)) return salaryTax(c);
  if (/pay ?day|when.{0,20}(paid|salary)|ថ្ងៃបើកប្រាក់|发薪|ngày trả lương|araw ng sahod|hari gaji/.test(t)) return holidays(c);
  if (/pay grade|salary grade|pay scale|salary (range|scale)|basic (salary|pay|wage)|ប្រាក់ខែគោល|基本工资|薪级|lương cơ bản|gaji pokok/.test(t)) return basicPay(c);
  if (W.benefit.test(t) || /deduction|bonus|incentive|union fee|ប្រាក់លើកទឹកចិត្ត|奖金|tiền thưởng|insentibo|insentif|ការកាត់|扣款|khấu trừ|kaltas|potongan/.test(t)) return entries(c);
  if (W.reports.test(t) || /\breports?\b|របាយការណ៍|报告|báo cáo|laporan/.test(t)) return report(c);
  if (W.resign.test(t)) return resign(c);
  if (W.pay.test(t) || /payroll|bank bill|salary/.test(t)) return payroll(c);
  if (W.review.test(t) || /missed scans?|missing attendance|ai ?cam|camera|cctv/.test(t)) return review(c);
  if (W.ot.test(t)) return overtime(c, HOLD.test(t));
  if (W.perf.test(t)) return evaluations(c);
  if (W.training.test(t) || /fire|drill|សមយុទ្ធ|消防|diễn tập/.test(t)) return training(c);
  if (W.contract.test(t) && !W.headcount.test(t)) return contracts(c);
  if (/\blate\b|យឺត|迟到|muộn|\bhuli\b|lewat/.test(t)) return attendance(c, "late");
  if (/left early|leave early|ចេញមុន|早退|về sớm|maaga|balik awal/.test(t)) return attendance(c, "early");
  if (/absent|absence|not at work|did not come|didn't come|no.?show|អវត្តមាន|មិនបានមក|缺勤|没来|vắng|liban|hindi pumasok|tidak hadir/.test(t)) return attendance(c, "absent");
  if (W.leave.test(t)) {
    if (/next week|tomorrow|ស្អែក|សប្តាហ៍ក្រោយ|明天|下周|ngày mai|tuần sau|bukas|susunod na linggo|esok|minggu depan/.test(t)) return leaveOn(c);
    if (/balance|this month|last month|management|report|taken|summary|annual|សមតុល្យ|ខែ|余额|本月|年假|số dư|tháng|balanse|buwan|baki|bulan/.test(t)) return leaveMonth(c);
    return HOLD.test(t) ? leaveWaiting(c) : leaveOn(c);
  }
  if (W.att.test(t) || /at work|who came|មកធ្វើការ|上班/.test(t)) return attendance(c, "all");
  if (W.calendar.test(t)) return holidays(c);
  if (W.settings.test(t)) return shifts(c);
  if (/structure|org(ani[sz]ation)? ?chart|departments?\b|job titles?|positions?\b|រចនាសម្ព័ន្ធ|តារាងអង្គការ|មុខតំណែង|组织|职位|部门|cơ cấu|chức danh|phòng ban|jawatan|jabatan|carta organisasi/.test(t) && !W.headcount.test(t) && !c.dept) return structure(c);
  if (/activity|what happened|latest|recent|សកម្មភាព|动态|hoạt động gần|aktibidad|aktiviti/.test(t)) return activity(c);
  if (W.team.test(t)) return team(c, me);
  if (W.headcount.test(t) || /(បុគ្គលិក|កម្មករ).{0,12}ប៉ុន្មាន|多少人/.test(t) || c.dept || c.line || c.kind || /employee (profile|information|master|data|list|center)|staff (list|summary|information)|workforce|all employees|ព័ត៌មានបុគ្គលិក|员工(信息|资料|名单)|thông tin nhân viên|maklumat pekerja/.test(t)) return headcount(c);
  if (ministryKind(t, page)) return { keep: true };
  return null;
}
