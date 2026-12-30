// YTM demo — language: the site's language flags (EN / ខ្មែរ / 中文 / VI / TL / MS) switch every YTM word: nav,
// tiles, buttons, table headers, statuses, forms, modals and the layout pop-up. Same method as the YQMS screens:
// the rendered English text is swapped in place and remembered, so switching back restores it. Machine codes,
// names and numbers are never touched. One line per phrase: English|ខ្មែរ|中文|Tiếng Việt|Tagalog|Bahasa Melayu
import { useEffect, useRef } from "react";
import { SUBTYPES, TYPES, BUILDINGS } from "./ytmSeed";
import { STOCK_RAW, STOCK_PATTERNS } from "./ytmStockI18n";
import { SHOP_RAW, SHOP_PATTERNS } from "./ytmShopI18n";

const RAW = `
New machine request for new style|សំណើម៉ាស៊ីនថ្មីសម្រាប់ម៉ូដថ្មី|新款式新设备申请|Yêu cầu máy mới cho mã hàng mới|Bagong kahilingan ng makina para sa bagong estilo|Permintaan mesin baharu untuk gaya baharu
YAI suggestion|ការណែនាំពី YAI|YAI 建议|Gợi ý YAI|Mungkahi ng YAI|Cadangan YAI
· machines requested vs warehouse, not in use and changeovers|· ម៉ាស៊ីនដែលបានស្នើ ធៀបនឹងឃ្លាំង ម៉ាស៊ីនមិនប្រើ និងការប្តូរម៉ូដ|· 申请设备 对比 仓库、闲置及换款|· máy yêu cầu so với kho, máy không dùng và chuyển mã|· hiniling na makina kumpara sa bodega, hindi gamit at palit-estilo|· mesin diminta berbanding gudang, tidak digunakan dan pertukaran gaya
Create PR (buy)|បង្កើត PR (ទិញ)|创建请购单（购买）|Tạo PR (mua)|Gumawa ng PR (bili)|Cipta PR (beli)
Rent request|សំណើជួល|租赁申请|Yêu cầu thuê|Kahilingan sa pag-upa|Permintaan sewa
New machine requests · by style|សំណើម៉ាស៊ីនថ្មី · តាមម៉ូដ|新设备申请 · 按款式|Yêu cầu máy mới · theo mã hàng|Mga bagong kahilingan ng makina · ayon sa estilo|Permintaan mesin baharu · ikut gaya
New machine requests|សំណើម៉ាស៊ីនថ្មី|新设备申请|Yêu cầu máy mới|Mga bagong kahilingan ng makina|Permintaan mesin baharu
Mechanic assigned|បានចាត់ជាង|已派机修|Đã giao thợ|May nakatalagang mekaniko|Mekanik ditugaskan
Moving|កំពុងផ្លាស់ទី|搬移中|Đang chuyển|Inililipat|Sedang dipindah
Done today|រួចថ្ងៃនេះ|今日完成|Xong hôm nay|Tapos ngayon|Selesai hari ini
Needed date|ថ្ងៃត្រូវការ|需求日期|Ngày cần|Petsang kailangan|Tarikh diperlukan
January|មករា|1月|Tháng 1|Enero|Januari
February|កុម្ភៈ|2月|Tháng 2|Pebrero|Februari
March|មីនា|3月|Tháng 3|Marso|Mac
April|មេសា|4月|Tháng 4|Abril|April
May|ឧសភា|5月|Tháng 5|Mayo|Mei
June|មិថុនា|6月|Tháng 6|Hunyo|Jun
July|កក្កដា|7月|Tháng 7|Hulyo|Julai
August|សីហា|8月|Tháng 8|Agosto|Ogos
September|កញ្ញា|9月|Tháng 9|Setyembre|September
October|តុលា|10月|Tháng 10|Oktubre|Oktober
November|វិច្ឆិកា|11月|Tháng 11|Nobyembre|November
December|ធ្នូ|12月|Tháng 12|Disyembre|Disember
Calendar|ប្រតិទិន|日历|Lịch|Kalendaryo|Kalendar
Monthly overview of scheduled preventive maintenance tasks|ទិដ្ឋភាពប្រចាំខែនៃការថែទាំបង្ការតាមកាលវិភាគ|每月预防保养任务总览|Tổng quan hằng tháng các công việc bảo trì phòng ngừa|Buwanang tanaw ng naka-iskedyul na preventive maintenance|Gambaran bulanan tugas penyelenggaraan pencegahan
Filters|តម្រង|筛选|Bộ lọc|Mga filter|Penapis
All machine types|ប្រភេទម៉ាស៊ីនទាំងអស់|全部设备类型|Tất cả loại máy|Lahat ng uri ng makina|Semua jenis mesin
All statuses|ស្ថានភាពទាំងអស់|全部状态|Tất cả trạng thái|Lahat ng status|Semua status
Sun|អា|日|CN|Lin|Ahd
Mon|ច|一|T2|Lun|Isn
Tue|អ|二|T3|Mar|Sel
Wed|ពុ|三|T4|Miy|Rab
Thu|ព្រ|四|T5|Huw|Kha
Fri|សុ|五|T6|Biy|Jum
Sat|ស|六|T7|Sab|Sab
TODAY|ថ្ងៃនេះ|今天|HÔM NAY|NGAYON|HARI INI
Late — not done|យឺត — មិនទាន់ធ្វើ|逾期 — 未完成|Trễ — chưa làm|Huli — hindi pa tapos|Lewat — belum siap
Selected schedule|កាលវិភាគដែលបានជ្រើស|所选日程|Lịch đã chọn|Napiling iskedyul|Jadual dipilih
Type / subtype|ប្រភេទ / ប្រភេទរង|类型 / 子类型|Loại / loại phụ|Uri / subtype|Jenis / subjenis
No maintenance scheduled for this day.|គ្មានការថែទាំនៅថ្ងៃនេះទេ។|当天没有保养安排。|Không có bảo trì trong ngày này.|Walang maintenance sa araw na ito.|Tiada penyelenggaraan pada hari ini.
Line board (live)|ក្តារខ្សែដេរ (ផ្ទាល់)|产线看板（实时）|Bảng chuyền (trực tiếp)|Line board (live)|Papan barisan (langsung)
Running|កំពុងដំណើរការ|运行中|Đang chạy|Tumatakbo|Berjalan
Under repair|កំពុងជួសជុល|维修中|Đang sửa|Inaayos|Sedang dibaiki
Not in use|មិនប្រើ|未使用|Không sử dụng|Hindi ginagamit|Tidak digunakan
Prepare to warehouse (new style)|រៀបចំចូលឃ្លាំង (ម៉ូដថ្មី)|准备入仓（换新款）|Chuẩn bị về kho (mã mới)|Ihahanda sa bodega (bagong style)|Sedia ke gudang (gaya baharu)
Prepare to warehouse|រៀបចំចូលឃ្លាំង|准备入仓|Chuẩn bị về kho|Ihahanda sa bodega|Sedia ke gudang
Incoming for new style|ចូលខ្សែសម្រាប់ម៉ូដថ្មី|新款进线|Vào chuyền cho mã mới|Papasok para sa bagong style|Masuk untuk gaya baharu
Empty|ទំនេរ|空|Trống|Bakante|Kosong
Building A|អគារ A|A 栋|Tòa A|Gusali A|Bangunan A
Building B|អគារ B|B 栋|Tòa B|Gusali B|Bangunan B
Building C|អគារ C|C 栋|Tòa C|Gusali C|Bangunan C
Building D|អគារ D|D 栋|Tòa D|Gusali D|Bangunan D
Building A · B · C|អគារ A · B · C|A · B · C 栋|Tòa A · B · C|Gusali A · B · C|Bangunan A · B · C
All Lines|ក្រុមដេរទាំងអស់|全部产线|Tất cả chuyền|Lahat ng linya|Semua barisan
Machine Running|ម៉ាស៊ីនកំពុងដំណើរការ|机器运行中|Máy đang chạy|Tumatakbong makina|Mesin berjalan
Repair Demo|សាកល្បងជួសជុល|维修演示|Demo sửa chữa|Demo ng pag-aayos|Demo pembaikan
Show on the live layout|បង្ហាញលើប្លង់ផ្ទាល់|在实时布局上显示|Xem trên sơ đồ trực tiếp|Ipakita sa live layout|Tunjuk pada susun atur langsung
Cutting & finishing|កាត់ និងបញ្ចប់|裁剪与后整|Cắt & hoàn thiện|Cutting at finishing|Potong & kemasan
Style changeover|ប្តូរម៉ូដ|换款|Chuyển mã hàng|Pagpalit ng style|Pertukaran gaya
Full screen|ពេញអេក្រង់|全屏|Toàn màn hình|Full screen|Skrin penuh
Exit full screen|ចេញពីពេញអេក្រង់|退出全屏|Thoát toàn màn hình|Lumabas sa full screen|Keluar skrin penuh
Auto-refresh 30 s · tap a machine|ធ្វើបច្ចុប្បន្នភាពរៀងរាល់ ៣០ វិនាទី · ចុចលើម៉ាស៊ីន|每 30 秒刷新 · 点击设备|Tự làm mới 30 giây · chạm vào máy|Auto-refresh 30 s · pindutin ang makina|Segar semula 30 s · ketik mesin
Complete changeover|បញ្ចប់ការប្តូរម៉ូដ|完成换款|Hoàn tất chuyển mã|Tapusin ang pagpalit|Selesaikan pertukaran
Report repair|រាយការណ៍ជួសជុល|报修|Báo sửa|Mag-ulat ng sira|Lapor baiki
Pick the problem|ជ្រើសបញ្ហា|选择问题|Chọn sự cố|Pumili ng problema|Pilih masalah
Mark not in use|សម្គាល់មិនប្រើ|标记未使用|Đánh dấu không dùng|Markahang hindi ginagamit|Tanda tidak digunakan
Back to running|ត្រឡប់ទៅដំណើរការ|恢复运行|Chạy lại|Ibalik sa pagtakbo|Kembali berjalan
Move|ផ្លាស់ទី|搬移|Di chuyển|Ilipat|Pindah
First bin with room|ធុងដំបូងដែលនៅទំនេរ|第一个有空位的货位|Ô đầu tiên còn chỗ|Unang bin na may puwang|Tong pertama yang ada ruang
Serial|លេខស៊េរី|序列号|Số sê-ri|Serial|Siri
Broken machines now|ម៉ាស៊ីនខូចឥឡូវនេះ|当前故障设备|Máy đang hỏng|Sirang makina ngayon|Mesin rosak sekarang
PM due today / late|PM ដល់ពេលថ្ងៃនេះ / យឺត|今日到期/逾期保养|PM đến hạn hôm nay / trễ|PM due ngayon / huli|PM tiba hari ini / lewat
Low stock — parts & needles|ស្តុកទាប — គ្រឿងបន្លាស់ និងម្ជុល|低库存 — 备件与针|Tồn thấp — phụ tùng & kim|Mababang stock — piyesa at karayom|Stok rendah — alat ganti & jarum
Open requests & PRs|សំណើ និង PR បើក|未结申请与采购申请|Yêu cầu & PR đang mở|Bukas na kahilingan at PR|Permintaan & PR terbuka
No machine is down.|គ្មានម៉ាស៊ីនខូចទេ។|没有故障设备。|Không có máy hỏng.|Walang sirang makina.|Tiada mesin rosak.
No PM due today.|គ្មាន PM ដល់ពេលថ្ងៃនេះទេ។|今日无到期保养。|Hôm nay không có PM.|Walang PM ngayon.|Tiada PM hari ini.
All stock above minimum.|ស្តុកទាំងអស់លើសអប្បបរមា។|库存均高于最低。|Tồn kho đều trên mức tối thiểu.|Lahat ng stock ay sapat.|Semua stok atas minimum.
Nothing open.|គ្មានអ្វីបើកទេ។|无未结事项。|Không có mục mở.|Walang bukas.|Tiada yang terbuka.
Machine Management|ការគ្រប់គ្រងម៉ាស៊ីន|设备管理|Quản lý máy|Pamamahala ng makina|Pengurusan mesin
Machine layout|ប្លង់ម៉ាស៊ីន|设备布局|Sơ đồ máy|Layout ng makina|Susun atur mesin
Machine request|សំណើម៉ាស៊ីន|设备申请|Yêu cầu máy|Kahilingan ng makina|Permintaan mesin
Machine requests|សំណើម៉ាស៊ីន|设备申请|Yêu cầu máy|Mga kahilingan ng makina|Permintaan mesin
Repair Machine|ជួសជុលម៉ាស៊ីន|设备维修|Sửa máy|Pag-aayos ng makina|Baiki mesin
Routine Maintenance|ថែទាំប្រចាំ|例行保养|Bảo trì định kỳ|Regular na maintenance|Penyelenggaraan rutin
Needle Control|ការគ្រប់គ្រងម្ជុល|针控管理|Kiểm soát kim|Kontrol ng karayom|Kawalan jarum
Spare Parts|គ្រឿងបន្លាស់|备件|Phụ tùng|Mga piyesa|Alat ganti
Spare part|គ្រឿងបន្លាស់|备件|Phụ tùng|Piyesa|Alat ganti
Purchase|ការទិញ|采购|Mua hàng|Pagbili|Pembelian
System Admin|រដ្ឋបាលប្រព័ន្ធ|系统管理|Quản trị hệ thống|System Admin|Pentadbir sistem
Needle Control & Spare Parts|ម្ជុល និងគ្រឿងបន្លាស់|针控与备件|Kim & phụ tùng|Karayom at piyesa|Jarum & alat ganti
Down now|ខូចឥឡូវនេះ|当前故障|Đang hỏng|Sira ngayon|Rosak sekarang
PM due / late|PM ដល់ពេល / យឺត|保养到期/逾期|PM đến hạn / trễ|PM due / huli|PM tiba / lewat
Needle alerts|ការជូនដំណឹងម្ជុល|针控警报|Cảnh báo kim|Alerto sa karayom|Amaran jarum
Low spare parts|គ្រឿងបន្លាស់ទាប|备件不足|Phụ tùng thấp|Kulang na piyesa|Alat ganti rendah
Open PRs|សំណើទិញបើក|未结采购申请|PR đang mở|Bukas na PR|PR terbuka
New request|សំណើថ្មី|新申请|Yêu cầu mới|Bagong kahilingan|Permintaan baharu
Requested|បានស្នើ|已申请|Đã yêu cầu|Hiniling|Diminta
Mechanic Assigned|បានចាត់ជាង|已派机修|Đã giao thợ|May nakatalagang mekaniko|Mekanik ditugaskan
Moved|បានផ្លាស់ទី|已搬移|Đã chuyển|Nailipat|Dipindah
Done|រួចរាល់|完成|Xong|Tapos|Selesai
Open|បើក|未结|Đang mở|Bukas|Terbuka
Request No|លេខសំណើ|申请号|Số yêu cầu|Numero ng kahilingan|No. permintaan
Machine type|ប្រភេទម៉ាស៊ីន|设备类型|Loại máy|Uri ng makina|Jenis mesin
Assign mechanic|ចាត់ជាង|指派机修|Giao thợ|Magtalaga ng mekaniko|Tugaskan mekanik
Machine moved|ម៉ាស៊ីនបានផ្លាស់ទី|设备已搬移|Đã chuyển máy|Nailipat ang makina|Mesin dipindah
Confirm done|បញ្ជាក់រួចរាល់|确认完成|Xác nhận xong|Kumpirmahing tapos|Sahkan selesai
Send to|ផ្ញើទៅ|送往|Gửi đến|Ipadala sa|Hantar ke
Send request|ផ្ញើសំណើ|提交申请|Gửi yêu cầu|Ipadala ang kahilingan|Hantar permintaan
New machine request|សំណើម៉ាស៊ីនថ្មី|新设备申请|Yêu cầu máy mới|Bagong kahilingan ng makina|Permintaan mesin baharu
Station|ស្ថានីយ|工位|Vị trí|Istasyon|Stesen
Pick station|ជ្រើសស្ថានីយ|选择工位|Chọn vị trí|Pumili ng istasyon|Pilih stesen
Issue / exchange needle|ចេញ / ប្តូរម្ជុល|发针 / 换针|Cấp / đổi kim|Mag-isyu / magpalit ng karayom|Keluar / tukar jarum
Issued today|ចេញថ្ងៃនេះ|今日发放|Cấp hôm nay|Naisyu ngayon|Dikeluarkan hari ini
Broken today|បាក់ថ្ងៃនេះ|今日断针|Gãy hôm nay|Nabali ngayon|Patah hari ini
Quarantine (piece missing)|ដាក់ដាច់ដោយឡែក (បាត់បំណែក)|隔离（缺断针）|Cách ly (thiếu mảnh)|Quarantine (may nawawalang piraso)|Kuarantin (serpihan hilang)
Needle types below minimum|ប្រភេទម្ជុលក្រោមកម្រិតអប្បបរមា|低于最低库存的针型|Loại kim dưới mức tối thiểu|Uri ng karayom na kulang|Jenis jarum bawah minimum
Issue & exchange register|បញ្ជីចេញ និងប្តូរ|发针换针登记|Sổ cấp & đổi kim|Rehistro ng isyu at palit|Daftar keluar & tukar
Broken needles|ម្ជុលបាក់|断针记录|Kim gãy|Mga baling karayom|Jarum patah
Stock & daily reconciliation|ស្តុក និងផ្ទៀងផ្ទាត់ប្រចាំថ្ងៃ|库存与每日核对|Tồn kho & đối chiếu hằng ngày|Stock at araw-araw na pagtutugma|Stok & penyesuaian harian
Time|ពេលវេលា|时间|Thời gian|Oras|Masa
Line / station|ខ្សែ / ស្ថានីយ|生产线 / 工位|Chuyền / vị trí|Linya / istasyon|Barisan / stesen
Operator|កម្មករ|操作工|Công nhân|Operator|Operator
Needle|ម្ជុល|针|Kim|Karayom|Jarum
Old needle returned|ម្ជុលចាស់ប្រគល់មកវិញ|旧针交回|Kim cũ trả lại|Ibinalik na lumang karayom|Jarum lama dipulangkan
Needle controller|អ្នកគ្រប់គ្រងម្ជុល|针控员|Người quản lý kim|Needle controller|Pengawal jarum
Release|ដោះលែង|放行|Giải phóng|I-release|Lepaskan
All pieces found?|រកឃើញគ្រប់បំណែក?|断针是否齐全？|Tìm đủ mảnh?|Kumpleto ang piraso?|Semua serpihan dijumpai?
QC|QC|QC|QC|QC|QC
Used for|ប្រើសម្រាប់|用途|Dùng cho|Gamit para sa|Digunakan untuk
Opening|ដើមគ្រា|期初|Đầu kỳ|Simula|Pembukaan
Old returned|ចាស់ប្រគល់មកវិញ|旧针交回|Cũ trả lại|Naibalik na luma|Lama dipulangkan
Closing stock|ស្តុកចុងគ្រា|期末库存|Tồn cuối|Natitirang stock|Stok penutup
Min|អប្បបរមា|最低|Tối thiểu|Min|Min
Max|អតិបរមា|最高|Tối đa|Max|Maks
Stock|ស្តុក|库存|Tồn kho|Stock|Stok
Reconciled|បានផ្ទៀងផ្ទាត់|已核对|Đã đối chiếu|Natugma|Disesuaikan
Part|គ្រឿង|零件|Phụ tùng|Piyesa|Alat
Fits|សម្រាប់ម៉ាស៊ីន|适用|Dùng cho máy|Para sa|Sesuai untuk
On hand|មានក្នុងដៃ|现有|Hiện có|Hawak|Ada
Unit|ឯកតា|单位|Đơn vị|Yunit|Unit
Unit price|តម្លៃឯកតា|单价|Đơn giá|Presyo bawat isa|Harga seunit
Part types|ប្រភេទគ្រឿង|零件种类|Loại phụ tùng|Uri ng piyesa|Jenis alat
Below minimum|ក្រោមអប្បបរមា|低于最低|Dưới tối thiểu|Kulang sa minimum|Bawah minimum
Stock value|តម្លៃស្តុក|库存金额|Giá trị tồn|Halaga ng stock|Nilai stok
Inventory|សារពើភ័ណ្ឌ|库存清单|Tồn kho|Imbentaryo|Inventori
Low-stock alerts|ការជូនដំណឹងស្តុកទាប|低库存警报|Cảnh báo tồn thấp|Alerto sa mababang stock|Amaran stok rendah
Issued to repairs|ចេញទៅការជួសជុល|已发给维修|Đã cấp cho sửa chữa|Naisyu sa pag-aayos|Dikeluarkan untuk baiki
Qty|ចំនួន|数量|SL|Dami|Kuantiti
Issue|ចេញ|发放|Cấp|Isyu|Keluarkan
Issue to repair|ចេញទៅជួសជុល|发给维修|Cấp cho sửa chữa|Isyu sa pag-aayos|Keluarkan untuk baiki
Issue spare part to a repair|ចេញគ្រឿងបន្លាស់ទៅការជួសជុល|备件发给维修单|Cấp phụ tùng cho phiếu sửa|Isyu ng piyesa sa pag-aayos|Keluarkan alat ganti untuk baiki
Pick ticket|ជ្រើសសំបុត្រ|选择维修单|Chọn phiếu|Pumili ng tiket|Pilih tiket
PR No|លេខ PR|采购申请号|Số PR|Numero ng PR|No. PR
Kind|ប្រភេទ|类别|Loại|Uri|Jenis
PO No|លេខ PO|采购单号|Số PO|Numero ng PO|No. PO
Raised by|ស្នើដោយ|申请人|Người lập|Ginawa ni|Dibuat oleh
PR Raised|បានស្នើ PR|已提采购申请|Đã lập PR|Naisumite ang PR|PR dibuat
PO Issued|បានចេញ PO|已下采购单|Đã phát PO|Naisyu ang PO|PO dikeluarkan
Received|បានទទួល|已收货|Đã nhận|Natanggap|Diterima
Issue PO|ចេញ PO|下采购单|Phát PO|Mag-isyu ng PO|Keluarkan PO
Receive goods|ទទួលទំនិញ|收货|Nhận hàng|Tanggapin ang produkto|Terima barang
New PR|PR ថ្មី|新采购申请|PR mới|Bagong PR|PR baharu
New purchase request|សំណើទិញថ្មី|新采购申请|Yêu cầu mua mới|Bagong kahilingan sa pagbili|Permintaan pembelian baharu
Raise PR|ស្នើ PR|提交采购申请|Lập PR|Gumawa ng PR|Buat PR
Item|មុខទំនិញ|物品|Mặt hàng|Item|Item
Machine buy / rent requests|សំណើទិញ / ជួលម៉ាស៊ីន|设备购买/租赁申请|Yêu cầu mua / thuê máy|Kahilingan bumili / umupa ng makina|Permintaan beli / sewa mesin
Low|ទាប|不足|Thấp|Mababa|Rendah
Over|លើស|超量|Vượt|Sobra|Lebih
OK|ល្អ|正常|OK|OK|OK
Quarantine|ដាក់ដាច់ដោយឡែក|隔离|Cách ly|Quarantine|Kuarantin
Blunt — whole needle|ម្ជុលរិល — នៅពេញ|钝针 — 完整|Kim cùn — nguyên cây|Mapurol — buo|Tumpul — sebatang
Broken — all pieces found|បាក់ — រកឃើញគ្រប់បំណែក|断针 — 碎片齐全|Gãy — đủ mảnh|Bali — kumpleto ang piraso|Patah — semua serpihan ada
Broken — piece missing|បាក់ — បាត់បំណែក|断针 — 缺碎片|Gãy — thiếu mảnh|Bali — may nawawala|Patah — serpihan hilang
Broken — piece found after metal detection|បាក់ — រកឃើញបំណែកក្រោយឆែកដែក|断针 — 验针后找到|Gãy — tìm thấy sau dò kim loại|Bali — nakita pagkatapos ng metal detection|Patah — dijumpai selepas pengesanan logam
None (first issue)|គ្មាន (ចេញលើកដំបូង)|无（首次发放）|Không (cấp lần đầu)|Wala (unang isyu)|Tiada (keluaran pertama)
New issue|ចេញថ្មី|新发|Cấp mới|Bagong isyu|Keluaran baharu
Exchange|ប្តូរ|换针|Đổi|Palit|Tukar
Yes|បាទ/ចាស|是|Có|Oo|Ya
Dashboard|ផ្ទាំងគ្រប់គ្រង|仪表板|Bảng điều khiển|Dashboard|Papan pemuka
Dashboard Analytics|ផ្ទាំងវិភាគ|仪表板分析|Phân tích tổng quan|Analytics ng Dashboard|Analitik papan pemuka
TPM Management|ការគ្រប់គ្រង TPM|TPM 管理|Quản lý TPM|Pamamahala ng TPM|Pengurusan TPM
Machines in TPM|ម៉ាស៊ីនក្នុង TPM|TPM 设备|Máy trong TPM|Mga makina sa TPM|Mesin dalam TPM
Availability|អត្រាដំណើរការ|可用率|Độ sẵn sàng|Availability|Ketersediaan
PM compliance|ការអនុវត្ត PM តាមផែនការ|预防保养达成率|Tuân thủ PM|Pagsunod sa PM|Pematuhan PM
Machines down now|ម៉ាស៊ីនខូចឥឡូវនេះ|当前故障设备|Máy hỏng hiện tại|Sirang makina ngayon|Mesin rosak sekarang
Preventive maintenance plan|ផែនការថែទាំបង្ការ|预防保养计划|Kế hoạch bảo trì phòng ngừa|Plano ng preventive maintenance|Pelan penyelenggaraan pencegahan
Top breakdown causes (by downtime)|មូលហេតុខូចចម្បង (តាមរយៈពេលឈប់)|主要故障原因（按停机时间）|Nguyên nhân hỏng chính (theo thời gian dừng)|Pangunahing sanhi ng sira (ayon sa downtime)|Punca kerosakan utama (ikut masa henti)
The 8 TPM pillars|សសរស្តម្ភ TPM ទាំង ៨|TPM 八大支柱|8 trụ cột TPM|Ang 8 haligi ng TPM|8 tonggak TPM
Reporter|អ្នករាយការណ៍|报告人|Người báo cáo|Tagapag-ulat|Pelapor
Mechanic|ជាងជួសជុល|机修工|Thợ máy|Mekaniko|Mekanik
Requests|សំណើ|申请|Yêu cầu|Mga kahilingan|Permintaan
Reports|របាយការណ៍|报表|Báo cáo|Mga ulat|Laporan
PC Transfers|ផ្ទេរកុំព្យូទ័រ|电脑调拨|Chuyển máy tính|Paglipat ng PC|Pemindahan PC
Administration|រដ្ឋបាល|系统管理|Quản trị|Administrasyon|Pentadbiran
Home|ទំព័រដើម|首页|Trang chủ|Home|Laman utama
Notifications|ការជូនដំណឹង|通知|Thông báo|Mga abiso|Pemberitahuan
Mark all read|សម្គាល់ថាបានអានទាំងអស់|全部标为已读|Đánh dấu đã đọc|Markahang nabasa lahat|Tanda semua dibaca
See all|មើលទាំងអស់|查看全部|Xem tất cả|Tingnan lahat|Lihat semua
Profile|ប្រវត្តិរូប|个人资料|Hồ sơ|Profile|Profil
Settings — SOP files|ការកំណត់ — ឯកសារ SOP|设置 — SOP 文件|Cài đặt — tệp SOP|Settings — mga SOP file|Tetapan — fail SOP
Reset demo data|កំណត់ទិន្នន័យសាកល្បងឡើងវិញ|重置演示数据|Đặt lại dữ liệu demo|I-reset ang demo data|Set semula data demo
Reset demo data?|កំណត់ទិន្នន័យសាកល្បងឡើងវិញ?|重置演示数据？|Đặt lại dữ liệu demo?|I-reset ang demo data?|Set semula data demo?
Reset|កំណត់ឡើងវិញ|重置|Đặt lại|I-reset|Set semula
Demo User|អ្នកប្រើសាកល្បង|演示用户|Người dùng demo|Demo User|Pengguna demo
Company|ក្រុមហ៊ុន|公司|Công ty|Kumpanya|Syarikat
Role|តួនាទី|角色|Vai trò|Tungkulin|Peranan
Language|ភាសា|语言|Ngôn ngữ|Wika|Bahasa
Line Layouts|ប្លង់ក្រុមដេរ|生产线布局|Bố trí chuyền|Layout ng linya|Susun atur barisan
Line Layout|ប្លង់ក្រុមដេរ|生产线布局|Bố trí chuyền|Layout ng linya|Susun atur barisan
Move Machine to Building|ផ្លាស់ទីម៉ាស៊ីនទៅអគារ|机器移至楼栋|Chuyển máy sang tòa nhà|Ilipat ang makina sa gusali|Pindah mesin ke bangunan
Machine To Building|ម៉ាស៊ីនទៅអគារ|机器到楼栋|Máy đến tòa nhà|Makina sa gusali|Mesin ke bangunan
Scan Maintenance|ស្កេនថែទាំ|扫码保养|Quét bảo trì|I-scan ang maintenance|Imbas penyelenggaraan
Building Layouts|ប្លង់អគារ|楼栋布局|Bố trí tòa nhà|Layout ng gusali|Susun atur bangunan
Assign Machines to Temporary Line|ចាត់ម៉ាស៊ីនទៅ Line បណ្ដោះអាសន្ន|分配机器到临时产线|Phân máy cho chuyền tạm|Italaga ang makina sa pansamantalang linya|Agih mesin ke barisan sementara
Machine Stock Take|រាប់ស្តុកម៉ាស៊ីន|机器盘点|Kiểm kê máy|Bilang ng stock ng makina|Kiraan stok mesin
Scan Machine Oil Leak Problem|ស្កេនម៉ាស៊ីនហូរប្រេង|扫码报告漏油|Quét máy rò dầu|I-scan ang tagas ng langis|Imbas mesin bocor minyak
PC & Laptop Transfer|ផ្ទេរ និងចាត់ចែងកុំព្យូទ័រ|电脑与笔记本调拨|Chuyển PC & laptop|Paglipat ng PC at laptop|Pemindahan PC & komputer riba
Assisted Automation Methods|ឧបករណ៍ជំនួយ|辅助自动化方法|Phương pháp tự động hỗ trợ|Mga paraan ng tulong-automation|Kaedah automasi bantuan
Current Broken Machine|ម៉ាស៊ីនខូចបច្ចុប្បន្ន|当前故障机器|Máy đang hỏng|Mga sirang makina ngayon|Mesin rosak semasa
Machine Oil Leak Reports|របាយការណ៍ម៉ាស៊ីនហូរប្រេង|机器漏油报告|Báo cáo máy rò dầu|Mga ulat ng tagas ng langis|Laporan mesin bocor minyak
Machine No|លេខម៉ាស៊ីន|机器编号|Số máy|Numero ng makina|No. mesin
Machine No.|លេខម៉ាស៊ីន|机器编号|Số máy|Numero ng makina|No. mesin
Machine No...|លេខម៉ាស៊ីន...|机器编号...|Số máy...|Numero ng makina...|No. mesin...
Machine No / Asset No...|លេខម៉ាស៊ីន / លេខទ្រព្យ...|机器编号 / 资产编号...|Số máy / số tài sản...|Numero ng makina / asset...|No. mesin / aset...
Subtype|ប្រភេទរង|子类型|Loại phụ|Subtype|Subjenis
Reported By|រាយការណ៍ដោយ|报告人|Người báo|Iniulat ni|Dilapor oleh
Reported by|រាយការណ៍ដោយ|报告人|Người báo|Iniulat ni|Dilapor oleh
Status|ស្ថានភាព|状态|Trạng thái|Katayuan|Status
Location|ទីតាំង|位置|Vị trí|Lokasyon|Lokasi
Serial No|លេខស៊េរី|序列号|Số sê-ri|Serial No|No. siri
No|ល.រ|序号|STT|Blg|No
No.|ល.រ|序号|STT|Blg.|No.
NO|ល.រ|序号|STT|BLG|NO
Problem|បញ្ហា|问题|Sự cố|Problema|Masalah
Problems|បញ្ហា|问题|Sự cố|Mga problema|Masalah
Fix|ជួសជុល|修复|Sửa|Ayusin|Baiki
Waiting Repair|រង់ចាំជួសជុល|等待维修|Chờ sửa|Naghihintay ng ayos|Menunggu baiki
Repairing|កំពុងជួសជុល|维修中|Đang sửa|Inaayos|Sedang dibaiki
Under Repair|កំពុងជួសជុល|维修中|Đang sửa|Inaayos|Sedang dibaiki
Under Repair:|កំពុងជួសជុល៖|维修中：|Đang sửa:|Inaayos:|Sedang dibaiki:
Waiting Repair:|រង់ចាំជួសជុល៖|等待维修：|Chờ sửa:|Naghihintay ng ayos:|Menunggu baiki:
Not In Used:|មិនប្រើ៖|未使用：|Không sử dụng:|Hindi ginagamit:|Tidak digunakan:
Total Machine:|ម៉ាស៊ីនសរុប៖|机器总数：|Tổng số máy:|Kabuuang makina:|Jumlah mesin:
Total Machine|ម៉ាស៊ីនសរុប|机器总数|Tổng số máy|Kabuuang makina|Jumlah mesin
Completed|បានបញ្ចប់|已完成|Hoàn thành|Tapos na|Selesai
Normal|ធម្មតា|正常|Bình thường|Normal|Normal
Reported|បានរាយការណ៍|已报告|Đã báo|Naiulat|Dilaporkan
No broken machines right now. 🎉|គ្មានម៉ាស៊ីនខូចទេឥឡូវនេះ 🎉|目前没有故障机器 🎉|Hiện không có máy hỏng 🎉|Walang sirang makina ngayon 🎉|Tiada mesin rosak sekarang 🎉
No active oil leak reports.|គ្មានរបាយការណ៍ហូរប្រេងទេ។|没有未处理的漏油报告。|Không có báo cáo rò dầu.|Walang aktibong ulat ng tagas.|Tiada laporan bocor minyak aktif.
No records found.|រកមិនឃើញទិន្នន័យ។|未找到记录。|Không có dữ liệu.|Walang nahanap na tala.|Tiada rekod ditemui.
Repair ticket|សំបុត្រជួសជុល|维修单|Phiếu sửa chữa|Tiket ng ayos|Tiket pembaikan
Machine|ម៉ាស៊ីន|机器|Máy|Makina|Mesin
Machines|ម៉ាស៊ីន|机器|Máy|Mga makina|Mesin
Waiting repair time|រយៈពេលរង់ចាំជួសជុល|等待维修时间|Thời gian chờ sửa|Oras ng paghihintay|Masa menunggu baiki
Waiting Repair Time|រយៈពេលរង់ចាំជួសជុល|等待维修时间|Thời gian chờ sửa|Oras ng paghihintay|Masa menunggu baiki
Repair time|រយៈពេលជួសជុល|维修时间|Thời gian sửa|Oras ng pag-aayos|Masa pembaikan
Repair Time|រយៈពេលជួសជុល|维修时间|Thời gian sửa|Oras ng pag-aayos|Masa pembaikan
Downtime|ពេលម៉ាស៊ីនឈប់|停机时间|Thời gian dừng máy|Downtime|Masa henti
Downtime (min)|ពេលឈប់ (នាទី)|停机（分钟）|Dừng máy (phút)|Downtime (min)|Masa henti (min)
Solution|ដំណោះស្រាយ|解决方法|Cách xử lý|Solusyon|Penyelesaian
Solutions|ដំណោះស្រាយ|解决方法|Cách xử lý|Mga solusyon|Penyelesaian
Conditions|ស្ថានភាព|状况|Tình trạng|Kondisyon|Keadaan
Mechanic who takes the job|ជាងដែលទទួលការងារ|接单机修工|Thợ nhận việc|Mekanikong kukuha ng trabaho|Mekanik yang ambil kerja
-- Choose mechanic --|-- ជ្រើសជាង --|-- 选择机修工 --|-- Chọn thợ --|-- Pumili ng mekaniko --|-- Pilih mekanik --
Accept & start repair|ទទួល និងចាប់ផ្តើមជួសជុល|接单并开始维修|Nhận & bắt đầu sửa|Tanggapin at simulan|Terima & mula baiki
Accept & start|ទទួល និងចាប់ផ្តើម|接单并开始|Nhận & bắt đầu|Tanggapin at simulan|Terima & mula
Complete repair|បញ្ចប់ការជួសជុល|完成维修|Hoàn tất sửa|Tapusin ang ayos|Selesaikan pembaikan
Complete|បញ្ចប់|完成|Hoàn tất|Tapusin|Selesai
Close|បិទ|关闭|Đóng|Isara|Tutup
Cancel|បោះបង់|取消|Hủy|Kanselahin|Batal
Save|រក្សាទុក|保存|Lưu|I-save|Simpan
Saved|បានរក្សាទុក|已保存|Đã lưu|Na-save|Disimpan
Submit|ដាក់ស្នើ|提交|Gửi|Isumite|Hantar
Delete|លុប|删除|Xóa|Burahin|Padam
Deleted|បានលុប|已删除|Đã xóa|Nabura|Dipadam
Edit|កែ|编辑|Sửa|I-edit|Sunting
Add|បន្ថែម|新增|Thêm|Idagdag|Tambah
View|មើល|查看|Xem|Tingnan|Lihat
Search|ស្វែងរក|搜索|Tìm|Hanapin|Cari
Search…|ស្វែងរក…|搜索…|Tìm…|Hanapin…|Cari…
Find|រក|查找|Tìm|Hanapin|Cari
Scan|ស្កេន|扫码|Quét|I-scan|Imbas
Pick a machine|ជ្រើសម៉ាស៊ីន|选择机器|Chọn máy|Pumili ng makina|Pilih mesin
Columns|ជួរឈរ|列|Cột|Mga column|Lajur
Excel|Excel|Excel|Excel|Excel|Excel
« Prev|« មុន|« 上一页|« Trước|« Nakaraan|« Sebelum
Next »|បន្ទាប់ »|下一页 »|Sau »|Susunod »|Seterusnya »
Remark|កំណត់សម្គាល់|备注|Ghi chú|Puna|Catatan
Optional|ស្រេចចិត្ត|可选|Tùy chọn|Opsyonal|Pilihan
Date|កាលបរិច្ឆេទ|日期|Ngày|Petsa|Tarikh
From|ពី|从|Từ|Mula|Dari
To|ទៅ|到|Đến|Hanggang|Ke
By|ដោយ|由|Bởi|Ni|Oleh
Reason|មូលហេតុ|原因|Lý do|Dahilan|Sebab
Building|អគារ|楼栋|Tòa nhà|Gusali|Bangunan
Line|ក្រុមដេរ|产线|Chuyền|Linya|Barisan
Line / block|ក្រុមដេរ / ប្លុក|产线 / 区块|Chuyền / khu|Linya / bloke|Barisan / blok
Line / location|ក្រុមដេរ / ទីតាំង|产线 / 位置|Chuyền / vị trí|Linya / lokasyon|Barisan / lokasi
Actions|សកម្មភាព|操作|Thao tác|Mga aksyon|Tindakan
Transfer|ផ្ទេរ|调拨|Chuyển|Ilipat|Pindah
All building|អគារទាំងអស់|全部楼栋|Tất cả tòa nhà|Lahat ng gusali|Semua bangunan
All buildings|អគារទាំងអស់|全部楼栋|Tất cả tòa nhà|Lahat ng gusali|Semua bangunan
All Line|ក្រុមដេរទាំងអស់|全部产线|Tất cả chuyền|Lahat ng linya|Semua barisan
All lines|ក្រុមដេរទាំងអស់|全部产线|Tất cả chuyền|Lahat ng linya|Semua barisan
All types|ប្រភេទទាំងអស់|全部类型|Tất cả loại|Lahat ng uri|Semua jenis
All status|ស្ថានភាពទាំងអស់|全部状态|Tất cả trạng thái|Lahat ng katayuan|Semua status
All problems|បញ្ហាទាំងអស់|全部问题|Tất cả sự cố|Lahat ng problema|Semua masalah
All machine names|ឈ្មោះម៉ាស៊ីនទាំងអស់|全部机器名称|Tất cả tên máy|Lahat ng pangalan ng makina|Semua nama mesin
All departments|ផ្នែកទាំងអស់|全部部门|Tất cả bộ phận|Lahat ng departamento|Semua jabatan
All conditions|ស្ថានភាពទាំងអស់|全部状况|Tất cả tình trạng|Lahat ng kondisyon|Semua keadaan
All|ទាំងអស់|全部|Tất cả|Lahat|Semua
Send to warehouse|បញ្ជូនទៅឃ្លាំង|送回仓库|Gửi về kho|Ipadala sa bodega|Hantar ke gudang
Place machine here|ដាក់ម៉ាស៊ីននៅទីនេះ|放置机器到此|Đặt máy tại đây|Ilagay ang makina dito|Letak mesin di sini
Machine now|ម៉ាស៊ីនបច្ចុប្បន្ន|当前机器|Máy hiện tại|Makina ngayon|Mesin sekarang
Machine to place here (from the warehouse)|ម៉ាស៊ីនដែលត្រូវដាក់ (ពីឃ្លាំង)|放置的机器（来自仓库）|Máy đặt vào (từ kho)|Makinang ilalagay (mula sa bodega)|Mesin untuk diletak (dari gudang)
-- Choose machine --|-- ជ្រើសម៉ាស៊ីន --|-- 选择机器 --|-- Chọn máy --|-- Pumili ng makina --|-- Pilih mesin --
Machine sent back to the warehouse|ម៉ាស៊ីនបានបញ្ជូនទៅឃ្លាំងវិញ|机器已送回仓库|Máy đã về kho|Naibalik ang makina sa bodega|Mesin dihantar balik ke gudang
Repair board|ផ្ទាំងជួសជុល|维修看板|Bảng sửa chữa|Board ng ayos|Papan pembaikan
Stations board|ផ្ទាំងស្ថានីយ|工位看板|Bảng vị trí|Board ng istasyon|Papan stesen
Floor plan (bins)|ប្លង់ជាន់ (ធុង)|平面图（货位）|Sơ đồ mặt bằng (ô)|Floor plan (bin)|Pelan lantai (tong)
Building Floor Plan|ប្លង់ទីតាំងក្នុងអគារ|楼栋平面图|Sơ đồ mặt bằng tòa nhà|Floor plan ng gusali|Pelan lantai bangunan
Machine Layout|ប្លង់រៀបចំម៉ាស៊ីន|机器布局|Bố trí máy|Layout ng makina|Susun atur mesin
Pick a Building|ជ្រើសអគារ|选择楼栋|Chọn tòa nhà|Pumili ng gusali|Pilih bangunan
Pick a Sewing Line|ជ្រើសក្រុមដេរ|选择缝制产线|Chọn chuyền may|Pumili ng linya|Pilih barisan jahitan
Please select a sewing line first to see its layout.|សូមជ្រើសក្រុមដេរជាមុនសិន ដើម្បីមើលប្លង់។|请先选择缝制产线以查看布局。|Hãy chọn chuyền may để xem bố trí.|Pumili muna ng linya para makita ang layout.|Sila pilih barisan jahitan dahulu.
Station No|លេខស្ថានីយ|工位号|Số vị trí|Numero ng istasyon|No. stesen
Brand|ម៉ាក|品牌|Hãng|Brand|Jenama
Next PM|ថែទាំបន្ទាប់|下次保养|Bảo trì tiếp|Susunod na PM|PM seterusnya
Report a problem on this machine|រាយការណ៍បញ្ហាលើម៉ាស៊ីននេះ|报告此机器问题|Báo sự cố máy này|Iulat ang problema ng makinang ito|Lapor masalah mesin ini
-- Choose problem --|-- ជ្រើសបញ្ហា --|-- 选择问题 --|-- Chọn sự cố --|-- Pumili ng problema --|-- Pilih masalah --
Report|រាយការណ៍|报告|Báo|Iulat|Lapor
Recent repairs|ការជួសជុលថ្មីៗ|最近维修|Sửa chữa gần đây|Mga kamakailang ayos|Pembaikan terkini
No repairs.|គ្មានការជួសជុល។|没有维修。|Chưa có sửa chữa.|Walang ayos.|Tiada pembaikan.
Full machine info|ព័ត៌មានម៉ាស៊ីនពេញ|机器完整信息|Thông tin máy đầy đủ|Buong impormasyon|Maklumat penuh mesin
Show on layout|បង្ហាញលើប្លង់|在布局上显示|Hiện trên sơ đồ|Ipakita sa layout|Tunjuk pada susun atur
Layout|ប្លង់|布局|Sơ đồ|Layout|Susun atur
Brand / model|ម៉ាក / ម៉ូដែល|品牌 / 型号|Hãng / mẫu|Brand / modelo|Jenama / model
Owned|កម្មសិទ្ធិ|归属|Sở hữu|Pag-aari|Pemilikan
Last PM / next PM|ថែទាំចុងក្រោយ / បន្ទាប់|上次 / 下次保养|Bảo trì trước / sau|Huling / susunod na PM|PM terakhir / seterusnya
Scan a machine to move it|ស្កេនម៉ាស៊ីនដើម្បីផ្លាស់ទី|扫码移动机器|Quét máy để chuyển|I-scan ang makina para ilipat|Imbas mesin untuk pindah
Name|ឈ្មោះ|名称|Tên|Pangalan|Nama
Now at|ឥឡូវនៅ|当前位置|Hiện ở|Nasa ngayon|Kini di
To building|ទៅអគារ|到楼栋|Đến tòa nhà|Sa gusali|Ke bangunan
Choose|ជ្រើស|选择|Chọn|Pumili|Pilih
Bin|ធុង|货位|Ô chứa|Bin|Tong
Tap a bin on the layout:|ចុចលើធុងនៅលើប្លង់៖|在布局上点击货位：|Chạm vào ô trên sơ đồ:|I-tap ang bin sa layout:|Ketik tong pada susun atur:
Choose Building|ជ្រើសអគារ|选择楼栋|Chọn tòa nhà|Pumili ng gusali|Pilih bangunan
layout & machines|ប្លង់ និងម៉ាស៊ីន|布局与机器|sơ đồ & máy|layout at makina|susun atur & mesin
Sewing lines|ក្រុមដេរ|缝制产线|Chuyền may|Mga linya ng tahi|Barisan jahitan
machines|ម៉ាស៊ីន|台机器|máy|makina|mesin
down|ខូច|故障|hỏng|sira|rosak
FULL|ពេញ|已满|ĐẦY|PUNO|PENUH
space|នៅទំនេរ|有空位|còn chỗ|may puwang|ada ruang
the machine you look for|ម៉ាស៊ីនដែលអ្នករក|要找的机器|máy bạn tìm|ang makinang hinahanap|mesin yang dicari
Count by bin|រាប់តាមធុង|按货位盘点|Đếm theo ô|Bilang ayon sa bin|Kira ikut tong
Session details|ព័ត៌មានវគ្គ|盘点信息|Thông tin phiên|Detalye ng session|Butiran sesi
-- Select Building --|-- ជ្រើសអគារ --|-- 选择楼栋 --|-- Chọn tòa nhà --|-- Pumili ng gusali --|-- Pilih bangunan --
-- Select Line --|-- ជ្រើសក្រុមដេរ --|-- 选择产线 --|-- Chọn chuyền --|-- Pumili ng linya --|-- Pilih barisan --
-- Select Machine Type --|-- ជ្រើសប្រភេទម៉ាស៊ីន --|-- 选择机器类型 --|-- Chọn loại máy --|-- Pumili ng uri --|-- Pilih jenis mesin --
Machine Type|ប្រភេទម៉ាស៊ីន|机器类型|Loại máy|Uri ng makina|Jenis mesin
▶ Start Session|▶ ចាប់ផ្តើមវគ្គ|▶ 开始盘点|▶ Bắt đầu phiên|▶ Simulan|▶ Mula sesi
Finish session|បញ្ចប់វគ្គ|结束盘点|Kết thúc phiên|Tapusin ang session|Tamat sesi
Expected|រំពឹងទុក|应有|Dự kiến|Inaasahan|Dijangka
Scanned|បានស្កេន|已扫描|Đã quét|Na-scan|Diimbas
Missing|បាត់|缺失|Thiếu|Nawawala|Hilang
Count|រាប់|盘点|Đếm|Bilangin|Kira
Session|វគ្គ|盘点单|Phiên|Session|Sesi
Type|ប្រភេទ|类型|Loại|Uri|Jenis
Scan Maintenance|ស្កេនថែទាំ|扫码保养|Quét bảo trì|I-scan ang maintenance|Imbas penyelenggaraan
Scan the machine QR|ស្កេន QR ម៉ាស៊ីន|扫描机器二维码|Quét mã QR máy|I-scan ang QR ng makina|Imbas QR mesin
Maintenance freq.|ភាពញឹកញាប់ថែទាំ|保养频率|Tần suất bảo trì|Dalas ng maintenance|Kekerapan penyelenggaraan
Last PM|ថែទាំចុងក្រោយ|上次保养|Bảo trì gần nhất|Huling PM|PM terakhir
Scheduled|តាមកាលវិភាគ|计划日期|Theo lịch|Nakaiskedyul|Dijadualkan
PM status|ស្ថានភាពថែទាំ|保养状态|Trạng thái bảo trì|Katayuan ng PM|Status PM
Checklist No|លេខបញ្ជីត្រួតពិនិត្យ|检查表编号|Số checklist|Numero ng checklist|No. senarai semak
M/C efficiency %|ប្រសិទ្ធភាពម៉ាស៊ីន %|机器效率 %|Hiệu suất máy %|Kahusayan ng makina %|Kecekapan mesin %
M/C condition|ស្ថានភាពម៉ាស៊ីន|机器状况|Tình trạng máy|Kondisyon ng makina|Keadaan mesin
Oil condition|ស្ថានភាពប្រេង|油况|Tình trạng dầu|Kondisyon ng langis|Keadaan minyak
Motor condition|ស្ថានភាពម៉ូទ័រ|马达状况|Tình trạng mô-tơ|Kondisyon ng motor|Keadaan motor
Machine efficiency %|ប្រសិទ្ធភាពម៉ាស៊ីន %|机器效率 %|Hiệu suất máy %|Kahusayan ng makina %|Kecekapan mesin %
Tick every step to complete|សូមធីកគ្រប់ជំហានដើម្បីបញ្ចប់|勾选所有步骤后完成|Đánh dấu mọi bước để hoàn tất|Lagyan ng tsek ang bawat hakbang|Tanda setiap langkah untuk selesai
Target line|ក្រុមដេរគោលដៅ|目标产线|Chuyền đích|Target na linya|Barisan sasaran
Assign|ចាត់ចែង|分配|Phân công|Italaga|Agih
Return|ប្រគល់វិញ|归还|Trả lại|Ibalik|Pulang
Scan a warehouse machine|ស្កេនម៉ាស៊ីនក្នុងឃ្លាំង|扫描仓库机器|Quét máy trong kho|I-scan ang makina sa bodega|Imbas mesin gudang
Machine Name|ឈ្មោះម៉ាស៊ីន|机器名称|Tên máy|Pangalan ng makina|Nama mesin
Remain|នៅសល់|剩余|Còn lại|Natitira|Baki
Target Building|អគារគោលដៅ|目标楼栋|Tòa nhà đích|Target na gusali|Bangunan sasaran
Target Line|ក្រុមដេរគោលដៅ|目标产线|Chuyền đích|Target na linya|Barisan sasaran
Handled By|ដោះស្រាយដោយ|处理人|Người xử lý|Hinawakan ni|Dikendalikan oleh
Option|ជម្រើស|操作|Tùy chọn|Opsyon|Pilihan
Pending|កំពុងរង់ចាំ|待处理|Đang chờ|Nakabinbin|Menunggu
Assigned|បានចាត់ចែង|已分配|Đã phân|Naitalaga|Diagih
Returned|បានប្រគល់|已归还|Đã trả|Naibalik|Dipulangkan
Approved|បានអនុម័ត|已批准|Đã duyệt|Aprubado|Diluluskan
Rejected|បានបដិសេធ|已拒绝|Đã từ chối|Tinanggihan|Ditolak
Scan the machine with the leak|ស្កេនម៉ាស៊ីនដែលហូរប្រេង|扫描漏油机器|Quét máy bị rò|I-scan ang makinang may tagas|Imbas mesin yang bocor
Report oil leak|រាយការណ៍ហូរប្រេង|报告漏油|Báo rò dầu|Iulat ang tagas|Lapor bocor minyak
Report leak|រាយការណ៍ហូរ|报告漏油|Báo rò|Iulat ang tagas|Lapor bocor
no oil head|គ្មានក្បាលប្រេង|无油头|không có đầu dầu|walang oil head|tiada kepala minyak
Oil drip on fabric|ប្រេងស្រក់លើក្រណាត់|油滴在布上|Dầu nhỏ lên vải|Tumutulo ang langis sa tela|Minyak menitis pada fabrik
Oil leak under the bed|ប្រេងហូរក្រោមតុ|机台下漏油|Rò dầu dưới bàn máy|Tagas sa ilalim ng kama|Bocor di bawah katil mesin
Oil seal worn|សំណល់ប្រេងស្រោប|油封磨损|Phớt dầu mòn|Sira na oil seal|Pengedap minyak haus
Oil tank over-filled|ធុងប្រេងពេញពេក|油箱过满|Bình dầu quá đầy|Sobrang puno ang tangke|Tangki minyak terlebih isi
Report Broken Machine|រាយការណ៍ម៉ាស៊ីនខូច|报告故障机器|Báo máy hỏng|Iulat ang sirang makina|Lapor mesin rosak
This machine already has an open ticket|ម៉ាស៊ីននេះមានសំបុត្របើករួចហើយ|该机器已有未结维修单|Máy này đã có phiếu mở|May bukas nang tiket ang makinang ito|Mesin ini sudah ada tiket terbuka
Reported — Waiting Repair|បានរាយការណ៍ — រង់ចាំជួសជុល|已报告 — 等待维修|Đã báo — chờ sửa|Naiulat — naghihintay ng ayos|Dilapor — menunggu baiki
Machine Transfer Out|ផ្ទេរម៉ាស៊ីនចេញ|机器调出|Chuyển máy ra|Paglabas ng makina|Pindahan mesin keluar
Machine Receive In|ទទួលម៉ាស៊ីនចូល|机器调入|Nhận máy vào|Pagtanggap ng makina|Terima mesin masuk
Scan Transfer|ស្កេនផ្ទេរ|扫码调拨|Quét chuyển|I-scan ang paglipat|Imbas pindahan
Machines List|បញ្ជីម៉ាស៊ីន|机器清单|Danh sách máy|Listahan ng makina|Senarai mesin
Machine Invoices|វិក្កយបត្រម៉ាស៊ីន|机器发票|Hóa đơn máy|Mga invoice ng makina|Invois mesin
Machine Info|ព័ត៌មានម៉ាស៊ីន|机器信息|Thông tin máy|Impormasyon ng makina|Maklumat mesin
Schedule Maintenances|កាលវិភាគថែទាំ|保养计划|Lịch bảo trì|Iskedyul ng maintenance|Jadual penyelenggaraan
Maintenance Histories|ប្រវត្តិថែទាំ|保养记录|Lịch sử bảo trì|Kasaysayan ng maintenance|Sejarah penyelenggaraan
Scan Repair|ស្កេនជួសជុល|扫码维修|Quét sửa chữa|I-scan ang ayos|Imbas pembaikan
Repair Histories|ប្រវត្តិជួសជុល|维修记录|Lịch sử sửa chữa|Kasaysayan ng ayos|Sejarah pembaikan
Machine Reports|របាយការណ៍ម៉ាស៊ីន|机器报表|Báo cáo máy|Mga ulat ng makina|Laporan mesin
Analytics|វិភាគ|分析|Phân tích|Analytics|Analitik
Broken Sewing-Needle Histories|ប្រវត្តិម្ជុលបាក់|断针记录|Lịch sử gãy kim|Kasaysayan ng sirang karayom|Sejarah jarum patah
Machine Check Stock In|ពិនិត្យស្តុកម៉ាស៊ីនចូល|机器入库检查|Kiểm tra máy nhập|Pagsusuri ng stock na pumasok|Semak stok mesin masuk
Machine Repair Quantity Reports|របាយការណ៍ចំនួនជួសជុល|机器维修数量报表|Báo cáo số lần sửa|Ulat ng dami ng ayos|Laporan kuantiti pembaikan
Mechanic Performance|លទ្ធផលការងារជាង|机修工绩效|Hiệu suất thợ máy|Pagganap ng mekaniko|Prestasi mekanik
Sewing Machine Transaction Report|របាយការណ៍ប្រតិបត្តិការម៉ាស៊ីនដេរ|缝纫机交易报表|Báo cáo giao dịch máy may|Ulat ng transaksyon ng makina|Laporan transaksi mesin jahit
Machine Problem Report|របាយការណ៍បញ្ហាម៉ាស៊ីន|机器问题报表|Báo cáo sự cố máy|Ulat ng problema ng makina|Laporan masalah mesin
Machine Usage Report|របាយការណ៍ប្រើប្រាស់ម៉ាស៊ីន|机器使用报表|Báo cáo sử dụng máy|Ulat ng paggamit ng makina|Laporan penggunaan mesin
Move Machines|ផ្លាស់ទីម៉ាស៊ីន|机器移动|Di chuyển máy|Paglipat ng makina|Pindah mesin
Mechanic Evaluation|វាយតម្លៃជាង|机修工评估|Đánh giá thợ máy|Pagsusuri ng mekaniko|Penilaian mekanik
Machine Sale|លក់ម៉ាស៊ីន|机器出售|Bán máy|Pagbebenta ng makina|Jualan mesin
Total machines|ម៉ាស៊ីនសរុប|机器总数|Tổng số máy|Kabuuang makina|Jumlah mesin
In used|កំពុងប្រើ|使用中|Đang dùng|Ginagamit|Digunakan
In Used|កំពុងប្រើ|使用中|Đang dùng|Ginagamit|Digunakan
Remain (warehouse)|នៅសល់ (ឃ្លាំង)|剩余（仓库）|Còn lại (kho)|Natitira (bodega)|Baki (gudang)
Broken now|ខូចឥឡូវ|当前故障|Đang hỏng|Sira ngayon|Rosak sekarang
Model No|លេខម៉ូដែល|型号|Mã mẫu|Model No|No. model
Motor Type|ប្រភេទម៉ូទ័រ|马达类型|Loại mô-tơ|Uri ng motor|Jenis motor
Owned Type|ប្រភេទកម្មសិទ្ធិ|归属类型|Loại sở hữu|Uri ng pag-aari|Jenis pemilikan
Asset No|លេខទ្រព្យ|资产编号|Số tài sản|Asset No|No. aset
Payment Date|ថ្ងៃបង់ប្រាក់|付款日期|Ngày thanh toán|Petsa ng bayad|Tarikh bayaran
Machine Status|ស្ថានភាពម៉ាស៊ីន|机器状态|Trạng thái máy|Katayuan ng makina|Status mesin
Machine status|ស្ថានភាពម៉ាស៊ីន|机器状态|Trạng thái máy|Katayuan ng makina|Status mesin
Next Maintenance|ថែទាំបន្ទាប់|下次保养|Bảo trì kế tiếp|Susunod na maintenance|Penyelenggaraan seterusnya
Active|សកម្ម|启用|Hoạt động|Aktibo|Aktif
Inactive|អសកម្ម|停用|Ngừng|Hindi aktibo|Tidak aktif
Scrap|អេតចាយ|报废|Phế liệu|Scrap|Skrap
Buy|ទិញ|购买|Mua|Bili|Beli
Rent|ជួល|租赁|Thuê|Upa|Sewa
Lend|ខ្ចី|借用|Mượn|Hiram|Pinjam
Scan or type a machine number|ស្កេន ឬវាយលេខម៉ាស៊ីន|扫码或输入机器编号|Quét hoặc nhập số máy|I-scan o i-type ang numero|Imbas atau taip no. mesin
Repair history|ប្រវត្តិជួសជុល|维修记录|Lịch sử sửa|Kasaysayan ng ayos|Sejarah pembaikan
Maintenance history|ប្រវត្តិថែទាំ|保养记录|Lịch sử bảo trì|Kasaysayan ng maintenance|Sejarah penyelenggaraan
Ticket|សំបុត្រ|单号|Phiếu|Tiket|Tiket
Ticket No|លេខសំបុត្រ|单号|Số phiếu|Numero ng tiket|No. tiket
Maintenance Date|ថ្ងៃថែទាំ|保养日期|Ngày bảo trì|Petsa ng maintenance|Tarikh penyelenggaraan
Motor|ម៉ូទ័រ|马达|Mô-tơ|Motor|Motor
Oil|ប្រេង|油|Dầu|Langis|Minyak
Not Yet Complete|មិនទាន់បញ្ចប់|未完成|Chưa hoàn thành|Hindi pa tapos|Belum selesai
Today|ថ្ងៃនេះ|今天|Hôm nay|Ngayon|Hari ini
This Week|សប្តាហ៍នេះ|本周|Tuần này|Ngayong linggo|Minggu ini
This Month|ខែនេះ|本月|Tháng này|Ngayong buwan|Bulan ini
This Year|ឆ្នាំនេះ|今年|Năm nay|Ngayong taon|Tahun ini
Last 3 Months|៣ខែចុងក្រោយ|近三个月|3 tháng qua|Huling 3 buwan|3 bulan lepas
Late|យឺត|逾期|Trễ|Huli|Lewat
Later|ពេលក្រោយ|以后|Sau này|Mamaya|Kemudian
Overdue|ហួសកំណត់|逾期|Quá hạn|Lampas na|Tertunggak
Maintenance Freq.|ភាពញឹកញាប់ថែទាំ|保养频率|Tần suất bảo trì|Dalas ng maintenance|Kekerapan penyelenggaraan
Schedule|កាលវិភាគ|计划|Lịch|Iskedyul|Jadual
Do PM →|ធ្វើថែទាំ →|去保养 →|Bảo trì →|Gawin ang PM →|Buat PM →
All buildings|អគារទាំងអស់|全部楼栋|Tất cả tòa nhà|Lahat ng gusali|Semua bangunan
Scheduled Date|ថ្ងៃតាមកាលវិភាគ|计划日期|Ngày theo lịch|Nakaiskedyul na petsa|Tarikh dijadualkan
M/C Condition|ស្ថានភាពម៉ាស៊ីន|机器状况|Tình trạng máy|Kondisyon ng makina|Keadaan mesin
Oil Condition|ស្ថានភាពប្រេង|油况|Tình trạng dầu|Kondisyon ng langis|Keadaan minyak
Motor Condition|ស្ថានភាពម៉ូទ័រ|马达状况|Tình trạng mô-tơ|Kondisyon ng motor|Keadaan motor
M/C Efficiency %|ប្រសិទ្ធភាពម៉ាស៊ីន %|机器效率 %|Hiệu suất máy %|Kahusayan ng makina %|Kecekapan mesin %
Scan the broken machine|ស្កេនម៉ាស៊ីនខូច|扫描故障机器|Quét máy hỏng|I-scan ang sirang makina|Imbas mesin rosak
Report a problem|រាយការណ៍បញ្ហា|报告问题|Báo sự cố|Mag-ulat ng problema|Lapor masalah
Saved — Waiting Repair|បានរក្សាទុក — រង់ចាំជួសជុល|已保存 — 等待维修|Đã lưu — chờ sửa|Na-save — naghihintay ng ayos|Disimpan — menunggu baiki
No open tickets.|គ្មានសំបុត្របើក។|没有未结维修单。|Không có phiếu mở.|Walang bukas na tiket.|Tiada tiket terbuka.
Completed By|បញ្ចប់ដោយ|完成人|Hoàn thành bởi|Tinapos ni|Diselesaikan oleh
Machine Condition|ស្ថានភាពម៉ាស៊ីន|机器状况|Tình trạng máy|Kondisyon ng makina|Keadaan mesin
Machine Efficiency|ប្រសិទ្ធភាពម៉ាស៊ីន|机器效率|Hiệu suất máy|Kahusayan ng makina|Kecekapan mesin
Reported Time|ពេលរាយការណ៍|报告时间|Giờ báo|Oras ng ulat|Masa dilapor
Transfer machines out|ផ្ទេរម៉ាស៊ីនចេញ|调出机器|Chuyển máy ra|Ilabas ang mga makina|Pindah mesin keluar
Receive machines in|ទទួលម៉ាស៊ីនចូល|调入机器|Nhận máy vào|Tanggapin ang mga makina|Terima mesin masuk
Add|បន្ថែម|新增|Thêm|Idagdag|Tambah
No machines added yet.|មិនទាន់បន្ថែមម៉ាស៊ីន។|尚未添加机器。|Chưa thêm máy.|Wala pang naidagdag.|Belum ada mesin.
Transfer Out Type|ប្រភេទផ្ទេរចេញ|调出类型|Loại chuyển ra|Uri ng paglabas|Jenis pindahan keluar
To Building|ទៅអគារ|到楼栋|Đến tòa nhà|Sa gusali|Ke bangunan
To Factory|ទៅរោងចក្រ|到工厂|Đến nhà máy|Sa pabrika|Ke kilang
From Factory|ពីរោងចក្រ|来自工厂|Từ nhà máy|Mula sa pabrika|Dari kilang
Choose factory|ជ្រើសរោងចក្រ|选择工厂|Chọn nhà máy|Pumili ng pabrika|Pilih kilang
Building Accepts Condition|ស្ថានភាពទទួលយក|楼栋接收状况|Tình trạng nhận|Kondisyon ng pagtanggap|Keadaan penerimaan
Truck No|លេខឡាន|车牌号|Số xe|Numero ng trak|No. lori
Invoice No|លេខវិក្កយបត្រ|发票号|Số hóa đơn|Numero ng invoice|No. invois
To Date|ដល់ថ្ងៃ|至日期|Đến ngày|Hanggang petsa|Hingga tarikh
Return Date|ថ្ងៃប្រគល់|归还日期|Ngày trả|Petsa ng pagbalik|Tarikh pulang
Print Invoice|បោះពុម្ពវិក្កយបត្រ|打印发票|In hóa đơn|I-print ang invoice|Cetak invois
Return To Owner|ប្រគល់ម្ចាស់|归还物主|Trả chủ sở hữu|Ibalik sa may-ari|Pulang kepada pemilik
Warehouse|ឃ្លាំង|仓库|Kho|Bodega|Gudang
Lend to factory|ឲ្យរោងចក្រខ្ចី|借给工厂|Cho nhà máy mượn|Ipahiram sa pabrika|Pinjam ke kilang
Send for service|បញ្ជូនទៅថែទាំ|送修|Gửi bảo dưỡng|Ipadala para serbisyo|Hantar untuk servis
Out Type|ប្រភេទចេញ|调出类型|Loại xuất|Uri ng paglabas|Jenis keluar
Lend or Return Date|ថ្ងៃខ្ចី ឬប្រគល់|借用或归还日期|Ngày mượn/trả|Petsa ng hiram o balik|Tarikh pinjam atau pulang
Condition|ស្ថានភាព|状况|Tình trạng|Kondisyon|Keadaan
Scan the machine, then choose where it goes|ស្កេនម៉ាស៊ីន រួចជ្រើសទីតាំងថ្មី|扫码后选择去向|Quét máy rồi chọn nơi đến|I-scan at piliin kung saan|Imbas mesin, kemudian pilih destinasi
Transfer saved|បានរក្សាការផ្ទេរ|调拨已保存|Đã lưu chuyển|Na-save ang paglipat|Pindahan disimpan
Create Invoice|បង្កើតវិក្កយបត្រ|新建发票|Tạo hóa đơn|Gumawa ng invoice|Cipta invois
Supplier|អ្នកផ្គត់ផ្គង់|供应商|Nhà cung cấp|Supplier|Pembekal
Invoice Date|ថ្ងៃវិក្កយបត្រ|发票日期|Ngày hóa đơn|Petsa ng invoice|Tarikh invois
Total Amount|ចំនួនទឹកប្រាក់សរុប|总金额|Tổng tiền|Kabuuang halaga|Jumlah amaun
Total Amount ($)|ចំនួនទឹកប្រាក់សរុប ($)|总金额 ($)|Tổng tiền ($)|Kabuuang halaga ($)|Jumlah amaun ($)
Receipts|បង្កាន់ដៃ|收据|Biên nhận|Mga resibo|Resit
Machine numbers (comma separated)|លេខម៉ាស៊ីន (បំបែកដោយក្បៀស)|机器编号（逗号分隔）|Số máy (cách bằng dấu phẩy)|Mga numero (hinati ng kuwit)|No. mesin (dipisah koma)
Amount|ចំនួនទឹកប្រាក់|金额|Số tiền|Halaga|Amaun
Total|សរុប|合计|Tổng|Kabuuan|Jumlah
Total Buy|ទិញសរុប|购买合计|Tổng mua|Kabuuang bili|Jumlah beli
Total Rent|ជួលសរុប|租赁合计|Tổng thuê|Kabuuang upa|Jumlah sewa
Total Lend In|ខ្ចីចូលសរុប|借入合计|Tổng mượn vào|Kabuuang hiram papasok|Jumlah pinjam masuk
Total Lend Out|ឲ្យខ្ចីសរុប|借出合计|Tổng cho mượn|Kabuuang pinahiram|Jumlah pinjam keluar
Total Active|សកម្មសរុប|启用合计|Tổng hoạt động|Kabuuang aktibo|Jumlah aktif
Pending Requests|សំណើរង់ចាំ|待处理申请|Yêu cầu chờ|Nakabinbing kahilingan|Permintaan menunggu
Machine Code|លេខកូដម៉ាស៊ីន|机器代码|Mã máy|Code ng makina|Kod mesin
Search type...|ស្វែងរកប្រភេទ...|搜索类型...|Tìm loại...|Hanapin ang uri...|Cari jenis...
Buy / Rent|ទិញ / ជួល|购买 / 租赁|Mua / thuê|Bili / upa|Beli / sewa
Picture|រូបភាព|照片|Hình|Larawan|Gambar
Employee ID|អត្តលេខបុគ្គលិក|工号|Mã nhân viên|Employee ID|ID pekerja
Job Title|មុខតំណែង|职位|Chức danh|Posisyon|Jawatan
Job title|មុខតំណែង|职位|Chức danh|Posisyon|Jawatan
Repair Count|ចំនួនជួសជុល|维修次数|Số lần sửa|Bilang ng ayos|Bilangan pembaikan
Waiting Repair (min)|រង់ចាំជួសជុល (នាទី)|等待维修（分钟）|Chờ sửa (phút)|Naghihintay (min)|Menunggu baiki (min)
Total Repair Time (min)|រយៈពេលជួសជុលសរុប (នាទី)|维修总时间（分钟）|Tổng thời gian sửa (phút)|Kabuuang oras ng ayos (min)|Jumlah masa baiki (min)
Total Repair Time|រយៈពេលជួសជុលសរុប|维修总时间|Tổng thời gian sửa|Kabuuang oras ng ayos|Jumlah masa baiki
Total Repair Time/Unit|រយៈពេលជួសជុល/គ្រឿង|每台维修时间|Thời gian sửa/máy|Oras ng ayos/unit|Masa baiki/unit
Percentage|ភាគរយ|百分比|Phần trăm|Porsiyento|Peratus
Percentage %|ភាគរយ %|百分比 %|Phần trăm %|Porsiyento %|Peratus %
Percentage (%)|ភាគរយ (%)|百分比 (%)|Phần trăm (%)|Porsiyento (%)|Peratus (%)
Broken needles (log)|ម្ជុលបាក់ (កំណត់ត្រា)|断针（记录）|Kim gãy (nhật ký)|Sirang karayom (log)|Jarum patah (log)
All pieces found|រកឃើញបំណែកទាំងអស់|碎片已全部找到|Đã tìm đủ mảnh|Nahanap lahat ng piraso|Semua kepingan ditemui
Piece missing — held|បាត់បំណែក — ផ្អាក|缺失碎片 — 隔离|Thiếu mảnh — tạm giữ|May nawawalang piraso — hold|Kepingan hilang — ditahan
Needle pieces|បំណែកម្ជុល|针头碎片|Mảnh kim|Piraso ng karayom|Kepingan jarum
QC checked|QC បានពិនិត្យ|QC 已检查|QC đã kiểm|Sinuri ng QC|Disemak QC
Scan rented / lent machines to tick them|ស្កេនម៉ាស៊ីនជួល / ខ្ចី ដើម្បីធីក|扫描租借机器打勾|Quét máy thuê/mượn để đánh dấu|I-scan ang inuupahan/hiniram|Imbas mesin sewa/pinjam untuk tanda
Check|ពិនិត្យ|检查|Kiểm|Suriin|Semak
Checked|បានពិនិត្យ|已检查|Đã kiểm|Nasuri|Disemak
Period|រយៈពេល|期间|Kỳ|Panahon|Tempoh
Progress|វឌ្ឍនភាព|进度|Tiến độ|Progreso|Kemajuan
Score|ពិន្ទុ|分数|Điểm|Iskor|Skor
Submitted|បានដាក់ស្នើ|已提交|Đã gửi|Naisumite|Dihantar
Draft|សេចក្តីព្រាង|草稿|Nháp|Draft|Draf
Repairs this period|ការជួសជុលក្នុងរយៈពេលនេះ|本期维修|Sửa trong kỳ|Ayos ngayong panahon|Pembaikan tempoh ini
Avg repair time (min)|រយៈពេលជួសជុលមធ្យម (នាទី)|平均维修时间（分钟）|Thời gian sửa TB (phút)|Average na oras (min)|Purata masa baiki (min)
Process Machine Sale|ដំណើរការលក់ម៉ាស៊ីន|办理机器出售|Xử lý bán máy|Iproseso ang benta|Proses jualan mesin
Sales Records & History|កំណត់ត្រាលក់|销售记录|Lịch sử bán|Mga tala ng benta|Rekod jualan
Buyer / Supplier|អ្នកទិញ / អ្នកផ្គត់ផ្គង់|买方 / 供应商|Người mua / NCC|Mamimili / supplier|Pembeli / pembekal
Sale Date|ថ្ងៃលក់|出售日期|Ngày bán|Petsa ng benta|Tarikh jualan
Default Unit Price ($)|តម្លៃឯកតា ($)|默认单价 ($)|Đơn giá ($)|Presyo bawat unit ($)|Harga seunit ($)
Payment Status|ស្ថានភាពបង់ប្រាក់|付款状态|Trạng thái thanh toán|Katayuan ng bayad|Status bayaran
Sale Note / Remarks|កំណត់ចំណាំលក់|销售备注|Ghi chú bán|Tala ng benta|Nota jualan
Apply|អនុវត្ត|应用|Áp dụng|Ilapat|Guna
Save sale|រក្សាការលក់|保存销售|Lưu bán|I-save ang benta|Simpan jualan
Sales Invoice / Print|វិក្កយបត្រលក់ / បោះពុម្ព|销售发票 / 打印|Hóa đơn bán / in|Invoice ng benta / print|Invois jualan / cetak
Unpaid|មិនទាន់បង់|未付款|Chưa trả|Hindi bayad|Belum bayar
Paid|បានបង់|已付款|Đã trả|Bayad na|Dibayar
Partial|មួយផ្នែក|部分|Một phần|Bahagya|Separa
Buyer|អ្នកទិញ|买方|Người mua|Mamimili|Pembeli
Unit Price|តម្លៃឯកតា|单价|Đơn giá|Presyo bawat unit|Harga seunit
Payment|ការបង់ប្រាក់|付款|Thanh toán|Bayad|Bayaran
Note|កំណត់ចំណាំ|备注|Ghi chú|Tala|Nota
Select Date Range|ជ្រើសរយៈពេល|选择日期范围|Chọn khoảng ngày|Piliin ang petsa|Pilih julat tarikh
Choose Type|ជ្រើសប្រភេទ|选择类型|Chọn loại|Pumili ng uri|Pilih jenis
Select Machine Name|ជ្រើសឈ្មោះម៉ាស៊ីន|选择机器名称|Chọn tên máy|Piliin ang makina|Pilih nama mesin
Choose Problem Type|ជ្រើសប្រភេទបញ្ហា|选择问题类型|Chọn loại sự cố|Pumili ng uri ng problema|Pilih jenis masalah
Machine Problems|បញ្ហាម៉ាស៊ីន|机器问题|Sự cố máy|Mga problema ng makina|Masalah mesin
Machine Ownership Type|ប្រភេទកម្មសិទ្ធិម៉ាស៊ីន|机器归属类型|Loại sở hữu máy|Uri ng pag-aari|Jenis pemilikan mesin
Machine Transfer Factory|ផ្ទេរម៉ាស៊ីនរោងចក្រ|机器调厂|Chuyển máy giữa nhà máy|Paglipat sa pabrika|Pindahan mesin kilang
Machine Status Overview|ទិដ្ឋភាពស្ថានភាពម៉ាស៊ីន|机器状态概览|Tổng quan trạng thái máy|Pangkalahatang katayuan|Gambaran status mesin
Updated just now|ទើបធ្វើបច្ចុប្បន្នភាព|刚刚更新|Vừa cập nhật|Kaka-update lang|Baru dikemas kini
Machine Problem Breakdown|ការបែងចែកបញ្ហាម៉ាស៊ីន|机器问题分布|Phân tích sự cố máy|Detalye ng problema|Pecahan masalah mesin
Received in|ទទួលចូល|已调入|Đã nhận|Natanggap|Diterima
Detail|លម្អិត|明细|Chi tiết|Detalye|Butiran
Machine Rental Report|របាយការណ៍ម៉ាស៊ីនជួល|机器租赁报表|Báo cáo máy thuê|Ulat ng upa|Laporan sewa mesin
Rented machines|ម៉ាស៊ីនជួល|租赁机器|Máy thuê|Inuupahang makina|Mesin sewa
Due now|ដល់ពេលបង់|待付款|Đến hạn|Dapat bayaran|Perlu bayar
Due|ដល់ពេលបង់|待付款|Đến hạn|Dapat bayaran|Perlu bayar
Amount since last payment|ចំនួនតាំងពីបង់ចុងក្រោយ|自上次付款金额|Số tiền từ lần trả trước|Halaga mula huling bayad|Amaun sejak bayaran terakhir
Avg rate / day|តម្លៃមធ្យម / ថ្ងៃ|平均日租|Giá TB / ngày|Average na rate / araw|Purata kadar / hari
Entry Date|ថ្ងៃចូល|入厂日期|Ngày nhập|Petsa ng pasok|Tarikh masuk
Total Days|ចំនួនថ្ងៃសរុប|总天数|Tổng số ngày|Kabuuang araw|Jumlah hari
Last Payment Date|ថ្ងៃបង់ចុងក្រោយ|上次付款日期|Ngày trả gần nhất|Huling petsa ng bayad|Tarikh bayaran terakhir
Period Days|ចំនួនថ្ងៃក្នុងរយៈពេល|期间天数|Số ngày trong kỳ|Araw ng panahon|Hari tempoh
Problem Count|ចំនួនបញ្ហា|问题次数|Số sự cố|Bilang ng problema|Bilangan masalah
Total Machines|ម៉ាស៊ីនសរុប|机器总数|Tổng số máy|Kabuuang makina|Jumlah mesin
Machine Daily Status Report|របាយការណ៍ស្ថានភាពម៉ាស៊ីនប្រចាំថ្ងៃ|机器每日状态报表|Báo cáo trạng thái máy hằng ngày|Araw-araw na ulat ng katayuan|Laporan status mesin harian
Repair Checklist No|លេខបញ្ជីជួសជុល|维修检查表编号|Số checklist sửa|Numero ng repair checklist|No. senarai semak pembaikan
Maintenance Checklist No|លេខបញ្ជីថែទាំ|保养检查表编号|Số checklist bảo trì|Numero ng maintenance checklist|No. senarai semak penyelenggaraan
Working Hour By Line Report|របាយការណ៍ម៉ោងធ្វើការតាមក្រុមដេរ|产线工时报表|Báo cáo giờ làm theo chuyền|Ulat ng oras bawat linya|Laporan jam kerja ikut barisan
Month|ខែ|月份|Tháng|Buwan|Bulan
Working Hour (machine-hours)|ម៉ោងធ្វើការ (ម៉ោងម៉ាស៊ីន)|工时（机时）|Giờ làm (giờ máy)|Oras ng trabaho (machine-hours)|Jam kerja (jam mesin)
Repair Ticket List|បញ្ជីសំបុត្រជួសជុល|维修单列表|Danh sách phiếu sửa|Listahan ng tiket ng ayos|Senarai tiket pembaikan
Area/Line|តំបន់/ក្រុមដេរ|区域/产线|Khu/chuyền|Lugar/linya|Kawasan/barisan
Reported Location|ទីតាំងរាយការណ៍|报告位置|Vị trí báo|Lokasyon ng ulat|Lokasi dilapor
Current Location|ទីតាំងបច្ចុប្បន្ន|当前位置|Vị trí hiện tại|Kasalukuyang lokasyon|Lokasi semasa
Date of Purchase|ថ្ងៃទិញ|购买日期|Ngày mua|Petsa ng pagbili|Tarikh beli
Reported Duration (min)|រយៈពេលរាយការណ៍ (នាទី)|报告时长（分钟）|Thời lượng báo (phút)|Tagal ng ulat (min)|Tempoh dilapor (min)
Repaired By|ជួសជុលដោយ|维修人|Người sửa|Inayos ni|Dibaiki oleh
Repaired Time|ពេលជួសជុលរួច|修复时间|Giờ sửa xong|Oras ng pagkaayos|Masa dibaiki
In-Repair Durations (min)|រយៈពេលជួសជុល (នាទី)|维修时长（分钟）|Thời lượng sửa (phút)|Tagal ng ayos (min)|Tempoh pembaikan (min)
Maintenance Ticket List|បញ្ជីសំណើថែទាំ|保养单列表|Danh sách phiếu bảo trì|Listahan ng maintenance ticket|Senarai tiket penyelenggaraan
Main Frequency|ភាពញឹកញាប់|保养频率|Tần suất|Dalas|Kekerapan
Last Maint.|ថែទាំចុងក្រោយ|上次保养|Bảo trì trước|Huling maint.|Penyelenggaraan terakhir
Next Maint. Date|ថ្ងៃថែទាំបន្ទាប់|下次保养日期|Ngày bảo trì tới|Susunod na petsa|Tarikh penyelenggaraan seterusnya
Maintenance Status|ស្ថានភាពថែទាំ|保养状态|Trạng thái bảo trì|Katayuan ng maintenance|Status penyelenggaraan
Ticket Type|ប្រភេទសំបុត្រ|单据类型|Loại phiếu|Uri ng tiket|Jenis tiket
Routine|ប្រចាំ|例行|Định kỳ|Routine|Rutin
Mechanic Master List|បញ្ជីជាងជួសជុល|机修工名册|Danh sách thợ máy|Listahan ng mekaniko|Senarai induk mekanik
Username|ឈ្មោះអ្នកប្រើ|用户名|Tên đăng nhập|Username|Nama pengguna
Email|អ៊ីមែល|邮箱|Email|Email|E-mel
Machine Stock Take Report|របាយការណ៍រាប់ស្តុកម៉ាស៊ីន|机器盘点报表|Báo cáo kiểm kê máy|Ulat ng bilang ng stock|Laporan kiraan stok mesin
Total Expected|សរុបរំពឹងទុក|应有合计|Tổng dự kiến|Kabuuang inaasahan|Jumlah dijangka
Total Scanned|សរុបបានស្កេន|已扫描合计|Tổng đã quét|Kabuuang na-scan|Jumlah diimbas
Total Missing|សរុបបាត់|缺失合计|Tổng thiếu|Kabuuang nawawala|Jumlah hilang
Missing machines|ម៉ាស៊ីនបាត់|缺失机器|Máy bị thiếu|Nawawalang makina|Mesin hilang
Machine Oil Leak Problem Report|របាយការណ៍បញ្ហាហូរប្រេង|机器漏油问题报表|Báo cáo rò dầu|Ulat ng tagas ng langis|Laporan masalah bocor minyak
Total Reports|របាយការណ៍សរុប|报告合计|Tổng báo cáo|Kabuuang ulat|Jumlah laporan
Maintenance Call Report|របាយការណ៍ហៅជួសជុល|维修呼叫报表|Báo cáo gọi sửa|Ulat ng tawag sa maintenance|Laporan panggilan penyelenggaraan
Per-Line Stats|ស្ថិតិតាមក្រុមដេរ|按产线统计|Thống kê theo chuyền|Stats bawat linya|Statistik ikut barisan
Machine Stats|ស្ថិតិម៉ាស៊ីន|按机器统计|Thống kê theo máy|Stats ng makina|Statistik mesin
Distribution|ការចែកចាយ|分布|Phân bố|Distribusyon|Taburan
Line Comparison|ប្រៀបធៀបក្រុមដេរ|产线对比|So sánh chuyền|Paghahambing ng linya|Perbandingan barisan
Calls|ការហៅ|呼叫次数|Lượt gọi|Mga tawag|Panggilan
Avg Call|ហៅមធ្យម|平均呼叫|Gọi TB|Average na tawag|Purata panggilan
Avg Repair|ជួសជុលមធ្យម|平均维修|Sửa TB|Average na ayos|Purata baiki
Call >10m|ហៅ >10នាទី|呼叫 >10分|Gọi >10p|Tawag >10m|Panggilan >10m
Call >20m|ហៅ >20នាទី|呼叫 >20分|Gọi >20p|Tawag >20m|Panggilan >20m
Total Wait (min)|រង់ចាំសរុប (នាទី)|总等待（分钟）|Tổng chờ (phút)|Kabuuang paghihintay (min)|Jumlah menunggu (min)
Avg Wait (min)|រង់ចាំមធ្យម (នាទី)|平均等待（分钟）|Chờ TB (phút)|Average na paghihintay (min)|Purata menunggu (min)
Total Repair (min)|ជួសជុលសរុប (នាទី)|总维修（分钟）|Tổng sửa (phút)|Kabuuang ayos (min)|Jumlah baiki (min)
Total Call (min)|ហៅសរុប (នាទី)|总呼叫（分钟）|Tổng gọi (phút)|Kabuuang tawag (min)|Jumlah panggilan (min)
Waiting time before the mechanic arrives|ពេលរង់ចាំមុនជាងមកដល់|机修工到达前等待时间|Thời gian chờ thợ đến|Paghihintay bago dumating ang mekaniko|Masa menunggu sebelum mekanik tiba
Calls per line|ការហៅតាមក្រុមដេរ|各产线呼叫|Lượt gọi theo chuyền|Tawag bawat linya|Panggilan setiap barisan
IT Asset Report|របាយការណ៍ទ្រព្យ IT|IT 资产报表|Báo cáo tài sản IT|Ulat ng IT asset|Laporan aset IT
Machine / Asset No|លេខម៉ាស៊ីន / ទ្រព្យ|机器 / 资产编号|Số máy / tài sản|Makina / asset No|No. mesin / aset
Category & Subtype|ប្រភេទ និងប្រភេទរង|类别与子类型|Danh mục & loại phụ|Kategorya at subtype|Kategori & subjenis
Brand & Model|ម៉ាក និងម៉ូដែល|品牌与型号|Hãng & mẫu|Brand at modelo|Jenama & model
Current Assignee|អ្នកកាន់បច្ចុប្បន្ន|当前使用人|Người dùng hiện tại|Kasalukuyang may hawak|Pemegang semasa
Department & Desk|ផ្នែក និងតុ|部门与工位|Bộ phận & bàn|Departamento at mesa|Jabatan & meja
Network Info|ព័ត៌មានបណ្តាញ|网络信息|Thông tin mạng|Impormasyon ng network|Maklumat rangkaian
Good|ល្អ|良好|Tốt|Mabuti|Baik
Fair|មធ្យម|一般|Khá|Katamtaman|Sederhana
Poor|ខ្សោយ|差|Kém|Mahina|Lemah
Damaged|ខូចខាត|损坏|Hư hỏng|Sira|Rosak
In stock|ក្នុងស្តុក|在库|Trong kho|Nasa stock|Dalam stok
Repair|ជួសជុល|维修|Sửa chữa|Ayos|Pembaikan
My Requests|សំណើរបស់ខ្ញុំ|我的申请|Yêu cầu của tôi|Aking mga kahilingan|Permintaan saya
Requests Review|ពិនិត្យសំណើ|申请审核|Duyệt yêu cầu|Pagsusuri ng kahilingan|Semakan permintaan
New Request|សំណើថ្មី|新申请|Yêu cầu mới|Bagong kahilingan|Permintaan baharu
Request Code|លេខសំណើ|申请编号|Mã yêu cầu|Code ng kahilingan|Kod permintaan
Needed From|ត្រូវការពី|需求开始|Cần từ|Kailangan mula|Diperlukan dari
Needed To|ត្រូវការដល់|需求结束|Cần đến|Kailangan hanggang|Diperlukan hingga
Request Type|ប្រភេទសំណើ|申请类型|Loại yêu cầu|Uri ng kahilingan|Jenis permintaan
Request Items Count|ចំនួនមុខទំនិញ|申请数量|Số lượng mục|Bilang ng item|Bilangan item
Description|ការពិពណ៌នា|说明|Mô tả|Paglalarawan|Keterangan
Request At / By|ស្នើនៅ / ដោយ|申请时间 / 人|Yêu cầu lúc / bởi|Hiniling noong / ni|Diminta pada / oleh
Action By|អនុវត្តដោយ|处理人|Xử lý bởi|Aksyon ni|Tindakan oleh
Action by|អនុវត្តដោយ|处理人|Xử lý bởi|Aksyon ni|Tindakan oleh
Review|ពិនិត្យ|审核|Duyệt|Suriin|Semak
Approve|អនុម័ត|批准|Duyệt|Aprubahan|Lulus
Reject|បដិសេធ|拒绝|Từ chối|Tanggihan|Tolak
Mark received|សម្គាល់ថាបានទទួល|标记已收货|Đánh dấu đã nhận|Markahang natanggap|Tanda diterima
Needed|ត្រូវការ|需求|Cần|Kailangan|Diperlukan
Requested by|ស្នើដោយ|申请人|Người yêu cầu|Hiniling ni|Diminta oleh
Items|មុខទំនិញ|明细|Mục|Mga item|Item
New machine request|សំណើម៉ាស៊ីនថ្មី|新机器申请|Yêu cầu máy mới|Bagong kahilingan ng makina|Permintaan mesin baharu
Quantity|បរិមាណ|数量|Số lượng|Dami|Kuantiti
Why the machines are needed|ហេតុអ្វីត្រូវការម៉ាស៊ីន|需要机器的原因|Lý do cần máy|Bakit kailangan ang makina|Sebab mesin diperlukan
Request approved|សំណើបានអនុម័ត|申请已批准|Đã duyệt yêu cầu|Naaprubahan|Permintaan diluluskan
Request rejected|សំណើត្រូវបានបដិសេធ|申请已拒绝|Đã từ chối|Tinanggihan|Permintaan ditolak
Request sent for review|សំណើបានផ្ញើទៅពិនិត្យ|申请已提交审核|Đã gửi duyệt|Naipadala para suriin|Permintaan dihantar untuk semakan
Return|ប្រគល់វិញ|归还|Trả lại|Ibalik|Pulang
View Issues|មើលបញ្ហា|查看问题|Xem sự cố|Tingnan ang isyu|Lihat isu
Assign / Transfer PC|ចាត់ / ផ្ទេរកុំព្យូទ័រ|分配 / 调拨电脑|Giao / chuyển PC|Italaga / ilipat ang PC|Agih / pindah PC
Scan Barcode / QR|ស្កេនបាកូដ / QR|扫描条码 / 二维码|Quét mã vạch / QR|I-scan ang barcode / QR|Imbas kod bar / QR
Import PCs|នាំចូលកុំព្យូទ័រ|导入电脑|Nhập PC|Mag-import ng PC|Import PC
Print Sticker|បោះពុម្ពស្ទីគ័រ|打印标签|In nhãn|I-print ang sticker|Cetak pelekat
Devices|ឧបករណ៍|设备|Thiết bị|Mga device|Peranti
Device|ឧបករណ៍|设备|Thiết bị|Device|Peranti
Repair / damaged|ជួសជុល / ខូច|维修 / 损坏|Sửa / hỏng|Ayos / sira|Baiki / rosak
Department|ផ្នែក|部门|Bộ phận|Departamento|Jabatan
Code, user, desk|កូដ អ្នកប្រើ តុ|编号、用户、工位|Mã, người dùng, bàn|Code, user, mesa|Kod, pengguna, meja
Code|កូដ|编号|Mã|Code|Kod
PC / Device|កុំព្យូទ័រ / ឧបករណ៍|电脑 / 设备|PC / thiết bị|PC / device|PC / peranti
Assigned User|អ្នកប្រើដែលបានចាត់|使用人|Người được giao|Itinalagang user|Pengguna diagih
Type & Dates|ប្រភេទ និងកាលបរិច្ឆេទ|类型与日期|Loại & ngày|Uri at petsa|Jenis & tarikh
Accessories|គ្រឿងបន្សំ|配件|Phụ kiện|Mga accessory|Aksesori
-- Choose device --|-- ជ្រើសឧបករណ៍ --|-- 选择设备 --|-- Chọn thiết bị --|-- Pumili ng device --|-- Pilih peranti --
Assign to (user)|ចាត់ឲ្យ (អ្នកប្រើ)|分配给（用户）|Giao cho (người dùng)|Italaga kay (user)|Agih kepada (pengguna)
Staff name|ឈ្មោះបុគ្គលិក|员工姓名|Tên nhân viên|Pangalan ng staff|Nama kakitangan
Desk|តុ|工位|Bàn|Mesa|Meja
Return to IT|ប្រគល់ឲ្យ IT|退回 IT|Trả về IT|Ibalik sa IT|Pulang ke IT
Returned to IT stock|បានប្រគល់ចូលស្តុក IT|已退回 IT 库存|Đã trả kho IT|Naibalik sa IT stock|Dipulangkan ke stok IT
Resolved|បានដោះស្រាយ|已解决|Đã xử lý|Nalutas|Diselesaikan
No open issues.|គ្មានបញ្ហាបើក។|没有未解决问题。|Không có sự cố.|Walang bukas na isyu.|Tiada isu terbuka.
Type or scan the device code|វាយ ឬស្កេនកូដឧបករណ៍|输入或扫描设备编号|Nhập hoặc quét mã thiết bị|I-type o i-scan ang code|Taip atau imbas kod peranti
No device with that code|គ្មានឧបករណ៍មានកូដនោះ|没有该编号的设备|Không có thiết bị mã này|Walang device na may code na iyan|Tiada peranti dengan kod itu
PC Template|គំរូ PC|电脑模板|Mẫu PC|PC template|Templat PC
Import Excel|នាំចូល Excel|导入 Excel|Nhập Excel|Mag-import ng Excel|Import Excel
Add Row|បន្ថែមជួរ|添加行|Thêm dòng|Magdagdag ng row|Tambah baris
Save All|រក្សាទុកទាំងអស់|全部保存|Lưu tất cả|I-save lahat|Simpan semua
Select all|ជ្រើសទាំងអស់|全选|Chọn tất cả|Piliin lahat|Pilih semua
Clear|សម្អាត|清除|Xóa chọn|I-clear|Kosongkan
Total Topics|ប្រធានបទសរុប|主题总数|Tổng chủ đề|Kabuuang paksa|Jumlah topik
Have Problem|មានបញ្ហា|有问题|Có vấn đề|May problema|Ada masalah
In Progress|កំពុងដំណើរការ|进行中|Đang làm|Isinasagawa|Sedang berjalan
Planning|កំពុងគ្រោង|规划中|Lập kế hoạch|Pinaplano|Perancangan
All Ideas|គំនិតទាំងអស់|全部创意|Tất cả ý tưởng|Lahat ng ideya|Semua idea
My Plans|ផែនការរបស់ខ្ញុំ|我的计划|Kế hoạch của tôi|Aking mga plano|Rancangan saya
Prepared New Plan – Before Production Complete|រៀបចំផែនការថ្មី – មុនផលិតកម្ម|新建计划 – 投产前|Lập kế hoạch mới – trước sản xuất|Bagong plano – bago ang produksyon|Rancangan baharu – sebelum pengeluaran
Report Problem (Issues)|រាយការណ៍បញ្ហា|报告问题|Báo sự cố|Iulat ang problema|Lapor masalah
Plan No|លេខផែនការ|计划编号|Số kế hoạch|Numero ng plano|No. rancangan
Plan Title / Idea|ចំណងជើង / គំនិត|计划标题 / 创意|Tiêu đề / ý tưởng|Pamagat / ideya|Tajuk / idea
Planned By|គ្រោងដោយ|计划人|Người lập|Pinlano ni|Dirancang oleh
Before Use %|មុនប្រើ %|使用前 %|Trước dùng %|Bago gamitin %|Sebelum guna %
After Use %|ក្រោយប្រើ %|使用后 %|Sau dùng %|Pagkatapos gamitin %|Selepas guna %
Benefit / Gain|អត្ថប្រយោជន៍|收益|Lợi ích|Benepisyo|Faedah
Media|ឯកសារមេឌៀ|媒体|Tệp|Media|Media
Target Date|ថ្ងៃគោលដៅ|目标日期|Ngày mục tiêu|Target na petsa|Tarikh sasaran
Like|ចូលចិត្ត|赞|Thích|Gusto|Suka
Unlike|មិនចូលចិត្ត|取消赞|Bỏ thích|Ayaw|Tidak suka
Upload Result|បញ្ចូលលទ្ធផល|上传结果|Tải kết quả|I-upload ang resulta|Muat naik hasil
New plan|ផែនការថ្មី|新计划|Kế hoạch mới|Bagong plano|Rancangan baharu
Plan saved|ផែនការបានរក្សាទុក|计划已保存|Đã lưu kế hoạch|Na-save ang plano|Rancangan disimpan
Save result|រក្សាលទ្ធផល|保存结果|Lưu kết quả|I-save ang resulta|Simpan hasil
Upload SOP|បញ្ចូល SOP|上传 SOP|Tải SOP|I-upload ang SOP|Muat naik SOP
Title|ចំណងជើង|标题|Tiêu đề|Pamagat|Tajuk
Uploaded|បានបញ្ចូល|已上传|Đã tải|Na-upload|Dimuat naik
Page not found|រកទំព័រមិនឃើញ|页面不存在|Không tìm thấy trang|Hindi nahanap ang pahina|Halaman tidak ditemui
Back to the Dashboard|ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង|返回仪表板|Về bảng điều khiển|Bumalik sa Dashboard|Kembali ke papan pemuka
Machine Name|ឈ្មោះម៉ាស៊ីន|机器名称|Tên máy|Pangalan ng makina|Nama mesin
Repair Types|ប្រភេទជួសជុល|维修类型|Loại sửa chữa|Mga uri ng ayos|Jenis pembaikan
Maintenance Checklists|បញ្ជីត្រួតពិនិត្យថែទាំ|保养检查表|Checklist bảo trì|Mga maintenance checklist|Senarai semak penyelenggaraan
Brands|ម៉ាក|品牌|Hãng|Mga brand|Jenama
Suppliers|អ្នកផ្គត់ផ្គង់|供应商|Nhà cung cấp|Mga supplier|Pembekal
Motor Types|ប្រភេទម៉ូទ័រ|马达类型|Loại mô-tơ|Mga uri ng motor|Jenis motor
Sewing Line|ក្រុមដេរ|缝制产线|Chuyền may|Linya ng tahi|Barisan jahitan
Blocks & Bins|ប្លុក និងធុង|区块与货位|Khu & ô chứa|Mga bloke at bin|Blok & tong
Roles & Permissions|តួនាទី និងសិទ្ធិ|角色与权限|Vai trò & quyền|Mga tungkulin at pahintulot|Peranan & kebenaran
Users|អ្នកប្រើប្រាស់|用户|Người dùng|Mga user|Pengguna
Building & Permissions|អគារ និងសិទ្ធិ|楼栋与权限|Tòa nhà & quyền|Gusali at pahintulot|Bangunan & kebenaran
Line & Permissions|ក្រុមដេរ និងសិទ្ធិ|产线与权限|Chuyền & quyền|Linya at pahintulot|Barisan & kebenaran
Mechanical Team Leader Structure|រចនាសម្ព័ន្ធប្រធានក្រុមជាង|机修组长架构|Cơ cấu tổ trưởng cơ khí|Istruktura ng team leader|Struktur ketua pasukan mekanikal
Machine Data Import|នាំចូលទិន្នន័យម៉ាស៊ីន|机器数据导入|Nhập dữ liệu máy|Pag-import ng data|Import data mesin
Long-Downtime Machine Alert Setup|កំណត់សំឡេងរោទ៍ម៉ាស៊ីនខូចយូរ|长时间停机警报设置|Cài cảnh báo dừng máy lâu|Setup ng alerto sa mahabang downtime|Tetapan amaran henti lama
Tool Editor Database|កែទិន្នន័យ|数据编辑工具|Công cụ sửa dữ liệu|Tool editor ng database|Alat sunting pangkalan data
Machine Import Method|វិធីនាំចូលម៉ាស៊ីន|机器导入方式|Cách nhập máy|Paraan ng pag-import|Kaedah import mesin
Asset Type|ប្រភេទទ្រព្យ|资产类型|Loại tài sản|Uri ng asset|Jenis aset
User Activity Monitor|តាមដានសកម្មភាពអ្នកប្រើ|用户活动监控|Theo dõi hoạt động|Monitor ng aktibidad|Pemantau aktiviti pengguna
Departments & Accessories|ផ្នែក និងគ្រឿងបន្សំ|部门与配件|Bộ phận & phụ kiện|Mga departamento at accessory|Jabatan & aksesori
Pre-Production Plan Types|ប្រភេទផែនការមុនផលិតកម្ម|投产前计划类型|Loại kế hoạch tiền sản xuất|Mga uri ng plano bago produksyon|Jenis rancangan pra-pengeluaran
Created By|បង្កើតដោយ|创建人|Người tạo|Ginawa ni|Dicipta oleh
Updated By|កែដោយ|更新人|Người sửa|In-update ni|Dikemas kini oleh
Created At|បង្កើតនៅ|创建时间|Ngày tạo|Ginawa noong|Dicipta pada
Sync|ធ្វើសមកាលកម្ម|同步|Đồng bộ|I-sync|Segerak
Machine Type Code|លេខកូដប្រភេទម៉ាស៊ីន|机器类型代码|Mã loại máy|Code ng uri|Kod jenis mesin
Khmer Name|ឈ្មោះខ្មែរ|高棉语名称|Tên tiếng Khmer|Pangalang Khmer|Nama Khmer
Chinese Name|ឈ្មោះចិន|中文名称|Tên tiếng Trung|Pangalang Chinese|Nama Cina
English Name|ឈ្មោះអង់គ្លេស|英文名称|Tên tiếng Anh|Pangalang English|Nama Inggeris
Main type|ប្រភេទមេ|主类型|Loại chính|Pangunahing uri|Jenis utama
Powered|មានម៉ូទ័រ|电动|Có động cơ|May motor|Berkuasa
Powered · oil head|មានម៉ូទ័រ · ក្បាលប្រេង|电动 · 油头|Có động cơ · đầu dầu|May motor · oil head|Berkuasa · kepala minyak
Manual|ដៃ|手动|Thủ công|Manwal|Manual
Problem Name|ឈ្មោះបញ្ហា|问题名称|Tên sự cố|Pangalan ng problema|Nama masalah
Template Name|ឈ្មោះគំរូ|模板名称|Tên mẫu|Pangalan ng template|Nama templat
Maintenance Freq. Type|ប្រភេទភាពញឹកញាប់|保养频率类型|Loại tần suất|Uri ng dalas|Jenis kekerapan
Steps|ជំហាន|步骤|Các bước|Mga hakbang|Langkah
Sample Template|គំរូឯកសារ|示例模板|Mẫu ví dụ|Halimbawang template|Templat contoh
Frequency|ភាពញឹកញាប់|频率|Tần suất|Dalas|Kekerapan
Weekly|ប្រចាំសប្តាហ៍|每周|Hằng tuần|Lingguhan|Mingguan
Every 3 weeks|រៀងរាល់ ៣ សប្តាហ៍|每三周|Mỗi 3 tuần|Bawat 3 linggo|Setiap 3 minggu
Monthly|ប្រចាំខែ|每月|Hằng tháng|Buwanan|Bulanan
Every 2 months|រៀងរាល់ ២ ខែ|每两个月|Mỗi 2 tháng|Bawat 2 buwan|Setiap 2 bulan
Quarterly|ប្រចាំត្រីមាស|每季度|Hằng quý|Kada quarter|Suku tahunan
Add step|បន្ថែមជំហាន|添加步骤|Thêm bước|Magdagdag ng hakbang|Tambah langkah
Brand Alias|ឈ្មោះកាត់ម៉ាក|品牌简称|Tên tắt hãng|Alias ng brand|Alias jenama
Brand Name|ឈ្មោះម៉ាក|品牌名称|Tên hãng|Pangalan ng brand|Nama jenama
Alias|ឈ្មោះកាត់|简称|Tên tắt|Alias|Alias
Building Name|ឈ្មោះអគារ|楼栋名称|Tên tòa nhà|Pangalan ng gusali|Nama bangunan
Total Locations|ទីតាំងសរុប|位置总数|Tổng vị trí|Kabuuang lokasyon|Jumlah lokasi
Working Area|តំបន់ការងារ|工作区域|Khu làm việc|Lugar ng trabaho|Kawasan kerja
Seq.|លំដាប់|序|TT|Seq.|Turutan
Line Name|ឈ្មោះក្រុមដេរ|产线名称|Tên chuyền|Pangalan ng linya|Nama barisan
Left row|ជួរឆ្វេង|左排|Dãy trái|Kaliwang hanay|Baris kiri
Right row|ជួរស្តាំ|右排|Dãy phải|Kanang hanay|Baris kanan
Block|ប្លុក|区块|Khu|Bloke|Blok
Capacity|ចំណុះ|容量|Sức chứa|Kapasidad|Kapasiti
Machines now|ម៉ាស៊ីនបច្ចុប្បន្ន|当前机器|Máy hiện có|Makina ngayon|Mesin sekarang
Fill|បំពេញ|占用|Lấp đầy|Puno|Isian
Layout preview|មើលប្លង់|布局预览|Xem trước sơ đồ|Preview ng layout|Pratonton susun atur
Bin code|កូដធុង|货位编号|Mã ô|Code ng bin|Kod tong
Capacity (machines)|ចំណុះ (ម៉ាស៊ីន)|容量（台）|Sức chứa (máy)|Kapasidad (makina)|Kapasiti (mesin)
Bin saved|ធុងបានរក្សាទុក|货位已保存|Đã lưu ô|Na-save ang bin|Tong disimpan
Bin removed|ធុងបានលុប|货位已删除|Đã xóa ô|Natanggal ang bin|Tong dibuang
Permissions|សិទ្ធិ|权限|Quyền|Mga pahintulot|Kebenaran
Role Name|ឈ្មោះតួនាទី|角色名称|Tên vai trò|Pangalan ng tungkulin|Nama peranan
Add User|បន្ថែមអ្នកប្រើ|新增用户|Thêm người dùng|Magdagdag ng user|Tambah pengguna
Edit user|កែអ្នកប្រើ|编辑用户|Sửa người dùng|I-edit ang user|Sunting pengguna
User saved|អ្នកប្រើបានរក្សាទុក|用户已保存|Đã lưu người dùng|Na-save ang user|Pengguna disimpan
Structure|រចនាសម្ព័ន្ធ|架构|Cơ cấu|Istruktura|Struktur
List|បញ្ជី|列表|Danh sách|Listahan|Senarai
Leader|ប្រធាន|组长|Tổ trưởng|Lider|Ketua
Upload Excel|បញ្ចូល Excel|上传 Excel|Tải Excel|I-upload ang Excel|Muat naik Excel
Alarm Name|ឈ្មោះសំឡេងរោទ៍|警报名称|Tên cảnh báo|Pangalan ng alarma|Nama penggera
IP Address|អាសយដ្ឋាន IP|IP 地址|Địa chỉ IP|IP address|Alamat IP
Port|ច្រក|端口|Cổng|Port|Port
Init Time|ពេលចាប់ផ្តើម|初始时间|Thời gian đầu|Init time|Masa awal
Interval|ចន្លោះពេល|间隔|Khoảng|Interval|Selang
Repeated|ចំនួនដង|重复次数|Lặp lại|Inulit|Diulang
On Duration (Seconds)|រយៈពេលបើក (វិនាទី)|持续（秒）|Thời lượng (giây)|Tagal (segundo)|Tempoh (saat)
Test|សាកល្បង|测试|Thử|Subukan|Uji
Key|គន្លឹះ|键|Khóa|Key|Kunci
English|អង់គ្លេស|英文|Tiếng Anh|English|Inggeris
Khmer|ខ្មែរ|高棉语|Tiếng Khmer|Khmer|Khmer
Chinese|ចិន|中文|Tiếng Trung|Chinese|Cina
Import Method Name|ឈ្មោះវិធីនាំចូល|导入方式名称|Tên cách nhập|Pangalan ng paraan|Nama kaedah import
Asset Type Name|ឈ្មោះប្រភេទទ្រព្យ|资产类型名称|Tên loại tài sản|Pangalan ng uri ng asset|Nama jenis aset
User|អ្នកប្រើ|用户|Người dùng|User|Pengguna
Device|ឧបករណ៍|设备|Thiết bị|Device|Peranti
Last Active|សកម្មចុងក្រោយ|最后活动|Hoạt động cuối|Huling aktibo|Aktif terakhir
Kick|បណ្តេញចេញ|踢出|Đăng xuất|Alisin|Keluarkan
Online|អនឡាញ|在线|Trực tuyến|Online|Dalam talian
Offline|អហ្វឡាញ|离线|Ngoại tuyến|Offline|Luar talian
Deactivate Inactive (30+ days)|បិទអ្នកមិនសកម្ម (៣០+ ថ្ងៃ)|停用不活跃用户（30天以上）|Khóa người không hoạt động (30+ ngày)|I-deactivate ang inactive (30+ araw)|Nyahaktif tidak aktif (30+ hari)
Department Name|ឈ្មោះផ្នែក|部门名称|Tên bộ phận|Pangalan ng departamento|Nama jabatan
Assigned Assets|ទ្រព្យដែលបានចាត់|已分配资产|Tài sản được giao|Itinalagang asset|Aset diagih
Names|ឈ្មោះ|名称|Tên|Mga pangalan|Nama
Plans|ផែនការ|计划|Kế hoạch|Mga plano|Rancangan
Total Usage Time (h, 30d)|ពេលប្រើសរុប (ម៉ោង, ៣០ថ្ងៃ)|总使用时间（小时，30天）|Tổng giờ dùng (30 ngày)|Kabuuang oras ng gamit (30d)|Jumlah masa guna (30h)
Usage Percentage (%)|ភាគរយប្រើប្រាស់ (%)|使用率 (%)|Tỷ lệ sử dụng (%)|Porsiyento ng gamit (%)|Peratus penggunaan (%)
Last Used Date|ថ្ងៃប្រើចុងក្រោយ|最后使用日期|Ngày dùng gần nhất|Huling petsa ng gamit|Tarikh guna terakhir
Idle Days|ថ្ងៃទំនេរ|闲置天数|Ngày nhàn rỗi|Mga araw na idle|Hari terbiar
Working Hours|ម៉ោងធ្វើការ|工作时数|Giờ làm|Oras ng trabaho|Jam kerja
Inventory Age (Days)|អាយុស្តុក (ថ្ងៃ)|库龄（天）|Tuổi tồn kho (ngày)|Edad ng imbentaryo (araw)|Umur inventori (hari)
Total NPT Minutes|នាទី NPT សរុប|NPT 总分钟|Tổng phút NPT|Kabuuang NPT minuto|Jumlah minit NPT
Closed Repair Ticket Qty|ចំនួនសំបុត្រជួសជុលបានបិទ|已结维修单数|SL phiếu sửa đã đóng|Bilang ng saradong tiket|Kuantiti tiket baiki ditutup
Completed Maintenance Ticket Qty|ចំនួនថែទាំបានបញ្ចប់|已完成保养单数|SL phiếu bảo trì xong|Bilang ng tapos na maintenance|Kuantiti penyelenggaraan selesai
Total repairs|ការជួសជុលសរុប|维修总数|Tổng số lần sửa|Kabuuang ayos|Jumlah pembaikan
Waiting repair|រង់ចាំជួសជុល|等待维修|Chờ sửa|Naghihintay ng ayos|Menunggu baiki
Total repair time|រយៈពេលជួសជុលសរុប|维修总时间|Tổng thời gian sửa|Kabuuang oras ng ayos|Jumlah masa baiki
Total downtime|ពេលឈប់សរុប|总停机时间|Tổng thời gian dừng|Kabuuang downtime|Jumlah masa henti
Total Downtime|ពេលឈប់សរុប|总停机时间|Tổng thời gian dừng|Kabuuang downtime|Jumlah masa henti
Rate|អត្រា|费率|Giá|Rate|Kadar
Last payment|បង់ចុងក្រោយ|上次付款|Lần trả cuối|Huling bayad|Bayaran terakhir
Days since|ចំនួនថ្ងៃ|天数|Số ngày|Mga araw mula|Hari sejak
Amount due|ចំនួនត្រូវបង់|应付金额|Số tiền phải trả|Halagang dapat bayaran|Amaun perlu dibayar
Waiting time (sum)|ពេលរង់ចាំ (សរុប)|等待时间（合计）|Thời gian chờ (tổng)|Paghihintay (kabuuan)|Masa menunggu (jumlah)
Avg repair time|រយៈពេលជួសជុលមធ្យម|平均维修时间|Thời gian sửa TB|Average na oras ng ayos|Purata masa baiki
Mechanic arrived — repair timer started|ជាងមកដល់ — ចាប់ផ្តើមម៉ោងជួសជុល|机修工已到 — 开始计时|Thợ đã đến — bắt đầu tính giờ|Dumating ang mekaniko — nagsimula ang timer|Mekanik tiba — pemasa bermula
Repair completed — machine back to Normal|ជួសជុលរួច — ម៉ាស៊ីនធម្មតាវិញ|维修完成 — 机器恢复正常|Sửa xong — máy bình thường|Tapos ang ayos — normal na ang makina|Pembaikan selesai — mesin normal
Oil leak fixed — removed from the dashboard|បានជួសជុលហូរប្រេង — ដកចេញពីផ្ទាំង|漏油已修复 — 已从仪表板移除|Đã sửa rò dầu|Naayos ang tagas|Bocor minyak dibaiki
Oil leak reported — it is now on the dashboard|បានរាយការណ៍ហូរប្រេង — បង្ហាញលើផ្ទាំង|漏油已报告 — 已显示在仪表板|Đã báo rò dầu|Naiulat ang tagas|Bocor minyak dilapor
Mark fixed|សម្គាល់ថាបានជួសជុល|标记已修复|Đánh dấu đã sửa|Markahang naayos|Tanda dibaiki
Reported — the machine shows Waiting Repair on the dashboard|បានរាយការណ៍ — ម៉ាស៊ីនបង្ហាញរង់ចាំជួសជុល|已报告 — 仪表板显示等待维修|Đã báo — máy hiện chờ sửa|Naiulat — naghihintay ng ayos|Dilapor — mesin menunggu baiki
Spare Area|តំបន់ទុកបម្រុង|备用区|Khu dự phòng|Spare area|Kawasan simpanan
Machine Warehouse|ឃ្លាំងម៉ាស៊ីន|机器仓库|Kho máy|Bodega ng makina|Gudang mesin
Scrap Warehouse|ឃ្លាំងអេតចាយ|报废仓库|Kho phế liệu|Bodega ng scrap|Gudang skrap
Cutting|កាត់|裁剪|Cắt|Pagputol|Pemotongan
Heat Transfer|បោះពុម្ពកម្តៅ|烫画|Ép nhiệt|Heat transfer|Pemindahan haba
Packing|វេចខ្ចប់|包装|Đóng gói|Pag-iimpake|Pembungkusan
Sample Room|បន្ទប់គំរូ|样衣间|Phòng mẫu|Sample room|Bilik sampel
QA Room|បន្ទប់ QA|QA 室|Phòng QA|QA room|Bilik QA
Utility|សេវាកម្ម|公用设施|Tiện ích|Utility|Utiliti
Sewing|ដេរ|缝制|May|Pananahi|Jahitan
Style change machine set-up|ដូរម៉ូតសេរ៉េម៉ាស៊ីន|换款调车|Đổi mã hàng chỉnh máy|Set-up sa pagpalit ng estilo|Set mesin tukar gaya
Skipped stitch|លោតអំបោះ|跳线|Bỏ mũi|Laktaw na tahi|Jahitan langkau
Thread breaking|ដាច់អំបោះ|断线|Đứt chỉ|Napuputol ang sinulid|Benang putus
Needle broken|បាក់ម្ជុល|断针|Gãy kim|Sirang karayom|Jarum patah
Stitch adjustment|សេរ៉េថ្នេរ|调线迹|Chỉnh mũi may|Pag-ayos ng tahi|Laras jahitan
Other problems|បញ្ហាផ្សេងៗ|其他问题|Sự cố khác|Ibang problema|Masalah lain
Oil leak|ហូរប្រេង|漏油|Rò dầu|Tagas ng langis|Bocor minyak
Broken motor|ខូចម៉ូទ័រ|马达故障|Hỏng mô-tơ|Sirang motor|Motor rosak
Broken switch|ខូចកុងតាក់|开关故障|Hỏng công tắc|Sirang switch|Suis rosak
Counter / sensor fault|ខូចឧបករណ៍រាប់ / សេនស័រ|计数器 / 传感器故障|Lỗi bộ đếm / cảm biến|Sira ang counter / sensor|Kerosakan pembilang / sensor
Air duct burst|បែកទុយយោខ្យល់|气管爆裂|Vỡ ống hơi|Pumutok ang air duct|Saluran udara pecah
Belt broken|ដាច់ខ្សែពាន|皮带断了|Đứt dây curoa|Putol ang belt|Tali sawat putus
Change the blade|ដូរកាំបិត|换刀片|Thay lưỡi dao|Palitan ang talim|Tukar bilah
Replace Spare Part|ប្តូរគ្រឿងបន្លាស់|更换配件|Thay phụ tùng|Palitan ang piyesa|Ganti alat ganti
Waiting Spare Part|រង់ចាំគ្រឿងបន្លាស់|等待配件|Chờ phụ tùng|Naghihintay ng piyesa|Menunggu alat ganti
Replace Machine|ប្តូរម៉ាស៊ីន|更换机器|Thay máy|Palitan ang makina|Ganti mesin
Clean & oil|សម្អាត និងដាក់ប្រេង|清洁加油|Vệ sinh & tra dầu|Linisin at langisan|Bersih & minyak
Re-thread & tension set|ដោតអំបោះ និងកំណត់តឹង|重新穿线调张力|Xâu chỉ & chỉnh lực căng|Muling sinulid at tension|Bebenang semula & laras tegangan
Mechanic Supervisor|ប្រធានជាង|机修主管|Giám sát cơ khí|Superbisor ng mekaniko|Penyelia mekanik
Mechanic Leader|ប្រធានក្រុមជាង|机修组长|Tổ trưởng cơ khí|Lider ng mekaniko|Ketua mekanik
Technician (Auto machines)|អ្នកបច្ចេកទេស (ម៉ាស៊ីនស្វ័យប្រវត្តិ)|技术员（自动机）|Kỹ thuật viên (máy tự động)|Technician (awtomatikong makina)|Juruteknik (mesin automatik)
QC Inspector|អ្នកត្រួតពិនិត្យ QC|QC 检验员|Nhân viên QC|QC inspector|Pemeriksa QC
Line Leader|ប្រធានក្រុមដេរ|产线组长|Tổ trưởng chuyền|Lider ng linya|Ketua barisan
Factory Manager|អ្នកគ្រប់គ្រងរោងចក្រ|厂长|Giám đốc nhà máy|Factory manager|Pengurus kilang
Admin (demo)|អ្នកគ្រប់គ្រង (សាកល្បង)|管理员（演示）|Quản trị (demo)|Admin (demo)|Pentadbir (demo)
In warehouse|នៅក្នុងឃ្លាំង|仓库有货|Trong kho|Nasa bodega|Dalam gudang
Short|ខ្វះ|短缺|Thiếu|Kulang|Kurang
Borrow|ខ្ចី|借用|Mượn|Hiramin|Pinjam
Borrowed|បានខ្ចី|已借用|Đã mượn|Nahiram na|Telah dipinjam
On order|កំពុងបញ្ជាទិញ|已下单|Đang đặt|Naka-order|Dalam pesanan
On line|នៅលើខ្សែ|在产线|Trên chuyền|Nasa linya|Di barisan
Changeover|ការប្តូរម៉ូដ|换款|Chuyển mã|Pagpapalit ng style|Pertukaran gaya
Style|ម៉ូដ|款式|Mã hàng|Estilo|Gaya
Undo|មិនធ្វើវិញ|撤销|Hoàn tác|I-undo|Buat asal
Stock check|ពិនិត្យស្តុក|库存核对|Kiểm tra tồn kho|Pagsusuri ng stock|Semakan stok
· open requests vs machine warehouse and style changeovers|· សំណើបើក ធៀបនឹងឃ្លាំងម៉ាស៊ីន និងការប្តូរម៉ូដ|· 未结申请 对比 设备仓库与换款|· yêu cầu đang mở so với kho máy và chuyển mã|· bukas na kahilingan kumpara sa bodega ng makina at pagpapalit ng style|· permintaan terbuka berbanding gudang mesin dan pertukaran gaya
Freed by changeover|បានពីការប្តូរម៉ូដ|换款释放|Có từ chuyển mã|Mula sa pagpapalit ng style|Daripada pertukaran gaya
YAI|YAI|YAI|YAI|YAI|YAI
YAI says|YAI ណែនាំ|YAI 建议|YAI đề xuất|Sabi ng YAI|Cadangan YAI
Every open request is covered from the warehouse or a changeover.|សំណើបើកទាំងអស់មានម៉ាស៊ីនពីឃ្លាំង ឬការប្តូរម៉ូដ។|所有未结申请均由仓库或换款覆盖。|Mọi yêu cầu đang mở đã có máy từ kho hoặc chuyển mã.|Lahat ng bukas na kahilingan ay sakop ng bodega o pagpapalit ng style.|Semua permintaan terbuka dipenuhi dari gudang atau pertukaran gaya.
Show short types only|បង្ហាញតែប្រភេទដែលខ្វះ|只显示短缺机型|Chỉ hiện loại thiếu|Ipakita lang ang kulang na uri|Tunjuk jenis yang kurang sahaja
Show all machine types|បង្ហាញប្រភេទម៉ាស៊ីនទាំងអស់|显示全部机型|Hiện tất cả loại máy|Ipakita lahat ng uri ng makina|Tunjuk semua jenis mesin
lasting gap|ខ្វះយូរ|长期缺口|thiếu lâu dài|pangmatagalang kakulangan|kekurangan berpanjangan
fast, 2–3 days|លឿន ២–៣ ថ្ងៃ|快，2–3 天|nhanh, 2–3 ngày|mabilis, 2–3 araw|cepat, 2–3 hari
style run only|សម្រាប់ម៉ូដនេះតែប៉ុណ្ណោះ|仅本款生产期|chỉ cho đợt mã hàng này|para sa takbo ng style lang|untuk tempoh gaya ini sahaja
Create PR|បង្កើត PR|创建请购单|Tạo PR|Gumawa ng PR|Cipta PR
By line & style|តាមខ្សែ និងម៉ូដ|按产线与款式|Theo chuyền & mã hàng|Ayon sa linya at style|Ikut barisan & gaya
↺ Reset demo|↺ កំណត់ឡើងវិញ|↺ 重置演示|↺ Đặt lại demo|↺ I-reset ang demo|↺ Set semula demo
New machine request — by style|សំណើម៉ាស៊ីនថ្មី — តាមម៉ូដ|新设备申请 — 按款式|Yêu cầu máy mới — theo mã hàng|Bagong kahilingan ng makina — ayon sa style|Permintaan mesin baharu — ikut gaya
Running now|កំពុងដេរឥឡូវ|当前生产|Đang chạy|Tumatakbo ngayon|Sedang berjalan
completes|បញ្ចប់|完成|xong|matatapos|siap
Machines for this style|ម៉ាស៊ីនសម្រាប់ម៉ូដនេះ|本款所需设备|Máy cho mã hàng này|Mga makina para sa style na ito|Mesin untuk gaya ini
Style machine list (operation breakdown, demo)|បញ្ជីម៉ាស៊ីនតាមម៉ូដ (ការបំបែកប្រតិបត្តិការ សាកល្បង)|款式设备清单（工序分解，演示）|Danh sách máy theo mã hàng (phân tích công đoạn, demo)|Listahan ng makina ng style (operation breakdown, demo)|Senarai mesin gaya (pecahan operasi, demo)
This line's machine requests|សំណើម៉ាស៊ីនរបស់ខ្សែនេះ|本线设备申请|Yêu cầu máy của chuyền này|Mga kahilingan ng makina ng linyang ito|Permintaan mesin barisan ini
To request|ត្រូវស្នើ|待申请|Cần yêu cầu|Hihilingin|Perlu diminta
Style needs|ម៉ូដត្រូវការ|款式需求|Mã hàng cần|Kailangan ng style|Keperluan gaya
In line now|នៅលើខ្សែឥឡូវ|产线现有|Đang có trên chuyền|Nasa linya ngayon|Di barisan sekarang
Already requested|បានស្នើរួច|已申请|Đã yêu cầu|Nahiling na|Sudah diminta
free in warehouse|ទំនេរក្នុងឃ្លាំង|仓库空闲|rảnh trong kho|libre sa bodega|kosong dalam gudang
Type or pick a style to see its machines.|វាយ ឬជ្រើសម៉ូដ ដើម្បីមើលម៉ាស៊ីន។|输入或选择款式以查看所需设备。|Nhập hoặc chọn mã hàng để xem máy.|I-type o pumili ng style para makita ang mga makina.|Taip atau pilih gaya untuk melihat mesinnya.
Short after warehouse and idle machines — YAI picks rent or buy once the request is in|ខ្វះក្រោយពីឃ្លាំង និងម៉ាស៊ីនទំនេរ — YAI ជ្រើសជួល ឬទិញ ពេលសំណើចូល|仓库与闲置设备之后仍短缺 — 申请提交后 YAI 判断租或买|Thiếu sau kho và máy rảnh — YAI chọn thuê hay mua khi gửi yêu cầu|Kulang pa matapos ang bodega at idle na makina — pipili ang YAI ng upa o bili kapag naipasok|Kurang selepas gudang dan mesin terbiar — YAI pilih sewa atau beli selepas permintaan dihantar
Reserved in the machine warehouse|បានកក់ក្នុងឃ្លាំងម៉ាស៊ីន|已在设备仓库预留|Đã giữ trong kho máy|Nakareserba sa bodega ng makina|Ditempah dalam gudang mesin
Free in the machine warehouse|ទំនេរក្នុងឃ្លាំងម៉ាស៊ីន|设备仓库有空闲|Còn trống trong kho máy|Libre sa bodega ng makina|Kosong dalam gudang mesin
Needed for one style run only (< 60 days) — rent|ត្រូវការតែមួយម៉ូដ (< ៦០ ថ្ងៃ) — ជួល|仅本款需要（< 60 天）— 租|Chỉ cần cho một mã hàng (< 60 ngày) — thuê|Para sa isang style lang (< 60 araw) — upa|Untuk satu gaya sahaja (< 60 hari) — sewa
Demo reset — PRs, borrows and new requests from this page removed|កំណត់ឡើងវិញ — PR ការខ្ចី និងសំណើថ្មីពីទំព័រនេះត្រូវបានលុប|演示已重置 — 已删除本页创建的请购单、借用和新申请|Đã đặt lại — xóa PR, mượn và yêu cầu mới từ trang này|Na-reset — tinanggal ang PR, hiram at bagong kahilingan mula sa pahinang ito|Demo diset semula — PR, pinjaman dan permintaan baharu dari halaman ini dibuang
buy|ទិញ|购买|mua|bili|beli
rent|ជួល|租用|thuê|upa|sewa
Undone|បានមិនធ្វើវិញ|已撤销|Đã hoàn tác|Na-undo|Dibuat asal
Pick the style|ជ្រើសម៉ូដ|请选择款式|Chọn mã hàng|Pumili ng style|Pilih gaya
Nothing to request — the line already has these machines|គ្មានអ្វីត្រូវស្នើ — ខ្សែមានម៉ាស៊ីនទាំងនេះរួចហើយ|无需申请 — 产线已有这些设备|Không cần yêu cầu — chuyền đã có các máy này|Walang hihilingin — mayroon na ang linya ng mga makinang ito|Tiada untuk diminta — barisan sudah ada mesin ini
Account menu|ម៉ឺនុយគណនី|账户菜单|Menu tài khoản|Menu ng account|Menu akaun
1 · Machine board by section|1 · ក្តារម៉ាស៊ីនតាមផ្នែក|1 · 按区域的设备看板|1 · Bảng máy theo khu|1 · Board ng makina ayon sa seksyon|1 · Papan mesin mengikut bahagian
machine types only, no location|តែប្រភេទម៉ាស៊ីន គ្មានទីតាំង|仅显示机型，不显示位置|chỉ loại máy, không vị trí|uri ng makina lang, walang lokasyon|jenis mesin sahaja, tiada lokasi
in use|កំពុងប្រើ|在用|đang dùng|ginagamit|digunakan
new need|ត្រូវការថ្មី|新需求|cần mới|bagong kailangan|keperluan baharu
stock|ស្តុក|库存|tồn kho|stock|stok
reserved|បានកក់|已预留|đã giữ|nakareserba|ditempah
free stock · reserved for requests|ស្តុកទំនេរ · កក់សម្រាប់សំណើ|空闲库存 · 为申请预留|tồn kho trống · giữ cho yêu cầu|libreng stock · nakareserba sa request|stok bebas · ditempah untuk permintaan
waiting repair + repairing|រង់ចាំជួសជុល + កំពុងជួសជុល|待维修 + 维修中|chờ sửa + đang sửa|naghihintay + inaayos|menunggu baiki + sedang dibaiki
2 · Total in use and next requirement|2 · សរុបកំពុងប្រើ និងតម្រូវការបន្ទាប់|2 · 在用总数与后续需求|2 · Tổng đang dùng và nhu cầu tiếp theo|2 · Kabuuang ginagamit at susunod na kailangan|2 · Jumlah digunakan dan keperluan seterusnya
by style changeover date · click a row to decide it with the PA|តាមថ្ងៃប្តូរម៉ូដ · ចុចជួរដើម្បីសម្រេចជាមួយ PA|按换款日期 · 点击一行与 PA 一起决定|theo ngày chuyển mã · bấm dòng để quyết định cùng PA|ayon sa petsa ng palit-estilo · i-click ang row para magdesisyon kasama ang PA|ikut tarikh tukar gaya · klik baris untuk putuskan dengan PA
In use|កំពុងប្រើ|在用|Đang dùng|Ginagamit|Digunakan
Next need|តម្រូវការបន្ទាប់|下次需求|Cần tiếp theo|Susunod na kailangan|Keperluan seterusnya
Then|បន្ទាប់មក|再之后|Sau đó|Pagkatapos|Kemudian
Inside factory|ក្នុងរោងចក្រ|厂内可用|Trong nhà máy|Sa loob ng pabrika|Dalam kilang
Gap|ខ្វះ|缺口|Thiếu|Kulang|Kekurangan
Covered|គ្រប់គ្រាន់|已满足|Đủ|Sapat|Mencukupi
Planned|បានគ្រោង|已计划|Đã lên kế hoạch|Naka-plano|Dirancang
on order|កំពុងបញ្ជាទិញ|已下单|đang đặt|naka-order|dalam pesanan
Show machine types with a need only|បង្ហាញតែប្រភេទដែលត្រូវការ|只显示有需求的机型|Chỉ hiện loại máy có nhu cầu|Ipakita lang ang may kailangan|Tunjuk jenis yang ada keperluan sahaja
3 · Decide with YTM PA|3 · សម្រេចជាមួយ YTM PA|3 · 与 YTM PA 一起决定|3 · Quyết định cùng YTM PA|3 · Magdesisyon kasama ang YTM PA|3 · Putuskan dengan YTM PA
the decision saves into the plan|ការសម្រេចរក្សាទុកក្នុងផែនការ|决定会保存到计划|quyết định được lưu vào kế hoạch|nai-save ang desisyon sa plano|keputusan disimpan dalam pelan
4 · Weekly machine adding plan|4 · ផែនការបន្ថែមម៉ាស៊ីនប្រចាំសប្តាហ៍|4 · 每周加机计划|4 · Kế hoạch thêm máy theo tuần|4 · Lingguhang plano ng dagdag na makina|4 · Pelan tambah mesin mingguan
from the decisions · types covered inside the factory are added automatically|ពីការសម្រេច · ប្រភេទដែលគ្រប់ក្នុងរោងចក្របញ្ចូលដោយស្វ័យប្រវត្តិ|来自决定 · 厂内可满足的机型自动加入|từ các quyết định · loại máy đủ trong nhà máy tự thêm|mula sa mga desisyon · awtomatikong idinadagdag ang sapat sa loob|daripada keputusan · jenis yang cukup dalam kilang ditambah automatik
Raised|បានបង្កើត|已提交|Đã tạo|Nagawa|Dibuat
Generate purchase request|បង្កើតសំណើទិញ|生成采购申请|Tạo đề nghị mua|Gumawa ng purchase request|Jana permintaan pembelian
Week|សប្តាហ៍|周|Tuần|Linggo|Minggu
Internal|ផ្ទៃក្នុង|内部|Nội bộ|Sa loob|Dalaman
Cost|ថ្លៃ|费用|Chi phí|Gastos|Kos
Still to decide|នៅត្រូវសម្រេច|待决定|Còn phải quyết định|Dedesisyunan pa|Belum diputuskan
machines — decide them in the chat to fill the plan|ម៉ាស៊ីន — សម្រេចក្នុងការជជែកដើម្បីបំពេញផែនការ|台 — 在对话中决定以完成计划|máy — quyết định trong chat để hoàn thành kế hoạch|makina — magdesisyon sa chat para mapuno ang plano|mesin — putuskan dalam sembang untuk mengisi pelan
5 · Request list|5 · បញ្ជីសំណើ|5 · 申请清单|5 · Danh sách yêu cầu|5 · Listahan ng request|5 · Senarai permintaan
every machine request with its station, mechanic and stock|សំណើម៉ាស៊ីនទាំងអស់ ជាមួយស្ថានីយ ជាង និងស្តុក|每个设备申请及其工位、机修和库存|mọi yêu cầu máy với vị trí, thợ và tồn kho|bawat request ng makina kasama ang istasyon, mekaniko at stock|setiap permintaan mesin dengan stesen, mekanik dan stok
Hide ▲|លាក់ ▲|收起 ▲|Ẩn ▲|Itago ▲|Sembunyi ▲
Show ▼|បង្ហាញ ▼|展开 ▼|Hiện ▼|Ipakita ▼|Tunjuk ▼
Decide rent or buy first|សូមសម្រេចជួល ឬទិញជាមុន|请先决定租用或购买|Hãy quyết định thuê hoặc mua trước|Magdesisyon muna kung upa o bili|Putuskan sewa atau beli dahulu
Demo reset — decisions, PRs, borrows and new requests from this page removed|កំណត់សាកល្បងឡើងវិញ — ការសម្រេច PR ការខ្ចី និងសំណើថ្មីត្រូវបានលុប|演示已重置 — 已删除本页的决定、请购单、借用和新申请|Đã đặt lại demo — xóa quyết định, PR, máy mượn và yêu cầu mới|Na-reset ang demo — tinanggal ang mga desisyon, PR, hiram at bagong request|Demo diset semula — keputusan, PR, pinjaman dan permintaan baharu dibuang
Flat-seamer 4N6T|ម៉ាស៊ីនអោបអំបោះ៦ 4N6T|四针六线 4N6T|Máy 4 kim 6 chỉ 4N6T|Flat-seamer 4N6T|Flat-seamer 4N6T
Bartack|ម៉ាស៊ីនសាប់|打枣|Đính bọ|Bartack|Bartack
Flatlock|ថ្នេរញឹក|密缝|Flatlock|Flatlock|Flatlock
Coverstitch small|អូសក្បាលតូច|小头冚车|Viền nhỏ|Coverstitch maliit|Coverstitch kecil
Coverstitch hemming|អូសជៀជើង|切刀冚车|Viền lai|Coverstitch hemming|Coverstitch kelim
Coverstitch|ម៉ាស៊ីនអូស|冚车|Máy viền|Coverstitch|Coverstitch
Coverstitch flat-bed|អូសម៉ាលី|拉冚车|Viền bàn phẳng|Coverstitch flat-bed|Coverstitch rata
Overlock 4T small|ផុងអំបោះ៤ ក្បាលតូច|四线小嘴钑骨|Vắt sổ 4 chỉ nhỏ|Overlock 4T maliit|Obras 4T kecil
Overlock 3T small|ផុងអំបោះ៣ ក្បាលតូច|三线小嘴钑骨|Vắt sổ 3 chỉ nhỏ|Overlock 3T maliit|Obras 3T kecil
Overlock 4T|ផុងអំបោះ៤|四线钑骨|Vắt sổ 4 chỉ|Overlock 4T|Obras 4T
Overlock 5T|ផុងអំបោះ៥|五线钑骨|Vắt sổ 5 chỉ|Overlock 5T|Obras 5T
Lockstitch anti-nest|ម្ជុលមួយសំបុក|平车防鸟巢|Máy 1 kim chống rối|Lockstitch anti-nest|Jahitan kunci anti-sarang
Lockstitch trimmer|ម្ជុល១ មានកាំបិត|带刀单针平车|Máy 1 kim xén|Lockstitch trimmer|Jahitan kunci pemotong
Zigzag|ស៊ីសាក់|人字车|Zigzag|Zigzag|Zigzag
Lockstitch 2N|ម្ជុល២|双针平车|Máy 2 kim|Lockstitch 2N|Jahitan kunci 2 jarum
Lockstitch 1N|ម្ជុល១|平车|Máy 1 kim|Lockstitch 1N|Jahitan kunci 1 jarum
Buttonhole|ស្រេះរន្ធឡេវ|钮门车|Thùa khuy|Buttonhole|Lubang butang
Button sewing|វាយឡេវ|钉钮机|Đính nút|Button sewing|Jahit butang
Waistband multi-needle|អូសចង្កេះ|裤头车|Máy lưng nhiều kim|Waistband multi-needle|Pinggang berbilang jarum
Blind stitch|ឆឹត|挑脚车|Vắt lai|Blind stitch|Jahitan buta
Chainstitch 2N|ផ្កាដូងម្ជុល២|双针锁链|Móc xích 2 kim|Chainstitch 2N|Rantai 2 jarum
Elastic joining|ដេរកៅស៊ូអូតូ|自动接橡筋|Nối thun|Elastic joining|Sambung getah
`;

const LANG_IX = { km: 1, zh: 2, vi: 3, tl: 4, ms: 5 };
const DICT = new Map();
(RAW + STOCK_RAW + SHOP_RAW).split("\n").forEach((l) => { const p = l.split("|"); if (p.length === 6) DICT.set(p[0].trim(), p.map((x) => x.trim())); });
// machine names and types from the master data (Khmer and Chinese are part of it)
SUBTYPES.forEach((x) => { if (!DICT.has(x.en)) DICT.set(x.en, [x.en, x.km, x.zh, x.en, x.en, x.en]); });
TYPES.forEach((x) => { if (!DICT.has(x.en)) DICT.set(x.en, [x.en, x.km, x.zh, x.en, x.en, x.en]); });
// Khmer names shown under codes (subtypes, buildings) also follow the language
SUBTYPES.forEach((x) => { if (x.km && !DICT.has(x.km)) DICT.set(x.km, [x.km, x.km, x.zh, x.en, x.en, x.en]); });
const BZH = { WH: "机器仓库", A: "A 栋", B: "B 栋", C: "C 栋", D: "D 栋", SC: "报废仓库" };
const BVI = { WH: "Kho máy", A: "Tòa nhà A", B: "Tòa nhà B", C: "Tòa nhà C", D: "Tòa nhà D", SC: "Kho phế liệu" };
const BTL = { WH: "Bodega ng makina", A: "Gusali A", B: "Gusali B", C: "Gusali C", D: "Gusali D", SC: "Bodega ng scrap" };
const BMS = { WH: "Gudang mesin", A: "Bangunan A", B: "Bangunan B", C: "Bangunan C", D: "Bangunan D", SC: "Gudang skrap" };
BUILDINGS.forEach((b) => { if (!DICT.has(b.name)) DICT.set(b.name, [b.name, b.name.replace(/\s*[\u4e00-\u9fff][\u4e00-\u9fff\s]*$/, "").trim(), BZH[b.id], BVI[b.id], BTL[b.id], BMS[b.id]]); });
const W = (k) => (DICT.get(k) || []);
// text with numbers in it
const PATTERNS = [
  ...STOCK_PATTERNS, ...SHOP_PATTERNS,
  [/^(Building [A-D]|Machine Warehouse|Scrap Warehouse) · (.+)$/, ["$1 · $2", "$1 · $2", "$1 · $2", "$1 · $2", "$1 · $2"]],
  [/^Short (\d+)$/, ["ខ្វះ $1", "短缺 $1", "Thiếu $1", "Kulang $1", "Kurang $1"]],
  [/^Decide (\d+)$/, ["ត្រូវសម្រេច $1", "待决定 $1", "Cần quyết định $1", "Dedesisyunan $1", "Perlu diputuskan $1"]],
  [/^(\d+) purchase requests raised · see Purchase$/, ["សំណើទិញ $1 បានបង្កើត · មើលការទិញ", "已提交 $1 个采购申请 · 见采购", "Đã tạo $1 đề nghị mua · xem Mua hàng", "$1 purchase request ang nagawa · tingnan ang Pagbili", "$1 permintaan pembelian dibuat · lihat Pembelian"]],
  [/^Running (\S+) · completes (\S+)$/, ["កំពុងដេរ $1 · បញ្ចប់ $2", "生产中 $1 · 完成 $2", "Đang chạy $1 · xong $2", "Tumatakbo $1 · tapos $2", "Berjalan $1 · siap $2"]],
  [/^Start (\d\d\/\d\d\/\d{4})$/, ["ចាប់ផ្តើម $1", "开始 $1", "Bắt đầu $1", "Simula $1", "Mula $1"]],
  [/^Need (\d\d\/\d\d)( · .+)?$/, ["ត្រូវការ $1$2", "需要 $1$2", "Cần $1$2", "Kailangan $1$2", "Perlu $1$2"]],
  [/^\+(\d+) more$/, ["+$1 ទៀត", "还有 $1 条", "+$1 nữa", "+$1 pa", "+$1 lagi"]],
  [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, ["$1 $2", "$2年$1", "$1 $2", "$1 $2", "$1 $2"]],
  [/^Maintenance Calendar · (\S+) (\d{4})$/, ["ប្រតិទិនថែទាំ · $1 $2", "保养日历 · $2 $1", "Lịch bảo trì · $1 $2", "Kalendaryo ng maintenance · $1 $2", "Kalendar penyelenggaraan · $1 $2"]],
  [/^Total tasks: (\d+)$/, ["ការងារសរុប៖ $1", "任务总数：$1", "Tổng công việc: $1", "Kabuuang gawain: $1", "Jumlah tugas: $1"]],
  [/^(\d+) machines$/, ["ម៉ាស៊ីន $1", "$1 台设备", "$1 máy", "$1 makina", "$1 mesin"]],
  [/^(\d+) Units \(100%\)$/, ["$1 គ្រឿង (100%)", "$1 台 (100%)", "$1 máy (100%)", "$1 unit (100%)", "$1 unit (100%)"]],
  [/^(\d+) to warehouse$/, ["$1 ចូលឃ្លាំង", "$1 台入仓", "$1 về kho", "$1 sa bodega", "$1 ke gudang"]],
  [/^(\d+) incoming$/, ["$1 ចូលខ្សែ", "$1 台进线", "$1 vào chuyền", "$1 papasok", "$1 masuk"]],
  [/^Starts (.+)$/, ["ចាប់ផ្តើម $1", "开始 $1", "Bắt đầu $1", "Magsisimula $1", "Bermula $1"]],
  [/^Style changeover (\(\d+\))$/, ["ប្តូរម៉ូដ $1", "换款 $1", "Chuyển mã hàng $1", "Pagpalit ng style $1", "Pertukaran gaya $1"]],
  [/^Waiting (\d+)m$/, ["រង់ចាំ $1នាទី", "等待 $1 分", "Chờ $1p", "Naghihintay $1m", "Menunggu $1m"]],
  [/^Repairing (\d+)m$/, ["កំពុងជួសជុល $1នាទី", "维修中 $1 分", "Đang sửa $1p", "Inaayos $1m", "Dibaiki $1m"]],
  [/^(\d+)d late$/, ["យឺត $1ថ្ងៃ", "逾期 $1 天", "Trễ $1 ngày", "$1 araw huli", "Lewat $1 hari"]],
  [/^(\d)\. (.+)$/, ["$1. $2", "$1. $2", "$1. $2", "$1. $2", "$1. $2"]],
  [/^(\d+) open requests$/, ["សំណើបើក $1", "$1 个未结申请", "$1 yêu cầu đang mở", "$1 bukas na kahilingan", "$1 permintaan terbuka"]],
  [/^(\d+) machines down now$/, ["ម៉ាស៊ីនខូច $1 ឥឡូវនេះ", "当前 $1 台故障", "$1 máy đang hỏng", "$1 makina ang sira ngayon", "$1 mesin rosak sekarang"]],
  [/^(\d+) PM due today \/ late$/, ["PM ដល់ពេល / យឺត $1", "$1 台保养到期/逾期", "$1 PM đến hạn / trễ", "$1 PM due / huli", "$1 PM tiba / lewat"]],
  [/^(\d+) needles issued today$/, ["ម្ជុលចេញថ្ងៃនេះ $1", "今日发针 $1", "$1 kim cấp hôm nay", "$1 karayom naisyu ngayon", "$1 jarum dikeluarkan hari ini"]],
  [/^(\d+) parts below minimum$/, ["គ្រឿង $1 ក្រោមអប្បបរមា", "$1 种备件低于最低", "$1 phụ tùng dưới tối thiểu", "$1 piyesa ang kulang", "$1 alat bawah minimum"]],
  [/^(\d+) purchase requests open$/, ["សំណើទិញបើក $1", "$1 个采购申请未结", "$1 PR đang mở", "$1 bukas na PR", "$1 PR terbuka"]],
  [/^(\d+) machines on (?:sewing )?lines · (\d+) bins$/, ["ម៉ាស៊ីន $1 លើខ្សែ · ធុង $2", "产线 $1 台 · 货位 $2", "$1 máy trên chuyền · $2 ô", "$1 makina sa linya · $2 bin", "$1 mesin di barisan · $2 tong"]],
  [/^Blocks & bins · machine types · users$/, ["ប្លុក និងធុង · ប្រភេទម៉ាស៊ីន · អ្នកប្រើ", "区块与货位 · 设备类型 · 用户", "Khối & ô · loại máy · người dùng", "Blocks at bins · uri ng makina · users", "Blok & tong · jenis mesin · pengguna"]],
  [/^Showing (\d+) to (\d+) of (\d+) results$/, ["បង្ហាញ $1 ដល់ $2 នៃ $3", "显示第 $1 至 $2 条，共 $3 条", "Hiển thị $1 đến $2 / $3", "Ipinapakita $1 hanggang $2 ng $3", "Paparan $1 hingga $2 daripada $3"]],
  [/^(\d+) \/ page$/, ["$1 / ទំព័រ", "$1 条/页", "$1 / trang", "$1 / pahina", "$1 / halaman"]],
  [/^Line (\d+)$/, ["ក្រុមដេរ $1", "$1 线", "Chuyền $1", "Linya $1", "Barisan $1"]],
  [/^Building ([A-D])$/, ["អគារ $1", "$1 栋", "Tòa nhà $1", "Gusali $1", "Bangunan $1"]],
  [/^Machine Warehouse ([A-C])$/, ["ឃ្លាំងម៉ាស៊ីន $1", "机器仓库 $1", "Kho máy $1", "Bodega ng makina $1", "Gudang mesin $1"]],
  [/^(\d+) machines down · tap a row to act$/, ["ម៉ាស៊ីនខូច $1 · ចុចជួរដើម្បីធ្វើការ", "$1 台故障 · 点击行处理", "$1 máy hỏng · chạm dòng để xử lý", "$1 sirang makina · i-tap ang row", "$1 mesin rosak · ketik baris"]],
  [/^(.+) → today · (\d+) repair tickets · (\d+) machines$/, ["$1 → ថ្ងៃនេះ · សំបុត្រជួសជុល $2 · ម៉ាស៊ីន $3", "$1 → 今天 · 维修单 $2 · 机器 $3", "$1 → hôm nay · $2 phiếu sửa · $3 máy", "$1 → ngayon · $2 tiket · $3 makina", "$1 → hari ini · $2 tiket · $3 mesin"]],
  [/^\((\d+) min\)$/, ["($1 នាទី)", "（$1 分钟）", "($1 phút)", "($1 min)", "($1 min)"]],
  [/^(\d+) Units$/, ["$1 គ្រឿង", "$1 台", "$1 máy", "$1 unit", "$1 unit"]],
  [/^(\d+) machines$/, ["ម៉ាស៊ីន $1", "$1 台机器", "$1 máy", "$1 makina", "$1 mesin"]],
  [/^Station (.+)$/, ["ស្ថានីយ $1", "工位 $1", "Vị trí $1", "Istasyon $1", "Stesen $1"]],
  [/^Add bin to (.+)$/, ["បន្ថែមធុងទៅ $1", "为 $1 添加货位", "Thêm ô vào $1", "Magdagdag ng bin sa $1", "Tambah tong ke $1"]],
  [/^Maintenance for (.+)$/, ["ថែទាំសម្រាប់ $1", "$1 保养", "Bảo trì ngày $1", "Maintenance para sa $1", "Penyelenggaraan untuk $1"]],
  [/^Layout — (.+)$/, ["ប្លង់ — $1", "布局 — $1", "Sơ đồ — $1", "Layout — $1", "Susun atur — $1"]],
  [/^Completed \((\d+)% Gain\)$/, ["បានបញ្ចប់ ($1% ចំណេញ)", "已完成（收益 $1%）", "Hoàn thành (lợi $1%)", "Tapos ($1% gain)", "Selesai ($1% faedah)"]],
  [/^Open tickets \((\d+)\)$/, ["សំបុត្របើក ($1)", "未结维修单（$1）", "Phiếu mở ($1)", "Bukas na tiket ($1)", "Tiket terbuka ($1)"]],
  [/^View Issues (\d+)$/, ["មើលបញ្ហា $1", "查看问题 $1", "Xem sự cố $1", "Tingnan ang isyu $1", "Lihat isu $1"]],
  [/^(.+) — layout & machines$/, ["$1 — ប្លង់ និងម៉ាស៊ីន", "$1 — 布局与机器", "$1 — sơ đồ & máy", "$1 — layout at makina", "$1 — susun atur & mesin"]],
  [/^Edit bin (.+)$/, ["កែធុង $1", "编辑货位 $1", "Sửa ô $1", "I-edit ang bin $1", "Sunting tong $1"]],
  [/^(.+) · (Line \d+|Machine Warehouse [A-C]|Spare Area|Cutting|Heat Transfer|Packing|Sample Room|QA Room|Utility|Scrap)(?: (\S+))?$/, ["$1 · $2 $3", "$1 · $2 $3", "$1 · $2 $3", "$1 · $2 $3", "$1 · $2 $3"]],
  [/^(\S+) stands idle on (Line \d+) — borrow it$/, ["$1 ទំនេរនៅ $2 — ខ្ចីវា", "$1 在 $2 闲置 — 借用", "$1 đang rảnh ở $2 — mượn máy này", "$1 ay idle sa $2 — hiramin ito", "$1 terbiar di $2 — pinjam"]],
  [/^Freed when (Line \d+) changes style on (\S+)$/, ["ទំនេរពេល $1 ប្តូរម៉ូដនៅ $2", "$1 于 $2 换款时释放", "Có khi $1 chuyển mã ngày $2", "Malalaya kapag nagpalit ng style ang $1 sa $2", "Dikosongkan apabila $1 tukar gaya pada $2"]],
  [/^Needed in (\d+) day\(s\) — renting is fastest \(2–3 days\)$/, ["ត្រូវការក្នុង $1 ថ្ងៃ — ជួលលឿនបំផុត (២–៣ ថ្ងៃ)", "$1 天内需要 — 租最快（2–3 天）", "Cần trong $1 ngày — thuê nhanh nhất (2–3 ngày)", "Kailangan sa loob ng $1 araw — pinakamabilis ang upa (2–3 araw)", "Perlu dalam $1 hari — sewa paling cepat (2–3 hari)"]],
  [/^Rent covers the peak of this style run \(< 60 days\); (\d+) bought for the lasting gap$/, ["ជួលសម្រាប់ពេលខ្វះខ្លាំងនៃម៉ូដនេះ (< ៦០ ថ្ងៃ); ទិញ $1 សម្រាប់ការខ្វះយូរ", "租用覆盖本款高峰（< 60 天）；购买 $1 台补长期缺口", "Thuê cho cao điểm mã hàng này (< 60 ngày); mua $1 cho thiếu lâu dài", "Upa para sa peak ng style na ito (< 60 araw); bibili ng $1 para sa pangmatagalang kulang", "Sewa untuk puncak gaya ini (< 60 hari); beli $1 untuk kekurangan berpanjangan"]],
  [/^Short on (\d+) lines \/ (\d+) styles — a lasting gap \(3\+ months\): buy$/, ["ខ្វះលើ $1 ខ្សែ / $2 ម៉ូដ — ខ្វះយូរ (៣+ ខែ)៖ ទិញ", "$1 条线 / $2 个款式短缺 — 长期缺口（3 个月以上）：购买", "Thiếu ở $1 chuyền / $2 mã hàng — thiếu lâu dài (3+ tháng): mua", "Kulang sa $1 linya / $2 style — pangmatagalan (3+ buwan): bili", "Kurang di $1 barisan / $2 gaya — kekurangan berpanjangan (3+ bulan): beli"]],
  [/^Purchase request (\S+) raised$/, ["សំណើទិញ $1 បានបង្កើត", "已提交请购单 $1", "Đã tạo đề nghị mua $1", "Nagawa ang purchase request $1", "Permintaan belian $1 dicipta"]],
  [/^Rent request (\S+) raised$/, ["សំណើជួល $1 បានបង្កើត", "已提交租赁申请 $1", "Đã tạo yêu cầu thuê $1", "Nagawa ang rent request $1", "Permintaan sewa $1 dicipta"]],
  [/^Borrowed from (Line \d+)$/, ["បានខ្ចីពី $1", "借自 $1", "Mượn từ $1", "Hiniram mula sa $1", "Dipinjam dari $1"]],
  [/^(\S+) raised — (buy|rent) (\d+) × (\S+) · see Purchase$/, ["$1 បានបង្កើត — $2 $3 × $4 · មើលការទិញ", "$1 已提交 — $2 $3 × $4 · 见采购", "Đã tạo $1 — $2 $3 × $4 · xem Mua hàng", "Nagawa ang $1 — $2 $3 × $4 · tingnan ang Pagbili", "$1 dicipta — $2 $3 × $4 · lihat Pembelian"]],
  [/^(\d+) machine requests sent to the mechanics$/, ["សំណើម៉ាស៊ីន $1 បានផ្ញើទៅជាង", "已向机修发送 $1 项设备申请", "Đã gửi $1 yêu cầu máy cho thợ", "$1 kahilingan ng makina ang naipadala sa mekaniko", "$1 permintaan mesin dihantar kepada mekanik"]],
  [/^(\S+) borrowed from (Line \d+) for (Line \d+) (\S+)$/, ["$1 បានខ្ចីពី $2 សម្រាប់ $3 $4", "$1 已从 $2 借给 $3 $4", "Đã mượn $1 từ $2 cho $3 $4", "Hiniram ang $1 mula sa $2 para sa $3 $4", "$1 dipinjam dari $2 untuk $3 $4"]],
  [/^Total: (\d+)$/, ["សរុប៖ $1", "合计：$1", "Tổng: $1", "Kabuuan: $1", "Jumlah: $1"]],
];
export function ytmTr(lang, text) {
  const i = LANG_IX[lang]; if (!i || !text) return text;
  const k = text.trim(); if (!k) return text;
  const hit = W(k)[i];
  let out = hit && hit !== k ? hit : null;
  if (!out) for (const [re, t] of PATTERNS) { const mm = k.match(re); if (mm) { out = t[i - 1].replace(/\$(\d)/g, (_, d) => { const g = mm[+d] || ""; return g ? ytmTr(lang, g) : g; }).trim(); break; } }
  if (!out) return text;
  return text.replace(k, out);
}

// remembers each text node's English source, so a later language (or English) renders from it
const SRC = new WeakMap(); const ASRC = new WeakMap();
const ATTRS = ["placeholder", "title", "aria-label"];
function localize(root, lang) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode; const p = n.parentElement; if (!p) continue;
    if (p.closest("[data-no-i18n]") || p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "TEXTAREA") continue;
    const prev = SRC.get(n); const cur = n.nodeValue || "";
    const src = prev && cur === prev.last ? prev.src : cur;
    const res = lang === "en" ? src : ytmTr(lang, src);
    SRC.set(n, { src, last: res });
    if (res !== cur) n.nodeValue = res;
  }
  root.querySelectorAll("[placeholder],[title],[aria-label]").forEach((el) => {
    if (el.closest("[data-no-i18n]")) return;
    const m = ASRC.get(el) || {};
    ATTRS.forEach((a) => { const cur = el.getAttribute(a); if (cur === null) return; const prev = m[a]; const src = prev && cur === prev.last ? prev.src : cur; const res = lang === "en" ? src : ytmTr(lang, src); m[a] = { src, last: res }; if (res !== cur) el.setAttribute(a, res); });
    ASRC.set(el, m);
  });
}
/** Ref for the YTM root: keeps every YTM word in the site's chosen language. */
export function useYtmI18n(lang) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current; if (!root) return undefined;
    let frame = 0;
    const run = () => { frame = 0; observer.disconnect(); localize(root, lang); observer.observe(root, OPTS); };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(run); };
    const OPTS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };
    const observer = new MutationObserver(schedule);
    observer.observe(root, OPTS); schedule();
    return () => { observer.disconnect(); if (frame) window.cancelAnimationFrame(frame); };
  }, [lang]);
  return ref;
}
