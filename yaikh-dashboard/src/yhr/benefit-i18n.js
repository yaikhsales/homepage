/* Benefit Profile rule texts in 6 languages (EN key → km, zh, vi, tl, ms). Written by us, no external AI.
 * Templates use {a} {b} placeholders; tb(lang, en, {a, b}) fills them. Unknown keys fall back to English. */
const R = {
  "{a} / month (probation rate) · {b} from 1 Jan 2027": ["{a} / ខែ (អត្រាសាកល្បង) · {b} ចាប់ពី ១ មករា ២០២៧", "{a} / 月（试用期标准）· 2027年1月1日起 {b}", "{a} / tháng (mức thử việc) · {b} từ 1/1/2027", "{a} / buwan (rate sa probation) · {b} mula 1 Ene 2027", "{a} / bulan (kadar percubaan) · {b} mulai 1 Jan 2027"],
  "Stipend {a} / month (demo policy, not a wage)": ["ប្រាក់ឧបត្ថម្ភ {a} / ខែ (គោលការណ៍សាកល្បង មិនមែនប្រាក់ឈ្នួល)", "实习补贴 {a} / 月（演示政策，非工资）", "Trợ cấp {a} / tháng (chính sách demo, không phải lương)", "Stipend {a} / buwan (demo na patakaran, hindi sahod)", "Elaun {a} / bulan (dasar demo, bukan gaji)"],
  "{a} / month · {b} from 1 Jan 2027": ["{a} / ខែ · {b} ចាប់ពី ១ មករា ២០២៧", "{a} / 月 · 2027年1月1日起 {b}", "{a} / tháng · {b} từ 1/1/2027", "{a} / buwan · {b} mula 1 Ene 2027", "{a} / bulan · {b} mulai 1 Jan 2027"],
  "{a} / month, no unauthorised absence": ["{a} / ខែ បើគ្មានអវត្តមានដោយគ្មានច្បាប់", "{a} / 月，无无故缺勤", "{a} / tháng, không nghỉ không phép", "{a} / buwan, walang absent na walang paalam", "{a} / bulan, tiada ponteng"],
  "Not paid to interns": ["មិនផ្តល់ឱ្យកម្មសិក្សាការី", "实习生不享有", "Không áp dụng cho thực tập sinh", "Hindi binabayaran sa intern", "Tidak dibayar kepada pelatih"],
  "Starts in the 2nd year of service": ["ចាប់ពីឆ្នាំទី ២ នៃការងារ", "工作第2年起", "Từ năm làm việc thứ 2", "Magsisimula sa ika-2 taon ng serbisyo", "Bermula tahun perkhidmatan ke-2"],
  "$2 / month in year 2, +$1 a year, max $11": ["$2 / ខែ ក្នុងឆ្នាំទី ២ · បន្ថែម $1 ក្នុងមួយឆ្នាំ · អតិបរមា $11", "第2年 $2/月，每年加 $1，最高 $11", "$2 / tháng năm thứ 2, +$1 mỗi năm, tối đa $11", "$2 / buwan sa ika-2 taon, +$1 bawat taon, max $11", "$2 / bulan tahun ke-2, +$1 setahun, maks $11"],
  "UDC only": ["សម្រាប់ UDC ប៉ុណ្ណោះ", "仅限无固定期限合同（UDC）", "Chỉ UDC", "UDC lamang", "UDC sahaja"],
  "FDC only": ["សម្រាប់ FDC ប៉ុណ្ណោះ", "仅限定期合同（FDC）", "Chỉ FDC", "FDC lamang", "FDC sahaja"],
  "FDC gets the completion indemnity instead": ["FDC ទទួលប្រាក់បំណាច់បញ្ចប់កិច្ចសន្យាជំនួសវិញ", "定期合同改为领取期满补偿", "FDC nhận trợ cấp kết thúc HĐ thay thế", "Ang FDC ay may completion indemnity sa halip", "FDC menerima pampasan tamat kontrak sebagai ganti"],
  "{a} days' wages a year · {b} days in June + {b} days in December": ["ប្រាក់ឈ្នួល {a} ថ្ងៃក្នុងមួយឆ្នាំ · {b} ថ្ងៃខែមិថុនា + {b} ថ្ងៃខែធ្នូ", "每年 {a} 天工资 · 6月 {b} 天 + 12月 {b} 天", "{a} ngày lương mỗi năm · {b} ngày tháng 6 + {b} ngày tháng 12", "{a} araw na sahod bawat taon · {b} araw sa Hunyo + {b} araw sa Disyembre", "Gaji {a} hari setahun · {b} hari Jun + {b} hari Disember"],
  "≥ {a}% of total wages paid over the contract": ["≥ {a}% នៃប្រាក់ឈ្នួលសរុបក្នុងរយៈពេលកិច្ចសន្យា", "≥ 合同期内工资总额的 {a}%", "≥ {a}% tổng lương trong thời hạn hợp đồng", "≥ {a}% ng kabuuang sahod sa buong kontrata", "≥ {a}% daripada jumlah gaji sepanjang kontrak"],
  "Paid out when FDC turned into UDC": ["បើកពេល FDC ប្តូរទៅ UDC", "定期合同转无固定期限时发放", "Chi trả khi FDC chuyển sang UDC", "Binabayaran kapag naging UDC ang FDC", "Dibayar apabila FDC bertukar ke UDC"],
  "{a} + {b} / month": ["{a} + {b} / ខែ", "{a} + {b} / 月", "{a} + {b} / tháng", "{a} + {b} / buwan", "{a} + {b} / bulan"],
  "Company bus / dorm if available (policy)": ["ឡានក្រុមហ៊ុន / អន្តេវាសិកដ្ឋាន បើមាន (គោលការណ៍)", "如有，提供班车 / 宿舍（公司政策）", "Xe đưa đón / ký túc xá nếu có (chính sách)", "Bus / dorm ng kumpanya kung mayroon (patakaran)", "Bas / asrama syarikat jika ada (dasar)"],
  "Factory canteen · OT meal {a} per OT day": ["អាហារដ្ឋានរោងចក្រ · អាហារថែមម៉ោង {a} ក្នុងមួយថ្ងៃ OT", "工厂食堂 · 加班餐补每个加班日 {a}", "Căng tin nhà máy · bữa tăng ca {a} mỗi ngày OT", "Canteen ng pabrika · OT meal {a} bawat araw ng OT", "Kantin kilang · makan lebih masa {a} sehari OT"],
  "Factory canteen only": ["តែអាហារដ្ឋានរោងចក្រ", "仅工厂食堂", "Chỉ căng tin nhà máy", "Canteen ng pabrika lamang", "Kantin kilang sahaja"],
  "150% working days · 200% night, rest day, holiday": ["១៥០% ថ្ងៃធ្វើការ · ២០០% ពេលយប់ ថ្ងៃសម្រាក ថ្ងៃបុណ្យ", "工作日 150% · 夜间、休息日、节假日 200%", "150% ngày làm việc · 200% ban đêm, ngày nghỉ, ngày lễ", "150% sa araw ng trabaho · 200% gabi, rest day, holiday", "150% hari bekerja · 200% malam, hari rehat, cuti umum"],
  "No overtime for interns": ["កម្មសិក្សាការីមិនធ្វើការថែមម៉ោង", "实习生不加班", "Thực tập sinh không tăng ca", "Walang overtime ang intern", "Tiada lebih masa untuk pelatih"],
  "Accrues 1.5 days / month; taken after probation": ["សន្សំ ១.៥ ថ្ងៃ / ខែ · ឈប់បានក្រោយសាកល្បង", "每月累积 1.5 天；试用期后可休", "Tích lũy 1,5 ngày / tháng; nghỉ sau thử việc", "Nag-iipon ng 1.5 araw / buwan; magagamit pagkatapos ng probation", "Terkumpul 1.5 hari / bulan; diambil selepas percubaan"],
  "N/A · Internship · No AL entitlement": ["មិនមាន · កម្មសិក្សា · គ្មានសិទ្ធិច្បាប់ប្រចាំឆ្នាំ", "不适用 · 实习 · 无年假", "Không áp dụng · Thực tập · Không có phép năm", "N/A · Internship · Walang AL", "T/B · Latihan industri · Tiada cuti tahunan"],
  "1.5 days / month (18 / year) + 1 day per 3 years": ["១.៥ ថ្ងៃ / ខែ (១៨ / ឆ្នាំ) + ១ ថ្ងៃ រៀងរាល់ ៣ ឆ្នាំ", "每月 1.5 天（每年 18 天）+ 每满3年加1天", "1,5 ngày / tháng (18 / năm) + 1 ngày mỗi 3 năm", "1.5 araw / buwan (18 / taon) + 1 araw bawat 3 taon", "1.5 hari / bulan (18 / tahun) + 1 hari setiap 3 tahun"],
  "Paid days off": ["ថ្ងៃឈប់មានប្រាក់ឈ្នួល", "带薪休息", "Nghỉ có lương", "Bayad na day off", "Cuti bergaji"],
  "Days off": ["ថ្ងៃឈប់សម្រាក", "休息", "Ngày nghỉ", "Day off", "Hari cuti"],
  "Paid days off · 200% if worked": ["ថ្ងៃឈប់មានប្រាក់ឈ្នួល · ២០០% បើធ្វើការ", "带薪休息 · 如上班按 200%", "Nghỉ có lương · 200% nếu đi làm", "Bayad na day off · 200% kung nagtrabaho", "Cuti bergaji · 200% jika bekerja"],
  "With medical certificate": ["មានវិញ្ញាបនបត្រពេទ្យ", "需医疗证明", "Có giấy chứng nhận y tế", "May medical certificate", "Dengan sijil perubatan"],
  "With medical certificate, unpaid": ["មានវិញ្ញាបនបត្រពេទ្យ · គ្មានប្រាក់ឈ្នួល", "需医疗证明，无薪", "Có giấy y tế, không lương", "May medical certificate, walang bayad", "Dengan sijil perubatan, tanpa gaji"],
  "Up to 7 days (family events)": ["រហូតដល់ ៧ ថ្ងៃ (ព្រឹត្តិការណ៍គ្រួសារ)", "最多7天（家事）", "Tối đa 7 ngày (việc gia đình)", "Hanggang 7 araw (pampamilya)", "Sehingga 7 hari (hal keluarga)"],
  "Unpaid, by approval": ["គ្មានប្រាក់ឈ្នួល តាមការអនុម័ត", "无薪，需批准", "Không lương, cần duyệt", "Walang bayad, may pag-apruba", "Tanpa gaji, dengan kelulusan"],
  "90 days · NSSF 70% if 9 months' contributions": ["៩០ ថ្ងៃ · ប.ស.ស ៧០% បើបង់ភាគទាន ៩ ខែ", "90 天 · 缴费满9个月社保付 70%", "90 ngày · NSSF 70% nếu đóng đủ 9 tháng", "90 araw · NSSF 70% kung 9 buwang kontribusyon", "90 hari · NSSF 70% jika caruman 9 bulan"],
  "Not covered": ["មិនគ្របដណ្តប់", "不涵盖", "Không áp dụng", "Hindi sakop", "Tidak dilindungi"],
  "90 days · employer 50% after 1 year · NSSF 70%": ["៩០ ថ្ងៃ · និយោជក ៥០% ក្រោយ ១ ឆ្នាំ · ប.ស.ស ៧០%", "90 天 · 满1年雇主付 50% · 社保付 70%", "90 ngày · chủ trả 50% sau 1 năm · NSSF 70%", "90 araw · employer 50% pagkatapos ng 1 taon · NSSF 70%", "90 hari · majikan 50% selepas 1 tahun · NSSF 70%"],
  "2 × 30 min paid breaks a day · nursing room": ["សម្រាក ២ × ៣០ នាទីមានប្រាក់ឈ្នួល ក្នុងមួយថ្ងៃ · បន្ទប់បំបៅដោះ", "每天 2 次 30 分钟带薪哺乳 · 哺乳室", "2 × 30 phút nghỉ có lương mỗi ngày · phòng cho con bú", "2 × 30 min bayad na break bawat araw · nursing room", "2 × 30 min rehat bergaji sehari · bilik penyusuan"],
  "2 × 30 min breaks · nursing room": ["សម្រាក ២ × ៣០ នាទី · បន្ទប់បំបៅដោះ", "2 次 30 分钟哺乳 · 哺乳室", "2 × 30 phút nghỉ · phòng cho con bú", "2 × 30 min break · nursing room", "2 × 30 min rehat · bilik penyusuan"],
  "2 × 30 min breaks · nursing room · child allowance {a} / month": ["សម្រាក ២ × ៣០ នាទី · បន្ទប់បំបៅដោះ · ប្រាក់ឧបត្ថម្ភកូន {a} / ខែ", "2 次 30 分钟哺乳 · 哺乳室 · 育儿补贴 {a} / 月", "2 × 30 phút nghỉ · phòng cho con bú · trợ cấp con {a} / tháng", "2 × 30 min break · nursing room · child allowance {a} / buwan", "2 × 30 min rehat · bilik penyusuan · elaun anak {a} / bulan"],
  "Pension 2% employee + 2% employer · risk 0.8% + health 2.6% employer": ["សោធន ២% បុគ្គលិក + ២% និយោជក · ហានិភ័យ ០.៨% + សុខភាព ២.៦% និយោជក", "养老金 员工 2% + 雇主 2% · 工伤 0.8% + 医疗 2.6% 由雇主付", "Hưu trí 2% NLĐ + 2% chủ · rủi ro 0,8% + y tế 2,6% chủ trả", "Pension 2% empleyado + 2% employer · risk 0.8% + health 2.6% employer", "Pencen 2% pekerja + 2% majikan · risiko 0.8% + kesihatan 2.6% majikan"],
  "Occupational risk 0.8% + health 2.6% (employer)": ["ហានិភ័យការងារ ០.៨% + សុខភាព ២.៦% (និយោជក)", "工伤 0.8% + 医疗 2.6%（雇主）", "Rủi ro nghề nghiệp 0,8% + y tế 2,6% (chủ)", "Occupational risk 0.8% + health 2.6% (employer)", "Risiko pekerjaan 0.8% + kesihatan 2.6% (majikan)"],
  "Uniform, mask, gloves, scissors guard": ["ឯកសណ្ឋាន ម៉ាស ស្រោមដៃ គម្របកន្ត្រៃ", "工服、口罩、手套、剪刀护套", "Đồng phục, khẩu trang, găng tay, bọc kéo", "Uniporme, mask, guwantes, scissors guard", "Pakaian seragam, pelitup, sarung tangan, pelindung gunting"],
  "Uniform & PPE": ["ឯកសណ្ឋាន និងឧបករណ៍ការពារ", "工服与防护用品", "Đồng phục & BHLĐ", "Uniporme at PPE", "Pakaian seragam & PPE"],
  "Factory infirmary & nurse, first aid": ["បន្ទប់ពេទ្យរោងចក្រ និងគិលានុបដ្ឋាក · សង្គ្រោះបឋម", "工厂医务室和护士、急救", "Phòng y tế & y tá, sơ cứu", "Klinika at nurse ng pabrika, first aid", "Klinik & jururawat kilang, pertolongan cemas"],
  "Factory infirmary & nurse": ["បន្ទប់ពេទ្យរោងចក្រ និងគិលានុបដ្ឋាក", "工厂医务室和护士", "Phòng y tế & y tá nhà máy", "Klinika at nurse ng pabrika", "Klinik & jururawat kilang"],
  "None during probation": ["គ្មានក្នុងអំឡុងសាកល្បង", "试用期内无", "Không có trong thử việc", "Wala sa probation", "Tiada semasa percubaan"],
  "Per internship agreement": ["តាមកិច្ចព្រមព្រៀងកម្មសិក្សា", "按实习协议", "Theo thỏa thuận thực tập", "Ayon sa kasunduan sa internship", "Mengikut perjanjian latihan"],
  "10 days (> 6 months) · 15 days (> 1 year) before end": ["១០ ថ្ងៃ (> ៦ ខែ) · ១៥ ថ្ងៃ (> ១ ឆ្នាំ) មុនបញ្ចប់", "合同结束前 10 天（> 6个月）· 15 天（> 1年）", "10 ngày (> 6 tháng) · 15 ngày (> 1 năm) trước khi hết hạn", "10 araw (> 6 buwan) · 15 araw (> 1 taon) bago matapos", "10 hari (> 6 bulan) · 15 hari (> 1 tahun) sebelum tamat"],
  "7 days → 3 months by length of service": ["៧ ថ្ងៃ → ៣ ខែ តាមអតីតភាព", "按工龄 7 天 → 3 个月", "7 ngày → 3 tháng theo thâm niên", "7 araw → 3 buwan ayon sa tagal ng serbisyo", "7 hari → 3 bulan mengikut tempoh khidmat"],
  "Max 1 month workers · 2 months specialised · 3 months staff": ["អតិបរមា ១ ខែ កម្មករ · ២ ខែ ជំនាញ · ៣ ខែ បុគ្គលិកការិយាល័យ", "最长：工人 1 个月 · 技术岗 2 个月 · 职员 3 个月", "Tối đa 1 tháng công nhân · 2 tháng chuyên môn · 3 tháng nhân viên", "Max 1 buwan manggagawa · 2 buwan espesyalista · 3 buwan staff", "Maks 1 bulan pekerja · 2 bulan pakar · 3 bulan kakitangan"],
  "No probation": ["គ្មានការសាកល្បង", "无试用期", "Không thử việc", "Walang probation", "Tiada percubaan"],
  "Completed": ["បានបញ្ចប់", "已完成", "Đã hoàn thành", "Natapos", "Selesai"],
  "—": ["—", "—", "—", "—", "—"],
  // law references
  "Prakas 214/25 · 226/26": ["ប្រកាស ២១៤/២៥ · ២២៦/២៦", "部令 214/25 · 226/26", "Prakas 214/25 · 226/26", "Prakas 214/25 · 226/26", "Prakas 214/25 · 226/26"],
  "Garment sector Prakas": ["ប្រកាសវិស័យកាត់ដេរ", "制衣业部令", "Prakas ngành may", "Prakas sa garment sector", "Prakas sektor pakaian"],
  "Prakas 443/18": ["ប្រកាស ៤៤៣/១៨", "部令 443/18", "Prakas 443/18", "Prakas 443/18", "Prakas 443/18"],
  "Prakas 234/26": ["ប្រកាស ២៣៤/២៦", "部令 234/26", "Prakas 234/26", "Prakas 234/26", "Prakas 234/26"],
  "Labour Law Art. {a}": ["ច្បាប់ការងារ មាត្រា {a}", "劳动法 第 {a} 条", "Luật Lao động Điều {a}", "Batas Paggawa Art. {a}", "Undang-undang Buruh Perkara {a}"],
  "Labour Law Art. {a} · NSSF": ["ច្បាប់ការងារ មាត្រា {a} · ប.ស.ស", "劳动法 第 {a} 条 · 社保", "Luật Lao động Điều {a} · NSSF", "Batas Paggawa Art. {a} · NSSF", "Undang-undang Buruh Perkara {a} · NSSF"],
  // notice by tenure
  "15 days before contract end": ["១៥ ថ្ងៃ មុនកិច្ចសន្យាបញ្ចប់", "合同结束前 15 天", "15 ngày trước khi hết hợp đồng", "15 araw bago matapos ang kontrata", "15 hari sebelum kontrak tamat"],
  "10 days before contract end": ["១០ ថ្ងៃ មុនកិច្ចសន្យាបញ្ចប់", "合同结束前 10 天", "10 ngày trước khi hết hợp đồng", "10 araw bago matapos ang kontrata", "10 hari sebelum kontrak tamat"],
  "None (contract ≤ 6 months)": ["គ្មាន (កិច្ចសន្យា ≤ ៦ ខែ)", "无（合同 ≤ 6 个月）", "Không (hợp đồng ≤ 6 tháng)", "Wala (kontrata ≤ 6 buwan)", "Tiada (kontrak ≤ 6 bulan)"],
  "7 days": ["៧ ថ្ងៃ", "7 天", "7 ngày", "7 araw", "7 hari"],
  "15 days": ["១៥ ថ្ងៃ", "15 天", "15 ngày", "15 araw", "15 hari"],
  "1 month": ["១ ខែ", "1 个月", "1 tháng", "1 buwan", "1 bulan"],
  "2 months": ["២ ខែ", "2 个月", "2 tháng", "2 buwan", "2 bulan"],
  "3 months": ["៣ ខែ", "3 个月", "3 tháng", "3 buwan", "3 bulan"],
  // employee detail lines
  "Below minimum — raised to the minimum in payroll": ["ទាបជាងអប្បបរមា — តម្លើងដល់អប្បបរមាក្នុងបើកប្រាក់ខែ", "低于最低工资 — 发薪时调至最低标准", "Dưới mức tối thiểu — nâng lên khi tính lương", "Mas mababa sa minimum — itataas sa payroll", "Di bawah minimum — dinaikkan dalam gaji"],
  "At or above the minimum wage": ["ស្មើ ឬលើសប្រាក់ឈ្នួលអប្បបរមា", "不低于最低工资", "Bằng hoặc cao hơn lương tối thiểu", "Nasa o higit sa minimum na sahod", "Sama atau melebihi gaji minimum"],
  "{a} stipend": ["ប្រាក់ឧបត្ថម្ភ {a}", "实习补贴 {a}", "Trợ cấp {a}", "{a} stipend", "Elaun {a}"],
  "{a} / month": ["{a} / ខែ", "{a} / 月", "{a} / tháng", "{a} / buwan", "{a} / bulan"],
  "If no unauthorised absence": ["បើគ្មានអវត្តមានដោយគ្មានច្បាប់", "如无无故缺勤", "Nếu không nghỉ không phép", "Kung walang absent na walang paalam", "Jika tiada ponteng"],
  "Staff package (position / phone instead)": ["កញ្ចប់បុគ្គលិក (ប្រាក់មុខតំណែង / ទូរស័ព្ទជំនួស)", "职员薪酬包（改为职务 / 通讯津贴）", "Gói nhân viên (thay bằng phụ cấp chức vụ / điện thoại)", "Staff package (position / phone sa halip)", "Pakej kakitangan (elaun jawatan / telefon sebagai ganti)"],
  "{a} completed years of service": ["ធ្វើការបាន {a} ឆ្នាំពេញ", "已满 {a} 年工龄", "{a} năm làm việc trọn", "{a} buong taon ng serbisyo", "{a} tahun perkhidmatan lengkap"],
  "Accrued {a} · taken {b}": ["សន្សំ {a} · បានឈប់ {b}", "已累积 {a} · 已休 {b}", "Tích lũy {a} · đã nghỉ {b}", "Naipon {a} · nagamit {b}", "Terkumpul {a} · diambil {b}"],
  "1.5 days / month": ["១.៥ ថ្ងៃ / ខែ", "每月 1.5 天", "1,5 ngày / tháng", "1.5 araw / buwan", "1.5 hari / bulan"],
  "N/A": ["មិនមាន", "不适用", "Không áp dụng", "N/A", "T/B"],
  "{a} days available": ["នៅសល់ {a} ថ្ងៃ", "可用 {a} 天", "Còn {a} ngày", "{a} araw na magagamit", "{a} hari berbaki"],
  "Next payout {a} · {b} days": ["បើកលើកក្រោយ {a} · {b} ថ្ងៃ", "下次发放 {a} · {b} 天", "Lần chi tới {a} · {b} ngày", "Susunod na bayad {a} · {b} araw", "Bayaran seterusnya {a} · {b} hari"],
  "{a}% of wages paid so far": ["{a}% នៃប្រាក់ឈ្នួលបានបើករហូតមកដល់ពេលនេះ", "至今已付工资的 {a}%", "{a}% lương đã trả đến nay", "{a}% ng sahod na naibayad", "{a}% gaji yang dibayar setakat ini"],
  "{a} accrued": ["សន្សំបាន {a}", "已计提 {a}", "Đã tích lũy {a}", "{a} naipon", "{a} terkumpul"],
  "No pension contribution": ["គ្មានភាគទានសោធន", "无养老金缴费", "Không đóng hưu trí", "Walang pension contribution", "Tiada caruman pencen"],
  "Pension 2% of {a}": ["សោធន ២% នៃ {a}", "养老金：{a} 的 2%", "Hưu trí 2% của {a}", "Pension 2% ng {a}", "Pencen 2% daripada {a}"],
  "Occupational risk 0.8% + health 2.6%": ["ហានិភ័យការងារ ០.៨% + សុខភាព ២.៦%", "工伤 0.8% + 医疗 2.6%", "Rủi ro nghề nghiệp 0,8% + y tế 2,6%", "Occupational risk 0.8% + health 2.6%", "Risiko pekerjaan 0.8% + kesihatan 2.6%"],
  "Pension 2% + risk 0.8% + health 2.6%": ["សោធន ២% + ហានិភ័យ ០.៨% + សុខភាព ២.៦%", "养老金 2% + 工伤 0.8% + 医疗 2.6%", "Hưu trí 2% + rủi ro 0,8% + y tế 2,6%", "Pension 2% + risk 0.8% + health 2.6%", "Pencen 2% + risiko 0.8% + kesihatan 2.6%"],
  "90 days · employer 50% · NSSF 70%": ["៩០ ថ្ងៃ · និយោជក ៥០% · ប.ស.ស ៧០%", "90 天 · 雇主 50% · 社保 70%", "90 ngày · chủ 50% · NSSF 70%", "90 araw · employer 50% · NSSF 70%", "90 hari · majikan 50% · NSSF 70%"],
  "90 days · NSSF 70% (employer 50% after 1 year)": ["៩០ ថ្ងៃ · ប.ស.ស ៧០% (និយោជក ៥០% ក្រោយ ១ ឆ្នាំ)", "90 天 · 社保 70%（满1年雇主付 50%）", "90 ngày · NSSF 70% (chủ 50% sau 1 năm)", "90 araw · NSSF 70% (employer 50% pagkatapos ng 1 taon)", "90 hari · NSSF 70% (majikan 50% selepas 1 tahun)"],
  "90 days · after 9 months' contributions for NSSF 70%": ["៩០ ថ្ងៃ · ប.ស.ស ៧០% ក្រោយបង់ភាគទាន ៩ ខែ", "90 天 · 缴费满9个月后社保付 70%", "90 ngày · NSSF 70% sau 9 tháng đóng", "90 araw · NSSF 70% pagkatapos ng 9 buwang kontribusyon", "90 hari · NSSF 70% selepas caruman 9 bulan"],
  "90 days": ["៩០ ថ្ងៃ", "90 天", "90 ngày", "90 araw", "90 hari"],
  "{a} month(s) for this job": ["{a} ខែ សម្រាប់ការងារនេះ", "本岗位 {a} 个月", "{a} tháng cho công việc này", "{a} buwan para sa trabahong ito", "{a} bulan untuk kerja ini"],
  "Starts soon": ["ចាប់ផ្តើមឆាប់ៗ", "即将入职", "Sắp bắt đầu", "Magsisimula na", "Akan bermula"],
  "{a}y {b}m": ["{a} ឆ្នាំ {b} ខែ", "{a}年{b}个月", "{a} năm {b} tháng", "{a}t {b}b", "{a}t {b}b"],
  "{a} · {b} UDC staff": ["{a} · បុគ្គលិក UDC {b} នាក់", "{a} · {b} 名无固定期限员工", "{a} · {b} nhân viên UDC", "{a} · {b} UDC na kawani", "{a} · {b} kakitangan UDC"],
  "June {a}": ["មិថុនា {a}", "{a}年6月", "Tháng 6 {a}", "Hunyo {a}", "Jun {a}"],
  "December {a}": ["ធ្នូ {a}", "{a}年12月", "Tháng 12 {a}", "Disyembre {a}", "Disember {a}"],
  "Office staff: same law rows; supervisors and managers get position / phone allowances instead of attendance & transport.": ["បុគ្គលិកការិយាល័យ៖ ច្បាប់ដូចគ្នា · អ្នកគ្រប់គ្រងទទួលប្រាក់មុខតំណែង / ទូរស័ព្ទ ជំនួសប្រាក់វត្តមាន និងធ្វើដំណើរ។", "办公室员工：法定项目相同；主管和经理以职务 / 通讯津贴代替全勤奖和交通补贴。", "Nhân viên văn phòng: cùng quy định; quản lý nhận phụ cấp chức vụ / điện thoại thay cho chuyên cần & đi lại.", "Office staff: parehong batas; ang supervisor at manager ay may position / phone allowance sa halip na attendance at transport.", "Kakitangan pejabat: undang-undang sama; penyelia dan pengurus dapat elaun jawatan / telefon sebagai ganti kehadiran & pengangkutan."],
  "annual leave can be taken, the probation wage rises to the regular minimum wage, notice periods apply, and service counts from the first day for the seniority bonus and indemnity.": ["អាចឈប់ច្បាប់ប្រចាំឆ្នាំបាន ប្រាក់ឈ្នួលសាកល្បងឡើងដល់អប្បបរមាធម្មតា រយៈពេលជូនដំណឹងត្រូវអនុវត្ត ហើយអតីតភាពរាប់ពីថ្ងៃដំបូងសម្រាប់ប្រាក់អតីតភាព និងប្រាក់បំណាច់។", "可以休年假，试用期工资升至正式最低工资，适用通知期，工龄奖和补偿金的工龄从第一天算起。", "được nghỉ phép năm, lương thử việc tăng lên mức tối thiểu chính thức, áp dụng thời hạn báo trước, thâm niên tính từ ngày đầu cho thưởng và trợ cấp thâm niên.", "magagamit na ang annual leave, tataas ang sahod sa regular na minimum, may notice period na, at binibilang ang serbisyo mula unang araw para sa seniority bonus at indemnity.", "cuti tahunan boleh diambil, gaji percubaan naik ke gaji minimum biasa, tempoh notis terpakai, dan khidmat dikira dari hari pertama untuk bonus dan pampasan kekananan."],
  "FDC → UDC:": ["FDC → UDC៖", "FDC → UDC：", "FDC → UDC:", "FDC → UDC:", "FDC → UDC:"],
  "after 2 years (or renewals beyond 2 years) the contract becomes UDC; the completion indemnity is paid and the seniority indemnity starts.": ["ក្រោយ ២ ឆ្នាំ (ឬបន្តលើស ២ ឆ្នាំ) កិច្ចសន្យាក្លាយជា UDC · បើកប្រាក់បំណាច់បញ្ចប់កិច្ចសន្យា ហើយប្រាក់បំណាច់អតីតភាពចាប់ផ្តើម។", "满2年（或续签超过2年）后合同转为无固定期限；支付期满补偿，并开始工龄补偿金。", "sau 2 năm (hoặc gia hạn quá 2 năm) hợp đồng thành UDC; trả trợ cấp kết thúc và bắt đầu trợ cấp thâm niên.", "pagkatapos ng 2 taon (o renewal lampas 2 taon) nagiging UDC ang kontrata; babayaran ang completion indemnity at magsisimula ang seniority indemnity.", "selepas 2 tahun (atau pembaharuan melebihi 2 tahun) kontrak menjadi UDC; pampasan tamat dibayar dan pampasan kekananan bermula."],
};
const IDX = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
const MON = {
  km: ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"],
  vi: ["thg 1", "thg 2", "thg 3", "thg 4", "thg 5", "thg 6", "thg 7", "thg 8", "thg 9", "thg 10", "thg 11", "thg 12"],
  tl: ["Ene", "Peb", "Mar", "Abr", "May", "Hun", "Hul", "Ago", "Set", "Okt", "Nob", "Dis"],
  ms: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** Translate one rule text (template + vars) into `lang`. */
export function tb(lang, en, vars) {
  const row = R[en];
  let s = lang && lang !== "en" && row && row[IDX[lang]] ? row[IDX[lang]] : en;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
/** 1 Jan 2027 in the chosen language. */
export function fmtDate(lang, dt) {
  if (!dt) return "—";
  const d = dt.getUTCDate(), m = dt.getUTCMonth(), y = dt.getUTCFullYear();
  if (lang === "zh") return `${y}年${m + 1}月${d}日`;
  return `${d} ${(MON[lang] || MON.en)[m]} ${y}`;
}
