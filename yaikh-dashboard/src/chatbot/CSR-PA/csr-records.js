/* CSR PA — the exact record a question names (Gamini 2026-12-24: "read the data … rebuild the CSR PA so it can reply to
 * every question when the user asks about the data", and the same for ESG / Sustainability).
 * csr-skills.js answers a page ("certificates", "energy"); this file answers one level down: the building, person,
 * standard, clause, zone, chemical, waste type, date or status named in the question.
 *  • Nothing is guessed: every line is read from /api/compliance or the simulated factory's csr views. A figure the
 *    records do not hold (electricity cost, carbon …) is answered with "not recorded" and the nearest figures we do have.
 *  • recordsSkill() returns null when the question names nothing specific, so the page answers stay as they were.
 *  • Labels: our own words in en / km / zh / vi / tl / ms. Record names stay as written in the records. */
import { ppToday, addDays, monthIn, lineOf } from "../pa-skill-kit";
import { readiness, stdName, PROBLEM, STANDARDS, schedStatus, docOutOfDate, findingLate } from "../../csr/auditReadiness";
import { samplesOf, compareLab, probesOf, PARAMS, KH, LAB, limitText } from "../../csr/waterFacts";

const IX = { en: 0, km: 1, zh: 2, vi: 3, tl: 4, ms: 5 };
const T = {
  certificate: ["Certificates & permits", "វិញ្ញាបនបត្រ និងលិខិតអនុញ្ញាត", "证书与许可", "Chứng chỉ và giấy phép", "Mga sertipiko at permit", "Sijil dan permit"],
  audit: ["Audits", "សវនកម្ម", "审核", "Đánh giá", "Mga audit", "Audit"],
  finding: ["Findings (CAP)", "ការរកឃើញ (CAP)", "发现项 (CAP)", "Phát hiện (CAP)", "Mga natuklasan (CAP)", "Penemuan (CAP)"],
  inspection: ["Inspections", "ការត្រួតពិនិត្យ", "检查", "Kiểm tra", "Mga inspeksyon", "Pemeriksaan"],
  legal: ["Legal register", "បញ្ជីច្បាប់", "法规清单", "Sổ pháp lý", "Rehistro ng batas", "Daftar undang-undang"],
  ministry: ["Ministries & suppliers", "ក្រសួង និងអ្នកផ្គត់ផ្គង់", "主管部门与供应商", "Bộ ngành và nhà cung cấp", "Mga ministeryo at supplier", "Kementerian dan pembekal"],
  visit: ["Factory visits", "ដំណើរទស្សនកិច្ចរោងចក្រ", "工厂来访", "Chuyến thăm nhà máy", "Mga pagbisita", "Lawatan kilang"],
  event: ["Compliance calendar", "ប្រតិទិនអនុលោមភាព", "合规日历", "Lịch tuân thủ", "Kalendaryo ng pagsunod", "Kalendar pematuhan"],
  doc: ["Audit documents", "ឯកសារសវនកម្ម", "审核文件", "Tài liệu đánh giá", "Mga dokumento ng audit", "Dokumen audit"],
  req: ["Audit requirements", "តម្រូវការសវនកម្ម", "审核要求", "Yêu cầu đánh giá", "Mga kinakailangan ng audit", "Keperluan audit"],
  program: ["Audit programmes", "កម្មវិធីសវនកម្ម", "审核项目", "Chương trình đánh giá", "Mga programa ng audit", "Program audit"], score: ["Score", "ពិន្ទុ", "得分", "Điểm", "Marka", "Skor"],
  msg: ["Audit messages", "សារសវនកម្ម", "审核沟通", "Tin nhắn đánh giá", "Mga mensahe ng audit", "Mesej audit"],
  issuer: ["Issued by", "ចេញដោយ", "签发机构", "Cơ quan cấp", "Nagbigay", "Dikeluarkan oleh"], owner: ["Responsible", "អ្នកទទួលខុសត្រូវ", "负责人", "Phụ trách", "Responsable", "Bertanggungjawab"],
  building: ["Building", "អគារ", "楼栋", "Tòa nhà", "Gusali", "Bangunan"], issued: ["Issued", "ថ្ងៃចេញ", "签发日期", "Ngày cấp", "Petsa ng isyu", "Tarikh keluar"],
  expires: ["Expires", "ផុតកំណត់", "到期", "Hết hạn", "Mag-e-expire", "Tamat"], status: ["Status", "ស្ថានភាព", "状态", "Trạng thái", "Katayuan", "Status"],
  number: ["Number", "លេខ", "编号", "Số", "Numero", "Nombor"], date: ["Date", "កាលបរិច្ឆេទ", "日期", "Ngày", "Petsa", "Tarikh"], type: ["Type", "ប្រភេទ", "类型", "Loại", "Uri", "Jenis"],
  auditor: ["Auditor", "សវនករ", "审核员", "Đơn vị đánh giá", "Auditor", "Juruaudit"], brand: ["Brand", "ម៉ាក", "品牌", "Thương hiệu", "Brand", "Jenama"], result: ["Result", "លទ្ធផល", "结果", "Kết quả", "Resulta", "Keputusan"],
  severity: ["Severity", "កម្រិតធ្ងន់ធ្ងរ", "严重程度", "Mức độ", "Bigat", "Tahap"], dueL: ["Due", "ថ្ងៃផុតកំណត់", "截止日期", "Hạn", "Takdang petsa", "Tarikh akhir"], evidence: ["Evidence", "ភស្តុតាង", "证据", "Bằng chứng", "Ebidensya", "Bukti"],
  inspector: ["Inspector", "អ្នកត្រួតពិនិត្យ", "检查人", "Người kiểm tra", "Inspektor", "Pemeriksa"], freq: ["How often", "ភាពញឹកញាប់", "频率", "Tần suất", "Dalas", "Kekerapan"], last: ["Last", "ចុងក្រោយ", "上次", "Lần trước", "Huli", "Terakhir"],
  next: ["Next", "បន្ទាប់", "下次", "Lần tới", "Susunod", "Seterusnya"], failed: ["Failed items", "ចំណុចមិនជាប់", "不合格项", "Mục không đạt", "Bagsak na item", "Item gagal"], checks: ["Checks", "ចំណុចពិនិត្យ", "检查项", "Hạng mục", "Mga tsek", "Semakan"],
  law: ["Law", "ច្បាប់", "法规", "Luật", "Batas", "Undang-undang"], gap: ["Gap", "គម្លាត", "差距", "Thiếu sót", "Kakulangan", "Jurang"], contact: ["Contact", "អ្នកទំនាក់ទំនង", "联系人", "Liên hệ", "Kontak", "Hubungi"], phone: ["Phone", "ទូរស័ព្ទ", "电话", "Điện thoại", "Telepono", "Telefon"],
  services: ["For", "សម្រាប់", "事项", "Dùng cho", "Para sa", "Untuk"], host: ["Host", "អ្នកទទួលភ្ញៀវ", "接待人", "Người tiếp", "Host", "Tuan rumah"], purpose: ["Purpose", "គោលបំណង", "目的", "Mục đích", "Layunin", "Tujuan"], report: ["Report", "របាយការណ៍", "报告", "Báo cáo", "Ulat", "Laporan"],
  by: ["Uploaded by", "បង្ហោះដោយ", "上传人", "Người tải lên", "In-upload ni", "Dimuat naik oleh"], clause: ["Clause", "ប្រការ", "条款", "Điều khoản", "Sugnay", "Klausa"], messages: ["Messages", "សារ", "沟通", "Tin nhắn", "Mga mensahe", "Mesej"],
  nofile: ["no document attached", "គ្មានឯកសារភ្ជាប់", "没有附件", "chưa đính kèm tài liệu", "walang nakalakip na dokumento", "tiada dokumen dilampirkan"],
  none: ["No record matches. The list has {n} in all.", "គ្មានកំណត់ត្រាត្រូវគ្នាទេ។ បញ្ជីមានសរុប {n}។", "没有匹配的记录。该清单共 {n} 条。", "Không có hồ sơ khớp. Danh sách có tổng cộng {n}.", "Walang tumugmang record. {n} lahat ang nasa listahan.", "Tiada rekod sepadan. Senarai ada {n} semuanya."],
  more: ["… and {n} more", "… និង {n} ទៀត", "… 还有 {n} 条", "… và {n} mục nữa", "… at {n} pa", "… dan {n} lagi"],
  hr: ["Staff, pay, leave and attendance are in YHR. Ask the HR PA there and it answers from the HR records.", "បុគ្គលិក ប្រាក់ខែ ច្បាប់ និងវត្តមាន មាននៅក្នុង YHR។ សូមសួរ HR PA នៅទីនោះ វាឆ្លើយពីកំណត់ត្រាធនធានមនុស្ស។", "员工、工资、请假和考勤在 YHR。请在那里询问 HR PA，它会根据人事记录回答。", "Nhân viên, lương, nghỉ phép và chấm công ở YHR. Hãy hỏi HR PA tại đó, câu trả lời lấy từ hồ sơ nhân sự.", "Nasa YHR ang empleyado, sahod, leave at attendance. Itanong sa HR PA doon, sumasagot ito mula sa HR records.", "Pekerja, gaji, cuti dan kehadiran ada di YHR. Tanya HR PA di sana, ia menjawab daripada rekod HR."],
  unknown: ["I found no record for “{x}”. This is what the records have:", "ខ្ញុំរកមិនឃើញកំណត់ត្រាសម្រាប់ «{x}» ទេ។ នេះជាអ្វីដែលមានក្នុងកំណត់ត្រា៖", "没有找到“{x}”的记录。记录中有：", "Tôi không tìm thấy hồ sơ cho “{x}”. Hồ sơ hiện có:", "Wala akong nakitang record para sa “{x}”. Ito ang nasa records:", "Saya tidak jumpa rekod untuk “{x}”. Ini yang ada dalam rekod:"],
  cost: ["Electricity cost", "ថ្លៃអគ្គិសនី", "电费", "Chi phí điện", "Gastos sa kuryente", "Kos elektrik"],
  projM: ["Whole month (projected)", "ពេញមួយខែ (ព្យាករណ៍)", "全月（预测）", "Cả tháng (dự kiến)", "Buong buwan (tantiya)", "Sebulan penuh (unjuran)"],
  tariff: ["Sample prices: grid ${g}/kWh, solar ${s}/kWh.", "តម្លៃគំរូ៖ បណ្តាញរដ្ឋ ${g}/kWh សូឡា ${s}/kWh។", "示例电价：电网 ${g}/kWh，太阳能 ${s}/kWh。", "Giá mẫu: điện lưới ${g}/kWh, mặt trời ${s}/kWh.", "Halimbawang presyo: grid ${g}/kWh, solar ${s}/kWh.", "Harga contoh: grid ${g}/kWh, solar ${s}/kWh."],
  noCarbon: ["The records have no carbon or CO₂e figure. These are the energy figures it would be worked out from:", "កំណត់ត្រាមិនមានតួលេខកាបូន ឬ CO₂e ទេ។ នេះជាតួលេខថាមពលដែលប្រើសម្រាប់គណនា៖", "记录中没有碳排放或 CO₂e 数据。以下是可用于计算的能源数据：", "Hồ sơ không có số liệu carbon hay CO₂e. Đây là số liệu năng lượng dùng để tính:", "Walang carbon o CO₂e na numero sa records. Ito ang energy na pagbabatayan:", "Rekod tiada angka karbon atau CO₂e. Ini angka tenaga untuk mengiranya:"],
  noWasteCost: ["The records have no waste cost or income, only kg and treatment.", "កំណត់ត្រាមិនមានថ្លៃ ឬចំណូលពីសំណល់ទេ មានតែ kg និងវិធីព្យាបាល។", "记录中没有废物费用或收入，只有重量和处理方式。", "Hồ sơ không có chi phí hay thu nhập từ chất thải, chỉ có kg và cách xử lý.", "Walang gastos o kita sa basura sa records, kg at paggamot lang.", "Rekod tiada kos atau hasil sisa, hanya kg dan rawatan."],
  noPlace: ["The records do not say where each chemical is stored.", "កំណត់ត្រាមិនបញ្ជាក់ទីកន្លែងរក្សាទុកសារធាតុគីមីនីមួយៗទេ។", "记录中没有每种化学品的存放位置。", "Hồ sơ không ghi nơi cất từng hóa chất.", "Hindi nakasulat sa records kung saan nakaimbak ang bawat kemikal.", "Rekod tidak menyatakan tempat simpanan setiap bahan kimia."],
  noChemCost: ["The records have no chemical price.", "កំណត់ត្រាមិនមានតម្លៃសារធាតុគីមីទេ។", "记录中没有化学品价格。", "Hồ sơ không có giá hóa chất.", "Walang presyo ng kemikal sa records.", "Rekod tiada harga bahan kimia."],
  noRun: ["The records have no running hours for the generator, only kWh.", "កំណត់ត្រាមិនមានម៉ោងដំណើរការម៉ាស៊ីនភ្លើងទេ មានតែ kWh។", "记录中没有发电机运行小时，只有 kWh。", "Hồ sơ không có giờ chạy máy phát, chỉ có kWh.", "Walang oras ng takbo ng generator sa records, kWh lang.", "Rekod tiada jam operasi penjana, hanya kWh."],
  energyT: ["Energy", "ថាមពល", "能源", "Năng lượng", "Enerhiya", "Tenaga"], byBldg: ["by building", "តាមអគារ", "按楼栋", "theo tòa nhà", "ayon sa gusali", "mengikut bangunan"], byUse: ["by use", "តាមការប្រើប្រាស់", "按用途", "theo mục đích", "ayon sa gamit", "mengikut kegunaan"],
  top: ["Highest", "ខ្ពស់បំផុត", "最高", "Cao nhất", "Pinakamataas", "Tertinggi"], low: ["Lowest", "ទាបបំផុត", "最低", "Thấp nhất", "Pinakamababa", "Terendah"], peak: ["Busiest hour", "ម៉ោងប្រើច្រើនបំផុត", "用电高峰时段", "Giờ cao điểm", "Pinakamataas na oras", "Waktu puncak"],
  days7: ["Last 7 days", "៧ ថ្ងៃចុងក្រោយ", "最近 7 天", "7 ngày qua", "Huling 7 araw", "7 hari terakhir"], total: ["Total", "សរុប", "合计", "Tổng", "Kabuuan", "Jumlah"], avg: ["Average a day", "មធ្យមក្នុងមួយថ្ងៃ", "日均", "Trung bình mỗi ngày", "Karaniwan bawat araw", "Purata sehari"],
  ofAll: ["{p}% of the factory", "{p}% នៃរោងចក្រ", "占全厂 {p}%", "{p}% toàn nhà máy", "{p}% ng pabrika", "{p}% daripada kilang"], boards: ["Switch boards", "តាប្លូអគ្គិសនី", "配电柜", "Tủ điện", "Mga switch board", "Papan suis"],
  qty: ["{n} units", "{n} គ្រឿង", "{n} 台", "{n} cái", "{n} piraso", "{n} unit"], checked: ["last check {d}", "ពិនិត្យចុងក្រោយ {d}", "上次检查 {d}", "kiểm tra gần nhất {d}", "huling tsek {d}", "semakan terakhir {d}"],
  solar: ["Solar", "ពន្លឺព្រះអាទិត្យ", "太阳能", "Điện mặt trời", "Solar", "Suria"], grid: ["Grid", "បណ្តាញអគ្គិសនី", "电网", "Điện lưới", "Grid", "Grid"], gen: ["Generator", "ម៉ាស៊ីនភ្លើង", "发电机", "Máy phát", "Generator", "Penjana"], mtd: ["month to date", "ពីដើមខែដល់ពេលនេះ", "本月累计", "từ đầu tháng", "buwan hanggang ngayon", "bulan setakat ini"],
  limit: ["limit", "កម្រិតកំណត់", "限值", "giới hạn", "limitasyon", "had"], over: ["over the limit", "លើសកម្រិត", "超出限值", "vượt giới hạn", "lampas sa limitasyon", "melebihi had"], within: ["within the limit", "ក្នុងកម្រិត", "在限值内", "trong giới hạn", "nasa loob ng limitasyon", "dalam had"],
  airT: ["Air readings", "តម្លៃវាស់ខ្យល់", "空气读数", "Chỉ số không khí", "Mga reading ng hangin", "Bacaan udara"], fans: ["Fans & pumps", "កង្ហារ និងស្នប់", "风扇与水泵", "Quạt và bơm", "Mga bentilador at bomba", "Kipas dan pam"], fan: ["Fan", "កង្ហារ", "风扇", "Quạt", "Bentilador", "Kipas"], pump: ["Pump", "ស្នប់", "水泵", "Bơm", "Bomba", "Pam"],
  on: ["on", "បើក", "开", "bật", "bukas", "hidup"], off: ["off", "បិទ", "关", "tắt", "patay", "mati"], offline: ["disconnected", "ដាច់", "离线", "mất kết nối", "nakadiskonekta", "terputus"],
  waterT: ["Water", "ទឹក", "水", "Nước", "Tubig", "Air"], muni: ["Municipal water cost this month", "ថ្លៃទឹករដ្ឋក្នុងខែនេះ", "本月市政供水费用", "Chi phí nước máy tháng này", "Gastos sa tubig-bayan ngayong buwan", "Kos air perbandaran bulan ini"], perW: ["Per worker a day", "ក្នុងម្នាក់ក្នុងមួយថ្ងៃ", "每人每天", "Mỗi công nhân mỗi ngày", "Bawat manggagawa bawat araw", "Setiap pekerja sehari"], permit: ["Discharge permit", "កម្រិតអនុញ្ញាតបញ្ចេញ", "排放许可", "Giấy phép xả thải", "Permit sa paglabas", "Permit pelepasan"],
  wasteT: ["Waste", "សំណល់", "废物", "Chất thải", "Basura", "Sisa"], treat: ["Treatment", "វិធីព្យាបាល", "处理方式", "Cách xử lý", "Paggamot", "Rawatan"], recycled: ["Recycled", "កែច្នៃឡើងវិញ", "已回收", "Tái chế", "Na-recycle", "Dikitar semula"], topDay: ["Highest day", "ថ្ងៃខ្ពស់បំផុត", "最高日", "Ngày cao nhất", "Pinakamataas na araw", "Hari tertinggi"], lastDay: ["Last day recorded", "ថ្ងៃកត់ត្រាចុងក្រោយ", "最近记录日", "Ngày ghi gần nhất", "Huling araw na naitala", "Hari terakhir direkod"], prev7: ["Previous 7 days", "៧ ថ្ងៃមុន", "前 7 天", "7 ngày trước đó", "Naunang 7 araw", "7 hari sebelumnya"],
  boiler: ["Boiler, last {n} days", "ឡចំហាយ {n} ថ្ងៃចុងក្រោយ", "锅炉，最近 {n} 天", "Nồi hơi, {n} ngày qua", "Boiler, huling {n} araw", "Dandang, {n} hari terakhir"], ash: ["Ash", "ផេះ", "灰渣", "Tro", "Abo", "Abu"], fuel: ["Fuel", "ឥន្ធនៈ", "燃料", "Nhiên liệu", "Panggatong", "Bahan api"],
  chemT: ["Chemicals", "សារធាតុគីមី", "化学品", "Hóa chất", "Mga kemikal", "Bahan kimia"], used: ["Used for", "ប្រើសម្រាប់", "用途", "Dùng cho", "Gamit", "Kegunaan"], vendor: ["Vendor", "អ្នកលក់", "供应商", "Nhà cung cấp", "Vendor", "Vendor"], stock: ["In stock", "ស្តុក", "库存", "Tồn kho", "Nasa stock", "Stok"], issuedM: ["used this month", "ប្រើក្នុងខែនេះ", "本月领用", "dùng tháng này", "nagamit ngayong buwan", "digunakan bulan ini"], batch: ["Batch", "ឡូត៍", "批号", "Lô", "Batch", "Kelompok"], received: ["Received", "ថ្ងៃទទួល", "到货", "Ngày nhận", "Natanggap", "Diterima"],
  labT: ["Two lab tests compared", "ប្រៀបធៀបតេស្តមន្ទីរពិសោធន៍ពីរ", "两次化验对比", "So sánh hai lần xét nghiệm", "Paghahambing ng dalawang lab test", "Perbandingan dua ujian makmal"], labS: ["Outlet lab tests", "តេស្តមន្ទីរពិសោធន៍ទឹកចេញ", "排放口化验", "Xét nghiệm nước đầu ra", "Mga lab test sa outlet", "Ujian makmal salur keluar"],
  better: ["better", "ល្អជាងមុន", "好转", "tốt hơn", "bumuti", "lebih baik"], worse: ["worse", "អន់ជាងមុន", "变差", "xấu hơn", "lumala", "lebih teruk"], same: ["about the same", "ប្រហាក់ប្រហែល", "基本持平", "gần như nhau", "halos pareho", "hampir sama"],
  sixS: ["6S checklist", "បញ្ជី 6S", "6S 检查", "Danh sách 6S", "6S checklist", "Senarai semak 6S"], cause: ["Cause", "មូលហេតុ", "原因", "Nguyên nhân", "Sanhi", "Punca"], weeks: ["Weeks", "សប្តាហ៍", "各周", "Các tuần", "Mga linggo", "Minggu"],
  qbank: ["Question bank", "ធនាគារសំណួរ", "题库", "Ngân hàng câu hỏi", "Question bank", "Bank soalan"], red: ["Red questions", "សំណួរក្រហម", "红色问题", "Câu hỏi đỏ", "Pulang tanong", "Soalan merah"], daily: ["Daily checklist", "បញ្ជីត្រួតពិនិត្យប្រចាំថ្ងៃ", "每日检查表", "Danh sách kiểm tra hằng ngày", "Araw-araw na checklist", "Senarai semak harian"], failedToday: ["Failed today", "មិនជាប់ថ្ងៃនេះ", "今日不合格", "Không đạt hôm nay", "Bagsak ngayon", "Gagal hari ini"],
  works: ["Work of {x}", "ការងាររបស់ {x}", "{x} 负责的事项", "Công việc của {x}", "Mga gawain ni {x}", "Tugas {x}"], ready: ["Evidence readiness", "ការត្រៀមភស្តុតាង", "证据准备度", "Mức sẵn sàng bằng chứng", "Kahandaan ng ebidensya", "Kesediaan bukti"], lowestR: ["Standards, lowest first", "ស្តង់ដារ ពីទាបបំផុត", "标准（从最低开始）", "Tiêu chuẩn, thấp nhất trước", "Mga pamantayan, pinakamababa muna", "Piawaian, terendah dahulu"],
  all: ["All buildings", "គ្រប់អគារ", "所有楼栋", "Tất cả tòa nhà", "Lahat ng gusali", "Semua bangunan"], asOf: ["as of {d}", "គិតត្រឹម {d}", "截至 {d}", "tính đến {d}", "noong {d}", "setakat {d}"],
  "Expired": ["Expired", "ផុតកំណត់ហើយ", "已过期", "Đã hết hạn", "Expired na", "Telah tamat"], "Expiring": ["Expires within 90 days", "ផុតកំណត់ក្នុង ៩០ ថ្ងៃ", "90 天内到期", "Hết hạn trong 90 ngày", "Mag-e-expire sa loob ng 90 araw", "Tamat dalam 90 hari"], "Valid": ["Valid", "មានសុពលភាព", "有效", "Còn hiệu lực", "Balido", "Sah"], "No expiry": ["No expiry date", "គ្មានថ្ងៃផុតកំណត់", "无到期日", "Không có hạn", "Walang expiry", "Tiada tarikh tamat"],
  "Overdue": ["Overdue", "ហួសកំណត់", "逾期", "Quá hạn", "Lampas na", "Tertunggak"], "Fail": ["Failed", "មិនជាប់", "不合格", "Không đạt", "Bagsak", "Gagal"], "Pass": ["Passed", "ជាប់", "合格", "Đạt", "Pasado", "Lulus"], "Open": ["Open", "នៅបើក", "未关闭", "Đang mở", "Bukas", "Terbuka"], "Closed": ["Closed", "បានបិទ", "已关闭", "Đã đóng", "Sarado", "Ditutup"],
  "Planned": ["Planned", "បានគ្រោង", "已计划", "Đã lên kế hoạch", "Nakaplano", "Dirancang"], "Confirmed": ["Confirmed", "បានបញ្ជាក់", "已确认", "Đã xác nhận", "Kumpirmado", "Disahkan"], "Done": ["Done", "រួចរាល់", "已完成", "Đã xong", "Tapos", "Selesai"], "Upcoming": ["Upcoming", "នឹងមកដល់", "即将到来", "Sắp tới", "Paparating", "Akan datang"], "In progress": ["In progress", "កំពុងដំណើរការ", "进行中", "Đang thực hiện", "Isinasagawa", "Sedang berjalan"], "Awaiting verification": ["Awaiting verification", "រង់ចាំផ្ទៀងផ្ទាត់", "待验证", "Chờ xác minh", "Naghihintay ng beripikasyon", "Menunggu pengesahan"],
  "Conditional": ["Conditional", "មានលក្ខខណ្ឌ", "有条件通过", "Có điều kiện", "May kondisyon", "Bersyarat"], "Out of date": ["Out of date", "ហួសសុពលភាព", "已过时", "Quá hạn", "Luma na", "Lapuk"], "Uncategorised": ["Uncategorised", "មិនទាន់ចាត់ប្រភេទ", "未分类", "Chưa phân loại", "Hindi pa nakategorya", "Belum dikategori"], "Categorised": ["Current", "នៅបច្ចុប្បន្ន", "有效", "Còn dùng", "Kasalukuyan", "Semasa"], "Gap": ["Gap", "គម្លាត", "差距", "Thiếu sót", "Kakulangan", "Jurang"], "Not evaluated": ["Not evaluated", "មិនទាន់វាយតម្លៃ", "未评估", "Chưa đánh giá", "Hindi pa nasusuri", "Belum dinilai"], "Compliant": ["Compliant", "អនុលោម", "符合", "Tuân thủ", "Sumusunod", "Patuh"],
  "Major": ["Major", "ធ្ងន់", "严重", "Nặng", "Major", "Major"], "Minor": ["Minor", "ស្រាល", "轻微", "Nhẹ", "Minor", "Minor"], "Zero tolerance": ["Zero tolerance", "មិនអត់ឱន", "零容忍", "Không khoan nhượng", "Zero tolerance", "Sifar toleransi"],
};
const w = (L, k, v = {}) => { const r = T[k]; if (!r) return String(k); return (r[IX[L] || 0] || r[0]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined ? "" : String(v[x]))); };
const nf = (v, dd = 0) => (typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("en-US", { maximumFractionDigits: dd }) : "—");
const sum = (xs, f) => xs.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const rows = (L, xs, n = 10) => xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n${w(L, "more", { n: xs.length - n })}` : "");
const dn = (s) => (s ? Date.parse(`${String(s).slice(0, 10)}T00:00:00Z`) / 864e5 : NaN);
const gapDays = (a, b) => Math.round(dn(b) - dn(a));

/* ───────────── what the question names ───────────── */
const HIGH = /highest|most\b|largest|biggest|\btop\b|maximum|\bmax\b|worst|hottest|ច្រើនបំផុត|ខ្ពស់បំផុត|ក្តៅបំផុត|最高|最多|最大|最热|nhiều nhất|cao nhất|lớn nhất|nóng nhất|pinakamataas|pinakamarami|pinakamainit|paling (tinggi|banyak|panas)|tertinggi|terbanyak/;
const LOW = /lowest|least|smallest|minimum|\bmin\b|coldest|coolest|ទាបបំផុត|តិចបំផុត|最低|最少|最小|thấp nhất|ít nhất|pinakamababa|pinakakaunti|paling (rendah|sedikit)|terendah/;
const bldgIn = (q) => {
  const m = q.match(/\b(?:buildings?|bldg|block|tòa(?: nhà)?|gusali|bangunan)\.?\s*([abc])\b/) || q.match(/អគារ\s*([abc])/) || q.match(/(?:^|[^a-z])([abc])\s*(?:栋|楼|座|号楼)/);
  return m ? m[1].toUpperCase() : /head ?office|\bhq\b|ការិយាល័យកណ្តាល|总部|trụ sở|ibu pejabat/.test(q) ? "HQ" : "";
};
const MON = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const p2 = (n) => String(n).padStart(2, "0");
/** A past month named in the question as its last day (its month-to-date figure is then the whole month), else "". */
export function monthEnd(q0, today) {
  const q = q0.replace(/\bmay\b(?!\s+20\d\d)/g, (x, i) => (/(in|of|for|during|energy|power|electricity|water)\s+$/.test(q0.slice(0, i)) ? x : " "));
  const e = q.match(new RegExp(`\\b(${MON.map((x) => `${x.slice(0, 3)}(?:${x.slice(3)})?`).join("|")})\\b(?:\\s+(20\\d\\d))?`)), n = q.match(/(?:tháng|bulan)\s*(\d{1,2})(?!\d)|(\d{1,2})\s*月/);
  const prev = /last month|previous month|ខែមុន|上个?月|tháng trước|nakaraang buwan|bulan lalu/.test(q);
  let y = Number(today.slice(0, 4)), m = prev ? Number(today.slice(5, 7)) - 1 : e ? MON.findIndex((x) => x.startsWith(e[1])) + 1 : n ? Number(n[1] || n[2]) : 0;
  if (prev && !m) { m = 12; y -= 1; }
  if (m < 1 || m > 12) return "";
  if (e?.[2]) y = Number(e[2]); else if (!prev && m > Number(today.slice(5, 7))) y -= 1;
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); return end < today ? end : "";
}
/** One calendar day named in the question, else "". A day without a year is the latest one that is not in the future. */
export function dayIn(q, today) {
  const iso = q.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/); if (iso) return iso[0];
  if (/yesterday|ម្សិលមិញ|昨天|昨日|hôm qua|kahapon|semalam/.test(q)) return addDays(today, -1);
  const a = q.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MON.map((x) => x.slice(0, 3)).join("|")})[a-z]*\\b(?:\\s+(20\\d\\d))?`));
  const b = q.match(new RegExp(`\\b(${MON.map((x) => x.slice(0, 3)).join("|")})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(20\\d\\d))?`));
  const z = q.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
  const [d, m, y] = a ? [a[1], MON.findIndex((x) => x.startsWith(a[2])) + 1, a[3]] : b ? [b[2], MON.findIndex((x) => x.startsWith(b[1])) + 1, b[3]] : z ? [z[2], Number(z[1]), ""] : [];
  if (!d || Number(d) > 31 || !m) return "";
  const s = `${y || today.slice(0, 4)}-${p2(m)}-${p2(d)}`;
  return !y && s > today ? `${Number(today.slice(0, 4)) - 1}${s.slice(4)}` : s;
}
const STOP = new Set(("a an the of for in on at to from by with and or is are was were be been do does did has have had having can could will would should i me my we our us you your it its this that these those there here what when where who whom whose which why how many much long often any all every each some no not none show list give tell me see find get please about status detail details information info name names record records data figure figures number numbers total count current currently now today yesterday tomorrow week month year last next this past previous upcoming coming soon latest recent new old factory company test "
  + "certificate certificates cert certs certification permit permits licence license licences licenses renew renewal renewals expire expires expired expiring expiry valid audit audits auditor auditors audited auditing finding findings cap caps corrective action actions inspection inspections inspect inspected inspector plan plans legal law laws requirement requirements register ministry ministries supplier suppliers contact contacts phone visit visits visitor visitors event events document documents doc docs file files evidence message messages comment comments communication clause clauses question questions responsible owner owned owns person in-charge charge overdue late open opened closed failed fail fails pass passed passing result results score major minor compliance compliant standard standards need needs needed due date dates done finished complete completed missing upload uploaded uploads uploader categorised categorized uncategorised uncategorized schedule scheduled check checks building buildings block bldg line item items issue issues between before after than more less most least highest lowest say says said still yet ready happen happened happening held hold holds sign signed issued issuer review reviewed gap gaps readiness out per also only just other").split(/\s+/));
const words = (q) => (q.match(/[a-z0-9][a-z0-9&/.-]*/g) || []).map((x) => x.replace(/[.\-/]+$/, "")).filter((x) => x.length > 2 && !STOP.has(x) && !/^\d+$/.test(x));
const stem = (x) => x.replace(/(ies|es|s|ing|ed)$/, "");
/** The longest run of characters the question shares with a translated name (Khmer and Chinese have no spaces to split on). */
const shared = (q, name, min) => { const s = String(name || "").replace(/\s+/g, ""), z = q.replace(/\s+/g, ""); let best = 0; for (let i = 0; i < s.length; i += 1) { let n = best + 1; while (i + n <= s.length && z.includes(s.slice(i, i + n))) { best = n; n += 1; } } return best >= min ? best : 0; };

/** Which of the names the question means: by its words in English, or by the translated name in the other languages. */
function named(q, names, L, say, extra = {}) {
  const qs = words(q).map(stem); const own = (n) => (L === "en" ? "" : String(say(L, n) || "").toLowerCase());
  const scored = names.map((n) => {
    const toks = `${n} ${extra[n] || ""}`.toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2 && !STOP.has(x)).map(stem);
    if (n.length > 5 && q.includes(n.toLowerCase())) return [n, 50 + n.length];
    const en = new Set(qs.filter((x) => toks.some((y) => y === x || (x.length > 3 && y.startsWith(x)) || (y.length > 3 && x.startsWith(y))))).size;
    const tn = own(n); const lo = tn && tn !== n.toLowerCase() ? (q.includes(tn) ? 9 : L === "km" ? shared(q, tn, 6) / 6 : L === "zh" ? shared(q, tn, 2) / 2 : 0) : 0;
    return [n, Math.max(en, lo)];
  }).filter(([, s]) => s > 0);
  const top = Math.max(0, ...scored.map(([, s]) => s));
  return scored.filter(([, s]) => s === top).map(([n]) => n);
}

/* ───────────── compliance: one shape for every kind of record ───────────── */
const C = "/compliance";
const KIND = [
  ["msg", /messages?|comments?|communicat|chat with|what did the auditor|សារ(?!ធាតុ)|留言|沟通|tin nhắn|mensahe|mesej/, "Control Audit Document", `${C}/audit-documents`],
  ["doc", /\bdocuments?\b|\bdocs?\b|\bfiles?\b|\buploads?\b|uploaded|uncategori[sz]ed|\bmanual\b|procedure|\blog\b|ឯកសារ|文件|文档|tài liệu|dokumento|dokumen/, "Control Audit Document", `${C}/audit-documents`],
  ["finding", /\bcaps?\b|\bcap-?\d+|corrective|finding|non.?conform|ការរកឃើញ|កែតម្រូវ|纠正|整改|发现项|khắc phục|phát hiện|natuklasan|pembetulan|penemuan/, "Audit Program · CAP", `${C}/audit-program?view=findings`],
  ["certificate", /certif|permit|licen[cs]e|registration|វិញ្ញាបនបត្រ|អាជ្ញាប័ណ្ណ|លិខិតអនុញ្ញាត|证书|许可|执照|chứng nhận|chứng chỉ|giấy phép|sertipiko|lisensya|sijil|lesen/, "Compliance Certificates", `${C}/certificates`],
  ["inspection", /inspect|ត្រួតពិនិត្យ|检查|巡检|kiểm tra|inspeksyon|pemeriksaan/, "Inspection Dashboard", `${C}/inspection-dashboard`],
  ["visit", /\bvisit|\bvip\b|ទស្សន|来访|参观|访问|chuyến thăm|đến thăm|bisita|lawatan/, "Visit Details", `${C}/visit-details`],
  ["event", /\bdrills?\b|\bevents?\b|sampling|indemnity|សមយុទ្ធ|演习|diễn tập|pagsasanay sa sunog|latihan kebakaran/, "Compliance Calendar", `${C}/compliance-calendar`],
  ["legal", /\blegal\b|\blaws?\b|prakas|sub-?decree|regulation|ច្បាប់|法规|法律|pháp lý|pháp luật|batas|undang/, "Legal Register", `${C}/legal-register`],
  ["req", /requirements?|\bclauses?\b|តម្រូវការ|ប្រការ|条款|要求|yêu cầu|điều khoản|kinakailangan|keperluan|klausa/, "Control Audit Document", `${C}/audit-documents`],
  ["ministry", /ministr|supplier|service (provider|company)|authorit|\bcontacts?\b|phone|telephone|who (do|should) (i|we) call|ក្រសួង|អ្នកផ្គត់ផ្គង់|ទូរស័ព្ទ|主管部门|供应商|电话|bộ ngành|nhà cung cấp|điện thoại|ministeryo|telepono|kementerian|pembekal|telefon/, "Ministry / Supplier", `${C}/ministry-supplier`],
  ["program", /programmes?\b|\bprograms?\b|\bscores?\b|កម្មវិធី|ពិន្ទុ|分数|得分|điểm số|marka|\bskor\b/, "Audit Program", `${C}/audit-program?view=programmes`],
  ["audit", /audit|សវនកម្ម|សវនករ|审核|审计|验厂|kiểm toán|đánh giá/, "Audit Schedule", `${C}/audit-schedule`],
];
const ASK = [ // status words, the most specific first
  ["Uncategorised", /uncategori[sz]ed|not categori[sz]ed|មិនទាន់ចាត់|未分类|chưa phân loại|belum dikategori/], ["Awaiting verification", /await|verif|រង់ចាំផ្ទៀង|待验证|chờ xác minh/], ["In progress", /in progress|ongoing|កំពុងដំណើរការ|进行中|đang thực hiện/],
  ["Not evaluated", /not (yet )?evaluated|មិនទាន់វាយតម្លៃ|未评估|chưa đánh giá/], ["No expiry", /no expiry|never expire|without expiry|无到期/], ["Out of date", /out.?of.?date|outdated|过时/],
  ["Overdue", /overdue|\blate\b|past due|ហួស|逾期|quá hạn|lampas|tertunggak|lewat/], ["Expired", /\bexpired\b|ផុតកំណត់ហើយ|បានផុតកំណត់|已过期|过期|đã hết hạn|expired na|telah tamat|luput/], ["Expiring", /expiring|expires? soon|expire (this|next|in)|need.{0,8}renew|ជិតផុត|即将到期|sắp hết hạn|malapit|akan tamat/],
  ["Fail", /\bfail|មិនជាប់|បរាជ័យ|不合格|未通过|không đạt|bagsak|gagal/], ["Conditional", /conditional|有条件/], ["Pass", /\bpass(ed|es)?\b|បានជាប់|合格|通过|\bđạt\b|pumasa|pasado|\blulus\b/],
  ["Zero tolerance", /zero.?tolerance|零容忍/], ["Major", /\bmajor\b|serious|ធ្ងន់|严重|nghiêm trọng/], ["Minor", /\bminor\b|ស្រាល|轻微/], ["Gap", /\bgaps?\b|គម្លាត|差距/], ["Compliant", /\bcompliant\b/],
  ["Closed", /\bclosed\b|បានបិទ|已关闭|đã đóng|sarado|ditutup/], ["Open", /\bopen\b|not closed|unresolved|នៅបើក|未关闭|đang mở|terbuka/], ["Confirmed", /confirmed|已确认/], ["Upcoming", /upcoming|coming up|នឹងមក|即将|sắp tới|paparating|akan datang/], ["Valid", /\bvalid\b|有效|còn hiệu lực|balido|\bsah\b/],
];
const AUDIT_TYPE = [["Internal", /\binternal\b|ផ្ទៃក្នុង|内部|nội bộ|dalaman/], ["2nd-party customer", /customer|2nd.?party|buyer audit|客户/], ["3rd-party certification", /3rd.?party|third.?party|第三方/], ["Surveillance", /surveillance|监督/], ["Re-certification", /re-?certif|再认证/]];
const flag = (tags) => (tags.includes("Closed") && !tags.includes("Fail") ? "" : tags.some((x) => ["Expired", "Overdue", "Fail", "Zero tolerance"].includes(x)) ? "🔴 " : tags.some((x) => ["Expiring", "Gap", "Not evaluated", "Out of date", "Conditional"].includes(x)) ? "🟠 " : "");

/** Every compliance record as { g, head, line, card, hay, tags, person, bldg, std, date } — line = one row, card = every field. */
function toRecords(items, R, t) {
  const of = (k) => items.filter((x) => x.kind === k), out = [];
  const add = (g, r, head, o) => out.push({ g, r, head, tags: [], person: "", bldg: "", std: "", date: "", dates: [], ...o, hay: [head, ...Object.values(r).filter((v) => typeof v === "string"), ...(Array.isArray(r.checklist) ? r.checklist : [])].join(" ").toLowerCase() });
  of("certificate").forEach((x) => { const s = !x.expires ? "No expiry" : gapDays(t, x.expires) < 0 ? "Expired" : gapDays(t, x.expires) <= 90 ? "Expiring" : "Valid"; add("certificate", x, x.name, { tags: s === "Expiring" ? ["Expiring", "Valid"] : [s], person: x.owner, bldg: x.building, date: x.expires, dates: [x.expires, x.issued], line: (L) => `${x.expires ? `${w(L, "expires")} ${x.expires}` : w(L, "No expiry")} · ${x.owner || "—"}`, card: [["status", s], ["expires", x.expires], ["issuer", x.issuer], ["number", x.number], ["building", x.building], ["owner", x.owner], ["issued", x.issued]] }); });
  of("audit_sched").forEach((x) => { const s = schedStatus(x, t); add("audit", x, x.title || `${stdName(x.std)} · ${x.type}`, { tags: [s, x.result, ...(!["Done", "Closed", "Cancelled"].includes(s) && s !== "Overdue" ? ["Upcoming"] : [])].filter(Boolean), person: x.owner, bldg: x.building, std: x.std, date: x.date, dates: [x.date], type: x.type, line: (L) => `${x.date}${x.title ? ` · ${stdName(x.std)}` : ""} · ${x.auditor || "—"} · ${w(L, s)}${x.result ? ` · ${w(L, x.result)}` : ""}`, card: [["status", s], ["date", x.date], ["type", x.type], ["brand", x.brand], ["auditor", x.auditor], ["result", x.result], ["building", x.building], ["owner", x.owner]] }); });
  const doneBy = new Map(of("audit_sched").map((a) => [a.id, a]));
  of("finding").forEach((x) => { const a = doneBy.get(x.audit_id); add("finding", x, `${x.ref} · ${x.finding}`, { tags: [x.status, x.severity, ...(findingLate(x, t) ? ["Overdue"] : []), ...(x.status !== "Closed" ? ["Open"] : [])], person: x.owner, std: a?.std || "", date: x.due, dates: [x.due], line: (L) => `${w(L, x.severity)} · ${w(L, x.status)} · ${w(L, "dueL")} ${x.due || "—"} · ${x.owner}`, card: [["status", x.status], ["severity", x.severity], ["dueL", x.due], ["owner", x.owner], ["evidence", x.evidence], ["audit", a ? `${a.title || `${stdName(a.std)} · ${a.type}`} · ${a.date}` : x.program]] }); });
  of("inspection").forEach((x) => { const late = x.next && gapDays(t, x.next) < 0; add("inspection", x, x.name, { tags: [...(late ? ["Overdue"] : []), Number(x.failed_items) ? "Fail" : "Pass"], person: x.inspector, bldg: x.area, date: x.last, dates: [x.last, x.next], line: (L) => `${w(L, "last")} ${x.last || "—"} (${w(L, Number(x.failed_items) ? "Fail" : "Pass")}${Number(x.failed_items) ? `: ${x.failed_items}` : ""}) · ${w(L, "next")} ${x.next || "—"} · ${x.inspector}`, card: [["result", Number(x.failed_items) ? "Fail" : "Pass"], ["failed", String(x.failed_items || 0)], ["last", x.last], ["next", `${x.next || "—"}`], ["status", late ? "Overdue" : ""], ["freq", x.frequency], ["building", x.area], ["inspector", x.inspector], ["checks", (x.checklist || []).join("; ")]] }); });
  of("legal").forEach((x) => add("legal", x, x.requirement, { tags: [x.evaluation], person: x.owner, date: x.last_evaluated, dates: [x.last_evaluated], line: (L) => `${w(L, x.evaluation)}${x.gap ? ` (${x.gap})` : ""} · ${x.law} · ${x.owner}`, card: [["status", x.evaluation], ["gap", x.gap], ["law", x.law], ["type", x.area], ["owner", x.owner], ["last", x.last_evaluated]] }));
  of("ministry").forEach((x) => add("ministry", x, x.name, { line: () => `${x.contact || "—"} · ${x.phone || "—"} · ${x.services || x.role || ""}`, card: [["contact", x.contact], ["phone", x.phone], ["services", x.services], ["type", x.type]] }));
  of("visit").forEach((x) => add("visit", x, x.visitor_org, { tags: [x.status], person: x.host, date: x.date, dates: [x.date], line: (L) => `${x.date} · ${x.purpose} · ${w(L, x.status)} · ${x.host}`, card: [["date", x.date], ["status", x.status], ["type", x.type], ["purpose", x.purpose], ["host", x.host], ["report", x.report]] }));
  of("event").forEach((x) => add("event", x, x.title, { tags: x.date >= t ? ["Upcoming"] : ["Done"], date: x.date, dates: [x.date], line: () => `${x.date}${x.note ? ` · ${x.note}` : ""}`, card: [["date", x.date], ["type", x.category], ["purpose", x.note]] }));
  of("program").forEach((x) => { const late = x.next_audit && gapDays(t, x.next_audit) < 0; add("program", x, x.name, { tags: late ? ["Overdue"] : [], person: x.owner, std: x.std, date: x.next_audit, dates: [x.next_audit], line: (L) => `${w(L, "score")} ${x.score || "—"} · ${w(L, "last")} ${x.last_audit || "—"} · ${w(L, "next")} ${x.next_audit || "—"} · ${x.owner}`, card: [["score", x.score], ["last", x.last_audit], ["next", x.next_audit], ["status", late ? "Overdue" : ""], ["owner", x.owner]] }); });
  of("audit_doc").forEach((x) => { const s = !x.std ? "Uncategorised" : docOutOfDate(x, t) ? "Out of date" : "Categorised"; add("doc", x, x.name, { tags: s === "Out of date" ? [s, ...(x.expires ? ["Expired"] : [])] : [s], person: x.uploaded_by, std: x.std, date: x.doc_date, dates: [x.doc_date, x.expires], line: (L) => `${x.std ? `${stdName(x.std)} ${(x.clauses || []).join(", ")}` : w(L, "Uncategorised")} · ${x.doc_date} · ${x.uploaded_by}${s === "Out of date" ? ` · ${w(L, s)}` : ""}`, card: [["status", s], ["audit", x.std ? `${stdName(x.std)} ${(x.clauses || []).join(", ")}` : ""], ["date", x.doc_date], ["expires", x.expires], ["by", x.uploaded_by]] }); });
  of("audit_msg").forEach((x) => add("msg", x, `${stdName(x.std)} ${x.clause}`, { person: x.author, std: x.std, clause: x.clause, date: String(x.at).slice(0, 10), dates: [String(x.at).slice(0, 10)], line: () => `${x.at} · ${x.author}: ${x.text}`, card: [["date", x.at], ["by", x.author], ["messages", x.text]] }));
  R.reqs.forEach((x) => { const p = PROBLEM[x.problem]; add("req", x, `${stdName(x.std)} ${x.clause} · ${x.question}`, { tags: p.group === "missing" ? ["Gap"] : [], std: x.std, clause: x.clause, problem: x.problem, line: () => p.label, card: [["status", p.label], ["type", x.section], ["evidence", x.ev.map((d) => d.name).join("; ") || "nofile"], ["law", x.legal_ref], ["messages", R.msgs.filter((m) => m.std === x.std && m.clause === x.clause).map((m) => `${m.at} ${m.author}: ${m.text}`).join(" / ")]] }); });
  return out;
}

const personName = (s) => String(s || "").replace(/\s*\(.*$/, "").trim();
const personsOf = (recs) => [...new Set(recs.map((r) => personName(r.person)).filter((n) => /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(n)))];
function personIn(q, recs) {
  const all = personsOf(recs); const full = all.filter((n) => q.includes(n.toLowerCase()) || q.includes(n.toLowerCase().split(" ").reverse().join(" ")));
  if (full.length) return full;
  const one = all.filter((n) => n.toLowerCase().split(" ").some((x) => x.length > 3 && new RegExp(`\\b${x}\\b`).test(q)));
  return one.length <= 2 ? one : [];
}
const clauseIn = (q, recs) => { const m = q.toUpperCase().match(/\b(?:W|PA|G|H|B|CT|OT|FS|S)\d{1,2}\b|\b\d{1,2}(?:\.\d{1,2}){1,2}\b/g) || []; return m.find((c) => recs.some((r) => r.clause === c)) || ""; };

const show = (L, r, tl) => {
  const val = (k, v) => (v === "nofile" ? w(L, "nofile") : v === "All" ? w(L, "all") : T[v] ? w(L, v) : k === "status" || k === "type" || k === "freq" ? tl(L, v) : v);
  return `${flag(r.tags)}**${r.head}**\n${r.card.filter(([, v]) => v).map(([k, v]) => `• ${w(L, k)}: ${val(k, v)}`).join("\n")}`;
};

/** The compliance records a question names, or null when it names none (the page answer is the right one then). */
async function complianceRecords(q, L, x, only) {
  const kind = only ? KIND.find(([k]) => k === only) : KIND.find(([, re]) => re.test(q));
  const { recs, t, R } = x; const std = x.std;
  const clause = clauseIn(q, recs), persons = personIn(q, recs), bldg = bldgIn(q), brand = (q.match(/\bbrand ([a-e])\b|品牌\s*([a-e])|ម៉ាក\s*([a-e])/) || []).slice(1).find(Boolean) || "", firm = (q.match(/auditor firm (\d)/) || [])[1] || "";
  // a clause of a standard: the requirement with its evidence and messages
  if (clause && (!kind || ["req", "doc", "msg", "audit"].includes(kind[0]) || std)) {
    const hit = recs.filter((r) => r.g === "req" && r.clause === clause && (!std || r.std === std));
    if (hit.length) return { text: hit.slice(0, 3).map((r) => `📋 ${show(L, r, x.tl)}`).join("\n\n"), fn: "Control Audit Document", path: `${C}/audit-documents` };
  }
  if (!kind) return null;
  const [g, , fn, path] = kind; const label = [w(L, g)]; let list = recs.filter((r) => r.g === g); const total = list.length;
  let status = ASK.filter(([, re]) => re.test(q)).map(([k]) => k).filter((k) => list.some((r) => r.tags.includes(k)) || /^(Overdue|Expired|Fail|Open|Closed|Major|Minor|Out of date|Uncategorised)$/.test(k)).slice(0, 2);
  if (g === "certificate" && status.includes("Expiring")) status = ["Expiring"];
  if (g === "legal" && status.includes("Open")) status = status.filter((k) => k !== "Open");
  if (g === "req" && status.includes("Gap") && !/missing/.test(q)) status = [];
  if (g === "audit" && status.includes("Conditional")) status = ["Conditional"];
  if (status.includes("Overdue") && status.includes("Open")) status = ["Overdue"];
  // these words only say "tell me about it" for a record that has no such state
  let used = 0; const cut = (f, name) => { const y = list.filter(f); list = y; used += 1; if (name) label.push(name); };
  if (std && list.some((r) => r.std)) cut((r) => r.std === std, stdName(std));
  else if (std) { const own = (r) => r.hay.includes(std.toLowerCase()); if (list.some(own)) cut(own, stdName(std)); else if (g === "certificate") return { unknown: `${stdName(std)}` }; }
  if (persons.length) cut((r) => persons.some((n) => String(r.person).includes(n)), persons.join(" / "));
  if (brand) cut((r) => r.hay.includes(`brand ${brand}`), `Brand ${brand.toUpperCase()}`);
  if (firm) cut((r) => r.hay.includes(`auditor firm ${firm}`), `Auditor Firm ${firm}`);
  if (bldg && bldg !== "HQ") { const own = (r) => new RegExp(`building ${bldg.toLowerCase()}\\b`).test(r.hay); if (list.some(own)) cut(own, `${w(L, "building")} ${bldg}`); else if (list.some((r) => r.bldg)) cut((r) => r.bldg === "All", `${w(L, "building")} ${bldg} (${w(L, "all")})`); }
  if (g === "audit") { const ty = AUDIT_TYPE.find(([, re]) => re.test(q)); if (ty) cut((r) => r.type === ty[0], x.tl(L, ty[0])); }
  if (g === "inspection") { const ca = [["Health & Safety", /health|safety|សុវត្ថិភាព|安全|an toàn|kaligtasan|keselamatan/], ["Technical", /technical|បច្ចេកទេស|技术|kỹ thuật|teknikal/], ["Environment", /environment|បរិស្ថាន|环境|môi trường|kapaligiran|alam sekitar/]].find(([, re]) => re.test(q)); if (ca) cut((r) => r.r.category === ca[0], x.tl(L, ca[0])); }
  if (g === "ministry" && /supplier|service (provider|compan)|អ្នកផ្គត់ផ្គង់|供应商|nhà cung cấp|pembekal/.test(q) && !/ministr|ក្រសួង|主管/.test(q)) cut((r) => /provider|laborator/i.test(r.r.type), "");
  const line = lineOf(q); if (line && ["finding", "legal"].includes(g)) cut((r) => r.hay.includes(line.replace("-", " ").toLowerCase()), line.replace("-", " "));
  // the month or year named; a month already gone this year means the next one when only that has records
  const day = dayIn(q, t), ym = !day && monthIn(q, t), yr = (q.match(/\b(20\d\d)\b/) || [])[1] || (/this year|ឆ្នាំនេះ|今年|năm nay|ngayong taon|tahun ini/.test(q) ? t.slice(0, 4) : /next year|ឆ្នាំក្រោយ|明年|năm sau|susunod na taon|tahun depan/.test(q) ? String(Number(t.slice(0, 4)) + 1) : "");
  const on = (p) => (r) => (/issued|ចេញ|签发/.test(q) && g === "certificate" ? r.dates.slice(1) : g === "inspection" && /next|due|បន្ទាប់|下次/.test(q) ? [r.r.next] : g === "inspection" ? r.dates : [r.date]).some((d) => String(d || "").startsWith(p));
  if (day && list.some(on(day))) cut(on(day), day);
  else if (ym) { const later = `${Number(ym.slice(0, 4)) + 1}${ym.slice(4)}`; const use = !list.some(on(ym)) && !/\b20\d\d\b/.test(q) && list.some(on(later)) ? later : ym; cut(on(use), use); }
  else if (yr && list.some((r) => r.date)) cut(on(yr), yr);
  if (status.length) cut((r) => status.every((k) => r.tags.includes(k)), status.map((k) => w(L, k)).join(" · "));
  // names in the question: the words that some of the records hold, but not all of them
  const known = `${persons.join(" ")} ${brand ? `brand ${brand}` : ""} ${firm ? "firm" : ""} ${std} wrap bsci higg ilo gmp grs bpaf c-tpat oeko-tex tex fslm iso amfori fem ${MON.join(" ")} ${MON.map((m) => m.slice(0, 3)).join(" ")} health safety technical environment environmental internal customer surveillance party confirmed planned upcoming verified verification tolerance zero evaluated categorised progress conditional`.toLowerCase().split(/\s+/);
  const toks = words(q).filter((y) => !known.includes(y)), missing = [];
  const pool = list.length ? list : [];
  const hits = toks.map((y) => [y, pool.filter((r) => new RegExp(`(^|[^a-z])${stem(y).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}`).test(r.hay))]);
  hits.forEach(([y, h]) => { if (!h.length) missing.push(y); });
  let useful = hits.filter(([, h]) => h.length && h.length < pool.length);
  if (!useful.length && (L === "km" || L === "zh")) { const s = pool.map((r) => [r, shared(q, x.tl(L, r.head.replace(/^CAP-\d+ · /, "")), L === "km" ? 9 : 3)]); const top = Math.max(0, ...s.map(([, n]) => n)); const h = s.filter(([, n]) => n && n === top).map(([r]) => r); if (h.length && h.length < pool.length) useful = [["", h]]; }
  if (useful.length) { const score = new Map(); useful.forEach(([, h]) => h.forEach((r) => score.set(r, (score.get(r) || 0) + Math.log(1 + pool.length / h.length)))); const top = Math.max(...score.values()); list = pool.filter((r) => (score.get(r) || 0) >= top - 1e-9); used += 1; }
  if (!used) {
    if (g === "audit" && /who (is|are) the auditor|\bauditors\b|which auditor/.test(q)) return { text: `🗓️ **${w(L, "auditor")}**\n${rows(L, [...new Set(list.map((r) => r.r.auditor))].map((a) => { const m = list.filter((r) => r.r.auditor === a); return `${a}: ${[...new Set(m.map((r) => stdName(r.std)))].join(", ")}`; }))}`, fn, path };
    if (g === "doc" && HIGH.test(q) && /who|upload/.test(q)) { const by = Object.entries(list.reduce((o, r) => ({ ...o, [r.person]: (o[r.person] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]); return { text: `📁 **${w(L, "by")}: ${by[0][0]} (${by[0][1]})**\n${rows(L, by.map(([n, c]) => `${n}: ${c}`))}`, fn, path }; }
    if (g === "doc" && /how many|total|ប៉ុន្មាន|多少|bao nhiêu|ilan|berapa/.test(q)) { const by = Object.entries(list.reduce((o, r) => { const k = r.std ? stdName(r.std) : w(L, "Uncategorised"); return { ...o, [k]: (o[k] || 0) + 1 }; }, {})).sort((a, b) => b[1] - a[1]); return { text: `📁 **${w(L, "doc")}: ${total}**\n${rows(L, by.map(([n, c]) => `${n}: ${c}`), 16)}`, fn, path }; }
    if (g === "req") { const by = R.audits.filter((a) => a.total); return { text: `📋 **${w(L, "req")}: ${R.total}** · ${w(L, "ready")} ${R.pct}% (${R.complete}/${R.total})\n${rows(L, by.map((a) => `${stdName(a.k)}: ${a.complete}/${a.total} (${a.pct}%)`), 16)}`, fn, path }; }
    if (g === "msg") return { text: `💬 **${w(L, "msg")}: ${total}**\n${rows(L, [...list].sort((a, b) => b.date.localeCompare(a.date)).map((r) => `${r.head} · ${r.line(L)}`))}`, fn, path };
    if (g === "program") return { text: `📋 **${w(L, g)}: ${total}**\n${rows(L, list.map((r) => `${flag(r.tags)}${r.head} · ${r.line(L)}`))}`, fn, path };
    if (g === "event") return { text: `📅 **${w(L, g)}: ${total}**\n${rows(L, [...list].sort((a, b) => a.date.localeCompare(b.date)).map((r) => `${r.head} · ${r.line(L)}`))}`, fn, path };
    if (L === "en" && missing.length && !["audit"].includes(g)) return { unknown: missing.join(" ") };
    return null;
  }
  // "next …": the earliest one still to come
  if (/\bnext\b|បន្ទាប់|下一?次|tiếp theo|sắp tới|susunod|seterusnya/.test(q) && ["audit", "visit", "event"].includes(g) && !ym && !yr) { const up = list.filter((r) => r.date >= t && !r.tags.includes("Done") && !r.tags.includes("Closed")).sort((a, b) => a.date.localeCompare(b.date)); if (up.length) list = up.slice(0, 1); }
  const head = label.filter(Boolean).join(" · ");
  if (!list.length) return { text: `🔎 **${head}: 0**\n${w(L, "none", { n: total })}`, fn, path };
  if (list.length === 1) return { text: `🔎 ${/how many|ប៉ុន្មាន|多少|几|bao nhiêu|ilan|berapa/.test(q) ? `**${head}: 1**\n` : ""}${show(L, list[0], x.tl)}`, fn, path };
  const order = g === "audit" || g === "visit" || g === "event" ? [...list].sort((a, b) => a.date.localeCompare(b.date)) : g === "certificate" ? [...list].sort((a, b) => (a.date || "9").localeCompare(b.date || "9")) : g === "req" ? [...list].sort((a, b) => (b.tags.length - a.tags.length)) : list;
  return { text: `🔎 **${head}: ${list.length}**\n${rows(L, order.map((r) => `${flag(r.tags)}${r.head} · ${r.line(L)}`), 12)}`, fn, path };
}

/** One person: everything that carries their name. */
function personWork(q, L, x) {
  const ps = personIn(q, x.recs); if (ps.length !== 1) return null;
  const mine = x.recs.filter((r) => String(r.person).includes(ps[0])); const by = [...new Set(mine.map((r) => r.g))];
  const hot = mine.filter((r) => r.tags.some((k) => ["Expired", "Overdue", "Fail", "Gap", "Out of date"].includes(k)) && !r.tags.includes("Closed"));
  return { text: `👤 **${w(L, "works", { x: ps[0] })}**\n${rows(L, by.map((g) => `${w(L, g)}: ${mine.filter((r) => r.g === g).length}`))}${hot.length ? `\n\n${rows(L, hot.map((r) => `${flag(r.tags)}${r.head} · ${r.line(L)}`), 8)}` : ""}`, fn: "Compliance Overview", path: `${C}/overview` };
}

/** A standard on its own ("tell me about WRAP"): readiness, documents, next audit and findings together. */
function standardCard(L, x) {
  const s = x.std, a = x.R.audits.find((y) => y.k === s); if (!a) return null;
  const of = (g) => x.recs.filter((r) => r.g === g && r.std === s); const next = of("audit").filter((r) => r.tags.includes("Upcoming")).sort((p, q) => p.date.localeCompare(q.date))[0], late = of("audit").filter((r) => r.tags.includes("Overdue"));
  const done = of("audit").filter((r) => r.r.result).sort((p, q) => q.date.localeCompare(p.date))[0]; const f = of("finding");
  return { text: `📘 **${stdName(s)}${a.full && a.full !== stdName(s) ? ` · ${a.full}` : ""}**\n${rows(L, [
    `${w(L, "ready")}: ${a.pct}% (${a.complete}/${a.total})`, `${w(L, "doc")}: ${of("doc").length}`, next && `${w(L, "next")}: ${next.head} · ${next.line(L)}`, ...late.map((r) => `🔴 ${r.head} · ${r.line(L)}`), done && `${w(L, "last")}: ${done.head} · ${done.line(L)}`,
    f.length && `${w(L, "finding")}: ${f.length} (${w(L, "Open")} ${f.filter((r) => r.tags.includes("Open")).length})`].filter(Boolean))}`, fn: "Control Audit Document", path: `${C}/audit-documents` };
}

/* ───────────── ESG: the building, room, use, type, chemical or day a question names ───────────── */
const ENERGY = /energy|kwh|electric|power|\bgrid\b|generator|transformer|consum|solar|\bmeters?\b|ថាមពល|អគ្គិសនី|សូឡា|能源|用电|电|太阳能|năng lượng|\bđiện\b|điện|kuryente|enerhiya|tenaga|elektrik|suria/;
const WATER = /water|intake|discharg|\bm3\b|m³|ទឹក|水|nước|tubig|\bair\b(?= (untuk|di|bulan|hari))/;
const AIRQ = /二氧化碳|កាបូនឌីអុកស៊ីត|\bair\b|co2|co₂|pm ?2|pm ?10|tvoc|ch2o|formaldehyde|temperature|humid|\bhot(test)?\b|\bcold(est)?\b|air quality|ខ្យល់|សីតុណ្ហភាព|សំណើម|空气|温度|湿度|không khí|nhiệt độ|độ ẩm|hangin|temperatura|udara|suhu|kelembapan/;
const WASTE = /waste(?!.?water)|garbage|rubbish|off.?cut|recycl|landfill|incinerat|\btrash\b|កំណាត់|សំណល់|សំរាម|废物|垃圾|废料|边角料|回收|\brác\b|chất thải|tái chế|basura|\bsisa\b/;
const CHEM = /chemical|vendor|\bbatch\b|គីមី|化学|hóa chất|kemikal|bahan kimia/;
const AIRK = [["co2", /co2|co₂|carbon dioxide|二氧化碳|កាបូនឌីអុកស៊ីត/], ["pm25", /pm ?2\.?5/], ["pm10", /pm ?10/], ["tvoc", /tvoc|voc/], ["ch2o", /ch2o|formaldehyde|甲醛/], ["rh", /humid|សំណើម|湿度|độ ẩm|halumigmig|kelembapan/], ["temp", /temperature|\bhot|\bcold|\bcool|សីតុណ្ហភាព|ក្តៅ|温度|热|nhiệt|\bnóng|temperatura|init|suhu|panas/]];
const COST = /\bcosts?\b|price|\bbills?\b|tariff|\$|\busd\b|money|spen[dt]|expens|\bpaid?\b|income|revenue|ថ្លៃ|តម្លៃ|ចំណាយ|费用|电费|成本|多少钱|价格|chi phí|tiền|\bgiá\b|gastos|magkano|bayad|\bkos\b|\bbil\b|harga/;
const site = (f) => (f === "HQ" ? "Head office (shared)" : `Bldg ${f}`);

const ESG = {
  async energyCost(q, L, x) {
    const { view, t } = x, me = monthEnd(q, t), day = dayIn(q, t), v = await view("energy", me || day ? { month: (me || day).slice(0, 7) } : {}); if (!v?.rows) return null;
    const S = (k) => v.summary.find((s) => s.label === k)?.value, tf = v.subtitle.match(/grid USD ([\d.]+)\/kWh, solar USD ([\d.]+)/), ds = v.rows.filter((r) => r.basis === "metered"), pg = { fn: "Energy", path: "/energy/energy-source" }, usd = (n) => `$${nf(n)}`;
    const p = (k) => { const a = String(k.date).split(" "); return `${a[2]}-${p2(MON.findIndex((m) => m.startsWith(a[1].toLowerCase())) + 1)}-${a[0]}`; }, one = day && ds.find((r) => p(r) === day), foot = tf ? `\n${w(L, "tariff", { g: tf[1], s: tf[2] })}` : "";
    if (one) return { text: `💵 **${w(L, "cost")} (${day}): ${usd(one.cost)}** · ${nf(one.kwh)} kWh${foot}`, ...pg };
    if (!ds.length) return null; const top = [...ds].sort((a, b) => b.cost - a.cost)[0];
    return { text: `💵 **${w(L, "cost")} (${p(ds[0]) < p(ds[ds.length - 1]) ? `${p(ds[0])} → ${p(ds[ds.length - 1])}` : `${p(ds[ds.length - 1])} → ${p(ds[0])}`}): ${usd(S("Cost to date (USD)"))}** · ${nf(S("kWh to date"))} kWh\n${rows(L, [`${w(L, "avg")}: ${usd(S("Cost to date (USD)") / ds.length)}`, ...(me ? [] : [`${w(L, "projM")}: ${usd(S("Projected month (USD)"))} · ${nf(S("Projected month (kWh)"))} kWh`]), `${w(L, "top")}: ${p(top)} · ${usd(top.cost)}`])}${foot}`, ...pg };
  },
  async energy(q, L, x) {
    const { view, word, t } = x; const b = bldgIn(q), day = dayIn(q, t), page = { fn: "Energy meters", path: "/energy/meters" }, src = { fn: "Energy source", path: "/energy/energy-source" };
    if (/peak|busiest|which hour|by hour|hourly|ម៉ោងណា|高峰|几点|giờ cao điểm|giờ nào|puncak/.test(q)) {
      const v = await view("energy-meters", { interval: "1h", ...(b ? { factory: b } : {}), ...(day ? { date: day } : {}) }); const s = v?.series; if (!s?.total) return null;
      const o = s.t.map((h, i) => [h, s.total[i]]).sort((p, c) => c[1] - p[1]);
      return { text: `⚡ **${w(L, "peak")}${b ? ` · ${word(L, site(b))}` : ""} (${v.date}): ${o[0][0]} · ${nf(o[0][1])} kWh**\n${rows(L, o.slice(0, 5).map(([h, k]) => `${h} · ${nf(k)} kWh`))}\n${w(L, "low")}: ${o[o.length - 1][0]} · ${nf(o[o.length - 1][1])} kWh`, ...page };
    }
    const two = [...new Set([...q.replace(/\b(?:buildings?|bldg|block|and|vs|versus|with|or|to)\b|[,&/]/g, " ").matchAll(/(?:^|\s)([abc])(?=\s|$)/g)].map((m) => m[1].toUpperCase()))];
    if (b && two.length > 1 && /compare|\bvs\b|versus|difference|\band\b|\bor\b|than/.test(q)) {
      const v = await view("energy-meters", day ? { date: day } : {}); if (!v?.rows?.length) return null;
      const k = two.map((c) => [c, sum(v.rows.filter((r) => r.factory === c), (r) => r.kwh_total)]).sort((p, c) => c[1] - p[1]);
      return { text: `⚡ **${k.map(([c, n]) => `${word(L, site(c))} ${nf(n)} kWh`).join(" · ")}** (${v.date}) · Δ ${nf(k[0][1] - k[k.length - 1][1])} kWh\n${rows(L, [...new Set(v.rows.filter((r) => two.includes(r.factory)).map((r) => r.area))].map((a) => `${word(L, a)}: ${two.map((c) => `${c} ${nf(sum(v.rows.filter((r) => r.factory === c && r.area === a), (r) => r.kwh_total))}`).join(" · ")} kWh`))}`, ...page };
    }
    const me = day ? "" : monthEnd(q, t);
    if (me) {
      const v = await view("energy-source", { date: me }); if (!v?.rows) return null; const all = v.summary.find((s) => s.label === "Month to date kWh")?.value;
      return { text: `⚡ **${w(L, "energyT")} · ${me.slice(0, 7)}: ${nf(all)} kWh** · ${w(L, "avg")} ${nf(all / Number(me.slice(8)))} kWh\n${rows(L, v.rows.map((r) => `${word(L, r.source)} · ${nf(r.kwh_month)} kWh (${nf((r.kwh_month / all) * 100, 1)}%)`))}`, ...src };
    }
    if (/last (7|seven) days|this week|past week|last week|by day|each day|every day|daily|trend|compare|than yesterday|សប្តាហ៍|本周|上周|每天|趋势|对比|tuần|xu hướng|linggo|minggu|trend/.test(q)) {
      const ds = Array.from({ length: 7 }, (_, i) => addDays(t, -1 - i)); const vs = (await Promise.all(ds.map((date) => view("energy-source", { date })))).filter((v) => v?.date); if (vs.length < 2) return null;
      const g = (v, k) => Number((v.summary.find((s) => s.label === k) || {}).value) || 0, main = vs.map((v) => g(v, "Main meter kWh"));
      const before = /compare|last week|vs|than|对比|上周|សប្តាហ៍មុន|tuần trước|minggu lalu/.test(q) ? (await Promise.all(ds.map((d) => view("energy-source", { date: addDays(d, -7) })))).filter((v) => v?.date) : [], old = sum(before, (v) => g(v, "Main meter kWh")), now = sum(main, (k) => k);
      const cmp = before.length === vs.length && old ? `\n${before[before.length - 1].date} → ${before[0].date}: ${nf(old)} kWh · ${now >= old ? "▲" : "▼"} ${nf(Math.abs(now - old))} kWh (${nf((Math.abs(now - old) / old) * 100, 1)}%)` : "";
      return { text: `⚡ **${w(L, "energyT")} · ${w(L, "days7")}: ${nf(sum(main, (k) => k))} kWh** · ${w(L, "avg")} ${nf(sum(main, (k) => k) / main.length)} kWh${cmp}\n${rows(L, vs.map((v) => `${v.date}: ${nf(g(v, "Main meter kWh"))} kWh · ${w(L, "solar")} ${nf(g(v, "Solar kWh"))} (${v.summary.find((s) => s.label === "Solar share")?.value})`))}`, ...src };
    }
    if (/board|\bamps?\b|ampere|rated|equipment|how many (sewing )?machine|\bsb-?\d+|តាប្លូ|配电|安培|tủ điện|papan suis/.test(q)) {
      const v = await view("switch-boards", day ? { date: day } : {}); if (!v?.rows) return null;
      const id = (q.match(/\bsb-?0*(\d+)\b/) || [])[1], kwh = (r) => sum(r.equipment || [], (e) => e.kwh); let bs = v.rows; const pg = { fn: "Switch Board Ampere", path: "/energy/switch-board" };
      if (id) bs = bs.filter((r) => Number(r.board.slice(3)) === Number(id)); else if (b) bs = bs.filter((r) => r.factory === b);
      if (id && bs[0]) return { text: `🔌 **${bs[0].board} · ${bs[0].area} (${v.date}): ${nf(kwh(bs[0]))} kWh** · ${nf(bs[0].peak_amp, 1)} A · ${nf(bs[0].rated_kw, 1)} kW\n${rows(L, bs[0].equipment.map((e) => `${e.name} · ${w(L, "qty", { n: nf(e.qty) })} · ${nf(e.kwh)} kWh · ${nf(e.amp, 1)} A · ${w(L, "checked", { d: e.last_check })}`))}`, ...pg };
      const eq = bs.flatMap((r) => (r.equipment || []).map((e) => ({ ...e, board: r.board, area: r.area }))), hit = named(q.replace(/switch ?boards?|equipment/g, ""), [...new Set(eq.map((e) => e.name))], L, word); const es = eq.filter((e) => hit.includes(e.name));
      if (es.length && es.length < eq.length) return { text: `🔌 **${hit.length === 1 ? hit[0] : w(L, "total")}: ${w(L, "qty", { n: nf(sum(es, (e) => e.qty)) })} · ${nf(sum(es, (e) => e.kwh))} kWh · ${nf(sum(es, (e) => e.amp), 1)} A** (${v.date})\n${rows(L, es.map((e) => `${e.board} · ${e.area} · ${hit.length > 1 ? `${e.name} · ` : ""}${nf(e.qty)} · ${nf(e.kwh)} kWh`))}`, ...pg };
      if (b || HIGH.test(q) || LOW.test(q)) { const o = [...bs].sort((p, c) => (LOW.test(q) ? kwh(p) - kwh(c) : kwh(c) - kwh(p))); return { text: `🔌 **${w(L, LOW.test(q) ? "low" : "top")}: ${o[0].board} · ${o[0].area} · ${nf(kwh(o[0]))} kWh** (${v.date})\n${rows(L, o.map((r) => `${r.board} · ${r.area} · ${nf(kwh(r))} kWh · ${nf(r.peak_amp, 1)} A`))}`, ...pg }; }
      return null;
    }
    if (/solar|\bgrid\b|transformer|generator|សូឡា|太阳能|光伏|电网|发电机|mặt trời|điện lưới|máy phát|suria|penjana/.test(q) && day) {
      const v = await view("energy-source", { date: day }); if (!v?.rows) return null;
      return { text: `⚡ **${w(L, "energyT")} (${v.date})**\n${rows(L, [...v.summary.filter((s) => !/Month/.test(s.label)).map((s) => `${s.label}: ${typeof s.value === "number" ? `${nf(s.value)} kWh` : s.value}`.replace(/ kWh: /, ": ")), ...v.rows.map((r) => `${word(L, r.source)} · ${nf(r.kwh_day)} kWh`)])}`, ...src };
    }
    const area = /solar|\bgrid\b|transformer|generator/.test(q) ? [] : null; if (area) return null;
    const v = await view("energy-meters", day ? { date: day } : {}); if (!v?.rows?.length) return null;
    const all = sum(v.rows, (r) => r.kwh_total), pct = (k) => w(L, "ofAll", { p: nf((k / all) * 100, 1) });
    const names = [...new Set(v.rows.map((r) => r.area))], hit = named(q.replace(/\b(building|bldg|energy|electric\w*|power|kwh|meter|air)s?\b/g, " "), names, L, word, { "Air cooling & ventilation": "aircon conditioner conditioning fans cooling", "Office, IT & server room": "office computers", "Waste-water plant & pumps": "wastewater wwtp", "Canteen kitchen": "kitchen", "Sewing machines & hall lighting": "sewing lighting lights", "Cutting room": "cutting" });
    const mine = v.rows.filter((r) => (!hit.length || hit.includes(r.area)) && (!b || r.factory === b));
    if (hit.length && hit.length < 4 && mine.length) return { text: `⚡ **${hit.map((n) => word(L, n)).join(" / ")}${b ? ` · ${word(L, site(b))}` : ""} (${v.date}): ${nf(sum(mine, (r) => r.kwh_total))} kWh** · ${pct(sum(mine, (r) => r.kwh_total))}\n${rows(L, [...mine].sort((p, c) => c.kwh_total - p.kwh_total).map((r) => `${word(L, site(r.factory))} · ${r.meter}${hit.length > 1 ? ` · ${word(L, r.area)}` : ""} · ${nf(r.kwh_total)} kWh`))}`, ...page };
    if (b) return { text: `⚡ **${word(L, site(b))} (${v.date}): ${nf(sum(mine, (r) => r.kwh_total))} kWh** · ${pct(sum(mine, (r) => r.kwh_total))}\n${rows(L, [...mine].sort((p, c) => c.kwh_total - p.kwh_total).map((r) => `${word(L, r.area)} · ${nf(r.kwh_total)} kWh`))}`, ...page };
    const group = (f) => Object.entries(v.rows.reduce((o, r) => ({ ...o, [f(r)]: (o[f(r)] || 0) + r.kwh_total }), {})).sort((p, c) => c[1] - p[1]);
    const byB = /building|bldg|\bblock\b|អគារ|栋|楼|tòa|gusali|bangunan/.test(q), low = LOW.test(q);
    if (byB || HIGH.test(q) || low || /by (use|area|department)|breakdown|where|តាមផ្នែក|តាមការប្រើ|按用途|theo mục đích|theo khu/.test(q)) {
      const B = group((r) => r.factory), U = group((r) => r.area), o = byB ? B : U, top = low ? o[o.length - 1] : o[0];
      return { text: `⚡ **${w(L, low ? "low" : "top")}: ${word(L, byB ? site(top[0]) : top[0])} · ${nf(top[1])} kWh** (${v.date}) · ${pct(top[1])}\n\n${w(L, "energyT")} ${w(L, "byBldg")}:\n${rows(L, B.map(([k, n]) => `${word(L, site(k))}: ${nf(n)} kWh (${nf((n / all) * 100, 1)}%)`))}\n\n${w(L, "energyT")} ${w(L, "byUse")}:\n${rows(L, U.map(([k, n]) => `${word(L, k)}: ${nf(n)} kWh`))}`, ...page };
    }
    if (day) { const s = await view("energy-source", { date: day }); if (!s?.summary) return null; const g = (k) => s.summary.find((z) => z.label === k)?.value; return { text: `⚡ **${w(L, "energyT")} (${s.date}): ${nf(g("Main meter kWh"))} kWh**\n${rows(L, [`${w(L, "grid")}: ${nf(g("Grid kWh"))} kWh`, `${w(L, "solar")}: ${nf(g("Solar kWh"))} kWh (${g("Solar share")})`, `${w(L, "gen")}: ${nf(g("Generator kWh"))} kWh`, `${w(L, "mtd")}: ${nf(g("Month to date kWh"))} kWh`, ...group((r) => r.factory).map(([k, n]) => `${word(L, site(k))}: ${nf(n)} kWh`)])}`, ...src }; }
    return null;
  },
  async switches(q, L, x) {
    const { view, word } = x; const v = await view("air-switches"); if (!v?.rows) return null;
    const b = bldgIn(q), zs = [...new Set(v.rows.map((r) => r.area.split(" — ")[1]))], hit = named(q, zs, L, word);
    const kind = /pump|ស្នប់|水泵|bơm|bomba|\bpam\b/.test(q) && !/\bfans?\b/.test(q) ? "pump" : /\bfans?\b|កង្ហារ|风扇|quạt|bentilador|kipas/.test(q) && !/pump/.test(q) ? "fan" : "";
    const st = /switched off|turned off|\boff\b|not running|stopped|បិទ|关|tắt|patay|\bmati\b/.test(q) ? "off" : /switched on|turned on|\bon\b|running|បើក|开着|bật|bukas|hidup/.test(q) ? "on" : "";
    const base = v.rows.filter((r) => (!b || r.factory === b) && (!kind || r.kind === kind) && (!hit.length || hit.includes(r.area.split(" — ")[1]))); const list = base.filter((r) => !st || r.state === st);
    const line = (r) => `${w(L, r.kind)} · ${r.area.split(" — ").map((z) => word(L, z)).join(" — ")} · **${w(L, r.state)}** · ${r.last_change}${r.note && r.state === "off" ? ` · ${r.note}` : ""}`;
    const shown = st || base.length <= 8 ? list : list.filter((r) => r.state === "off");
    return { text: `🌀 **${kind ? w(L, kind) : w(L, "fans")}${b ? ` · ${word(L, site(b))}` : ""}: ${w(L, "on")} ${base.filter((r) => r.state === "on").length} · ${w(L, "off")} ${base.filter((r) => r.state === "off").length}** (${v.date})\n${rows(L, shown.map(line), 12)}`, fn: "Fan and pump switches", path: "/air/switch" };
  },
  async air(q, L, x) {
    const { view, word } = x; const v = await view("air-sensors"); if (!v?.rows) return null;
    const b = bldgIn(q), zone = (r) => r.zone.split(" — ")[1] || r.zone, hit = named(q.replace(/\b(air|quality|temperature|humidity|sensor|rooms?|area|zone)s?\b/g, " "), [...new Set(v.rows.map(zone))], L, word, { "Finishing & pressing": "ironing", "Fabric warehouse": "warehouse store" });
    const pars = AIRK.filter(([, re]) => re.test(q)).map(([k]) => k), high = HIGH.test(q), low = LOW.test(q);
    if (!hit.length && !b && !((high || low) && pars.length) && !pars.length) return null;
    const lim = v.limits || {}, unit = (k) => lim[k]?.unit || "", nm = (k) => word(L, lim[k]?.name || k), bad = (k, n) => lim[k] && typeof n === "number" && n > lim[k].limit;
    // one line per room: the air quality detector first, the temperature sensor when that one is disconnected
    const rooms = [...new Set(v.rows.map((r) => r.zone))].map((z) => { const rs = v.rows.filter((r) => r.zone === z), a = rs.find((r) => r.kind === "aqd"), h = rs.find((r) => r.kind === "th"); return { zone: z, name: zone(rs[0]), factory: rs[0].factory, off: rs.filter((r) => r.status !== "online"), seen: (a?.status === "online" ? a : h || a)?.last_seen, get: (k) => (a?.status === "online" && typeof a[k] === "number" ? a[k] : h?.status === "online" && typeof h[k] === "number" ? h[k] : a?.[k]) }; })
      .filter((r) => (!b || r.factory === b) && (!hit.length || hit.includes(r.name)));
    if (!rooms.length) return null;
    const place = (r) => r.zone.split(" — ").map((z) => word(L, z)).join(" — "), cell = (r, k) => `${bad(k, r.get(k)) ? "🔴 " : ""}${nm(k)} ${nf(r.get(k), 3)} ${unit(k)}`, page = { fn: "Air quality", path: "/air/quality" };
    if (pars.length) { const k = pars[0], has = rooms.filter((r) => typeof r.get(k) === "number").sort((p, c) => (low ? p.get(k) - c.get(k) : c.get(k) - p.get(k))); if (!has.length) return null;
      const one = has.length === 1 || high || low, over = has.filter((r) => bad(k, r.get(k)));
      return { text: `🌬️ **${one ? `${has.length > 1 ? `${w(L, low ? "low" : "top")}: ` : ""}${place(has[0])} · ${nm(k)} ${nf(has[0].get(k), 3)} ${unit(k)}` : `${nm(k)} · ${over.length} ${w(L, "over")}`}** (${w(L, "limit")} ${lim[k]?.limit} ${unit(k)}${one ? `, ${w(L, bad(k, has[0].get(k)) ? "over" : "within")}` : ""})\n${has.length > 1 ? rows(L, has.map((r) => `${place(r)}: ${pars.map((z) => cell(r, z)).join(" · ")}`), 12) : `• ${["co2", "pm25", "pm10", "temp", "rh"].filter((z) => typeof has[0].get(z) === "number").map((z) => cell(has[0], z)).join(" · ")}`}\n${w(L, "asOf", { d: has[0].seen })}`, ...page }; }
    return { text: `🌬️ **${w(L, "airT")}${b ? ` · ${word(L, site(b))}` : ""}${hit.length === 1 ? ` · ${word(L, hit[0])}` : ""}**\n${rows(L, rooms.map((r) => `${place(r)}: ${["co2", "pm25", "pm10", "tvoc", "temp", "rh"].filter((k) => typeof r.get(k) === "number").map((k) => cell(r, k)).join(" · ")}${r.off.length ? ` · ⚪ ${r.off.map((d) => `${d.device} ${w(L, "offline")}`).join(", ")}` : ""}`), 12)}\n${w(L, "asOf", { d: rooms[0].seen })}`, ...page };
  },
  async water(q, L, x) {
    const { view, word, t } = x; const page = { fn: "Water", path: "/water/overview" }, u = await view("water"), S = (k) => (u?.summary || []).find((s) => s.label.startsWith(k))?.value;
    if (COST.test(q)) return u ? { text: `💧 **${w(L, "muni")}: $${nf(S("Municipal cost"))}**\n${rows(L, [`${w(L, "perW")}: ${nf(S("Per worker"))} L`, `${w(L, "mtd")}: ${nf(S("Intake to date"))} m³`])}`, ...page } : null;
    if (/per (worker|person|head)|each worker|ម្នាក់|每人|人均|mỗi công nhân|bawat manggagawa|setiap pekerja/.test(q)) return u ? { text: `💧 **${w(L, "perW")}: ${nf(S("Per worker"))} L**\n• ${w(L, "mtd")}: ${nf(S("Intake to date"))} m³`, ...page } : null;
    const me = dayIn(q, t) ? "" : monthEnd(q, t);
    if (me && !HIGH.test(q) && !LOW.test(q)) {
      const v = await view("water", { month: me.slice(0, 7) }), ds = (v?.rows || []).filter((d) => typeof d.intake === "number"); if (!ds.length) return null; const all = sum(ds, (d) => d.intake), cols = v.columns.filter((c) => / m³$/.test(c.label) && c.key !== "intake");
      return { text: `💧 **${w(L, "waterT")} · ${me.slice(0, 7)}: ${nf(all)} m³** · ${w(L, "avg")} ${nf(all / ds.length, 1)} m³\n${rows(L, cols.map((c) => `${word(L, c.label.replace(/ m³$/, ""))} · ${nf(sum(ds, (d) => d[c.key] || 0))} m³`))}`, ...page };
    }
    const day = dayIn(q, t), m = await view("water-meters", day ? { date: day } : {}); if (!m?.rows) return null;
    if (/permit|allowed|limit (for|of) discharge|discharge limit|អនុញ្ញាត|许可|giấy phép/.test(q) && m.reconciliation) return { text: `💧 **${w(L, "permit")}: ${nf(m.reconciliation.permit_limit_m3)} m³** (${m.date})\n• ${nf(m.rows.find((r) => r.category === "discharge")?.m3_day, 1)} m³ · ${nf(m.reconciliation.permit_used_pct, 1)}%`, fn: "Wastewater", path: "/water/wastewater" };
    const names = m.rows.map((r) => r.name), hit = named(q.replace(/\b(waste-?water|water|intake|used?|plant)\b/g, " "), names, L, word, { "Evaporative cooling": "cooling aircon", "Toilets & washrooms": "toilet washroom bathroom domestic", "Cleaning & garden": "garden", "Fabric lab (shrinkage tests)": "laboratory", "Municipal supply (intake)": "city municipality", "Deep well (intake)": "groundwater borehole" });
    const rs = hit.length && hit.length < 4 ? m.rows.filter((r) => hit.includes(r.name)) : [];
    if (rs.length) return { text: `💧 **${rs.map((r) => `${word(L, r.name)}: ${nf(r.m3_day, 1)} m³`).join(" · ")}** (${m.date})\n${rows(L, rs.map((r) => { const k = r.category, days = (u?.rows || []).filter((d) => typeof d[k] === "number"); return days.length ? `${word(L, r.name)} · ${w(L, "mtd")}: ${nf(sum(days, (d) => d[k]))} m³ · ${w(L, "avg")} ${nf(sum(days, (d) => d[k]) / days.length, 1)} m³ · ${r.meter}` : `${r.meter}`; }))}`, ...page };
    const use = m.rows.filter((r) => r.direction === "out" && r.category !== "discharge").sort((p, c) => c.m3_day - p.m3_day), low = LOW.test(q);
    if (HIGH.test(q) || low || /by (area|use|department)|breakdown|where.{0,14}(go|used)|តាមផ្នែក|按用途|各区域|theo khu/.test(q)) { const top = low ? use[use.length - 1] : use[0]; return { text: `💧 **${w(L, low ? "low" : "top")}: ${word(L, top.name)} · ${nf(top.m3_day, 1)} m³** (${m.date})\n${rows(L, use.map((r) => `${word(L, r.name)}: ${nf(r.m3_day, 1)} m³ (${nf((r.m3_day / sum(use, (z) => z.m3_day)) * 100, 1)}%)`))}`, ...page }; }
    if (day) return { text: `💧 **${w(L, "waterT")} (${m.date})**\n${rows(L, m.rows.map((r) => `${word(L, r.name)}: ${nf(r.m3_day, 1)} m³`))}`, ...page };
    return null;
  },
  async probes(q, L, x) {
    const ps = probesOf(await x.view("water-quality")); if (!ps.length) return null; const b = bldgIn(q), hit = named(q.replace(/\b(water|quality|sensor|probe|stations?|plant|tank)s?\b/g, " "), [...new Set(ps.map((s) => s.name))], L, x.word);
    const list = ps.filter((s) => (b ? s.name.endsWith(`Bldg ${b}`) : hit.includes(s.name))); if (!list.length || list.length > 4) return null;
    const cell = (s, k) => `${s.flags[k] === "red" ? "🔴 " : ""}${x.word(L, PARAMS[k][0])} ${nf(s.latest[k], PARAMS[k][2])} ${PARAMS[k][1]}`.trim();
    return { text: list.map((s) => `💧 **${x.word(L, s.name)} · ${w(L, s.status === "red" ? "over" : "within")}** (${s.day})\n• ${Object.keys(s.latest).map((k) => cell(s, k)).join(" · ")}\n• ${s.id} · ${w(L, s.online ? "on" : "offline")}`).join("\n\n"), fn: "Water quality sensors", path: "/water/quality" };
  },
  async lab(q, L, x) {
    const ss = samplesOf(await x.view("water")); if (!ss.length) return null; const page = { fn: "Wastewater", path: "/water/wastewater" };
    const NM = { ph: "pH", temp: "Temperature", tss: "TSS", bod: "BOD₅", cod: "COD", oil: "Oil & grease", nh3: "NH₃-N" }, nm = (k) => (["temp", "oil"].includes(k) ? x.word(L, k === "oil" ? "Oil & grease" : "Temperature") : NM[k]), U = (k) => (k === "ph" ? "" : k === "temp" ? " °C" : " mg/L");
    if (/compar|versus|\bvs\b|last two|two (lab )?tests|previous|before|better|worse|ប្រៀបធៀប|对比|比较|上次|so sánh|so với|kumpara|banding/.test(q) && ss.length > 1) {
      const [b, a] = ss, r = compareLab(a, b, "kh"), say = { better: "better", nowPassing: "better", worse: "worse", nowFailing: "worse", same: "same" };
      return { text: `🧪 **${w(L, "labT")}: ${a.date} → ${b.date}**\n${rows(L, r.filter((z) => z.from !== null && z.to !== null).map((z) => `${z.toFail ? "🔴 " : ""}${nm(z.k)}: ${nf(z.from, 1)} → ${nf(z.to, 1)}${U(z.k)} (${w(L, "limit")} ${limitText(z.range, true)}) · ${w(L, say[z.result] || "same")}`))}`, ...page };
    }
    const k = LAB.find((p) => ({ ph: /\bph\b/, temp: /temperature|温度|សីតុណ្ហភាព|nhiệt/, tss: /\btss\b|suspended/, bod: /\bbod/, cod: /\bcod\b/, oil: /oil|grease/, nh3: /ammonia|nh3/ }[p].test(q)));
    if (k) return { text: `🧪 **${nm(k)}: ${nf(ss[0][k], 1)}${U(k)}** (${ss[0].date}) · ${w(L, "limit")} ${limitText(KH[k], true)} · ${w(L, ss[0].kh.includes(k) ? "over" : "within")}\n${rows(L, ss.map((s) => `${s.date} · ${s.sample}: ${nf(s[k], 1)}${U(k)}`))}`, ...page };
    if (/how many|history|all (the )?(lab )?tests|list|ប៉ុន្មាន|多少|历史/.test(q)) return { text: `🧪 **${w(L, "labS")}: ${ss.length}**\n${rows(L, ss.map((s) => `${s.date} · ${s.sample} · ${w(L, s.kh.length ? "over" : "within")}`))}`, ...page };
    return null;
  },
  async waste(q, L, x) {
    const { view, word, t } = x; const page = { fn: "Waste by day", path: "/waste/analytics" }; const day = dayIn(q, t), ym = !day && monthIn(q, t), other = ym && ym !== t.slice(0, 7);
    const last = (m) => addDays(`${Number(m.slice(5)) === 12 ? `${Number(m.slice(0, 4)) + 1}-01` : `${m.slice(0, 4)}-${p2(Number(m.slice(5)) + 1)}`}-01`, -1);
    const v = await view("waste-daily", day ? { from: day, to: day } : other ? { from: `${ym}-01`, to: last(ym) } : {}); if (!v?.rows?.length) return null;
    const SYN = { "fabric off-cuts": "fabric cloth cutting offcut textile", "cartons & paper": "carton cardboard paper box", "plastic (polybags, cones)": "polybag bag", "thread ends & dust": "thread dust", "canteen food waste": "food canteen kitchen organic", "WWTP sludge": "sludge", "hazardous (oil, chemical tins, lamps)": "hazard dangerous toxic lamp" };
    const names = [...new Set(v.rows.map((r) => r.sub_category))], hit = named(q.replace(/\bwastes?\b/g, " "), names, L, word, SYN), span = `${v.from} → ${v.to}`, all = sum(v.rows, (r) => r.kg);
    const cat = /general|ទូទៅ|一般废|chung/.test(q) ? "General Waste" : /direct|production waste|ផលិតកម្ម|生产废/.test(q) ? "Direct Production Waste" : "";
    const treat = (rs) => Object.entries(rs.reduce((o, r) => ({ ...o, [r.treatment]: (o[r.treatment] || 0) + r.kg }), {})).sort((p, c) => c[1] - p[1]);
    if (/recycl|treat|landfill|incinerat|dispos|how is|what happens|energy recovery|animal feed|កែច្នៃ|ព្យាបាល|回收|处理|焚烧|tái chế|xử lý|recycle|kitar/.test(q) && !hit.length) { const rec = sum(v.rows.filter((r) => /^recycled/.test(r.treatment)), (r) => r.kg); return { text: `♻️ **${w(L, "recycled")}: ${nf((rec / all) * 100, 1)}% · ${nf(rec)} / ${nf(all)} kg** (${span})\n${w(L, "treat")}:\n${rows(L, treat(v.rows).map(([k, n]) => `${word(L, k)}: ${nf(n)} kg (${nf((n / all) * 100, 1)}%)`))}`, ...page }; }
    const byDay = (rs) => Object.entries(rs.reduce((o, r) => ({ ...o, [r.date]: (o[r.date] || 0) + r.kg }), {})).sort((p, c) => c[0].localeCompare(p[0]));
    if (hit.length && hit.length < 3) { const rs = v.rows.filter((r) => hit.includes(r.sub_category)), d = byDay(rs), hi = [...d].sort((p, c) => c[1] - p[1])[0]; const n = sum(rs, (r) => r.kg); return { text: `♻️ **${hit.map((h) => word(L, h)).join(" / ")}: ${nf(n)} kg** (${span}) · ${nf((n / all) * 100, 1)}%\n${rows(L, [`${w(L, "treat")}: ${treat(rs).map(([k]) => word(L, k)).join("; ")}`, d.length > 1 && `${w(L, "topDay")}: ${hi[0]} · ${nf(hi[1])} kg`, d.length > 1 && `${w(L, "lastDay")}: ${d[0][0]} · ${nf(d[0][1])} kg`].filter(Boolean))}`, ...page }; }
    if (cat) { const rs = v.rows.filter((r) => r.main_category === cat), g = Object.entries(rs.reduce((o, r) => ({ ...o, [r.sub_category]: (o[r.sub_category] || 0) + r.kg }), {})).sort((p, c) => c[1] - p[1]); return { text: `♻️ **${word(L, cat)}: ${nf(sum(rs, (r) => r.kg))} kg** (${span}) · ${nf((sum(rs, (r) => r.kg) / all) * 100, 1)}%\n${rows(L, g.map(([k, n]) => `${word(L, k)}: ${nf(n)} kg`))}`, ...page }; }
    const types = Object.entries(v.rows.reduce((o, r) => ({ ...o, [r.sub_category]: (o[r.sub_category] || 0) + r.kg }), {})).sort((p, c) => c[1] - p[1]);
    if (/which day|what day|by day|daily|trend|each day|last (7|seven) days|week|than|ថ្ងៃណា|និន្នាការ|哪天|哪一天|趋势|每天|ngày nào|xu hướng|araw|hari mana/.test(q)) { const d = byDay(v.rows), hi = [...d].sort((p, c) => c[1] - p[1])[0], a = sum(d.slice(0, 7), (z) => z[1]), b = sum(d.slice(7, 14), (z) => z[1]); return { text: `♻️ **${w(L, "topDay")}: ${hi[0]} · ${nf(hi[1])} kg**\n${rows(L, [`${w(L, "days7")}: ${nf(a)} kg`, b && `${w(L, "prev7")}: ${nf(b)} kg (${a >= b ? "+" : "−"}${nf(Math.abs((a - b) / b) * 100, 1)}%)`].filter(Boolean))}\n\n${rows(L, d.slice(0, 7).map(([k, n]) => `${k}: ${nf(n)} kg`))}`, ...page }; }
    if (day || other || HIGH.test(q) || LOW.test(q)) { const o = LOW.test(q) ? [...types].reverse() : types; return { text: `♻️ **${w(L, "wasteT")} (${day || span}): ${nf(all)} kg**${HIGH.test(q) || LOW.test(q) ? ` · ${w(L, LOW.test(q) ? "low" : "top")}: ${word(L, o[0][0])} ${nf(o[0][1])} kg` : ""}\n${rows(L, o.map(([k, n]) => `${word(L, k)}: ${nf(n)} kg (${nf((n / all) * 100, 1)}%)`))}`, ...page }; }
    return null;
  },
  async boiler(q, L, x) {
    const v = await x.view("boiler"); if (!v?.rows?.length) return null; const S = (k) => v.summary.find((s) => s.label.startsWith(k))?.value, r = v.rows[0];
    return { text: `🔥 **${w(L, "boiler", { n: S("Days") })}**\n${rows(L, [`${w(L, "ash")}: ${nf(S("Ash kg"))} kg · ${w(L, "avg")} ${nf(S("Average"), 1)} kg`, `${w(L, "fuel")}: ${nf(S("Fuel kg"))} kg`, `${w(L, "lastDay")} (${r.date}): ${w(L, "ash")} ${nf(r.kg, 1)} kg · ${w(L, "fuel")} ${nf(r.fuel_kg)} kg · ${w(L, "waterT")} ${nf(r.boiler_water_m3, 1)} m³`])}`, fn: "Boiler ash", path: "/waste/boiler" };
  },
  async chemical(q, L, x) {
    const { view, word } = x; const v = await view("chemical"); if (!v?.rows?.length) return null; const page = { fn: "Sustainability/ESG · Chemical", path: "/esg?tab=chemical" };
    const note = /where|location|stored|ទុកនៅណា|ទីតាំង|存放|在哪|ở đâu|cất|nasaan|di mana/.test(q) ? `${w(L, "noPlace")}\n` : COST.test(q) ? `${w(L, "noChemCost")}\n` : "";
    const card = (r) => `**${word(L, r.item)}**\n${rows(L, [`${w(L, "used")}: ${word(L, r.used_for)}`, `${w(L, "stock")}: ${nf(r.in_stock, 1)} / ${nf(r.par)} ${r.unit} · ${w(L, "issuedM")} ${nf(r.issued_month, 1)} ${r.unit}`, `${w(L, "vendor")}: ${r.vendor} (${word(L, r.vendor_status)})`, `${w(L, "expires")}: ${r.expiry_date} · ${w(L, "batch")} ${r.batch_no} · ${w(L, "received")} ${r.received_date}`, `SDS: ${word(L, r.sds)} · Eco-passport: ${word(L, r.eco_passport)} · MRSL: ${word(L, r.mrsl_status)}`])}`;
    const vends = [...new Set(v.rows.map((r) => r.vendor))], ven = vends.filter((n) => q.includes(n.toLowerCase().split(" ")[0]));
    if (ven.length) { const rs = v.rows.filter((r) => ven.includes(r.vendor)); return { text: `🧪 **${ven.join(" / ")}** · ${word(L, rs[0].vendor_status)}\n${rows(L, rs.map((r) => `${word(L, r.item)} · ${nf(r.in_stock, 1)} ${r.unit} · ${w(L, "expires")} ${r.expiry_date}`))}`, ...page }; }
    const use = named(q, [...new Set(v.rows.map((r) => r.used_for))], L, word); if (use.length && use.length < 4 && /used (in|for|by)|for the|ប្រើ(ក្នុង|សម្រាប់)|用于|dùng cho/.test(q)) { const rs = v.rows.filter((r) => use.includes(r.used_for)); return { text: `🧪 **${w(L, "used")} ${use.map((n) => word(L, n)).join(" / ")}: ${rs.length}**\n${rows(L, rs.map((r) => `${word(L, r.item)} · ${nf(r.in_stock, 1)} / ${nf(r.par)} ${r.unit}`))}`, ...page }; }
    const items = named(q.replace(/\b(chemicals?|water|vendors?|used?)\b/g, " ").replace(/stored?/g, " "), v.rows.map((r) => r.item), L, word, { "Refrigerant R-32": "gas aircon", "WWTP coagulant (PAC)": "pac" });
    if (items.length && items.length <= 3) return { text: `🧪 ${note}${v.rows.filter((r) => items.includes(r.item)).map(card).join("\n\n")}`, ...page };
    if (/vendor|suppl|អ្នកលក់|អ្នកផ្គត់ផ្គង់|供应商|nhà cung cấp|pembekal/.test(q)) return { text: `🧪 **${w(L, "vendor")}: ${vends.length}**\n${rows(L, vends.map((n) => { const rs = v.rows.filter((r) => r.vendor === n); return `${rs[0].vendor_status === "qualified" ? "" : "🟠 "}${n} · ${word(L, rs[0].vendor_status)} · ${rs.length}: ${rs.map((r) => word(L, r.item)).join(", ")}`; }))}`, ...page };
    if (note || /list|all (the )?chemicals|which chemicals|what chemicals|names|បញ្ជី|列表|哪些|danh sách|những hóa chất|listahan|senarai/.test(q)) return { text: `🧪 ${note}**${w(L, "chemT")}: ${v.rows.length}**\n${rows(L, v.rows.map((r) => `${word(L, r.item)} · ${word(L, r.used_for)} · ${nf(r.in_stock, 1)} ${r.unit}`), 20)}`, ...page };
    if (HIGH.test(q) || LOW.test(q)) { const o = [...v.rows].sort((p, c) => (LOW.test(q) ? p.in_stock / p.par - c.in_stock / c.par : c.issued_month / c.par - p.issued_month / p.par)); return { text: `🧪 **${w(L, LOW.test(q) ? "low" : "top")}: ${word(L, o[0].item)}**\n${rows(L, o.slice(0, 6).map((r) => `${word(L, r.item)} · ${w(L, "stock")} ${nf(r.in_stock, 1)} / ${nf(r.par)} ${r.unit} · ${w(L, "issuedM")} ${nf(r.issued_month, 1)}`))}`, ...page }; }
    return null;
  },
  async sixS(q, L, x) {
    const v = await x.view("8s"); if (!v?.rows) return null; const line = lineOf(q), low = LOW.test(q) || /worst|fix/.test(q); const rs = line ? v.rows.filter((r) => `Line-${Number(r.line.slice(1))}` === line) : HIGH.test(q) || low ? [...v.rows].sort((p, c) => (low && !/best|highest/.test(q) ? p.monthly_avg_40 - c.monthly_avg_40 : c.monthly_avg_40 - p.monthly_avg_40)) : [];
    if (!rs.length) return null; const page = { fn: "6S checklist", path: "/checklist-6s" };
    const one = rs[0]; return { text: `🧹 **${one.location}: ${one.monthly_avg_40}/40 · ${x.word(L, one.status)}**\n${rows(L, [`${w(L, "weeks")}: ${["w1", "w2", "w3", "w4"].filter((k) => typeof one[k] === "number").map((k) => `${k.toUpperCase()} ${one[k]}`).join(" · ")}`, one.root_cause && `${w(L, "cause")}: ${one.root_cause}`, `${w(L, "owner")}: ${one.responsible}`].filter(Boolean))}${rs.length > 1 ? `\n\n${rows(L, rs.slice(1).map((r) => `${r.location}: ${r.monthly_avg_40}/40 · ${x.word(L, r.status)}`))}` : ""}`, ...page };
  },
  async questions(q, L, x) {
    const v = await x.view("question-bank"); if (!v?.rows) return null; const S = { WRAP: "WRAP", BSCI: "amfori BSCI", HIGG: "Higg FEM", ILO: "ILO", GMP: "GMP" }[x.std]; const red = /red|fail|\bgap|missing|wrong|ក្រហម|红|đỏ|pula|merah/.test(q);
    if (!S && !red) return null; const rs = v.rows.filter((r) => !S || r.standard === S), bad = rs.filter((r) => r.status === "red");
    return { text: `📚 **${w(L, "qbank")}${S ? ` · ${S}` : ""}: ${rs.length} · ${nf(((rs.length - bad.length) / (rs.length || 1)) * 100, 1)}%**\n${w(L, "red")}: ${bad.length}${bad.length ? `\n${rows(L, bad.map((r) => `${r.code} · ${r.question} · ${r.red_reason}`))}` : ""}`, fn: "Digital audit question bank", path: "/digital-audit-questions" };
  },
  async daily(q, L, x) {
    const v = await x.view("daily-checklist"); if (!v?.rows) return null; const bad = v.rows.filter((r) => r.result === "fail"), S = (k) => v.summary.find((s) => s.label.startsWith(k))?.value;
    return { text: `✅ **${w(L, "daily")} (${v.rows[0].date}): ${S("Checks today")} · ${w(L, "failedToday")} ${S("Failed today")}**\n${rows(L, bad.map((r) => `🔴 ${r.area} · ${r.location} · ${r.checkpoint}${r.remark ? ` · ${r.remark}` : ""} · ${r.owner_role}`))}`, fn: "Daily checklist", path: "/checklist-6s" };
  },
};

/* ───────────── the entry ───────────── */
/** { text, fn, path } for a question that names something in the CSR records; { unknown } for a name they do not hold; null otherwise. */
export async function recordsSkill(q, L, { items, today, view, word, tl, std }) {
  const t = today || ppToday(), R = readiness(items, t), x = { view, word, tl, std, t, R, recs: toRecords(items, R, t) };
  const comp = KIND.some(([, re]) => re.test(q));
  // figures the records do not hold: say it, then the nearest ones
  if (/carbon(?! dioxide)|co2e|co₂e|\bghg\b|greenhouse|scope ?[123]|emission|កាបូន(?!ឌី)|碳排|碳足迹|(?<!二氧化)碳|phát thải|khí thải nhà kính|karbon/.test(q)) return { note: w(L, "noCarbon"), then: "energy" };
  if (ENERGY.test(q) && COST.test(q) && !WATER.test(q)) return ESG.energyCost(q, L, x);
  if (/generator|ម៉ាស៊ីនភ្លើង|发电机|máy phát|penjana/.test(q) && /\bhours?\b|how long|runtime|ម៉ោង|小时|giờ|oras|\bjam\b/.test(q)) return { note: w(L, "noRun"), then: "energy" };
  if (WASTE.test(q) && /per (person|head|worker|employee|capita)/.test(q)) return { note: w(L, "hr"), then: "waste" };
  if (WASTE.test(q) && COST.test(q)) return { note: w(L, "noWasteCost"), then: "waste" };
  if (/boiler|ឡចំហាយ|锅炉|nồi hơi|dandang/.test(q) && /\bash\b|\bfuel\b|firewood|\bburn|ផេះ|ឥន្ធនៈ|灰|燃料|\btro\b|nhiên liệu|\babo\b|\babu\b|bahan api/.test(q)) return ESG.boiler(q, L, x);
  if (/daily check|today'?s check|checks? (failed )?today|ត្រួតពិនិត្យប្រចាំថ្ងៃ|每日检查|kiểm tra hằng ngày/.test(q)) return ESG.daily(q, L, x);
  if (/\b[5-8]s\b/.test(q) && !/readiness|evidence|document|audit/.test(q)) return ESG.sixS(q, L, x);
  if (/question bank|digital audit|red questions?|ធនាគារសំណួរ|题库|ngân hàng câu hỏi|bank soalan/.test(q)) return ESG.questions(q, L, x);
  if (/\blab\b|\bbod\d?\b|\bcod\b|\btss\b|effluent|(waste.?water|outlet).{0,30}(test|sample|result|compar|ph\b|oil|ammonia)|មន្ទីរពិសោធន៍|化验|xét nghiệm|makmal/.test(q) && !/laborator(y|ies) \d|contact|phone|certif|fabric lab/.test(q)) { const a = await ESG.lab(q, L, x); if (a) return a; }
  // the lowest / highest standard
  if ((/readiness|\bready\b|prepared|ការត្រៀម|准备度|sẵn sàng|kahandaan|kesediaan/.test(q) || /which (standard|audit)/.test(q)) && (LOW.test(q) || HIGH.test(q) || /worst|best|weakest/.test(q)) && !std) { const o = R.audits.filter((a) => a.total).sort((p, c) => p.pct - c.pct); if (/highest|best|最高|cao nhất|tertinggi/.test(q)) o.reverse(); return { text: `📁 **${stdName(o[0].k)}: ${o[0].pct}% (${o[0].complete}/${o[0].total})**\n${rows(L, o.map((a) => `${stdName(a.k)}: ${a.pct}% (${a.complete}/${a.total})`), 16)}`, fn: "Control Audit Document", path: `${C}/audit-documents` }; }
  const esgWord = (ENERGY.test(q) || WASTE.test(q) || WATER.test(q)) && !/certif|permit|licen|report|audit|inspect|visit|\blaw|legal|document|contact|phone|វិញ្ញាបនបត្រ|សវនកម្ម|ត្រួតពិនិត្យ|ច្បាប់|ឯកសារ|证书|审核|检查|法规|文件|chứng|đánh giá|kiểm tra|tài liệu/.test(q);
  const chem = CHEM.test(q) || (/chlorine|softener|stain remover|spot.?clean|(compressor|machine) oil|silicone spray|adhesive|transfer ink|\bink\b|\bchalk\b|anti-?scale|coagulant|flocculant|(floor|toilet) cleaner|hand soap|\bdiesel\b|refrigerant|r-?32\b/.test(q) && !/sensor|\bph\b|reading/.test(q));
  if (chem && !/inspect|audit|document|certif|finding|\bcap\b|room|storage|sensor|water (quality|sensor)/.test(q)) { const a = await ESG.chemical(q, L, x); if (a) return a; }
  if (/drinking|water quality|(sensor|probe).{0,20}water|water.{0,14}(sensor|probe)|ទឹកផឹក|饮用水|水质|nước uống|inumin|minuman/.test(q) && !comp) { const a = await ESG.probes(q, L, x); if (a) return a; }
  if (WATER.test(q) && /permit|អនុញ្ញាត|许可|giấy phép/.test(q) && /limit|how much|allowed|m3|m³|កម្រិត|限|bao nhiêu/.test(q)) { const a = await ESG.water(q, L, x); if (a) return a; }
  if (comp && !esgWord) { const a = await complianceRecords(q, L, x); if (a) return a; }
  if (WASTE.test(q) && !comp) { const a = await ESG.waste(q, L, x); if (a) return a; }
  if (/\bfans?\b|\bpumps?\b(?!.*kwh)|\bswitch(es)?\b(?! ?board)|កង្ហារ|ស្នប់|风扇|水泵|开关|quạt|máy bơm|bentilador|kipas/.test(q)) { const a = await ESG.switches(q, L, x); if (a) return a; }
  if (/\bsb-?\d+|board|\bamps?\b|ampere|how many (sewing )?machine/.test(q) || (ENERGY.test(q) && !/devices?|offline|disconnect/.test(q))) { const a = await ESG.energy(q, L, x); if (a) return a; }
  if (WATER.test(q) && !/sensor|probe|quality|drinking|chlorin|turbid|\bph\b|calibrat|tank|ឧបករណ៍|水质|传感器/.test(q) && !comp) { const a = await ESG.water(q, L, x); if (a) return a; }
  if (!comp && !(chem && !AIRQ.test(q)) && !WATER.test(q) && !WASTE.test(q) && !/devices?|offline|disconnect/.test(q)) {
    const a = await ESG.air(q, L, x); if (a && (AIRQ.test(q) || /status|zone|room|hall|reading|how is|ស្ថានភាព|状态|tình trạng/.test(q) || q.split(/\s+/).length < 5)) return a;
  }
  if (!comp) { const p = personWork(q, L, x); if (p) return p; }
  if (/\b(people|persons?|staff|employees?|workers?|headcount|payroll|salary|salaries|wages?|on leave|absent)\b|បុគ្គលិក|កម្មករ|员工|工人|人数|工资|nhân viên|công nhân|lương|empleyado|manggagawa|sahod|pekerja|gaji/.test(q) && !comp && !WATER.test(q) && !ENERGY.test(q)) return { text: `ℹ️ ${w(L, "hr")}`, fn: "YHR", path: "/yhr" };
  if (std && !comp && !/readiness|evidence|ready|checklist|\baudit/.test(q)) return standardCard(L, x);
  return null;
}

/** Last look before the general answer: the question's own words anywhere in the compliance records. */
export function searchRecords(q, L, { items, today, tl }) {
  const t = today || ppToday(), recs = toRecords(items, readiness(items, t), t), toks = words(q).filter((y) => y.length > 3); if (!toks.length) return null;
  const hit = recs.map((r) => [r, toks.filter((y) => new RegExp(`(^|[^a-z])${stem(y).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}`).test(r.hay)).length]).filter(([, n]) => n >= Math.max(1, Math.ceil(toks.length * 0.6))).sort((a, b) => b[1] - a[1]);
  if (!hit.length || hit.length > 25) return null;
  const list = hit.filter(([, n]) => n === hit[0][1]).map(([r]) => r), k = KIND.find(([g]) => g === list[0].g);
  return { text: list.length === 1 ? `🔎 ${show(L, list[0], tl)}` : `🔎 **${toks.join(" ")}: ${list.length}**\n${rows(L, list.map((r) => `${flag(r.tags)}${w(L, r.g)} · ${r.head} · ${r.line(L)}`), 10)}`, fn: k[2], path: k[3] };
}
export const unknownLine = (L, x) => w(L, "unknown", { x });
export const STD_KEYS = STANDARDS.map((s) => s.k);
