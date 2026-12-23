/* CSR PA — direct answers on AiOT devices, water and chemicals (Gamini 2026-12-23: "go to improved in CSR PA").
 *  • Facts come from the same views as the Sustainability/ESG and Water pages (the simulated factory), read through the
 *    `view` of csr-skills.js. Nothing is estimated: what the records do not hold is said ("not recorded").
 *  • Every answer is our own template in the person's language, with the date of the reading and one page link. They go
 *    out as they are (EXACT in csr-skills.js), so they come at once and no model can change a figure.
 *  • `pic` = the photo of the device type, shown by the PA chat only (bot-modules.js draws /experience/IMG/aiot/ files). */
import { devicesOf, DEVICE_VIEWS, TYPES } from "../../csr/devices";
import { expiryState, MRSL, SOON_DAYS } from "../../csr/chemicalFacts";
import { balanceOf, unusual, sludgeOf, samplesOf, probesOf, LEAK_PCT } from "../../csr/waterFacts";

const T = {
  en: {
    sludge: "Sludge this month: {k} kg", sludgeLast: "Last taken away: {d}, {n} kg", calDue: "Sensors due for calibration in the next 7 days: {n}", calLate: "Overdue: {n}", calNext: "Next after that",
    devOn: "Online", devOff: "Disconnected", last: "Last reading", noDev: "No device has the ID {id}. The AiOT list shows every ID.", offKeep: "It stopped sending, so this is the last value it sent.", cal: "Next calibration",
    noProbe: "No sensor measures that at this place. These places have a water quality sensor:",
    tank: "Tank levels", tankLow: "Tanks with an alarm: {n}",
    why: "Why the water figures differ", why1: "In and used: {i} m³ came in and the meters counted {u} m³. The other {l} m³ ({p}%) is loss: leaks, or water no meter counts.", why2: "Used and discharged: only toilets, canteen, cleaning and lab drain to the plant, {d} m³. Cooling water evaporates and boiler water leaves as steam.", why3: "Drained and discharged: {d} m³ went to the plant and {o} m³ left it. The other {r} m³ was reused, left as sludge or lost. No meter measures the reused part on its own yet.",
    month: "Water this month, {a} to {b}: {n} m³", avg: "Average {n} m³ a day over {d} days", src: "Deep well {w} m³ · municipal supply {m} m³", worker: "{n} L per worker a day", cost: "Municipal water cost: ${n}",
    cmp: "Water on {a}: {x} m³. On {b}: {y} m³ ({z})", noToday: "Today's total is not in yet. The meters report once a day, so these are the last two full days.", top: "Biggest changes", mAvg: "Average this month: {n} m³ a day",
    loss: "Water lost on {d}: {l} m³ ({p}% of intake)", lossOk: "Below the factory's alert line of {k}%, so no leak sign.", lossBad: "Above the factory's alert line of {k}%: possible leak.", lossPrev: "The day before: {p}%. Highest this month: {m}% on {md}.",
    ecoMiss: "Eco-passport missing", sdsOld: "Supplier to follow up",
    low: "Chemicals low in stock (under 30% of the full level): {n}", lowest: "Lowest now", of: "{a} of {b} {u} ({p}%)", used: "used this month {n} {u}", item: "In stock",
    sds: "Safety data sheets (SDS): {a} of {n} chemicals have one on file", sdsMiss: "SDS missing",
    eco: "Eco-passport: {y} of {n} chemicals that need one have it", zww: "ZDHC for wastewater is a separate check. Sample {d}: {v}.",
    att: "Needs attention now: {n}", attNone: "Nothing needs attention in AiOT, water and chemicals.", aOff: "{n} devices disconnected: {x}", aAir: "{n} air zones over a limit: {x}", aLeak: "Water losses {p}% on {d}: possible leak", aHigh: "Unusual water use on {d}: {x}", aLaw: "Wastewater over the legal limit, sample {d}", aCal: "Calibration due: {x}", aTank: "Tank alarm: {x}", aEco: "Eco-passport missing: {x}", aVen: "Suppliers not fully qualified: {x}", aLow: "Low stock: {x}", ok: "No problem found in: {x}", miss: "Could not be read just now: {x}",
    s_dev: "devices", s_air: "air", s_water: "water use", s_ww: "wastewater", s_probe: "water sensors", s_tank: "tanks", s_chem: "chemicals", sim: "Simulated factory data.",
    exp: "Chemicals expired: {a}. Expiring in the next {k} days: {b}", eOver: "expired {d}", eDay: "expires {d} ({n} days left)", batch: "batch {b}", expNext: "Next after that",
    mrslAll: "All chemicals conform to ZDHC MRSL.", mrslSome: "Not every chemical conforms to ZDHC MRSL yet.", mOk: "Conformant", mNo: "Not conformant", mQ: "Not checked", lv: "level {n}", cert: "certificate {d}",
    smp: "Batches, expiry dates and MRSL status are sample data.", aExp: "Chemicals past the expiry date: {x}", aSoon: "Chemicals expiring in {k} days: {x}", aMrsl: "MRSL not conformant: {x}", aMrslQ: "MRSL not checked: {x}",
  },
  km: {
    sludge: "កករខែនេះ៖ {k} kg", sludgeLast: "យកចេញចុងក្រោយ៖ {d}, {n} kg", calDue: "ឧបករណ៍ចាប់សញ្ញាដល់ពេលក្រិតក្នុង 7 ថ្ងៃ៖ {n}", calLate: "ហួសកាលកំណត់៖ {n}", calNext: "បន្ទាប់ពីនោះ",
    devOn: "អនឡាញ", devOff: "ដាច់ការតភ្ជាប់", last: "តម្លៃចុងក្រោយ", noDev: "គ្មានឧបករណ៍ដែលមានលេខ {id} ទេ។ បញ្ជី AiOT បង្ហាញលេខទាំងអស់។", offKeep: "ឧបករណ៍នេះឈប់ផ្ញើទិន្នន័យ នេះជាតម្លៃចុងក្រោយដែលវាបានផ្ញើ។", cal: "ក្រិតបន្ទាប់",
    noProbe: "គ្មានឧបករណ៍វាស់ចំណុចនេះនៅកន្លែងនោះទេ។ កន្លែងទាំងនេះមានឧបករណ៍ចាប់គុណភាពទឹក៖",
    tank: "កម្រិតទឹកក្នុងធុង", tankLow: "ធុងដែលមានការជូនដំណឹង៖ {n}",
    why: "ហេតុអ្វីតួលេខទឹកខុសគ្នា", why1: "ទឹកចូល និងទឹកប្រើ៖ ចូល {i} m³ ហើយកុងទ័ររាប់បាន {u} m³។ នៅសល់ {l} m³ ({p}%) គឺបាត់បង់៖ លេចធ្លាយ ឬទឹកដែលគ្មានកុងទ័ររាប់។", why2: "ទឹកប្រើ និងទឹកបញ្ចេញ៖ មានតែបង្គន់ អាហារដ្ឋាន ការសម្អាត និងមន្ទីរពិសោធន៍ ដែលហូរទៅកន្លែងប្រព្រឹត្តកម្ម {d} m³។ ទឹកត្រជាក់ហួតទៅ ហើយទឹកឡចំហាយចេញជាចំហាយ។", why3: "ទឹកហូរចូល និងទឹកបញ្ចេញ៖ {d} m³ ចូលកន្លែងប្រព្រឹត្តកម្ម ហើយ {o} m³ ចេញ។ នៅសល់ {r} m³ ត្រូវបានប្រើឡើងវិញ ក្លាយជាកករ ឬបាត់បង់។ មិនទាន់មានកុងទ័រវាស់ផ្នែកប្រើឡើងវិញដាច់ដោយឡែកទេ។",
    month: "ទឹកខែនេះ ពី {a} ដល់ {b}៖ {n} m³", avg: "មធ្យម {n} m³ ក្នុងមួយថ្ងៃ ក្នុង {d} ថ្ងៃ", src: "អណ្តូងជ្រៅ {w} m³ · ទឹករដ្ឋ {m} m³", worker: "{n} លីត្រ ក្នុងកម្មករម្នាក់ក្នុងមួយថ្ងៃ", cost: "ថ្លៃទឹករដ្ឋ៖ ${n}",
    cmp: "ទឹកនៅថ្ងៃ {a}៖ {x} m³។ ថ្ងៃ {b}៖ {y} m³ ({z})", noToday: "មិនទាន់មានសរុបថ្ងៃនេះទេ។ កុងទ័ររាយការណ៍មួយថ្ងៃម្តង ដូច្នេះនេះជាពីរថ្ងៃពេញចុងក្រោយ។", top: "ការប្រែប្រួលធំជាងគេ", mAvg: "មធ្យមខែនេះ៖ {n} m³ ក្នុងមួយថ្ងៃ",
    loss: "ទឹកបាត់បង់នៅថ្ងៃ {d}៖ {l} m³ ({p}% នៃទឹកចូល)", lossOk: "ទាបជាងកម្រិតជូនដំណឹងរបស់រោងចក្រ {k}% ដូច្នេះគ្មានសញ្ញាលេចធ្លាយ។", lossBad: "លើសកម្រិតជូនដំណឹងរបស់រោងចក្រ {k}%៖ អាចមានការលេចធ្លាយ។", lossPrev: "ថ្ងៃមុន៖ {p}%។ ខ្ពស់បំផុតខែនេះ៖ {m}% នៅ {md}។",
    ecoMiss: "ខ្វះ Eco-passport", sdsOld: "អ្នកផ្គត់ផ្គង់ដែលត្រូវតាមដាន",
    low: "សារធាតុគីមីជិតអស់ស្តុក (ក្រោម 30% នៃកម្រិតពេញ)៖ {n}", lowest: "ស្តុកទាបជាងគេឥឡូវ", of: "{a} ក្នុង {b} {u} ({p}%)", used: "ប្រើខែនេះ {n} {u}", item: "ក្នុងស្តុក",
    sds: "ឯកសារសុវត្ថិភាព (SDS)៖ {a} ក្នុងចំណោម {n} មានឯកសាររក្សាទុក", sdsMiss: "ខ្វះ SDS",
    eco: "Eco-passport៖ {y} ក្នុងចំណោម {n} ដែលត្រូវការ មានរួចហើយ", zww: "ZDHC សម្រាប់ទឹកកខ្វក់ជាការពិនិត្យដាច់ដោយឡែក។ សំណាក {d}៖ {v}។",
    att: "ត្រូវយកចិត្តទុកដាក់ឥឡូវនេះ៖ {n}", attNone: "គ្មានអ្វីត្រូវយកចិត្តទុកដាក់ក្នុង AiOT ទឹក និងសារធាតុគីមីទេ។", aOff: "ឧបករណ៍ {n} ដាច់ការតភ្ជាប់៖ {x}", aAir: "តំបន់ខ្យល់ {n} លើសកម្រិត៖ {x}", aLeak: "ទឹកបាត់បង់ {p}% នៅ {d}៖ អាចមានការលេចធ្លាយ", aHigh: "ការប្រើទឹកខុសធម្មតានៅ {d}៖ {x}", aLaw: "ទឹកកខ្វក់លើសកម្រិតច្បាប់ សំណាក {d}", aCal: "ដល់ពេលក្រិត៖ {x}", aTank: "ការជូនដំណឹងធុងទឹក៖ {x}", aEco: "ខ្វះ Eco-passport៖ {x}", aVen: "អ្នកផ្គត់ផ្គង់មិនទាន់មានលក្ខណៈពេញលេញ៖ {x}", aLow: "ជិតអស់ស្តុក៖ {x}", ok: "រកមិនឃើញបញ្ហាក្នុង៖ {x}", miss: "អានមិនបាននៅពេលនេះ៖ {x}",
    s_dev: "ឧបករណ៍", s_air: "ខ្យល់", s_water: "ការប្រើទឹក", s_ww: "ទឹកកខ្វក់", s_probe: "ឧបករណ៍ចាប់គុណភាពទឹក", s_tank: "ធុងទឹក", s_chem: "សារធាតុគីមី", sim: "ទិន្នន័យរោងចក្រសាកល្បង។",
    exp: "សារធាតុគីមីផុតកំណត់៖ {a}។ ជិតផុតកំណត់ក្នុង {k} ថ្ងៃ៖ {b}", eOver: "ផុតកំណត់ថ្ងៃ {d}", eDay: "ផុតកំណត់ថ្ងៃ {d} (នៅសល់ {n} ថ្ងៃ)", batch: "បាច់ {b}", expNext: "បន្ទាប់ពីនោះ",
    mrslAll: "សារធាតុគីមីទាំងអស់ត្រូវតាម ZDHC MRSL។", mrslSome: "មិនទាន់មែនសារធាតុគីមីទាំងអស់ត្រូវតាម ZDHC MRSL ទេ។", mOk: "ត្រូវតាម MRSL", mNo: "មិនត្រូវតាម MRSL", mQ: "មិនទាន់ពិនិត្យ", lv: "កម្រិត {n}", cert: "វិញ្ញាបនបត្រ {d}",
    smp: "លេខបាច់ ថ្ងៃផុតកំណត់ និងស្ថានភាព MRSL ជាទិន្នន័យគំរូ។", aExp: "សារធាតុគីមីផុតកំណត់៖ {x}", aSoon: "សារធាតុគីមីជិតផុតកំណត់ក្នុង {k} ថ្ងៃ៖ {x}", aMrsl: "មិនត្រូវតាម MRSL៖ {x}", aMrslQ: "មិនទាន់ពិនិត្យ MRSL៖ {x}",
  },
  zh: {
    sludge: "本月污泥：{k} kg", sludgeLast: "最近一次清运：{d}，{n} kg", calDue: "未来 7 天需校准的传感器：{n}", calLate: "已逾期：{n}", calNext: "之后依次为",
    devOn: "在线", devOff: "已断开", last: "最近读数", noDev: "没有编号为 {id} 的设备。AiOT 列表显示所有编号。", offKeep: "该设备已停止发送，这是它最后发送的数值。", cal: "下次校准",
    noProbe: "该位置没有测量此项的传感器。以下位置有水质传感器：",
    tank: "水箱水位", tankLow: "有警报的水箱：{n}",
    why: "用水数字为何不同", why1: "进水与用水：进水 {i} m³，水表计得 {u} m³。其余 {l} m³（{p}%）为损耗：漏水，或没有水表计量的用水。", why2: "用水与排放：只有厕所、食堂、清洁和实验室的水流入处理站，共 {d} m³。冷却水蒸发，锅炉水变成蒸汽。", why3: "流入与排放：{d} m³ 进入处理站，{o} m³ 排出。其余 {r} m³ 被回用、成为污泥或损耗。目前没有水表单独计量回用部分。",
    month: "本月用水，{a} 至 {b}：{n} m³", avg: "{d} 天平均每天 {n} m³", src: "深井 {w} m³ · 市政供水 {m} m³", worker: "每名工人每天 {n} 升", cost: "市政水费：${n}",
    cmp: "{a} 用水 {x} m³，{b} 用水 {y} m³（{z}）", noToday: "今天的总量还没有。水表每天上报一次，所以这是最近两个完整日。", top: "变化最大", mAvg: "本月平均：每天 {n} m³",
    loss: "{d} 损失水量：{l} m³（占进水 {p}%）", lossOk: "低于工厂警戒线 {k}%，没有漏水迹象。", lossBad: "高于工厂警戒线 {k}%：可能漏水。", lossPrev: "前一天：{p}%。本月最高：{md} 的 {m}%。",
    ecoMiss: "缺少 Eco-passport", sdsOld: "需跟进的供应商",
    low: "库存偏低的化学品（低于满量的 30%）：{n}", lowest: "目前库存最低", of: "{a} / {b} {u}（{p}%）", used: "本月用量 {n} {u}", item: "库存",
    sds: "安全数据表（SDS）：{n} 种化学品中有 {a} 种已存档", sdsMiss: "缺少 SDS",
    eco: "Eco-passport：需要的 {n} 种化学品中 {y} 种已有", zww: "废水的 ZDHC 是另一项检查。{d} 的样品：{v}。",
    att: "现在需要关注：{n} 项", attNone: "AiOT、用水和化学品没有需要关注的事项。", aOff: "{n} 台设备已断开：{x}", aAir: "{n} 个空气区域超标：{x}", aLeak: "{d} 水损失 {p}%：可能漏水", aHigh: "{d} 用水异常：{x}", aLaw: "废水超过法定限值，样品 {d}", aCal: "需要校准：{x}", aTank: "水箱警报：{x}", aEco: "缺少 Eco-passport：{x}", aVen: "未完全合格的供应商：{x}", aLow: "库存偏低：{x}", ok: "未发现问题：{x}", miss: "暂时无法读取：{x}",
    s_dev: "设备", s_air: "空气", s_water: "用水", s_ww: "废水", s_probe: "水质传感器", s_tank: "水箱", s_chem: "化学品", sim: "模拟工厂数据。",
    exp: "已过期化学品：{a}。未来 {k} 天内到期：{b}", eOver: "{d} 已过期", eDay: "{d} 到期（剩 {n} 天）", batch: "批号 {b}", expNext: "之后依次为",
    mrslAll: "所有化学品都符合 ZDHC MRSL。", mrslSome: "还不是所有化学品都符合 ZDHC MRSL。", mOk: "符合", mNo: "不符合", mQ: "未核查", lv: "{n} 级", cert: "证书日期 {d}",
    smp: "批号、有效期和 MRSL 状态为示例数据。", aExp: "已过期化学品：{x}", aSoon: "{k} 天内到期的化学品：{x}", aMrsl: "不符合 MRSL：{x}", aMrslQ: "未核查 MRSL：{x}",
  },
  vi: {
    sludge: "Bùn thải tháng này: {k} kg", sludgeLast: "Lần chở đi gần nhất: {d}, {n} kg", calDue: "Cảm biến đến hạn hiệu chuẩn trong 7 ngày tới: {n}", calLate: "Quá hạn: {n}", calNext: "Tiếp theo",
    devOn: "Trực tuyến", devOff: "Mất kết nối", last: "Lần đọc cuối", noDev: "Không có thiết bị mã {id}. Danh sách AiOT hiển thị mọi mã.", offKeep: "Thiết bị đã ngừng gửi, đây là giá trị cuối cùng nó gửi.", cal: "Hiệu chuẩn tiếp theo",
    noProbe: "Không có cảm biến đo chỉ số này tại vị trí đó. Các vị trí có cảm biến chất lượng nước:",
    tank: "Mực nước bồn", tankLow: "Bồn có cảnh báo: {n}",
    why: "Vì sao số liệu nước khác nhau", why1: "Nước vào và nước dùng: vào {i} m³, đồng hồ đếm được {u} m³. Phần còn lại {l} m³ ({p}%) là thất thoát: rò rỉ hoặc nước không có đồng hồ đo.", why2: "Nước dùng và nước xả: chỉ nhà vệ sinh, căng tin, vệ sinh và phòng thí nghiệm chảy về trạm xử lý, {d} m³. Nước làm mát bay hơi và nước nồi hơi thoát ra thành hơi.", why3: "Nước chảy vào trạm và nước xả: {d} m³ vào trạm, {o} m³ ra. Phần còn lại {r} m³ được tái sử dụng, thành bùn hoặc thất thoát. Chưa có đồng hồ đo riêng phần tái sử dụng.",
    month: "Nước tháng này, {a} đến {b}: {n} m³", avg: "Trung bình {n} m³ mỗi ngày trong {d} ngày", src: "Giếng sâu {w} m³ · nước thành phố {m} m³", worker: "{n} lít mỗi công nhân mỗi ngày", cost: "Tiền nước thành phố: ${n}",
    cmp: "Nước ngày {a}: {x} m³. Ngày {b}: {y} m³ ({z})", noToday: "Chưa có tổng của hôm nay. Đồng hồ báo mỗi ngày một lần, nên đây là hai ngày đầy đủ gần nhất.", top: "Thay đổi lớn nhất", mAvg: "Trung bình tháng này: {n} m³ mỗi ngày",
    loss: "Nước thất thoát ngày {d}: {l} m³ ({p}% nước vào)", lossOk: "Dưới ngưỡng cảnh báo {k}% của nhà máy, không có dấu hiệu rò rỉ.", lossBad: "Trên ngưỡng cảnh báo {k}% của nhà máy: có thể rò rỉ.", lossPrev: "Ngày trước đó: {p}%. Cao nhất tháng này: {m}% ngày {md}.",
    ecoMiss: "Thiếu Eco-passport", sdsOld: "Nhà cung cấp cần theo dõi",
    low: "Hóa chất sắp hết (dưới 30% mức đầy): {n}", lowest: "Thấp nhất hiện nay", of: "{a} / {b} {u} ({p}%)", used: "đã dùng tháng này {n} {u}", item: "Tồn kho",
    sds: "Phiếu an toàn hóa chất (SDS): {a} trên {n} hóa chất đã có hồ sơ", sdsMiss: "Thiếu SDS",
    eco: "Eco-passport: {y} trên {n} hóa chất cần có đã có", zww: "ZDHC cho nước thải là kiểm tra riêng. Mẫu {d}: {v}.",
    att: "Cần chú ý ngay: {n}", attNone: "Không có gì cần chú ý về AiOT, nước và hóa chất.", aOff: "{n} thiết bị mất kết nối: {x}", aAir: "{n} khu vực không khí vượt ngưỡng: {x}", aLeak: "Thất thoát nước {p}% ngày {d}: có thể rò rỉ", aHigh: "Dùng nước bất thường ngày {d}: {x}", aLaw: "Nước thải vượt giới hạn pháp luật, mẫu {d}", aCal: "Đến hạn hiệu chuẩn: {x}", aTank: "Cảnh báo bồn: {x}", aEco: "Thiếu Eco-passport: {x}", aVen: "Nhà cung cấp chưa đạt đầy đủ: {x}", aLow: "Sắp hết: {x}", ok: "Không thấy vấn đề ở: {x}", miss: "Hiện chưa đọc được: {x}",
    s_dev: "thiết bị", s_air: "không khí", s_water: "nước sử dụng", s_ww: "nước thải", s_probe: "cảm biến nước", s_tank: "bồn nước", s_chem: "hóa chất", sim: "Dữ liệu nhà máy mô phỏng.",
    exp: "Hóa chất đã hết hạn: {a}. Hết hạn trong {k} ngày tới: {b}", eOver: "hết hạn ngày {d}", eDay: "hết hạn ngày {d} (còn {n} ngày)", batch: "lô {b}", expNext: "Tiếp theo",
    mrslAll: "Tất cả hóa chất đều đạt ZDHC MRSL.", mrslSome: "Chưa phải tất cả hóa chất đều đạt ZDHC MRSL.", mOk: "Đạt", mNo: "Không đạt", mQ: "Chưa kiểm tra", lv: "cấp {n}", cert: "chứng nhận {d}",
    smp: "Số lô, ngày hết hạn và tình trạng MRSL là dữ liệu mẫu.", aExp: "Hóa chất đã hết hạn: {x}", aSoon: "Hóa chất hết hạn trong {k} ngày: {x}", aMrsl: "Không đạt MRSL: {x}", aMrslQ: "Chưa kiểm tra MRSL: {x}",
  },
  tl: {
    sludge: "Putik ngayong buwan: {k} kg", sludgeLast: "Huling inalis: {d}, {n} kg", calDue: "Mga sensor na dapat i-calibrate sa susunod na 7 araw: {n}", calLate: "Lampas na: {n}", calNext: "Kasunod nito",
    devOn: "Online", devOff: "Nakadiskonekta", last: "Huling reading", noDev: "Walang device na may ID na {id}. Nasa listahan ng AiOT ang lahat ng ID.", offKeep: "Tumigil itong magpadala, kaya ito ang huling value na ipinadala nito.", cal: "Susunod na calibration",
    noProbe: "Walang sensor na sumusukat niyan sa lugar na iyon. May water quality sensor sa mga lugar na ito:",
    tank: "Antas ng tangke", tankLow: "Mga tangkeng may alarma: {n}",
    why: "Bakit magkaiba ang mga numero ng tubig", why1: "Pumasok at nagamit: {i} m³ ang pumasok at {u} m³ ang nabilang ng mga metro. Ang natitirang {l} m³ ({p}%) ay nawala: tagas, o tubig na walang metro.", why2: "Nagamit at itinapon: mga banyo, canteen, paglilinis at lab lang ang dumadaloy sa planta, {d} m³. Sumisingaw ang tubig na pampalamig at nagiging singaw ang tubig ng boiler.", why3: "Pumasok sa planta at itinapon: {d} m³ ang pumasok at {o} m³ ang lumabas. Ang natitirang {r} m³ ay nagamit muli, naging putik o nawala. Wala pang metro para sa bahaging nagamit muli.",
    month: "Tubig ngayong buwan, {a} hanggang {b}: {n} m³", avg: "Average na {n} m³ bawat araw sa loob ng {d} araw", src: "Malalim na balon {w} m³ · municipal {m} m³", worker: "{n} L bawat manggagawa bawat araw", cost: "Gastos sa municipal na tubig: ${n}",
    cmp: "Tubig noong {a}: {x} m³. Noong {b}: {y} m³ ({z})", noToday: "Wala pa ang kabuuan ngayong araw. Isang beses bawat araw nag-uulat ang mga metro, kaya ito ang huling dalawang buong araw.", top: "Pinakamalaking pagbabago", mAvg: "Average ngayong buwan: {n} m³ bawat araw",
    loss: "Nawalang tubig noong {d}: {l} m³ ({p}% ng pumasok)", lossOk: "Mas mababa sa alert line ng pabrika na {k}%, kaya walang palatandaan ng tagas.", lossBad: "Lampas sa alert line ng pabrika na {k}%: posibleng may tagas.", lossPrev: "Noong naunang araw: {p}%. Pinakamataas ngayong buwan: {m}% noong {md}.",
    ecoMiss: "Walang Eco-passport", sdsOld: "Supplier na dapat i-follow up",
    low: "Mga kemikal na paubos na (mas mababa sa 30% ng puno): {n}", lowest: "Pinakamababa ngayon", of: "{a} sa {b} {u} ({p}%)", used: "nagamit ngayong buwan {n} {u}", item: "Nasa stock",
    sds: "Safety data sheet (SDS): {a} sa {n} kemikal ang may naka-file", sdsMiss: "Walang SDS",
    eco: "Eco-passport: {y} sa {n} kemikal na nangangailangan ang mayroon na", zww: "Hiwalay na tsek ang ZDHC para sa wastewater. Sample {d}: {v}.",
    att: "Kailangang pansinin ngayon: {n}", attNone: "Walang kailangang pansinin sa AiOT, tubig at kemikal.", aOff: "{n} device na nakadiskonekta: {x}", aAir: "{n} air zone na lampas sa limit: {x}", aLeak: "Nawalang tubig {p}% noong {d}: posibleng may tagas", aHigh: "Kakaibang gamit ng tubig noong {d}: {x}", aLaw: "Lampas sa legal na limit ang wastewater, sample {d}", aCal: "Kailangan nang i-calibrate: {x}", aTank: "Alarma sa tangke: {x}", aEco: "Walang Eco-passport: {x}", aVen: "Mga supplier na hindi pa ganap na kwalipikado: {x}", aLow: "Paubos na: {x}", ok: "Walang nakitang problema sa: {x}", miss: "Hindi mabasa ngayon: {x}",
    s_dev: "mga device", s_air: "hangin", s_water: "gamit ng tubig", s_ww: "wastewater", s_probe: "mga water sensor", s_tank: "mga tangke", s_chem: "mga kemikal", sim: "Datos ng simulated na pabrika.",
    exp: "Mga expired na kemikal: {a}. Mag-e-expire sa susunod na {k} araw: {b}", eOver: "nag-expire noong {d}", eDay: "mag-e-expire sa {d} ({n} araw na lang)", batch: "batch {b}", expNext: "Susunod pagkatapos nito",
    mrslAll: "Lahat ng kemikal ay pasado sa ZDHC MRSL.", mrslSome: "Hindi pa lahat ng kemikal ay pasado sa ZDHC MRSL.", mOk: "Pasado", mNo: "Hindi pasado", mQ: "Hindi pa nasusuri", lv: "level {n}", cert: "sertipiko {d}",
    smp: "Sample data ang mga batch, petsa ng expiry at MRSL status.", aExp: "Mga expired na kemikal: {x}", aSoon: "Mga kemikal na mag-e-expire sa {k} araw: {x}", aMrsl: "Hindi pasado sa MRSL: {x}", aMrslQ: "Hindi pa nasusuri ang MRSL: {x}",
  },
  ms: {
    sludge: "Enap cemar bulan ini: {k} kg", sludgeLast: "Terakhir dibawa keluar: {d}, {n} kg", calDue: "Penderia perlu tentukuran dalam 7 hari: {n}", calLate: "Lewat: {n}", calNext: "Selepas itu",
    devOn: "Dalam talian", devOff: "Terputus", last: "Bacaan terakhir", noDev: "Tiada peranti dengan ID {id}. Senarai AiOT menunjukkan semua ID.", offKeep: "Peranti ini berhenti menghantar, jadi ini nilai terakhir yang dihantar.", cal: "Tentukuran seterusnya",
    noProbe: "Tiada penderia yang mengukurnya di tempat itu. Tempat ini ada penderia kualiti air:",
    tank: "Paras tangki", tankLow: "Tangki dengan amaran: {n}",
    why: "Mengapa angka air berbeza", why1: "Masuk dan digunakan: {i} m³ masuk dan meter mengira {u} m³. Baki {l} m³ ({p}%) ialah kehilangan: kebocoran, atau air tanpa meter.", why2: "Digunakan dan dilepaskan: hanya tandas, kantin, pembersihan dan makmal mengalir ke loji, {d} m³. Air penyejuk tersejat dan air dandang keluar sebagai stim.", why3: "Mengalir ke loji dan dilepaskan: {d} m³ masuk ke loji dan {o} m³ keluar. Baki {r} m³ diguna semula, menjadi enap cemar atau hilang. Belum ada meter khas untuk bahagian yang diguna semula.",
    month: "Air bulan ini, {a} hingga {b}: {n} m³", avg: "Purata {n} m³ sehari selama {d} hari", src: "Telaga dalam {w} m³ · bekalan perbandaran {m} m³", worker: "{n} L setiap pekerja sehari", cost: "Kos air perbandaran: ${n}",
    cmp: "Air pada {a}: {x} m³. Pada {b}: {y} m³ ({z})", noToday: "Jumlah hari ini belum ada. Meter melapor sekali sehari, jadi ini dua hari penuh terakhir.", top: "Perubahan terbesar", mAvg: "Purata bulan ini: {n} m³ sehari",
    loss: "Air hilang pada {d}: {l} m³ ({p}% daripada air masuk)", lossOk: "Di bawah garis amaran kilang {k}%, jadi tiada tanda kebocoran.", lossBad: "Melebihi garis amaran kilang {k}%: mungkin bocor.", lossPrev: "Sehari sebelumnya: {p}%. Tertinggi bulan ini: {m}% pada {md}.",
    ecoMiss: "Tiada Eco-passport", sdsOld: "Pembekal untuk disusuli",
    low: "Bahan kimia stok rendah (bawah 30% paras penuh): {n}", lowest: "Terendah sekarang", of: "{a} daripada {b} {u} ({p}%)", used: "digunakan bulan ini {n} {u}", item: "Dalam stok",
    sds: "Helaian data keselamatan (SDS): {a} daripada {n} bahan kimia ada dalam fail", sdsMiss: "Tiada SDS",
    eco: "Eco-passport: {y} daripada {n} bahan kimia yang memerlukannya sudah ada", zww: "ZDHC untuk air sisa ialah semakan berasingan. Sampel {d}: {v}.",
    att: "Perlu perhatian sekarang: {n}", attNone: "Tiada apa yang perlu perhatian dalam AiOT, air dan bahan kimia.", aOff: "{n} peranti terputus: {x}", aAir: "{n} zon udara melebihi had: {x}", aLeak: "Kehilangan air {p}% pada {d}: mungkin bocor", aHigh: "Penggunaan air luar biasa pada {d}: {x}", aLaw: "Air sisa melebihi had undang-undang, sampel {d}", aCal: "Perlu tentukuran: {x}", aTank: "Amaran tangki: {x}", aEco: "Tiada Eco-passport: {x}", aVen: "Pembekal belum layak sepenuhnya: {x}", aLow: "Stok rendah: {x}", ok: "Tiada masalah ditemui dalam: {x}", miss: "Tidak dapat dibaca sekarang: {x}",
    s_dev: "peranti", s_air: "udara", s_water: "penggunaan air", s_ww: "air sisa", s_probe: "penderia air", s_tank: "tangki", s_chem: "bahan kimia", sim: "Data kilang simulasi.",
    exp: "Bahan kimia tamat tempoh: {a}. Akan tamat dalam {k} hari: {b}", eOver: "tamat tempoh pada {d}", eDay: "tamat pada {d} ({n} hari lagi)", batch: "kelompok {b}", expNext: "Seterusnya",
    mrslAll: "Semua bahan kimia mematuhi ZDHC MRSL.", mrslSome: "Belum semua bahan kimia mematuhi ZDHC MRSL.", mOk: "Mematuhi", mNo: "Tidak mematuhi", mQ: "Belum disemak", lv: "tahap {n}", cert: "sijil {d}",
    smp: "Kelompok, tarikh tamat dan status MRSL ialah data contoh.", aExp: "Bahan kimia tamat tempoh: {x}", aSoon: "Bahan kimia tamat dalam {k} hari: {x}", aMrsl: "Tidak mematuhi MRSL: {x}", aMrslQ: "MRSL belum disemak: {x}",
  },
};
const t = (L, k, v = {}) => ((T[L] || T.en)[k] || T.en[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] === undefined || v[x] === null ? "—" : String(v[x])));

/* ───────────── question → skill (tried before the general CSR routes; the first match wins) ───────────── */
const WATER = "water|intake|discharg|drain|ទឹក|水|nước|tubig";
const CHEM = "chemical|eco.?passport|គីមី|化学|hóa chất|kemikal|kimia";
const PRODUCT = "chlorine|softener|\\bink\\b|adhesive|stain remover|lubricant|spot.?clean|coagulant|flocculant|anti-?scale|(?:floor|toilet) cleaner|hand soap|marking chalk|refrigerant|diesel|ក្លរ|氯片";
const both = (a, b) => new RegExp(`(?:${a})[\\s\\S]*(?:${b})|(?:${b})[\\s\\S]*(?:${a})`);
const ID = /\b(?:sim-[a-z]{2}(?:-[a-z]{1,2})?-[a-z]*\d+|sim-em-(?:gen|main|pv)|(?:aq|th|sw|em)-[a-z]{1,2}-\d+|(?:wq|wm|tk)-?\d+)\b/;
const PLACE = [["boiler", /boiler|ឡចំហាយ|锅炉|nồi hơi|dandang/], ["drinking", /drinking|ទឹកផឹក|ទឹកបរិភោគ|饮用|nước uống|inumin|minuman|air minum|water minum/], ["well", /\bwell\b|អណ្តូង|井|giếng|balon|telaga/], ["municipal", /municipal|city water|ទឹករដ្ឋ|市政|thành phố/], ["ro plant", /\bro\b|reverse osmosis/], ["aeration", /aerat|曝气/], ["equalisation", /equali[sz]/], ["outlet", /outlet|ចេញចុងក្រោយ|出水/]];
const PARAM = [["ph", /\bph\b/], ["cl", /chlorin|ក្លរ|氯|\bclo\b|klorin/], ["turb", /turbid|ភាពល្អក់|浊度|độ đục|labo ng|kekeruhan/], ["temp", /temperature|សីតុណ្ហភាព|温度|nhiệt độ|temperatura|suhu/], ["cond", /conductiv|\btds\b|电导/], ["do", /oxygen|អុកស៊ីសែន|溶解氧|\boxy\b/]];
const ROUTES = [
  ["device", ID],
  ["attention", /needs? (my |our )?attention|attention (now|today)|anything (wrong|urgent)|what('s| is) (wrong|urgent)|យកចិត្តទុកដាក់|需要(关注|注意|处理)|cần (chú ý|xử lý)|kailangan.{0,14}pansin|perlu.{0,14}perhatian/],
  ["chemZdhc", new RegExp(`mrsl|(?:${CHEM})[\\s\\S]*zdhc|zdhc[\\s\\S]*(?:${CHEM})|^(?![\\s\\S]*(?:${WATER}|effluent|sewage|limit|outlet|sample|\\blab\\b|sludge|污|sisa|kumbahan))[\\s\\S]*zdhc`)],
  ["chemExpiry", both(`${CHEM}|${PRODUCT}`, "expir|ផុតកំណត់|ហួសកំណត់|过期|到期|hết hạn|luput|tamat")],
  ["chemSds", /\bm?sds\b|safety data|安全数据表/],
  ["chemStock", /(low|out of|running out|reorder|how much|how many|remaining|left|stock)[\s\S]*(chemical|chlorine|softener|detergent|cleaner|soap|\bink\b|\boil\b|chalk|diesel|refrigerant|coagulant|flocculant|adhesive|anti-?scale|stain remover|lubricant)|(chemical|chlorine tablets?|softener|cleaner|soap|\bink\b|diesel|refrigerant|coagulant|flocculant|adhesive)[\s\S]*(\blow\b|stock|remaining|\bleft\b|running out)|low stock|(គីមី|ថ្នាំក្លរ)[\s\S]*(ស្តុក|អស់|នៅសល់)|(ស្តុក|ជិតអស់)[\s\S]*គីមី|化学[\s\S]*(库存|剩)|库存[\s\S]*化学|hóa chất[\s\S]*(tồn|sắp hết)|(paubos|stock)[\s\S]*kemikal|kemikal[\s\S]*(paubos|stock)|stok[\s\S]*kimia|kimia[\s\S]*stok/],
  ["calibration", /calibrat|ក្រិត(?!្យ)|校准|hiệu chuẩn|kalibr|tentukur/],
  ["sludge", /sludge|កករ|污泥|bùn thải|\bputik\b|enap cemar/],
  ["tanks", /\btanks?\b(?!.{0,10}(ph|temperature|oxygen))|ធុងទឹក|អាងទឹក|កម្រិតធុង|水箱|水位|水池|(bồn|bể) (nước|chứa)|mực nước|tangke|tangki/],
  ["waterWhy", new RegExp(`(?:why|reason|explain|ហេតុអ្វី|មូលហេតុ|为什么|为何|tại sao|vì sao|bakit|kenapa|mengapa)(?=[\\s\\S]*(?:${WATER}))(?=[\\s\\S]*(?:same|differ|equal|match|less|more|\\bin and out\\b|discharg|drain|lost|loss|ស្មើ|ខុសគ្នា|តិចជាង|不同|不一样|不等|少|khác|bằng|chênh|ít hơn|magkaiba|pareho|sama|beza|kurang))|(?:${WATER})[\\s\\S]*(?:not the same|don'?t match|does ?n'?t match|មិនស្មើ|ខុសគ្នា|不一样|不一致)`)],
  ["waterCompare", new RegExp(`(?=[\\s\\S]*(?:${WATER}))(?![\\s\\S]*(?:waste|sludge|សំណល់|កខ្វក់|废|污|thải|sisa))[\\s\\S]*(?:compar|versus|\\bvs\\b|than yesterday|ប្រៀបធៀប|对比|比较|相比|so sánh|so với|ikumpara|kumpara|banding)`)],
  ["waterLoss", new RegExp(`(?=[\\s\\S]*(?:${WATER}))[\\s\\S]*(?:\\blost\\b|\\bloss(?:es)?\\b|\\bleak|បាត់បង់|លេចធ្លាយ|损耗|损失|漏|thất thoát|rò rỉ|nawala|tagas|hilang|bocor)|\\bleaks?\\b|漏水|លេចធ្លាយ`)],
  ["waterMonth", new RegExp(`(?=[\\s\\S]*(?:${WATER}))(?![\\s\\S]*(?:waste|sludge|សំណល់|កខ្វក់|កករ|废|污|thải|bùn|sisa|certif|audit|inspect))[\\s\\S]*(?:\\bmonth|ខែនេះ|本月|这个月|tháng này|buwan|bulan)`)],
];
const typos = (s) => s.replace(/\bof+l+[ie]*n+e?\b/g, "offline").replace(/\bwatt?er\b|\bwter\b|\bwatr\b/g, "water").replace(/\bchem[ei]?c[ai]*l+e?(s?)\b/g, "chemical$1").replace(/\bsens[eo]rs?\b|\bcensors?\b|\bsencors?\b/g, "sensor").replace(/\bdis?con+ect(\w*)/g, "disconnect$1").replace(/\bcalib\w*/g, "calibration").replace(/\bexpier\w*|\bexpaire\w*/g, "expire");
/** [skill or null, the question with common misspellings put right] */
export function envRoute(q) {
  const s = typos(q);
  const place = PLACE.find(([, re]) => re.test(s)), par = PARAM.find(([, re]) => re.test(s));
  for (const [k, re] of ROUTES) if (re.test(s) && !(k === "tanks" && par)) return [k, s];
  if (place && par && !/limit|law|zdhc|legal|ច្បាប់/.test(s)) return ["probe", s];
  return [null, s];
}
export const ENV_KEYS = ["device", "attention", "chemZdhc", "chemExpiry", "chemSds", "chemStock", "calibration", "sludge", "tanks", "waterWhy", "waterCompare", "waterLoss", "waterMonth", "probe"];

/* ───────────── answers ───────────── */
const PICS = { hub: "gateway", water: "water-meter", probe: "water-analyser", tank: "water-tank", chem: "chemical-containers", plant: "treatment-tank", meter: "meter", monitor: "air-monitor", switch: "switch" };
const NOPIC = { transformer: "", generator: "", solar: "" }; // these types have a drawing, not a photo
const iso = (s) => { const d = new Date(`${s} 00:00:00 UTC`); return Number.isNaN(d.getTime()) ? String(s || "") : d.toISOString().slice(0, 10); };
const USE = [["cooling", "Evaporative cooling"], ["domestic", "Toilets & washrooms"], ["canteen", "Canteen"], ["boiler", "Boiler (pressing steam)"], ["cleaning", "Cleaning & garden"], ["lab", "Fabric lab (shrinkage tests)"]];

export function envSkills({ view, word, num, reading, zdhcVerdict }) {
  const list = (xs, n = 8) => xs.slice(0, n).map((x) => `• ${x}`).join("\n") + (xs.length > n ? `\n• +${xs.length - n}` : "");
  const signed = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${num(Math.abs(v), 1)}`;
  const vals = (L, xs) => xs.map((x) => word(L, x)).join(" · ");
  const readAll = async (keys) => { const vs = await Promise.all(keys.map((k) => view(k).catch(() => null))); return Object.fromEntries(keys.map((k, i) => [k, vs[i]])); };
  const pct = (r) => (r.par ? (r.in_stock / r.par) * 100 : 100);
  const stock = (L, r) => `${word(L, r.item)}: ${t(L, "of", { a: num(r.in_stock, 1), b: num(r.par), u: r.unit, p: num(pct(r)) })} · ${t(L, "used", { n: num(r.issued_month, 1), u: r.unit })}`;
  const vendors = (L, rows) => [...new Map(rows.filter((r) => r.vendor_status && r.vendor_status !== "qualified").map((r) => [r.vendor, `${r.vendor} · ${word(L, r.vendor_status)}`])).values()];
  const chemPage = { fn: "Sustainability/ESG · Chemical", path: "/esg?tab=chemical", pic: PICS.chem };
  const waterPage = { fn: "Water", path: "/water/overview", pic: PICS.water };
  const chemicals = async () => { const v = await view("chemical"); return v?.rows?.length ? { rows: v.rows, date: v.date || String(v.as_of || "").slice(0, 10), today: v.chem_today } : null; };
  // the chemicals a question names ("the softener", "chlorine"), or none
  const SKIP = /^(for|the|and|white|low|water|wash|tests?|room|boiler|machine|free|neutral|sample|fabric|marking|lab|stain|tables?|wwtp|chemicals?|stock)$/;
  const namedIn = (q, rows) => {
    if (/ក្លរ|氯/.test(q)) return rows.filter((r) => /chlorine/i.test(r.item));
    const hits = rows.map((r) => [r, r.item.toLowerCase().split(/[^a-z0-9-]+/).filter((w) => w.length > 2 && !SKIP.test(w) && new RegExp(`\\b${w.replace(/s$/, "")}`).test(q)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    return hits.filter(([, n]) => n === hits[0][1]).map(([r]) => r);
  };
  const mrslIs = (rows, i) => rows.filter((r) => r.mrsl_status === MRSL[i]);
  const waterDays = async () => ((await view("water"))?.rows || []).map((r) => ({ ...r, date: iso(r.date) }));
  const inDate = (d) => (d ? ` (${d})` : "");

  return {
    async device(L, q) {
      const v = await readAll(DEVICE_VIEWS), all = devicesOf(v);
      if (!all.length) return null;
      const asked = (q.match(ID) || [""])[0].toUpperCase(), key = asked.replace(/^SIM-/, "").replace(/^(WQ|WM|TK)-?0*(\d+)$/, (_, a, b) => `${a}-${b.padStart(2, "0")}`);
      const d = all.find((x) => x.id === asked) || all.find((x) => x.id.replace(/^SIM-/, "") === key);
      if (!d) return { text: `📡 ${t(L, "noDev", { id: asked })}`, fn: "AiOT", path: "/esg?tab=aiot" };
      const p = d.type === "probe" && probesOf(v["water-quality"]).find((s) => s.id === d.id);
      const read = p ? Object.keys(p.latest).map((k) => reading(L, k, p.latest[k])).join(" · ") : vals(L, d.last);
      const pk = TYPES[d.type][1];
      return { text: `📡 **${d.id} · ${word(L, d.name)}${d.place ? ` · ${word(L, d.place)}` : ""}**\n${word(L, TYPES[d.type][0])} · ${d.online ? "🟢" : "⚪"} ${t(L, d.online ? "devOn" : "devOff")}\n${t(L, "last")} (${d.at}): **${read}**${d.online ? "" : `\n${t(L, "offKeep")}`}${p ? `\n${t(L, "cal")}: ${p.calDue}` : ""}\n${t(L, "sim")}`, fn: d.id, path: d.to.replace(/^\/dashboard/, ""), pic: pk in NOPIC ? "" : PICS[pk] };
    },
    async probe(L, q) {
      const ps = probesOf(await view("water-quality"));
      if (!ps.length) return null;
      const place = PLACE.find(([, re]) => re.test(q))[0], par = PARAM.find(([, re]) => re.test(q))[0];
      const hit = ps.filter((s) => s.name.toLowerCase().includes(place) && typeof s.latest[par] === "number");
      const page = { fn: "Water quality sensors", path: "/water/quality", pic: PICS.probe };
      if (!hit.length) return { text: `💧 ${t(L, "noProbe")}\n${list(ps.map((s) => `${word(L, s.name)}: ${Object.keys(s.latest).map((k) => reading(L, k, s.latest[k])).join(", ")}`), 10)}`, ...page };
      return { text: `💧 ${hit.map((s) => `**${word(L, s.name)}: ${reading(L, par, s.latest[par])}**`).join("\n")}\n${t(L, "last")}: ${hit[0].day}\n${hit.map((s) => `• ${s.id} · ${t(L, s.online ? "devOn" : "devOff")}`).join("\n")}\n${t(L, "sim")}`, ...page };
    },
    async calibration(L) {
      const ps = probesOf(await view("water-quality")).sort((a, b) => a.calDue.localeCompare(b.calDue));
      if (!ps.length) return null;
      const late = ps.filter((s) => s.calLate), soon = ps.filter((s) => s.calSoon), line = (s) => `${s.id} · ${word(L, s.name)} · ${s.calDue}`;
      return { text: `🎯 **${t(L, "calDue", { n: soon.length })}** (${ps[0].day})\n${soon.length ? `${list(soon.map(line))}\n` : ""}${t(L, "calLate", { n: late.length })}${late.length ? `\n${list(late.map(line))}` : ""}\n\n${t(L, "calNext")}:\n${list(ps.filter((s) => !s.calLate && !s.calSoon).slice(0, 3).map(line))}\n${t(L, "sim")}`, fn: "Water quality sensors", path: "/water/quality", pic: PICS.probe };
    },
    async sludge(L) {
      const s = sludgeOf(await view("waste-daily"));
      return s ? { text: `♻️ **${t(L, "sludge", { k: num(s.total) })}**\n${t(L, "sludgeLast", { d: s.last.date, n: num(s.last.kg) })}\n${t(L, "sim")}`, fn: "Wastewater", path: "/water/wastewater", pic: PICS.plant } : null;
    },
    async tanks(L, q) {
      const v = await view("water-tanks");
      if (!v?.rows?.length) return null;
      const want = [["fire", /fire|ភ្លើង|消防|cháy|sunog|bomba|kebakaran/], ["treated", /treated|\bro\b|净水/], ["raw", /\braw\b|原水/], ["equal", /equali|waste|កខ្វក់|废水/]].find(([, re]) => re.test(q));
      const rows = want ? v.rows.filter((r) => r.name.toLowerCase().includes(want[0])) : v.rows, bad = v.rows.filter((r) => r.status !== "normal");
      return { text: `🛢️ **${t(L, "tank")}${inDate(v.date)}**\n${list((rows.length ? rows : v.rows).map((r) => `${r.status !== "normal" ? "🔴 " : ""}${word(L, r.name)}: **${num(r.level_pct)}%** · ${num(r.volume_m3, 1)} / ${num(r.capacity_m3)} m³`))}\n${t(L, "tankLow", { n: bad.length })}\n${t(L, "sim")}`, ...waterPage, pic: PICS.tank };
    },
    async waterWhy(L) {
      const m = await view("water-meters"), b = balanceOf(m), r = m?.reconciliation;
      if (!b || !r) return null;
      return { text: `💧 **${t(L, "why")}${inDate(b.date)}**\n${list([t(L, "why1", { i: num(r.in_m3, 1), u: num(r.out_m3, 1), l: num(r.loss_m3, 1), p: num(r.loss_pct, 1) }), t(L, "why2", { d: num(b.drained, 1) }), t(L, "why3", { d: num(b.drained, 1), o: num(b.discharge, 1), r: num(b.rest, 1) })])}\n${t(L, "sim")}`, fn: "Wastewater", path: "/water/wastewater", pic: PICS.plant };
    },
    async waterMonth(L) {
      const v = await view("water"), rows = await waterDays();
      if (!rows.length) return null;
      const sum = (k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0), s = (re) => (v.summary.find((x) => re.test(x.label)) || {}).value, total = s(/Intake to date/) ?? sum("intake");
      return { text: `💧 **${t(L, "month", { a: rows[rows.length - 1].date, b: rows[0].date, n: num(total) })}**\n${list([t(L, "avg", { n: num(sum("intake") / rows.length, 1), d: rows.length }), t(L, "src", { w: num(sum("well")), m: num(sum("municipal")) }), t(L, "worker", { n: num(s(/Per worker/)) }), t(L, "cost", { n: num(s(/cost/i)) })])}\n${t(L, "sim")}`, ...waterPage };
    },
    async waterCompare(L) {
      const rows = await waterDays(), [a, b] = rows;
      if (!a || !b) return null;
      const ch = USE.map(([k, name]) => ({ name, d: a[k] - b[k], a: a[k], b: b[k] })).filter((x) => Math.abs(x.d) >= 0.05).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 3);
      return { text: `💧 **${t(L, "cmp", { a: a.date, x: num(a.intake, 1), b: b.date, y: num(b.intake, 1), z: `${signed(a.intake - b.intake)} m³, ${signed(((a.intake - b.intake) / b.intake) * 100)}%` })}**\n${t(L, "noToday")}\n\n${t(L, "top")}:\n${list(ch.map((x) => `${word(L, x.name)}: ${num(x.b, 1)} → ${num(x.a, 1)} m³ (${signed(x.d)})`))}\n${t(L, "mAvg", { n: num(rows.reduce((s, r) => s + r.intake, 0) / rows.length, 1) })}\n${t(L, "sim")}`, ...waterPage };
    },
    async waterLoss(L) {
      const m = await view("water-meters"), r = m?.reconciliation, rows = await waterDays();
      if (!r) return null;
      const prev = rows[1], top = [...rows].sort((a, b) => b.loss_pct - a.loss_pct)[0];
      return { text: `💧 **${t(L, "loss", { d: m.date, l: num(r.loss_m3, 1), p: num(r.loss_pct, 1) })}**\n${t(L, r.loss_pct > LEAK_PCT ? "lossBad" : "lossOk", { k: LEAK_PCT })}${prev ? `\n${t(L, "lossPrev", { p: num(prev.loss_pct, 1), m: num(top.loss_pct, 1), md: top.date })}` : ""}\n${t(L, "sim")}`, ...waterPage };
    },
    async chemExpiry(L, q) {
      const c = await chemicals(); if (!c) return null;
      const line = (r) => `${{ expired: "🔴 ", soon: "🟠 " }[expiryState(r)] || ""}${word(L, r.item)}: ${t(L, r.days_to_expiry < 0 ? "eOver" : "eDay", { d: r.expiry_date, n: r.days_to_expiry })} · ${t(L, "batch", { b: r.batch_no })}`;
      const rows = c.rows.filter((r) => expiryState(r)).sort((a, b) => a.days_to_expiry - b.days_to_expiry), one = namedIn(q, rows);
      if (!rows.length) return null;
      if (one.length) return { text: `🧪 **${one.slice(0, 4).map(line).join("\n")}**\n${t(L, "smp")}`.replace(/\n(?=[\s\S]*\*\*)/g, "**\n**"), ...chemPage };
      const over = rows.filter((r) => expiryState(r) === "expired"), soon = rows.filter((r) => expiryState(r) === "soon"), next = rows.filter((r) => expiryState(r) === "ok").slice(0, 3);
      return { text: `🧪 **${t(L, "exp", { a: over.length, b: soon.length, k: SOON_DAYS })}**${inDate(c.today)}\n${over.length + soon.length ? `${list([...over, ...soon].map(line), 12)}\n` : ""}\n${t(L, "expNext")}:\n${list(next.map(line))}\n${t(L, "smp")}`, ...chemPage };
    },
    async chemStock(L, q) {
      const c = await chemicals(); if (!c) return null;
      const best = namedIn(q, c.rows);
      if (best.length) return { text: `🧪 **${t(L, "item")}${inDate(c.date)}**\n${list(best.map((r) => stock(L, r)), 6)}\n${t(L, "sim")}`, ...chemPage };
      const low = c.rows.filter((r) => pct(r) < 30), next = [...c.rows].sort((a, b) => pct(a) - pct(b)).slice(0, 3);
      return { text: `🧪 **${t(L, "low", { n: low.length })}**${inDate(c.date)}\n${low.length ? `${list(low.map((r) => stock(L, r)))}\n` : ""}\n${t(L, "lowest")}:\n${list(next.map((r) => stock(L, r)))}\n${t(L, "sim")}`, ...chemPage };
    },
    async chemSds(L) {
      const c = await chemicals(); if (!c) return null;
      const no = c.rows.filter((r) => r.sds !== "on file").map((r) => word(L, r.item)), old = vendors(L, c.rows).filter((x) => /sds/i.test(x));
      return { text: `🧪 **${t(L, "sds", { a: c.rows.length - no.length, n: c.rows.length })}**${inDate(c.date)}\n${list([...no.map((x) => `${t(L, "sdsMiss")}: ${x}`), ...old.map((x) => `${t(L, "sdsOld")}: ${x}`)])}\n${t(L, "sim")}`, ...chemPage };
    },
    async chemZdhc(L, q) {
      const c = await chemicals(); if (!c || !c.rows.some((r) => r.mrsl_status)) return null;
      const [ok, no, open] = [0, 1, 2].map((i) => mrslIs(c.rows, i)), one = namedIn(q, c.rows);
      const say = (r) => `${word(L, r.item)}: ${r.mrsl_status === MRSL[0] ? `🟢 ${t(L, "mOk")}, ${t(L, "lv", { n: r.mrsl_level })} · ${t(L, "cert", { d: r.mrsl_cert_date })}` : r.mrsl_status === MRSL[1] ? `🔴 ${t(L, "mNo")}` : `🟠 ${t(L, "mQ")}`}`;
      if (one.length) return { text: `🧪 **MRSL**${inDate(c.date)}\n${list(one.map(say), 6)}\n${t(L, "smp")}`, ...chemPage };
      const need = c.rows.filter((r) => /^(yes|no)$/.test(r.eco_passport)), miss = need.filter((r) => r.eco_passport === "no"), s = samplesOf(await view("water"))[0];
      const levels = [3, 2, 1].map((n) => [n, ok.filter((r) => r.mrsl_level === n).length]).filter(([, n]) => n).map(([l, n]) => `${t(L, "lv", { n: l })}: ${n}`).join(", "), all = (xs) => xs.map((r) => word(L, r.item)).join(", ");
      return { text: `🧪 **${t(L, no.length || open.length ? "mrslSome" : "mrslAll")}**${inDate(c.date)}\n${list([
        `🟢 ${t(L, "mOk")}: ${ok.length} / ${c.rows.length} (${levels})`, `🔴 ${t(L, "mNo")}: ${no.length}${no.length ? ` · ${all(no)}` : ""}`, `🟠 ${t(L, "mQ")}: ${open.length}${open.length ? ` · ${all(open)}` : ""}`,
        t(L, "eco", { y: need.length - miss.length, n: need.length }), ...(miss.length ? [`${t(L, "ecoMiss")}: ${all(miss)}`] : []), ...(s ? [t(L, "zww", { d: s.date, v: zdhcVerdict(L, s) })] : [])])}\n${t(L, "smp")}`, ...chemPage };
    },
    async attention(L) {
      const v = await readAll([...DEVICE_VIEWS, "water", "chemical"]), red = [], amber = [], fine = [], gone = [];
      const check = (key, seen, hits) => { if (!seen) gone.push(t(L, key)); else if (!hits.filter(Boolean).length) fine.push(t(L, key)); hits.filter(Boolean).forEach(([hot, k, x]) => (hot ? red : amber).push(t(L, k, x))); };
      const names = (xs, n = 3) => xs.slice(0, n).join(", ") + (xs.length > n ? ` +${xs.length - n}` : "");
      const off = devicesOf(v).filter((d) => !d.online), missing = DEVICE_VIEWS.some((k) => !v[k]);
      check("s_dev", !missing || off.length > 0, [off.length && [true, "aOff", { n: off.length, x: names(off.map((d) => `${d.id} (${d.at})`), 4) }]]);
      const zones = [...new Set((v["air-sensors"]?.rows || []).filter((r) => r.over).map((r) => { const [a, b] = r.zone.split(" — "); return b ? `${word(L, b)} (${word(L, a)})` : word(L, a); }))];
      check("s_air", v["air-sensors"], [zones.length && [true, "aAir", { n: zones.length, x: names(zones) }]]);
      const u = unusual(v.water);
      check("s_water", v.water, [u?.leak && [true, "aLeak", { p: num(u.loss, 1), d: u.date }], u?.high.length && [false, "aHigh", { d: u.date, x: u.high.map((x) => `${word(L, x.name)} +${Math.round(x.pct)}%`).join(", ") }]]);
      const s = samplesOf(v.water)[0];
      check("s_ww", s, [s?.kh.length && [true, "aLaw", { d: s.date }]]);
      const cal = probesOf(v["water-quality"]).filter((p) => p.calLate || p.calSoon);
      check("s_probe", v["water-quality"], [cal.length && [cal.some((p) => p.calLate), "aCal", { x: names(cal.map((p) => `${p.id} (${p.calDue})`)) }]]);
      const tk = (v["water-tanks"]?.rows || []).filter((r) => r.status !== "normal");
      check("s_tank", v["water-tanks"], [tk.length && [true, "aTank", { x: names(tk.map((r) => `${word(L, r.name)} ${num(r.level_pct)}%`)) }]]);
      const ch = v.chemical?.rows || [], eco = ch.filter((r) => r.eco_passport === "no"), low = ch.filter((r) => pct(r) < 30), ven = [...new Set(ch.filter((r) => r.vendor_status && r.vendor_status !== "qualified").map((r) => r.vendor))];
      const chem = (xs, d) => names(xs.map((r) => `${word(L, r.item)}${d ? ` (${r.expiry_date})` : ""}`)), over = ch.filter((r) => expiryState(r) === "expired"), soon = ch.filter((r) => expiryState(r) === "soon").sort((a, b) => a.days_to_expiry - b.days_to_expiry), bad = mrslIs(ch, 1), open = mrslIs(ch, 2);
      check("s_chem", v.chemical, [over.length && [true, "aExp", { x: chem(over, true) }], soon.length && [false, "aSoon", { k: SOON_DAYS, x: chem(soon, true) }], bad.length && [false, "aMrsl", { x: chem(bad) }], open.length && [false, "aMrslQ", { x: chem(open) }], eco.length && [false, "aEco", { x: names(eco.map((r) => word(L, r.item))) }], low.length && [true, "aLow", { x: names(low.map((r) => word(L, r.item))) }], ven.length && [false, "aVen", { x: names(ven) }]]);
      const all = [...red.map((x) => `🔴 ${x}`), ...amber.map((x) => `🟠 ${x}`)];
      if (!all.length && gone.length) return null;
      return { text: `🚨 **${all.length ? t(L, "att", { n: all.length }) : t(L, "attNone")}**${inDate(v["water-quality"]?.date)}\n${list(all, 14)}${fine.length ? `\n✅ ${t(L, "ok", { x: fine.join(", ") })}` : ""}${gone.length ? `\n${t(L, "miss", { x: gone.join(", ") })}` : ""}\n${t(L, "sim")}`, fn: "Sustainability/ESG", path: "/esg" };
    },
  };
}
