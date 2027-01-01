// CE v2 interface text in the demo's six languages, for the top-bar flags (EN · ខ្មែរ · 中文 · VI · TL · MS).
// One line per phrase: English | Khmer | Chinese | Vietnamese | Tagalog | Malay. A missing column falls
// back to English. Only interface words are here (titles, buttons, pills, table headers, notes); demo data
// (operation names, machine models, codes, people) stays as written. Matching ignores case and any leading
// or trailing symbols / numbers, so "⚡ Auto balance" and "12 machines placed" find their phrase.
const RAW = `
GSD Motion Interpreter|អ្នកបកប្រែចលនា GSD|GSD 动作翻译|Trình dịch động tác GSD|GSD Motion Interpreter|Penterjemah Gerakan GSD
Quick Sew Motion Interpreter|អ្នកបកប្រែចលនា Quick Sew|Quick Sew 动作翻译|Trình dịch động tác Quick Sew|Quick Sew Motion Interpreter|Penterjemah Gerakan Quick Sew
TEST FACTORY Motion Interpreter|អ្នកបកប្រែចលនា TEST FACTORY|TEST FACTORY 动作翻译|Trình dịch động tác TEST FACTORY|TEST FACTORY Motion Interpreter|Penterjemah Gerakan TEST FACTORY
Motion Interpreter|អ្នកបកប្រែចលនា|动作翻译|Trình dịch động tác|Motion Interpreter|Penterjemah Gerakan
A few stitches, stop exactly on the mark|ដេរពីរបីថ្នេរ ឈប់ចំសញ្ញា|车几针，正好停在记号上|Vài mũi, dừng đúng dấu|Ilang tahi, hinto mismo sa marka|Beberapa jahitan, berhenti tepat pada tanda
A few stitches, stop near the mark|ដេរពីរបីថ្នេរ ឈប់ជិតសញ្ញា|车几针，停在记号附近|Vài mũi, dừng gần dấu|Ilang tahi, hinto malapit sa marka|Beberapa jahitan, berhenti dekat tanda
Add a part that is easy to take|បន្ថែមផ្នែកដែលងាយយក|加上一片容易拿的裁片|Thêm một phần dễ lấy|Magdagdag ng parteng madaling kunin|Tambah bahagian yang mudah diambil
Attach|ភ្ជាប់|添加|Đính kèm|Ilakip|Lampirkan
Attach an example|ភ្ជាប់ឧទាហរណ៍|添加示例|Đính kèm ví dụ|Maglakip ng halimbawa|Lampirkan contoh
Backtack with the lever at the end|ដេរថយក្រោយដោយដងឃ្នាស់ នៅចុងថ្នេរ|收尾时用倒缝杆倒针|Lại mũi bằng cần gạt ở cuối|Backtack gamit ang lever sa dulo|Jahit undur dengan tuil di hujung
Body, legs and eyes|ខ្លួន ជើង និងភ្នែក|身体、腿和眼睛|Thân, chân và mắt|Katawan, binti at mata|Badan, kaki dan mata
Bring the part close to its place|យកផ្នែកមកជិតកន្លែង|把裁片放到大概位置|Đưa phần đến gần vị trí|Ilapit ang parte sa lugar nito|Bawa bahagian dekat tempatnya
Choose a picture or a video.|សូមជ្រើសរូបភាព ឬវីដេអូ។|请选择图片或视频。|Hãy chọn ảnh hoặc video.|Pumili ng larawan o video.|Pilih gambar atau video.
Choose pictures or videos under 60 MB.|សូមជ្រើសរូបភាព ឬវីដេអូ ក្រោម 60 MB។|请选择小于 60 MB 的图片或视频。|Hãy chọn ảnh hoặc video dưới 60 MB.|Pumili ng larawan o video na mas mababa sa 60 MB.|Pilih gambar atau video bawah 60 MB.
Code added. Now attach its examples.|បានបន្ថែមកូដ។ ឥឡូវភ្ជាប់ឧទាហរណ៍របស់វា។|代码已添加。现在添加示例。|Đã thêm mã. Giờ hãy đính kèm ví dụ.|Naidagdag ang code. Ilakip na ang mga halimbawa.|Kod ditambah. Sekarang lampirkan contohnya.
Curve and seen, or a narrow place|កោង ហើយមើលឃើញ ឬកន្លែងចង្អៀត|外露弧线，或位置狭窄|Cong và lộ ra, hoặc chỗ hẹp|Kurbada at kita, o makitid na lugar|Lengkung dan nampak, atau tempat sempit
Cut parts out of a chain|កាត់ផ្នែកដែលដេរតគ្នាឱ្យដាច់|剪开连在一起的裁片|Cắt rời các phần nối chuỗi|Putulin ang magkakadugtong na parte|Potong bahagian daripada rantaian
Deleted|បានលុប|已删除|Đã xóa|Nabura|Dipadam
Drag your videos or pictures here, or press Attach. 10 seconds at most for each.|អូសវីដេអូ ឬរូបភាពមកទីនេះ ឬចុច ភ្ជាប់។ យ៉ាងច្រើន ១០ វិនាទីសម្រាប់មួយ។|把视频或图片拖到这里，或点“添加”。每个最多 10 秒。|Kéo video hoặc ảnh vào đây, hoặc bấm Đính kèm. Mỗi cái tối đa 10 giây.|I-drag dito ang mga video o larawan, o pindutin ang Ilakip. Hanggang 10 segundo bawat isa.|Seret video atau gambar ke sini, atau tekan Lampirkan. Paling lama 10 saat setiap satu.
End here|ចប់ត្រង់នេះ|到这里结束|Kết thúc ở đây|Tapusin dito|Tamat di sini
Example attached|បានភ្ជាប់ឧទាហរណ៍|示例已添加|Đã đính kèm ví dụ|Nailakip ang halimbawa|Contoh dilampirkan
# attached|បានភ្ជាប់ #|已添加 # 个|Đã đính kèm #|# ang nailakip|# dilampirkan
Examples the AI looks at|ឧទាហរណ៍ដែល AI មើល|AI 学习的示例|Ví dụ cho AI xem|Mga halimbawang tinitingnan ng AI|Contoh yang dilihat AI
Fatigue %|អស់កម្លាំង %|疲劳 %|Mệt mỏi %|Pagod %|Keletihan %
Fold and open|បត់ និងលាត|折叠与展开|Gấp và mở|Tiklop at buka|Lipat dan buka
Give the part to the other hand|ហុចផ្នែកទៅដៃម្ខាងទៀត|把裁片交给另一只手|Chuyển phần sang tay kia|Ibigay ang parte sa kabilang kamay|Beri bahagian ke tangan satu lagi
Hard seam|ថ្នេរពិបាក|难缝的缝|Đường may khó|Mahirap na tahi|Jahitan sukar
Hold the part better|កាន់ផ្នែកឱ្យបានល្អជាង|把裁片拿得更稳|Cầm phần chắc hơn|Hawakan nang mas maayos ang parte|Pegang bahagian dengan lebih baik
How does it stop?|ឈប់យ៉ាងដូចម្តេច?|怎样停下？|Dừng như thế nào?|Paano ito humihinto?|Bagaimana ia berhenti?
How hard is the seam?|ថ្នេរពិបាកប៉ុណ្ណា?|这条缝有多难？|Đường may khó đến đâu?|Gaano kahirap ang tahi?|Sejauh mana sukarnya jahitan?
How many times|ប៉ុន្មានដង|多少次|Bao nhiêu lần|Ilang beses|Berapa kali
Import from Excel|នាំចូលពី Excel|从 Excel 导入|Nhập từ Excel|I-import mula sa Excel|Import dari Excel
Kept in this browser. Not sent to the AI server yet.|រក្សាទុកក្នុងកម្មវិធីរុករកនេះ។ មិនទាន់ផ្ញើទៅម៉ាស៊ីនមេ AI ទេ។|保存在此浏览器中，还没有发送到 AI 服务器。|Lưu trong trình duyệt này. Chưa gửi đến máy chủ AI.|Nasa browser na ito. Hindi pa naipapadala sa AI server.|Disimpan dalam pelayar ini. Belum dihantar ke pelayan AI.
Line up and adjust|តម្រឹម និងកែតម្រូវ|对齐与调整|Căn và chỉnh|Ihanay at ayusin|Selaras dan laras
Look at the work|មើលការងារ|看裁片|Nhìn sản phẩm|Tingnan ang gawa|Lihat kerja
Machine delay %|ម៉ាស៊ីនយឺត %|机器延误 %|Trễ máy %|Antala ng makina %|Kelewatan mesin %
Machine handling|ការប្រើម៉ាស៊ីន|操作机器|Thao tác máy|Paghawak ng makina|Kendali mesin
My own video or picture|វីដេអូ ឬរូបភាពរបស់ខ្ញុំ|我自己的视频或图片|Video hoặc ảnh của tôi|Sarili kong video o larawan|Video atau gambar saya
Name and times|ឈ្មោះ និងពេលវេលា|名称与时间|Tên và thời gian|Pangalan at oras|Nama dan masa
No codes here yet. Add them one by one, or copy the list from Excel. On the GSD page you can also write this standard's code beside each motion.|មិនទាន់មានកូដនៅទីនេះទេ។ បន្ថែមម្តងមួយៗ ឬចម្លងបញ្ជីពី Excel។ នៅទំព័រ GSD អ្នកក៏អាចសរសេរកូដរបស់ស្តង់ដារនេះ ក្បែរចលនានីមួយៗបាន។|这里还没有代码。可以逐个添加，或从 Excel 复制列表。在 GSD 页面，也可以在每个动作旁写上这个标准的代码。|Chưa có mã. Thêm từng mã, hoặc sao chép danh sách từ Excel. Ở trang GSD, bạn cũng có thể ghi mã của tiêu chuẩn này cạnh mỗi động tác.|Wala pang code dito. Idagdag isa-isa, o kopyahin ang listahan mula sa Excel. Sa pahina ng GSD, puwede ring isulat ang code ng standard na ito sa tabi ng bawat galaw.|Belum ada kod di sini. Tambah satu demi satu, atau salin senarai dari Excel. Di halaman GSD, anda juga boleh tulis kod piawaian ini di sebelah setiap gerakan.
No codes yet|មិនទាន់មានកូដ|还没有代码|Chưa có mã|Wala pang code|Belum ada kod
No sewing code yet|មិនទាន់មានកូដដេរ|还没有车缝代码|Chưa có mã may|Wala pang code sa pananahi|Belum ada kod jahitan
No time yet. Attach a video or type a time.|មិនទាន់មានពេលវេលា។ ភ្ជាប់វីដេអូ ឬវាយពេលវេលា។|还没有时间。请添加视频或输入时间。|Chưa có thời gian. Đính kèm video hoặc nhập thời gian.|Wala pang oras. Maglakip ng video o mag-type ng oras.|Belum ada masa. Lampirkan video atau taip masa.
Normal speed|ល្បឿនធម្មតា|正常速度|Tốc độ thường|Normal na bilis|Kelajuan biasa
One step|ជំហានមួយ|走一步|Một bước|Isang hakbang|Satu langkah
Open the example|បើកឧទាហរណ៍|打开示例|Mở ví dụ|Buksan ang halimbawa|Buka contoh
Open the part and lay it out|លាតផ្នែក ហើយដាក់ឱ្យរាប|展开裁片并放平|Mở phần và trải ra|Ibuka ang parte at ilatag|Buka bahagian dan hamparkan
Our own estimate, built from basic motions. Attach videos to measure it, or type your licensed time.|ការប៉ាន់ស្មានរបស់យើង ផ្សំពីចលនាមូលដ្ឋាន។ ភ្ជាប់វីដេអូដើម្បីវាស់ ឬវាយពេលវេលាដែលមានអាជ្ញាប័ណ្ណរបស់អ្នក។|这是我们由基本动作组成的估算。添加视频来测量，或输入贵公司获授权的时间。|Ước tính của chúng tôi, ghép từ động tác cơ bản. Đính kèm video để đo, hoặc nhập thời gian có bản quyền của bạn.|Sarili naming tantiya, mula sa mga batayang galaw. Maglakip ng video para sukatin, o i-type ang lisensiyado ninyong oras.|Anggaran kami sendiri, dibina daripada gerakan asas. Lampirkan video untuk mengukur, atau taip masa berlesen anda.
Our own time: the average of the examples. Type your licensed time over it.|ពេលវេលារបស់យើង៖ មធ្យមភាគនៃឧទាហរណ៍។ អ្នកអាចវាយពេលវេលាដែលមានអាជ្ញាប័ណ្ណពីលើ។|我们自己的时间：示例的平均值。可输入贵公司获授权的时间来替换。|Thời gian của chúng tôi: trung bình các ví dụ. Bạn có thể nhập thời gian có bản quyền.|Sarili naming oras: average ng mga halimbawa. Puwedeng palitan ng lisensiyado ninyong oras.|Masa kami sendiri: purata contoh. Taip masa berlesen anda untuk menggantikannya.
AI video: # TMU|វីដេអូ AI៖ # TMU|AI 视频：# TMU|Video AI: # TMU|AI video: # TMU|Video AI: # TMU
Personal %|ផ្ទាល់ខ្លួន %|个人 %|Cá nhân %|Personal %|Peribadi %
Place both ends of the part exactly|ដាក់ចុងទាំងពីរឱ្យចំកន្លែង|准确放好裁片两端|Đặt chính xác cả hai đầu|Ilagay nang eksakto ang dalawang dulo|Letak kedua-dua hujung dengan tepat
Play the video and mark where the motion starts and ends.|ចាក់វីដេអូ ហើយសម្គាល់កន្លែងដែលចលនាចាប់ផ្តើម និងចប់។|播放视频，标出动作的开始和结束。|Phát video và đánh dấu chỗ động tác bắt đầu và kết thúc.|I-play ang video at markahan kung saan nagsisimula at natatapos ang galaw.|Mainkan video dan tandakan di mana gerakan bermula dan tamat.
Practice figures. Type your company's own rates.|តួលេខសម្រាប់ហាត់។ សូមវាយអត្រារបស់ក្រុមហ៊ុនអ្នក។|练习用数字。请输入贵公司自己的比率。|Số liệu thực hành. Hãy nhập tỷ lệ của công ty bạn.|Pang-ensayong numero. I-type ang sariling rate ng kumpanya.|Angka latihan. Taip kadar syarikat anda sendiri.
Press a crease with the fingers|សង្កត់ស្នាមបត់ដោយម្រាមដៃ|用手指压出折痕|Miết nếp gấp bằng ngón tay|Idiin ang tupi gamit ang mga daliri|Tekan lipatan dengan jari
Press the pedal with the foot|ជាន់ឈ្នាន់ដោយជើង|用脚踩踏板|Đạp bàn đạp|Apakan ang pedal|Tekan pedal dengan kaki
Put the part on the pile|ដាក់ផ្នែកលើគំនរ|把裁片放到堆上|Đặt phần lên chồng|Ilagay ang parte sa tumpok|Letak bahagian di atas timbunan
Run off the edge|ដេរហួសគែម|车出布边|May ra khỏi mép|Lampas sa gilid|Jahit melepasi tepi
Saving the files…|កំពុងរក្សាទុកឯកសារ…|正在保存文件…|Đang lưu tệp…|Sine-save ang mga file…|Menyimpan fail…
Seam length|ប្រវែងថ្នេរ|缝长|Chiều dài đường may|Haba ng tahi|Panjang jahitan
Sewn in how many runs|ដេរប៉ុន្មានវគ្គ|分几段车完|May trong mấy đoạn|Ilang bugso ng tahi|Dijahit dalam berapa larian
Sit down|អង្គុយចុះ|坐下|Ngồi xuống|Umupo|Duduk
Slide the work into place|រុញការងារទៅកន្លែង|把裁片滑到位|Trượt sản phẩm vào vị trí|I-slide ang gawa sa lugar|Luncurkan kerja ke tempatnya
Speed (rpm)|ល្បឿន (rpm)|速度 (rpm)|Tốc độ (rpm)|Bilis (rpm)|Kelajuan (rpm)
Speed and allowance rates|អត្រាល្បឿន និងពេលបន្ថែម|速度与宽放率|Tốc độ và tỷ lệ bù hao|Bilis at mga rate ng allowance|Kadar kelajuan dan elaun
Stand up|ក្រោកឈរ|站起来|Đứng lên|Tumayo|Berdiri
Standard added.|បានបន្ថែមស្តង់ដារ។|标准已添加。|Đã thêm tiêu chuẩn.|Naidagdag ang standard.|Piawaian ditambah.
Start and stop the machine|បើក និងបញ្ឈប់ម៉ាស៊ីន|启动和停止机器|Khởi động và dừng máy|Simulan at ihinto ang makina|Mula dan henti mesin
Start here|ចាប់ផ្តើមត្រង់នេះ|从这里开始|Bắt đầu ở đây|Simulan dito|Mula di sini
Stitches|ចំនួនថ្នេរ|针数|Số mũi|Mga tahi|Jahitan
Stitches in one cm|ថ្នេរក្នុង ១ ស.ម|每厘米针数|Số mũi trong 1 cm|Tahi sa isang cm|Jahitan dalam satu cm
Stitches in one cycle|ថ្នេរក្នុងមួយវដ្ត|每个循环的针数|Số mũi trong một chu kỳ|Tahi sa isang cycle|Jahitan dalam satu kitaran
Stitches ÷ speed|ចំនួនថ្នេរ ÷ ល្បឿន|针数 ÷ 速度|Số mũi ÷ tốc độ|Tahi ÷ bilis|Jahitan ÷ kelajuan
Stop exactly on the mark|ឈប់ចំសញ្ញា|正好停在记号上|Dừng đúng dấu|Hinto mismo sa marka|Berhenti tepat pada tanda
Stop near the mark|ឈប់ជិតសញ្ញា|停在记号附近|Dừng gần dấu|Hinto malapit sa marka|Berhenti dekat tanda
Stop on the mark|ឈប់លើសញ្ញា|停在记号处|Dừng tại dấu|Hinto sa marka|Berhenti pada tanda
Straight and seen, or a curve inside|ត្រង់ ហើយមើលឃើញ ឬកោងនៅខាងក្នុង|外露直线，或内部弧线|Thẳng và lộ ra, hoặc cong bên trong|Tuwid at kita, o kurbada sa loob|Lurus dan nampak, atau lengkung di dalam
Straight, inside the garment|ត្រង់ នៅខាងក្នុងសម្លៀកបំពាក់|直线，在衣服里面|Thẳng, bên trong áo|Tuwid, sa loob ng damit|Lurus, di dalam pakaian
Straight, one layer|ត្រង់ មួយស្រទាប់|直线，单层|Thẳng, một lớp|Tuwid, isang patong|Lurus, satu lapis
Take|យក|拿取|Lấy|Kuha|Ambil
Take a part, use both hands to add it|យកផ្នែក ហើយបន្ថែមដោយដៃទាំងពីរ|取一片，用双手加上|Lấy một phần, dùng hai tay để thêm|Kumuha ng parte, idagdag gamit ang dalawang kamay|Ambil bahagian, tambah dengan kedua-dua tangan
Take and match|យក និងផ្គូផ្គង|拿取与对合|Lấy và ghép|Kunin at itapat|Ambil dan padankan
Take one part that is easy to take|យកផ្នែកមួយដែលងាយយក|取一片容易拿的裁片|Lấy một phần dễ lấy|Kumuha ng isang parteng madaling kunin|Ambil satu bahagian yang mudah diambil
Take the part from the other hand|យកផ្នែកពីដៃម្ខាងទៀត|从另一只手接过裁片|Lấy phần từ tay kia|Kunin ang parte mula sa kabilang kamay|Ambil bahagian dari tangan satu lagi
Taking, placing, trimming and putting away come from the motion codes. Add them to this time for the whole operation.|ការយក ដាក់ កាត់ និងទុក មកពីកូដចលនា។ បូកវាជាមួយពេលវេលានេះ ដើម្បីបានប្រតិបត្តិការទាំងមូល។|拿取、放置、剪线和放开的时间来自动作代码，加上此时间就是整个工序。|Lấy, đặt, cắt và cất lấy từ mã động tác. Cộng vào thời gian này để có cả công đoạn.|Ang pagkuha, paglagay, paggupit at pagtabi ay galing sa mga motion code. Idagdag sa oras na ito para sa buong operasyon.|Ambil, letak, potong dan simpan datang daripada kod gerakan. Tambah kepada masa ini untuk keseluruhan operasi.
The AI sees it here|AI ឃើញវានៅទីនេះ|AI 在这里看到|AI thấy ở đây|Nakikita ito ng AI dito|AI melihatnya di sini
The first codes, explanations and examples come back. What you added or changed here is removed.|កូដ និងការពន្យល់ដំបូងត្រឡប់មកវិញ។ អ្វីដែលអ្នកបានបន្ថែម ឬផ្លាស់ប្តូរនៅទីនេះ នឹងត្រូវលុប។|恢复最初的代码和说明。您在这里添加或修改的内容会被删除。|Mã và giải thích ban đầu trở lại. Những gì bạn thêm hoặc đổi ở đây sẽ bị xóa.|Babalik ang mga unang code at paliwanag. Mabubura ang idinagdag o binago mo rito.|Kod dan penerangan asal kembali. Apa yang anda tambah atau ubah di sini akan dipadam.
The same motion in the other standards|ចលនាដដែលក្នុងស្តង់ដារផ្សេងទៀត|同一动作在其他标准中|Cùng động tác trong các tiêu chuẩn khác|Ang parehong galaw sa ibang standard|Gerakan yang sama dalam piawaian lain
This browser could not keep the file.|កម្មវិធីរុករកនេះមិនអាចរក្សាទុកឯកសារបានទេ។|此浏览器无法保存文件。|Trình duyệt này không lưu được tệp.|Hindi na-save ng browser na ito ang file.|Pelayar ini tidak dapat menyimpan fail.
This code already has 6 examples.|កូដនេះមានឧទាហរណ៍ ៦ រួចហើយ។|这个代码已有 6 个示例。|Mã này đã có 6 ví dụ.|May 6 na halimbawa na ang code na ito.|Kod ini sudah ada 6 contoh.
This file is no longer in this browser.|ឯកសារនេះលែងមានក្នុងកម្មវិធីរុករកនេះហើយ។|此文件已不在此浏览器中。|Tệp này không còn trong trình duyệt.|Wala na ang file na ito sa browser.|Fail ini tiada lagi dalam pelayar ini.
This file is too big. Use a short clip, under 60 MB.|ឯកសារនេះធំពេក។ សូមប្រើវីដេអូខ្លី ក្រោម 60 MB។|文件太大。请用 60 MB 以下的短片。|Tệp quá lớn. Hãy dùng clip ngắn dưới 60 MB.|Masyadong malaki ang file. Gumamit ng maikling clip, mas mababa sa 60 MB.|Fail terlalu besar. Guna klip pendek bawah 60 MB.
This video could not be read.|មិនអាចអានវីដេអូនេះបានទេ។|无法读取此视频。|Không đọc được video này.|Hindi mabasa ang video na ito.|Video ini tidak dapat dibaca.
Too long. An example is 10 seconds at most.|វែងពេក។ ឧទាហរណ៍មួយយ៉ាងច្រើន ១០ វិនាទី។|太长。每个示例最多 10 秒。|Quá dài. Ví dụ tối đa 10 giây.|Masyadong mahaba. Hanggang 10 segundo ang halimbawa.|Terlalu panjang. Contoh paling lama 10 saat.
Total allowance|ពេលបន្ថែមសរុប|总宽放|Tổng bù hao|Kabuuang allowance|Jumlah elaun
Touch the part, no grasp|ប៉ះផ្នែក មិនចាប់|接触裁片，不抓握|Chạm phần, không nắm|Hawakan lang, hindi kukunin|Sentuh bahagian, tanpa genggam
Training demo. The explanations and times are our own; an IE should confirm them. GSD and Quick Sew belong to their owners, only code names are shown. Changes stay in this browser.|កម្មវិធីសាកល្បងសម្រាប់បណ្តុះបណ្តាល។ ការពន្យល់ និងពេលវេលាជារបស់យើង IE គួរបញ្ជាក់។ GSD និង Quick Sew ជារបស់ម្ចាស់វា បង្ហាញតែឈ្មោះកូដប៉ុណ្ណោះ។ ការផ្លាស់ប្តូរនៅក្នុងកម្មវិធីរុករកនេះ។|培训演示。说明和时间是我们自己的，应由 IE 确认。GSD 和 Quick Sew 属于其所有者，只显示代码名称。更改只保存在此浏览器中。|Bản demo đào tạo. Giải thích và thời gian là của chúng tôi; IE cần xác nhận. GSD và Quick Sew thuộc chủ sở hữu, chỉ hiển thị tên mã. Thay đổi chỉ lưu trong trình duyệt này.|Training demo. Sarili namin ang mga paliwanag at oras; dapat kumpirmahin ng IE. Ang GSD at Quick Sew ay sa mga may-ari nito, pangalan lang ng code ang ipinapakita. Nasa browser na ito lang ang mga pagbabago.|Demo latihan. Penerangan dan masa adalah milik kami; IE perlu mengesahkannya. GSD dan Quick Sew milik pemiliknya, hanya nama kod ditunjukkan. Perubahan kekal dalam pelayar ini.
Use our own time|ប្រើពេលវេលារបស់យើង|使用我们自己的时间|Dùng thời gian của chúng tôi|Gamitin ang sarili naming oras|Guna masa kami sendiri
Video or picture|វីដេអូ ឬរូបភាព|视频或图片|Video hoặc ảnh|Video o larawan|Video atau gambar
With allowance|រួមពេលបន្ថែម|含宽放|Gồm bù hao|May allowance|Dengan elaun
Your own files stay in this browser.|ឯកសាររបស់អ្នកនៅក្នុងកម្មវិធីរុករកនេះ។|您自己的文件只留在此浏览器中。|Tệp của bạn ở lại trong trình duyệt này.|Mananatili sa browser na ito ang mga file mo.|Fail anda kekal dalam pelayar ini.
and its examples will be taken out of this standard.|និងឧទាហរណ៍របស់វា នឹងត្រូវដកចេញពីស្តង់ដារនេះ។|及其示例将从此标准中移除。|và các ví dụ sẽ bị gỡ khỏi tiêu chuẩn này.|at ang mga halimbawa nito ay aalisin sa standard na ito.|dan contohnya akan dikeluarkan daripada piawaian ini.
before the allowance|មុនពេលបន្ថែម|未含宽放|trước bù hao|bago ang allowance|sebelum elaun
in one cm|ក្នុង ១ ស.ម|每厘米|trong 1 cm|sa isang cm|dalam satu cm
in one cycle|ក្នុងមួយវដ្ត|每循环|trong một chu kỳ|sa isang cycle|dalam satu kitaran
Where the time comes from|ប្រភពនៃពេលវេលា|时间来源|Nguồn của thời gian|Pinagmulan ng oras|Sumber masa
AI Motion Interpreter|អ្នកបកប្រែចលនា AI|AI 动作翻译|Trình dịch động tác AI|AI Motion Interpreter|Penterjemah Gerakan AI
Watch and teach|មើល និងបង្រៀន|观看与教学|Xem và dạy|Manood at magturo|Tonton dan ajar
Dictionary|វចនានុក្រម|词典|Từ điển|Diksiyonaryo|Kamus
The AI sees what the hands do. Each standard shows the code it uses for that motion. A wrong name? Press Teach.|AI មើលឃើញអ្វីដែលដៃធ្វើ។ ស្តង់ដារនីមួយៗបង្ហាញកូដសម្រាប់ចលនានោះ។ ឈ្មោះខុស? ចុច បង្រៀន។|AI 看到双手在做什么。每个标准显示该动作的代码。名称不对？点“教学”。|AI thấy tay đang làm gì. Mỗi tiêu chuẩn hiện mã của động tác đó. Tên sai? Bấm Dạy.|Nakikita ng AI ang ginagawa ng mga kamay. Ipinapakita ng bawat pamantayan ang code nito. Maling pangalan? Pindutin ang Turuan.|AI melihat apa yang tangan lakukan. Setiap piawaian menunjukkan kodnya untuk gerakan itu. Nama salah? Tekan Ajar.
One line for each natural motion, one column for each standard. Type a code to change it.|ចលនានីមួយៗមានមួយបន្ទាត់ ស្តង់ដារនីមួយៗមានមួយជួរឈរ។ វាយកូដដើម្បីប្តូរ។|每个自然动作一行，每个标准一列。输入代码即可修改。|Mỗi động tác một dòng, mỗi tiêu chuẩn một cột. Gõ mã để đổi.|Isang linya bawat galaw, isang hanay bawat pamantayan. I-type ang code para baguhin.|Satu baris bagi setiap gerakan, satu lajur bagi setiap piawaian. Taip kod untuk mengubahnya.
Edit motion|កែចលនា|编辑动作|Sửa động tác|I-edit ang galaw|Sunting gerakan
Delete motion|លុបចលនា|删除动作|Xóa động tác|Burahin ang galaw|Padam gerakan
Add standard|បន្ថែមស្តង់ដារ|添加标准|Thêm tiêu chuẩn|Magdagdag ng pamantayan|Tambah piawaian
Delete standard|លុបស្តង់ដារ|删除标准|Xóa tiêu chuẩn|Burahin ang pamantayan|Padam piawaian
Teach|បង្រៀន|教学|Dạy|Turuan|Ajar
Teach the AI|បង្រៀន AI|教 AI|Dạy AI|Turuan ang AI|Ajar AI
What the AI saw|អ្វីដែល AI បានឃើញ|AI 看到的|AI đã thấy|Ang nakita ng AI|Apa yang AI nampak
What the AI looks for|អ្វីដែល AI ស្វែងរក|AI 寻找的动作|AI tìm gì|Ang hinahanap ng AI|Apa yang AI cari
A basic motion. Its time goes into every motion made of it.|ចលនាមូលដ្ឋាន។ ពេលរបស់វាចូលក្នុងចលនាទាំងអស់ដែលផ្សំពីវា។|基本动作。它的时间计入由它组成的每个动作。|Động tác cơ bản. Thời gian của nó vào mọi động tác ghép từ nó.|Pangunahing galaw. Kasama ang oras nito sa bawat galaw na binubuo nito.|Gerakan asas. Masanya masuk ke setiap gerakan yang terdiri daripadanya.
+ motion before|+ ចលនាមុន|+ 前一个动作|+ động tác trước|+ galaw bago|+ gerakan sebelum
+ motion after|+ ចលនាបន្ទាប់|+ 后一个动作|+ động tác sau|+ galaw pagkatapos|+ gerakan selepas
− first|− ដំបូង|− 第一个|− đầu tiên|− una|− pertama
− last|− ចុងក្រោយ|− 最后一个|− cuối cùng|− huli|− terakhir
What is the worker doing?|តើកម្មករកំពុងធ្វើអ្វី?|工人在做什么？|Công nhân đang làm gì?|Ano ang ginagawa ng manggagawa?|Apa yang pekerja sedang buat?
e.g. Pick up the garment from the hanger|ឧ. យកសម្លៀកបំពាក់ពីប្រដាប់ព្យួរ|例如：从衣架取下衣服|vd. Lấy áo từ móc treo|hal. Kunin ang damit mula sa hanger|cth. Ambil pakaian dari penyangkut
Both hands together|ដៃទាំងពីរព្រមគ្នា|双手同时|Hai tay cùng lúc|Sabay ang dalawang kamay|Kedua-dua tangan serentak
What is it called in each standard?|តើវាហៅអ្វីក្នុងស្តង់ដារនីមួយៗ?|在每个标准中叫什么？|Mỗi tiêu chuẩn gọi là gì?|Ano ang tawag dito sa bawat pamantayan?|Apakah namanya dalam setiap piawaian?
Written by itself|សរសេរដោយស្វ័យប្រវត្តិ|自动填写|Tự điền|Kusang isusulat|Ditulis sendiri
Only the code names are shown, to help an IE who knows GSD. GSD belongs to its owner. Its times are not here: a factory with a licence brings in its own.|បង្ហាញតែឈ្មោះកូដ ដើម្បីជួយ IE ដែលស្គាល់ GSD។ GSD ជារបស់ម្ចាស់វា។ គ្មានពេលវេលារបស់វានៅទីនេះទេ៖ រោងចក្រដែលមានអាជ្ញាប័ណ្ណនាំយករបស់ខ្លួនមក។|只显示代码名称，帮助熟悉 GSD 的 IE。GSD 属于其所有者。这里没有它的时间：有许可的工厂自行导入。|Chỉ hiện tên mã, để giúp IE đã biết GSD. GSD thuộc về chủ sở hữu. Không có thời gian của nó ở đây: nhà máy có giấy phép tự đưa vào.|Pangalan lang ng code ang ipinapakita, para sa IE na marunong ng GSD. Pag-aari ito ng may-ari ng GSD. Wala rito ang mga oras nito: ang pabrikang may lisensya ang maglalagay.|Hanya nama kod ditunjukkan, untuk membantu IE yang tahu GSD. GSD milik pemiliknya. Masanya tiada di sini: kilang berlesen membawa masuk sendiri.
The AI writes in this standard|AI សរសេរក្នុងស្តង់ដារនេះ|AI 用此标准书写|AI ghi theo tiêu chuẩn này|Dito sumusulat ang AI|AI menulis dalam piawaian ini
Let the AI write in this standard|ឱ្យ AI សរសេរក្នុងស្តង់ដារនេះ|让 AI 用此标准书写|Cho AI ghi theo tiêu chuẩn này|Dito pasulatin ang AI|Biar AI menulis dalam piawaian ini
Import times|នាំចូលពេលវេលា|导入时间|Nhập thời gian|Mag-import ng oras|Import masa
Copy rows from Excel: code, name, TMU. Your times stay in this browser.|ចម្លងជួរពី Excel៖ កូដ ឈ្មោះ TMU។ ពេលវេលារបស់អ្នកនៅតែក្នុងកម្មវិធីរុករកនេះ។|从 Excel 复制行：代码、名称、TMU。您的时间只保存在此浏览器。|Chép dòng từ Excel: mã, tên, TMU. Thời gian của bạn chỉ ở trình duyệt này.|Kopyahin ang mga hilera sa Excel: code, pangalan, TMU. Nasa browser na ito lang ang mga oras mo.|Salin baris dari Excel: kod, nama, TMU. Masa anda kekal dalam pelayar ini.
Take this standard and its codes away?|យកស្តង់ដារនេះ និងកូដរបស់វាចេញ?|移除此标准及其代码？|Bỏ tiêu chuẩn này và các mã của nó?|Alisin ang pamantayang ito at mga code nito?|Buang piawaian ini dan kodnya?
Standard added. Type its codes in the dictionary.|បានបន្ថែមស្តង់ដារ។ វាយកូដរបស់វាក្នុងវចនានុក្រម។|已添加标准。请在词典中输入代码。|Đã thêm tiêu chuẩn. Gõ mã trong từ điển.|Naidagdag ang pamantayan. I-type ang mga code sa diksiyonaryo.|Piawaian ditambah. Taip kodnya dalam kamus.
The AI sees|AI ឃើញ|AI 看到|AI thấy|Nakikita ng AI|AI nampak
Left hand|ដៃឆ្វេង|左手|Tay trái|Kaliwang kamay|Tangan kiri
Right hand|ដៃស្តាំ|右手|Tay phải|Kanang kamay|Tangan kanan
Both hand|ដៃទាំងពីរ|双手|Hai tay|Dalawang kamay|Kedua-dua tangan
Both hands|ដៃទាំងពីរ|双手|Hai tay|Dalawang kamay|Kedua-dua tangan
One hand|ដៃម្ខាង|单手|Một tay|Isang kamay|Satu tangan
add code|បន្ថែមកូដ|添加代码|thêm mã|magdagdag ng code|tambah kod
Motion by motion|ចលនាម្តងមួយ|逐个动作|Từng động tác|Bawat galaw|Gerakan demi gerakan
Show waiting and very short motions|បង្ហាញការរង់ចាំ និងចលនាខ្លីៗ|显示等待和极短动作|Hiện lúc chờ và động tác rất ngắn|Ipakita ang paghihintay at napakaikling galaw|Tunjuk menunggu dan gerakan sangat pendek
Natural motion|ចលនាធម្មជាតិ|自然动作|Động tác tự nhiên|Likas na galaw|Gerakan semula jadi
Found in the videos|រកឃើញក្នុងវីដេអូ|视频中出现|Thấy trong video|Nakita sa mga video|Ditemui dalam video
Our time|ពេលវេលារបស់យើង|我们的时间|Thời gian của chúng tôi|Ang aming oras|Masa kami
Not by the AI yet|AI មិនទាន់ឃើញ|AI 尚不能识别|AI chưa nhận ra|Hindi pa nakikita ng AI|Belum oleh AI
Taught|បានបង្រៀន|已教|Đã dạy|Naituro|Diajar
No motion matches.|គ្មានចលនាត្រូវគ្នា។|没有匹配的动作。|Không có động tác phù hợp.|Walang tumugmang galaw.|Tiada gerakan sepadan.
No time yet|មិនទាន់មានពេលវេលា|暂无时间|Chưa có thời gian|Wala pang oras|Belum ada masa
Code names only|តែឈ្មោះកូដប៉ុណ្ណោះ|仅代码名称|Chỉ tên mã|Pangalan lang ng code|Nama kod sahaja
will be taken out of the dictionary. The AI will not use this name any more.|នឹងត្រូវដកចេញពីវចនានុក្រម។ AI នឹងមិនប្រើឈ្មោះនេះទៀតទេ។|将从词典中移除。AI 不再使用此名称。|sẽ bị bỏ khỏi từ điển. AI không dùng tên này nữa.|ay aalisin sa diksiyonaryo. Hindi na gagamitin ng AI ang pangalang ito.|akan dikeluarkan daripada kamus. AI tidak akan menggunakan nama ini lagi.
The first motions and standards come back. What you taught, added or changed here is removed.|ចលនា និងស្តង់ដារដំបូងត្រឡប់មកវិញ។ អ្វីដែលអ្នកបានបង្រៀន បន្ថែម ឬកែនៅទីនេះត្រូវលុប។|恢复最初的动作和标准。您在此教的、添加或修改的内容将被移除。|Các động tác và tiêu chuẩn ban đầu trở lại. Những gì bạn đã dạy, thêm hoặc đổi ở đây bị xóa.|Babalik ang mga unang galaw at pamantayan. Aalisin ang itinuro, idinagdag o binago mo rito.|Gerakan dan piawaian asal kembali. Apa yang anda ajar, tambah atau ubah di sini dibuang.
Training demo. The times are our own, measured in these videos or added up from them. GSD and Quick Sew belong to their owners; only code names are shown, as a guide, and an IE should confirm them. Changes stay in this browser.|ការសាកល្បងបណ្តុះបណ្តាល។ ពេលវេលាជារបស់យើង វាស់ក្នុងវីដេអូទាំងនេះ ឬបូកពីវា។ GSD និង Quick Sew ជារបស់ម្ចាស់វា; បង្ហាញតែឈ្មោះកូដជាការណែនាំ ហើយ IE គួរបញ្ជាក់។ ការកែប្រែនៅក្នុងកម្មវិធីរុករកនេះ។|培训演示。时间是我们自己的，在这些视频中测得或由其相加。GSD 和 Quick Sew 属于其所有者；仅显示代码名称作参考，应由 IE 确认。更改只保存在此浏览器。|Bản demo đào tạo. Thời gian là của chúng tôi, đo trong các video này hoặc cộng từ đó. GSD và Quick Sew thuộc chủ sở hữu; chỉ hiện tên mã để hướng dẫn, IE nên xác nhận. Thay đổi chỉ ở trình duyệt này.|Training demo. Amin ang mga oras, sinukat sa mga video na ito o pinagsama mula rito. Pag-aari ng kani-kanilang may-ari ang GSD at Quick Sew; pangalan lang ng code ang ipinapakita bilang gabay, at dapat kumpirmahin ng IE. Nasa browser na ito lang ang mga pagbabago.|Demo latihan. Masa ini milik kami, diukur dalam video ini atau dijumlahkan daripadanya. GSD dan Quick Sew milik pemiliknya; hanya nama kod ditunjukkan sebagai panduan, dan IE perlu mengesahkannya. Perubahan kekal dalam pelayar ini.
Pick up the garment and bring it to the table, one hand|យកសម្លៀកបំពាក់មកដាក់លើតុ ដោយដៃម្ខាង|单手拿起衣服放到台面|Cầm áo đưa đến bàn, một tay|Kunin ang damit at dalhin sa mesa, isang kamay|Ambil pakaian dan bawa ke meja, satu tangan
Pick up the garment and bring it to the table, both hands|យកសម្លៀកបំពាក់មកដាក់លើតុ ដោយដៃទាំងពីរ|双手拿起衣服放到台面|Cầm áo đưa đến bàn, hai tay|Kunin ang damit at dalhin sa mesa, dalawang kamay|Ambil pakaian dan bawa ke meja, dua tangan
Learned. Found # times in the videos.|បានរៀន។ រកឃើញ # ដងក្នុងវីដេអូ។|已学会。在视频中找到 # 次。|Đã học. Thấy # lần trong video.|Natutunan. Nakita nang # beses sa mga video.|Dipelajari. Ditemui # kali dalam video.
# times brought in|បាននាំចូលពេលវេលា #|已导入 # 个时间|Đã đưa vào # thời gian|# oras ang naipasok|# masa dibawa masuk
Built from motions|បង្កើតពីចលនា|由动作组成|Ghép từ động tác|Binuo mula sa galaw|Dibina daripada gerakan
Entered by hand|បញ្ចូលដោយដៃ|手动输入|Nhập bằng tay|Manwal na inilagay|Dimasukkan secara manual
Practice figure|តួលេខសម្រាប់អនុវត្ត|练习数据|Số liệu thực hành|Numerong pang-ensayo|Angka latihan
Made of|ផ្សំពី|组成|Gồm có|Binubuo ng|Terdiri daripada
Time from|ប្រភពពេលវេលា|时间来源|Nguồn thời gian|Pinagmulan ng oras|Sumber masa
Build it from motions|បង្កើតវាពីចលនា|用动作组成|Ghép từ các động tác|Buuin mula sa mga galaw|Bina daripada gerakan
Motion SAM|SAM ចលនា|动作 SAM|SAM động tác|Motion SAM|SAM gerakan
MOTION STANDARD & EFFICIENCY|ស្តង់ដារចលនា និងប្រសិទ្ធភាព|动作标准与效率|CHUẨN ĐỘNG TÁC & HIỆU SUẤT|PAMANTAYAN NG GALAW AT KAHUSAYAN|PIAWAI GERAKAN & KECEKAPAN
TMU · Motion SAM (+15%)|TMU · SAM ចលនា (+15%)|TMU · 动作 SAM（+15%）|TMU · SAM động tác (+15%)|TMU · Motion SAM (+15%)|TMU · SAM gerakan (+15%)
The motions build themselves from the hand tracker once the first cycles are measured. Add your own with + Code.|ចលនាត្រូវបានបង្កើតដោយស្វ័យប្រវត្តិពីការតាមដានដៃ បន្ទាប់ពីវាស់វដ្តដំបូងៗ។ បន្ថែមរបស់អ្នកដោយចុច + Code។|测量最初几个循环后，动作由手部跟踪自动生成。用 + Code 添加自己的代码。|Các động tác tự tạo từ bộ theo dõi tay sau khi đo các chu kỳ đầu tiên. Thêm mã của bạn bằng + Code.|Kusang nabubuo ang mga galaw mula sa hand tracker kapag nasukat na ang mga unang cycle. Magdagdag ng sarili mo gamit ang + Code.|Gerakan terbina sendiri daripada penjejak tangan selepas kitaran pertama diukur. Tambah kod anda dengan + Code.
This counts the busier hand's value-added elements per cycle; idle / delay is the gap.|នេះរាប់ចលនាបន្ថែមតម្លៃរបស់ដៃដែលរវល់ជាងក្នុងមួយវដ្ត; ការទំនេរ / ពន្យារ គឺជាគម្លាត។|这里统计每个循环中较忙那只手的增值动作；空闲/延迟即为差距。|Ở đây tính các động tác tạo giá trị của tay bận hơn trong mỗi chu kỳ; thời gian rảnh / trễ là khoảng chênh.|Binibilang nito ang mga galaw na may halaga ng mas abalang kamay sa bawat cycle; ang idle / antala ang agwat.|Ini mengira gerakan bernilai tambah tangan yang lebih sibuk bagi setiap kitaran; melahu / lengah ialah jurangnya.
Motion SAM = Σ element TMU per cycle ÷ 27.78 ÷ 60 × 1.15|SAM ចលនា = Σ TMU នៃចលនាក្នុងមួយវដ្ត ÷ 27.78 ÷ 60 × 1.15|动作 SAM = 每循环动作 TMU 之和 ÷ 27.78 ÷ 60 × 1.15|SAM động tác = Σ TMU động tác mỗi chu kỳ ÷ 27.78 ÷ 60 × 1.15|Motion SAM = Σ TMU ng galaw bawat cycle ÷ 27.78 ÷ 60 × 1.15|SAM gerakan = Σ TMU gerakan setiap kitaran ÷ 27.78 ÷ 60 × 1.15
Training demo. These are our own practice codes, not GSD or any other published system. A factory that has a licence brings in its own table with Import. The sets are kept in this browser only.|ការសាកល្បងបណ្តុះបណ្តាល។ ទាំងនេះជាកូដអនុវត្តរបស់យើងផ្ទាល់ មិនមែន GSD ឬប្រព័ន្ធបោះពុម្ពផ្សេងទេ។ រោងចក្រដែលមានអាជ្ញាប័ណ្ណ អាចនាំចូលតារាងរបស់ខ្លួនដោយចុច នាំចូល។ សំណុំរក្សាទុកតែក្នុងកម្មវិធីរុករកនេះ។|培训演示。这些是我们自己的练习代码，不是 GSD 或其他已发布的系统。有许可的工厂可用“导入”带入自己的表。代码集只保存在此浏览器中。|Bản demo đào tạo. Đây là mã thực hành của chúng tôi, không phải GSD hay hệ thống đã công bố nào khác. Nhà máy có giấy phép đưa bảng của mình vào bằng Nhập. Các bộ mã chỉ lưu trong trình duyệt này.|Training demo. Sarili naming mga code ito para sa ensayo, hindi GSD o iba pang inilathalang sistema. Ang pabrikang may lisensya ay maglalagay ng sarili nitong table gamit ang Import. Nasa browser na ito lang ang mga set.|Demo latihan. Ini kod latihan kami sendiri, bukan GSD atau sistem terbitan lain. Kilang yang berlesen membawa masuk jadualnya sendiri dengan Import. Set disimpan dalam pelayar ini sahaja.
The AI sees the motions of both hands in a video. A code set turns every motion into a code with a time. When a motion gets a new time, every code built from it follows. Keep one set or several, like account codes in bookkeeping.|AI មើលឃើញចលនាដៃទាំងពីរក្នុងវីដេអូ។ សំណុំកូដប្តូរចលនានីមួយៗទៅជាកូដដែលមានពេលវេលា។ ពេលចលនាមួយមានពេលថ្មី កូដទាំងអស់ដែលបង្កើតពីវាប្តូរតាម។ រក្សាទុកសំណុំមួយ ឬច្រើន ដូចកូដគណនីក្នុងបញ្ជីគណនេយ្យ។|AI 看到视频中双手的动作。代码集把每个动作变成带时间的代码。动作时间更新后，由它组成的所有代码随之更新。可保留一套或多套，就像记账的科目代码。|AI thấy động tác của hai tay trong video. Bộ mã biến mỗi động tác thành một mã có thời gian. Khi một động tác có thời gian mới, mọi mã ghép từ nó đổi theo. Giữ một hoặc nhiều bộ, như mã tài khoản trong kế toán.|Nakikita ng AI ang galaw ng dalawang kamay sa video. Ginagawa ng code set ang bawat galaw na code na may oras. Kapag may bagong oras ang isang galaw, susunod ang lahat ng code na binuo mula rito. Magtago ng isa o higit pang set, gaya ng account code sa bookkeeping.|AI melihat gerakan kedua-dua tangan dalam video. Set kod menukar setiap gerakan menjadi kod dengan masa. Apabila gerakan mendapat masa baharu, semua kod yang dibina daripadanya ikut berubah. Simpan satu set atau beberapa, seperti kod akaun dalam simpan kira.
Built from what the AI sees|បង្កើតពីអ្វីដែល AI មើលឃើញ|根据 AI 所见建立|Xây từ những gì AI thấy|Binuo mula sa nakikita ng AI|Dibina daripada apa yang AI lihat
Short list for a fast first time|បញ្ជីខ្លីសម្រាប់ប៉ាន់ស្មានពេលដំបូងឱ្យរហ័ស|快速初估时间的短清单|Danh sách ngắn để ước tính nhanh|Maikling listahan para sa mabilis na unang tantiya|Senarai ringkas untuk anggaran awal yang cepat
Grasp the part|ចាប់កាន់ផ្នែក|抓住裁片|Nắm chi tiết|Hawakan ang piyesa|Genggam bahagian
Take one part with one hand|យកផ្នែកមួយដោយដៃម្ខាង|单手拿一片|Lấy một chi tiết bằng một tay|Kumuha ng isang piyesa gamit ang isang kamay|Ambil satu bahagian dengan satu tangan
Take one part with both hands|យកផ្នែកមួយដោយដៃទាំងពីរ|双手拿一片|Lấy một chi tiết bằng hai tay|Kumuha ng isang piyesa gamit ang dalawang kamay|Ambil satu bahagian dengan dua tangan
Take two parts together and match them|យកផ្នែកពីរព្រមគ្នា ហើយផ្គុំឱ្យត្រូវ|同时拿两片并对齐|Lấy hai chi tiết cùng lúc và so khớp|Kumuha ng dalawang piyesa nang sabay at itugma|Ambil dua bahagian serentak dan padankan
Take two parts one by one and match them|យកផ្នែកពីរម្តងមួយ ហើយផ្គុំឱ្យត្រូវ|逐一拿两片并对齐|Lấy lần lượt hai chi tiết và so khớp|Kumuha ng dalawang piyesa nang isa-isa at itugma|Ambil dua bahagian satu demi satu dan padankan
Take a part and add it to the work|យកផ្នែកមួយ ហើយបន្ថែមលើការងារ|拿一片加到工件上|Lấy một chi tiết và ghép vào sản phẩm|Kumuha ng piyesa at idagdag sa gawa|Ambil satu bahagian dan tambah pada kerja
Place the part exactly|ដាក់ផ្នែកឱ្យត្រូវទីតាំង|准确放置裁片|Đặt chi tiết chính xác|Ilagay nang eksakto ang piyesa|Letak bahagian dengan tepat
Bring the work to the needle|នាំការងារទៅម្ជុល|把工件送到针下|Đưa sản phẩm đến kim|Dalhin ang gawa sa karayom|Bawa kerja ke jarum
Line up one edge|តម្រឹមគែមមួយ|对齐一条边|Căn một mép|Ihanay ang isang gilid|Jajarkan satu tepi
Line up two edges|តម្រឹមគែមពីរ|对齐两条边|Căn hai mép|Ihanay ang dalawang gilid|Jajarkan dua tepi
Turn the work at the needle|បង្វិលការងារនៅម្ជុល|在针处转动工件|Xoay sản phẩm tại kim|Iikot ang gawa sa karayom|Pusing kerja pada jarum
Lift the work and set it again|លើកការងារ ហើយដាក់ឡើងវិញ|抬起工件重新放置|Nhấc sản phẩm và đặt lại|Iangat ang gawa at ilagay muli|Angkat kerja dan letak semula
Fold the part|បត់ផ្នែក|折叠裁片|Gấp chi tiết|Itupi ang piyesa|Lipat bahagian
Smooth the part flat|រាបផ្នែកឱ្យស្មើ|抚平裁片|Vuốt phẳng chi tiết|Patagin ang piyesa|Ratakan bahagian
Sew one run without a stop|ដេរមួយខ្សែដោយមិនឈប់|不停顿缝一段|May một đoạn không dừng|Tumahi ng isang takbo nang walang hinto|Jahit satu larian tanpa henti
First stitches to hold the seam|ថ្នេរដំបូងដើម្បីទប់ថ្នេរ|起针固定缝线|Các mũi đầu để giữ đường may|Unang mga tahi para hawakan ang seam|Jahitan pertama untuk menahan kelim
Press the pedal or a button|ចុចឈ្នាន់ ឬប៊ូតុង|踩踏板或按按钮|Nhấn bàn đạp hoặc nút|Apakan ang pedal o pindutin ang button|Tekan pedal atau butang
Backtack with the lever|ដេរថយក្រោយដោយដងគន្លឹះ|用扳手倒针|Lại mũi bằng cần gạt|Mag-backtack gamit ang lever|Jahit undur dengan tuil
Turn the hand wheel|បង្វិលកង់ដៃ|转动手轮|Xoay bánh đà tay|Iikot ang hand wheel|Pusing roda tangan
Make one cut|កាត់ម្តង|剪一下|Cắt một nhát|Isang gupit|Buat satu potongan
Cut the thread, snips in the hand|កាត់អំបោះ ដោយកន្ត្រៃតូចនៅក្នុងដៃ|手持纱剪剪线|Cắt chỉ, kéo bấm sẵn trong tay|Gupitin ang sinulid, hawak ang snips|Potong benang, pemotong di tangan
Pick up scissors, cut, put them down|យកកន្ត្រៃ កាត់ ហើយដាក់ចុះ|拿剪刀、剪、放下|Cầm kéo, cắt, đặt xuống|Kunin ang gunting, gumupit, ibaba|Ambil gunting, potong, letak semula
Pull the thread over a fixed blade|ទាញអំបោះកាត់លើកាំបិតថេរ|把线拉过固定刀片|Kéo chỉ qua lưỡi dao cố định|Hilahin ang sinulid sa nakapirming talim|Tarik benang pada bilah tetap
Let go and put aside|លែង ហើយដាក់មួយឡែក|松手放到一旁|Buông và để sang bên|Bitawan at itabi|Lepas dan ketepikan
Put the work away with one hand|ដាក់ការងារចេញដោយដៃម្ខាង|单手把工件放走|Cất sản phẩm bằng một tay|Itabi ang gawa gamit ang isang kamay|Ketepikan kerja dengan satu tangan
Put the work away with both hands|ដាក់ការងារចេញដោយដៃទាំងពីរ|双手把工件放走|Cất sản phẩm bằng hai tay|Itabi ang gawa gamit ang dalawang kamay|Ketepikan kerja dengan dua tangan
Put the work neatly on the stack|ដាក់ការងារលើគំនរឱ្យមានរបៀប|把工件整齐放到堆上|Đặt sản phẩm ngay ngắn lên chồng|Ilagay nang maayos ang gawa sa salansan|Letak kerja dengan kemas pada timbunan
One step or a turn of the body|បោះជំហានមួយ ឬបង្វិលខ្លួន|走一步或转身|Một bước hoặc xoay người|Isang hakbang o ikot ng katawan|Satu langkah atau pusingan badan
Bend down and come up|ឱនចុះ ហើយងើបឡើង|弯腰再起身|Cúi xuống và đứng lên|Yumuko at tumayo|Membongkok dan bangun
Stand up and sit down again|ក្រោកឈរ ហើយអង្គុយវិញ|站起再坐下|Đứng lên rồi ngồi lại|Tumayo at umupo muli|Berdiri dan duduk semula
Quick estimate|ប៉ាន់ស្មានរហ័ស|快速估算|Ước tính nhanh|Mabilis na tantiya|Anggaran pantas
No operations in this department.|មិនមានប្រតិបត្តិការក្នុងផ្នែកនេះទេ។|该部门没有工序。|Bộ phận này không có công đoạn.|Walang operasyon sa departamentong ito.|Tiada operasi dalam jabatan ini.
Attachment|គ្រឿងបន្ថែម|附件|Phụ kiện gá|Attachment|Alat tambahan
Needle|ម្ជុល|机针|Kim|Karayom|Jarum
Skill grade|កម្រិតជំនាញ|技能等级|Bậc tay nghề|Antas ng kasanayan|Gred kemahiran
SAM|SAM|SAM|SAM|SAM|SAM
SAM (s)|SAM (វិ.)|SAM（秒）|SAM (giây)|SAM (s)|SAM (s)
Khmer|ខ្មែរ|高棉文|Tiếng Khmer|Khmer|Khmer
English|អង់គ្លេស|英文|Tiếng Anh|Ingles|Inggeris
Chinese|ចិន|中文|Tiếng Trung|Intsik|Cina
Standard foot|ជើងទម្រធម្មតា|标准压脚|Chân vịt thường|Karaniwang paa|Tapak biasa
Hemming folder|ឧបករណ៍បត់ជាយ|卷边筒|Cữ cuốn lai|Panupi ng laylayan|Pelipat kelim
Rib guide|ឧបករណ៍នាំកន្ដោប|罗纹导架|Cữ dẫn bo|Gabay ng rib|Pemandu rib
Binder|ឧបករណ៍រុំគែម|包边筒|Cữ viền|Binder|Pembalut tepi
Tape feeder|ឧបករណ៍នាំខ្សែអាត់|送带器|Bộ dẫn dây|Tagapagpakain ng tape|Penyuap pita
Edge guide|ឧបករណ៍នាំគែម|边缘导架|Cữ mép|Gabay ng gilid|Pemandu tepi
Seam guide|ឧបករណ៍នាំថ្នេរ|缝份导架|Cữ đường may|Gabay ng tahi|Pemandu jahitan
Placket folder|ឧបករណ៍បត់ផ្ទាំងឡេវ|门襟折边筒|Cữ gấp nẹp|Panupi ng placket|Pelipat plaket
Compensating foot|ជើងទម្រខ្ពស់ទាប|高低压脚|Chân vịt cao thấp|Compensating foot|Tapak pampas
Elastic feeder|ឧបករណ៍នាំកៅស៊ូ|橡筋送料器|Bộ dẫn thun|Tagapagpakain ng garter|Penyuap getah
Zipper foot|ជើងទម្ររូត|拉链压脚|Chân vịt dây kéo|Paa para sa zipper|Tapak zip
Label guide|ឧបករណ៍នាំស្លាក|唛头定位器|Cữ nhãn|Gabay ng label|Pemandu label
Bartack clamp|ដង្កៀបដេរកិប|打枣压脚|Kẹp đính bọ|Pang-ipit ng bartack|Pengapit bartack
Button hole clamp|ដង្កៀបរន្ធឡេវ|锁眼压脚|Kẹp thùa khuy|Pang-ipit ng uhales|Pengapit lubang butang
Button clamp|ដង្កៀបឡេវ|钉扣夹|Kẹp nút|Pang-ipit ng butones|Pengapit butang
Embroidery hoop|ក្របប៉ាក់|绣花绷架|Khung thêu|Hoop ng burda|Gelung sulaman
Full width|ពេញអេក្រង់|全宽|Toàn chiều rộng|Buong lapad|Lebar penuh
Show the library|បង្ហាញបណ្ណាល័យ|显示工序库|Hiện thư viện|Ipakita ang library|Tunjuk pustaka
Confirm to machine layout|បញ្ជាក់ទៅប្លង់ម៉ាស៊ីន|确认并发到机器排位|Xác nhận sang sơ đồ máy|Kumpirmahin sa layout ng makina|Sahkan ke susun atur mesin
Send to machine layout|ផ្ញើទៅប្លង់ម៉ាស៊ីន|发到机器排位|Gửi sang sơ đồ máy|Ipadala sa layout ng makina|Hantar ke susun atur mesin
People on the line|មនុស្សលើខ្សែ|产线人数|Số người trên chuyền|Mga tao sa linya|Orang di barisan
Only the operations of the sewing line go to the layout.|មានតែប្រតិបត្តិការខ្សែដេរទេ ដែលទៅប្លង់។|只有缝制线的工序会进入排位。|Chỉ công đoạn của chuyền may được đưa vào sơ đồ.|Ang mga operasyon lang ng linya ng tahi ang mapupunta sa layout.|Hanya operasi barisan jahitan masuk ke susun atur.
All departments|គ្រប់ផ្នែក|所有部门|Tất cả bộ phận|Lahat ng departamento|Semua jabatan
Operation sheet|តារាងប្រតិបត្តិការ|工序表|Bảng công đoạn|Talaan ng operasyon|Helaian operasi
Plan from Garment Analysis|ផែនការពីការវិភាគសម្លៀកបំពាក់|来自成衣分析的方案|Kế hoạch từ Phân tích sản phẩm|Plano mula sa Garment Analysis|Pelan daripada Analisis Pakaian
Two-hand motions|ចលនាដៃទាំងពីរ|双手动作|Động tác hai tay|Galaw ng dalawang kamay|Gerakan dua tangan
No hands found in this video. Sample.|រកមិនឃើញដៃក្នុងវីដេអូនេះទេ។ គំរូ។|此视频未找到手部。示例。|Không thấy tay trong video này. Mẫu.|Walang nakitang kamay sa video. Halimbawa.|Tiada tangan dijumpai dalam video ini. Contoh.
From the codes below|ពីកូដចលនា|来自动作代码|Từ mã động tác|Mula sa mga code ng galaw|Daripada kod gerakan
No video analysed yet|មិនទាន់មានវីដេអូវិភាគ|尚无已分析视频|Chưa có video phân tích|Wala pang nasuring video|Belum ada video dianalisis
Open AI Motion|បើក AI ចលនា|打开 AI 动作|Mở AI Động tác|Buksan ang AI Motion|Buka AI Gerakan
No time yet. Add motions, or take a time study.|មិនទាន់មានពេលវេលា។ បន្ថែមចលនា ឬវាស់ពេលវេលា។|尚无时间。请添加动作或进行测时。|Chưa có thời gian. Thêm động tác hoặc bấm giờ.|Wala pang oras. Magdagdag ng galaw o mag-time study.|Belum ada masa. Tambah gerakan atau buat kajian masa.
No timing yet|មិនទាន់វាស់ពេល|尚未测时|Chưa đo giờ|Wala pang oras|Belum diukur
Reason, if you like|មូលហេតុ បើចង់|原因（可不填）|Lý do, nếu muốn|Dahilan, kung gusto mo|Sebab, jika mahu
Use these times|ប្រើពេលវេលាទាំងនេះ|使用这些时间|Dùng các thời gian này|Gamitin ang mga oras na ito|Guna masa ini
Saved automatically|រក្សាទុកដោយស្វ័យប្រវត្តិ|自动保存|Tự động lưu|Awtomatikong naka-save|Disimpan automatik
Editing as|កែសម្រួលដោយ|编辑人|Đang sửa với tên|Nag-e-edit bilang|Menyunting sebagai
Time study|វាស់ពេលវេលា|测时|Bấm giờ|Time study|Kajian masa
per hour|ក្នុងមួយម៉ោង|每小时|mỗi giờ|bawat oras|sejam
Version #|កំណែ #|版本 #|Phiên bản #|Bersyon #|Versi #
Add the operation to the garment to change it.|បន្ថែមប្រតិបត្តិការទៅក្នុងសម្លៀកបំពាក់ ដើម្បីកែវា។|请先将工序加入该服装再修改。|Thêm công đoạn vào sản phẩm để sửa.|Idagdag ang operasyon sa damit para mabago ito.|Tambah operasi ke pakaian untuk mengubahnya.
Training demo — TEST FACTORY CO LTD; changes are kept in this browser; added and deleted operations only until you leave the page.|គំរូបណ្តុះបណ្តាល — TEST FACTORY CO LTD; ការកែប្រែរក្សាទុកក្នុងកម្មវិធីរុករកនេះ; ប្រតិបត្តិការដែលបន្ថែម ឬលុប នៅរហូតដល់អ្នកចាកចេញពីទំព័រ។|培训演示 — TEST FACTORY CO LTD；更改保存在此浏览器中；新增和删除的工序仅保留到离开页面。|Bản demo đào tạo — TEST FACTORY CO LTD; thay đổi được lưu trong trình duyệt này; công đoạn thêm và xóa chỉ giữ đến khi rời trang.|Training demo — TEST FACTORY CO LTD; naka-save ang mga pagbabago sa browser na ito; ang idinagdag at binurang operasyon ay hanggang umalis ka lang sa pahina.|Demo latihan — TEST FACTORY CO LTD; perubahan disimpan dalam pelayar ini; operasi yang ditambah dan dipadam hanya sehingga anda meninggalkan halaman.
Export|នាំចេញ|导出|Xuất|I-export|Eksport
Pick panel with one hand|យកបំណែកដោយដៃម្ខាង|单手取裁片|Lấy chi tiết bằng một tay|Kunin ang piyesa gamit ang isang kamay|Ambil panel dengan sebelah tangan
Pick panel with both hands|យកបំណែកដោយដៃទាំងពីរ|双手取裁片|Lấy chi tiết bằng hai tay|Kunin ang piyesa gamit ang dalawang kamay|Ambil panel dengan dua tangan
Pick bundle tie / ticket|យកខ្សែចង ឬស្លាកបាច់|取扎绳/扎票|Lấy dây buộc / phiếu bó|Kunin ang tali o tiket ng bundle|Ambil pengikat / tiket berkas
Move to hanger / another place|ផ្លាស់ទៅទីព្យួរ ឬកន្លែងផ្សេង|移到挂架/其他位置|Chuyển đến giá treo / chỗ khác|Ilipat sa hanger o ibang lugar|Alih ke penyangkut / tempat lain
Align parts to a position|តម្រឹមបំណែកទៅទីតាំងមួយ|将裁片对准一个位置|Căn chi tiết vào một vị trí|Ihanay ang piyesa sa isang posisyon|Jajarkan bahagian ke satu kedudukan
Align parts in two positions|តម្រឹមបំណែកនៅទីតាំងពីរ|将裁片对准两个位置|Căn chi tiết ở hai vị trí|Ihanay ang piyesa sa dalawang posisyon|Jajarkan bahagian pada dua kedudukan
Adjust panel / smooth|កែតម្រូវ ឬធ្វើឱ្យបំណែករាបស្មើ|调整/抚平裁片|Chỉnh / vuốt phẳng chi tiết|Ayusin o patagin ang piyesa|Laras / ratakan panel
Move panel under presser foot|ដាក់បំណែកក្រោមជើងទម្រ|把裁片送到压脚下|Đưa chi tiết vào dưới chân vịt|Ilagay ang piyesa sa ilalim ng presser foot|Letak panel di bawah tapak penekan
Sewing machine operation (seam)|ការដេរដោយម៉ាស៊ីន (ថ្នេរ)|机器车缝（缝线）|May bằng máy (đường may)|Pagtahi sa makina (tahi)|Operasi mesin jahit (jahitan)
Short seam, under 10 cm|ថ្នេរខ្លី ក្រោម 10 cm|短缝，10 cm 以下|Đường may ngắn, dưới 10 cm|Maikling tahi, wala pang 10 cm|Jahitan pendek, bawah 10 cm
Short seam, under # cm|ថ្នេរខ្លី ក្រោម # cm|短缝，# cm 以下|Đường may ngắn, dưới # cm|Maikling tahi, wala pang # cm|Jahitan pendek, bawah # cm
Press control button|ចុចប៊ូតុងបញ្ជា|按控制按钮|Bấm nút điều khiển|Pindutin ang control button|Tekan butang kawalan
Adjust needle by hand wheel|កែម្ជុលដោយកង់ដៃ|用手轮调整机针|Chỉnh kim bằng bánh đà|Ayusin ang karayom gamit ang hand wheel|Laras jarum dengan roda tangan
Trim / cut with scissors|កាត់ដោយកន្ត្រៃ|用剪刀修剪|Cắt bằng kéo|Gupitin gamit ang gunting|Potong dengan gunting
Trim thread with snips|កាត់អំបោះដោយកន្ត្រៃតូច|用纱剪剪线|Cắt chỉ bằng kéo bấm|Gupitin ang sinulid gamit ang snips|Potong benang dengan gunting kecil
Put part aside in stack|ដាក់បំណែកលើគំនរ|把裁片放到堆上|Đặt chi tiết sang chồng|Itabi ang piyesa sa tumpok|Letak bahagian ke timbunan
Turn body / step to the side|បង្វែរខ្លួន ឬបោះជំហានទៅម្ខាង|转身/向侧迈步|Xoay người / bước sang bên|Lumiko o humakbang sa gilid|Pusing badan / melangkah ke sisi
Garment operations|ប្រតិបត្តិការសម្លៀកបំពាក់|成衣工序|Công đoạn của sản phẩm|Mga operasyon ng damit|Operasi pakaian
Style number|លេខម៉ូដ|款号|Số mã hàng|Numero ng style|Nombor gaya
An empty garment|សម្លៀកបំពាក់ទទេ|空白款式|Sản phẩm trống|Walang laman na damit|Pakaian kosong
Editing|កំពុងកែ|编辑中|Đang sửa|Ine-edit|Sedang diedit
Confirmed|បានបញ្ជាក់|已确认|Đã xác nhận|Kumpirmado|Disahkan
Confirmed by|បញ្ជាក់ដោយ|确认人|Xác nhận bởi|Kinumpirma ni|Disahkan oleh
Confirm and save|បញ្ជាក់ និងរក្សាទុក|确认并保存|Xác nhận và lưu|Kumpirmahin at i-save|Sahkan dan simpan
Drag operations here, or press + beside an operation.|អូសប្រតិបត្តិការមកទីនេះ ឬចុច + ក្បែរប្រតិបត្តិការ។|把工序拖到这里，或点工序旁的 +。|Kéo công đoạn vào đây hoặc bấm + bên cạnh công đoạn.|I-drag dito ang operasyon, o pindutin ang + sa tabi nito.|Seret operasi ke sini, atau tekan + di sebelah operasi.
Drag an operation into the garment or press +. Double click opens its motion codes.|អូសប្រតិបត្តិការទៅក្នុងសម្លៀកបំពាក់ ឬចុច +។ ចុចពីរដងដើម្បីបើកកូដចលនា។|把工序拖进成衣，或点 +。双击可打开动作代码。|Kéo công đoạn vào sản phẩm hoặc bấm +. Bấm đúp để mở mã động tác.|I-drag ang operasyon sa damit o pindutin ang +. I-double click para buksan ang mga motion code.|Seret operasi ke dalam pakaian atau tekan +. Klik dua kali untuk membuka kod gerakan.
This garment is confirmed. Click Edit to change its operations.|សម្លៀកបំពាក់នេះបានបញ្ជាក់ហើយ។ ចុច កែ ដើម្បីប្តូរប្រតិបត្តិការ។|此成衣已确认。点“编辑”可更改工序。|Sản phẩm này đã xác nhận. Bấm Sửa để đổi công đoạn.|Kumpirmado na ang damit na ito. I-click ang Edit para baguhin ang mga operasyon.|Pakaian ini telah disahkan. Klik Edit untuk menukar operasinya.
Confirmed and saved. The cost and the line now use this list.|បានបញ្ជាក់ និងរក្សាទុក។ តម្លៃ និងខ្សែផលិតកម្មប្រើបញ្ជីនេះហើយ។|已确认并保存。成本和生产线现在使用此清单。|Đã xác nhận và lưu. Chi phí và chuyền dùng danh sách này.|Kumpirmado at naka-save. Ito na ang listahang gamit ng gastos at linya.|Disahkan dan disimpan. Kos dan barisan kini menggunakan senarai ini.
Add at least one sewing operation to confirm.|បន្ថែមប្រតិបត្តិការដេរយ៉ាងតិចមួយ ដើម្បីបញ្ជាក់។|至少加入一个车缝工序才能确认。|Thêm ít nhất một công đoạn may để xác nhận.|Magdagdag ng kahit isang operasyon sa pagtahi para makumpirma.|Tambah sekurang-kurangnya satu operasi jahitan untuk mengesahkan.
Training demo — TEST FACTORY CO LTD; garments are kept in this browser only.|ការសាកល្បងបណ្តុះបណ្តាល — TEST FACTORY CO LTD; សម្លៀកបំពាក់រក្សាទុកតែក្នុងកម្មវិធីរុករកនេះ។|培训演示 — TEST FACTORY CO LTD；成衣只保存在此浏览器中。|Bản demo đào tạo — TEST FACTORY CO LTD; sản phẩm chỉ lưu trong trình duyệt này.|Training demo — TEST FACTORY CO LTD; dito lang sa browser na ito naka-save ang mga damit.|Demo latihan — TEST FACTORY CO LTD; pakaian disimpan dalam pelayar ini sahaja.
Training demo — TEST FACTORY CO LTD; versions are kept in this browser, other changes only until you leave the page.|ការសាកល្បងបណ្តុះបណ្តាល — TEST FACTORY CO LTD; កំណែរក្សាទុកក្នុងកម្មវិធីរុករកនេះ ការផ្លាស់ប្តូរផ្សេងទៀតរក្សាទុករហូតដល់អ្នកចាកចេញពីទំព័រ។|培训演示 — TEST FACTORY CO LTD；版本保存在此浏览器中，其他更改在离开页面后消失。|Bản demo đào tạo — TEST FACTORY CO LTD; các phiên bản lưu trong trình duyệt này, thay đổi khác chỉ giữ đến khi rời trang.|Training demo — TEST FACTORY CO LTD; naka-save sa browser na ito ang mga bersyon, ang ibang pagbabago ay hanggang umalis ka sa page.|Demo latihan — TEST FACTORY CO LTD; versi disimpan dalam pelayar ini, perubahan lain hanya sehingga anda meninggalkan halaman.
Motion codes|កូដចលនា|动作代码|Mã động tác|Mga motion code|Kod gerakan
Motion codes and versions|កូដចលនា និងកំណែ|动作代码和版本|Mã động tác và phiên bản|Mga motion code at bersyon|Kod gerakan dan versi
Versions|កំណែ|版本|Phiên bản|Mga bersyon|Versi
Library time|ពេលវេលាបណ្ណាល័យ|工序库时间|Thời gian thư viện|Oras sa library|Masa pustaka
Seam|ថ្នេរ|缝线|Đường may|Tahi|Jahitan
Already in the garment, click to take it out|មានក្នុងសម្លៀកបំពាក់ហើយ ចុចដើម្បីយកចេញ|已在成衣中，点击可取出|Đã có trong sản phẩm, bấm để lấy ra|Nasa damit na, i-click para alisin|Sudah dalam pakaian, klik untuk mengeluarkan
Add to the garment|បន្ថែមទៅសម្លៀកបំពាក់|加入成衣|Thêm vào sản phẩm|Idagdag sa damit|Tambah ke pakaian
Use this version in this garment|ប្រើកំណែនេះក្នុងសម្លៀកបំពាក់នេះ|在此成衣中使用这个版本|Dùng phiên bản này cho sản phẩm này|Gamitin ang bersyong ito sa damit na ito|Guna versi ini dalam pakaian ini
This garment now uses version #|សម្លៀកបំពាក់នេះប្រើកំណែ # ហើយ|此成衣现在使用版本 #|Sản phẩm này đang dùng phiên bản #|Bersyon # na ang gamit ng damit na ito|Pakaian ini kini menggunakan versi #
Make it the library time|ធ្វើជាពេលវេលាបណ្ណាល័យ|设为工序库时间|Đặt làm thời gian thư viện|Gawing oras sa library|Jadikan masa pustaka
Version # is the library time now|កំណែ # ជាពេលវេលាបណ្ណាល័យហើយ|版本 # 现在是工序库时间|Phiên bản # nay là thời gian thư viện|Bersyon # na ang oras sa library|Versi # kini masa pustaka
Saved as version #|បានរក្សាទុកជាកំណែ #|已保存为版本 #|Đã lưu thành phiên bản #|Na-save bilang bersyon #|Disimpan sebagai versi #
Save as version #|រក្សាទុកជាកំណែ #|保存为版本 #|Lưu thành phiên bản #|I-save bilang bersyon #|Simpan sebagai versi #
Video #|វីដេអូ #|视频 #|Video #|Video #|Video #
Code set|សំណុំកូដ|代码集|Bộ mã|Code set|Set kod
Code sets|សំណុំកូដ|代码集|Các bộ mã|Mga code set|Set kod
Motion Code Sets|សំណុំកូដចលនា|动作代码集|Bộ mã động tác|Mga Motion Code Set|Set Kod Gerakan
Motions saved with this version|ចលនាដែលរក្សាទុកជាមួយកំណែនេះ|随此版本保存的动作|Động tác lưu cùng phiên bản này|Mga galaw na naka-save sa bersyong ito|Gerakan disimpan bersama versi ini
Read by the AI from the video|AI អានពីវីដេអូ|由 AI 从视频读取|AI đọc từ video|Binasa ng AI mula sa video|Dibaca oleh AI daripada video
Sample motions, no video yet|ចលនាគំរូ មិនទាន់មានវីដេអូ|示例动作，还没有视频|Động tác mẫu, chưa có video|Sample na galaw, wala pang video|Gerakan contoh, belum ada video
The blue time is this operation counted with that set. Sewing time stays as measured.|ពេលវេលាពណ៌ខៀវ គឺប្រតិបត្តិការនេះគណនាតាមសំណុំកូដនោះ។ ពេលដេរនៅដូចដែលបានវាស់។|蓝色时间是用该代码集计算的此工序时间。车缝时间保持实测值。|Thời gian màu xanh là công đoạn này tính theo bộ mã đó. Thời gian may giữ như đã đo.|Ang asul na oras ay ang operasyong ito ayon sa set na iyon. Nananatili ang nasukat na oras ng pagtahi.|Masa biru ialah operasi ini dikira dengan set itu. Masa jahitan kekal seperti yang diukur.
Loading the motions…|កំពុងផ្ទុកចលនា…|正在载入动作…|Đang tải động tác…|Nilo-load ang mga galaw…|Memuatkan gerakan…
No hands were found in this video, so the list below is a sample.|រកមិនឃើញដៃក្នុងវីដេអូនេះទេ ដូច្នេះបញ្ជីខាងក្រោមជាគំរូ។|此视频中没有找到手，下面的清单是示例。|Không thấy bàn tay trong video này nên danh sách dưới đây là mẫu.|Walang nakitang kamay sa video na ito, kaya sample ang listahan sa ibaba.|Tiada tangan ditemui dalam video ini, jadi senarai di bawah ialah contoh.
The saved video analysis could not be loaded.|មិនអាចផ្ទុកការវិភាគវីដេអូដែលបានរក្សាទុកទេ។|无法载入已保存的视频分析。|Không tải được phân tích video đã lưu.|Hindi ma-load ang naka-save na pagsusuri ng video.|Analisis video yang disimpan tidak dapat dimuatkan.
Motion|ចលនា|动作|Động tác|Galaw|Gerakan
Hand|ដៃ|手|Tay|Kamay|Tangan
Times|ចំនួនដង|次数|Số lần|Ilang beses|Kali
Both|ទាំងពីរ|双手|Cả hai|Pareho|Kedua-dua
No code for this motion|គ្មានកូដសម្រាប់ចលនានេះ|此动作没有代码|Chưa có mã cho động tác này|Walang code para sa galaw na ito|Tiada kod untuk gerakan ini
Add motion|បន្ថែមចលនា|添加动作|Thêm động tác|Magdagdag ng galaw|Tambah gerakan
Use the times of this set|ប្រើពេលវេលានៃសំណុំនេះ|使用此代码集的时间|Dùng thời gian của bộ này|Gamitin ang mga oras ng set na ito|Guna masa set ini
Back to the saved motions|ត្រឡប់ទៅចលនាដែលបានរក្សាទុក|恢复已保存的动作|Về động tác đã lưu|Bumalik sa naka-save na galaw|Kembali ke gerakan yang disimpan
with 15% allowance|រួមបន្ថែម 15%|含 15% 宽放|gồm 15% bù hao|may 15% allowance|dengan elaun 15%
with #% allowance|រួមបន្ថែម #%|含 #% 宽放|gồm #% bù hao|may #% allowance|dengan elaun #%
Reason for the change|មូលហេតុនៃការប្តូរ|更改原因|Lý do thay đổi|Dahilan ng pagbabago|Sebab perubahan
e.g. The seam is shorter on this style|ឧ. ថ្នេរខ្លីជាងនៅលើម៉ូដនេះ|例如：此款的缝线较短|vd. Đường may của mã này ngắn hơn|hal. Mas maikli ang tahi sa style na ito|cth. Jahitan lebih pendek pada gaya ini
Made by|ធ្វើដោយ|制作人|Người làm|Ginawa ni|Dibuat oleh
Seam length (cm)|ប្រវែងថ្នេរ (cm)|缝线长度 (cm)|Chiều dài đường may (cm)|Haba ng tahi (cm)|Panjang jahitan (cm)
Write the reason, then save.|សរសេរមូលហេតុ រួចរក្សាទុក។|先写原因，再保存。|Ghi lý do rồi lưu.|Isulat ang dahilan, saka i-save.|Tulis sebab, kemudian simpan.
The garment is confirmed. Click Edit in the garment first to change it.|សម្លៀកបំពាក់បានបញ្ជាក់ហើយ។ ចុច កែ ក្នុងសម្លៀកបំពាក់ជាមុនសិន។|成衣已确认。请先在成衣中点“编辑”。|Sản phẩm đã xác nhận. Bấm Sửa trong sản phẩm trước.|Kumpirmado na ang damit. I-click muna ang Edit sa damit.|Pakaian telah disahkan. Klik Edit pada pakaian dahulu.
This operation is no longer in the library.|ប្រតិបត្តិការនេះលែងមានក្នុងបណ្ណាល័យ។|此工序已不在工序库中。|Công đoạn này không còn trong thư viện.|Wala na sa library ang operasyong ito.|Operasi ini tiada lagi dalam pustaka.
Move left or right to change the width|រំកិលឆ្វេង ឬស្តាំ ដើម្បីប្តូរទទឹង|左右移动可调整宽度|Kéo trái hoặc phải để đổi độ rộng|Igalaw pakaliwa o pakanan para baguhin ang lapad|Gerakkan ke kiri atau kanan untuk mengubah lebar
Normal quality|គុណភាពធម្មតា|普通质量|Chất lượng thường|Normal na kalidad|Kualiti biasa
High quality|គុណភាពខ្ពស់|高质量|Chất lượng cao|Mataas na kalidad|Kualiti tinggi
Simple quality|គុណភាពសាមញ្ញ|简单质量|Chất lượng đơn giản|Simpleng kalidad|Kualiti ringkas
AI video|វីដេអូ AI|AI 视频|Video AI|AI video|Video AI
First time of this operation|ពេលវេលាដំបូងនៃប្រតិបត្តិការនេះ|此工序的第一个时间|Thời gian đầu tiên của công đoạn này|Unang oras ng operasyong ito|Masa pertama operasi ini
New time study|ការវាស់ពេលថ្មី|新的时间研究|Đo thời gian mới|Bagong time study|Kajian masa baharu
The shoulder is shorter on this style|ស្មាខ្លីជាងនៅលើម៉ូដនេះ|此款的肩部较短|Vai của mã này ngắn hơn|Mas maikli ang balikat sa style na ito|Bahu lebih pendek pada gaya ini
The buyer wants tape inside the seam|អ្នកទិញចង់បានខ្សែបូនៅក្នុងថ្នេរ|买家要求缝内加带|Khách muốn có dây viền trong đường may|Gusto ng buyer ng tape sa loob ng tahi|Pembeli mahu pita di dalam jahitan
The sleeve opening is wider|មាត់ដៃអាវធំជាង|袖口较宽|Cửa tay rộng hơn|Mas malapad ang bukana ng manggas|Bukaan lengan lebih lebar
Short body|តួអាវខ្លី|短衣身|Thân ngắn|Maikling katawan|Badan pendek
Long body with a side slit|តួអាវវែងមានឆែកចំហៀង|长衣身带侧开衩|Thân dài có xẻ bên|Mahabang katawan na may hiwa sa gilid|Badan panjang dengan belahan sisi
New folder on the machine|ឧបករណ៍បត់ថ្មីនៅលើម៉ាស៊ីន|机器上装了新的卷边器|Cữ cuốn mới trên máy|Bagong folder sa makina|Pelipat baharu pada mesin
Hem is 3 cm instead of 2 cm|ជាយ 3 cm ជំនួស 2 cm|下摆 3 cm，不是 2 cm|Lai 3 cm thay vì 2 cm|3 cm ang laylayan sa halip na 2 cm|Kelim 3 cm, bukan 2 cm
Hem is # cm instead of # cm|ជាយ # cm ជំនួស # cm|下摆 # cm，不是 # cm|Lai # cm thay vì # cm|# cm ang laylayan sa halip na # cm|Kelim # cm, bukan # cm
Collar comes ready pressed|កអាវអ៊ុតរួចស្រេច|领子已预先烫好|Cổ đã ủi sẵn|Plantsado na ang kuwelyo|Kolar sudah siap digosok
Two layers in the hood|មួកពីរជាន់|帽子有两层|Mũ hai lớp|Dalawang patong ang hood|Hud dua lapisan
The operations of this garment were confirmed in Garment Analysis. Change them there.|ប្រតិបត្តិការនៃសម្លៀកបំពាក់នេះបានបញ្ជាក់ក្នុងការវិភាគសម្លៀកបំពាក់។ សូមប្តូរនៅទីនោះ។|此成衣的工序已在成衣分析中确认，请在那里更改。|Công đoạn của sản phẩm này đã xác nhận ở Phân tích sản phẩm. Hãy đổi ở đó.|Kinumpirma sa Garment Analysis ang mga operasyon ng damit na ito. Doon baguhin.|Operasi pakaian ini disahkan dalam Analisis Pakaian. Tukar di sana.
The AI sees the motions of both hands in a video. A code set turns every motion into a code with a time. Keep one set or several, like account codes in bookkeeping.|AI មើលឃើញចលនាដៃទាំងពីរក្នុងវីដេអូ។ សំណុំកូដប្តូរចលនានីមួយៗទៅជាកូដដែលមានពេលវេលា។ អាចមានសំណុំមួយ ឬច្រើន ដូចកូដគណនីក្នុងគណនេយ្យ។|AI 从视频中看到双手的动作。代码集把每个动作变成带时间的代码。可以保留一套或多套，就像会计科目代码。|AI thấy động tác của hai tay trong video. Bộ mã đổi mỗi động tác thành một mã có thời gian. Giữ một hay nhiều bộ, như mã tài khoản kế toán.|Nakikita ng AI ang galaw ng dalawang kamay sa video. Ginagawang code na may oras ng code set ang bawat galaw. Isa o ilang set ang puwede, tulad ng account codes sa bookkeeping.|AI melihat gerakan kedua-dua tangan dalam video. Set kod menukar setiap gerakan kepada kod dengan masa. Simpan satu set atau beberapa, seperti kod akaun.
What the AI sees, and the code it writes|អ្វីដែល AI មើលឃើញ និងកូដដែលវាសរសេរ|AI 看到的动作和写出的代码|AI thấy gì và ghi mã nào|Ang nakikita ng AI, at ang code na isinusulat nito|Apa yang AI lihat, dan kod yang ditulisnya
Measured in # videos|វាស់ក្នុងវីដេអូ #|在 # 个视频中测得|Đo trong # video|Sinukat sa # video|Diukur dalam # video
Use the time measured in the videos|ប្រើពេលវេលាដែលវាស់ក្នុងវីដេអូ|使用视频中测得的时间|Dùng thời gian đo trong video|Gamitin ang oras na nasukat sa mga video|Guna masa yang diukur dalam video
use|ប្រើ|使用|dùng|gamitin|guna
same time|ពេលដូចគ្នា|时间相同|cùng thời gian|parehong oras|masa sama
Main|មេ|主|Chính|Pangunahin|Utama
Main set|សំណុំមេ|主代码集|Bộ chính|Pangunahing set|Set utama
Make it the main set|ធ្វើជាសំណុំមេ|设为主代码集|Đặt làm bộ chính|Gawing pangunahing set|Jadikan set utama
The AI writes its motions in this set now|AI សរសេរចលនាតាមសំណុំនេះហើយ|AI 现在用此代码集写动作|AI nay ghi động tác theo bộ này|Sa set na ito na isinusulat ng AI ang mga galaw|AI kini menulis gerakan dalam set ini
New code set|សំណុំកូដថ្មី|新代码集|Bộ mã mới|Bagong code set|Set kod baharu
Edit code set|កែសំណុំកូដ|编辑代码集|Sửa bộ mã|I-edit ang code set|Edit set kod
Copy this set|ចម្លងសំណុំនេះ|复制此代码集|Sao chép bộ này|Kopyahin ang set na ito|Salin set ini
Copied. Give it a name.|បានចម្លង។ សូមដាក់ឈ្មោះ។|已复制。请命名。|Đã sao chép. Hãy đặt tên.|Nakopya na. Bigyan ito ng pangalan.|Disalin. Berikan nama.
Delete code set|លុបសំណុំកូដ|删除代码集|Xóa bộ mã|Burahin ang code set|Padam set kod
Delete code|លុបកូដ|删除代码|Xóa mã|Burahin ang code|Padam kod
Edit code|កែកូដ|编辑代码|Sửa mã|I-edit ang code|Edit kod
Group|ក្រុម|组别|Nhóm|Grupo|Kumpulan
Motion it stands for|ចលនាដែលកូដតំណាង|代表的动作|Động tác tương ứng|Galaw na kinakatawan nito|Gerakan yang diwakili
Checked by an IE|ពិនិត្យដោយ IE|已由 IE 检查|Đã được IE kiểm tra|Sinuri ng IE|Diperiksa oleh IE
Checked|បានពិនិត្យ|已检查|Đã kiểm tra|Nasuri na|Telah diperiksa
Not checked|មិនទាន់ពិនិត្យ|未检查|Chưa kiểm tra|Hindi pa nasuri|Belum diperiksa
Not used|មិនប្រើ|未使用|Không dùng|Hindi ginagamit|Tidak digunakan
Switch off|បិទ|停用|Tắt|Isara|Matikan
Switch on|បើក|启用|Bật|Buksan|Hidupkan
Search code or motion|ស្វែងរកកូដ ឬចលនា|搜索代码或动作|Tìm mã hoặc động tác|Maghanap ng code o galaw|Cari kod atau gerakan
No code matches.|គ្មានកូដត្រូវគ្នា។|没有匹配的代码。|Không có mã phù hợp.|Walang tugmang code.|Tiada kod sepadan.
This set is empty. Add a code or import them from Excel.|សំណុំនេះទទេ។ បន្ថែមកូដ ឬនាំចូលពី Excel។|此代码集为空。请添加代码或从 Excel 导入。|Bộ này trống. Thêm mã hoặc nhập từ Excel.|Walang laman ang set. Magdagdag ng code o mag-import mula Excel.|Set ini kosong. Tambah kod atau import dari Excel.
This code is already in the set.|កូដនេះមានក្នុងសំណុំហើយ។|此代码已在代码集中。|Mã này đã có trong bộ.|Nasa set na ang code na ito.|Kod ini sudah ada dalam set.
This name is already used.|ឈ្មោះនេះបានប្រើហើយ។|此名称已使用。|Tên này đã được dùng.|Ginagamit na ang pangalang ito.|Nama ini sudah digunakan.
e.g. Denim standard|ឧ. ស្តង់ដារខោខូវប៊យ|例如：牛仔标准|vd. Chuẩn denim|hal. Denim standard|cth. Piawaian denim
Note|កំណត់ចំណាំ|备注|Ghi chú|Tala|Nota
An empty set|សំណុំទទេ|空代码集|Bộ trống|Walang laman na set|Set kosong
Import codes|នាំចូលកូដ|导入代码|Nhập mã|Mag-import ng mga code|Import kod
Rows from Excel|ជួរពី Excel|Excel 中的行|Các dòng từ Excel|Mga row mula Excel|Baris dari Excel
Paste rows copied from Excel: code, description, group, TMU. A code that is already in the set is left out.|បិទភ្ជាប់ជួរពី Excel៖ កូដ ការពិពណ៌នា ក្រុម TMU។ កូដដែលមានហើយនឹងត្រូវរំលង។|粘贴从 Excel 复制的行：代码、说明、组别、TMU。已有的代码会跳过。|Dán các dòng từ Excel: mã, mô tả, nhóm, TMU. Mã đã có sẽ bị bỏ qua.|I-paste ang mga row mula Excel: code, paglalarawan, grupo, TMU. Lalaktawan ang code na nasa set na.|Tampal baris dari Excel: kod, keterangan, kumpulan, TMU. Kod yang sudah ada akan dilangkau.
will be taken out of this set. Saved operation versions keep their times.|នឹងត្រូវដកចេញពីសំណុំនេះ។ កំណែដែលបានរក្សាទុកនៅរក្សាពេលវេលាដដែល។|将从此代码集中移除。已保存的工序版本保留原时间。|sẽ bị lấy khỏi bộ này. Các phiên bản đã lưu giữ nguyên thời gian.|ay aalisin sa set na ito. Mananatili ang oras ng mga naka-save na bersyon.|akan dikeluarkan daripada set ini. Versi operasi yang disimpan mengekalkan masanya.
and all its codes will be deleted. Saved operation versions keep their times.|និងកូដទាំងអស់របស់វានឹងត្រូវលុប។ កំណែដែលបានរក្សាទុកនៅរក្សាពេលវេលាដដែល។|及其所有代码将被删除。已保存的工序版本保留原时间。|và mọi mã của nó sẽ bị xóa. Các phiên bản đã lưu giữ nguyên thời gian.|at lahat ng code nito ay buburahin. Mananatili ang oras ng mga naka-save na bersyon.|dan semua kodnya akan dipadam. Versi operasi yang disimpan mengekalkan masanya.
The three sample sets come back. Sets and codes you added or changed here are removed.|សំណុំគំរូបីត្រឡប់មកវិញ។ សំណុំ និងកូដដែលអ្នកបានបន្ថែម ឬកែ នឹងត្រូវលុប។|恢复三套示例代码集。您添加或更改的代码集和代码会被删除。|Ba bộ mẫu sẽ trở lại. Bộ và mã bạn đã thêm hoặc sửa sẽ bị xóa.|Babalik ang tatlong sample set. Aalisin ang mga set at code na idinagdag o binago mo.|Tiga set contoh kembali. Set dan kod yang anda tambah atau ubah akan dibuang.
Training demo. The codes and TMU are sample figures, not the official tables. A factory imports the table it has a licence for. The sets are kept in this browser only.|ការសាកល្បងបណ្តុះបណ្តាល។ កូដ និង TMU ជាលេខគំរូ មិនមែនតារាងផ្លូវការទេ។ រោងចក្រនាំចូលតារាងដែលខ្លួនមានអាជ្ញាប័ណ្ណ។ សំណុំរក្សាទុកតែក្នុងកម្មវិធីរុករកនេះ។|培训演示。代码和 TMU 为示例数字，不是官方表。工厂可导入自己有许可的表。代码集只保存在此浏览器中。|Bản demo đào tạo. Mã và TMU là số mẫu, không phải bảng chính thức. Nhà máy nhập bảng mà mình có giấy phép. Các bộ chỉ lưu trong trình duyệt này.|Training demo. Sample lang ang mga code at TMU, hindi opisyal na table. Ini-import ng pabrika ang table na may lisensya ito. Dito lang sa browser naka-save ang mga set.|Demo latihan. Kod dan TMU ialah angka contoh, bukan jadual rasmi. Kilang mengimport jadual yang ada lesennya. Set disimpan dalam pelayar ini sahaja.
Reach|លូកដៃ|伸手|Với tay|Abot|Capai
Grasp|ចាប់|抓取|Nắm|Hawak|Genggam
Move the part|ផ្លាស់ទីបំណែក|移动裁片|Đưa chi tiết|Ilipat ang piyesa|Gerakkan bahagian
Place the part|ដាក់បំណែក|放置裁片|Đặt chi tiết|Ilagay ang piyesa|Letak bahagian
Put aside|ដាក់ទៅម្ខាង|放到一边|Để sang bên|Itabi|Ketepikan
Wait|រង់ចាំ|等待|Chờ|Hintay|Tunggu
Trim|កាត់|修剪|Cắt chỉ|Gupit|Potong
Machine button|ប៊ូតុងម៉ាស៊ីន|机器按钮|Nút máy|Button ng makina|Butang mesin
Move the body|ផ្លាស់ទីខ្លួន|移动身体|Di chuyển người|Igalaw ang katawan|Gerakkan badan
General sewing data|ទិន្នន័យដេរទូទៅ|通用缝纫数据|Dữ liệu may chung|Pangkalahatang datos sa pagtahi|Data jahitan am
Short list for quick estimates|បញ្ជីខ្លីសម្រាប់ប៉ាន់ស្មានរហ័ស|快速估算用的简短清单|Danh sách ngắn để ước tính nhanh|Maikling listahan para sa mabilis na tantiya|Senarai ringkas untuk anggaran pantas
The company's own standard|ស្តង់ដារផ្ទាល់របស់ក្រុមហ៊ុន|公司自己的标准|Chuẩn riêng của công ty|Sariling pamantayan ng kompanya|Piawaian syarikat sendiri
Reach, near|លូកដៃ ជិត|伸手，近|Với tay, gần|Abot, malapit|Capai, dekat
Reach, far|លូកដៃ ឆ្ងាយ|伸手，远|Với tay, xa|Abot, malayo|Capai, jauh
Pick one part|យកបំណែកមួយ|取一片|Lấy một chi tiết|Kumuha ng isang piyesa|Ambil satu bahagian
Pick two parts together|យកបំណែកពីរព្រមគ្នា|同时取两片|Lấy hai chi tiết cùng lúc|Kumuha ng dalawang piyesa|Ambil dua bahagian bersama
Bring the part to the needle|យកបំណែកទៅម្ជុល|把裁片送到针下|Đưa chi tiết đến kim|Dalhin ang piyesa sa karayom|Bawa bahagian ke jarum
Place one edge|ដាក់គែមមួយ|放好一边|Đặt một mép|Ilagay ang isang gilid|Letak satu tepi
Match two edges|តម្រូវគែមពីរ|对齐两边|Khớp hai mép|Itugma ang dalawang gilid|Padankan dua tepi
Sew a straight seam|ដេរថ្នេរត្រង់|车直线|May đường thẳng|Magtahi nang tuwid|Jahit lurus
Sew a curved seam|ដេរថ្នេរកោង|车弧线|May đường cong|Magtahi nang pakurba|Jahit lengkung
Hold the part|កាន់បំណែក|拿住裁片|Giữ chi tiết|Hawakan ang piyesa|Pegang bahagian
Press the machine button|ចុចប៊ូតុងម៉ាស៊ីន|按机器按钮|Bấm nút máy|Pindutin ang button ng makina|Tekan butang mesin
Cut the thread|កាត់អំបោះ|剪线|Cắt chỉ|Gupitin ang sinulid|Potong benang
Put the part aside|ដាក់បំណែកទៅម្ខាង|把裁片放到一边|Để chi tiết sang bên|Itabi ang piyesa|Ketepikan bahagian
Turn or step|បង្វែរខ្លួន ឬបោះជំហាន|转身或迈步|Xoay hoặc bước|Lumiko o humakbang|Pusing atau melangkah
Look at the seam|មើលថ្នេរ|查看缝线|Nhìn đường may|Tingnan ang tahi|Lihat jahitan
Reach for the part|លូកដៃយកបំណែក|伸手取裁片|Với lấy chi tiết|Abutin ang piyesa|Capai bahagian
Take one piece|យកមួយដុំ|拿一片|Lấy một miếng|Kumuha ng isa|Ambil sekeping
Take the bundle|យកបាច់|拿一扎|Lấy bó hàng|Kunin ang bundle|Ambil berkas
Bring it to the machine|យកទៅម៉ាស៊ីន|送到机器|Đưa đến máy|Dalhin sa makina|Bawa ke mesin
Put the edge in place|ដាក់គែមឱ្យត្រូវកន្លែង|把边放到位|Đặt mép vào vị trí|Ilagay sa puwesto ang gilid|Letak tepi pada tempatnya
Match the marks|តម្រូវសញ្ញា|对准标记|Khớp dấu|Itugma ang mga marka|Padankan tanda
Hold the part while sewing|កាន់បំណែកពេលដេរ|车缝时拿住裁片|Giữ chi tiết khi may|Hawakan ang piyesa habang nagtatahi|Pegang bahagian semasa menjahit
Press the button|ចុចប៊ូតុង|按按钮|Bấm nút|Pindutin ang button|Tekan butang
Cut the thread by hand|កាត់អំបោះដោយដៃ|手工剪线|Cắt chỉ bằng tay|Gupitin ang sinulid gamit ang kamay|Potong benang dengan tangan
Put it on the pile|ដាក់លើគំនរ|放到堆上|Đặt lên chồng|Ilagay sa tumpok|Letak di atas timbunan
Turn to the next table|បង្វែរទៅតុបន្ទាប់|转向下一张桌子|Xoay sang bàn kế|Lumiko sa susunod na mesa|Pusing ke meja seterusnya
Check the work|ពិនិត្យការងារ|检查工作|Kiểm tra hàng|Suriin ang gawa|Periksa kerja
Wait or lost time|រង់ចាំ ឬពេលបាត់បង់|等待或损失时间|Chờ hoặc mất thời gian|Paghihintay o nasayang na oras|Menunggu atau masa hilang
Pants|ខោជើងវែង|长裤|Quần dài|Pantalon|Seluar panjang
Tank top|អាវវាលក្លៀក|背心|Áo ba lỗ|Sando|Singlet
Departments, Categories & Styles|ផ្នែក ប្រភេទការងារ និងម៉ូដ|部门、类别和款式|Bộ phận, danh mục & kiểu|Mga Departamento, Kategorya at Estilo|Jabatan, Kategori & Gaya
Departments|ផ្នែក|部门|Bộ phận|Mga Departamento|Jabatan
Add department|បន្ថែមផ្នែក|添加部门|Thêm bộ phận|Magdagdag ng departamento|Tambah jabatan
Edit department|កែផ្នែក|编辑部门|Sửa bộ phận|I-edit ang departamento|Edit jabatan
Add category|បន្ថែមប្រភេទការងារ|添加类别|Thêm danh mục|Magdagdag ng kategorya|Tambah kategori
Edit category|កែប្រភេទការងារ|编辑类别|Sửa danh mục|I-edit ang kategorya|Edit kategori
Add style|បន្ថែមម៉ូដ|添加款式|Thêm kiểu|Magdagdag ng estilo|Tambah gaya
Edit style|កែម៉ូដ|编辑款式|Sửa kiểu|I-edit ang estilo|Edit gaya
Hidden|បានលាក់|已隐藏|Đã ẩn|Nakatago|Disembunyikan
Picture|រូបភាព|图片|Hình|Larawan|Gambar
Move up|រំកិលឡើង|上移|Chuyển lên|Itaas|Alih ke atas
Move down|រំកិលចុះ|下移|Chuyển xuống|Ibaba|Alih ke bawah
Code letters|អក្សរកូដ|代码字母|Chữ cái mã|Mga letra ng code|Huruf kod
New operations get codes like|ប្រតិបត្តិការថ្មីនឹងមានលេខកូដដូចជា|新工序的编号如|Công đoạn mới có mã như|Ang mga bagong operasyon ay may code na tulad ng|Operasi baharu mendapat kod seperti
Show in the Operation Library|បង្ហាញក្នុងបណ្ណាល័យប្រតិបត្តិការ|在工序库中显示|Hiện trong Thư viện công đoạn|Ipakita sa Operation Library|Papar dalam Pustaka Operasi
Open Operation Library|បើកបណ្ណាល័យប្រតិបត្តិការ|打开工序库|Mở Thư viện công đoạn|Buksan ang Operation Library|Buka Pustaka Operasi
This name is already in the list.|ឈ្មោះនេះមានក្នុងបញ្ជីរួចហើយ។|该名称已在列表中。|Tên này đã có trong danh sách.|Nasa listahan na ang pangalang ito.|Nama ini sudah ada dalam senarai.
These letters are already used.|អក្សរទាំងនេះត្រូវបានប្រើរួចហើយ។|这些字母已被使用。|Các chữ cái này đã được dùng.|Ginagamit na ang mga letrang ito.|Huruf ini sudah digunakan.
Used by # operations, so it cannot be deleted. Untick the box above to hide it.|មានប្រតិបត្តិការ # កំពុងប្រើ ដូច្នេះមិនអាចលុបបានទេ។ ដោះធីកខាងលើ ដើម្បីលាក់វា។|有 # 个工序在使用，不能删除。取消上面的勾选即可隐藏。|Có # công đoạn đang dùng nên không thể xóa. Bỏ dấu tích ở trên để ẩn.|Ginagamit ng # operasyon kaya hindi mabubura. Alisin ang tsek sa itaas para itago.|Digunakan oleh # operasi, jadi tidak boleh dipadam. Nyahtanda kotak di atas untuk menyembunyikannya.
Nothing here yet. Add the first one.|មិនទាន់មានអ្វីទេ។ សូមបន្ថែមមួយដំបូង។|这里还没有内容，请添加第一个。|Chưa có gì. Hãy thêm mục đầu tiên.|Wala pa rito. Idagdag ang una.|Belum ada apa-apa. Tambah yang pertama.
Admin sets these lists first. The Operation Library and the Operation Master then offer only what is here, in this order. The number is how many operations use it.|អ្នកគ្រប់គ្រងកំណត់បញ្ជីទាំងនេះជាមុនសិន។ បណ្ណាល័យប្រតិបត្តិការ និងមេប្រតិបត្តិការ នឹងបង្ហាញតែអ្វីដែលមាននៅទីនេះ តាមលំដាប់នេះ។ លេខគឺជាចំនួនប្រតិបត្តិការដែលប្រើវា។|管理员先设置这些列表。工序库和工序主数据只提供这里的内容，并按此顺序排列。数字表示使用它的工序数量。|Quản trị viên đặt các danh sách này trước. Thư viện công đoạn và Danh mục công đoạn gốc chỉ có những mục ở đây, theo thứ tự này. Con số là số công đoạn đang dùng.|Itinatakda muna ng admin ang mga listahang ito. Ang Operation Library at Operation Master ay mag-aalok lamang ng nandito, sa ganitong ayos. Ang numero ay bilang ng operasyong gumagamit nito.|Pentadbir menetapkan senarai ini dahulu. Pustaka Operasi dan Induk Operasi hanya menawarkan apa yang ada di sini, mengikut susunan ini. Nombor ialah bilangan operasi yang menggunakannya.
Training demo — TEST FACTORY CO LTD; these lists are kept in this browser only.|កម្មវិធីសាកល្បង — TEST FACTORY CO LTD; បញ្ជីទាំងនេះរក្សាទុកតែក្នុងកម្មវិធីរុករកនេះប៉ុណ្ណោះ។|培训演示 — TEST FACTORY CO LTD；这些列表只保存在此浏览器中。|Bản demo đào tạo — TEST FACTORY CO LTD; các danh sách này chỉ lưu trong trình duyệt này.|Training demo — TEST FACTORY CO LTD; nasa browser na ito lamang ang mga listahang ito.|Demo latihan — TEST FACTORY CO LTD; senarai ini disimpan dalam pelayar ini sahaja.
Saved in this browser (training demo)|បានរក្សាទុកក្នុងកម្មវិធីរុករកនេះ (សាកល្បង)|已保存在此浏览器中（培训演示）|Đã lưu trong trình duyệt này (demo đào tạo)|Nai-save sa browser na ito (training demo)|Disimpan dalam pelayar ini (demo latihan)
Deleted from the list|បានលុបចេញពីបញ្ជី|已从列表中删除|Đã xóa khỏi danh sách|Nabura sa listahan|Dipadam daripada senarai
Keep at least one department.|សូមទុកយ៉ាងហោចណាស់ផ្នែកមួយ។|请至少保留一个部门。|Giữ lại ít nhất một bộ phận.|Magtira ng kahit isang departamento.|Kekalkan sekurang-kurangnya satu jabatan.
The first departments, categories and styles come back, with the demo's own operations. What you added or changed is removed.|ផ្នែក ប្រភេទការងារ និងម៉ូដដំបូងនឹងត្រឡប់មកវិញ ជាមួយប្រតិបត្តិការរបស់កម្មវិធីសាកល្បង។ អ្វីដែលអ្នកបានបន្ថែម ឬកែប្រែនឹងត្រូវលុប។|最初的部门、类别和款式以及演示工序将恢复。您添加或更改的内容将被移除。|Các bộ phận, danh mục và kiểu ban đầu sẽ trở lại cùng các công đoạn của bản demo. Những gì bạn đã thêm hoặc sửa sẽ bị xóa.|Babalik ang mga unang departamento, kategorya at estilo, kasama ang mga operasyon ng demo. Aalisin ang idinagdag o binago mo.|Jabatan, kategori dan gaya asal akan kembali bersama operasi demo. Apa yang anda tambah atau ubah akan dibuang.
Target per day|គោលដៅក្នុងមួយថ្ងៃ|日目标件数|Mục tiêu mỗi ngày|Target bawat araw|Sasaran sehari
Stage|វគ្គការងារ|工段|Giai đoạn|Yugto|Peringkat
Showing # of #|បង្ហាញ # ក្នុង #|显示 # / #|Hiển thị # / #|Ipinapakita ang # sa #|Menunjukkan # daripada #
Flatlock (Coverstitch)|ម៉ាស៊ីនកាំម៉ា (Coverstitch)|绷缝机 (Coverstitch)|Máy đánh bông (Coverstitch)|Flatlock (Coverstitch)|Flatlock (Coverstitch)
The line sews it in # min against a # min quote: # min of margin per piece.|ខ្សែដេរក្នុង # នាទី ធៀបនឹងការដេញថ្លៃ # នាទី៖ សល់ # នាទីក្នុងមួយផលិតផល។|生产线用时 # 分钟，报价 # 分钟：每件余量 # 分钟。|Chuyền may trong # phút so với báo giá # phút: dư # phút mỗi sản phẩm.|Tinatahi ng linya sa # min laban sa quote na # min: # min na margin bawat piraso.|Talian menjahit dalam # min berbanding sebut harga # min: margin # min sehelai.
Target # pcs / day at the target SAM|គោលដៅ # ផលិតផល / ថ្ងៃ តាម SAM គោលដៅ|按目标 SAM 日目标 # 件|Mục tiêu # sp / ngày theo SAM mục tiêu|Target # pcs / araw sa target SAM|Sasaran # helai / hari pada SAM sasaran
The #-piece order is finished on day #.|ការបញ្ជាទិញ # ផលិតផល បញ្ចប់នៅថ្ងៃទី #។|# 件订单在第 # 天完成。|Đơn hàng # sp hoàn thành vào ngày thứ #.|Matatapos ang # pirasong order sa araw #.|Pesanan # helai siap pada hari ke-#.
on # stations|លើ # ស្ថានីយ|共 # 个工位|trên # trạm|sa # estasyon|pada # stesen
#% imbalance|អតុល្យភាព #%|不平衡 #%|mất cân bằng #%|#% hindi balanse|#% tidak seimbang
# of # operations need a grade A operator: plan them first.|# ក្នុង # ប្រតិបត្តិការត្រូវការកម្មករថ្នាក់ A៖ រៀបចំមុនគេ។|#/# 道工序需要 A 级员工：请优先安排。|#/# công đoạn cần thợ bậc A: xếp trước.|# sa # operasyon ang kailangan ng grade A: unahin sila.|# daripada # operasi perlukan operator gred A: rancang dahulu.
# of # operations need a grade B operator: plan them first.|# ក្នុង # ប្រតិបត្តិការត្រូវការកម្មករថ្នាក់ B៖ រៀបចំមុនគេ។|#/# 道工序需要 B 级员工：请优先安排。|#/# công đoạn cần thợ bậc B: xếp trước.|# sa # operasyon ang kailangan ng grade B: unahin sila.|# daripada # operasi perlukan operator gred B: rancang dahulu.
# of # operations need a grade C operator: plan them first.|# ក្នុង # ប្រតិបត្តិការត្រូវការកម្មករថ្នាក់ C៖ រៀបចំមុនគេ។|#/# 道工序需要 C 级员工：请优先安排。|#/# công đoạn cần thợ bậc C: xếp trước.|# sa # operasyon ang kailangan ng grade C: unahin sila.|# daripada # operasi perlukan operator gred C: rancang dahulu.
Department Type|ប្រភេទផ្នែក|部门类型|Loại bộ phận|Uri ng departamento|Jenis jabatan
Reset filters|សម្អាតតម្រង|重置筛选|Xóa bộ lọc|I-reset ang filter|Set semula penapis
View|បង្ហាញ|显示列|Hiển thị|Ipakita|Paparan
Chinese Name|ឈ្មោះចិន|中文名称|Tên tiếng Trung|Pangalang Tsino|Nama Cina
English Name|ឈ្មោះអង់គ្លេស|英文名称|Tên tiếng Anh|Pangalang Ingles|Nama Inggeris
Khmer Name|ឈ្មោះខ្មែរ|高棉文名称|Tên tiếng Khmer|Pangalang Khmer|Nama Khmer
Show the Chinese, English and Khmer names side by side|បង្ហាញឈ្មោះចិន អង់គ្លេស និងខ្មែរទន្ទឹមគ្នា|并排显示中文、英文和高棉文名称|Hiện tên tiếng Trung, Anh và Khmer cạnh nhau|Ipakita nang magkakatabi ang pangalang Tsino, Ingles at Khmer|Tunjukkan nama Cina, Inggeris dan Khmer bersebelahan
One name|ឈ្មោះមួយ|单一名称|Một tên|Isang pangalan|Satu nama
3 names|ឈ្មោះ ៣ ភាសា|三语名称|3 tên|3 pangalan|3 nama
The file could not be made. Please try again.|មិនអាចបង្កើតឯកសារបានទេ។ សូមព្យាយាមម្ដងទៀត។|无法生成文件，请重试。|Không tạo được tệp. Vui lòng thử lại.|Hindi nagawa ang file. Pakisubukan muli.|Fail tidak dapat dibuat. Sila cuba lagi.
Excel|Excel|Excel|Excel|Excel|Excel
PDF|PDF|PDF|PDF|PDF|PDF
Operation Master|បញ្ជីមេប្រតិបត្តិការ|工序主档|Danh mục công đoạn|Master ng operasyon|Induk operasi
Every operation, written once|ប្រតិបត្តិការនីមួយៗ សរសេរតែម្ដង|每道工序只录入一次|Mỗi công đoạn chỉ ghi một lần|Bawat operasyon, isang beses isinulat|Setiap operasi, ditulis sekali
Operation List|បញ្ជីប្រតិបត្តិការ|工序表|Danh sách công đoạn|Listahan ng operasyon|Senarai operasi
Operations and SAM of each style|ប្រតិបត្តិការ និង SAM នៃម៉ូដនីមួយៗ|每个款式的工序与 SAM|Công đoạn và SAM của từng mã hàng|Mga operasyon at SAM ng bawat estilo|Operasi dan SAM setiap gaya
Station, machine and worker|ស្ថានីយ ម៉ាស៊ីន និងកម្មករ|工位、机器与员工|Trạm, máy và công nhân|Estasyon, makina at manggagawa|Stesen, mesin dan pekerja
Operation Planning|ការរៀបចំផែនការប្រតិបត្តិការ|工序计划|Kế hoạch công đoạn|Pagpaplano ng operasyon|Perancangan operasi
Tick all|គូសទាំងអស់|全选|Chọn tất cả|Markahan lahat|Tanda semua
SL No.|ល.រ|序号|STT|Blg.|Bil.
No.|ល.រ|序号|STT|Blg.|Bil.
Operation Code|លេខកូដប្រតិបត្តិការ|工序编号|Mã công đoạn|Code ng operasyon|Kod operasi
Area|តំបន់|区域|Khu vực|Lugar|Kawasan
Standard Code|លេខកូដស្តង់ដារ|标准编号|Mã tiêu chuẩn|Standard na code|Kod piawai
Operation Grade|ថ្នាក់ប្រតិបត្តិការ|工序等级|Bậc công đoạn|Grado ng operasyon|Gred operasi
Production SAM|SAM ផលិតកម្ម|生产 SAM|SAM sản xuất|SAM ng produksyon|SAM pengeluaran
Production SAM (sec)|SAM ផលិតកម្ម (វិ.)|生产 SAM（秒）|SAM sản xuất (giây)|SAM ng produksyon (seg)|SAM pengeluaran (saat)
GSD SAM (sec)|GSD SAM (វិ.)|GSD SAM（秒）|GSD SAM (giây)|GSD SAM (seg)|GSD SAM (saat)
Not timed yet|មិនទាន់វាស់ពេល|尚未测时|Chưa đo thời gian|Hindi pa naoorasan|Belum diukur masa
Operation Target|គោលដៅប្រតិបត្តិការ|工序目标|Mục tiêu công đoạn|Target ng operasyon|Sasaran operasi
Tick the operations first|សូមគូសប្រតិបត្តិការជាមុន|请先勾选工序|Hãy chọn công đoạn trước|Markahan muna ang mga operasyon|Tanda operasi dahulu
Manage your operation master records|គ្រប់គ្រងកំណត់ត្រាមេប្រតិបត្តិការ|管理工序主档记录|Quản lý hồ sơ công đoạn|Pamahalaan ang mga tala ng operasyon|Urus rekod induk operasi
Bulk Edit|កែច្រើនក្នុងពេលតែមួយ|批量编辑|Sửa hàng loạt|Sabayang pag-edit|Sunting pukal
Bulk Edit (#)|កែច្រើនក្នុងពេលតែមួយ (#)|批量编辑 (#)|Sửa hàng loạt (#)|Sabayang pag-edit (#)|Sunting pukal (#)
Import Excel|នាំចូល Excel|导入 Excel|Nhập Excel|Mag-import ng Excel|Import Excel
Add New Operation|បន្ថែមប្រតិបត្តិការថ្មី|新增工序|Thêm công đoạn mới|Magdagdag ng operasyon|Tambah operasi baharu
Filter by code, area, or name…|ត្រងតាមលេខកូដ តំបន់ ឬឈ្មោះ…|按编号、区域或名称筛选…|Lọc theo mã, khu vực hoặc tên…|I-filter ayon sa code, lugar o pangalan…|Tapis ikut kod, kawasan atau nama…
Filter by code or name…|ត្រងតាមលេខកូដ ឬឈ្មោះ…|按编号或名称筛选…|Lọc theo mã hoặc tên…|I-filter ayon sa code o pangalan…|Tapis ikut kod atau nama…
Filter by invoice, buyer, style…|ត្រងតាមវិក្កយបត្រ អតិថិជន ម៉ូដ…|按发票、客户、款式筛选…|Lọc theo hóa đơn, khách hàng, mã hàng…|I-filter ayon sa invoice, buyer, estilo…|Tapis ikut invois, pembeli, gaya…
From|ពី|从|Từ|Mula|Dari
To|ដល់|到|Đến|Hanggang|Hingga
No operation matches these filters.|គ្មានប្រតិបត្តិការត្រូវនឹងតម្រងនេះទេ។|没有符合筛选条件的工序。|Không có công đoạn nào khớp bộ lọc.|Walang operasyong tugma sa filter.|Tiada operasi sepadan dengan penapis.
No style matches these filters.|គ្មានម៉ូដត្រូវនឹងតម្រងនេះទេ។|没有符合筛选条件的款式。|Không có mã hàng nào khớp bộ lọc.|Walang estilong tugma sa filter.|Tiada gaya sepadan dengan penapis.
GSD SAM = the time IE gives. Production SAM = measured on the worker. Operation Target = 3600 ÷ (SAM × 1.38). Training demo — TEST FACTORY CO LTD, made-up operations.|GSD SAM = ពេលដែល IE កំណត់។ SAM ផលិតកម្ម = វាស់ពីកម្មករ។ គោលដៅប្រតិបត្តិការ = 3600 ÷ (SAM × 1.38)។ ទិន្នន័យសាកល្បង — TEST FACTORY CO LTD ប្រតិបត្តិការប្រឌិត។|GSD SAM = IE 给定的时间。生产 SAM = 在员工身上实测。工序目标 = 3600 ÷（SAM × 1.38）。培训演示 — TEST FACTORY CO LTD，工序为虚构。|GSD SAM = thời gian IE đưa ra. SAM sản xuất = đo trên công nhân. Mục tiêu công đoạn = 3600 ÷ (SAM × 1.38). Bản demo — TEST FACTORY CO LTD, công đoạn hư cấu.|GSD SAM = oras na bigay ng IE. SAM ng produksyon = sinukat sa manggagawa. Target ng operasyon = 3600 ÷ (SAM × 1.38). Training demo — TEST FACTORY CO LTD, kathang-isip na operasyon.|GSD SAM = masa yang diberi IE. SAM pengeluaran = diukur pada pekerja. Sasaran operasi = 3600 ÷ (SAM × 1.38). Demo latihan — TEST FACTORY CO LTD, operasi rekaan.
Operations updated|បានកែប្រតិបត្តិការ|已更新工序|Đã cập nhật công đoạn|Na-update na operasyon|Operasi dikemas kini
Grades set|បានកំណត់ថ្នាក់|已设定等级|Đã đặt bậc|Naitakdang grado|Gred ditetapkan
Operations imported|បាននាំចូលប្រតិបត្តិការ|已导入工序|Đã nhập công đoạn|Na-import na operasyon|Operasi diimport
Operations added|បានបន្ថែមប្រតិបត្តិការ|已添加工序|Đã thêm công đoạn|Naidagdag na operasyon|Operasi ditambah
Delete from the Operation Master? The studies go with it. Styles that already use it keep their own copy.|លុបចេញពីបញ្ជីមេ? ការសិក្សារបស់វានឹងត្រូវលុបដែរ។ ម៉ូដដែលកំពុងប្រើរក្សាច្បាប់ចម្លងរបស់ខ្លួន។|从工序主档删除？其测时记录一并删除。已使用该工序的款式保留自己的副本。|Xóa khỏi danh mục công đoạn? Các nghiên cứu sẽ bị xóa theo. Mã hàng đang dùng vẫn giữ bản sao.|Burahin sa master ng operasyon? Kasama ang mga pag-aaral nito. May sariling kopya ang mga estilong gumagamit na.|Padam daripada induk operasi? Kajiannya turut dipadam. Gaya yang sudah menggunakannya menyimpan salinan sendiri.
Edit operation|កែប្រតិបត្តិការ|编辑工序|Sửa công đoạn|I-edit ang operasyon|Sunting operasi
This code is already used.|លេខកូដនេះមានរួចហើយ។|该编号已被使用。|Mã này đã được dùng.|Ginagamit na ang code na ito.|Kod ini sudah digunakan.
No change|មិនផ្លាស់ប្តូរ|不更改|Không đổi|Walang pagbabago|Tiada perubahan
Operations ticked|ប្រតិបត្តិការដែលបានគូស|已勾选工序|Công đoạn đã chọn|Mga minarkahang operasyon|Operasi ditanda
Delete all ticked|លុបអ្វីដែលបានគូស|删除已勾选|Xóa mục đã chọn|Burahin ang minarkahan|Padam yang ditanda
Most work, most skilled operator|ការងារច្រើនបំផុត ត្រូវការអ្នកជំនាញបំផុត|工作量最大，需最熟练员工|Nhiều việc nhất, thợ giỏi nhất|Pinakamaraming gawa, pinakabihasa|Kerja paling banyak, operator paling mahir
Skilled operator|កម្មករជំនាញ|熟练员工|Thợ lành nghề|Bihasang operator|Operator mahir
Normal operator|កម្មករធម្មតា|普通员工|Thợ bình thường|Karaniwang operator|Operator biasa
Lightest work, new operator|ការងារស្រាលបំផុត កម្មករថ្មី|工作量最小，新员工|Việc nhẹ nhất, thợ mới|Pinakamagaan na gawa, bagong operator|Kerja paling ringan, operator baharu
The grade follows the time of one piece. Change the limits, or set one operation by hand in Edit.|ថ្នាក់គិតតាមពេលវេលាក្នុងមួយផលិតផល។ ប្តូរកម្រិត ឬកំណត់ដោយដៃក្នុង «កែ»។|等级按单件时间计算。可更改界限，或在“编辑”中单独设定。|Bậc tính theo thời gian một sản phẩm. Đổi giới hạn, hoặc đặt tay trong Sửa.|Ang grado ay ayon sa oras ng isang piraso. Baguhin ang limitasyon, o itakda nang mano-mano sa I-edit.|Gred mengikut masa satu helai. Ubah had, atau tetapkan sendiri dalam Sunting.
Under # sec|ក្រោម # វិ.|低于 # 秒|Dưới # giây|Mababa sa # seg|Bawah # saat
Only the ticked operations|តែប្រតិបត្តិការដែលបានគូស|仅已勾选的工序|Chỉ công đoạn đã chọn|Mga minarkahan lamang|Operasi ditanda sahaja
A must be higher than B, and B higher than C.|A ត្រូវខ្ពស់ជាង B ហើយ B ខ្ពស់ជាង C។|A 必须大于 B，B 必须大于 C。|A phải cao hơn B, và B cao hơn C.|Dapat mas mataas ang A sa B, at ang B sa C.|A mesti lebih tinggi daripada B, dan B daripada C.
No code|គ្មានលេខកូដ|没有编号|Không có mã|Walang code|Tiada kod
Unknown department|មិនស្គាល់ផ្នែក|未知部门|Bộ phận không rõ|Hindi kilalang departamento|Jabatan tidak dikenali
Unknown fabric|មិនស្គាល់ក្រណាត់|未知面料|Vải không rõ|Hindi kilalang tela|Fabrik tidak dikenali
Unknown grade|មិនស្គាល់ថ្នាក់|未知等级|Bậc không rõ|Hindi kilalang grado|Gred tidak dikenali
Unknown machine|មិនស្គាល់ម៉ាស៊ីន|未知机器|Máy không rõ|Hindi kilalang makina|Mesin tidak dikenali
SAM is not a number|SAM មិនមែនជាលេខ|SAM 不是数字|SAM không phải là số|Hindi numero ang SAM|SAM bukan nombor
No “Operation Code” column was found in the first row.|រកមិនឃើញជួរឈរ “Operation Code” ក្នុងជួរទីមួយទេ។|第一行没有找到“Operation Code”列。|Không tìm thấy cột “Operation Code” ở dòng đầu.|Walang nakitang column na “Operation Code” sa unang row.|Lajur “Operation Code” tidak ditemui pada baris pertama.
Same code twice|លេខកូដដដែលពីរដង|编号重复|Mã bị trùng|Dalawang beses ang code|Kod berulang
No English name|គ្មានឈ្មោះអង់គ្លេស|没有英文名称|Không có tên tiếng Anh|Walang pangalang Ingles|Tiada nama Inggeris
The sheet has no rows.|សន្លឹកនេះគ្មានទិន្នន័យទេ។|表格没有数据行。|Bảng không có dòng nào.|Walang row ang sheet.|Helaian tiada baris.
This file could not be read. Use .xlsx, .xls or .csv.|មិនអាចអានឯកសារនេះបានទេ។ សូមប្រើ .xlsx .xls ឬ .csv។|无法读取该文件。请使用 .xlsx、.xls 或 .csv。|Không đọc được tệp. Hãy dùng .xlsx, .xls hoặc .csv.|Hindi mabasa ang file. Gumamit ng .xlsx, .xls o .csv.|Fail tidak dapat dibaca. Guna .xlsx, .xls atau .csv.
First row = the column names. A code that exists is updated; a new code is added. The file is read on this computer only.|ជួរទីមួយ = ឈ្មោះជួរឈរ។ លេខកូដដែលមានត្រូវបានកែ លេខកូដថ្មីត្រូវបានបន្ថែម។ ឯកសារត្រូវបានអានលើកុំព្យូទ័រនេះប៉ុណ្ណោះ។|第一行为列名。已有编号会更新，新编号会新增。文件仅在本机读取。|Dòng đầu = tên cột. Mã đã có được cập nhật; mã mới được thêm. Tệp chỉ được đọc trên máy này.|Unang row = pangalan ng column. Ina-update ang umiiral na code; idinadagdag ang bago. Sa computer na ito lang binabasa ang file.|Baris pertama = nama lajur. Kod sedia ada dikemas kini; kod baharu ditambah. Fail dibaca pada komputer ini sahaja.
Choose file|ជ្រើសឯកសារ|选择文件|Chọn tệp|Pumili ng file|Pilih fail
Try a sample|សាកល្បងគំរូ|试用示例|Thử mẫu|Subukan ang halimbawa|Cuba contoh
Get the template|យកគំរូទទេ|下载模板|Lấy mẫu|Kunin ang template|Dapatkan templat
Row|ជួរ|行|Dòng|Row|Baris
Update|កែប្រែ|更新|Cập nhật|I-update|Kemas kini
Rows with a problem are left out|ជួរមានបញ្ហាត្រូវបានទុកចោល|有问题的行将跳过|Bỏ qua dòng có lỗi|Hindi isasama ang may problema|Baris bermasalah ditinggalkan
Invoice No.|លេខវិក្កយបត្រ|发票号|Số hóa đơn|Invoice No.|No. invois
Target quantity|បរិមាណគោលដៅ|目标数量|Sản lượng mục tiêu|Target na dami|Kuantiti sasaran
pcs / day|ផលិតផល / ថ្ងៃ|件 / 天|sp / ngày|pcs / araw|helai / hari
pcs|ផលិតផល|件|sp|pcs|helai
sec|វិ.|秒|giây|seg|saat
GSD Total SAM|GSD SAM សរុប|GSD 总 SAM|Tổng GSD SAM|Kabuuang GSD SAM|Jumlah GSD SAM
Production Total SAM|SAM ផលិតកម្មសរុប|生产总 SAM|Tổng SAM sản xuất|Kabuuang SAM ng produksyon|Jumlah SAM pengeluaran
Quote Total SAM|SAM ដេញថ្លៃសរុប|报价总 SAM|Tổng SAM báo giá|Kabuuang SAM ng quote|Jumlah SAM sebut harga
Target Total SAM|SAM គោលដៅសរុប|目标总 SAM|Tổng SAM mục tiêu|Kabuuang target SAM|Jumlah SAM sasaran
GSD Sewing SAM|GSD SAM ដេរ|GSD 车缝 SAM|GSD SAM may|GSD SAM ng tahi|GSD SAM jahitan
Production Sewing SAM|SAM ផលិតកម្មដេរ|生产车缝 SAM|SAM sản xuất may|SAM ng produksyon sa tahi|SAM pengeluaran jahitan
Target Sewing SAM|SAM គោលដៅដេរ|目标车缝 SAM|SAM mục tiêu may|Target SAM ng tahi|SAM sasaran jahitan
Quote Sewing SAM|SAM ដេញថ្លៃដេរ|报价车缝 SAM|SAM báo giá may|SAM ng quote sa tahi|SAM sebut harga jahitan
Factor|មេគុណ|系数|Hệ số|Factor|Faktor
Learning curve factor|មេគុណខ្សែកោងរៀន|学习曲线系数|Hệ số đường cong học tập|Factor ng learning curve|Faktor lengkung pembelajaran
Day|ថ្ងៃទី|第|Ngày|Araw|Hari
Plan|ផែនការ|计划|Kế hoạch|Plano|Rancangan
Plan date|ថ្ងៃផែនការ|计划日期|Ngày kế hoạch|Petsa ng plano|Tarikh rancangan
Plan SAM|SAM ផែនការ|计划 SAM|SAM kế hoạch|SAM ng plano|SAM rancangan
T Set Time|ពេលកំណត់ T|T 设定时间|Thời gian T Set|T Set Time|Masa T Set
Reference|ឯកសារយោង|参考|Tham chiếu|Sanggunian|Rujukan
Operation Price|តម្លៃប្រតិបត្តិការ|工价|Đơn giá công đoạn|Presyo ng operasyon|Harga operasi
No operations yet. Add them from the Operation Master.|មិនទាន់មានប្រតិបត្តិការទេ។ បន្ថែមពីបញ្ជីមេប្រតិបត្តិការ។|尚无工序。请从工序主档添加。|Chưa có công đoạn. Hãy thêm từ danh mục công đoạn.|Wala pang operasyon. Magdagdag mula sa master.|Belum ada operasi. Tambah daripada induk operasi.
Target quantity = operators × 480 minutes ÷ target SAM, with no waiting. Operation Price = what the operator earns for one piece (demo rate).|បរិមាណគោលដៅ = កម្មករ × 480 នាទី ÷ SAM គោលដៅ ដោយគ្មានការរង់ចាំ។ តម្លៃប្រតិបត្តិការ = ប្រាក់ដែលកម្មករបានក្នុងមួយផលិតផល (អត្រាសាកល្បង)។|目标数量 = 人数 × 480 分钟 ÷ 目标 SAM，不含等待。工价 = 员工每件所得（演示单价）。|Sản lượng mục tiêu = công nhân × 480 phút ÷ SAM mục tiêu, không tính chờ. Đơn giá công đoạn = tiền công một sản phẩm (đơn giá demo).|Target na dami = operator × 480 minuto ÷ target SAM, walang paghihintay. Presyo ng operasyon = kita ng operator sa isang piraso (demo rate).|Kuantiti sasaran = operator × 480 minit ÷ SAM sasaran, tanpa menunggu. Harga operasi = upah operator bagi sehelai (kadar demo).
Add from Operation Master|បន្ថែមពីបញ្ជីមេប្រតិបត្តិការ|从工序主档添加|Thêm từ danh mục công đoạn|Magdagdag mula sa master|Tambah daripada induk operasi
Already in the list|មានក្នុងបញ្ជីរួចហើយ|已在表中|Đã có trong danh sách|Nasa listahan na|Sudah dalam senarai
They are added in the order you tick them.|បន្ថែមតាមលំដាប់ដែលអ្នកគូស។|按勾选顺序添加。|Được thêm theo thứ tự bạn chọn.|Idinadagdag ayon sa pagkakasunod ng pagmarka.|Ditambah mengikut turutan anda tanda.
Open style sheet|បើកសន្លឹកម៉ូដ|打开款式表|Mở bảng mã hàng|Buksan ang style sheet|Buka helaian gaya
Keep at least one approved style|ត្រូវទុកម៉ូដដែលបានអនុម័តយ៉ាងតិចមួយ|至少保留一个已批准款式|Giữ lại ít nhất một mã hàng đã duyệt|Panatilihin ang kahit isang aprubadong estilo|Simpan sekurang-kurangnya satu gaya diluluskan
Click a style to see its sheet below. Double-click to open its operations.|ចុចលើម៉ូដ ដើម្បីមើលសន្លឹកខាងក្រោម។ ចុចពីរដង ដើម្បីបើកប្រតិបត្តិការ។|单击款式在下方查看其表，双击打开工序。|Bấm vào mã hàng để xem bảng bên dưới. Bấm đúp để mở công đoạn.|I-click ang estilo para makita ang sheet sa ibaba. I-double-click para buksan ang mga operasyon.|Klik gaya untuk lihat helaiannya di bawah. Klik dua kali untuk buka operasinya.
T Set Time = learning curve factor × GSD sewing SAM. Approving a style's operations creates its Operation Breakdown. Training demo — TEST FACTORY CO LTD; buyers and styles are invented.|ពេលកំណត់ T = មេគុណខ្សែកោងរៀន × GSD SAM ដេរ។ ការអនុម័តប្រតិបត្តិការបង្កើតការបំបែកប្រតិបត្តិការ។ ទិន្នន័យសាកល្បង — TEST FACTORY CO LTD អតិថិជន និងម៉ូដប្រឌិត។|T 设定时间 = 学习曲线系数 × GSD 车缝 SAM。批准款式工序后自动生成工序分解。培训演示 — TEST FACTORY CO LTD，客户与款式为虚构。|Thời gian T Set = hệ số đường cong học tập × GSD SAM may. Duyệt công đoạn sẽ tạo bảng phân tích công đoạn. Bản demo — TEST FACTORY CO LTD; khách hàng và mã hàng hư cấu.|T Set Time = factor ng learning curve × GSD SAM ng tahi. Ang pag-apruba ay gumagawa ng Operation Breakdown. Training demo — TEST FACTORY CO LTD; kathang-isip ang buyer at estilo.|Masa T Set = faktor lengkung pembelajaran × GSD SAM jahitan. Meluluskan operasi mencipta pecahan operasi. Demo latihan — TEST FACTORY CO LTD; pembeli dan gaya rekaan.
Style sheet|សន្លឹកម៉ូដ|款式表|Bảng mã hàng|Style sheet|Helaian gaya
Delete style|លុបម៉ូដ|删除款式|Xóa mã hàng|Burahin ang estilo|Padam gaya
Its operation versions and its Operation Breakdown go with it. A line that already sews it keeps its Machine Layout.|កំណែប្រតិបត្តិការ និងការបំបែកប្រតិបត្តិការរបស់វានឹងត្រូវលុបដែរ។ ខ្សែដែលកំពុងដេរនៅរក្សាប្លង់ម៉ាស៊ីន។|其工序版本和工序分解一并删除。已在缝制该款的生产线保留机器排位。|Các phiên bản công đoạn và bảng phân tích bị xóa theo. Chuyền đang may vẫn giữ sơ đồ máy.|Kasama ang mga bersyon ng operasyon at ang Operation Breakdown. Mananatili ang Machine Layout ng linyang nagtatahi na.|Versi operasi dan pecahan operasinya turut dipadam. Talian yang sudah menjahitnya menyimpan susun atur mesin.
This style number is already used.|លេខម៉ូដនេះមានរួចហើយ។|该款号已被使用。|Số mã hàng này đã được dùng.|Ginagamit na ang numerong ito.|Nombor gaya ini sudah digunakan.
Style sheet saved (demo)|បានរក្សាទុកសន្លឹកម៉ូដ (សាកល្បង)|款式表已保存（演示）|Đã lưu bảng mã hàng (demo)|Na-save ang style sheet (demo)|Helaian gaya disimpan (demo)
Approved. Make a new version to change it.|បានអនុម័ត។ បង្កើតកំណែថ្មីដើម្បីកែ។|已批准。如需更改请新建版本。|Đã duyệt. Tạo phiên bản mới để sửa.|Aprubado na. Gumawa ng bagong bersyon para baguhin.|Diluluskan. Buat versi baharu untuk mengubahnya.
Operation List Reference|បញ្ជីប្រតិបត្តិការយោង|工序表参考|Danh sách công đoạn tham chiếu|Sangguniang listahan ng operasyon|Rujukan senarai operasi
Pick a style: its operations replace the ones in this draft.|ជ្រើសម៉ូដ៖ ប្រតិបត្តិការរបស់វាជំនួសក្នុងសេចក្តីព្រាងនេះ។|选择款式：其工序将替换本草稿中的工序。|Chọn mã hàng: công đoạn của nó thay thế trong bản nháp này.|Pumili ng estilo: papalitan ng mga operasyon nito ang nasa draft.|Pilih gaya: operasinya menggantikan yang dalam draf ini.
Pick a style: its operations go into a new draft version of this style.|ជ្រើសម៉ូដ៖ ប្រតិបត្តិការរបស់វាចូលក្នុងកំណែព្រាងថ្មី។|选择款式：其工序将放入本款的新草稿版本。|Chọn mã hàng: công đoạn của nó vào phiên bản nháp mới.|Pumili ng estilo: ilalagay ang mga operasyon nito sa bagong draft.|Pilih gaya: operasinya masuk ke versi draf baharu gaya ini.
The approved operations of each style, ready for Line Balancing.|ប្រតិបត្តិការដែលបានអនុម័តនៃម៉ូដនីមួយៗ រួចរាល់សម្រាប់តុល្យភាពខ្សែ។|每个款式已批准的工序，可用于生产线平衡。|Công đoạn đã duyệt của từng mã hàng, sẵn sàng cân bằng chuyền.|Mga aprubadong operasyon ng bawat estilo, handa na sa Line Balancing.|Operasi diluluskan setiap gaya, sedia untuk imbangan talian.
A breakdown is made automatically when a Product Development operation version is approved.|ការបំបែកត្រូវបានបង្កើតដោយស្វ័យប្រវត្តិ នៅពេលកំណែប្រតិបត្តិការត្រូវបានអនុម័ត។|产品开发的工序版本批准后自动生成工序分解。|Bảng phân tích được tạo tự động khi phiên bản công đoạn được duyệt.|Awtomatikong nagagawa ang breakdown kapag naaprubahan ang bersyon ng operasyon.|Pecahan dibuat secara automatik apabila versi operasi diluluskan.
SMV by section|SMV តាមផ្នែក|按工段 SMV|SMV theo công đoạn|SMV ayon sa seksyon|SMV mengikut bahagian
Time studies|ការសិក្សាពេលវេលា|测时研究|Nghiên cứu thời gian|Pag-aaral ng oras|Kajian masa
To Be Determined|មិនទាន់កំណត់|待定|Chưa xác định|Hindi pa tukoy|Belum ditentukan
Target/day = minutes × efficiency ÷ the slowest station's SMV. Takt = total SMV ÷ operators. Balance efficiency = total SMV ÷ (stations × heaviest station). Training demo data.|គោលដៅ/ថ្ងៃ = នាទី × ប្រសិទ្ធភាព ÷ SMV នៃស្ថានីយយឺតជាងគេ។ Takt = SMV សរុប ÷ កម្មករ។ ប្រសិទ្ធភាពតុល្យភាព = SMV សរុប ÷ (ស្ថានីយ × ស្ថានីយធ្ងន់បំផុត)។ ទិន្នន័យសាកល្បង។|日目标 = 分钟 × 效率 ÷ 最慢工位的 SMV。节拍 = 总 SMV ÷ 人数。平衡效率 = 总 SMV ÷（工位数 × 最重工位）。培训演示数据。|Mục tiêu/ngày = phút × hiệu suất ÷ SMV của trạm chậm nhất. Takt = tổng SMV ÷ công nhân. Hiệu suất cân bằng = tổng SMV ÷ (số trạm × trạm nặng nhất). Dữ liệu demo đào tạo.|Target/araw = minuto × efficiency ÷ SMV ng pinakamabagal na istasyon. Takt = kabuuang SMV ÷ operator. Kahusayan ng balance = kabuuang SMV ÷ (istasyon × pinakamabigat na istasyon). Training demo data.|Sasaran/hari = minit × kecekapan ÷ SMV stesen paling perlahan. Takt = jumlah SMV ÷ operator. Kecekapan imbangan = jumlah SMV ÷ (stesen × stesen paling berat). Data demo latihan.
Today's output hour by hour against the full-line target (operators × 60 × 85% ÷ SMV).|ទិន្នផលថ្ងៃនេះម៉ោងម្តងៗ ធៀបនឹងគោលដៅពេញខ្សែ (កម្មករ × 60 × 85% ÷ SMV)។|今日逐小时产出，对比整线目标（人数 × 60 × 85% ÷ SMV）。|Sản lượng hôm nay theo giờ so với mục tiêu toàn chuyền (công nhân × 60 × 85% ÷ SMV).|Output ngayon bawat oras kumpara sa target ng buong linya (operator × 60 × 85% ÷ SMV).|Output hari ini setiap jam berbanding sasaran penuh talian (operator × 60 × 85% ÷ SMV).
Too few operators for the stations|កម្មករតិចពេកសម្រាប់ស្ថានីយ|人数少于工位所需|Quá ít công nhân cho số trạm|Kulang ang operator para sa mga istasyon|Operator tidak cukup untuk stesen
Slowest station|ស្ថានីយយឺតជាងគេ|最慢工位|Trạm chậm nhất|Pinakamabagal na istasyon|Stesen paling perlahan
# pcs / hour at #%|# ដុំ / ម៉ោង នៅ #%|# 件/小时（效率 #%）|# sp / giờ ở mức #%|# pcs / oras sa #%|# helai / jam pada #%
# pcs / day if every station were equal|# ដុំ / ថ្ងៃ បើគ្រប់ស្ថានីយស្មើគ្នា|若各工位均等：# 件/天|# sp / ngày nếu mọi trạm bằng nhau|# pcs / araw kung pantay ang lahat ng istasyon|# helai / hari jika semua stesen sama
Send to Machine Layout|ផ្ញើទៅប្លង់ម៉ាស៊ីន|发送到机器布局|Gửi sang Bố trí máy|Ipadala sa Machine Layout|Hantar ke Susun Atur Mesin
This line has this style. Its machines and workers stay where they fit; nothing changes until you press Save there.|ខ្សែនេះមានម៉ូដនេះ។ ម៉ាស៊ីន និងកម្មករនៅកន្លែងដែលសមស្រប។ គ្មានអ្វីផ្លាស់ប្តូរទេ រហូតដល់អ្នកចុចរក្សាទុកនៅទីនោះ។|此产线已有该款。合适的机器和员工保持不变；在那边按保存之前不会生效。|Chuyền này đã có mã hàng. Máy và công nhân phù hợp được giữ nguyên; chưa có gì thay đổi cho đến khi bạn bấm Lưu ở đó.|Nasa linyang ito na ang style. Mananatili ang mga makina at manggagawang bagay; walang magbabago hangga't hindi mo pinipindot ang Save doon.|Talian ini mempunyai gaya ini. Mesin dan pekerja yang sesuai kekal; tiada perubahan sehingga anda tekan Simpan di sana.
New line|ខ្សែថ្មី|新产线|Chuyền mới|Bagong linya|Talian baharu
Makes a new layout sheet with this plan. Machines and workers are chosen next.|បង្កើតតារាងប្លង់ថ្មីតាមផែនការនេះ។ បន្ទាប់មកជ្រើសរើសម៉ាស៊ីន និងកម្មករ។|按此计划新建排位表。随后选择机器和员工。|Tạo bảng bố trí mới theo kế hoạch này. Máy và công nhân được chọn sau.|Gagawa ng bagong layout sheet mula sa planong ito. Susunod na pipiliin ang makina at manggagawa.|Membuat helaian susun atur baharu dengan pelan ini. Mesin dan pekerja dipilih kemudian.
Plan from Line Balancing|ផែនការពីតុល្យភាពខ្សែ|来自产线平衡的计划|Kế hoạch từ Cân bằng chuyền|Plano mula sa Line Balancing|Pelan daripada Imbangan Talian
Machines to choose|ម៉ាស៊ីនត្រូវជ្រើសរើស|待选机器|Máy cần chọn|Makinang pipiliin|Mesin perlu dipilih
Workers to choose|កម្មករត្រូវជ្រើសរើស|待选员工|Công nhân cần chọn|Manggagawang pipiliin|Pekerja perlu dipilih
Press Save to keep this plan, or Cancel to go back to the old one.|ចុចរក្សាទុកដើម្បីប្រើផែនការនេះ ឬបោះបង់ដើម្បីត្រឡប់ទៅផែនការចាស់។|按保存保留此计划，或按取消返回原计划。|Bấm Lưu để giữ kế hoạch này, hoặc Hủy để quay lại kế hoạch cũ.|Pindutin ang Save para panatilihin ang planong ito, o Cancel para bumalik sa dati.|Tekan Simpan untuk kekalkan pelan ini, atau Batal untuk kembali kepada yang lama.
This is a new line. Choose machines in All lines → Assign Line; Auto-arrange workers finds the people.|នេះជាខ្សែថ្មី។ ជ្រើសរើសម៉ាស៊ីននៅ ខ្សែទាំងអស់ → ចាត់តាំងខ្សែ។ រៀបចំកម្មករស្វ័យប្រវត្តិ នឹងរកកម្មករឱ្យ។|这是新产线。请在 全部产线 → 分配产线 选择机器；自动排工号会安排员工。|Đây là chuyền mới. Chọn máy ở Tất cả chuyền → Phân chuyền; Tự động xếp công nhân sẽ tìm người.|Bagong linya ito. Pumili ng makina sa Lahat ng linya → Assign Line; ang Auto-arrange workers ang hahanap ng tao.|Ini talian baharu. Pilih mesin di Semua talian → Assign Line; Auto-arrange workers mencari pekerja.
Layout sheet|តារាងប្លង់|排位表|Bảng bố trí|Layout sheet|Helaian susun atur
Search invoice or style…|ស្វែងរកវិក្កយបត្រ ឬម៉ូដ…|搜索发票号或款号…|Tìm hóa đơn hoặc mã hàng…|Hanapin ang invoice o style…|Cari invois atau gaya…
No layout found|រកមិនឃើញប្លង់|未找到排位表|Không tìm thấy|Walang nakitang layout|Tiada susun atur dijumpai
New|ថ្មី|新增|Mới|Bago|Baharu
Copy|ចម្លង|复制|Sao chép|Kopyahin|Salin
Add operation|បន្ថែមប្រតិបត្តិការ|添加工序|Thêm công đoạn|Magdagdag ng operasyon|Tambah operasi
Cut row|កាត់ជួរ|剪切行|Cắt dòng|I-cut ang hilera|Potong baris
Paste row|បិទភ្ជាប់ជួរ|粘贴行|Dán dòng|I-paste ang hilera|Tampal baris
Delete row|លុបជួរ|删除行|Xóa dòng|Burahin ang hilera|Padam baris
Sort stations|តម្រៀបស្ថានីយ|工位排序|Sắp xếp trạm|Ayusin ang mga istasyon|Susun stesen
Auto-arrange workers|រៀបចំកម្មករស្វ័យប្រវត្តិ|自动排工号|Tự động xếp công nhân|Awtomatikong ayusin ang manggagawa|Susun pekerja automatik
Undo|មិនធ្វើវិញ|撤销|Hoàn tác|I-undo|Buat asal
is cut. Tap the station that takes it, then Paste row.|ត្រូវបានកាត់។ ចុចស្ថានីយដែលត្រូវទទួល រួចចុច បិទភ្ជាប់ជួរ។|已剪切。请点选接收的工位，再点粘贴行。|đã cắt. Chọn trạm nhận rồi bấm Dán dòng.|ay na-cut. Pindutin ang istasyong tatanggap, saka I-paste ang hilera.|telah dipotong. Pilih stesen penerima, kemudian Tampal baris.
Invoice|វិក្កយបត្រ|发票号|Hóa đơn|Invoice|Invois
Style no.|លេខម៉ូដ|款号|Mã hàng|Style no.|No. gaya
Buyer style|ម៉ូដអតិថិជន|客款号|Mã khách hàng|Style ng buyer|Gaya pembeli
Last style|ម៉ូដមុន|前款号|Mã hàng trước|Nakaraang style|Gaya sebelum ini
Prepared by|រៀបចំដោយ|编制人|Người lập|Inihanda ni|Disediakan oleh
Production date|ថ្ងៃផលិត|上线期|Ngày lên chuyền|Petsa ng produksyon|Tarikh pengeluaran
Order pieces|ចំនួនបញ្ជាទិញ|订单件数|Số lượng đơn|Bilang ng order|Bilangan pesanan
IE target SAM (min)|SAM គោលដៅ IE (នាទី)|目标时间 IE SAM（分）|SAM mục tiêu IE (phút)|Target SAM ng IE (min)|SAM sasaran IE (min)
Remark|កំណត់សម្គាល់|备注|Ghi chú|Puna|Catatan
SAM of all operations|SAM សរុបគ្រប់ប្រតិបត្តិការ|全部工序 SAM|SAM tất cả công đoạn|SAM ng lahat ng operasyon|SAM semua operasi
Estimated output|ផលិតផលប៉ាន់ស្មាន|预估产量|Sản lượng ước tính|Tantiyang output|Anggaran output
With these workers|ជាមួយកម្មករទាំងនេះ|按现有员工|Với công nhân này|Sa mga manggagawang ito|Dengan pekerja ini
Days for this order|ចំនួនថ្ងៃសម្រាប់ការបញ្ជាទិញ|此单所需天数|Số ngày cho đơn này|Mga araw para sa order|Hari untuk pesanan ini
8 hours a day|៨ ម៉ោងក្នុងមួយថ្ងៃ|每天 8 小时|8 giờ mỗi ngày|8 oras bawat araw|8 jam sehari
Sheet|តារាង|表格|Bảng|Sheet|Helaian
Floor plan|ប្លង់ជាន់|平面图|Sơ đồ mặt bằng|Floor plan|Pelan lantai
show all|បង្ហាញទាំងអស់|显示全部|hiện tất cả|ipakita lahat|tunjuk semua
Op no.|លេខ ប្រ.|工序号|Số CĐ|Op no.|No. op
Time (s)|ពេល (វិ.)|时间（秒）|Thời gian (giây)|Oras (s)|Masa (s)
Bonus %|ប្រាក់រង្វាន់ %|奖金 %|Thưởng %|Bonus %|Bonus %
10 pieces (s)|១០ ដុំ (វិ.)|10 件（秒）|10 sp (giây)|10 piraso (s)|10 helai (s)
Off line|ក្រៅខ្សែ|线外|Ngoài chuyền|Labas ng linya|Luar talian
In line|ក្នុងខ្សែ|线内|Trong chuyền|Nasa linya|Dalam talian
same person|មនុស្សដដែល|同一员工|cùng một người|parehong tao|orang yang sama
Pick a worker|ជ្រើសរើសកម្មករ|选择员工|Chọn công nhân|Pumili ng manggagawa|Pilih pekerja
Empty station|ស្ថានីយទំនេរ|空工位|Trạm trống|Bakanteng istasyon|Stesen kosong
No stations yet|មិនទាន់មានស្ថានីយ|暂无工位|Chưa có trạm|Wala pang istasyon|Belum ada stesen
Red rows are the slowest operation: they set the line's output.|ជួរក្រហមជាប្រតិបត្តិការយឺតជាងគេ៖ វាកំណត់ផលិតផលរបស់ខ្សែ។|红色行是最慢的工序，决定整条线的产量。|Dòng đỏ là công đoạn chậm nhất: quyết định sản lượng của chuyền.|Ang pulang hilera ang pinakamabagal na operasyon: ito ang nagtatakda ng output ng linya.|Baris merah ialah operasi paling perlahan: ia menentukan output talian.
Tap a row, then use the buttons above. Double-click a row to change its worker.|ចុចជួរមួយ រួចប្រើប៊ូតុងខាងលើ។ ចុចពីរដងដើម្បីប្តូរកម្មករ។|点选一行，再用上方按钮。双击可更换员工。|Chọn một dòng rồi dùng các nút phía trên. Bấm đúp để đổi công nhân.|Pindutin ang isang hilera, saka gamitin ang mga button sa itaas. I-double-click para palitan ang manggagawa.|Pilih satu baris, kemudian guna butang di atas. Klik dua kali untuk tukar pekerja.
Outer side above, inner side below|ខាងក្រៅនៅលើ ខាងក្នុងនៅក្រោម|上为外侧，下为内侧|Phía ngoài ở trên, phía trong ở dưới|Labas sa itaas, loob sa ibaba|Sisi luar di atas, sisi dalam di bawah
Red border: the slowest operation. The colour on top is the worker's grade.|ស៊ុមក្រហម៖ ប្រតិបត្តិការយឺតជាងគេ។ ពណ៌ខាងលើជាថ្នាក់របស់កម្មករ។|红框：最慢的工序。顶部颜色为员工等级。|Viền đỏ: công đoạn chậm nhất. Màu phía trên là bậc của công nhân.|Pulang border: ang pinakamabagal na operasyon. Ang kulay sa itaas ay ang grado ng manggagawa.|Sempadan merah: operasi paling perlahan. Warna di atas ialah gred pekerja.
Pieces an hour each one lets through|ចំនួនដុំក្នុងមួយម៉ោងដែលអាចធ្វើបាន|每道工序每小时可通过件数|Số sản phẩm mỗi giờ qua từng công đoạn|Piraso bawat oras na kaya ng bawat isa|Helai sejam yang boleh dilalui setiap operasi
Clear all|សម្អាតទាំងអស់|全部清除|Xóa tất cả|I-clear lahat|Kosongkan semua
Slowest|យឺតជាងគេ|最慢|Chậm nhất|Pinakamabagal|Paling perlahan
No station yet|មិនទាន់មានស្ថានីយ|尚无工位|Chưa có trạm|Wala pang istasyon|Belum ada stesen
# stations|# ស្ថានីយ|# 个工位|# trạm|# istasyon|# stesen
# station|# ស្ថានីយ|# 个工位|# trạm|# istasyon|# stesen
Each tap adds one more station for the operation.|ចុចម្តងបន្ថែមស្ថានីយមួយសម្រាប់ប្រតិបត្តិការនោះ។|每点一次为该工序增加一个工位。|Mỗi lần bấm thêm một trạm cho công đoạn.|Bawat pindot ay nagdaragdag ng isang istasyon para sa operasyon.|Setiap ketikan menambah satu stesen untuk operasi itu.
Worker for station #|កម្មករសម្រាប់ស្ថានីយ #|工位 # 的员工|Công nhân cho trạm #|Manggagawa para sa istasyon #|Pekerja untuk stesen #
Other lines too|ខ្សែផ្សេងទៀតផង|包括其他产线|Cả chuyền khác|Pati ibang linya|Talian lain juga
Free|ទំនេរ|空闲|Rảnh|Libre|Bebas
Best for this operation first. A worker of this line changes places.|អ្នកពូកែជាងគេសម្រាប់ប្រតិបត្តិការនេះនៅលើគេ។ កម្មករក្នុងខ្សែនេះនឹងប្តូរកន្លែងគ្នា។|最擅长此工序的排在前。本线员工会互换位置。|Người giỏi nhất công đoạn này ở trên. Công nhân cùng chuyền sẽ đổi chỗ.|Una ang pinakamahusay sa operasyong ito. Magpapalit ng puwesto ang manggagawa ng linyang ito.|Terbaik untuk operasi ini di atas. Pekerja talian ini akan bertukar tempat.
Leave empty|ទុកទំនេរ|留空|Để trống|Iwanang bakante|Biarkan kosong
Clear all stations|សម្អាតស្ថានីយទាំងអស់|清除全部工位|Xóa tất cả trạm|I-clear ang lahat ng istasyon|Kosongkan semua stesen
This empties every station's operation and worker on this sheet. Nothing is kept until you press Save.|វានឹងលុបប្រតិបត្តិការ និងកម្មករនៃគ្រប់ស្ថានីយក្នុងតារាងនេះ។ គ្មានអ្វីត្រូវរក្សាទុកទេ រហូតដល់អ្នកចុចរក្សាទុក។|这会清空本表所有工位的工序和员工。按保存之前不会生效。|Thao tác này xóa công đoạn và công nhân của mọi trạm trên bảng. Chưa lưu cho đến khi bạn bấm Lưu.|Aalisin nito ang operasyon at manggagawa ng bawat istasyon. Walang mase-save hangga't hindi mo pinipindot ang Save.|Ini mengosongkan operasi dan pekerja setiap stesen. Tiada yang disimpan sehingga anda tekan Simpan.
New layout|ប្លង់ថ្មី|新排位表|Bố trí mới|Bagong layout|Susun atur baharu
Copy layout|ចម្លងប្លង់|复制排位表|Sao chép bố trí|Kopyahin ang layout|Salin susun atur
Makes a new line with the same operations and stations. Machines and workers are chosen next.|បង្កើតខ្សែថ្មីដែលមានប្រតិបត្តិការ និងស្ថានីយដូចគ្នា។ បន្ទាប់មកជ្រើសរើសម៉ាស៊ីន និងកម្មករ។|新建一条产线，工序和工位相同。随后选择机器和员工。|Tạo chuyền mới với cùng công đoạn và trạm. Máy và công nhân được chọn sau.|Gagawa ng bagong linya na may parehong operasyon at istasyon. Susunod na pipiliin ang makina at manggagawa.|Membuat talian baharu dengan operasi dan stesen yang sama. Mesin dan pekerja dipilih kemudian.
Start from|ចាប់ផ្តើមពី|以此为模板|Bắt đầu từ|Magsimula sa|Mula daripada
Languages on the report|ភាសាលើរបាយការណ៍|报表语言|Ngôn ngữ trên báo cáo|Mga wika sa report|Bahasa pada laporan
Print|បោះពុម្ព|打印|In|I-print|Cetak
Export PDF|នាំចេញ PDF|导出 PDF|Xuất PDF|I-export ang PDF|Eksport PDF
Working…|កំពុងធ្វើ…|处理中…|Đang xử lý…|Ginagawa…|Sedang diproses…
Front view|មុខ|正面|Mặt trước|Harap|Hadapan
Back view|ខ្នង|背面|Mặt sau|Likod|Belakang
Multi-skill|ជំនាញច្រើន|多技能|Đa kỹ năng|Multi-skill|Pelbagai kemahiran
Layout saved (demo)|បានរក្សាទុកប្លង់ (សាកល្បង)|排位表已保存（演示）|Đã lưu bố trí (demo)|Na-save ang layout (demo)|Susun atur disimpan (demo)
Save or cancel your changes first|សូមរក្សាទុក ឬបោះបង់ការកែប្រែសិន|请先保存或取消更改|Hãy lưu hoặc hủy thay đổi trước|I-save o kanselahin muna ang mga pagbabago|Simpan atau batalkan perubahan dahulu
Stations sorted in operation order|បានតម្រៀបស្ថានីយតាមលំដាប់ប្រតិបត្តិការ|工位已按工序顺序排列|Đã sắp xếp trạm theo thứ tự công đoạn|Naayos ang mga istasyon ayon sa operasyon|Stesen disusun mengikut urutan operasi
These people are already in the best places|កម្មករទាំងនេះនៅកន្លែងល្អបំផុតរួចហើយ|员工已在最佳位置|Công nhân đã ở vị trí tốt nhất|Nasa pinakamagandang puwesto na ang mga ito|Pekerja sudah di tempat terbaik
Workers arranged: # → # pcs/hour|បានរៀបចំកម្មករ៖ # → # ដុំ/ម៉ោង|员工已排好：# → # 件/小时|Đã xếp công nhân: # → # sp/giờ|Naayos ang manggagawa: # → # pcs/oras|Pekerja disusun: # → # helai/jam
Station # added|បានបន្ថែមស្ថានីយ #|已添加工位 #|Đã thêm trạm #|Naidagdag ang istasyon #|Stesen # ditambah
Allow pop-ups to print|សូមអនុញ្ញាតផ្ទាំងលេចឡើងដើម្បីបោះពុម្ព|请允许弹出窗口以打印|Cho phép cửa sổ bật lên để in|Payagan ang pop-up para mag-print|Benarkan tetingkap timbul untuk mencetak
The PDF could not be made. Try Print instead.|មិនអាចបង្កើត PDF បានទេ។ សូមសាកល្បងបោះពុម្ពវិញ។|无法生成 PDF，请改用打印。|Không tạo được PDF. Hãy thử In.|Hindi magawa ang PDF. Subukan ang Print.|PDF tidak dapat dibuat. Cuba Cetak.
Std SAM|SAM ស្តង់ដារ|标准 SAM|SAM chuẩn|Std SAM|SAM piawai
Std P/H|ស្តង់ដារ ដុំ/ម៉ោង|标准 件/时|Chuẩn sp/giờ|Std P/H|Piawai helai/j
Diff / piece|ខុសគ្នា / ដុំ|差异 / 件|Chênh lệch / sp|Diff / piraso|Beza / helai
Result|លទ្ធផល|结果|Kết quả|Resulta|Keputusan
IE STANDARD|ស្តង់ដារ IE|IE 标准|CHUẨN IE|IE STANDARD|PIAWAI IE
AI ANALYSIS|ការវិភាគ AI|AI 分析|PHÂN TÍCH AI|AI ANALYSIS|ANALISIS AI
not set|មិនទាន់កំណត់|未设置|chưa đặt|hindi pa naka-set|belum ditetapkan
How this helps IE|របៀបដែលវាជួយ IE|这如何帮助 IE|Điều này giúp IE thế nào|Paano ito nakakatulong sa IE|Bagaimana ini membantu IE
Click a style above to switch|ចុចម៉ូដខាងលើដើម្បីប្តូរ|点击上方款式切换|Bấm một mã hàng ở trên để đổi|I-click ang isang style sa itaas para magpalit|Klik gaya di atas untuk tukar
Open style · operations →|បើកម៉ូដ · ប្រតិបត្តិការ →|打开款式 · 工序 →|Mở mã hàng · công đoạn →|Buksan ang style · mga operasyon →|Buka gaya · operasi →
Fatigue allowance in the SMV|ពេលបន្ថែមសម្រាប់ការអស់កម្លាំងក្នុង SMV|SMV 中的疲劳宽放|Thời gian bù mệt mỏi trong SMV|Fatigue allowance sa SMV|Elaun keletihan dalam SMV
Workstation design|ការរចនាកន្លែងធ្វើការ|工位设计|Thiết kế vị trí làm việc|Disenyo ng workstation|Reka bentuk stesen kerja
Rotation & rest|ការផ្លាស់ប្តូរវេន និងការសម្រាក|轮岗与休息|Luân chuyển & nghỉ ngơi|Rotation at pahinga|Giliran & rehat
Attention = real working time|ការយកចិត្តទុកដាក់ = ពេលធ្វើការពិត|专注 = 实际工作时间|Tập trung = thời gian làm việc thực|Atensyon = tunay na oras ng trabaho|Perhatian = masa kerja sebenar
Fatigue → rest and allowance|អស់កម្លាំង → សម្រាក និងពេលបន្ថែម|疲劳 → 休息与宽放|Mệt mỏi → nghỉ & thời gian bù|Pagod → pahinga at allowance|Keletihan → rehat & elaun
Feeling → efficiency and quality|អារម្មណ៍ → ប្រសិទ្ធភាព និងគុណភាព|情绪 → 效率与质量|Cảm xúc → hiệu suất & chất lượng|Damdamin → kahusayan at kalidad|Perasaan → kecekapan & kualiti
Welfare, not discipline|សុខុមាលភាព មិនមែនការដាក់វិន័យ|关怀，而非处罚|Phúc lợi, không phải kỷ luật|Kapakanan, hindi disiplina|Kebajikan, bukan disiplin
IE Std SAM|SAM ស្តង់ដារ IE|IE 标准 SAM|SAM chuẩn IE|IE Std SAM|SAM piawai IE
AI SMV|SMV AI|AI SMV|SMV AI|AI SMV|SMV AI
AI vs IE Std|AI ធៀបនឹងស្តង់ដារ IE|AI 对比 IE 标准|AI so với chuẩn IE|AI vs IE Std|AI berbanding piawai IE
AI P/H|AI ដុំ/ម៉ោង|AI 件/时|AI sp/giờ|AI P/H|AI helai/j
On IE standard (±5%)|តាមស្តង់ដារ IE (±5%)|符合 IE 标准（±5%）|Đạt chuẩn IE (±5%)|Nasa IE standard (±5%)|Menepati piawai IE (±5%)
on standard|តាមស្តង់ដារ|符合标准|đạt chuẩn|nasa standard|menepati piawai
IE Standard SAM (min)|SAM ស្តង់ដារ IE (នាទី)|IE 标准 SAM（分钟）|SAM chuẩn IE (phút)|IE Standard SAM (min)|SAM piawai IE (minit)
SAM ladder · minutes per piece|ជណ្ដើរ SAM · នាទីក្នុងមួយដុំ|SAM 阶梯 · 每件分钟|Thang SAM · phút mỗi sản phẩm|SAM ladder · minuto bawat piraso|Tangga SAM · minit setiap helai
From the engineered time to the buyer's quote|ពីពេលវេលាវិស្វកម្ម ដល់តម្លៃសម្រង់របស់អ្នកទិញ|从工程工时到客户报价|Từ thời gian kỹ thuật đến báo giá của khách|Mula sa engineered time hanggang sa quote ng buyer|Dari masa kejuruteraan ke sebut harga pembeli
GSD · engineered|GSD · វិស្វកម្ម|GSD · 工程|GSD · kỹ thuật|GSD · engineered|GSD · kejuruteraan
Production · measured|ផលិតកម្ម · បានវាស់|生产 · 实测|Sản xuất · đo thực tế|Produksyon · sinukat|Pengeluaran · diukur
Target · line|គោលដៅ · ខ្សែ|目标 · 产线|Mục tiêu · chuyền|Target · linya|Sasaran · talian
Quote · buyer|សម្រង់តម្លៃ · អ្នកទិញ|报价 · 客户|Báo giá · khách hàng|Quote · buyer|Sebut harga · pembeli
Production|ផលិតកម្ម|生产|Sản xuất|Produksyon|Pengeluaran
Quote|សម្រង់តម្លៃ|报价|Báo giá|Quote|Sebut harga
Price per piece · USD|តម្លៃក្នុងមួយដុំ · USD|每件价格 · 美元|Giá mỗi sản phẩm · USD|Presyo bawat piraso · USD|Harga setiap helai · USD
QU total price|តម្លៃសរុប QU|QU 总价|Tổng giá QU|QU kabuuang presyo|Jumlah harga QU
Expense price|តម្លៃចំណាយ|费用价格|Giá chi phí|Presyo ng gastos|Harga perbelanjaan
Target price / sec|តម្លៃគោលដៅ / វិនាទី|目标单价 / 秒|Giá mục tiêu / giây|Target na presyo / seg|Harga sasaran / saat
Wash price|តម្លៃបោក|水洗价格|Giá giặt|Presyo ng laba|Harga basuhan
Labour at target|កម្លាំងពលកម្មតាមគោលដៅ|目标人工|Nhân công theo mục tiêu|Labor sa target|Buruh pada sasaran
Margin vs target|ចំណេញធៀបនឹងគោលដៅ|对比目标的利润|Biên lợi nhuận so với mục tiêu|Margin vs target|Margin berbanding sasaran
Learning curve · first week on the line|ខ្សែកោងរៀនសូត្រ · សប្ដាហ៍ដំបូងលើខ្សែ|学习曲线 · 上线第一周|Đường cong học tập · tuần đầu trên chuyền|Learning curve · unang linggo sa linya|Lengkung pembelajaran · minggu pertama di talian
Print / PDF|បោះពុម្ព / PDF|打印 / PDF|In / PDF|I-print / PDF|Cetak / PDF
Target SAM|SAM គោលដៅ|目标 SAM|SAM mục tiêu|Target SAM|SAM sasaran
Quote SAM|SAM សម្រង់តម្លៃ|报价 SAM|SAM báo giá|Quote SAM|SAM sebut harga
GSD sec|GSD វិនាទី|GSD 秒|GSD giây|GSD seg|GSD saat
SAM by garment part|SAM តាមផ្នែកសម្លៀកបំពាក់|按成衣部位的 SAM|SAM theo bộ phận sản phẩm|SAM ayon sa bahagi ng damit|SAM mengikut bahagian pakaian
SAM by section|SAM តាមផ្នែកការងារ|按工段的 SAM|SAM theo công đoạn|SAM ayon sa seksyon|SAM mengikut seksyen
SAM by machine type|SAM តាមប្រភេទម៉ាស៊ីន|按机器类型的 SAM|SAM theo loại máy|SAM ayon sa uri ng makina|SAM mengikut jenis mesin
Skill grade mix|ការលាយកម្រិតជំនាញ|技能等级组合|Cơ cấu bậc tay nghề|Halo ng skill grade|Campuran gred kemahiran
A = the hardest operations|A = ប្រតិបត្តិការពិបាកបំផុត|A = 最难的工序|A = công đoạn khó nhất|A = pinakamahirap na operasyon|A = operasi paling sukar
Machine layout · seconds per station|ប្លង់ម៉ាស៊ីន · វិនាទីក្នុងមួយស្ថានីយ|机器排位 · 每工位秒数|Bố trí máy · giây mỗi trạm|Machine layout · segundo bawat istasyon|Susun atur mesin · saat setiap stesen
balanced|មានតុល្យភាព|平衡|cân bằng|balanse|seimbang
heavy|ធ្ងន់|偏重|nặng|mabigat|berat
bottleneck|ចំណុចកកស្ទះ|瓶颈|điểm nghẽn|bottleneck|kesesakan
Heaviest stations · who sews them|ស្ថានីយធ្ងន់បំផុត · អ្នកដេរ|最重工位 · 由谁缝制|Trạm nặng nhất · ai may|Pinakamabigat na istasyon · sino ang nagtatahi|Stesen paling berat · siapa menjahit
Target pcs/h|គោលដៅ ដុំ/ម៉ោង|目标 件/时|Mục tiêu sp/giờ|Target pcs/h|Sasaran helai/j
Expected output|ទិន្នផលរំពឹងទុក|预计产量|Sản lượng dự kiến|Inaasahang output|Output dijangka
Where the minutes go in the garment, and how the line is built to sew it.|នាទីទៅណាខ្លះក្នុងសម្លៀកបំពាក់ និងរបៀបរៀបចំខ្សែដើម្បីដេរវា។|成衣的分钟花在哪里，以及产线如何搭建来缝制它。|Số phút nằm ở đâu trong sản phẩm, và chuyền được bố trí để may nó ra sao.|Saan napupunta ang mga minuto sa damit, at paano binuo ang linya para tahiin ito.|Ke mana minit pergi dalam pakaian, dan bagaimana talian dibina untuk menjahitnya.
min / piece|នាទី / ដុំ|分钟 / 件|phút / sản phẩm|minuto / piraso|minit / helai
pcs / hour|ដុំ / ម៉ោង|件 / 小时|sp / giờ|pcs / oras|helai / jam
Manual time study|ការសិក្សាពេលវេលាដោយដៃ|人工工时测定|Bấm giờ thủ công|Manual na time study|Kajian masa manual
Cycles found|វដ្តដែលរកឃើញ|找到的周期|Chu kỳ tìm thấy|Mga cycle na nakita|Kitaran ditemui
Avg cycle|វដ្តមធ្យម|平均周期|Chu kỳ TB|Avg cycle|Purata kitaran
This operation has no station video analysed by the hand tracker yet, so there is no Two-Handed Process Chart to show.|ប្រតិបត្តិការនេះមិនទាន់មានវីដេអូស្ថានីយ៍ដែលបានវិភាគដោយការតាមដានដៃនៅឡើយ ដូច្នេះមិនមានតារាងដំណើរការដៃទាំងពីរទេ។|该工序还没有经手部追踪分析的工位视频，因此没有双手作业图。|Công đoạn này chưa có video trạm được theo dõi tay phân tích, nên chưa có biểu đồ hai tay.|Wala pang station video na nasuri ng hand tracker ang operasyong ito, kaya walang Two-Handed Process Chart.|Operasi ini belum ada video stesen yang dianalisis penjejak tangan, jadi tiada Carta Proses Dua Tangan.
Analyse its video in AI Motion Analysis, or take a manual time study.|វិភាគវីដេអូរបស់វាក្នុង ការវិភាគចលនា AI ឬធ្វើការសិក្សាពេលវេលាដោយដៃ។|请在 AI 动作分析中分析其视频，或进行人工工时测定。|Phân tích video trong Phân tích chuyển động AI, hoặc bấm giờ thủ công.|Suriin ang video sa AI Motion Analysis, o gumawa ng manual na time study.|Analisis videonya dalam Analisis Gerakan AI, atau buat kajian masa manual.
Measured by MediaPipe hand tracking on this station video (saved analysis). Click a chart row to play that moment.|វាស់ដោយការតាមដានដៃ MediaPipe លើវីដេអូស្ថានីយ៍នេះ (ការវិភាគដែលបានរក្សាទុក)។ ចុចជួរមួយក្នុងតារាង ដើម្បីចាក់ពេលនោះ។|由 MediaPipe 手部追踪在此工位视频上测得（已存分析）。点击图表中的一行即可播放该时刻。|Đo bằng theo dõi tay MediaPipe trên video trạm này (phân tích đã lưu). Bấm một dòng để phát đoạn đó.|Sinukat ng MediaPipe hand tracking sa station video na ito (saved analysis). I-click ang isang row para i-play ang sandaling iyon.|Diukur oleh penjejakan tangan MediaPipe pada video stesen ini (analisis disimpan). Klik satu baris untuk main detik itu.
Video Comparison|ការប្រៀបធៀបវីដេអូ|视频对比|So sánh video|Paghahambing ng Video|Perbandingan Video
AI Standing Analysis|ការវិភាគឥរិយាបថ AI|AI 姿势分析|Phân tích tư thế AI|AI Pagsusuri ng Postura|Analisis Postur AI
AI Feeling Analysis|ការវិភាគអារម្មណ៍ AI|AI 情绪分析|Phân tích cảm xúc AI|AI Pagsusuri ng Damdamin|Analisis Perasaan AI
Saved analysis of the original clip|ការវិភាគដែលបានរក្សាទុកនៃវីដេអូដើម|原始视频的已存分析|Phân tích đã lưu của video gốc|Naka-save na pagsusuri ng orihinal na video|Analisis tersimpan klip asal
Loading the saved analysis…|កំពុងផ្ទុកការវិភាគដែលបានរក្សាទុក…|正在加载已存分析…|Đang tải phân tích đã lưu…|Nilo-load ang naka-save na pagsusuri…|Memuatkan analisis tersimpan…
QC line · walking & standing|ខ្សែ QC · ដើរ និងឈរ|QC 线 · 行走与站立|Chuyền QC · đi lại & đứng|QC line · paglakad at pagtayo|Talian QC · berjalan & berdiri
Cutting table · bundling cut parts|តុកាត់ · ចងបាច់ផ្នែកដែលកាត់រួច|裁床 · 捆扎裁片|Bàn cắt · bó bán thành phẩm|Mesa ng gupit · pag-bundle ng mga hiwa|Meja potong · mengikat kepingan potongan
Fabric spreading · two operators|ការលាតក្រណាត់ · កម្មករពីរនាក់|拉布 · 两名操作员|Trải vải · hai công nhân|Pagkalat ng tela · dalawang operator|Membentang fabrik · dua operator
Spreading machine & cutting tables|ម៉ាស៊ីនលាតក្រណាត់ និងតុកាត់|拉布机与裁床|Máy trải vải & bàn cắt|Spreading machine at mga mesa ng gupit|Mesin bentang & meja potong
% closed|% បានបិទ|% 已关闭|% đã đóng|% sarado|% ditutup
% of garment|% នៃសម្លៀកបំពាក់|% 占成衣|% của sản phẩm|% ng damit|% daripada pakaian
% of minutes|% នៃនាទី|% 占分钟|% số phút|% ng minuto|% daripada minit
% of takt|% នៃ takt|% 节拍占比|% của takt|% ng takt|% daripada takt
(demo)|(សាកល្បង)|(演示)|(demo)|(demo)|(demo)
(optional)|(ស្រេចចិត្ត)|(可选)|(tùy chọn)|(opsyonal)|(pilihan)
(possible fall)|(អាចដួល)|(可能跌倒)|(có thể ngã)|(posibleng pagbagsak)|(mungkin jatuh)
Add|បន្ថែម|添加|Thêm|Idagdag|Tambah
Add Code|បន្ថែមកូដ|添加代码|Thêm mã|Magdagdag ng Code|Tambah Kod
Add Item|បន្ថែមធាតុ|添加项目|Thêm mục|Magdagdag ng Item|Tambah Item
Add Line|បន្ថែមខ្សែ|添加产线|Thêm chuyền|Magdagdag ng Linya|Tambah Talian
Add Machine|បន្ថែមម៉ាស៊ីន|添加机器|Thêm máy|Magdagdag ng Makina|Tambah Mesin
Add New Style|បន្ថែមម៉ូដថ្មី|添加新款式|Thêm mã hàng mới|Magdagdag ng Bagong Style|Tambah Gaya Baharu
Add Reading|បន្ថែមការអាន|添加读数|Thêm số đo|Magdagdag ng Reading|Tambah Bacaan
Add Standard Time|បន្ថែមពេលវេលាស្តង់ដារ|添加标准工时|Thêm thời gian chuẩn|Magdagdag ng Standard Time|Tambah Masa Piawai
Add Type|បន្ថែមប្រភេទ|添加类型|Thêm loại|Magdagdag ng Uri|Tambah Jenis
Add operation from Operation Library…|បន្ថែមប្រតិបត្តិការពីបណ្ណាល័យប្រតិបត្តិការ…|从工序库添加工序…|Thêm công đoạn từ Thư viện công đoạn…|Magdagdag ng operasyon mula sa Operation Library…|Tambah operasi dari Pustaka Operasi…
Code|កូដ|代码|Mã|Code|Kod
GSD code|កូដ GSD|GSD 代码|Mã GSD|GSD code|Kod GSD
New Style|ម៉ូដថ្មី|新款式|Mã hàng mới|Bagong Style|Gaya Baharu
New version|កំណែថ្មី|新版本|Phiên bản mới|Bagong bersyon|Versi baharu
Pick machine|ជ្រើសម៉ាស៊ីន|选择机器|Chọn máy|Pumili ng makina|Pilih mesin
Settings|ការកំណត់|设置|Cài đặt|Mga Setting|Tetapan
Line|ខ្សែ|产线|Chuyền|Linya|Talian
1 TMU = 0.036 s (27.78 TMU per second)|1 TMU = 0.036 វិនាទី (27.78 TMU ក្នុងមួយវិនាទី)|1 TMU = 0.036 秒（每秒 27.78 TMU）|1 TMU = 0,036 giây (27,78 TMU mỗi giây)|1 TMU = 0.036 s (27.78 TMU bawat segundo)|1 TMU = 0.036 s (27.78 TMU sesaat)
Enter official values|បញ្ចូលតម្លៃផ្លូវការ|输入官方数值|Nhập giá trị chính thức|Ilagay ang opisyal na halaga|Masukkan nilai rasmi
Verify|ផ្ទៀងផ្ទាត់|核实|Xác minh|I-verify|Sahkan
Analyse|វិភាគ|分析|Phân tích|Suriin|Analisis
of cost|នៃថ្លៃដើម|占成本|của chi phí|ng gastos|daripada kos
? Its studies and video links go with it.|? ការសិក្សា និងតំណវីដេអូរបស់វានឹងលុបជាមួយ។|？其研究和视频链接将一并删除。|? Các nghiên cứu và liên kết video cũng bị xóa theo.|? Kasama nitong mabubura ang mga pag-aaral at video link.|? Kajian dan pautan videonya turut dipadam.
A breakdown is made automatically when a Product Development operation version is approved.|ការបំបែកប្រតិបត្តិការត្រូវបានបង្កើតដោយស្វ័យប្រវត្តិ ពេលកំណែប្រតិបត្តិការនៃការអភិវឌ្ឍផលិតផលត្រូវបានអនុម័ត។|产品开发的工序版本获批后，会自动生成工序分解。|Bảng phân tích công đoạn được tạo tự động khi phiên bản công đoạn của Phát triển sản phẩm được duyệt.
ACTUAL ACTION (IE MATCH)|សកម្មភាពពិត (IE ផ្ទៀង)|实际动作（IE 匹配）|HÀNH ĐỘNG THỰC TẾ (IE)|AKTUWAL NA AKSYON (IE)|TINDAKAN SEBENAR (IE)
AI Feeling|អារម្មណ៍ AI|AI 情绪|AI Cảm xúc|AI Damdamin|AI Perasaan
AI Motion|ចលនា AI|AI 动作|AI Chuyển động|AI Galaw|AI Gerakan
AI Motion Analysis & IE Time Study|ការវិភាគចលនា AI និងការសិក្សាពេលវេលា IE|AI 动作分析与 IE 工时研究|Phân tích chuyển động AI & Nghiên cứu thời gian IE|AI Motion Analysis at IE Time Study|Analisis Gerakan AI & Kajian Masa IE
AI Standing|ឥរិយាបថ AI|AI 姿势|AI Tư thế|AI Postura|AI Postur
AI Vision Operation Modules|ម៉ូឌុលប្រតិបត្តិការ AI Vision|AI 视觉工序模块|Mô-đun công đoạn AI Vision|Mga Module ng AI Vision|Modul Operasi AI Vision
AI motion & SMV analysis|ការវិភាគចលនា AI និង SMV|AI 动作与 SMV 分析|Phân tích chuyển động AI & SMV|AI motion at SMV analysis|Analisis gerakan AI & SMV
AVG CYCLE|វដ្តមធ្យម|平均周期|CHU KỲ TB|AVG NA CYCLE|PURATA KITARAN
Absent|អវត្តមាន|缺勤|Vắng|Liban|Tidak hadir
Acceptable|អាចទទួលយកបាន|可接受|Chấp nhận được|Katanggap-tanggap|Boleh diterima
Action|សកម្មភាព|操作|Thao tác|Aksyon|Tindakan
Actions|សកម្មភាព|操作|Thao tác|Mga Aksyon|Tindakan
Active|សកម្ម|启用|Hoạt động|Aktibo|Aktif
Active Zones|តំបន់សកម្ម|活动区域|Vùng hoạt động|Aktibong Zone|Zon Aktif
Add New Machine|បន្ថែមម៉ាស៊ីនថ្មី|添加新机器|Thêm máy mới|Magdagdag ng Bagong Makina|Tambah Mesin Baharu
Add code|បន្ថែមកូដ|添加代码|Thêm mã|Magdagdag ng code|Tambah kod
Add or import each GSD code with the TMU from your company GSD code table (1 TMU = 0.036 s).|បន្ថែម ឬនាំចូលកូដ GSD នីមួយៗ ជាមួយ TMU ពីតារាងកូដ GSD របស់ក្រុមហ៊ុន (1 TMU = 0.036 វិនាទី)។|从公司 GSD 代码表添加或导入每个 GSD 代码及其 TMU（1 TMU = 0.036 秒）。
Add or remove machine types used for classification.|បន្ថែម ឬដកប្រភេទម៉ាស៊ីនសម្រាប់ចាត់ថ្នាក់។|添加或删除用于分类的机器类型。|Thêm hoặc xóa loại máy dùng để phân loại.|Magdagdag o mag-alis ng uri ng makina.|Tambah atau buang jenis mesin.
Adjust|កែតម្រូវ|调整|Điều chỉnh|Ayusin|Laras
Admin & HR|រដ្ឋបាល និង HR|行政与人事|Hành chính & Nhân sự|Admin at HR|Pentadbiran & HR
All Categories|គ្រប់ប្រភេទ|全部类别|Tất cả danh mục|Lahat ng Kategorya|Semua Kategori
All Departments|គ្រប់ផ្នែក|全部部门|Tất cả bộ phận|Lahat ng Departamento|Semua Jabatan
All Items|ធាតុទាំងអស់|全部项目|Tất cả mục|Lahat ng Item|Semua Item
All Lines|ខ្សែទាំងអស់|全部产线|Tất cả chuyền|Lahat ng Linya|Semua Talian
All categories|គ្រប់ប្រភេទ|全部类别|Tất cả danh mục|Lahat ng kategorya|Semua kategori
All codes|កូដទាំងអស់|全部代码|Tất cả mã|Lahat ng code|Semua kod
All days|គ្រប់ថ្ងៃ|全部日期|Tất cả các ngày|Lahat ng araw|Semua hari
All lines|ខ្សែទាំងអស់|全部产线|Tất cả chuyền|Lahat ng linya|Semua talian
All styles at a glance|ម៉ូដទាំងអស់ក្នុងមួយភ្លែត|全部款式一览|Tổng quan mọi mã hàng|Lahat ng style sa isang tingin|Semua gaya sepintas lalu
All videos|វីដេអូទាំងអស់|全部视频|Tất cả video|Lahat ng video|Semua video
Allow%|រំលោះ%|宽放%|Dư%|Allow%|Elaun%
Allowance %|ភាគរយរំលោះ|宽放率 %|Tỷ lệ dư %|Allowance %|Elaun %
Allowance and rating used for SMV|រំលោះ និងការវាយតម្លៃសម្រាប់ SMV|用于 SMV 的宽放与评比|Dư và hệ số đánh giá dùng cho SMV|Allowance at rating para sa SMV|Elaun dan penilaian untuk SMV
Allowances|រំលោះ|宽放|Dư thời gian|Mga Allowance|Elaun
Analyse a video to fill this table.|វិភាគវីដេអូ ដើម្បីបំពេញតារាងនេះ។|分析视频以填充此表。|Phân tích video để điền bảng này.|Suriin ang video para mapunan ang talaan.|Analisis video untuk mengisi jadual ini.
Analyze Emotion|វិភាគអារម្មណ៍|分析情绪|Phân tích cảm xúc|Suriin ang Emosyon|Analisis Emosi
Analyze Pose|វិភាគឥរិយាបថ|分析姿势|Phân tích tư thế|Suriin ang Postura|Analisis Postur
Approve a Product Development version first.|អនុម័តកំណែនៃការអភិវឌ្ឍផលិតផលជាមុនសិន។|请先批准产品开发版本。|Hãy duyệt một phiên bản Phát triển sản phẩm trước.|Aprubahan muna ang isang bersyon ng Product Development.|Luluskan versi Pembangunan Produk dahulu.
Approved|បានអនុម័ត|已批准|Đã duyệt|Aprubado|Diluluskan
Approved by|អនុម័តដោយ|批准人|Người duyệt|Inaprubahan ni|Diluluskan oleh
Approved → breakdown|អនុម័ត → បំបែក|已批准 → 分解|Đã duyệt → phân tích|Aprubado → breakdown|Diluluskan → pecahan
Assembly|ការផ្គុំ|组装|Lắp ráp|Pagbuo|Pemasangan
Asset registry & maintenance|បញ្ជីទ្រព្យ និងការថែទាំ|资产登记与维护|Sổ tài sản & bảo trì|Talaan ng asset at maintenance|Daftar aset & penyelenggaraan
Assign Line|ចាត់ខ្សែ|分配产线|Phân chuyền|Italaga ang Linya|Tetapkan Talian
Assign mechanic|ចាត់ជាងម៉ាស៊ីន|指派机修|Phân thợ máy|Magtalaga ng mekaniko|Tetapkan mekanik
At risk|មានហានិភ័យ|有风险|Có rủi ro|Nanganganib|Berisiko
Attaching|ការភ្ជាប់|缝合|May đính|Pagkakabit|Pemasangan
Attendance|វត្តមាន|考勤|Chấm công|Attendance|Kehadiran
Attendance log|កំណត់ត្រាវត្តមាន|考勤记录|Nhật ký chấm công|Talaan ng attendance|Log kehadiran
Auto balance|តុល្យភាពស្វ័យប្រវត្តិ|自动平衡|Cân bằng tự động|Auto balance|Imbangan auto
Average CM|CM មធ្យម|平均 CM|CM trung bình|Average na CM|Purata CM
Average FOB|FOB មធ្យម|平均 FOB|FOB trung bình|Average na FOB|Purata FOB
Average efficiency|ប្រសិទ្ធភាពមធ្យម|平均效率|Hiệu suất trung bình|Average na kahusayan|Purata kecekapan
Avg SMV (min)|SMV មធ្យម (នាទី)|平均 SMV（分）|SMV TB (phút)|Avg SMV (min)|Purata SMV (min)
Avg days to 60%|ថ្ងៃមធ្យមដល់ 60%|达到 60% 平均天数|Số ngày TB đạt 60%|Avg na araw hanggang 60%|Purata hari ke 60%
BASIC TIME (BT)|ពេលមូលដ្ឋាន (BT)|基本时间 (BT)|THỜI GIAN CƠ BẢN (BT)|BASIC TIME (BT)|MASA ASAS (BT)
Balance efficiency|ប្រសិទ្ធភាពតុល្យភាព|平衡效率|Hiệu suất cân bằng|Kahusayan ng balance|Kecekapan imbangan
Bartack|បារតាក់|打枣|Đính bọ|Bartack|Bartack
Basic Time BT = OT × Rating % ÷ 100|ពេលមូលដ្ឋាន BT = OT × ភាគរយវាយតម្លៃ ÷ 100|基本时间 BT = OT × 评比 % ÷ 100|Thời gian cơ bản BT = OT × Hệ số % ÷ 100|Basic Time BT = OT × Rating % ÷ 100|Masa Asas BT = OT × Penilaian % ÷ 100
Basis|មូលដ្ឋាន|依据|Cơ sở|Batayan|Asas
Behind curve|យឺតជាងខ្សែកោង|落后曲线|Chậm hơn đường cong|Huli sa kurba|Di belakang lengkung
Below 65%|ក្រោម 65%|低于 65%|Dưới 65%|Mababa sa 65%|Bawah 65%
Below buyer price|ក្រោមតម្លៃអ្នកទិញ|低于买家价格|Dưới giá người mua|Mas mababa sa presyo ng buyer|Bawah harga pembeli
Benchmark|គំរូល្អបំផុត|标杆|Chuẩn mực|Benchmark|Penanda aras
Bending|ពត់ខ្លួន|弯腰|Cúi người|Nakayuko|Membongkok
Bending for|ពត់ខ្លួនរយៈពេល|弯腰持续|Cúi người trong|Nakayuko nang|Membongkok selama
Best line|ខ្សែល្អបំផុត|最佳产线|Chuyền tốt nhất|Pinakamahusay na linya|Talian terbaik
Biggest non-sewing share: “|ចំណែកមិនមែនដេរធំបំផុត៖ “|非缝纫占比最大：“|Phần không may lớn nhất: “|Pinakamalaking hindi pananahi: “|Bahagian bukan jahitan terbesar: “
Blinks/min|ព្រិចភ្នែក/នាទី|眨眼/分|Chớp mắt/phút|Kurap/min|Kelipan/min
Blue ring = the machine the operator runs today (Machine Layout).|រង្វង់ពណ៌ខៀវ = ម៉ាស៊ីនដែលកម្មករប្រើថ្ងៃនេះ (ប្លង់ម៉ាស៊ីន)។|蓝圈 = 该员工今天使用的机器（机器布局）。|Vòng xanh = máy công nhân dùng hôm nay (Bố trí máy).|Asul na bilog = makinang gamit ngayon (Machine Layout).|Bulatan biru = mesin yang digunakan hari ini (Susun Atur Mesin).
Body / Move|រាងកាយ / ផ្លាស់ទី|身体 / 移动|Cơ thể / Di chuyển|Katawan / Galaw|Badan / Gerak
Body pose, posture and ergonomic risk on this video, in your browser|ឥរិយាបថរាងកាយ និងហានិភ័យសរីរាង្គលើវីដេអូនេះ ក្នុងកម្មវិធីរុករករបស់អ្នក|在浏览器中分析此视频的身体姿势与人体工学风险|Tư thế cơ thể và rủi ro công thái học trên video này, ngay trong trình duyệt|Postura at ergonomic risk sa video na ito, sa iyong browser|Postur badan dan risiko ergonomik pada video ini, dalam pelayar anda
Brand A|ម៉ាក A|品牌 A|Nhãn A|Brand A|Jenama A
Brand B|ម៉ាក B|品牌 B|Nhãn B|Brand B|Jenama B
Brand C|ម៉ាក C|品牌 C|Nhãn C|Brand C|Jenama C
Bring in|នាំចូល|调入|Đưa vào|Dalhin|Bawa masuk
Build the operation list from the Operation Library; approve a version to create the breakdown.|បង្កើតបញ្ជីប្រតិបត្តិការពីបណ្ណាល័យប្រតិបត្តិការ រួចអនុម័តកំណែមួយ ដើម្បីបង្កើតការបំបែក។|从工序库建立工序清单；批准某版本即生成工序分解。|Lập danh sách công đoạn từ Thư viện công đoạn; duyệt một phiên bản để tạo bảng phân tích.
Built-in AI default — verify against the official GSD code table.|តម្លៃលំនាំដើម AI — ផ្ទៀងផ្ទាត់ជាមួយតារាងកូដ GSD ផ្លូវការ។|内置 AI 默认值 — 请对照官方 GSD 代码表核实。|Giá trị AI mặc định — đối chiếu với bảng mã GSD chính thức.
Button Hole|រន្ធឡេវ|锁眼|Thùa khuy|Butas ng butones|Lubang butang
Button Sew|ដេរឡេវ|钉扣|Đính nút|Pagtahi ng butones|Jahit butang
Buyer / Style No.|អ្នកទិញ / លេខម៉ូដ|买家 / 款号|Khách hàng / Mã hàng|Buyer / Style No.|Pembeli / No. Gaya
Buyer Brand|ម៉ាកអ្នកទិញ|买家品牌|Nhãn hiệu khách hàng|Brand ng Buyer|Jenama Pembeli
Buyer Style No.|លេខម៉ូដអ្នកទិញ|买家款号|Mã hàng khách|Style No. ng Buyer|No. Gaya Pembeli
Buyer price|តម្លៃអ្នកទិញ|买家价格|Giá khách hàng|Presyo ng buyer|Harga pembeli
By|ដោយ|由|Bởi|Ni|Oleh
By machine|តាមម៉ាស៊ីន|按机器|Theo máy|Ayon sa makina|Mengikut mesin
By section|តាមផ្នែក|按工段|Theo khu vực|Ayon sa seksyon|Mengikut bahagian
CE Dashboard V2|ផ្ទាំងគ្រប់គ្រង CE ជំនាន់ទី ២|CE 仪表板 V2|Bảng điều khiển CE V2|CE Dashboard V2|Papan Pemuka CE V2
CE Standard Time · Operation Video|CE ពេលវេលាស្តង់ដារ · វីដេអូប្រតិបត្តិការ|CE 标准工时 · 工序视频|CE Thời gian chuẩn · Video công đoạn|CE Standard Time · Operation Video|CE Masa Piawai · Video Operasi
CM (SMV × CPM)|CM (SMV × CPM)|CM（SMV × CPM）|CM (SMV × CPM)|CM (SMV × CPM)|CM (SMV × CPM)
CM of|CM នៃ|CM：|CM của|CM ng|CM bagi
CONSISTENCY (CV)|ភាពស៊ីសង្វាក់ (CV)|一致性 (CV)|ĐỘ ỔN ĐỊNH (CV)|CONSISTENCY (CV)|KONSISTENSI (CV)
CPM @100%|CPM @100%|CPM @100%|CPM @100%|CPM @100%|CPM @100%
CPM at 100%|CPM នៅ 100%|100% 时的 CPM|CPM ở 100%|CPM sa 100%|CPM pada 100%
CPM build-up|ការគណនា CPM|CPM 构成|Cấu thành CPM|Pagbuo ng CPM|Binaan CPM
CPM by line|CPM តាមខ្សែ|各产线 CPM|CPM theo chuyền|CPM bawat linya|CPM mengikut talian
CPM — Cost per Minute|CPM — ថ្លៃក្នុងមួយនាទី|CPM — 每分钟成本|CPM — Chi phí mỗi phút|CPM — Gastos kada Minuto|CPM — Kos seminit
CYCLES DONE|វដ្តបានធ្វើ|已完成周期|SỐ CHU KỲ|TAPOS NA CYCLE|KITARAN SELESAI
Camera not available|កាមេរ៉ាមិនអាចប្រើបាន|摄像头不可用|Không có camera|Walang camera|Kamera tidak tersedia
Cancel|បោះបង់|取消|Hủy|Kanselahin|Batal
Category|ប្រភេទ|类别|Danh mục|Kategorya|Kategori
CeSystem Sync Ready|CeSystem រួចរាល់សម្រាប់ធ្វើសមកាលកម្ម|CeSystem 同步就绪|CeSystem sẵn sàng đồng bộ|Handa ang CeSystem Sync|CeSystem sedia disegerak
Centre|មជ្ឈមណ្ឌល|中心|Trung tâm|Sentro|Pusat
Certifications due|វិញ្ញាបនបត្រដល់ពេល|到期认证|Chứng nhận đến hạn|Mga sertipikasyong dapat na|Pensijilan perlu
Chain Stitch|ដេរខ្សែច្រវាក់|链式线迹|Mũi xích|Chain Stitch|Jahitan Rantai
Change now|ប្តូរឥឡូវ|立即换款|Đổi ngay|Palitan ngayon|Tukar sekarang
Change soon|ប្តូរឆាប់ៗ|即将换款|Sắp đổi|Malapit nang palitan|Tukar tidak lama lagi
Changeover|ការប្តូរម៉ូដ|换款|Chuyển đổi mã|Changeover|Pertukaran
Changeover for|ការប្តូរម៉ូដសម្រាប់|换款：|Chuyển đổi cho|Changeover para sa|Pertukaran untuk
Changeover schedule|កាលវិភាគប្តូរម៉ូដ|换款计划|Lịch chuyển đổi|Iskedyul ng changeover|Jadual pertukaran
Changeovers planned|ការប្តូរម៉ូដបានគ្រោង|计划换款|Số lần chuyển đổi|Nakaplanong changeover|Pertukaran dirancang
Check|ពិនិត្យ|检查|Kiểm tra|Suriin|Semak
Checked by|ពិនិត្យដោយ|检查人|Người kiểm|Sinuri ni|Disemak oleh
Checking|ការត្រួតពិនិត្យ|检验|Kiểm tra|Pagsusuri|Pemeriksaan
Clear|សម្អាត|清除|Xóa|I-clear|Kosongkan
Clear PK Bar|សម្អាតរបារ PK|清除 PK 栏|Xóa thanh PK|I-clear ang PK Bar|Kosongkan Bar PK
Clear station|សម្អាតស្ថានីយ|清空工位|Xóa trạm|I-clear ang istasyon|Kosongkan stesen
Click a machine cell to assign a machine.|ចុចក្រឡាម៉ាស៊ីន ដើម្បីចាត់ម៉ាស៊ីន។|点击机器格以分配机器。|Nhấn ô máy để gán máy.|I-click ang cell para magtalaga ng makina.|Klik sel mesin untuk menetapkan mesin.
Close|បិទ|关闭|Đóng|Isara|Tutup
Colorways|ពណ៌|配色|Phối màu|Colorways|Warna
Complexity|ភាពស្មុគស្មាញ|复杂度|Độ phức tạp|Kahirapan|Kerumitan
Configure master Garment Parts, Operations, Machines, Measurements and Specs that sync across all CE AI Video, SMV and Production modules.|កំណត់ផ្នែកសម្លៀកបំពាក់ ប្រតិបត្តិការ ម៉ាស៊ីន ការវាស់ និងលក្ខណៈបច្ចេកទេសមេ ដែលធ្វើសមកាលកម្មទៅគ្រប់ម៉ូឌុល CE AI Video, SMV និងផលិតកម្ម។|配置主数据：成衣部位、工序、机器、尺寸与规格，同步到所有 CE AI 视频、SMV 和生产模块。
Configure →|កំណត់ →|配置 →|Cấu hình →|I-configure →|Konfigurasi →
Consistency|ភាពស៊ីសង្វាក់|一致性|Độ ổn định|Consistency|Konsistensi
Consistency CV = standard deviation ÷ average × 100 (≤ 10% is a steady operator)|ភាពស៊ីសង្វាក់ CV = គម្លាតស្តង់ដារ ÷ មធ្យម × 100 (≤ 10% គឺកម្មករស្ថិរភាព)|一致性 CV = 标准差 ÷ 平均值 × 100（≤ 10% 为稳定员工）
Consistency is above 25% — study more cycles before you publish the SMV.|ភាពស៊ីសង្វាក់លើស 25% — សិក្សាវដ្តបន្ថែមមុនផ្សព្វផ្សាយ SMV។|一致性超过 25% — 发布 SMV 前请研究更多周期。
Construction notes, stitch requirements…|កំណត់ចំណាំការដេរ តម្រូវការថ្នេរ…|工艺说明、线迹要求…|Ghi chú may, yêu cầu mũi chỉ…|Mga tala sa pagtahi…|Nota pembinaan, keperluan jahitan…
Core info|ព័ត៌មានសំខាន់|核心信息|Thông tin chính|Pangunahing impormasyon|Maklumat utama
Cost / pc|ថ្លៃ / ឯកតា|成本 / 件|Chi phí / sp|Gastos / pc|Kos / helai
Cost Centers|មជ្ឈមណ្ឌលចំណាយ|成本中心|Trung tâm chi phí|Mga Cost Center|Pusat Kos
Cost by centre|ចំណាយតាមមជ្ឈមណ្ឌល|按中心成本|Chi phí theo trung tâm|Gastos ayon sa sentro|Kos mengikut pusat
Cost centres|មជ្ឈមណ្ឌលចំណាយ|成本中心|Trung tâm chi phí|Mga cost centre|Pusat kos
Cost per piece by style|ថ្លៃក្នុងមួយឯកតាតាមម៉ូដ|各款式单件成本|Chi phí mỗi sản phẩm theo mã|Gastos kada piraso ayon sa style|Kos sehelai mengikut gaya
Costing sheet|តារាងតម្លៃដើម|成本表|Bảng giá thành|Costing sheet|Helaian kos
Create|បង្កើត|创建|Tạo|Gumawa|Cipta
Critical path management|ការគ្រប់គ្រងផ្លូវសំខាន់|关键路径管理|Quản lý đường găng|Critical path management|Pengurusan laluan kritikal
Cut|កាត់|裁剪|Cắt|Gupit|Potong
Cut today|កាត់ថ្ងៃនេះ|今日裁剪|Cắt hôm nay|Gupit ngayon|Dipotong hari ini
Cut, Sew, Pack productivity|ផលិតភាព កាត់ ដេរ វេចខ្ចប់|裁剪、缝制、包装生产率|Năng suất Cắt, May, Đóng gói|Produktibidad sa Gupit, Tahi, Pack|Produktiviti Potong, Jahit, Bungkus
Cutting|ការកាត់|裁剪|Cắt|Pagputol|Pemotongan
Cycle|វដ្ត|周期|Chu kỳ|Cycle|Kitaran
Cycle Readings (min each)|ការអានវដ្ត (នាទីនីមួយៗ)|周期读数（每次分钟）|Số đo chu kỳ (phút mỗi lần)|Cycle Readings (min bawat isa)|Bacaan Kitaran (min setiap)
Cycle time = first Pick to last Place of the IE-verified timeline. SMV comes from the operation's current study.|ពេលវដ្ត = ពីការយកដំបូងដល់ការដាក់ចុងក្រោយ នៃខ្សែពេលដែល IE បានផ្ទៀងផ្ទាត់។ SMV មកពីការសិក្សាបច្ចុប្បន្ននៃប្រតិបត្តិការ។|周期时间 = IE 核实时间线中第一次取料到最后一次放置。SMV 来自该工序当前的研究。
Cycle time of every video: working-hours curve, scatter vs SMV, benchmark & PK compare|ពេលវដ្តនៃវីដេអូនីមួយៗ៖ ខ្សែកោងម៉ោងធ្វើការ ចំណុចធៀប SMV គំរូល្អបំផុត និងប្រៀបធៀប PK|每个视频的周期时间：工时曲线、相对 SMV 散点、标杆与 PK 对比|Thời gian chu kỳ mỗi video: đường giờ làm, phân tán so với SMV, chuẩn mực & so sánh PK|Cycle time ng bawat video: kurba ng oras, scatter vs SMV, benchmark at PK|Masa kitaran setiap video: lengkung waktu kerja, serakan vs SMV, penanda aras & PK
Cycles|វដ្ត|周期|Chu kỳ|Mga cycle|Kitaran
Cycles from the rhythm of the hands' motion (period ≈|វដ្តពីចង្វាក់ចលនាដៃ (រយៈ ≈|根据双手动作节奏计算周期（周期 ≈|Chu kỳ từ nhịp chuyển động tay (≈|Cycle mula sa ritmo ng kamay (≈|Kitaran daripada rentak tangan (≈
DETECTED ACTION (AI)|សកម្មភាពដែលរកឃើញ (AI)|检测动作（AI）|HÀNH ĐỘNG PHÁT HIỆN (AI)|NATUKLASANG AKSYON (AI)|TINDAKAN DIKESAN (AI)
Dashboard V2|ផ្ទាំងគ្រប់គ្រង V2|仪表板 V2|Bảng điều khiển V2|Dashboard V2|Papan Pemuka V2
Date|កាលបរិច្ឆេទ|日期|Ngày|Petsa|Tarikh
Date / start|ថ្ងៃ / ចាប់ផ្តើម|日期 / 开始|Ngày / bắt đầu|Petsa / simula|Tarikh / mula
Days|ថ្ងៃ|天|Ngày|Araw|Hari
Defaults restored|បានស្តារលំនាំដើម|已恢复默认|Đã khôi phục mặc định|Naibalik ang default|Lalai dipulihkan
Delay|ការពន្យារ|延迟|Trễ|Antala|Kelewatan
Delete|លុប|删除|Xóa|Burahin|Padam
Delete operation|លុបប្រតិបត្តិការ|删除工序|Xóa công đoạn|Burahin ang operasyon|Padam operasi
Deleted from the demo list|បានលុបចេញពីបញ្ជីសាកល្បង|已从演示列表删除|Đã xóa khỏi danh sách demo|Binura sa demo list|Dipadam dari senarai demo
Denim|ដេនីម|牛仔布|Denim|Denim|Denim
Department|ផ្នែក|部门|Bộ phận|Departamento|Jabatan
Describe the exact method / conditions…|ពិពណ៌នាវិធីសាស្ត្រ / លក្ខខណ្ឌពិតប្រាកដ…|描述具体方法 / 条件…|Mô tả phương pháp / điều kiện…|Ilarawan ang paraan / kondisyon…|Huraikan kaedah / syarat…
Description|ការពិពណ៌នា|描述|Mô tả|Paglalarawan|Keterangan
Development|កំពុងអភិវឌ្ឍ|开发中|Phát triển|Development|Pembangunan
Direct|ផ្ទាល់|直接|Trực tiếp|Direkta|Langsung
Direct / indirect cost analysis|ការវិភាគចំណាយផ្ទាល់ / ប្រយោល|直接 / 间接成本分析|Phân tích chi phí trực tiếp / gián tiếp|Direkta / di-direktang gastos|Analisis kos langsung / tidak langsung
Disable|បិទ|停用|Tắt|I-disable|Nyahaktif
Dispose / Aside|ទុកចោល / ដាក់ឡែក|放置一旁|Bỏ / Để sang bên|Itabi|Ketepikan
Double Needle Lockstitch|ម៉ាស៊ីនដេរម្ជុលពីរ|双针平车|Máy 2 kim|Double Needle Lockstitch|Jahitan Kunci Dua Jarum
Double needle lockstitch seam|ថ្នេរម្ជុលពីរ|双针平缝|Đường may 2 kim|Double needle lockstitch seam|Kelim kunci dua jarum
Downtimes|ពេលម៉ាស៊ីនឈប់|停机时间|Thời gian dừng|Mga Downtime|Masa Henti
Draft|សេចក្តីព្រាង|草稿|Nháp|Draft|Draf
Drag a worker onto a row that has a machine (on a phone: tap the worker, then tap the row).|អូសកម្មករទៅជួរដែលមានម៉ាស៊ីន (លើទូរសព្ទ៖ ចុចកម្មករ រួចចុចជួរ)។|将员工拖到有机器的行（手机上：先点员工，再点该行）。|Kéo công nhân vào hàng có máy (trên điện thoại: chạm công nhân rồi chạm hàng).|I-drag ang manggagawa sa row na may makina (sa phone: tapikin ang tao, saka ang row).|Seret pekerja ke baris yang ada mesin (telefon: ketik pekerja, kemudian baris).
Drag on the video…|អូសលើវីដេអូ…|在视频上拖动…|Kéo trên video…|I-drag sa video…|Seret pada video…
Dress|រ៉ូប|连衣裙|Váy đầm|Bestida|Gaun
Drop finished parts into a chute instead of placing them.|ទម្លាក់ផ្នែកដែលធ្វើរួចចូលរណ្តៅជំនួសការដាក់។|将完成件直接投入滑槽，而不是逐件摆放。|Thả bán thành phẩm vào máng thay vì đặt.|Ihulog ang tapos na piraso sa chute sa halip na ilapag.|Jatuhkan bahagian siap ke pelongsor dan bukan meletakkannya.
EMOTION & ATTENTION|អារម្មណ៍ និងការយកចិត្តទុកដាក់|情绪与专注|CẢM XÚC & CHÚ Ý|EMOSYON AT ATENSYON|EMOSI & PERHATIAN
Each bar is one operator station; the red line is takt. Bars above the line are bottlenecks.|របារនីមួយៗជាស្ថានីយកម្មករមួយ បន្ទាត់ក្រហមជា takt។ របារលើសបន្ទាត់ជាចំណុចកកស្ទះ។|每根柱代表一个工位；红线为节拍。高于红线的为瓶颈。|Mỗi cột là một trạm; vạch đỏ là takt. Cột vượt vạch là điểm nghẽn.|Bawat bar ay isang istasyon; ang pulang linya ay takt. Ang lampas ay bottleneck.|Setiap bar satu stesen; garis merah ialah takt. Bar melebihi garis ialah kesesakan.
Each dot is one video (one cycle). Dashed line = SMV. Star = benchmark. Click a dot for Play, Benchmark, AI analysis or PK.|ចំណុចនីមួយៗជាវីដេអូមួយ (វដ្តមួយ)។ បន្ទាត់ដាច់ៗ = SMV។ ផ្កាយ = គំរូល្អបំផុត។ ចុចចំណុច ដើម្បីចាក់ គំរូ វិភាគ AI ឬ PK។|每个点代表一个视频（一个周期）。虚线 = SMV，星号 = 标杆。点击点可播放、设为标杆、AI 分析或 PK。
Each operator's efficiency today = pieces × the operation's SMV ÷ minutes worked. Grades: A ≥ 95%, B ≥ 80%, C ≥ 65%.|ប្រសិទ្ធភាពកម្មករថ្ងៃនេះ = ចំនួនឯកតា × SMV ÷ នាទីធ្វើការ។ ថ្នាក់៖ A ≥ 95%, B ≥ 80%, C ≥ 65%។|员工今日效率 = 件数 × 工序 SMV ÷ 工作分钟。等级：A ≥ 95%，B ≥ 80%，C ≥ 65%。
Each worker's posture, second by second, appears here as the video is analysed. Click a block to watch it.|ឥរិយាបថកម្មករម្នាក់ៗ មួយវិនាទីម្តង បង្ហាញនៅទីនេះ ពេលវិភាគវីដេអូ។ ចុចប្លុកដើម្បីមើល។|分析视频时，此处逐秒显示每位员工的姿势。点击色块可观看。
Edit|កែប្រែ|编辑|Sửa|I-edit|Edit
Edit Machine|កែប្រែម៉ាស៊ីន|编辑机器|Sửa máy|I-edit ang Makina|Edit Mesin
Effective CPM|CPM ជាក់ស្តែង|实际 CPM|CPM thực tế|Effective CPM|CPM berkesan
Effective CPM trend|និន្នាការ CPM ជាក់ស្តែង|实际 CPM 趋势|Xu hướng CPM thực tế|Trend ng effective CPM|Trend CPM berkesan
Efficiency|ប្រសិទ្ធភាព|效率|Hiệu suất|Kahusayan|Kecekapan
Efficiency %|ប្រសិទ្ធភាព %|效率 %|Hiệu suất %|Kahusayan %|Kecekapan %
Efficiency & output metrics|ប្រសិទ្ធភាព និងទិន្នផល|效率与产出指标|Chỉ số hiệu suất & sản lượng|Kahusayan at output|Metrik kecekapan & keluaran
Efficiency by day since joining|ប្រសិទ្ធភាពតាមថ្ងៃតាំងពីចូលធ្វើការ|入职后每日效率|Hiệu suất theo ngày từ khi vào làm|Kahusayan bawat araw mula pumasok|Kecekapan harian sejak menyertai
Efficiency by operator|ប្រសិទ្ធភាពតាមកម្មករ|按员工效率|Hiệu suất theo công nhân|Kahusayan ayon sa operator|Kecekapan mengikut operator
Efficiency today|ប្រសិទ្ធភាពថ្ងៃនេះ|今日效率|Hiệu suất hôm nay|Kahusayan ngayon|Kecekapan hari ini
Embroidery|ប៉ាក់|绣花|Thêu|Burda|Sulaman
Emotion and fatigue are machine estimates from facial muscle movement, not facts about a person — in a factory, face analysis needs the workers' informed consent and is for welfare, not discipline.|អារម្មណ៍ និងភាពនឿយហត់ជាការប៉ាន់ស្មានរបស់ម៉ាស៊ីនពីចលនាសាច់ដុំមុខ មិនមែនជាការពិតអំពីមនុស្សទេ — នៅរោងចក្រ ការវិភាគមុខត្រូវការការយល់ព្រមពីកម្មករ ហើយសម្រាប់សុខុមាលភាព មិនមែនការដាក់វិន័យ។|情绪与疲劳是机器根据面部肌肉运动做出的估计，并非对个人的事实判断 — 在工厂中，面部分析须事先征得员工知情同意，仅用于员工福利，不用于纪律处分。
Emotion shares, attention and eye closure, second by second, appear here as the video is analysed.|ចំណែកអារម្មណ៍ ការយកចិត្តទុកដាក់ និងការបិទភ្នែក មួយវិនាទីម្តង បង្ហាញនៅទីនេះពេលវិភាគវីដេអូ។|分析视频时，此处逐秒显示情绪占比、专注度和闭眼情况。
Enable|បើក|启用|Bật|I-enable|Aktifkan
Engine loading…|កំពុងផ្ទុកម៉ាស៊ីនវិភាគ…|引擎加载中…|Đang tải engine…|Naglo-load ang engine…|Enjin sedang dimuat…
Enter|បញ្ចូល|输入|Nhập|Ilagay|Masukkan
Equipment & capacity planning|ផែនការឧបករណ៍ និងសមត្ថភាព|设备与产能规划|Lập kế hoạch thiết bị & năng lực|Kagamitan at kapasidad|Perancangan peralatan & kapasiti
Ergonomics|សរីរាង្គវិទ្យាការងារ|人体工学|Công thái học|Ergonomics|Ergonomik
Every element of both hands, measured by the hand tracker on this video. Click a row to watch it; the yellow row follows the video.|ធាតុនីមួយៗនៃដៃទាំងពីរ វាស់ដោយកម្មវិធីតាមដានដៃលើវីដេអូនេះ។ ចុចជួរដើម្បីមើល ជួរលឿងតាមវីដេអូ។|双手的每个动作要素，由手部追踪在此视频上测得。点击某行可观看；黄色行随视频移动。|Mọi thao tác của hai tay, đo bằng bộ theo dõi tay trên video này. Bấm một dòng để xem; dòng vàng chạy theo video.|Bawat galaw ng dalawang kamay, sinukat ng hand tracker sa video na ito. I-click ang row para panoorin; sumusunod sa video ang dilaw na row.|Setiap elemen kedua-dua tangan, diukur oleh penjejak tangan pada video ini. Klik baris untuk menonton; baris kuning mengikut video.
Every recorded cycle of a process (operations with the same name and machine are one process). Open one to see its working-hours curve, scatter vs SMV, benchmark video and PK compare.|វដ្តដែលបានថតនីមួយៗនៃដំណើរការ (ប្រតិបត្តិការឈ្មោះ និងម៉ាស៊ីនដូចគ្នា ជាដំណើរការតែមួយ)។ បើកមួយ ដើម្បីមើលខ្សែកោងម៉ោងធ្វើការ ចំណុចធៀប SMV វីដេអូគំរូ និងប្រៀបធៀប PK។|一道工序的每个录制周期（名称与机器相同的工序视为同一工序）。打开可查看工时曲线、相对 SMV 散点、标杆视频与 PK 对比。
Every stoppage of the last 7 days — which machine, why, how long, which mechanic, and the pieces lost (minutes ÷ the line's SMV at 85%).|ការឈប់នីមួយៗក្នុង ៧ ថ្ងៃចុងក្រោយ — ម៉ាស៊ីនណា ហេតុអ្វី យូរប៉ុណ្ណា ជាងណា និងចំនួនឯកតាបាត់បង់ (នាទី ÷ SMV ខ្សែ នៅ 85%)។|最近 7 天的每次停机 — 哪台机器、原因、时长、哪位机修，以及损失件数（分钟 ÷ 产线 SMV，按 85%）。
Export CSV|នាំចេញ CSV|导出 CSV|Xuất CSV|I-export ang CSV|Eksport CSV
Eyes closed|បិទភ្នែក|闭眼|Nhắm mắt|Nakapikit|Mata tertutup
FACTORY SECTION ANALYSIS (4-ACTION)|ការវិភាគផ្នែករោងចក្រ (៤ សកម្មភាព)|工厂工段分析（4 动作）|PHÂN TÍCH KHU VỰC (4 HÀNH ĐỘNG)|FACTORY SECTION ANALYSIS (4-ACTION)|ANALISIS BAHAGIAN KILANG (4 TINDAKAN)
FOB / pc|FOB / ឯកតា|FOB / 件|FOB / sp|FOB / pc|FOB / helai
FOB per piece built up from fabric, trims, wash, print and CM. CM = the style's SMV × the effective cost per minute of the line that sews it (see CPM).|FOB ក្នុងមួយឯកតា គណនាពីក្រណាត់ គ្រឿងបន្សំ ការលាង ការបោះពុម្ព និង CM។ CM = SMV នៃម៉ូដ × ថ្លៃជាក់ស្តែងក្នុងមួយនាទីនៃខ្សែដែលដេរ (មើល CPM)។|单件 FOB 由面料、辅料、洗水、印花和 CM 构成。CM = 款式 SMV × 缝制产线的实际每分钟成本（见 CPM）。
Fabric|ក្រណាត់|面料|Vải|Tela|Fabrik
Fabric Composition|សមាសធាតុក្រណាត់|面料成分|Thành phần vải|Komposisyon ng Tela|Komposisi Fabrik
Fabric Type|ប្រភេទក្រណាត់|面料类型|Loại vải|Uri ng Tela|Jenis Fabrik
Fabric Weight|ទម្ងន់ក្រណាត់|面料克重|Định lượng vải|Bigat ng Tela|Berat Fabrik
Fabrics|ក្រណាត់|面料|Vải|Mga Tela|Fabrik
Face|មុខ|面部|Khuôn mặt|Mukha|Wajah
Face not visible|មើលមិនឃើញមុខ|看不到面部|Không thấy mặt|Hindi kita ang mukha|Wajah tidak kelihatan
Face, emotion, attention and fatigue on this video, in your browser|មុខ អារម្មណ៍ ការយកចិត្តទុកដាក់ និងភាពនឿយហត់លើវីដេអូនេះ ក្នុងកម្មវិធីរុករក|在浏览器中分析此视频的面部、情绪、专注与疲劳|Khuôn mặt, cảm xúc, sự chú ý và mệt mỏi trên video này, ngay trong trình duyệt|Mukha, emosyon, atensyon at pagod sa video na ito, sa browser|Wajah, emosi, perhatian dan keletihan pada video ini, dalam pelayar
Facial expression analysis, worker attention & emotion tracking|ការវិភាគទឹកមុខ ការយកចិត្តទុកដាក់ និងអារម្មណ៍កម្មករ|面部表情分析、员工专注与情绪追踪|Phân tích nét mặt, theo dõi chú ý & cảm xúc công nhân|Facial expression, atensyon at emosyon ng manggagawa|Analisis ekspresi wajah, perhatian & emosi pekerja
Factory Style|ម៉ូដរោងចក្រ|工厂款号|Mã nhà máy|Factory Style|Gaya Kilang
Factory Style No.|លេខម៉ូដរោងចក្រ|工厂款号|Mã hàng nhà máy|Factory Style No.|No. Gaya Kilang
Factory effective CPM|CPM ជាក់ស្តែងរោងចក្រ|工厂实际 CPM|CPM thực tế nhà máy|Factory effective CPM|CPM berkesan kilang
Factory efficiency|ប្រសិទ្ធភាពរោងចក្រ|工厂效率|Hiệu suất nhà máy|Kahusayan ng pabrika|Kecekapan kilang
Fast|លឿន|快|Nhanh|Mabilis|Pantas
Fastest|លឿនបំផុត|最快|Nhanh nhất|Pinakamabilis|Terpantas
Fatigue|ភាពនឿយហត់|疲劳|Mệt mỏi|Pagod|Keletihan
Feeling / Emotion|អារម្មណ៍|情绪|Cảm xúc|Damdamin / Emosyon|Perasaan / Emosi
Feeling summary|សង្ខេបអារម្មណ៍|情绪摘要|Tóm tắt cảm xúc|Buod ng damdamin|Ringkasan perasaan
Feeling · Attention · Fatigue|អារម្មណ៍ · ការយកចិត្តទុកដាក់ · ភាពនឿយហត់|情绪 · 专注 · 疲劳|Cảm xúc · Chú ý · Mệt mỏi|Damdamin · Atensyon · Pagod|Perasaan · Perhatian · Keletihan
Field|វាល|字段|Trường|Field|Medan
Filter code, name, department…|ត្រងកូដ ឈ្មោះ ផ្នែក…|筛选代码、名称、部门…|Lọc mã, tên, bộ phận…|I-filter ang code, pangalan…|Tapis kod, nama, jabatan…
Finishing|ការបញ្ចប់|后整|Hoàn thiện|Finishing|Kemasan
Finishing & ironing|បញ្ចប់ និងអ៊ុត|后整与熨烫|Hoàn thiện & ủi|Finishing at plantsa|Kemasan & seterika
Flatlock / Interlock|ហ្វ្លាតឡុក / អ៊ីនធើឡុក|绷缝 / 冚车|Máy viền / Kansai|Flatlock / Interlock|Flatlock / Interlock
Flatlock seam|ថ្នេរហ្វ្លាតឡុក|绷缝线迹|Đường may viền|Flatlock seam|Kelim flatlock
Fleece|ក្រណាត់រោម|摇粒绒|Nỉ|Fleece|Bulu
Floor plan & station arrangement|ប្លង់ជាន់ និងការរៀបចំស្ថានីយ|车间平面与工位布置|Mặt bằng & bố trí trạm|Floor plan at ayos ng istasyon|Pelan lantai & susunan stesen
For the style on each line: machines the balanced line needs (Line Balancing) against machines placed on the line (Machine Layout), and what the store can lend.|សម្រាប់ម៉ូដនៅខ្សែនីមួយៗ៖ ម៉ាស៊ីនដែលខ្សែតុល្យភាពត្រូវការ (តុល្យភាពខ្សែ) ធៀបនឹងម៉ាស៊ីនដែលដាក់លើខ្សែ (ប្លង់ម៉ាស៊ីន) និងអ្វីដែលឃ្លាំងអាចឲ្យខ្ចី។|各产线当前款式：平衡后所需机器（产线平衡）对比已布置机器（机器布局），以及仓库可借出的机器。
Free in store|ទំនេរក្នុងឃ្លាំង|仓库空闲|Rảnh trong kho|Libre sa store|Kosong di stor
French seam|ថ្នេរបារាំង|来去缝|Đường may Pháp|French seam|Kelim Perancis
Freq.|ប្រេកង់|频次|Tần suất|Dalas|Kekerapan
Frequency / Garment|ប្រេកង់ / សម្លៀកបំពាក់|频次 / 件|Tần suất / Sản phẩm|Dalas / Damit|Kekerapan / Pakaian
Front, Back, Sleeve…|មុខ ខ្នង ដៃអាវ…|前片、后片、袖子…|Thân trước, thân sau, tay…|Harap, Likod, Manggas…|Depan, Belakang, Lengan…
● LIVE ANALYSIS|● វិភាគផ្ទាល់|● 实时分析|● PHÂN TÍCH TRỰC TIẾP|● LIVE NA PAGSUSURI|● ANALISIS LANGSUNG
vs Standard|ធៀបស្តង់ដារ|对比标准|so với chuẩn|vs Standard|vs Piawai
B is|B គឺ|B|B|Ang B ay|B
STANDARD|ស្តង់ដារ|标准|CHUẨN|STANDARD|PIAWAI
COMPARE|ប្រៀបធៀប|对比|SO SÁNH|IKUMPARA|BANDING
B slower than standard|B យឺតជាងស្តង់ដារ|B 比标准慢|B chậm hơn chuẩn|Mas mabagal ang B kaysa standard|B lebih perlahan daripada piawai
slower than standard|យឺតជាងស្តង់ដារ|比标准慢|chậm hơn chuẩn|mas mabagal kaysa standard|lebih perlahan daripada piawai
faster than standard|លឿនជាងស្តង់ដារ|比标准快|nhanh hơn chuẩn|mas mabilis kaysa standard|lebih pantas daripada piawai
biggest gap:|គម្លាតធំបំផុត៖|最大差距：|chênh lệch lớn nhất:|pinakamalaking agwat:|jurang terbesar:
All videos of this process|វីដេអូទាំងអស់នៃដំណើរការនេះ|此工序全部视频|Tất cả video của quy trình này|Lahat ng video ng prosesong ito|Semua video proses ini
Click a chart row to jump that video; click a timeline box to jump both.|ចុចជួរតារាង ដើម្បីលោតវីដេអូនោះ; ចុចប្រអប់បន្ទាត់ពេល ដើម្បីលោតទាំងពីរ។|点击图表行跳转该视频；点击时间轴方块同时跳转两个视频。|Bấm một dòng biểu đồ để tua video đó; bấm ô dòng thời gian để tua cả hai.|I-click ang row ng chart para tumalon ang video na iyon; i-click ang kahon ng timeline para sa dalawa.|Klik baris carta untuk lompat video itu; klik kotak garis masa untuk lompat kedua-duanya.
Full element-by-element chart with symbols is beside the video.|តារាងលម្អិតតាមធាតុនីមួយៗ ជាមួយនិមិត្តសញ្ញា នៅក្បែរវីដេអូ។|视频旁边有带符号的完整动作要素图表。|Biểu đồ chi tiết từng động tác kèm ký hiệu nằm bên cạnh video.|Nasa tabi ng video ang buong chart ng bawat elemento na may mga simbolo.|Carta penuh setiap elemen dengan simbol ada di sebelah video.
Full element-by-element chart with symbols is under the video.|តារាងលម្អិតតាមធាតុនីមួយៗ ជាមួយនិមិត្តសញ្ញា នៅក្រោមវីដេអូ។|视频下方有带符号的完整动作要素图表。|Biểu đồ chi tiết từng động tác kèm ký hiệu nằm dưới video.|Nasa ilalim ng video ang buong chart.|Carta penuh setiap elemen ada di bawah video.
GSD Code Master|មេកូដ GSD|GSD 代码主表|Danh mục mã GSD|GSD Code Master|Induk Kod GSD
GSD SAM|GSD SAM|GSD SAM|GSD SAM|GSD SAM|GSD SAM
GSD STANDARD & EFFICIENCY|ស្តង់ដារ GSD និងប្រសិទ្ធភាព|GSD 标准与效率|CHUẨN GSD & HIỆU SUẤT|GSD STANDARD AT KAHUSAYAN|PIAWAI GSD & KECEKAPAN
GSD elements build themselves from the hand tracker once the first cycles are measured. Add your own with + Code.|ធាតុ GSD បង្កើតខ្លួនឯងពីកម្មវិធីតាមដានដៃ បន្ទាប់ពីវាស់វដ្តដំបូង។ បន្ថែមផ្ទាល់ខ្លួនដោយ + កូដ។|测得首批周期后，GSD 要素会由手部追踪自动生成。可用 + 代码 自行添加。
Gap|គម្លាត|缺口|Chênh lệch|Gap|Jurang
Garment|សម្លៀកបំពាក់|成衣|Sản phẩm|Damit|Pakaian
Garment Analysis|ការវិភាគសម្លៀកបំពាក់|成衣分析|Phân tích sản phẩm|Pagsusuri ng Damit|Analisis Pakaian
Garment Parts|ផ្នែកសម្លៀកបំពាក់|成衣部位|Chi tiết sản phẩm|Mga Bahagi ng Damit|Bahagian Pakaian
Garment Type|ប្រភេទសម្លៀកបំពាក់|成衣类型|Loại sản phẩm|Uri ng Damit|Jenis Pakaian
Garment Types|ប្រភេទសម្លៀកបំពាក់|成衣类型|Loại sản phẩm|Mga Uri ng Damit|Jenis Pakaian
Garment anatomy & components (Front Piece, Back Piece, Collar, Sleeve, etc.)|រចនាសម្ព័ន្ធ និងផ្នែកសម្លៀកបំពាក់ (មុខ ខ្នង កអាវ ដៃអាវ ។ល។)|成衣结构与部件（前片、后片、领、袖等）|Cấu trúc & chi tiết sản phẩm (thân trước, thân sau, cổ, tay…)|Mga bahagi ng damit (harap, likod, kuwelyo, manggas…)|Anatomi & komponen pakaian (depan, belakang, kolar, lengan…)
Garment details|ព័ត៌មានសម្លៀកបំពាក់|成衣详情|Chi tiết sản phẩm|Detalye ng damit|Butiran pakaian
Get / Pick|យក / ចាប់|取 / 拿|Lấy / Nhặt|Kunin|Ambil
Grade|ថ្នាក់|等级|Cấp|Grado|Gred
Grade A|ថ្នាក់ A|A 级|Cấp A|Grade A|Gred A
Hand AI|ដៃ AI|手部 AI|AI Tay|Hand AI|AI Tangan
Hand tracking|តាមដានដៃ|手部追踪|Theo dõi tay|Hand tracking|Penjejakan tangan
Hand tracking + object detection on this video, in your browser|តាមដានដៃ + រកវត្ថុលើវីដេអូនេះ ក្នុងកម្មវិធីរុករក|在浏览器中对此视频进行手部追踪与物体检测|Theo dõi tay + nhận diện vật thể trên video này, ngay trong trình duyệt|Hand tracking + object detection sa video na ito, sa browser|Penjejakan tangan + pengesanan objek pada video ini, dalam pelayar
Hand tracking active (|តាមដានដៃកំពុងដំណើរការ (|手部追踪已启用（|Đang theo dõi tay (|Aktibo ang hand tracking (|Penjejakan tangan aktif (
Headcount|ចំនួនបុគ្គលិក|人数|Nhân số|Bilang ng tao|Bilangan pekerja
Heads|នាក់|人|Người|Tao|Orang
Heat Press|ម៉ាស៊ីនសង្កត់កម្តៅ|烫画机|Máy ép nhiệt|Heat Press|Tekan Haba
Hemming|ការដេរជាយ|卷边|May lai|Pag-hem|Kelim
Hold|កាន់|握持|Giữ|Hawak|Pegang
Hoodie / Sweatshirt|អាវមានមួក / អាវរងា|连帽衫 / 卫衣|Áo hoodie / nỉ|Hoodie / Sweatshirt|Hoodie / Baju Panas
Hours|ម៉ោង|小时|Giờ|Oras|Jam
How new operation codes are numbered|របៀបដាក់លេខកូដប្រតិបត្តិការថ្មី|新工序代码的编号规则|Cách đánh số mã công đoạn mới|Paano binibilang ang bagong code|Cara kod operasi baharu dinomborkan
IE / CE office|ការិយាល័យ IE / CE|IE / CE 办公室|Văn phòng IE / CE|Opisina ng IE / CE|Pejabat IE / CE
IE Master Catalog|កាតាឡុកមេ IE|IE 主目录|Danh mục gốc IE|IE Master Catalog|Katalog Induk IE
IE Master Settings|ការកំណត់មេ IE|IE 主设置|Cài đặt gốc IE|IE Master Settings|Tetapan Induk IE
IE Mobile videos are not linked to an operation yet, so they are not shown here. Link them to an operation in|វីដេអូ IE Mobile មិនទាន់ភ្ជាប់ប្រតិបត្តិការ ដូច្នេះមិនបង្ហាញនៅទីនេះ។ ភ្ជាប់វានៅក្នុង|IE Mobile 视频尚未关联工序，因此不在此显示。请在以下位置关联：|Video IE Mobile chưa liên kết công đoạn nên không hiện ở đây. Liên kết trong
Idle / Delay|ទំនេរ / ពន្យារ|空闲 / 延迟|Rảnh / Trễ|Idle / Antala|Melahu / Lewat
Import|នាំចូល|导入|Nhập|I-import|Import
In development|កំពុងអភិវឌ្ឍ|开发中|Đang phát triển|Dine-develop|Dalam pembangunan
In store|ក្នុងឃ្លាំង|在仓库|Trong kho|Nasa store|Dalam stor
Inactive|អសកម្ម|停用|Ngừng|Hindi aktibo|Tidak aktif
Indirect|ប្រយោល|间接|Gián tiếp|Di-direkta|Tidak langsung
Inline QC|QC ក្នុងខ្សែ|线上 QC|QC trên chuyền|Inline QC|QC sebaris
Inner|ខាងក្នុង|内侧|Trong|Loob|Dalam
Inner station|ស្ថានីយខាងក្នុង|内侧工位|Trạm trong|Panloob na istasyon|Stesen dalam
Inspect|ពិនិត្យ|检查|Kiểm|Inspeksyon|Periksa
Investigate|ស៊ើបអង្កេត|调查|Điều tra|Imbestigahan|Siasat
Item|ធាតុ|项目|Mục|Item|Item
JPEG, PNG or WebP. Stays in your browser — nothing is uploaded.|JPEG, PNG ឬ WebP។ នៅក្នុងកម្មវិធីរុករករបស់អ្នក — គ្មានអ្វីត្រូវបានផ្ទុកឡើងទេ។|JPEG、PNG 或 WebP。仅在浏览器中处理，不会上传。|JPEG, PNG hoặc WebP. Chỉ ở trong trình duyệt — không tải lên.|JPEG, PNG o WebP. Nasa browser lang — walang ina-upload.|JPEG, PNG atau WebP. Kekal dalam pelayar — tiada muat naik.
Jacket|អាវក្រៅ|夹克|Áo khoác|Jacket|Jaket
Jacket / Outerwear|អាវក្រៅ|夹克 / 外套|Áo khoác|Jacket / Outerwear|Jaket / Pakaian luar
Joined|ចូលធ្វើការ|入职|Vào làm|Pumasok|Menyertai
Joining|ការតភ្ជាប់|合缝|May ráp|Pagdugtong|Cantuman
Keep|រក្សាទុក|保留|Giữ|Panatilihin|Simpan
Knit|ក្រណាត់ត្បាញ (Knit)|针织|Dệt kim|Knit|Kait
Knit and woven base fabrics|ក្រណាត់ Knit និង Woven មូលដ្ឋាន|针织与梭织基础面料|Vải dệt kim và dệt thoi|Knit at woven na tela|Fabrik asas kait dan tenun
L/H DESCRIPTION|ការពិពណ៌នាដៃឆ្វេង|左手描述|MÔ TẢ TAY TRÁI|PAGLALARAWAN NG KALIWA|KETERANGAN TANGAN KIRI
L/H utilisation|ការប្រើដៃឆ្វេង|左手利用率|Sử dụng tay trái|Gamit ng kaliwang kamay|Penggunaan tangan kiri
Lace|ក្រណាត់ឡាស|蕾丝|Ren|Lace|Renda
Last service|សេវាចុងក្រោយ|上次保养|Bảo trì gần nhất|Huling serbisyo|Servis terakhir
Last video|វីដេអូចុងក្រោយ|最新视频|Video gần nhất|Huling video|Video terakhir
Late (after 07:30)|យឺត (ក្រោយ 07:30)|迟到（07:30 后）|Đi trễ (sau 07:30)|Huli (lampas 07:30)|Lewat (selepas 07:30)
Learning Curve|ខ្សែកោងការរៀន|学习曲线|Đường cong học tập|Learning Curve|Lengkung Pembelajaran
Left|ឆ្វេង|左|Trái|Kaliwa|Kiri
Legs|ជើង|腿部|Chân|Binti|Kaki
Library|បណ្ណាល័យ|库|Thư viện|Library|Pustaka
Line / station|ខ្សែ / ស្ថានីយ|产线 / 工位|Chuyền / trạm|Linya / istasyon|Talian / stesen
Line Balancing|តុល្យភាពខ្សែផលិតកម្ម|产线平衡|Cân bằng chuyền|Line Balancing|Pengimbangan Talian
Line Plan|ផែនការខ្សែផលិតកម្ម|产线计划|Kế hoạch chuyền|Line Plan|Pelan Talian
Line Plan — Mechanic changeover|ផែនការខ្សែ — ការប្តូរម៉ូដរបស់ជាង|产线计划 — 机修换款|Kế hoạch chuyền — Thợ máy chuyển đổi|Line Plan — Changeover ng mekaniko|Pelan Talian — Pertukaran mekanik
Line added (demo)|បានបន្ថែមខ្សែ (សាកល្បង)|已添加产线（演示）|Đã thêm chuyền (demo)|Naidagdag ang linya (demo)|Talian ditambah (demo)
Line assignment confirmed (demo)|បានបញ្ជាក់ការចាត់ខ្សែ (សាកល្បង)|产线分配已确认（演示）|Đã xác nhận phân chuyền (demo)|Kumpirmado ang assignment (demo)|Penetapan talian disahkan (demo)
Line cost per month ÷ minutes available = CPM at 100%. Divided by the line's real efficiency it is the effective CPM — what each SMV minute really costs (used by Style Costing).|ចំណាយខ្សែក្នុងមួយខែ ÷ នាទីដែលមាន = CPM នៅ 100%។ ចែកនឹងប្រសិទ្ធភាពពិតនៃខ្សែ គឺ CPM ជាក់ស្តែង — ថ្លៃពិតនៃនាទី SMV នីមួយៗ (ប្រើក្នុងការគណនាតម្លៃម៉ូដ)។|产线月成本 ÷ 可用分钟 = 100% 时的 CPM。再除以产线实际效率，即实际 CPM — 每个 SMV 分钟的真实成本（用于款式成本核算）。
Line output & productivity|ទិន្នផល និងផលិតភាពខ្សែ|产线产出与生产率|Sản lượng & năng suất chuyền|Output at produktibidad ng linya|Keluaran & produktiviti talian
Line overhead|ចំណាយទូទៅខ្សែ|产线间接费用|Chi phí chung chuyền|Overhead ng linya|Overhed talian
Lines|ខ្សែ|产线|Chuyền|Mga Linya|Talian
Lines today|ខ្សែថ្ងៃនេះ|今日产线|Chuyền hôm nay|Mga linya ngayon|Talian hari ini
Live AI|AI ផ្ទាល់|实时 AI|AI trực tiếp|Live AI|AI langsung
Live camera|កាមេរ៉ាផ្ទាល់|实时摄像头|Camera trực tiếp|Live camera|Kamera langsung
Live feeling, attention and fatigue from the face — emotion from 52 facial muscle signals, eyes on the work or away, eye closure and yawns — measured by MediaPipe Face Landmarker on this screen.|អារម្មណ៍ ការយកចិត្តទុកដាក់ និងភាពនឿយហត់ផ្ទាល់ពីមុខ — អារម្មណ៍ពីសញ្ញាសាច់ដុំមុខ ៥២ ភ្នែកនៅលើការងារ ឬងាកចេញ ការបិទភ្នែក និងការស្ងាប — វាស់ដោយ MediaPipe Face Landmarker លើអេក្រង់នេះ។|实时面部情绪、专注与疲劳 — 依据 52 个面部肌肉信号判断情绪、视线是否在工作上、闭眼与打哈欠 — 由本屏幕上的 MediaPipe Face Landmarker 测量。
Live posture of every worker in view — standing, sitting, bending, reaching, walking — with time in each posture and a RULA-style ergonomic risk score, measured by MediaPipe Pose on this screen.|ឥរិយាបថផ្ទាល់របស់កម្មករគ្រប់រូបក្នុងរូបភាព — ឈរ អង្គុយ ពត់ខ្លួន លូកដៃ ដើរ — ជាមួយពេលវេលាក្នុងឥរិយាបថនីមួយៗ និងពិន្ទុហានិភ័យបែប RULA វាស់ដោយ MediaPipe Pose លើអេក្រង់នេះ។|画面中每位员工的实时姿势 — 站、坐、弯腰、伸手、行走 — 以及各姿势时长和 RULA 式人体工学风险分，由本屏幕上的 MediaPipe Pose 测量。
Live station study|ការសិក្សាស្ថានីយផ្ទាល់|实时工位研究|Nghiên cứu trạm trực tiếp|Live station study|Kajian stesen langsung
Load SMV|SMV ផ្ទុក|负荷 SMV|SMV tải|Load SMV|SMV beban
Loading engine…|កំពុងផ្ទុកម៉ាស៊ីនវិភាគ…|引擎加载中…|Đang tải engine…|Naglo-load ang engine…|Memuatkan enjin…
Loading the AI stage…|កំពុងផ្ទុកផ្ទាំង AI…|AI 工作台加载中…|Đang tải khu AI…|Naglo-load ang AI stage…|Memuatkan pentas AI…
Location|ទីតាំង|位置|Vị trí|Lokasyon|Lokasi
Looking for a face… (workers looking down at the work often hide it)|កំពុងរកមុខ… (កម្មករដែលមើលចុះក្រោមលើការងារ ច្រើនតែលាក់មុខ)|正在寻找面部…（低头工作的员工面部常被遮挡）|Đang tìm khuôn mặt… (công nhân cúi xuống làm thường che mặt)|Naghahanap ng mukha…|Mencari wajah…
Looking for people…|កំពុងរកមនុស្ស…|正在寻找人员…|Đang tìm người…|Naghahanap ng tao…|Mencari orang…
Lower arm|កំភួនដៃ|前臂|Cẳng tay|Ibabang braso|Lengan bawah
MOTION & IE STUDY|ចលនា និងការសិក្សា IE|动作与 IE 研究|CHUYỂN ĐỘNG & NGHIÊN CỨU IE|GALAW AT IE STUDY|GERAKAN & KAJIAN IE
Machine|ម៉ាស៊ីន|机器|Máy|Makina|Mesin
Machine & line stoppage logs|កំណត់ត្រាការឈប់ម៉ាស៊ីន និងខ្សែ|机器与产线停机记录|Nhật ký dừng máy & chuyền|Talaan ng paghinto|Log henti mesin & talian
Machine Allocation|ការបែងចែកម៉ាស៊ីន|机器分配|Phân bổ máy|Paglalaan ng Makina|Peruntukan Mesin
Machine Code|កូដម៉ាស៊ីន|机器编号|Mã máy|Code ng Makina|Kod Mesin
Machine Inventory|បញ្ជីម៉ាស៊ីន|机器库存|Kiểm kê máy|Imbentaryo ng Makina|Inventori Mesin
Machine Layout|ប្លង់ម៉ាស៊ីន|机器布局|Bố trí máy|Layout ng Makina|Susun Atur Mesin
Machine Layout Explorer|កម្មវិធីរុករកប្លង់ម៉ាស៊ីន|机器布局浏览|Trình xem bố trí máy|Machine Layout Explorer|Peneroka Susun Atur Mesin
Machine Name|ឈ្មោះម៉ាស៊ីន|机器名称|Tên máy|Pangalan ng Makina|Nama Mesin
Machine Requirement|តម្រូវការម៉ាស៊ីន|机器需求|Nhu cầu máy|Pangangailangan sa Makina|Keperluan Mesin
Machine Type|ប្រភេទម៉ាស៊ីន|机器类型|Loại máy|Uri ng Makina|Jenis Mesin
Machine breakdown|ម៉ាស៊ីនខូច|机器故障|Hỏng máy|Sira ang makina|Kerosakan mesin
Machine control|ការបញ្ជាម៉ាស៊ីន|机器控制|Điều khiển máy|Kontrol ng makina|Kawalan mesin
Machine moves|ការផ្លាស់ម៉ាស៊ីន|机器调动|Di chuyển máy|Paglipat ng makina|Pergerakan mesin
Machine store|ឃ្លាំងម៉ាស៊ីន|机器仓库|Kho máy|Store ng makina|Stor mesin
Machine time|ពេលម៉ាស៊ីន|机器时间|Thời gian máy|Oras ng makina|Masa mesin
Machine type|ប្រភេទម៉ាស៊ីន|机器类型|Loại máy|Uri ng makina|Jenis mesin
Machine types with their ISO stitch class|ប្រភេទម៉ាស៊ីន និងថ្នាក់ថ្នេរ ISO|机器类型及其 ISO 线迹等级|Loại máy và cấp mũi ISO|Mga uri ng makina at ISO stitch class|Jenis mesin dengan kelas jahitan ISO
Machine updated (demo)|បានធ្វើបច្ចុប្បន្នភាពម៉ាស៊ីន (សាកល្បង)|机器已更新（演示）|Đã cập nhật máy (demo)|Na-update ang makina (demo)|Mesin dikemas kini (demo)
Machines|ម៉ាស៊ីន|机器|Máy|Mga Makina|Mesin
Machines needed|ម៉ាស៊ីនត្រូវការ|所需机器|Máy cần|Kailangang makina|Mesin diperlukan
Machines on lines|ម៉ាស៊ីននៅលើខ្សែ|产线上的机器|Máy trên chuyền|Makina sa linya|Mesin di talian
Machines the next style needs for a balanced line (one station per ~0.16 SMV), against active machines free in the store. The gap is what to move, rent or buy before the line changes over.|ម៉ាស៊ីនដែលម៉ូដបន្ទាប់ត្រូវការសម្រាប់ខ្សែតុល្យភាព (ស្ថានីយមួយក្នុង ~0.16 SMV) ធៀបនឹងម៉ាស៊ីនទំនេរក្នុងឃ្លាំង។ គម្លាតគឺអ្វីដែលត្រូវផ្លាស់ ជួល ឬទិញ មុនខ្សែប្តូរម៉ូដ។|下一款式平衡产线所需机器（约每 0.16 SMV 一个工位）对比仓库空闲机器。缺口即换款前需调拨、租赁或购买的机器。
Maintenance|ថែទាំ|维修|Bảo trì|Maintenance|Penyelenggaraan
Maintenance (mechanics)|ថែទាំ (ជាង)|维修（机修）|Bảo trì (thợ máy)|Maintenance (mekaniko)|Penyelenggaraan (mekanik)
Maintenance bay|កន្លែងថែទាំ|维修区|Khu bảo trì|Maintenance bay|Ruang penyelenggaraan
Manage Machine Types|គ្រប់គ្រងប្រភេទម៉ាស៊ីន|管理机器类型|Quản lý loại máy|Pamahalaan ang Uri ng Makina|Urus Jenis Mesin
Manage the complete manufacturing taxonomy.|គ្រប់គ្រងចំណាត់ថ្នាក់ផលិតកម្មទាំងមូល។|管理完整的生产分类体系。|Quản lý toàn bộ danh mục sản xuất.|Pamahalaan ang buong taxonomy.|Urus taksonomi pembuatan lengkap.
Manual / Table|ដោយដៃ / តុ|手工 / 台面|Thủ công / Bàn|Manual / Mesa|Manual / Meja
Margin|ប្រាក់ចំណេញ|利润率|Biên lợi nhuận|Margin|Margin
Measurement saved — previous study archived (demo)|បានរក្សាទុកការវាស់ — ការសិក្សាមុនបានរក្សាទុកក្នុងបណ្ណសារ (សាកល្បង)|测量已保存 — 旧研究已归档（演示）|Đã lưu số đo — nghiên cứu cũ đã lưu trữ (demo)|Na-save — na-archive ang dati (demo)|Ukuran disimpan — kajian lama diarkib (demo)
Measuring… the cycle time appears once the operator has done one or two pieces (about 10–20 s).|កំពុងវាស់… ពេលវដ្តនឹងបង្ហាញបន្ទាប់ពីកម្មករធ្វើបានមួយ ឬពីរឯកតា (ប្រហែល 10–20 វិនាទី)។|测量中… 员工完成一两件后（约 10–20 秒）显示周期时间。|Đang đo… thời gian chu kỳ hiện khi công nhân làm xong 1–2 sản phẩm (khoảng 10–20 giây).|Sinusukat… lalabas ang cycle time pagkatapos ng 1–2 piraso.|Mengukur… masa kitaran muncul selepas 1–2 helai.
Mechanic|ជាងម៉ាស៊ីន|机修|Thợ máy|Mekaniko|Mekanik
Mechanic hours|ម៉ោងជាង|机修工时|Giờ thợ máy|Oras ng mekaniko|Jam mekanik
Median|មធ្យមភាគកណ្តាល|中位数|Trung vị|Median|Median
Medium|មធ្យម|中等|Trung bình|Katamtaman|Sederhana
Mesh|ក្រណាត់សំណាញ់|网布|Lưới|Mesh|Jaring
Method Description|ការពិពណ៌នាវិធីសាស្ត្រ|方法描述|Mô tả phương pháp|Paglalarawan ng Paraan|Keterangan Kaedah
Min|នាទី|分|Phút|Min|Min
Minutes|នាទី|分钟|Phút|Minuto|Minit
Minutes (|នាទី (|分钟（|Phút (|Minuto (|Minit (
Minutes lost|នាទីបាត់បង់|损失分钟|Phút mất|Nawalang minuto|Minit hilang
Mirror|កញ្ចក់|镜像|Lật gương|Mirror|Cermin
Mix|លាយ|组合|Cơ cấu|Halo|Campuran
Monitor station occupancy and operator scan history.|តាមដានការកាន់កាប់ស្ថានីយ និងប្រវត្តិស្កេនរបស់កម្មករ។|监控工位占用及员工扫码记录。|Theo dõi tình trạng trạm và lịch sử quét của công nhân.|Bantayan ang istasyon at scan history.|Pantau penghunian stesen dan sejarah imbasan.
Monthly cost|ចំណាយប្រចាំខែ|月成本|Chi phí tháng|Buwanang gastos|Kos bulanan
Monthly cost (USD)|ចំណាយប្រចាំខែ (USD)|月成本（美元）|Chi phí tháng (USD)|Buwanang gastos (USD)|Kos bulanan (USD)
Motion video capture & review|ការថត និងពិនិត្យវីដេអូចលនា|动作视频采集与审核|Quay & xem lại video chuyển động|Pagkuha at review ng video|Rakaman & semakan video gerakan
Move panel to presser foot|ផ្លាស់បន្ទះទៅជើងសង្កត់|把裁片移到压脚|Đưa chi tiết tới chân vịt|Ilipat ang panel sa presser foot|Gerak panel ke kaki penekan
Moves|ការផ្លាស់|调动|Di chuyển|Paglipat|Pergerakan
Multi-skilled (3+)|ជំនាញច្រើន (3+)|多技能（3+）|Đa kỹ năng (3+)|Multi-skilled (3+)|Pelbagai kemahiran (3+)
Name|ឈ្មោះ|名称|Tên|Pangalan|Nama
Need|ត្រូវការ|需求|Cần|Kailangan|Perlu
Needed|ត្រូវការ|所需|Cần|Kailangan|Diperlukan
Needle break|ម្ជុលបាក់|断针|Gãy kim|Sirang karayom|Jarum patah
Needle zone|តំបន់ម្ជុល|针区|Vùng kim|Needle zone|Zon jarum
Needle zone (drawn)|តំបន់ម្ជុល (គូរ)|针区（手绘）|Vùng kim (vẽ)|Needle zone (iginuhit)|Zon jarum (dilukis)
New operators|កម្មករថ្មី|新员工|Công nhân mới|Bagong operator|Operator baharu
New operators' daily efficiency since they joined, against the factory's standard curve (60% by day 8, 80% by day 22). Click a name to show or hide it.|ប្រសិទ្ធភាពប្រចាំថ្ងៃរបស់កម្មករថ្មីតាំងពីចូលធ្វើការ ធៀបនឹងខ្សែកោងស្តង់ដាររោងចក្រ (60% ត្រឹមថ្ងៃទី ៨, 80% ត្រឹមថ្ងៃទី ២២)។ ចុចឈ្មោះដើម្បីបង្ហាញ ឬលាក់។|新员工入职以来的每日效率，对比工厂标准曲线（第 8 天 60%，第 22 天 80%）。点击姓名可显示或隐藏。
New type name|ឈ្មោះប្រភេទថ្មី|新类型名称|Tên loại mới|Bagong pangalan ng uri|Nama jenis baharu
New worker progression tracking|តាមដានការរីកចម្រើនរបស់កម្មករថ្មី|新员工成长追踪|Theo dõi tiến bộ công nhân mới|Pagsubaybay sa bagong manggagawa|Penjejakan kemajuan pekerja baharu
Next changeover|ការប្តូរម៉ូដបន្ទាប់|下次换款|Lần chuyển đổi tới|Susunod na changeover|Pertukaran seterusnya
Next style|ម៉ូដបន្ទាប់|下一款式|Mã hàng tiếp theo|Susunod na style|Gaya seterusnya
No benchmark video yet. Click a dot in the scatter plot, then|មិនទាន់មានវីដេអូគំរូ។ ចុចចំណុចក្នុងក្រាហ្វ រួច|尚无标杆视频。点击散点图中的点，然后|Chưa có video chuẩn. Nhấn một điểm trên biểu đồ, rồi|Wala pang benchmark video. I-click ang tuldok, saka|Belum ada video penanda aras. Klik titik, kemudian
No face found.|រកមិនឃើញមុខ។|未找到面部。|Không tìm thấy khuôn mặt.|Walang nakitang mukha.|Tiada wajah ditemui.
No hands in frame|គ្មានដៃក្នុងរូបភាព|画面中无手部|Không có tay trong khung|Walang kamay sa frame|Tiada tangan dalam bingkai
No operations yet — add them from the Operation Library below.|មិនទាន់មានប្រតិបត្តិការ — បន្ថែមពីបណ្ណាល័យប្រតិបត្តិការខាងក្រោម។|尚无工序 — 请从下方工序库添加。|Chưa có công đoạn — thêm từ Thư viện công đoạn bên dưới.|Wala pang operasyon — magdagdag mula sa library sa ibaba.|Belum ada operasi — tambah dari Pustaka Operasi di bawah.
No person found.|រកមិនឃើញមនុស្ស។|未找到人员。|Không tìm thấy người.|Walang nakitang tao.|Tiada orang ditemui.
No records|គ្មានកំណត់ត្រា|无记录|Không có dữ liệu|Walang record|Tiada rekod
No specific video|គ្មានវីដេអូជាក់លាក់|无指定视频|Không có video cụ thể|Walang tiyak na video|Tiada video khusus
No valid videos selected. Tick rows that have videos.|មិនបានជ្រើសវីដេអូត្រឹមត្រូវ។ ធីកជួរដែលមានវីដេអូ។|未选择有效视频。请勾选有视频的行。|Chưa chọn video hợp lệ. Đánh dấu các hàng có video.|Walang napiling video. Lagyan ng tsek ang may video.|Tiada video sah dipilih. Tandakan baris yang ada video.
No video loaded|មិនទាន់ផ្ទុកវីដេអូ|未加载视频|Chưa tải video|Walang video|Tiada video dimuat
No. of Colorways|ចំនួនពណ៌|配色数|Số phối màu|Bilang ng Colorways|Bil. Warna
None|គ្មាន|无|Không|Wala|Tiada
None. Alerts fire for bending longer than|គ្មាន។ ការជូនដំណឹងចេញ ពេលពត់ខ្លួនលើសពី|无。弯腰超过以下时长时报警：|Không có. Cảnh báo khi cúi người lâu hơn|Wala. May alerto kapag nakayuko nang higit sa|Tiada. Amaran apabila membongkok lebih daripada
None. Alerts fire for eyes closed longer than 0.5 s and yawns.|គ្មាន។ ការជូនដំណឹងចេញ ពេលបិទភ្នែកលើស 0.5 វិនាទី និងពេលស្ងាប។|无。闭眼超过 0.5 秒或打哈欠时报警。|Không có. Cảnh báo khi nhắm mắt quá 0,5 giây và ngáp.|Wala. May alerto sa pikit na higit 0.5 s at hikab.|Tiada. Amaran untuk mata tertutup lebih 0.5 s dan menguap.
Not checked yet: open in AI Motion|មិនទាន់ពិនិត្យ៖ បើកក្នុង ចលនា AI|尚未检查：在 AI 动作中打开|Chưa kiểm: mở trong AI Chuyển động|Hindi pa nasusuri: buksan sa AI Motion|Belum disemak: buka dalam AI Gerakan
Notes|កំណត់ចំណាំ|备注|Ghi chú|Mga Tala|Nota
Notes / Special Conditions|កំណត់ចំណាំ / លក្ខខណ្ឌពិសេស|备注 / 特殊条件|Ghi chú / Điều kiện đặc biệt|Tala / Espesyal na Kondisyon|Nota / Syarat Khas
Now|ឥឡូវ|现在|Bây giờ|Ngayon|Sekarang
OBSERVED TIME (OT)|ពេលសង្កេត (OT)|观测时间 (OT)|THỜI GIAN QUAN SÁT (OT)|OBSERVED TIME (OT)|MASA DIPERHATI (OT)
Object AI|វត្ថុ AI|物体 AI|AI Vật thể|Object AI|AI Objek
Objects seen|វត្ថុដែលឃើញ|识别到的物体|Vật thể thấy|Nakitang bagay|Objek dilihat
Obs #|សង្កេត #|观测 #|Q.sát #|Obs #|Pemerhatian #
Obs. Time|ពេលសង្កេត|观测时间|T.gian q.sát|Obs. Time|Masa Pemerhatian
Obs. Time (min)|ពេលសង្កេត (នាទី)|观测时间（分）|T.gian q.sát (phút)|Obs. Time (min)|Masa Pemerhatian (min)
Observed By|សង្កេតដោយ|观测人|Người quan sát|Inobserbahan ni|Diperhati oleh
Observed Time OT = average cycle (s) ÷ 60|ពេលសង្កេត OT = វដ្តមធ្យម (វិនាទី) ÷ 60|观测时间 OT = 平均周期（秒）÷ 60|Thời gian quan sát OT = chu kỳ TB (giây) ÷ 60|Observed Time OT = average cycle (s) ÷ 60|Masa Diperhati OT = purata kitaran (s) ÷ 60
On line|នៅលើខ្សែ|在线上|Trên chuyền|Nasa linya|Di talian
On or above curve|លើ ឬខ្ពស់ជាងខ្សែកោង|达到或高于曲线|Bằng hoặc trên đường cong|Nasa o lampas sa kurba|Pada atau atas lengkung
On work|កំពុងធ្វើការ|专注工作|Đang làm việc|Nasa trabaho|Sedang bekerja
One-shot emotion, attention and eye state from a face photo.|អារម្មណ៍ ការយកចិត្តទុកដាក់ និងស្ថានភាពភ្នែក ពីរូបថតមុខមួយ។|从一张面部照片一次性判断情绪、专注与眼睛状态。|Cảm xúc, chú ý và trạng thái mắt từ một ảnh khuôn mặt.|Emosyon, atensyon at mata mula sa isang larawan.|Emosi, perhatian dan keadaan mata daripada satu foto wajah.
One-shot posture, fall and RULA-style check from a still photo.|ការពិនិត្យឥរិយាបថ ការដួល និងបែប RULA ពីរូបថតមួយ។|从一张静态照片一次性检查姿势、跌倒与 RULA。|Kiểm tra tư thế, té ngã và RULA từ một ảnh tĩnh.|Postura, pagbagsak at RULA mula sa isang larawan.|Semakan postur, jatuh dan RULA daripada satu foto.
Op Code|កូដប្រតិបត្តិការ|工序代码|Mã công đoạn|Op Code|Kod Operasi
Op Code Format|ទម្រង់កូដប្រតិបត្តិការ|工序代码格式|Định dạng mã công đoạn|Format ng Op Code|Format Kod Operasi
Op versions|កំណែប្រតិបត្តិការ|工序版本|Phiên bản công đoạn|Mga bersyon ng op|Versi operasi
Open Operation Breakdown →|បើកការបំបែកប្រតិបត្តិការ →|打开工序分解 →|Mở Phân tích công đoạn →|Buksan ang Operation Breakdown →|Buka Pecahan Operasi →
Open in AI Motion|បើកក្នុង ចលនា AI|在 AI 动作中打开|Mở trong AI Chuyển động|Buksan sa AI Motion|Buka dalam AI Gerakan
Open →|បើក →|打开 →|Mở →|Buksan →|Buka →
Operation|ប្រតិបត្តិការ|工序|Công đoạn|Operasyon|Operasi
Operation Breakdown|ការបំបែកប្រតិបត្តិការ|工序分解|Phân tích công đoạn|Operation Breakdown|Pecahan Operasi
Operation Name|ឈ្មោះប្រតិបត្តិការ|工序名称|Tên công đoạn|Pangalan ng Operasyon|Nama Operasi
Operation Video|វីដេអូប្រតិបត្តិការ|工序视频|Video công đoạn|Operation Video|Video Operasi
Operation Video · Work Hour Video|វីដេអូប្រតិបត្តិការ · វីដេអូម៉ោងធ្វើការ|工序视频 · 工时视频|Video công đoạn · Video giờ làm|Operation Video · Work Hour Video|Video Operasi · Video Waktu Kerja
Operation breakdown|ការបំបែកប្រតិបត្តិការ|工序分解|Phân tích công đoạn|Operation breakdown|Pecahan operasi
Operation updated (demo)|បានធ្វើបច្ចុប្បន្នភាពប្រតិបត្តិការ (សាកល្បង)|工序已更新（演示）|Đã cập nhật công đoạn (demo)|Na-update ang operasyon (demo)|Operasi dikemas kini (demo)
Operation versions|កំណែប្រតិបត្តិការ|工序版本|Phiên bản công đoạn|Mga bersyon ng operasyon|Versi operasi
Operations|ប្រតិបត្តិការ|工序|Công đoạn|Mga Operasyon|Operasi
Operator|កម្មករ|员工|Công nhân|Operator|Operator
Operators|កម្មករ|员工|Công nhân|Mga Operator|Operator
Ops|ប្រតិបត្តិការ|工序|C.đoạn|Ops|Operasi
Order / PO No.|លេខបញ្ជាទិញ / PO|订单 / PO 号|Số đơn / PO|Order / PO No.|No. Pesanan / PO
Order Quantity|បរិមាណបញ្ជាទិញ|订单数量|Số lượng đơn|Dami ng Order|Kuantiti Pesanan
Order qty|បរិមាណបញ្ជាទិញ|订单数量|SL đơn|Dami ng order|Kuantiti pesanan
Order value at buyer price|តម្លៃបញ្ជាទិញតាមតម្លៃអ្នកទិញ|按买家价格的订单金额|Giá trị đơn theo giá khách|Halaga ng order sa presyo ng buyer|Nilai pesanan pada harga pembeli
Other|ផ្សេងៗ|其他|Khác|Iba pa|Lain-lain
Outer|ខាងក្រៅ|外侧|Ngoài|Labas|Luar
Outer station|ស្ថានីយខាងក្រៅ|外侧工位|Trạm ngoài|Panlabas na istasyon|Stesen luar
Outerwear|អាវក្រៅ|外套|Áo khoác ngoài|Outerwear|Pakaian luar
Output this month ≈|ទិន្នផលខែនេះ ≈|本月产出 ≈|Sản lượng tháng này ≈|Output ngayong buwan ≈|Keluaran bulan ini ≈
Overhead|ចំណាយទូទៅ|间接费用|Chi phí chung|Overhead|Overhed
Overhead / line|ចំណាយទូទៅ / ខ្សែ|间接费用 / 产线|Chi phí chung / chuyền|Overhead / linya|Overhed / talian
Overhead 8%|ចំណាយទូទៅ 8%|间接费用 8%|Chi phí chung 8%|Overhead 8%|Overhed 8%
Overlock|អូវើឡុក|包缝|Vắt sổ|Overlock|Obras
Overlock seam (4-thread)|ថ្នេរអូវើឡុក (៤ ខ្សែ)|包缝线迹（四线）|Đường vắt sổ (4 chỉ)|Overlock seam (4-thread)|Kelim obras (4 benang)
PD Details|ព័ត៌មាន PD|PD 详情|Chi tiết PD|Detalye ng PD|Butiran PD
PIECES / HOUR|ឯកតា / ម៉ោង|件 / 小时|SẢN PHẨM / GIỜ|PIRASO / ORAS|HELAI / JAM
PK compare|ប្រៀបធៀប PK|PK 对比|So sánh PK|PK compare|Banding PK
POSTURE & ACTION|ឥរិយាបថ និងសកម្មភាព|姿势与动作|TƯ THẾ & HÀNH ĐỘNG|POSTURA AT AKSYON|POSTUR & TINDAKAN
PRODUCTION|ផលិតកម្ម|生产|SẢN XUẤT|PRODUKSYON|PENGELUARAN
Packed|បានវេចខ្ចប់|已包装|Đã đóng gói|Naka-pack|Dibungkus
Packed today|វេចខ្ចប់ថ្ងៃនេះ|今日包装|Đóng gói hôm nay|Naka-pack ngayon|Dibungkus hari ini
Packing|វេចខ្ចប់|包装|Đóng gói|Pag-pack|Pembungkusan
Pants / Trousers|ខោជើងវែង|长裤|Quần dài|Pantalon|Seluar panjang
Pareto — minutes by reason|Pareto — នាទីតាមមូលហេតុ|帕累托 — 按原因分钟|Pareto — phút theo nguyên nhân|Pareto — minuto ayon sa dahilan|Pareto — minit mengikut sebab
Part|ផ្នែក|部位|Chi tiết|Bahagi|Bahagian
Part / Garment|ផ្នែក / សម្លៀកបំពាក់|部位 / 成衣|Chi tiết / Sản phẩm|Bahagi / Damit|Bahagian / Pakaian
Parts, Operations, Machines & Specs|ផ្នែក ប្រតិបត្តិការ ម៉ាស៊ីន និងលក្ខណៈ|部位、工序、机器与规格|Chi tiết, Công đoạn, Máy & Thông số|Bahagi, Operasyon, Makina at Specs|Bahagian, Operasi, Mesin & Spesifikasi
Paste rows copied from Excel: code · description · category · TMU (tab or comma separated).|បិទភ្ជាប់ជួរដែលចម្លងពី Excel៖ កូដ · ការពិពណ៌នា · ប្រភេទ · TMU (បំបែកដោយ tab ឬក្បៀស)។|粘贴从 Excel 复制的行：代码 · 描述 · 类别 · TMU（以制表符或逗号分隔）。
Pcs / hour @100% (1 op)|ឯកតា / ម៉ោង @100% (១ នាក់)|件 / 小时 @100%（1 人）|SP / giờ @100% (1 người)|Pcs / oras @100% (1 op)|Helai / jam @100% (1 op)
Pcs lost|ឯកតាបាត់បង់|损失件数|SP mất|Nawalang piraso|Helai hilang
Pcs/h|ឯកតា/ម៉ោង|件/时|SP/giờ|Pcs/h|Helai/j
Peak|កំពូល|峰值|Đỉnh|Peak|Puncak
Pending AI|រង់ចាំ AI|待 AI|Chờ AI|Naghihintay sa AI|Menunggu AI
Pending AI study|រង់ចាំការសិក្សា AI|待 AI 研究|Chờ AI nghiên cứu|Naghihintay sa AI study|Menunggu kajian AI
Per day: Fast = quickest video, Medium = median, Slow = slowest. Click a day to see its videos in the scatter plot.|ក្នុងមួយថ្ងៃ៖ លឿន = វីដេអូលឿនបំផុត មធ្យម = មធ្យមភាគកណ្តាល យឺត = យឺតបំផុត។ ចុចថ្ងៃ ដើម្បីមើលវីដេអូក្នុងក្រាហ្វ។|每天：快 = 最快视频，中 = 中位数，慢 = 最慢。点击某天可在散点图中查看其视频。|Mỗi ngày: Nhanh = video nhanh nhất, Trung bình = trung vị, Chậm = chậm nhất. Bấm một ngày để xem các video của ngày đó trên biểu đồ.|Bawat araw: Mabilis = pinakamabilis na video, Katamtaman = median, Mabagal = pinakamabagal. I-click ang araw para makita ang mga video nito sa scatter plot.|Setiap hari: Pantas = video terpantas, Sederhana = median, Perlahan = paling perlahan. Klik hari untuk melihat videonya dalam plot serakan.
Per face, from this video.|តាមមុខនីមួយៗ ពីវីដេអូនេះ។|按每张面孔，来自此视频。|Theo từng khuôn mặt, từ video này.|Bawat mukha, mula sa video na ito.|Setiap wajah, dari video ini.
Per worker, from this video — time in each posture and ergonomic risk.|តាមកម្មករនីមួយៗ ពីវីដេអូនេះ — ពេលវេលាក្នុងឥរិយាបថនីមួយៗ និងហានិភ័យសរីរាង្គ។|按每位员工，来自此视频 — 各姿势时长与人体工学风险。|Theo từng công nhân, từ video này — thời gian mỗi tư thế và rủi ro công thái học.|Bawat manggagawa — oras sa bawat postura at panganib.|Setiap pekerja — masa setiap postur dan risiko ergonomik.
Per-style cost breakdown|ការបំបែកចំណាយតាមម៉ូដ|各款式成本分解|Phân tích chi phí theo mã|Gastos bawat style|Pecahan kos setiap gaya
Photo preview & inspection results|មើលរូបថត និងលទ្ធផលពិនិត្យ|照片预览与检测结果|Xem ảnh & kết quả kiểm tra|Preview ng larawan at resulta|Pratonton foto & keputusan
Pick|យក|拿取|Lấy|Kunin|Ambil
Pick an image to preview and run the AI here|ជ្រើសរូបភាព ដើម្បីមើល និងដំណើរការ AI នៅទីនេះ|选择一张图片在此预览并运行 AI|Chọn ảnh để xem và chạy AI tại đây|Pumili ng larawan para patakbuhin ang AI|Pilih imej untuk pratonton dan jalankan AI
Pick machine for station|ជ្រើសម៉ាស៊ីនសម្រាប់ស្ថានីយ|为工位选择机器|Chọn máy cho trạm|Pumili ng makina para sa istasyon|Pilih mesin untuk stesen
Pieces|ឯកតា|件数|Sản phẩm|Piraso|Helai
Pieces / Hour|ឯកតា / ម៉ោង|件 / 小时|Sản phẩm / Giờ|Piraso / Oras|Helai / Jam
Pieces / hour|ឯកតា / ម៉ោង|件 / 小时|Sản phẩm / giờ|Piraso / oras|Helai / jam
Pieces / hour = 60 ÷ SMV|ឯកតា / ម៉ោង = 60 ÷ SMV|件 / 小时 = 60 ÷ SMV|Sản phẩm / giờ = 60 ÷ SMV|Piraso / oras = 60 ÷ SMV|Helai / jam = 60 ÷ SMV
Pieces / hour @100%|ឯកតា / ម៉ោង @100%|件 / 小时 @100%|Sản phẩm / giờ @100%|Piraso / oras @100%|Helai / jam @100%
Pieces lost|ឯកតាបាត់បង់|损失件数|Sản phẩm mất|Nawalang piraso|Helai hilang
Pieces/h = 60 ÷ SMV =|ឯកតា/ម៉ោង = 60 ÷ SMV =|件/时 = 60 ÷ SMV =|SP/giờ = 60 ÷ SMV =|Pcs/h = 60 ÷ SMV =|Helai/j = 60 ÷ SMV =
Place|ដាក់|放置|Đặt|Ilagay|Letak
Place / Align|ដាក់ / តម្រឹម|放置 / 对齐|Đặt / Căn chỉnh|Ilagay / Ihanay|Letak / Jajar
Play|ចាក់|播放|Phát|I-play|Main
Play from|ចាក់ពី|从此播放|Phát từ|I-play mula|Main dari
Play the video with Hand tracking on — elements appear here as the hands move.|ចាក់វីដេអូដោយបើកការតាមដានដៃ — ធាតុនឹងបង្ហាញនៅទីនេះ ពេលដៃផ្លាស់ទី។|开启手部追踪播放视频 — 双手移动时动作要素会显示在此。|Phát video khi bật theo dõi tay — các động tác hiện ở đây khi tay di chuyển.|I-play ang video na naka-on ang hand tracking.|Main video dengan penjejakan tangan dihidupkan.
Polo Shirt|អាវប៉ូឡូ|Polo 衫|Áo polo|Polo Shirt|Baju Polo
Pose / Falling|ឥរិយាបថ / ការដួល|姿势 / 跌倒|Tư thế / Té ngã|Postura / Pagbagsak|Postur / Jatuh
Pose / Posture|ឥរិយាបថ|姿势|Tư thế|Postura|Postur
Position / align parts|ដាក់ / តម្រឹមផ្នែក|定位 / 对齐部件|Định vị / căn chi tiết|Ihanay ang mga bahagi|Jajarkan bahagian
Possible fall — body horizontal|អាចដួល — រាងកាយផ្ដេក|可能跌倒 — 身体呈水平|Có thể ngã — cơ thể nằm ngang|Posibleng bagsak — pahiga|Mungkin jatuh — badan mendatar
Posture · RULA|ឥរិយាបថ · RULA|姿势 · RULA|Tư thế · RULA|Postura · RULA|Postur · RULA
Power cut|ដាច់ភ្លើង|停电|Mất điện|Brownout|Bekalan elektrik terputus
Preparation|ការរៀបចំ|准备|Chuẩn bị|Paghahanda|Penyediaan
Present|វត្តមាន|出勤|Có mặt|Naroroon|Hadir
Press ▶ on the video to analyse it live.|ចុច ▶ លើវីដេអូ ដើម្បីវិភាគផ្ទាល់។|点击视频上的 ▶ 进行实时分析。|Nhấn ▶ trên video để phân tích trực tiếp.|Pindutin ang ▶ para suriin nang live.|Tekan ▶ pada video untuk analisis langsung.
Pressing|អ៊ុត|熨烫|Ủi|Pagplantsa|Seterika
Preview|មើលជាមុន|预览|Xem trước|Preview|Pratonton
Print / emb.|បោះពុម្ព / ប៉ាក់|印花 / 绣花|In / thêu|Print / burda|Cetak / sulam
Printing|បោះពុម្ព|印花|In|Pag-print|Percetakan
Process Benchmark Video|វីដេអូគំរូនៃដំណើរការ|工序标杆视频|Video chuẩn của công đoạn|Benchmark Video ng Proseso|Video Penanda Aras Proses
Process Standard Video|វីដេអូស្តង់ដារនៃដំណើរការ|工序标准视频|Video tiêu chuẩn của công đoạn|Standard Video ng Proseso|Video Piawai Proses
Process Videos|វីដេអូដំណើរការ|工序视频|Video công đoạn|Mga Video ng Proseso|Video Proses
Product Development|ការអភិវឌ្ឍផលិតផល|产品开发|Phát triển sản phẩm|Product Development|Pembangunan Produk
Product families|ក្រុមផលិតផល|产品系列|Dòng sản phẩm|Mga pamilya ng produkto|Keluarga produk
Production Operations|ប្រតិបត្តិការផលិតកម្ម|生产工序|Công đoạn sản xuất|Mga Operasyon sa Produksyon|Operasi Pengeluaran
Production line scheduling|ការរៀបចំកាលវិភាគខ្សែផលិតកម្ម|产线排程|Lập lịch chuyền sản xuất|Iskedyul ng linya|Penjadualan talian
Profit|ប្រាក់ចំណេញ|利润|Lợi nhuận|Kita|Untung
Profit 10%|ប្រាក់ចំណេញ 10%|利润 10%|Lợi nhuận 10%|Kita 10%|Untung 10%
Put the next bundle within 30 cm of the left hand.|ដាក់បាច់បន្ទាប់ក្នុងចម្ងាយ 30 សង់ទីម៉ែត្រពីដៃឆ្វេង។|把下一捆裁片放在左手 30 厘米内。|Đặt bó tiếp theo trong vòng 30 cm của tay trái.|Ilagay ang susunod na bundle sa loob ng 30 cm ng kaliwang kamay.|Letak ikatan seterusnya dalam 30 cm dari tangan kiri.
Qty|បរិមាណ|数量|SL|Dami|Kuantiti
Quality (QC / QA)|គុណភាព (QC / QA)|质量（QC / QA）|Chất lượng (QC / QA)|Kalidad (QC / QA)|Kualiti (QC / QA)
Quality Control|ត្រួតពិនិត្យគុណភាព|质量控制|Kiểm soát chất lượng|Quality Control|Kawalan Kualiti
Quality hold|ផ្អាកដោយសារគុណភាព|质量暂停|Dừng do chất lượng|Quality hold|Tahanan kualiti
R/H DESCRIPTION|ការពិពណ៌នាដៃស្តាំ|右手描述|MÔ TẢ TAY PHẢI|PAGLALARAWAN NG KANAN|KETERANGAN TANGAN KANAN
R/H utilisation|ការប្រើដៃស្តាំ|右手利用率|Sử dụng tay phải|Gamit ng kanang kamay|Penggunaan tangan kanan
RULA-style scores are a screening aid from 2-D video, not a full ergonomic assessment.|ពិន្ទុបែប RULA គឺជាជំនួយត្រួតពិនិត្យពីវីដេអូ 2-D មិនមែនជាការវាយតម្លៃសរីរាង្គពេញលេញទេ។|RULA 式评分仅是基于二维视频的筛查辅助，并非完整的人体工学评估。|Điểm kiểu RULA chỉ là hỗ trợ sàng lọc từ video 2-D, không phải đánh giá công thái học đầy đủ.|Ang RULA-style score ay pantulong lang mula sa 2-D video.|Skor gaya RULA hanya bantuan saringan daripada video 2-D.
Rating %|ភាគរយវាយតម្លៃ|评比 %|Hệ số %|Rating %|Penilaian %
Rating / Allowance|វាយតម្លៃ / រំលោះ|评比 / 宽放|Hệ số / Dư|Rating / Allowance|Penilaian / Elaun
Reach to panel / hanger|លូកទៅបន្ទះ / ព្យួរ|伸手取裁片 / 衣架|Với tới chi tiết / móc|Abutin ang panel / hanger|Capai panel / penyangkut
Reached 60%|បានដល់ 60%|已达 60%|Đạt 60%|Umabot sa 60%|Mencapai 60%
Reaching|លូកដៃ|伸手|Với tay|Umaabot|Mencapai
Ready|រួចរាល់|就绪|Sẵn sàng|Handa|Sedia
Real-time Dashboard|ផ្ទាំងគ្រប់គ្រងពេលជាក់ស្តែង|实时仪表板|Bảng điều khiển thời gian thực|Real-time Dashboard|Papan Pemuka Masa Nyata
Real-time hand tracking, 2-handed process chart & IE time study|តាមដានដៃពេលជាក់ស្តែង តារាងដំណើរការដៃពីរ និងការសិក្សាពេលវេលា IE|实时手部追踪、双手工序图与 IE 工时研究|Theo dõi tay thời gian thực, biểu đồ hai tay & nghiên cứu thời gian IE|Real-time hand tracking, 2-hand chart at IE time study|Penjejakan tangan masa nyata, carta dua tangan & kajian masa IE
Reason|មូលហេតុ|原因|Nguyên nhân|Dahilan|Sebab
Recorded|បានថត|录制时间|Đã ghi|Naitala|Dirakam
Records synced from the line scanners (demo)|កំណត់ត្រាបានធ្វើសមកាលកម្មពីម៉ាស៊ីនស្កេនខ្សែ (សាកល្បង)|已从产线扫码器同步记录（演示）|Đã đồng bộ dữ liệu từ máy quét chuyền (demo)|Na-sync mula sa line scanner (demo)|Rekod disegerak dari pengimbas talian (demo)
Release / aside finished part|ដាក់ផ្នែកដែលធ្វើរួចចេញ|放下 / 放置完成件|Bỏ / để bán thành phẩm sang bên|Bitawan / itabi ang tapos|Lepas / ketepikan bahagian siap
Remaining|នៅសល់|剩余|Còn lại|Natitira|Baki
Remove|ដកចេញ|移除|Bỏ|Alisin|Buang
Removed from the demo list|បានដកចេញពីបញ្ជីសាកល្បង|已从演示列表移除|Đã bỏ khỏi danh sách demo|Inalis sa demo list|Dibuang dari senarai demo
Rename line|ប្តូរឈ្មោះខ្សែ|重命名产线|Đổi tên chuyền|Palitan ang pangalan ng linya|Namakan semula talian
Rent / buy|ជួល / ទិញ|租赁 / 购买|Thuê / mua|Upa / bili|Sewa / beli
Rental request for|សំណើជួលសម្រាប់|租赁申请：|Yêu cầu thuê cho|Kahilingan sa pag-upa para sa|Permohonan sewa untuk
Request rental|ស្នើជួល|申请租赁|Yêu cầu thuê|Humiling ng upa|Mohon sewa
Request training|ស្នើបណ្តុះបណ្តាល|申请培训|Yêu cầu đào tạo|Humiling ng training|Mohon latihan
Retry|ព្យាយាមម្តងទៀត|重试|Thử lại|Subukang muli|Cuba lagi
Review & Save Study|ពិនិត្យ និងរក្សាទុកការសិក្សា|审核并保存研究|Xem lại & Lưu nghiên cứu|I-review at I-save|Semak & Simpan Kajian
Right|ស្តាំ|右|Phải|Kanan|Kanan
Right first time|ត្រឹមត្រូវលើកដំបូង|一次合格|Đúng ngay lần đầu|Tama sa unang beses|Betul kali pertama
SMV (result)|SMV (លទ្ធផល)|SMV（结果）|SMV (kết quả)|SMV (resulta)|SMV (keputusan)
SMV / SAM = BT × (1 + Allowance % ÷ 100)|SMV / SAM = BT × (1 + ភាគរយរំលោះ ÷ 100)|SMV / SAM = BT × (1 + 宽放 % ÷ 100)|SMV / SAM = BT × (1 + Dư % ÷ 100)|SMV / SAM = BT × (1 + Allowance % ÷ 100)|SMV / SAM = BT × (1 + Elaun % ÷ 100)
SMV by garment part|SMV តាមផ្នែកសម្លៀកបំពាក់|按成衣部位 SMV|SMV theo chi tiết|SMV ayon sa bahagi|SMV mengikut bahagian
SMV by machine|SMV តាមម៉ាស៊ីន|按机器 SMV|SMV theo máy|SMV ayon sa makina|SMV mengikut mesin
STANDARD TIME|ពេលវេលាស្តង់ដារ|标准工时|THỜI GIAN CHUẨN|STANDARD TIME|MASA PIAWAI
STATION TIME STUDY (SMV / SAM)|ការសិក្សាពេលវេលាស្ថានីយ (SMV / SAM)|工位工时研究（SMV / SAM）|NGHIÊN CỨU THỜI GIAN TRẠM (SMV / SAM)|STATION TIME STUDY (SMV / SAM)|KAJIAN MASA STESEN (SMV / SAM)
Same machine, 7 days|ម៉ាស៊ីនដដែល ៧ ថ្ងៃ|同一机器，7 天|Cùng máy, 7 ngày|Parehong makina, 7 araw|Mesin sama, 7 hari
Sampling|គំរូ|打样|Làm mẫu|Sampling|Pensampelan
Save|រក្សាទុក|保存|Lưu|I-save|Simpan
Save Code|រក្សាទុកកូដ|保存代码|Lưu mã|I-save ang Code|Simpan Kod
Save Item|រក្សាទុកធាតុ|保存项目|Lưu mục|I-save ang Item|Simpan Item
Save Measurement|រក្សាទុកការវាស់|保存测量|Lưu số đo|I-save ang Sukat|Simpan Ukuran
Save Operation|រក្សាទុកប្រតិបត្តិការ|保存工序|Lưu công đoạn|I-save ang Operasyon|Simpan Operasi
Save Study|រក្សាទុកការសិក្សា|保存研究|Lưu nghiên cứu|I-save ang Pag-aaral|Simpan Kajian
Save Style|រក្សាទុកម៉ូដ|保存款式|Lưu mã hàng|I-save ang Style|Simpan Gaya
Saved in the training demo|បានរក្សាទុកក្នុងកម្មវិធីសាកល្បង|已保存在培训演示中|Đã lưu trong demo đào tạo|Na-save sa training demo|Disimpan dalam demo latihan
Saved study|ការសិក្សាដែលបានរក្សាទុក|已保存研究|Nghiên cứu đã lưu|Na-save na pag-aaral|Kajian disimpan
Saved study — press ▶ to analyse live|ការសិក្សាដែលបានរក្សាទុក — ចុច ▶ ដើម្បីវិភាគផ្ទាល់|已保存研究 — 点击 ▶ 实时分析|Nghiên cứu đã lưu — nhấn ▶ để phân tích trực tiếp|Na-save — pindutin ang ▶ para live|Kajian disimpan — tekan ▶ untuk analisis langsung
Saving will create a new measurement record and archive the previous one (if any).|ការរក្សាទុកនឹងបង្កើតកំណត់ត្រាវាស់ថ្មី ហើយរក្សាទុកកំណត់ត្រាមុនក្នុងបណ្ណសារ (បើមាន)។|保存将新建测量记录，并归档之前的记录（如有）。|Lưu sẽ tạo bản ghi đo mới và lưu trữ bản cũ (nếu có).|Gagawa ng bagong record at ia-archive ang dati.|Menyimpan akan mencipta rekod baharu dan mengarkib yang lama.
Screen 2 opens on a second monitor in the factory — not in the training demo|អេក្រង់ទី ២ បើកលើម៉ូនីទ័រទីពីរនៅរោងចក្រ — មិនមែនក្នុងកម្មវិធីសាកល្បងទេ|屏幕 2 在工厂的第二台显示器上打开 — 培训演示中不可用|Màn hình 2 mở trên màn hình phụ tại nhà máy — không có trong demo|Bubukas ang Screen 2 sa ikalawang monitor sa pabrika — wala sa demo|Skrin 2 dibuka pada monitor kedua di kilang — bukan dalam demo
Seam Type|ប្រភេទថ្នេរ|缝型|Loại đường may|Uri ng Tahi|Jenis Kelim
Seam Types|ប្រភេទថ្នេរ|缝型|Loại đường may|Mga Uri ng Tahi|Jenis Kelim
Seam constructions|ការដេរថ្នេរ|缝型结构|Cấu trúc đường may|Konstruksyon ng tahi|Binaan kelim
Search|ស្វែងរក|搜索|Tìm|Hanapin|Cari
Search breakdowns…|ស្វែងរកការបំបែក…|搜索工序分解…|Tìm bảng phân tích…|Hanapin ang breakdown…|Cari pecahan…
Search buyer, style, PO number|ស្វែងរកអ្នកទិញ ម៉ូដ លេខ PO|搜索买家、款式、PO 号|Tìm khách hàng, mã hàng, số PO|Hanapin ang buyer, style, PO|Cari pembeli, gaya, no. PO
Search code or description…|ស្វែងរកកូដ ឬការពិពណ៌នា…|搜索代码或描述…|Tìm mã hoặc mô tả…|Hanapin ang code o paglalarawan…|Cari kod atau keterangan…
Search code, operation, machine...|ស្វែងរកកូដ ប្រតិបត្តិការ ម៉ាស៊ីន...|搜索代码、工序、机器...|Tìm mã, công đoạn, máy...|Hanapin ang code, operasyon, makina...|Cari kod, operasi, mesin...
Search machine code, name, type…|ស្វែងរកកូដម៉ាស៊ីន ឈ្មោះ ប្រភេទ…|搜索机器编号、名称、类型…|Tìm mã máy, tên, loại…|Hanapin ang code, pangalan, uri…|Cari kod mesin, nama, jenis…
Search op code, operation, garment…|ស្វែងរកកូដ ប្រតិបត្តិការ សម្លៀកបំពាក់…|搜索工序代码、工序、成衣…|Tìm mã, công đoạn, sản phẩm…|Hanapin ang op code, operasyon, damit…|Cari kod op, operasi, pakaian…
Search types…|ស្វែងរកប្រភេទ…|搜索类型…|Tìm loại…|Hanapin ang uri…|Cari jenis…
Search video, machine…|ស្វែងរកវីដេអូ ម៉ាស៊ីន…|搜索视频、机器…|Tìm video, máy…|Hanapin ang video, makina…|Cari video, mesin…
Search video…|ស្វែងរកវីដេអូ…|搜索视频…|Tìm video…|Hanapin ang video…|Cari video…
Search…|ស្វែងរក…|搜索…|Tìm…|Hanapin…|Cari…
Seconds|វិនាទី|秒|Giây|Segundo|Saat
Section|ផ្នែក|工段|Khu vực|Seksyon|Bahagian
Seen|បានឃើញ|已见|Đã thấy|Nakita|Dilihat
Select|ជ្រើសរើស|选择|Chọn|Piliin|Pilih
Select a video|ជ្រើសវីដេអូ|选择视频|Chọn video|Pumili ng video|Pilih video
Select a video from the library|ជ្រើសវីដេអូពីបណ្ណាល័យ|从库中选择视频|Chọn video từ thư viện|Pumili ng video sa library|Pilih video dari pustaka
Select a video from the library to run live MediaPipe hand tracking, YOLOX object detection and SMV calculation directly on this screen.|ជ្រើសវីដេអូពីបណ្ណាល័យ ដើម្បីដំណើរការការតាមដានដៃ MediaPipe ការរកវត្ថុ YOLOX និងការគណនា SMV ផ្ទាល់លើអេក្រង់នេះ។|从库中选择视频，即可在本屏幕上实时运行 MediaPipe 手部追踪、YOLOX 物体检测和 SMV 计算。|Chọn video từ thư viện để chạy theo dõi tay MediaPipe, nhận diện YOLOX và tính SMV ngay trên màn hình này.
Select an AI Vision analysis module to study, track and review worker motions in real time.|ជ្រើសម៉ូឌុលវិភាគ AI Vision ដើម្បីសិក្សា តាមដាន និងពិនិត្យចលនាកម្មករ ពេលជាក់ស្តែង។|选择一个 AI 视觉分析模块，实时研究、追踪和审核员工动作。|Chọn một mô-đun AI Vision để nghiên cứu, theo dõi và xem lại thao tác công nhân theo thời gian thực.|Pumili ng AI Vision module para pag-aralan ang galaw ng manggagawa nang real time.|Pilih modul AI Vision untuk mengkaji, menjejak dan menyemak gerakan pekerja secara masa nyata.
Send to Machine Layout →|ផ្ញើទៅប្លង់ម៉ាស៊ីន →|发送到机器布局 →|Gửi sang Bố trí máy →|Ipadala sa Machine Layout →|Hantar ke Susun Atur Mesin →
Seq|លំដាប់|序号|STT|Seq|Turutan
Set as benchmark|កំណត់ជាគំរូល្អបំផុត|设为标杆|Đặt làm chuẩn|Itakda bilang benchmark|Tetapkan sebagai penanda aras
Setting Name|ឈ្មោះការកំណត់|设置名称|Tên cài đặt|Pangalan ng Setting|Nama Tetapan
Sew|ដេរ|缝制|May|Tahi|Jahit
Sewing|ដេរ|缝制|May|Pananahi|Jahitan
Sewing / Machine|ដេរ / ម៉ាស៊ីន|缝制 / 机器|May / Máy|Pananahi / Makina|Jahitan / Mesin
Sewing WIP|ការដេរកំពុងដំណើរការ|缝制在制品|Bán thành phẩm may|Sewing WIP|WIP jahitan
Sewn|បានដេរ|已缝制|Đã may|Natahi|Dijahit
Sewn today|ដេរថ្ងៃនេះ|今日缝制|May hôm nay|Natahi ngayon|Dijahit hari ini
Short|ខ្វះ|短缺|Thiếu|Kulang|Kurang
Shorts|ខោខ្លី|短裤|Quần short|Shorts|Seluar pendek
Showing|បង្ហាញ|显示|Hiển thị|Ipinapakita|Menunjukkan
Single Needle Lockstitch|ម៉ាស៊ីនដេរម្ជុលមួយ|单针平车|Máy 1 kim|Single Needle Lockstitch|Jahitan Kunci Satu Jarum
Single needle lockstitch seam|ថ្នេរម្ជុលមួយ|单针平缝|Đường may 1 kim|Single needle lockstitch seam|Kelim kunci satu jarum
Single-skill|ជំនាញតែមួយ|单技能|Một kỹ năng|Isang kasanayan|Satu kemahiran
Sit : stand|អង្គុយ : ឈរ|坐 : 站|Ngồi : đứng|Upo : tayo|Duduk : berdiri
Sitting|អង្គុយ|坐姿|Ngồi|Nakaupo|Duduk
Size Range|ទំហំ|尺码范围|Dải size|Saklaw ng Size|Julat Saiz
Skill Inventory|បញ្ជីជំនាញ|技能清单|Danh mục kỹ năng|Imbentaryo ng Kasanayan|Inventori Kemahiran
Skill matrix|តារាងជំនាញ|技能矩阵|Ma trận kỹ năng|Skill matrix|Matriks kemahiran
Skills|ជំនាញ|技能|Kỹ năng|Mga Kasanayan|Kemahiran
Skirt|សំពត់|半身裙|Chân váy|Palda|Skirt
Slow|យឺត|慢|Chậm|Mabagal|Perlahan
Specifications / Notes|លក្ខណៈបច្ចេកទេស / កំណត់ចំណាំ|规格 / 备注|Thông số / Ghi chú|Specs / Tala|Spesifikasi / Nota
Specs & Tolerances|លក្ខណៈ និងកម្រិតអនុញ្ញាត|规格与公差|Thông số & Dung sai|Specs at Tolerance|Spesifikasi & Toleransi
Split View|ទិដ្ឋភាពបំបែក|分屏视图|Chia màn hình|Split View|Paparan Pisah
Split at|បំបែកនៅ|在此拆分|Tách tại|Hatiin sa|Pisah pada
Split view: library + stage side by side (shown here)|ទិដ្ឋភាពបំបែក៖ បណ្ណាល័យ + ផ្ទាំង ក្បែរគ្នា (បង្ហាញនៅទីនេះ)|分屏：视频库与工作台并排（如此处所示）|Chia màn hình: thư viện + khu xem cạnh nhau (như ở đây)|Split view: library + stage magkatabi|Paparan pisah: pustaka + pentas bersebelahan
Standard|ស្តង់ដារ|标准|Chuẩn|Standard|Piawai
Standard Motion Breakdown|ការបំបែកចលនាស្តង់ដារ|标准动作分解|Phân tích động tác chuẩn|Standard Motion Breakdown|Pecahan Gerakan Piawai
Operation Library|បណ្ណាល័យប្រតិបត្តិការ|工序库|Thư viện công đoạn|Operation Library|Pustaka Operasi
Standard operation types used by Standard Time and Operation Breakdown|ប្រភេទប្រតិបត្តិការស្តង់ដារ ប្រើដោយពេលវេលាស្តង់ដារ និងការបំបែកប្រតិបត្តិការ|标准工时与工序分解使用的标准工序类型|Loại công đoạn chuẩn dùng cho Thời gian chuẩn và Phân tích công đoạn|Standard na uri ng operasyon|Jenis operasi piawai untuk Masa Piawai dan Pecahan Operasi
Standing|ឈរ|站姿|Đứng|Nakatayo|Berdiri
Start|ចាប់ផ្តើម|开始|Bắt đầu|Simula|Mula
Station|ស្ថានីយ|工位|Trạm|Istasyon|Stesen
Station activity|សកម្មភាពស្ថានីយ|工位活动|Hoạt động trạm|Aktibidad ng istasyon|Aktiviti stesen
Station layout map|ផែនទីប្លង់ស្ថានីយ|工位布局图|Sơ đồ bố trí trạm|Mapa ng istasyon|Peta susun atur stesen
Station list →|បញ្ជីស្ថានីយ →|工位清单 →|Danh sách trạm →|Listahan ng istasyon →|Senarai stesen →
Station load vs takt|បន្ទុកស្ថានីយ ធៀប takt|工位负荷 vs 节拍|Tải trạm so với takt|Load ng istasyon vs takt|Beban stesen vs takt
Station study|ការសិក្សាស្ថានីយ|工位研究|Nghiên cứu trạm|Station study|Kajian stesen
Stations|ស្ថានីយ|工位|Trạm|Mga Istasyon|Stesen
Status|ស្ថានភាព|状态|Trạng thái|Status|Status
Steam Iron|ឆ្នាំងអ៊ុតចំហាយ|蒸汽熨斗|Bàn ủi hơi|Steam Iron|Seterika Wap
Step|ជំហាន|步骤|Bước|Hakbang|Langkah
Step-by-step operation detail|ព័ត៌មានលម្អិតប្រតិបត្តិការតាមជំហាន|分步工序详情|Chi tiết công đoạn từng bước|Detalye ng operasyon|Butiran operasi langkah demi langkah
Step-by-step time interval breakdown from the hand tracker — verify if the detected action matches the actual work.|ការបំបែកចន្លោះពេលតាមជំហាន ពីកម្មវិធីតាមដានដៃ — ផ្ទៀងផ្ទាត់ថាសកម្មភាពដែលរកឃើញ ត្រូវនឹងការងារពិត។|手部追踪生成的分步时间区间分解 — 请核实检测到的动作是否与实际工作一致。|Phân tích khoảng thời gian từng bước từ theo dõi tay — xác minh hành động phát hiện có khớp công việc thực tế.
Still photo analysis|ការវិភាគរូបថត|静态照片分析|Phân tích ảnh tĩnh|Pagsusuri ng larawan|Analisis foto
Stitch density, seam allowance and tolerance|ដង់ស៊ីតេថ្នេរ រឹមថ្នេរ និងកម្រិតអនុញ្ញាត|针距密度、缝份与公差|Mật độ mũi, đường may chừa và dung sai|Stitch density, seam allowance at tolerance|Ketumpatan jahitan, elaun kelim dan toleransi
Stn|ស្ថានីយ|工位|Trạm|Stn|Stn
Stoppage log|កំណត់ត្រាការឈប់|停机记录|Nhật ký dừng|Talaan ng paghinto|Log henti
Stoppages|ការឈប់|停机|Lần dừng|Mga paghinto|Hentian
Studied (SMV set)|បានសិក្សា (កំណត់ SMV)|已研究（已设 SMV）|Đã nghiên cứu (đã có SMV)|Napag-aralan (may SMV)|Dikaji (SMV ditetapkan)
Study Date|កាលបរិច្ឆេទសិក្សា|研究日期|Ngày nghiên cứu|Petsa ng Pag-aaral|Tarikh Kajian
Study it in AI Motion ›|សិក្សាក្នុង ចលនា AI ›|在 AI 动作中研究 ›|Nghiên cứu trong AI Chuyển động ›|Pag-aralan sa AI Motion ›|Kaji dalam AI Gerakan ›
Study saved in the training demo (not stored on a server)|ការសិក្សាបានរក្សាទុកក្នុងកម្មវិធីសាកល្បង (មិនរក្សាទុកលើម៉ាស៊ីនមេ)|研究已保存在培训演示中（未存储到服务器）|Đã lưu nghiên cứu trong demo (không lưu trên máy chủ)|Na-save sa demo (wala sa server)|Kajian disimpan dalam demo (bukan di pelayan)
Style|ម៉ូដ|款式|Mã hàng|Style|Gaya
Style Costing|ការគណនាតម្លៃម៉ូដ|款式成本核算|Tính giá mã hàng|Style Costing|Kos Gaya
Style SMV|SMV ម៉ូដ|款式 SMV|SMV mã hàng|Style SMV|SMV Gaya
Style changeover|ការប្តូរម៉ូដ|款式切换|Chuyển đổi mã hàng|Style changeover|Pertukaran gaya
Style info|ព័ត៌មានម៉ូដ|款式信息|Thông tin mã hàng|Impormasyon ng style|Maklumat gaya
Style-based machine needs|តម្រូវការម៉ាស៊ីនតាមម៉ូដ|按款式的机器需求|Nhu cầu máy theo mã hàng|Kailangang makina ayon sa style|Keperluan mesin mengikut gaya
Styles|ម៉ូដ|款式|Mã hàng|Mga Style|Gaya
Styles costed|ម៉ូដដែលបានគណនាតម្លៃ|已核算款式|Mã hàng đã tính giá|Mga style na na-cost|Gaya dikira kos
Superseded|ត្រូវបានជំនួស|已替代|Đã thay thế|Pinalitan|Diganti
Superseded by a later version.|ត្រូវបានជំនួសដោយកំណែក្រោយ។|已被后续版本替代。|Đã được thay bằng phiên bản sau.|Pinalitan ng mas bagong bersyon.|Diganti oleh versi kemudian.
Swimwear|សម្លៀកបំពាក់ហែលទឹក|泳装|Đồ bơi|Swimwear|Pakaian renang
Sync CeSMV|ធ្វើសមកាលកម្ម CeSMV|同步 CeSMV|Đồng bộ CeSMV|I-sync ang CeSMV|Segerak CeSMV
Sync Records|ធ្វើសមកាលកម្មកំណត់ត្រា|同步记录|Đồng bộ dữ liệu|I-sync ang Records|Segerak Rekod
T-Shirt|អាវយឺត|T 恤|Áo thun|T-Shirt|Baju-T
TEST FACTORY CO LTD · CE Standard Time V2 · training demo|TEST FACTORY CO LTD · CE ពេលវេលាស្តង់ដារ V2 · កម្មវិធីសាកល្បង|TEST FACTORY CO LTD · CE 标准工时 V2 · 培训演示|TEST FACTORY CO LTD · CE Thời gian chuẩn V2 · demo đào tạo|TEST FACTORY CO LTD · CE Standard Time V2 · training demo|TEST FACTORY CO LTD · CE Masa Piawai V2 · demo latihan
TIME INTERVAL (CLICK TO WATCH)|ចន្លោះពេល (ចុចដើម្បីមើល)|时间区间（点击观看）|KHOẢNG THỜI GIAN (NHẤN ĐỂ XEM)|TIME INTERVAL (I-CLICK)|SELANG MASA (KLIK UNTUK TONTON)
TMU · GSD SAM (+15%)|TMU · GSD SAM (+15%)|TMU · GSD SAM（+15%）|TMU · GSD SAM (+15%)|TMU · GSD SAM (+15%)|TMU · GSD SAM (+15%)
TOTAL MEASURED|សរុបដែលបានវាស់|测量总计|TỔNG ĐÃ ĐO|KABUUANG NASUKAT|JUMLAH DIUKUR
TWO-HANDED PROCESS BREAKDOWN|ការបំបែកដំណើរការដៃពីរ|双手工序分解|PHÂN TÍCH QUY TRÌNH HAI TAY|TWO-HANDED PROCESS BREAKDOWN|PECAHAN PROSES DUA TANGAN
TWO-HANDED PROCESS CHART|តារាងដំណើរការដៃពីរ|双手工序图|BIỂU ĐỒ QUY TRÌNH HAI TAY|TWO-HANDED PROCESS CHART|CARTA PROSES DUA TANGAN
Take out|ដកចេញ|调出|Rút ra|Alisin|Keluarkan
Takt SMV / station|Takt SMV / ស្ថានីយ|节拍 SMV / 工位|Takt SMV / trạm|Takt SMV / istasyon|Takt SMV / stesen
Target|គោលដៅ|目标|Mục tiêu|Target|Sasaran
Target / day|គោលដៅ / ថ្ងៃ|目标 / 天|Mục tiêu / ngày|Target / araw|Sasaran / hari
Target / hour|គោលដៅ / ម៉ោង|目标 / 小时|Mục tiêu / giờ|Target / oras|Sasaran / jam
Target 85%|គោលដៅ 85%|目标 85%|Mục tiêu 85%|Target 85%|Sasaran 85%
Target @100%|គោលដៅ @100%|目标 @100%|Mục tiêu @100%|Target @100%|Sasaran @100%
Target efficiency %|ប្រសិទ្ធភាពគោលដៅ %|目标效率 %|Hiệu suất mục tiêu %|Target na kahusayan %|Sasaran kecekapan %
Team Performance|សមិទ្ធផលក្រុម|团队绩效|Hiệu suất nhóm|Team Performance|Prestasi Pasukan
Terry|ក្រណាត់កន្សែង|毛圈布|Vải khăn|Terry|Terry
This month's cost by department — wages plus allocated overhead (power, rent, depreciation). Sewing centres carry the operators on each line.|ចំណាយខែនេះតាមផ្នែក — ប្រាក់ឈ្នួល បូកចំណាយទូទៅដែលបែងចែក (អគ្គិសនី ជួល រំលោះ)។ មជ្ឈមណ្ឌលដេររាប់បញ្ចូលកម្មករលើខ្សែនីមួយៗ។|本月各部门成本 — 工资加分摊的间接费用（电费、租金、折旧）。缝制中心包含各产线员工。
Thread break / re-thread|ខ្សែដាច់ / ដោតខ្សែឡើងវិញ|断线 / 重新穿线|Đứt chỉ / xỏ lại chỉ|Putol na sinulid|Benang putus / bebenang semula
Tick Verified once an IE has checked the TMU. Built-in AI defaults start as unverified.|ធីក បានផ្ទៀងផ្ទាត់ ពេល IE បានពិនិត្យ TMU។ តម្លៃលំនាំដើម AI ចាប់ផ្តើមជាមិនទាន់ផ្ទៀងផ្ទាត់។|IE 核对 TMU 后勾选“已核实”。内置 AI 默认值初始为未核实。|Đánh dấu Đã xác minh khi IE đã kiểm TMU. Giá trị AI mặc định ban đầu là chưa xác minh.
Time & motion study management|ការគ្រប់គ្រងការសិក្សាពេលវេលា និងចលនា|工时与动作研究管理|Quản lý nghiên cứu thời gian & thao tác|Pamamahala ng time & motion study|Pengurusan kajian masa & gerakan
Time Study|ការសិក្សាពេលវេលា|工时研究|Nghiên cứu thời gian|Time Study|Kajian Masa
Timeline|ខ្សែពេល|时间线|Dòng thời gian|Timeline|Garis masa
To rent / buy|ត្រូវជួល / ទិញ|需租 / 购|Cần thuê / mua|Uupahan / bibilhin|Perlu sewa / beli
Today|ថ្ងៃនេះ|今天|Hôm nay|Ngayon|Hari ini
Top reason|មូលហេតុចម្បង|主要原因|Nguyên nhân chính|Pangunahing dahilan|Sebab utama
Total|សរុប|合计|Tổng|Kabuuan|Jumlah
Total SMV|SMV សរុប|总 SMV|Tổng SMV|Kabuuang SMV|Jumlah SMV
Total pieces|ឯកតាសរុប|总件数|Tổng sản phẩm|Kabuuang piraso|Jumlah helai
Tracking|តាមដាន|追踪|Theo dõi|Tracking|Penjejakan
Training demo — TEST FACTORY CO LTD. TMU values are sample figures for practice, not an official GSD table.|កម្មវិធីសាកល្បង — TEST FACTORY CO LTD។ តម្លៃ TMU ជាតួលេខគំរូសម្រាប់ហ្វឹកហាត់ មិនមែនតារាង GSD ផ្លូវការទេ។|培训演示 — TEST FACTORY CO LTD。TMU 数值为练习用样例，并非官方 GSD 表。|Demo đào tạo — TEST FACTORY CO LTD. Giá trị TMU là số mẫu để luyện tập, không phải bảng GSD chính thức.
Training demo — TEST FACTORY CO LTD; buyers and styles are invented. Approving an operation version creates its Operation Breakdown.|កម្មវិធីសាកល្បង — TEST FACTORY CO LTD អ្នកទិញ និងម៉ូដជាការប្រឌិត។ ការអនុម័តកំណែប្រតិបត្តិការ នឹងបង្កើតការបំបែកប្រតិបត្តិការ។|培训演示 — TEST FACTORY CO LTD；买家与款式均为虚构。批准工序版本即生成工序分解。|Demo đào tạo — TEST FACTORY CO LTD; khách hàng và mã hàng đều giả lập. Duyệt phiên bản công đoạn sẽ tạo Phân tích công đoạn.
Training demo — TEST FACTORY CO LTD; operators and machine codes are invented.|កម្មវិធីសាកល្បង — TEST FACTORY CO LTD កម្មករ និងកូដម៉ាស៊ីនជាការប្រឌិត។|培训演示 — TEST FACTORY CO LTD；员工与机器编号均为虚构。|Demo đào tạo — TEST FACTORY CO LTD; công nhân và mã máy đều giả lập.|Training demo — gawa-gawa ang mga operator at code ng makina.|Demo latihan — operator dan kod mesin adalah rekaan.
Training demo — real factory clips, shown with the workers' consent (ID badges and logo blurred, sound removed). Their AI results were measured on the original footage on our own computer and replay over the video; your own upload or the live camera is analysed live in your browser, and nothing is uploaded.|កម្មវិធីសាកល្បង — វីដេអូរោងចក្រពិត បង្ហាញដោយមានការយល់ព្រមពីកម្មករ (ប័ណ្ណសម្គាល់ និងឡូហ្គោត្រូវបានធ្វើឱ្យព្រិល ដកសំឡេងចេញ)។ លទ្ធផល AI របស់វាត្រូវបានវាស់លើវីដេអូដើមនៅលើកុំព្យូទ័ររបស់យើង ហើយចាក់បង្ហាញលើវីដេអូ; វីដេអូដែលអ្នកផ្ទុកឡើង ឬកាមេរ៉ាផ្ទាល់ ត្រូវបានវិភាគផ្ទាល់ក្នុងកម្មវិធីរុករករបស់អ្នក ហើយគ្មានអ្វីត្រូវបានផ្ទុកឡើងទេ។|培训演示 — 真实工厂视频，经工人同意展示（工牌和标志已模糊，已去除声音）。其 AI 结果是在我们自己的电脑上基于原始视频测得，并叠加在视频上回放；您上传的视频或实时摄像头在您的浏览器中实时分析，不会上传任何内容。|Bản demo đào tạo — video nhà máy thật, hiển thị với sự đồng ý của công nhân (thẻ tên và logo đã làm mờ, bỏ âm thanh). Kết quả AI được đo trên video gốc tại máy tính của chúng tôi và phát lại trên video; video bạn tải lên hoặc camera trực tiếp được phân tích ngay trong trình duyệt, không tải lên gì cả.|Training demo — totoong video ng pabrika, ipinapakita nang may pahintulot ng mga manggagawa (malabo ang ID badge at logo, walang tunog). Ang AI results ay sinukat sa orihinal na video sa sarili naming computer at pinapatugtog sa video; ang sarili mong upload o live camera ay sinusuri nang live sa iyong browser, at walang ina-upload.|Demo latihan — klip kilang sebenar, ditunjukkan dengan persetujuan pekerja (lencana ID dan logo dikaburkan, bunyi dibuang). Keputusan AI diukur pada rakaman asal di komputer kami sendiri dan dimainkan semula di atas video; muat naik anda sendiri atau kamera langsung dianalisis secara langsung dalam pelayar anda, dan tiada apa dimuat naik.
Training demo — the factory's own station videos (IE17–IE21), analysed live in your browser by MediaPipe Hand Landmarker + YOLOX-Nano. Every number above is measured from the video; nothing is uploaded.|កម្មវិធីសាកល្បង — វីដេអូស្ថានីយរបស់រោងចក្រ (IE17–IE21) វិភាគផ្ទាល់ក្នុងកម្មវិធីរុករក ដោយ MediaPipe Hand Landmarker + YOLOX-Nano។ តួលេខខាងលើទាំងអស់វាស់ពីវីដេអូ គ្មានអ្វីត្រូវបានផ្ទុកឡើងទេ។|培训演示 — 工厂自有工位视频（IE17–IE21），由 MediaPipe Hand Landmarker + YOLOX-Nano 在浏览器中实时分析。以上所有数字均从视频测得，不会上传任何内容。|Demo đào tạo — video trạm của chính nhà máy (IE17–IE21), phân tích trực tiếp trong trình duyệt bằng MediaPipe Hand Landmarker + YOLOX-Nano. Mọi số liệu ở trên đều đo từ video; không tải lên gì cả.|Training demo — sariling station video ng pabrika (IE17–IE21), sinusuri nang live sa browser gamit ang MediaPipe Hand Landmarker + YOLOX-Nano. Lahat ng numero sa itaas ay sinukat mula sa video; walang ina-upload.|Demo latihan — video stesen kilang sendiri (IE17–IE21), dianalisis secara langsung dalam pelayar oleh MediaPipe Hand Landmarker + YOLOX-Nano. Semua nombor di atas diukur daripada video; tiada apa dimuat naik.
Training demo — real AI analysis of recorded sewing clips; nothing is uploaded.|កម្មវិធីសាកល្បង — ការវិភាគ AI ពិតលើវីដេអូដេរដែលបានថត ហើយគ្មានអ្វីត្រូវបានផ្ទុកឡើងទេ។|培训演示 — 对已录制的缝制视频进行真实 AI 分析；不会上传任何内容。|Demo đào tạo — phân tích AI thực trên các đoạn video may đã ghi; không tải lên gì.|Training demo — totoong AI analysis ng mga naitalang sewing clip; walang upload.|Demo latihan — analisis AI sebenar pada klip jahitan yang dirakam; tiada muat naik.
Training request noted in the demo.|សំណើបណ្តុះបណ្តាលបានកត់ត្រាក្នុងកម្មវិធីសាកល្បង។|培训申请已在演示中记录。|Đã ghi nhận yêu cầu đào tạo trong demo.|Naitala ang kahilingan sa training.|Permohonan latihan dicatat dalam demo.
Transport|ដឹកជញ្ជូន|搬运|Vận chuyển|Transport|Angkut
Trim / Cut|កាត់ខ្សែ / កាត់|剪线 / 裁剪|Cắt chỉ / Cắt|Trim / Gupit|Trim / Potong
Trims|គ្រឿងបន្សំ|辅料|Phụ liệu|Trims|Aksesori
Trousers|ខោជើងវែង|长裤|Quần tây|Pantalon|Seluar
Trunk|ដងខ្លួន|躯干|Thân|Katawan|Badan
Type|ប្រភេទ|类型|Loại|Uri|Jenis
USD / min|USD / នាទី|美元 / 分|USD / phút|USD / min|USD / min
USD / pc|USD / ឯកតា|美元 / 件|USD / sp|USD / pc|USD / helai
USD per SMV minute, last 6 months|USD ក្នុងមួយនាទី SMV, ៦ ខែចុងក្រោយ|每 SMV 分钟美元，近 6 个月|USD mỗi phút SMV, 6 tháng qua|USD bawat SMV minuto, huling 6 buwan|USD setiap minit SMV, 6 bulan lepas
USD this month|USD ខែនេះ|本月美元|USD tháng này|USD ngayong buwan|USD bulan ini
Underwear|ខោអាវទ្រនាប់|内衣|Đồ lót|Underwear|Pakaian dalam
Upload video|ផ្ទុកវីដេអូឡើង|上传视频|Tải video lên|Mag-upload ng video|Muat naik video
Upper arm|ដើមដៃ|上臂|Cánh tay trên|Itaas na braso|Lengan atas
Use an edge guide so the panel is aligned once.|ប្រើឧបករណ៍តម្រឹមគែម ដើម្បីតម្រឹមបន្ទះតែម្តង។|使用靠边导规，裁片一次对齐。|Dùng cữ mép để căn chi tiết một lần.|Gumamit ng edge guide para isang beses lang ihanay.|Guna pemandu tepi supaya panel dijajar sekali.
Use the fastest (|ប្រើលឿនបំផុត (|使用最快的（|Dùng nhanh nhất (|Gamitin ang pinakamabilis (|Guna yang terpantas (
VALUE-ADDED (VA)|បន្ថែមតម្លៃ (VA)|增值 (VA)|GIA TĂNG GIÁ TRỊ (VA)|VALUE-ADDED (VA)|NILAI TAMBAH (VA)
VIDEO LIBRARY|បណ្ណាល័យវីដេអូ|视频库|THƯ VIỆN VIDEO|VIDEO LIBRARY|PUSTAKA VIDEO
Value|តម្លៃ|值|Giá trị|Halaga|Nilai
Verified by an IE|ផ្ទៀងផ្ទាត់ដោយ IE|已由 IE 核实|Đã được IE xác minh|Na-verify ng IE|Disahkan oleh IE
Version|កំណែ|版本|Phiên bản|Bersyon|Versi
Video|វីដេអូ|视频|Video|Video|Video
Video Storage|កន្លែងផ្ទុកវីដេអូ|视频存储|Lưu trữ video|Imbakan ng Video|Storan Video
Video Working Hours Curve|ខ្សែកោងម៉ោងធ្វើការវីដេអូ|视频工时曲线|Đường cong giờ làm video|Kurba ng Oras sa Video|Lengkung Waktu Kerja Video
Video mode: click a dot to play its cycle|របៀបវីដេអូ៖ ចុចចំណុច ដើម្បីចាក់វដ្តរបស់វា|视频模式：点击点播放该周期|Chế độ video: nhấn điểm để phát chu kỳ|Video mode: i-click ang tuldok|Mod video: klik titik untuk main kitaran
Videos|វីដេអូ|视频|Video|Mga Video|Video
Videos (select multiple)|វីដេអូ (ជ្រើសច្រើន)|视频（可多选）|Video (chọn nhiều)|Mga Video (pumili ng marami)|Video (pilih beberapa)
Videos come from AI Motion / the IE phone app in the factory — not in the training demo.|វីដេអូមកពី ចលនា AI / កម្មវិធីទូរសព្ទ IE នៅរោងចក្រ — មិនមែនក្នុងកម្មវិធីសាកល្បងទេ។|视频来自工厂的 AI 动作 / IE 手机应用 — 培训演示中不可用。|Video đến từ AI Chuyển động / app IE tại nhà máy — không có trong demo.|Galing ang video sa AI Motion / IE phone app — wala sa demo.|Video datang dari AI Gerakan / aplikasi IE di kilang — bukan dalam demo.
WASTE & DELAY (NVA)|ខ្ជះខ្ជាយ និងពន្យារ (NVA)|浪费与延迟 (NVA)|LÃNG PHÍ & TRỄ (NVA)|WASTE AT ANTALA (NVA)|PEMBAZIRAN & KELEWATAN (NVA)
WORK HOUR VIDEO|វីដេអូម៉ោងធ្វើការ|工时视频|VIDEO GIỜ LÀM|WORK HOUR VIDEO|VIDEO WAKTU KERJA
Wage / operator|ប្រាក់ឈ្នួល / កម្មករ|工资 / 人|Lương / công nhân|Sahod / operator|Gaji / operator
Wages|ប្រាក់ឈ្នួល|工资|Lương|Sahod|Gaji
Waiting cut panels|រង់ចាំបន្ទះកាត់|等待裁片|Chờ bán thành phẩm cắt|Naghihintay ng cut panel|Menunggu panel potong
Waiting mechanic|រង់ចាំជាង|等待机修|Chờ thợ máy|Naghihintay ng mekaniko|Menunggu mekanik
Warehouse|ឃ្លាំង|仓库|Kho|Bodega|Gudang
Warning!|ការព្រមាន!|警告！|Cảnh báo!|Babala!|Amaran!
Wash|លាង|洗水|Giặt|Laba|Basuh
Washing|ការលាង|洗水|Giặt|Paglalaba|Basuhan
When each line finishes its current style (remaining qty ÷ daily target), what it sews next, and which machines the mechanics must keep, bring in or take out.|ពេលខ្សែនីមួយៗបញ្ចប់ម៉ូដបច្ចុប្បន្ន (បរិមាណនៅសល់ ÷ គោលដៅប្រចាំថ្ងៃ) អ្វីដែលវាដេរបន្ទាប់ និងម៉ាស៊ីនណាដែលជាងត្រូវរក្សា នាំចូល ឬដកចេញ។|各产线何时完成当前款式（剩余数量 ÷ 日目标）、下一款做什么，以及机修需保留、调入或调出哪些机器。
Where the minutes go in each garment — by part, by section and by machine — from the style's latest operation version.|នាទីនៃសម្លៀកបំពាក់នីមួយៗទៅណា — តាមផ្នែក តាមផ្នែកការងារ និងតាមម៉ាស៊ីន — ពីកំណែប្រតិបត្តិការចុងក្រោយនៃម៉ូដ។|每件成衣的分钟花在哪里 — 按部位、工段和机器 — 依据款式最新的工序版本。
Which operator can run which machine, and how well (A = certified, full speed · B = trained · C = learning). Use it to cover absentees and plan the next style.|កម្មករណាអាចប្រើម៉ាស៊ីនណា និងល្អប៉ុណ្ណា (A = មានវិញ្ញាបនបត្រ ល្បឿនពេញ · B = បានបណ្តុះបណ្តាល · C = កំពុងរៀន)។ ប្រើដើម្បីជំនួសអ្នកអវត្តមាន និងរៀបផែនការម៉ូដបន្ទាប់។|哪位员工能操作哪台机器，熟练程度如何（A = 已认证、全速 · B = 已培训 · C = 学习中）。用于顶替缺勤并规划下一款式。
Work Hour Video|វីដេអូម៉ោងធ្វើការ|工时视频|Video giờ làm|Work Hour Video|Video Waktu Kerja
Work zone (auto)|តំបន់ការងារ (ស្វ័យប្រវត្តិ)|工作区（自动）|Vùng làm việc (tự động)|Work zone (auto)|Zon kerja (auto)
Worker|កម្មករ|员工|Công nhân|Manggagawa|Pekerja
Worker posture analysis, ergonomics, sitting vs standing time tracking|ការវិភាគឥរិយាបថកម្មករ សរីរាង្គ និងតាមដានពេលអង្គុយធៀបឈរ|员工姿势分析、人体工学、坐站时间追踪|Phân tích tư thế, công thái học, theo dõi thời gian ngồi/đứng|Postura, ergonomics, oras ng upo vs tayo|Analisis postur, ergonomik, masa duduk vs berdiri
Worker skills & certification|ជំនាញ និងវិញ្ញាបនបត្រកម្មករ|员工技能与认证|Kỹ năng & chứng nhận công nhân|Kasanayan at sertipikasyon|Kemahiran & pensijilan pekerja
Workers|កម្មករ|员工|Công nhân|Mga Manggagawa|Pekerja
Working Hours Scatter Plot|ក្រាហ្វចំណុចម៉ោងធ្វើការ|工时散点图|Biểu đồ phân tán giờ làm|Scatter Plot ng Oras|Plot Serakan Waktu Kerja
Working minutes / day|នាទីធ្វើការ / ថ្ងៃ|每日工作分钟|Phút làm việc / ngày|Minuto ng trabaho / araw|Minit kerja / hari
Workstation load optimization|ការធ្វើឲ្យប្រសើរបន្ទុកស្ថានីយ|工位负荷优化|Tối ưu tải trạm|Optimisasyon ng load|Pengoptimuman beban stesen
Woven|ក្រណាត់ត្បាញ (Woven)|梭织|Dệt thoi|Woven|Tenun
Woven Shirt|អាវក្រណាត់ត្បាញ|梭织衬衫|Sơ mi dệt thoi|Woven Shirt|Kemeja Tenun
Yai Vision Core|Yai Vision Core|Yai 视觉核心|Yai Vision Core|Yai Vision Core|Yai Vision Core
Yawn|ស្ងាប|哈欠|Ngáp|Hikab|Menguap
Yawns|ការស្ងាប|哈欠|Ngáp|Hikab|Menguap
Your company's GSD codes and TMU values. AI Motion "Build with Yai Ai" takes TMU from this table, so GSD SMV and efficiency are only correct when these values are verified.|កូដ GSD និងតម្លៃ TMU របស់ក្រុមហ៊ុន។ ចលនា AI "Build with Yai Ai" យក TMU ពីតារាងនេះ ដូច្នេះ GSD SMV និងប្រសិទ្ធភាពត្រឹមត្រូវ លុះត្រាតម្លៃទាំងនេះត្រូវបានផ្ទៀងផ្ទាត់។|公司的 GSD 代码与 TMU 值。AI 动作的“Build with Yai Ai”从此表取 TMU，因此只有这些值经核实后，GSD SMV 和效率才准确。
Your corrections teach the model in the factory — not in the demo|ការកែតម្រូវរបស់អ្នក បង្រៀនម៉ូដែលនៅរោងចក្រ — មិនមែនក្នុងកម្មវិធីសាកល្បងទេ|您的更正会在工厂中训练模型 — 演示中不会|Chỉnh sửa của bạn dạy mô hình tại nhà máy — không có trong demo|Tinuturuan ng iyong correction ang model sa pabrika — wala sa demo|Pembetulan anda melatih model di kilang — bukan dalam demo
active, not on a line|សកម្ម មិននៅលើខ្សែ|启用但不在产线上|hoạt động, không trên chuyền|aktibo, wala sa linya|aktif, tiada di talian
added (demo)|បានបន្ថែម (សាកល្បង)|已添加（演示）|đã thêm (demo)|naidagdag (demo)|ditambah (demo)
against the factory GSD table.|ធៀបនឹងតារាង GSD រោងចក្រ។|对照工厂 GSD 表。|so với bảng GSD nhà máy.|laban sa GSD table ng pabrika.|berbanding jadual GSD kilang.
analysed — result kept in this browser|បានវិភាគ — លទ្ធផលរក្សាក្នុងកម្មវិធីរុករកនេះ|已分析 — 结果保存在此浏览器|đã phân tích — kết quả lưu trong trình duyệt|nasuri — nasa browser na ito ang resulta|dianalisis — keputusan disimpan dalam pelayar ini
analysed — study saved in this browser|បានវិភាគ — ការសិក្សារក្សាក្នុងកម្មវិធីរុករកនេះ|已分析 — 研究保存在此浏览器|đã phân tích — nghiên cứu lưu trong trình duyệt|nasuri — naka-save sa browser na ito|dianalisis — kajian disimpan dalam pelayar ini
approved by|អនុម័តដោយ|批准人|duyệt bởi|inaprubahan ni|diluluskan oleh
approved — Operation Breakdown created|បានអនុម័ត — បានបង្កើតការបំបែកប្រតិបត្តិការ|已批准 — 已生成工序分解|đã duyệt — đã tạo Phân tích công đoạn|aprubado — nagawa ang Operation Breakdown|diluluskan — Pecahan Operasi dicipta
at risk (≥5)|មានហានិភ័យ (≥5)|有风险（≥5）|có rủi ro (≥5)|nanganganib (≥5)|berisiko (≥5)
avg RULA|RULA មធ្យម|平均 RULA|RULA TB|avg RULA|purata RULA
away (middle strip)|ងាកចេញ (ឆ្នូតកណ្តាល)|走神（中间条）|nhìn đi chỗ khác (dải giữa)|nakatingin sa iba (gitna)|beralih (jalur tengah)
both hands|ដៃទាំងពីរ|双手|hai tay|dalawang kamay|kedua-dua tangan
codes imported (demo)|កូដបាននាំចូល (សាកល្បង)|代码已导入（演示）|mã đã nhập (demo)|code na-import (demo)|kod diimport (demo)
configured items|ធាតុដែលបានកំណត់|已配置项目|mục đã cấu hình|naka-configure na item|item dikonfigurasi
created (demo)|បានបង្កើត (សាកល្បង)|已创建（演示）|đã tạo (demo)|nagawa (demo)|dicipta (demo)
dashed = standard curve|ដាច់ៗ = ខ្សែកោងស្តង់ដារ|虚线 = 标准曲线|nét đứt = đường chuẩn|putol-putol = standard curve|putus-putus = lengkung piawai
demo model|ម៉ូដែលសាកល្បង|演示模型|mô hình demo|demo model|model demo
drop here|ទម្លាក់នៅទីនេះ|拖放到此|thả vào đây|ihulog dito|lepas di sini
eyes closed|បិទភ្នែក|闭眼|nhắm mắt|nakapikit|mata tertutup
eyes closed (bottom strip)|បិទភ្នែក (ឆ្នូតក្រោម)|闭眼（底部条）|nhắm mắt (dải dưới)|nakapikit (ibaba)|mata tertutup (jalur bawah)
face not visible|មើលមិនឃើញមុខ|看不到面部|không thấy mặt|hindi kita ang mukha|wajah tidak kelihatan
face(s)|មុខ|张面孔|khuôn mặt|mukha|wajah
fps analysed · Analyse on Browser|fps បានវិភាគ · វិភាគក្នុងកម្មវិធីរុករក|fps 已分析 · 浏览器内分析|fps đã phân tích · Phân tích trên trình duyệt|fps nasuri · Suriin sa Browser|fps dianalisis · Analisis dalam Pelayar
head yaw|ការងាកក្បាល|头部偏转|xoay đầu|pihit ng ulo|pusingan kepala
hourly output|ទិន្នផលប្រចាំម៉ោង|每小时产出|sản lượng giờ|output kada oras|keluaran sejam
in the saved study.|ក្នុងការសិក្សាដែលបានរក្សាទុក។|（已保存的研究中）。|trong nghiên cứu đã lưu.|sa na-save na pag-aaral.|dalam kajian disimpan.
labels, thread, tags, poly bag, carton|ស្លាក ខ្សែ ផ្លាក ថង់ ប្រអប់|唛头、缝线、吊牌、胶袋、纸箱|nhãn, chỉ, thẻ, túi nylon, thùng|label, sinulid, tag, poly bag, karton|label, benang, tag, beg plastik, kotak
last 30 days|៣០ ថ្ងៃចុងក្រោយ|近 30 天|30 ngày qua|huling 30 araw|30 hari lepas
last certified|វិញ្ញាបនបត្រចុងក្រោយ|上次认证|chứng nhận gần nhất|huling sertipikasyon|pensijilan terakhir
live camera|កាមេរ៉ាផ្ទាល់|实时摄像头|camera trực tiếp|live camera|kamera langsung
looking away|ងាកមើលកន្លែងផ្សេង|走神|nhìn đi chỗ khác|nakatingin sa iba|memandang ke lain
looking up / away|មើលឡើង / ងាកចេញ|抬头 / 走神|nhìn lên / đi chỗ khác|nakatingala / sa iba|memandang atas / lain
machine time|ពេលម៉ាស៊ីន|机器时间|thời gian máy|oras ng makina|masa mesin
machine(s) noted in the demo.|ម៉ាស៊ីនបានកត់ត្រាក្នុងកម្មវិធីសាកល្បង។|台机器已在演示中记录。|máy đã ghi nhận trong demo.|makina naitala sa demo.|mesin dicatat dalam demo.
machines by type|ម៉ាស៊ីនតាមប្រភេទ|按类型机器|máy theo loại|makina ayon sa uri|mesin mengikut jenis
machines placed|ម៉ាស៊ីនបានដាក់|已布置机器|máy đã đặt|nakalagay na makina|mesin diletakkan
machines · Training demo — TEST FACTORY CO LTD.|ម៉ាស៊ីន · កម្មវិធីសាកល្បង — TEST FACTORY CO LTD។|台机器 · 培训演示 — TEST FACTORY CO LTD。|máy · Demo đào tạo — TEST FACTORY CO LTD.|makina · Training demo — TEST FACTORY CO LTD.|mesin · Demo latihan — TEST FACTORY CO LTD.
master item|ធាតុមេ|主数据项|mục gốc|master item|item induk
min sent to the Operation Library (demo)|នាទី បានផ្ញើទៅបណ្ណាល័យប្រតិបត្តិការ (សាកល្បង)|分钟 已发送到工序库（演示）|phút đã gửi đến Thư viện công đoạn (demo)|min naipadala sa Operation Library (demo)|min dihantar ke Pustaka Operasi (demo)
min → method efficiency|នាទី → ប្រសិទ្ធភាពវិធីសាស្ត្រ|分 → 方法效率|phút → hiệu suất phương pháp|min → method efficiency|min → kecekapan kaedah
minutes / piece|នាទី / ឯកតា|分钟 / 件|phút / sản phẩm|minuto / piraso|minit / helai
minutes per piece|នាទីក្នុងមួយឯកតា|每件分钟|phút mỗi sản phẩm|minuto bawat piraso|minit sehelai
need coaching|ត្រូវការការណែនាំ|需辅导|cần kèm cặp|kailangan ng coaching|perlu bimbingan
not in view|មិននៅក្នុងរូបភាព|不在画面中|không trong khung|wala sa view|tiada dalam paparan
not on a line|មិននៅលើខ្សែ|不在产线上|không trên chuyền|wala sa linya|tiada di talian
not trained|មិនទាន់បណ្តុះបណ្តាល|未培训|chưa đào tạo|hindi pa sanay|belum dilatih
older than 1 year|ចាស់ជាង ១ ឆ្នាំ|超过 1 年|quá 1 năm|higit 1 taon|lebih 1 tahun
on work|កំពុងធ្វើការ|专注工作|đang làm việc|nasa trabaho|sedang bekerja
one operator|កម្មករម្នាក់|一名员工|một công nhân|isang operator|seorang operator
Training demo — TEST FACTORY CO LTD; changes are kept only until you leave the page.|កម្មវិធីសាកល្បង — TEST FACTORY CO LTD។ ការផ្លាស់ប្តូររក្សាទុកតែរហូតដល់អ្នកចាកចេញពីទំព័រ។|培训演示 — TEST FACTORY CO LTD；更改仅保留到离开页面为止。|Demo đào tạo — TEST FACTORY CO LTD; thay đổi chỉ giữ đến khi rời trang.|Training demo — TEST FACTORY CO LTD; nananatili lang ang pagbabago hanggang umalis.|Demo latihan — TEST FACTORY CO LTD; perubahan kekal sehingga anda keluar halaman.
operations · Training demo — TEST FACTORY CO LTD; changes are kept only until you leave the page.|ប្រតិបត្តិការ · កម្មវិធីសាកល្បង — TEST FACTORY CO LTD ការផ្លាស់ប្តូររក្សាទុកតែរហូតដល់អ្នកចាកចេញពីទំព័រ។|道工序 · 培训演示 — TEST FACTORY CO LTD；更改仅保留到离开页面为止。|công đoạn · Demo đào tạo — TEST FACTORY CO LTD; thay đổi chỉ giữ đến khi rời trang.|operasyon · Training demo — nananatili lang ang pagbabago hanggang umalis.|operasi · Demo latihan — perubahan kekal sehingga anda keluar halaman.
operators · SMV|កម្មករ · SMV|名员工 · SMV|công nhân · SMV|operator · SMV|operator · SMV
operators → balance|កម្មករ → តុល្យភាព|名员工 → 平衡|công nhân → cân bằng|operator → balance|operator → imbangan
pcs/day (was|ឯកតា/ថ្ងៃ (ពីមុន|件/天（原为|sp/ngày (trước|pcs/araw (dati|helai/hari (dahulu
pcs/h (red line)|ឯកតា/ម៉ោង (បន្ទាត់ក្រហម)|件/时（红线）|sp/giờ (vạch đỏ)|pcs/h (pulang linya)|helai/j (garis merah)
pcs/h per operator|ឯកតា/ម៉ោង ក្នុងម្នាក់|每人件/时|sp/giờ mỗi người|pcs/h bawat operator|helai/j setiap operator
per piece|ក្នុងមួយឯកតា|每件|mỗi sản phẩm|bawat piraso|sehelai
per second · click to watch|ក្នុងមួយវិនាទី · ចុចដើម្បីមើល|每秒 · 点击观看|mỗi giây · nhấn để xem|bawat segundo · i-click para manood|sesaat · klik untuk tonton
quote < cost|តម្លៃស្នើ < ថ្លៃដើម|报价 < 成本|giá báo < chi phí|quote < gastos|sebut harga < kos
readings · avg|ការអាន · មធ្យម|次读数 · 平均|lần đo · TB|readings · avg|bacaan · purata
rows ready|ជួររួចរាល់|行已就绪|hàng sẵn sàng|row handa na|baris sedia
runs in your browser, nothing is uploaded|ដំណើរការក្នុងកម្មវិធីរុករក គ្មានអ្វីត្រូវបានផ្ទុកឡើងទេ|在浏览器中运行，不会上传任何内容|chạy trong trình duyệt, không tải lên gì|tumatakbo sa browser, walang upload|berjalan dalam pelayar, tiada muat naik
s faster a cycle|វិនាទី លឿនជាងក្នុងមួយវដ្ត|秒/周期 更快|giây nhanh hơn mỗi chu kỳ|s mas mabilis bawat cycle|s lebih pantas setiap kitaran
s — back strain|វិនាទី — ឈឺខ្នង|秒 — 背部劳损|giây — căng lưng|s — sakit sa likod|s — tegang belakang
sent to|ផ្ញើទៅ|已发送到|đã gửi đến|ipinadala sa|dihantar ke
sewing table|តុដេរ|缝纫台|bàn may|mesa ng tahi|meja jahit
so far, updating as the video plays.|រហូតមកដល់ពេលនេះ ធ្វើបច្ចុប្បន្នភាពពេលវីដេអូចាក់។|（目前为止，随视频播放更新）。|đến giờ, cập nhật khi video phát.|sa ngayon, nag-a-update habang tumatakbo.|setakat ini, dikemas kini semasa video dimainkan.
sorted, 85% target (red line)|តម្រៀប គោលដៅ 85% (បន្ទាត់ក្រហម)|已排序，85% 目标（红线）|đã sắp xếp, mục tiêu 85% (vạch đỏ)|naka-sort, 85% target (pula)|disusun, sasaran 85% (garis merah)
stoppage(s)|ការឈប់|次停机|lần dừng|paghinto|hentian
the best way to do this operation|វិធីល្អបំផុតដើម្បីធ្វើប្រតិបត្តិការនេះ|完成此工序的最佳方法|cách tốt nhất làm công đoạn này|pinakamahusay na paraan|cara terbaik melakukan operasi ini
the video the current SMV was studied from|វីដេអូដែល SMV បច្ចុប្បន្នត្រូវបានសិក្សា|当前 SMV 所依据的视频|video mà SMV hiện tại được nghiên cứu|ang video na pinagmulan ng SMV|video asal kajian SMV semasa
to analyse|ត្រូវវិភាគ|待分析|cần phân tích|susuriin|untuk dianalisis
to bring in|ត្រូវនាំចូល|待调入|cần đưa vào|dadalhin|untuk dibawa masuk
to do|ត្រូវធ្វើ|待办|cần làm|gagawin|perlu dibuat
total entries|កំណត់ត្រាសរុប|条记录|tổng bản ghi|kabuuang entry|jumlah entri
total types|ប្រភេទសរុប|种类型|tổng số loại|kabuuang uri|jumlah jenis
vs curve|ធៀបខ្សែកោង|对比曲线|so với đường cong|vs kurba|vs lengkung
vs observed SMV|ធៀប SMV សង្កេត|对比观测 SMV|so với SMV quan sát|vs observed SMV|vs SMV diperhati
work bench|តុធ្វើការ|工作台|bàn làm việc|work bench|meja kerja
worker(s)|កម្មករ|名员工|công nhân|manggagawa|pekerja
your file|ឯកសាររបស់អ្នក|您的文件|tệp của bạn|iyong file|fail anda
Formulas|រូបមន្ត|公式|Công thức|Mga Formula|Formula
Restore Defaults|ស្តារលំនាំដើម|恢复默认|Khôi phục mặc định|Ibalik ang Default|Pulihkan Lalai
Manual study|ការសិក្សាដោយដៃ|手工研究|Nghiên cứu thủ công|Manual study|Kajian manual
Analyse Videos|វិភាគវីដេអូ|分析视频|Phân tích video|Suriin ang Video|Analisis Video
Analyse live with AI|វិភាគផ្ទាល់ជាមួយ AI|用 AI 实时分析|Phân tích trực tiếp với AI|Suriin nang live gamit ang AI|Analisis langsung dengan AI
Click to play|ចុចដើម្បីចាក់|点击播放|Nhấn để phát|I-click para i-play|Klik untuk main
Play in AI Motion|ចាក់ក្នុង ចលនា AI|在 AI 动作中播放|Phát trong AI Chuyển động|I-play sa AI Motion|Main dalam AI Gerakan
ANALYZING…|កំពុងវិភាគ…|分析中…|ĐANG PHÂN TÍCH…|SINUSURI…|MENGANALISIS…
Active Default|លំនាំដើមសកម្ម|默认启用|Mặc định hoạt động|Aktibong Default|Lalai Aktif
Current|បច្ចុប្បន្ន|当前|Hiện tại|Kasalukuyan|Semasa
FEELING & ATTENTION TREND|និន្នាការអារម្មណ៍ និងការយកចិត្តទុកដាក់|情绪与专注趋势|XU HƯỚNG CẢM XÚC & CHÚ Ý|TREND NG DAMDAMIN AT ATENSYON|TREND PERASAAN & PERHATIAN
IE ACTION & MOTION TIMELINE|ខ្សែពេលសកម្មភាព និងចលនា IE|IE 动作时间线|DÒNG THỜI GIAN HÀNH ĐỘNG IE|IE ACTION AT MOTION TIMELINE|GARIS MASA TINDAKAN & GERAKAN IE
LIVE|ផ្ទាល់|实时|TRỰC TIẾP|LIVE|LANGSUNG
LIVE INTELLIGENCE|ភាពវៃឆ្លាតផ្ទាល់|实时智能|TRÍ TUỆ TRỰC TIẾP|LIVE INTELLIGENCE|KECERDASAN LANGSUNG
LIVE STATIONS|ស្ថានីយផ្ទាល់|实时工位|TRẠM TRỰC TIẾP|LIVE NA ISTASYON|STESEN LANGSUNG
Local engine|ម៉ាស៊ីនវិភាគក្នុងស្រុក|本地引擎|Engine cục bộ|Local engine|Enjin tempatan
POSTURE TIMELINE|ខ្សែពេលឥរិយាបថ|姿势时间线|DÒNG THỜI GIAN TƯ THẾ|TIMELINE NG POSTURA|GARIS MASA POSTUR
Unverified|មិនទាន់ផ្ទៀងផ្ទាត់|未核实|Chưa xác minh|Hindi pa verified|Belum disahkan
video length|ប្រវែងវីដេអូ|视频长度|độ dài video|haba ng video|panjang video
Line Balancing →|តុល្យភាពខ្សែផលិតកម្ម →|产线平衡 →|Cân bằng chuyền →|Line Balancing →|Pengimbangan Talian →
Machine Types|ប្រភេទម៉ាស៊ីន|机器类型|Loại máy|Mga Uri ng Makina|Jenis Mesin
IE Master Catalog & Taxonomy|កាតាឡុកមេ IE និងចំណាត់ថ្នាក់|IE 主目录与分类|Danh mục gốc & phân loại IE|IE Master Catalog at Taxonomy|Katalog Induk & Taksonomi IE
AI Motion Analysis|ការវិភាគចលនា AI|AI 动作分析|Phân tích chuyển động AI|AI Motion Analysis|Analisis Gerakan AI
AI Study|ការសិក្សា AI|AI 研究|Nghiên cứu AI|AI Study|Kajian AI
Analyze Mode|របៀបវិភាគ|分析模式|Chế độ phân tích|Analyze Mode|Mod Analisis
Needle: Active|ម្ជុល៖ សកម្ម|针：工作中|Kim: Hoạt động|Karayom: Aktibo|Jarum: Aktif
Needle: Idle|ម្ជុល៖ ទំនេរ|针：空闲|Kim: Rảnh|Karayom: Idle|Jarum: Melahu
Re-analyse|វិភាគឡើងវិញ|重新分析|Phân tích lại|Suriin muli|Analisis semula
Studio Fullscreen →|ស្ទូឌីយោពេញអេក្រង់ →|工作室全屏 →|Studio toàn màn hình →|Studio Fullscreen →|Studio Skrin Penuh →
Draw needle zone|គូរតំបន់ម្ជុល|绘制针区|Vẽ vùng kim|Iguhit ang needle zone|Lukis zon jarum
Approve version|អនុម័តកំណែ|批准版本|Duyệt phiên bản|Aprubahan ang bersyon|Luluskan versi
Approved — this version is the style's Operation Breakdown. Make a new version to change it.|បានអនុម័ត — កំណែនេះជាការបំបែកប្រតិបត្តិការនៃម៉ូដ។ បង្កើតកំណែថ្មី ដើម្បីផ្លាស់ប្តូរ។|已批准 — 此版本即款式的工序分解。如需修改，请新建版本。|Đã duyệt — phiên bản này là Phân tích công đoạn của mã hàng. Tạo phiên bản mới để thay đổi.
Confirm|បញ្ជាក់|确认|Xác nhận|Kumpirmahin|Sahkan
Confirm All|បញ្ជាក់ទាំងអស់|全部确认|Xác nhận tất cả|Kumpirmahin Lahat|Sahkan Semua
OK|យល់ព្រម|确定|OK|OK|OK
Verified|បានផ្ទៀងផ្ទាត់|已核实|Đã xác minh|Na-verify|Disahkan
analysed|បានវិភាគ|已分析|đã phân tích|nasuri|dianalisis
PAUSED|បានផ្អាក|已暂停|TẠM DỪNG|NAKA-PAUSE|DIJEDA
Import from table|នាំចូលពីតារាង|从表格导入|Nhập từ bảng|I-import mula sa table|Import dari jadual
All Taxonomy Items|ធាតុចំណាត់ថ្នាក់ទាំងអស់|全部分类项目|Tất cả mục phân loại|Lahat ng Taxonomy Item|Semua Item Taksonomi
AI DIAGNOSTIC SUGGESTION|សំណើរោគវិនិច្ឆ័យ AI|AI 诊断建议|GỢI Ý CHẨN ĐOÁN AI|AI DIAGNOSTIC SUGGESTION|CADANGAN DIAGNOSTIK AI
Reset Study|កំណត់ការសិក្សាឡើងវិញ|重置研究|Đặt lại nghiên cứu|I-reset ang Pag-aaral|Set Semula Kajian
Time Study Session|វគ្គសិក្សាពេលវេលា|工时研究会话|Phiên nghiên cứu thời gian|Time Study Session|Sesi Kajian Masa
Auto IE|IE ស្វ័យប្រវត្តិ|自动 IE|IE tự động|Auto IE|IE Auto
Teach AI|បង្រៀន AI|训练 AI|Dạy AI|Turuan ang AI|Ajar AI
Pop Out to Screen 2|បើកទៅអេក្រង់ទី ២|弹出到屏幕 2|Mở ra Màn hình 2|Ilabas sa Screen 2|Keluarkan ke Skrin 2
PEOPLE|បុគ្គលិក|人员|NHÂN SỰ|TAO|ORANG
MACHINE|ម៉ាស៊ីន|机器|MÁY|MAKINA|MESIN
MASTER|មេ|主数据|GỐC|MASTER|INDUK
TAXONOMY|ចំណាត់ថ្នាក់|分类|PHÂN LOẠI|TAXONOMY|TAKSONOMI
Motion video capture & review|ការថត និងពិនិត្យវីដេអូចលនា|动作视频采集与审核|Quay & xem lại video chuyển động|Pagkuha at review ng video|Rakaman & semakan video gerakan
Blouse|អាវស្ត្រី|女衬衫|Áo kiểu|Blusa|Blaus
Bound seam|ថ្នេរព័ទ្ធ|包边缝|Đường may viền bọc|Bound seam|Kelim berbalut
Grasp panel|ចាប់បន្ទះ|抓取裁片|Cầm chi tiết|Hawakan ang panel|Genggam panel
Hold panel|កាន់បន្ទះ|握住裁片|Giữ chi tiết|Hawak ang panel|Pegang panel
Guide fabric at needle (sewing)|នាំក្រណាត់នៅម្ជុល (ដេរ)|在针位引导面料（缝制）|Dẫn vải tại kim (may)|Gabayan ang tela sa karayom|Pandu fabrik di jarum (jahit)
Inspect / check seam|ពិនិត្យថ្នេរ|检查缝线|Kiểm tra đường may|Suriin ang tahi|Periksa kelim
Neck|ក|领口|Cổ|Leeg|Leher
4-Thread Overlock|អូវើឡុក ៤ ខ្សែ|四线包缝|Vắt sổ 4 chỉ|4-Thread Overlock|Obras 4 benang
5-Thread Safety Stitch|ថ្នេរសុវត្ថិភាព ៥ ខ្សែ|五线安全缝|Vắt sổ an toàn 5 chỉ|5-Thread Safety Stitch|Jahitan keselamatan 5 benang
Knit - Single Jersey|Knit - Single Jersey|针织 - 单面平纹|Dệt kim - Single Jersey|Knit - Single Jersey|Kait - Single Jersey
Knit - 1x1 Rib|Knit - រីប 1x1|针织 - 1x1 罗纹|Dệt kim - Bo 1x1|Knit - 1x1 Rib|Kait - Rib 1x1
Knit - Interlock|Knit - Interlock|针织 - 双面布|Dệt kim - Interlock|Knit - Interlock|Kait - Interlock
Knit - Fleece|Knit - ក្រណាត់រោម|针织 - 摇粒绒|Dệt kim - Nỉ|Knit - Fleece|Kait - Bulu
Woven - Twill|Woven - Twill|梭织 - 斜纹|Dệt thoi - Twill|Woven - Twill|Tenun - Twill
Woven - Denim|Woven - ដេនីម|梭织 - 牛仔|Dệt thoi - Denim|Woven - Denim|Tenun - Denim
Woven - Poplin|Woven - Poplin|梭织 - 府绸|Dệt thoi - Poplin|Woven - Poplin|Tenun - Poplin
front print|ការបោះពុម្ពខាងមុខ|前片印花|in thân trước|print sa harap|cetakan depan
garment wash|ការលាងសម្លៀកបំពាក់|成衣洗水|giặt thành phẩm|laba ng damit|basuhan pakaian
ticket / tag|ផ្លាក / ស្លាក|票签 / 吊牌|vé / thẻ|ticket / tag|tiket / tag
(demo).|(សាកល្បង)។|（演示）。|(demo).|(demo).|(demo).
& ironing|និងអ៊ុត|与熨烫|& ủi|at plantsa|& seterika
Summarize this page|សង្ខេបទំព័រនេះ|总结本页|Tóm tắt trang này|Ibuod ang pahinang ito|Ringkaskan halaman ini
Ops pending AI|ប្រតិបត្តិការរង់ចាំ AI|待 AI 工序|Công đoạn chờ AI|Ops na naghihintay sa AI|Operasi menunggu AI
Bottleneck station|ស្ថានីយកកស្ទះ|瓶颈工位|Trạm nút thắt|Bottleneck na istasyon|Stesen kesesakan
Bottleneck S|កកស្ទះ ស្ថានីយ|瓶颈 工位|Nút thắt trạm|Bottleneck S|Kesesakan S
Balance|តុល្យភាព|平衡|Cân bằng|Balance|Imbangan
Stations over takt|ស្ថានីយលើស takt|超节拍工位|Trạm vượt takt|Istasyon lampas takt|Stesen melebihi takt
Over takt|លើស takt|超节拍|Vượt takt|Lampas takt|Melebihi takt
Machines under repair|ម៉ាស៊ីនកំពុងជួសជុល|维修中机器|Máy đang sửa|Makinang inaayos|Mesin dalam pembaikan
Under repair|កំពុងជួសជុល|维修中|Đang sửa|Inaayos|Dalam pembaikan
Service overdue|ហួសពេលថែទាំ|保养逾期|Quá hạn bảo trì|Lampas sa serbisyo|Servis tertunggak
Inactive machines|ម៉ាស៊ីនអសកម្ម|停用机器|Máy ngừng|Hindi aktibong makina|Mesin tidak aktif
Unverified GSD codes|កូដ GSD មិនទាន់ផ្ទៀងផ្ទាត់|未核实 GSD 代码|Mã GSD chưa xác minh|Hindi verified na GSD code|Kod GSD belum disahkan
GSD unverified|GSD មិនទាន់ផ្ទៀងផ្ទាត់|GSD 未核实|GSD chưa xác minh|GSD hindi verified|GSD belum disahkan
Highest SMV operations|ប្រតិបត្តិការ SMV ខ្ពស់បំផុត|SMV 最高工序|Công đoạn SMV cao nhất|Pinakamataas na SMV|Operasi SMV tertinggi
Highest SMV ops|ប្រតិបត្តិការ SMV ខ្ពស់បំផុត|SMV 最高工序|Công đoạn SMV cao nhất|Pinakamataas na SMV|Operasi SMV tertinggi
Studies older than 30 days|ការសិក្សាចាស់ជាង ៣០ ថ្ងៃ|超过 30 天的研究|Nghiên cứu quá 30 ngày|Pag-aaral na higit 30 araw|Kajian lebih 30 hari
Studies >30d|ការសិក្សា >៣០ថ្ងៃ|研究 >30天|Nghiên cứu >30 ngày|Pag-aaral >30d|Kajian >30h
Styles in development|ម៉ូដកំពុងអភិវឌ្ឍ|开发中款式|Mã hàng đang phát triển|Style na dine-develop|Gaya dalam pembangunan
Versions to approve|កំណែត្រូវអនុម័ត|待批准版本|Phiên bản chờ duyệt|Bersyong aaprubahan|Versi untuk diluluskan
Breakdowns|ការបំបែក|工序分解|Bảng phân tích|Mga breakdown|Pecahan
Empty stations|ស្ថានីយទំនេរ|空工位|Trạm trống|Bakanteng istasyon|Stesen kosong
Absent today|អវត្តមានថ្ងៃនេះ|今日缺勤|Vắng hôm nay|Liban ngayon|Tidak hadir hari ini
Late today|យឺតថ្ងៃនេះ|今日迟到|Trễ hôm nay|Huli ngayon|Lewat hari ini
Late|យឺត|迟到|Trễ|Huli|Lewat
Attendance today|វត្តមានថ្ងៃនេះ|今日考勤|Chấm công hôm nay|Attendance ngayon|Kehadiran hari ini
On leave|ឈប់សម្រាក|休假|Nghỉ phép|Naka-leave|Bercuti
Leave to approve|ច្បាប់ត្រូវអនុម័ត|待批请假|Phép chờ duyệt|Leave na aaprubahan|Cuti untuk diluluskan
Left early|ចេញមុនម៉ោង|早退|Về sớm|Maagang umalis|Keluar awal
Gate pass to approve|ប័ណ្ណចេញចូលត្រូវអនុម័ត|待批出门证|Giấy ra cổng chờ duyệt|Gate pass na aaprubahan|Pas pintu untuk diluluskan
Visas ≤30d|ទិដ្ឋាការ ≤៣០ថ្ងៃ|签证 ≤30天|Visa ≤30 ngày|Visa ≤30 araw|Visa ≤30 hari
Training gaps|ចន្លោះខ្វះបណ្តុះបណ្តាល|培训缺口|Thiếu đào tạo|Kakulangan sa training|Jurang latihan
OT permit missing|ខ្វះលិខិតអនុញ្ញាតថែមម៉ោង|缺加班许可|Thiếu phép tăng ca|Kulang na OT permit|Permit OT tiada
Resign pending|លាឈប់កំពុងរង់ចាំ|待处理离职|Nghỉ việc chờ xử lý|Resign na nakabinbin|Peletakan jawatan tertunda
Fire drill|សមយុទ្ធអគ្គិភ័យ|消防演习|Diễn tập PCCC|Fire drill|Latihan kebakaran
Payroll|បើកប្រាក់ខែ|工资|Bảng lương|Payroll|Gaji
BACK|ត្រឡប់ក្រោយ|返回|QUAY LẠI|BUMALIK|KEMBALI
No Process Standard video yet.|មិនទាន់មានវីដេអូស្តង់ដារដំណើរការនៅឡើយ។|还没有工序标准视频。|Chưa có video chuẩn công đoạn.|Wala pang Process Standard video.|Belum ada video piawai proses.
Each dot is one video (one cycle). Dashed line = SMV. Star = benchmark. Click a dot for Play, Benchmark, Delete, AI analysis or PK.|ចំណុចនីមួយៗ = វីដេអូមួយ (វដ្តមួយ)។ បន្ទាត់ដាច់ៗ = SMV។ ផ្កាយ = គំរូល្អបំផុត។ ចុចចំណុច ដើម្បីចាក់ កំណត់គំរូ លុប វិភាគ AI ឬ PK។|每个点是一个视频（一个周期）。虚线 = SMV，星号 = 标杆。点击圆点可播放、设为标杆、删除、AI 分析或 PK。|Mỗi chấm là một video (một chu kỳ). Nét đứt = SMV. Ngôi sao = chuẩn mực. Bấm chấm để Phát, Chuẩn mực, Xóa, Phân tích AI hoặc PK.|Bawat tuldok ay isang video (isang cycle). Putol-putol na linya = SMV. Bituin = benchmark. I-click ang tuldok para sa Play, Benchmark, Delete, AI o PK.|Setiap titik ialah satu video (satu kitaran). Garis putus = SMV. Bintang = penanda aras. Klik titik untuk Main, Penanda aras, Padam, analisis AI atau PK.
Remove PK|ដក PK|移除 PK|Bỏ PK|Alisin sa PK|Buang PK
Restore deleted|ស្ដារវីដេអូដែលបានលុប|恢复已删除|Khôi phục đã xóa|Ibalik ang binura|Pulihkan yang dipadam
Tick two PK boxes to compare two cycles side by side.|ធីកប្រអប់ PK ពីរ ដើម្បីប្រៀបធៀបវដ្តពីរ ចំហៀងគ្នា។|勾选两个 PK 框，并排对比两个周期。|Chọn hai ô PK để so sánh hai chu kỳ cạnh nhau.|Lagyan ng tsek ang dalawang PK box para ikumpara ang dalawang cycle.|Tandakan dua kotak PK untuk membanding dua kitaran bersebelahan.
Open PK Compare|បើកការប្រៀបធៀប PK|打开 PK 对比|Mở so sánh PK|Buksan ang PK Compare|Buka Banding PK
Loading the analysed videos…|កំពុងផ្ទុកវីដេអូដែលបានវិភាគ…|正在加载已分析的视频…|Đang tải các video đã phân tích…|Nilo-load ang mga nasuring video…|Memuatkan video yang dianalisis…
Cycle Time (s)|ពេលវដ្ត (វិនាទី)|周期时间（秒）|Thời gian chu kỳ (giây)|Cycle Time (s)|Masa Kitaran (s)
Work Hour Video · PK Compare|វីដេអូម៉ោងធ្វើការ · ប្រៀបធៀប PK|工时视频 · PK 对比|Video giờ làm · So sánh PK|Work Hour Video · PK Compare|Video Waktu Kerja · Banding PK
One-click Play|ចាក់ទាំងពីរ ចុចម្ដង|一键播放|Phát một chạm|One-click Play|Main satu klik
Restart|ចាប់ផ្ដើមឡើងវិញ|重新开始|Bắt đầu lại|Simulan muli|Mula semula
Difference|ភាពខុសគ្នា|差异|Chênh lệch|Pagkakaiba|Perbezaan
Click any box to jump both videos to that moment.|ចុចប្រអប់ណាមួយ ដើម្បីរំលងវីដេអូទាំងពីរទៅពេលនោះ។|点击任一方块，两段视频同时跳到该时刻。|Bấm vào ô bất kỳ để hai video cùng nhảy tới thời điểm đó.|I-click ang anumang box para tumalon ang dalawang video sa sandaling iyon.|Klik mana-mana kotak untuk melompatkan kedua-dua video ke saat itu.
Faster a cycle by|លឿនជាងក្នុងមួយវដ្ត|每周期快|Nhanh hơn mỗi chu kỳ|Mas mabilis bawat cycle nang|Lebih pantas setiap kitaran sebanyak
Use the fastest|ប្រើវីដេអូលឿនបំផុត|使用最快的|Dùng video nhanh nhất|Gamitin ang pinakamabilis|Guna yang terpantas
Edit worker|កែកម្មករ|编辑员工|Sửa công nhân|I-edit ang worker|Sunting pekerja
1 IE Mobile video is not linked to an operation yet, so it is not shown here. Link it to an operation in|វីដេអូ IE Mobile ១ មិនទាន់ភ្ជាប់នឹងប្រតិបត្តិការទេ ដូច្នេះមិនបង្ហាញនៅទីនេះ។ ភ្ជាប់វានឹងប្រតិបត្តិការនៅក្នុង|1 个 IE Mobile 视频尚未关联工序，因此不在此显示。请在以下位置关联工序：|1 video IE Mobile chưa gắn với công đoạn nên chưa hiện ở đây. Gắn nó với công đoạn trong|1 IE Mobile video ang hindi pa naka-link sa operasyon kaya hindi ito makikita rito. I-link ito sa|1 video IE Mobile belum dipautkan kepada operasi, jadi tidak dipaparkan di sini. Pautkan kepada operasi dalam
Every video is one work cycle the AI Motion engine (MediaPipe hand tracking) found in the station clips; cycle time = one Pick-to-Place rhythm. SMV = the standard video's mean cycle + 15% allowance.|វីដេអូនីមួយៗ = វដ្តការងារមួយ ដែលម៉ាស៊ីន AI Motion (ការតាមដានដៃ MediaPipe) រកឃើញក្នុងឃ្លីបស្ថានីយ៍។ ពេលវដ្ត = ចង្វាក់មួយពី យក ដល់ ដាក់។ SMV = មធ្យមវដ្តនៃវីដេអូស្តង់ដារ + ១៥% អនុញ្ញាត។|每个视频是 AI Motion 引擎（MediaPipe 手部追踪）在工位视频中找到的一个工作周期；周期时间 = 一次“拿料到放料”节奏。SMV = 标准视频的平均周期 + 15% 宽放。|Mỗi video là một chu kỳ làm việc mà AI Motion (theo dõi tay MediaPipe) tìm thấy trong clip trạm; thời gian chu kỳ = một nhịp Lấy-đến-Đặt. SMV = chu kỳ trung bình của video chuẩn + 15% dư.|Bawat video ay isang work cycle na nakita ng AI Motion (MediaPipe hand tracking) sa station clip; cycle time = isang Pick-to-Place na ritmo. SMV = mean cycle ng standard video + 15% allowance.|Setiap video ialah satu kitaran kerja yang dikesan enjin AI Motion (penjejakan tangan MediaPipe) dalam klip stesen; masa kitaran = satu rentak Ambil-ke-Letak. SMV = purata kitaran video piawai + 15% elaun.
not analysed yet in this browser — open it in|មិនទាន់វិភាគក្នុងកម្មវិធីរុករកនេះ — បើកវានៅក្នុង|尚未在此浏览器中分析 — 请在以下位置打开：|chưa được phân tích trong trình duyệt này — mở nó trong|hindi pa nasusuri sa browser na ito — buksan sa|belum dianalisis dalam pelayar ini — buka dalam
and its cycles appear here.|ហើយវដ្តរបស់វានឹងបង្ហាញនៅទីនេះ។|其周期就会显示在这里。|và các chu kỳ sẽ hiện ở đây.|at lalabas dito ang mga cycle nito.|dan kitarannya akan muncul di sini.
Benchmark cleared|បានសម្អាតគំរូល្អបំផុត|已清除标杆|Đã xóa chuẩn mực|Na-clear ang benchmark|Penanda aras dikosongkan
Deleted videos restored|បានស្ដារវីដេអូដែលបានលុប|已恢复删除的视频|Đã khôi phục video đã xóa|Naibalik ang mga binurang video|Video yang dipadam dipulihkan
Video deleted from this process (demo)|បានលុបវីដេអូពីដំណើរការនេះ (សាកល្បង)|已从此工序删除视频（演示）|Đã xóa video khỏi công đoạn này (demo)|Binura ang video sa prosesong ito (demo)|Video dipadam daripada proses ini (demo)
studied in AI Motion from|បានសិក្សាក្នុង AI Motion ពី|在 AI Motion 中研究自|được nghiên cứu trong AI Motion từ|pinag-aralan sa AI Motion mula sa|dikaji dalam AI Motion daripada
cycles, mean|វដ្ត មធ្យម|个周期，平均|chu kỳ, trung bình|cycle, mean|kitaran, purata
+ 15% allowance.|+ ១៥% អនុញ្ញាត។|+ 15% 宽放。|+ 15% dư.|+ 15% allowance.|+ 15% elaun.
Polo|ប៉ូឡូ|Polo 衫|Polo|Polo|Polo
Tick one more video (PK) to compare|ធីកវីដេអូមួយទៀត (PK) ដើម្បីប្រៀបធៀប|再勾选一个视频（PK）即可对比|Chọn thêm một video (PK) để so sánh|Mag-tsek pa ng isang video (PK) para ikumpara|Tandakan satu lagi video (PK) untuk membanding
Every video is one work cycle the AI Motion engine (MediaPipe hand tracking) found in the station clips; cycle time = one Pick-to-Place rhythm. SMV = the Operation Library value when the operation is in it, otherwise the standard video's mean cycle + 15% allowance.|វីដេអូនីមួយៗ = វដ្តការងារមួយ ដែលម៉ាស៊ីន AI Motion (ការតាមដានដៃ MediaPipe) រកឃើញក្នុងឃ្លីបស្ថានីយ៍។ ពេលវដ្ត = ចង្វាក់មួយពី យក ដល់ ដាក់។ SMV = តម្លៃពីបណ្ណាល័យប្រតិបត្តិការ បើប្រតិបត្តិការមាននៅទីនោះ បើមិនមាន = មធ្យមវដ្តនៃវីដេអូស្តង់ដារ + ១៥%។|每个视频是 AI Motion 引擎（MediaPipe 手部追踪）在工位视频中找到的一个工作周期；周期时间 = 一次“拿料到放料”节奏。SMV = 工序库中的值（若该工序在库中），否则为标准视频平均周期 + 15% 宽放。|Mỗi video là một chu kỳ làm việc mà AI Motion (theo dõi tay MediaPipe) tìm thấy trong clip trạm; thời gian chu kỳ = một nhịp Lấy-đến-Đặt. SMV = giá trị trong Thư viện công đoạn nếu có công đoạn đó, nếu không thì chu kỳ trung bình của video chuẩn + 15%.|Bawat video ay isang work cycle na nakita ng AI Motion (MediaPipe hand tracking) sa station clip; cycle time = isang Pick-to-Place na ritmo. SMV = value sa Operation Library kung naroon ang operasyon, kung wala ay mean cycle ng standard video + 15% allowance.|Setiap video ialah satu kitaran kerja yang dikesan enjin AI Motion (penjejakan tangan MediaPipe) dalam klip stesen; masa kitaran = satu rentak Ambil-ke-Letak. SMV = nilai Pustaka Operasi jika operasi ada di situ, jika tidak purata kitaran video piawai + 15% elaun.
AI Motion study|ការសិក្សា AI Motion|AI Motion 研究|Nghiên cứu AI Motion|AI Motion study|Kajian AI Motion
Operation Library (from AI Motion study)|បណ្ណាល័យប្រតិបត្តិការ (ពីការសិក្សា AI Motion)|工序库（来自 AI Motion 研究）|Thư viện công đoạn (từ nghiên cứu AI Motion)|Operation Library (mula sa AI Motion study)|Pustaka Operasi (daripada kajian AI Motion)
Every video is one work cycle the AI Motion engine (MediaPipe hand tracking) found in the station clips; cycle time = one Pick-to-Place rhythm. SMV = the standard video's mean cycle + 15% allowance (the same value is in the Operation Library).|វីដេអូនីមួយៗ = វដ្តការងារមួយ ដែលម៉ាស៊ីន AI Motion (ការតាមដានដៃ MediaPipe) រកឃើញក្នុងឃ្លីបស្ថានីយ៍។ ពេលវដ្ត = ចង្វាក់មួយពី យក ដល់ ដាក់។ SMV = មធ្យមវដ្តនៃវីដេអូស្តង់ដារ + ១៥% (តម្លៃដូចគ្នានៅក្នុងបណ្ណាល័យប្រតិបត្តិការ)។|每个视频是 AI Motion 引擎（MediaPipe 手部追踪）在工位视频中找到的一个工作周期；周期时间 = 一次“拿料到放料”节奏。SMV = 标准视频平均周期 + 15% 宽放（工序库中为同一数值）。|Mỗi video là một chu kỳ làm việc mà AI Motion (theo dõi tay MediaPipe) tìm thấy trong clip trạm; thời gian chu kỳ = một nhịp Lấy-đến-Đặt. SMV = chu kỳ trung bình của video chuẩn + 15% (cùng giá trị trong Thư viện công đoạn).|Bawat video ay isang work cycle na nakita ng AI Motion (MediaPipe hand tracking) sa station clip; cycle time = isang Pick-to-Place na ritmo. SMV = mean cycle ng standard video + 15% allowance (pareho ang value sa Operation Library).|Setiap video ialah satu kitaran kerja yang dikesan enjin AI Motion (penjejakan tangan MediaPipe) dalam klip stesen; masa kitaran = satu rentak Ambil-ke-Letak. SMV = purata kitaran video piawai + 15% elaun (nilai yang sama dalam Pustaka Operasi).
Live AI|AI ផ្ទាល់|实时 AI|AI trực tiếp|Live AI|AI Langsung
# fps|# fps|# fps|# fps|# fps|# fps
fps analysed|fps បានវិភាគ|fps 已分析|fps đã phân tích|fps nasuri|fps dianalisis
# fps analysed|# fps បានវិភាគ|# fps 已分析|# fps đã phân tích|# fps nasuri|# fps dianalisis
Analyse on Browser|វិភាគលើកម្មវិធីរុករក|在浏览器中分析|Phân tích trên trình duyệt|Suriin sa Browser|Analisis dalam Pelayar
frame #/#|ស៊ុម #/#|帧 #/#|khung #/#|frame #/#|bingkai #/#
pass #|ជុំ #|第 # 遍|lượt #|pass #|laluan #
live camera|កាមេរ៉ាផ្ទាល់|实时摄像头|camera trực tiếp|live camera|kamera langsung
Saved study|ការសិក្សាបានរក្សាទុក|已保存的研究|Nghiên cứu đã lưu|Na-save na study|Kajian disimpan
Ready|រួចរាល់|就绪|Sẵn sàng|Handa|Sedia
Object AI|AI វត្ថុ|物体 AI|AI vật thể|Object AI|AI Objek
Hand AI|AI ដៃ|手部 AI|AI tay|Hand AI|AI Tangan
ON|បើក|开|BẬT|ON|HIDUP
OFF|បិទ|关|TẮT|OFF|MATI
Hand tracking active|ការតាមដានដៃកំពុងដំណើរការ|手部追踪中|Đang theo dõi tay|Aktibo ang hand tracking|Penjejakan tangan aktif
Objects seen|វត្ថុដែលឃើញ|识别到的物体|Vật thể thấy|Nakitang bagay|Objek dilihat
Tracking|កំពុងតាមដាន|追踪|Đang theo dõi|Tracking|Menjejak
R hand|ដៃស្តាំ|右手|tay phải|kanang kamay|tangan kanan
L hand|ដៃឆ្វេង|左手|tay trái|kaliwang kamay|tangan kiri
both hands|ដៃទាំងពីរ|双手|hai tay|dalawang kamay|kedua-dua tangan
No hands in frame|គ្មានដៃក្នុងស៊ុម|画面中无手|Không có tay trong khung|Walang kamay sa frame|Tiada tangan dalam bingkai
Needle: Active|ម្ជុល ៖ កំពុងដំណើរការ|针：工作中|Kim: Hoạt động|Karayom: Aktibo|Jarum: Aktif
Needle: Idle|ម្ជុល ៖ ទំនេរ|针：空闲|Kim: Rảnh|Karayom: Idle|Jarum: Melahu
Needle zone (drawn)|តំបន់ម្ជុល (គូរ)|针区（手绘）|Vùng kim (vẽ)|Needle zone (iginuhit)|Zon jarum (dilukis)
Work zone (auto)|តំបន់ការងារ (ស្វ័យប្រវត្តិ)|工作区（自动）|Vùng làm việc (tự động)|Work zone (auto)|Zon kerja (auto)
L/H idle|ដៃឆ្វេង ទំនេរ|左手 空闲|Tay trái rảnh|L/H idle|T/K melahu
R/H position|ដៃស្តាំ ដាក់ទីតាំង|右手 定位|Tay phải định vị|R/H position|T/K kedudukan
L/H position|ដៃឆ្វេង ដាក់ទីតាំង|左手 定位|Tay trái định vị|L/H position|T/K kedudukan
R/H idle|ដៃស្តាំ ទំនេរ|右手 空闲|Tay phải rảnh|R/H idle|T/K melahu
idle|ទំនេរ|空闲|rảnh|idle|melahu
position|ដាក់ទីតាំង|定位|định vị|posisyon|kedudukan
idle #s|ទំនេរ #វិ|空闲 #秒|rảnh #s|idle #s|melahu #s
ROWS|ជួរ|行|HÀNG|ROWS|BARIS
SEGMENTS|ផ្នែក|段|ĐOẠN|SEGMENTS|SEGMEN
Total #s|សរុប #វិ|合计 #秒|Tổng #s|Kabuuan #s|Jumlah #s
D Delay|D ពន្យារ|D 延迟|D Trễ|D Delay|D Kelewatan
TIME|ពេល|时间|THỜI GIAN|ORAS|MASA
[IDLE]|[ទំនេរ]|[空闲]|[RẢNH]|[IDLE]|[MELAHU]
IDLE|ទំនេរ|空闲|RẢNH|IDLE|MELAHU
util #%|ប្រើ #%|利用率 #%|sử dụng #%|util #%|guna #%
utilisation #%|អត្រាប្រើ #%|利用率 #%|tỷ lệ sử dụng #%|utilisation #%|penggunaan #%
AI DIAGNOSTIC SUGGESTION|សំណើវិនិច្ឆ័យ AI|AI 诊断建议|GỢI Ý CHẨN ĐOÁN AI|AI DIAGNOSTIC SUGGESTION|CADANGAN DIAGNOSTIK AI
PLACE|ដាក់|放置|ĐẶT|PLACE|LETAK
PICK|យក|拿取|LẤY|PICK|AMBIL
ADJUST|កែតម្រូវ|调整|CHỈNH|ADJUST|LARAS
DUR|រយៈពេល|时长|T.GIAN|DUR|TEMPOH
MIN / MAX|អប្បបរមា / អតិបរមា|最小 / 最大|MIN / MAX|MIN / MAX|MIN / MAKS
happy|រីករាយ|开心|vui|masaya|gembira
neutral|ធម្មតា|平静|bình thường|neutral|neutral
tired|អស់កម្លាំង|疲惫|mệt|pagod|letih
stressed|តានតឹង|紧张|căng thẳng|stressed|tertekan
angry|ខឹង|生气|giận|galit|marah
sad|ក្រៀមក្រំ|难过|buồn|malungkot|sedih
surprised|ភ្ញាក់ផ្អើល|惊讶|ngạc nhiên|nagulat|terkejut
Happy|រីករាយ|开心|Vui|Masaya|Gembira
Neutral|ធម្មតា|平静|Bình thường|Neutral|Neutral
Tired|អស់កម្លាំង|疲惫|Mệt|Pagod|Letih
Stressed|តានតឹង|紧张|Căng thẳng|Stressed|Tertekan
Angry|ខឹង|生气|Giận|Galit|Marah
on work /|កំពុងធ្វើការ /|专注工作 /|đang làm /|nasa trabaho /|sedang bekerja /
on work|កំពុងធ្វើការ|专注工作|đang làm|nasa trabaho|sedang bekerja
away (middle strip)|ងាកចេញ (ឆ្នូតកណ្តាល)|离开（中间条）|rời mắt (dải giữa)|away (gitnang strip)|beralih (jalur tengah)
looking away|មើលចេញ|看向别处|nhìn chỗ khác|nakatingin sa iba|memandang ke lain
looking up / away|មើលឡើង / ចេញ|抬头 / 看向别处|nhìn lên / đi chỗ khác|nakatingala / sa iba|memandang atas / ke lain
eyes closed|បិទភ្នែក|闭眼|nhắm mắt|nakapikit|mata tertutup
not in view|មិននៅក្នុងទិដ្ឋភាព|不在画面中|không trong khung|wala sa view|tiada dalam pandangan
fatigue #|អស់កម្លាំង #|疲劳 #|mệt mỏi #|pagod #|keletihan #
alert|ភ្ញាក់រលឹក|清醒|tỉnh táo|alerto|berjaga
watch|តាមដាន|留意|theo dõi|bantayan|awasi
alert (#)|ការជូនដំណឹង (#)|警报 (#)|cảnh báo (#)|alerto (#)|amaran (#)
head yaw #°|ក្បាលងាក #°|头部偏转 #°|đầu xoay #°|head yaw #°|kepala pusing #°
pitch #°|ក្បាលងើប #°|俯仰 #°|cúi/ngẩng #°|pitch #°|dongak #°
eyes #% closed|ភ្នែកបិទ #%|闭眼 #%|mắt nhắm #%|#% nakapikit|mata tertutup #%
Face not visible|មិនឃើញមុខ|看不到面部|Không thấy mặt|Hindi makita ang mukha|Wajah tidak kelihatan
Face not visible: #s|មិនឃើញមុខ ៖ #វិ|看不到面部：#秒|Không thấy mặt: #s|Hindi makita ang mukha: #s|Wajah tidak kelihatan: #s
ALERTS|ការជូនដំណឹង|警报|CẢNH BÁO|MGA ALERTO|AMARAN
walking|កំពុងដើរ|行走|đang đi|naglalakad|berjalan
lying|កំពុងដេក|躺卧|đang nằm|nakahiga|berbaring
standing|កំពុងឈរ|站立|đứng|nakatayo|berdiri
sitting|កំពុងអង្គុយ|坐着|ngồi|nakaupo|duduk
bending|កំពុងឱន|弯腰|cúi người|nakayuko|membongkok
standing #s|ឈរ #វិ|站立 #秒|đứng #s|nakatayo #s|berdiri #s
sitting #s|អង្គុយ #វិ|坐着 #秒|ngồi #s|nakaupo #s|duduk #s
walking #s|ដើរ #វិ|行走 #秒|đi #s|naglalakad #s|berjalan #s
bending #s|ឱន #វិ|弯腰 #秒|cúi #s|nakayuko #s|membongkok #s
Investigate|ស៊ើបអង្កេត|需调查|Cần điều tra|Imbestigahan|Siasat
Acceptable|អាចទទួលយកបាន|可接受|Chấp nhận được|Katanggap-tanggap|Boleh diterima
Change soon|ត្រូវផ្លាស់ប្តូរឆាប់ៗ|尽快改进|Sớm thay đổi|Baguhin agad|Ubah segera
Change now|ត្រូវផ្លាស់ប្តូរឥឡូវ|立即改进|Thay đổi ngay|Baguhin ngayon|Ubah sekarang
trunk #°|ដងខ្លួន #°|躯干 #°|thân #°|katawan #°|badan #°
neck #°|ក #°|颈部 #°|cổ #°|leeg #°|leher #°
avg RULA #|RULA មធ្យម #|平均 RULA #|RULA TB #|avg RULA #|purata RULA #
peak #|ខ្ពស់បំផុត #|峰值 #|đỉnh #|peak #|puncak #
at risk (≥#) #s|មានហានិភ័យ (≥#) #វិ|高风险 (≥#) #秒|rủi ro (≥#) #s|nasa panganib (≥#) #s|berisiko (≥#) #s
None. Alerts fire for bending longer than # s, RULA ≥ # held longer than # s, or a possible fall.|គ្មាន។ ការជូនដំណឹងកើតឡើងពេលឱនលើស # វិ RULA ≥ # លើស # វិ ឬអាចដួល។|无。弯腰超过 # 秒、RULA ≥ # 持续超过 # 秒或可能跌倒时会发出警报。|Không có. Cảnh báo khi cúi quá # giây, RULA ≥ # kéo dài quá # giây, hoặc có thể ngã.|Wala. May alerto kapag nakayuko nang higit # s, RULA ≥ # nang higit # s, o posibleng pagbagsak.|Tiada. Amaran apabila membongkok lebih # s, RULA ≥ # lebih # s, atau mungkin jatuh.
None. Alerts fire for eyes closed longer than # s and yawns.|គ្មាន។ ការជូនដំណឹងកើតឡើងពេលបិទភ្នែកលើស # វិ និងស្ងាប។|无。闭眼超过 # 秒或打哈欠时会发出警报。|Không có. Cảnh báo khi nhắm mắt quá # giây và ngáp.|Wala. May alerto kapag nakapikit nang higit # s at humihikab.|Tiada. Amaran apabila mata tertutup lebih # s dan menguap.
Saved study — press ▶ to analyse live|ការសិក្សាបានរក្សាទុក — ចុច ▶ ដើម្បីវិភាគផ្ទាល់|已保存的研究 — 按 ▶ 实时分析|Nghiên cứu đã lưu — bấm ▶ để phân tích trực tiếp|Na-save — pindutin ang ▶ para suriin|Kajian disimpan — tekan ▶ untuk analisis langsung
No face found.|រកមិនឃើញមុខ។|未找到面部。|Không tìm thấy mặt.|Walang nakitang mukha.|Tiada wajah ditemui.
# machines placed|ម៉ាស៊ីន # បានដាក់|已放置 # 台机器|# máy đã đặt|# makinang nailagay|# mesin diletak
# lines|# ខ្សែ|# 条产线|# chuyền|# linya|# talian
# operators|កម្មករ #|# 名操作工|# công nhân|# operator|# operator
SMV #|SMV #|SMV #|SMV #|SMV #|SMV #
machines by type|ម៉ាស៊ីនតាមប្រភេទ|按类型的机器|máy theo loại|makina ayon sa uri|mesin ikut jenis
Showing # configured items|បង្ហាញធាតុដែលបានកំណត់ #|显示 # 个已配置项|Hiển thị # mục đã cấu hình|Ipinapakita ang # item|Memaparkan # item
Standard Time|ពេលវេលាស្តង់ដារ|标准工时|Thời gian chuẩn|Standard Time|Masa Piawai
Quality|គុណភាព|质量|Chất lượng|Kalidad|Kualiti
Sewing LINE #|ខ្សែដេរ #|车缝 # 线|Chuyền may #|Sewing LINE #|Talian Jahitan #
LINE #|ខ្សែ #|# 线|CHUYỀN #|LINYA #|TALIAN #
Line #|ខ្សែ #|# 线|Chuyền #|Linya #|Talian #
Jan|មករា|1月|Th1|Ene|Jan
Feb|កុម្ភៈ|2月|Th2|Peb|Feb
Mar|មីនា|3月|Th3|Mar|Mac
Apr|មេសា|4月|Th4|Abr|Apr
May|ឧសភា|5月|Th5|May|Mei
Jun|មិថុនា|6月|Th6|Hun|Jun
Jul|កក្កដា|7月|Th7|Hul|Jul
Aug|សីហា|8月|Th8|Ago|Ogo
Sep|កញ្ញា|9月|Th9|Set|Sep
Oct|តុលា|10月|Th10|Okt|Okt
Nov|វិច្ឆិកា|11月|Th11|Nob|Nov
Dec|ធ្នូ|12月|Th12|Dis|Dis
CPM @#%|CPM @#%|CPM @#%|CPM @#%|CPM @#%|CPM @#%
Front|មុខ|前片|Thân trước|Harap|Depan
Sleeve|ដៃអាវ|袖子|Tay áo|Manggas|Lengan
Hem|ជាយ|下摆|Lai|Laylayan|Kelim
Label|ស្លាក|标签|Nhãn|Label|Label
Collar|កអាវ|领子|Cổ áo|Kuwelyo|Kolar
Pocket|ហោប៉ៅ|口袋|Túi|Bulsa|Poket
Hood|មួក|帽子|Mũ|Hood|Hud
Cuff|ចុងដៃ|袖口|Măng sét|Cuff|Kaf
Placket|បន្ទះឡាន|门襟|Nẹp|Placket|Plaket
Waistband|ខ្សែចង្កេះ|腰头|Cạp quần|Waistband|Ikat pinggang
Neck|ក|领口|Cổ|Leeg|Leher
(demo)|(សាកល្បង)|(演示)|(demo)|(demo)|(demo)
v# approved|កំណែ # បានអនុម័ត|v# 已批准|v# đã duyệt|v# aprubado|v# diluluskan
# ops|ប្រតិបត្តិការ #|# 道工序|# công đoạn|# ops|# operasi
Knit|ក្រណាត់ត្បាញ|针织|Dệt kim|Knit|Kait
Woven|ក្រណាត់តម្បាញ|梭织|Dệt thoi|Woven|Tenunan
Fleece|ក្រណាត់រោម|抓绒|Nỉ|Fleece|Bulu
round-neck T-shirt|អាវយឺតកមូល|圆领 T 恤|áo thun cổ tròn|round-neck T-shirt|kemeja-T leher bulat
stacked FOB build-up (USD)|ការបូកសរុប FOB ជាជង់ (USD)|FOB 叠加构成（USD）|cấu thành FOB xếp chồng (USD)|stacked FOB build-up (USD)|binaan FOB bertindan (USD)
Approved by|អនុម័តដោយ|批准人|Duyệt bởi|Inaprubahan ni|Diluluskan oleh
target # pcs/h (red line)|គោលដៅ # ដុំ/ម៉ោង (បន្ទាត់ក្រហម)|目标 # 件/时（红线）|mục tiêu # cái/giờ (đường đỏ)|target # pcs/h (pulang linya)|sasaran # helai/j (garis merah)
hourly output|ទិន្នផលប្រចាំម៉ោង|每小时产量|sản lượng theo giờ|output bawat oras|output sejam
of # target|នៃគោលដៅ #|/ 目标 #|của mục tiêu #|ng # target|daripada sasaran #
sorted, #% target (red line)|តម្រៀប គោលដៅ #% (បន្ទាត់ក្រហម)|已排序，目标 #%（红线）|đã sắp xếp, mục tiêu #% (đường đỏ)|naka-sort, #% target (pulang linya)|diisih, sasaran #% (garis merah)
Skill matrix|តារាងជំនាញ|技能矩阵|Ma trận kỹ năng|Skill matrix|Matriks kemahiran
day #|ថ្ងៃទី #|第 # 天|ngày #|araw #|hari #
#% of minutes|#% នៃនាទី|占分钟 #%|#% số phút|#% ng minuto|#% daripada minit
Thread break|ខ្សែអំបោះដាច់|断线|Đứt chỉ|Putol na sinulid|Benang putus
Needle break|ម្ជុលបាក់|断针|Gãy kim|Sirang karayom|Jarum patah
Machine breakdown|ម៉ាស៊ីនខូច|机器故障|Hỏng máy|Sira ng makina|Kerosakan mesin
Waiting for work|រង់ចាំការងារ|待料|Chờ việc|Naghihintay ng trabaho|Menunggu kerja
ST Video Library & Motion Analysis|បណ្ណាល័យវីដេអូ ST និងការវិភាគចលនា|ST 视频库与动作分析|Thư viện video ST & Phân tích chuyển động|ST Video Library at Motion Analysis|Pustaka Video ST & Analisis Gerakan
Open|បើក|打开|Mở|Buksan|Buka
IE Master data is unavailable right now. Please try again in a moment.|ទិន្នន័យ IE Master មិនមានពេលនេះទេ។ សូមសាកល្បងម្តងទៀតបន្តិចទៀត។|IE Master 数据暂不可用，请稍后重试。|Dữ liệu IE Master chưa có. Vui lòng thử lại sau.|Hindi available ang IE Master data. Subukan muli mamaya.|Data IE Master tiada sekarang. Cuba lagi sebentar.
IE Master|IE Master|IE 主数据|IE Master|IE Master|IE Master
Refresh|ផ្ទុកឡើងវិញ|刷新|Làm mới|I-refresh|Muat semula
Categories|ប្រភេទ|类别|Danh mục|Mga Kategorya|Kategori
Loading…|កំពុងផ្ទុក…|加载中…|Đang tải…|Naglo-load…|Memuatkan…
No operations.|គ្មានប្រតិបត្តិការ។|没有工序。|Không có công đoạn.|Walang operasyon.|Tiada operasi.
Pick a category.|ជ្រើសប្រភេទ។|请选择类别。|Chọn danh mục.|Pumili ng kategorya.|Pilih kategori.
Pick a garment type.|ជ្រើសប្រភេទសម្លៀកបំពាក់។|请选择服装类型。|Chọn loại hàng may.|Pumili ng uri ng damit.|Pilih jenis pakaian.
Garment type → category → operation.|ប្រភេទសម្លៀកបំពាក់ → ប្រភេទ → ប្រតិបត្តិការ។|服装类型 → 类别 → 工序。|Loại hàng → danh mục → công đoạn.|Uri ng damit → kategorya → operasyon.|Jenis pakaian → kategori → operasi.
Pick an operation to see its standard video, who has done it and the defect history.|ជ្រើសប្រតិបត្តិការដើម្បីមើលវីដេអូស្តង់ដារ អ្នកដែលធ្លាប់ធ្វើ និងប្រវត្តិកំហុស។|选择工序以查看标准视频、做过的人和疵点历史。|Chọn công đoạn để xem video chuẩn, ai đã làm và lịch sử lỗi.|Pumili ng operasyon para makita ang standard video, sino ang gumawa at defect history.|Pilih operasi untuk lihat video piawai, siapa pernah buat dan sejarah kecacatan.
Simulated factory data — operator codes only, no real person.|ទិន្នន័យរោងចក្រក្លែងធ្វើ — មានតែកូដកម្មករ គ្មានមនុស្សពិត។|模拟工厂数据 — 仅操作工代码，无真实人员。|Dữ liệu mô phỏng — chỉ mã công nhân, không có người thật.|Simulated na data — operator code lang, walang totoong tao.|Data kilang simulasi — kod operator sahaja, tiada orang sebenar.
Simulated factory data — no real customer, supplier or person.|ទិន្នន័យរោងចក្រក្លែងធ្វើ — គ្មានអតិថិជន អ្នកផ្គត់ផ្គង់ ឬមនុស្សពិត។|模拟工厂数据 — 无真实客户、供应商或人员。|Dữ liệu mô phỏng — không có khách hàng, NCC hay người thật.|Simulated na data — walang totoong customer, supplier o tao.|Data kilang simulasi — tiada pelanggan, pembekal atau orang sebenar.
garment type|ប្រភេទសម្លៀកបំពាក់|服装类型|loại hàng may|uri ng damit|jenis pakaian
category|ប្រភេទ|类别|danh mục|kategorya|kategori
operation|ប្រតិបត្តិការ|工序|công đoạn|operasyon|operasi
Garment kinds|ប្រភេទសម្លៀកបំពាក់|服装种类|Các loại hàng may|Mga uri ng damit|Jenis pakaian
Garment types|ប្រភេទសម្លៀកបំពាក់|服装类型|Loại hàng may|Mga uri ng damit|Jenis pakaian
Specifications|លក្ខណៈបច្ចេកទេស|规格|Thông số|Mga Espesipikasyon|Spesifikasi
# ops · SAM # · # videos|ប្រតិបត្តិការ # · SAM # · វីដេអូ #|# 道工序 · SAM # · # 个视频|# công đoạn · SAM # · # video|# ops · SAM # · # video|# operasi · SAM # · # video
# videos|វីដេអូ #|# 个视频|# video|# video|# video
Standard video|វីដេអូស្តង់ដារ|标准视频|Video chuẩn|Standard video|Video piawai
No standard video yet.|មិនទាន់មានវីដេអូស្តង់ដារ។|暂无标准视频。|Chưa có video chuẩn.|Wala pang standard video.|Belum ada video piawai.
Who has done it|អ្នកដែលធ្លាប់ធ្វើ|做过的人|Ai đã làm|Sino ang gumawa|Siapa pernah buat
best efficiency|ប្រសិទ្ធភាពល្អបំផុត|最佳效率|hiệu suất cao nhất|pinakamahusay na efficiency|kecekapan terbaik
grade #|ថ្នាក់ #|等级 #|bậc #|grade #|gred #
Nobody recorded on this operation yet.|មិនទាន់មានអ្នកកត់ត្រាលើប្រតិបត្តិការនេះ។|此工序暂无人员记录。|Chưa ai được ghi nhận cho công đoạn này.|Wala pang naitala sa operasyong ito.|Belum ada yang direkod untuk operasi ini.
Quality defect history|ប្រវត្តិកំហុសគុណភាព|质量疵点历史|Lịch sử lỗi chất lượng|Kasaysayan ng depekto|Sejarah kecacatan kualiti
Defect|កំហុស|疵点|Lỗi|Depekto|Kecacatan
Found at|រកឃើញនៅ|发现于|Phát hiện tại|Nakita sa|Ditemui di
No defects recorded on this operation.|គ្មានកំហុសកត់ត្រាលើប្រតិបត្តិការនេះ។|此工序无疵点记录。|Không có lỗi ghi nhận cho công đoạn này.|Walang naitalang depekto sa operasyong ito.|Tiada kecacatan direkod untuk operasi ini.
Method improvements|ការកែលម្អវិធីសាស្ត្រ|方法改进|Cải tiến phương pháp|Pagpapabuti ng paraan|Penambahbaikan kaedah
Change|ការផ្លាស់ប្តូរ|变更|Thay đổi|Pagbabago|Perubahan
SMV before|SMV មុន|改前 SMV|SMV trước|SMV bago|SMV sebelum
SMV after|SMV ក្រោយ|改后 SMV|SMV sau|SMV pagkatapos|SMV selepas
Operator|កម្មករ|操作工|Công nhân|Operator|Operator
Station|ស្ថានីយ៍|工位|Trạm|Istasyon|Stesen
Grade|ថ្នាក់|等级|Bậc|Grade|Gred
Efficiency %|ប្រសិទ្ធភាព %|效率 %|Hiệu suất %|Efficiency %|Kecekapan %
Pieces 30d|ដុំ ៣០ថ្ងៃ|30 天件数|Số cái 30 ngày|Piraso 30d|Helai 30h
Days 30d|ថ្ងៃ ៣០ថ្ងៃ|30 天天数|Số ngày 30 ngày|Araw 30d|Hari 30h
Last run|ដំណើរការចុងក្រោយ|最近一次|Lần chạy cuối|Huling run|Larian terakhir
30 days|៣០ ថ្ងៃ|30 天|30 ngày|30 araw|30 hari
IE Production Line Plan — construct the line layout|ផែនការខ្សែផលិតកម្ម IE — រៀបចំប្លង់ខ្សែ|IE 生产线计划 — 搭建产线布局|Kế hoạch chuyền IE — dựng bố trí chuyền|IE Production Line Plan — buuin ang line layout|Pelan Talian Pengeluaran IE — bina susun atur talian
Order / style|ការបញ្ជាទិញ / ម៉ូដ|订单 / 款式|Đơn / mã hàng|Order / style|Pesanan / gaya
How many workers?|កម្មករប៉ុន្មាននាក់?|需要多少工人？|Bao nhiêu công nhân?|Ilang manggagawa?|Berapa pekerja?
Divide the work|បែងចែកការងារ|分配工作|Chia công việc|Hatiin ang trabaho|Bahagikan kerja
Save draft|រក្សាទុកសេចក្តីព្រាង|保存草稿|Lưu nháp|I-save ang draft|Simpan draf
Confirm|បញ្ជាក់|确认|Xác nhận|Kumpirmahin|Sahkan
Workstations|ស្ថានីយ៍ការងារ|工位|Trạm làm việc|Mga Workstation|Stesen kerja
drag onto the line|អូសទៅលើខ្សែ|拖到产线上|kéo vào chuyền|i-drag sa linya|seret ke talian
Enter the worker count to divide the work.|បញ្ចូលចំនួនកម្មករដើម្បីបែងចែកការងារ។|输入工人数以分配工作。|Nhập số công nhân để chia việc.|Ilagay ang bilang ng manggagawa.|Masukkan bilangan pekerja untuk bahagikan kerja.
Machine palette|ផ្ទាំងម៉ាស៊ីន|机器面板|Bảng máy|Machine palette|Palet mesin
Scale view|ទិដ្ឋភាពតាមមាត្រដ្ឋាន|比例视图|Xem theo tỷ lệ|Scale view|Paparan skala
Fill from the suggestion|បំពេញពីសំណើ|按建议填充|Điền theo gợi ý|Punan mula sa mungkahi|Isi daripada cadangan
Not on the line yet:|មិនទាន់នៅលើខ្សែ ៖|尚未上线：|Chưa lên chuyền:|Wala pa sa linya:|Belum di talian:
Reload|ផ្ទុកឡើងវិញ|重新加载|Tải lại|I-reload|Muat semula
The line-planning view did not answer — try again in a moment.|ទិដ្ឋភាពផែនការខ្សែមិនឆ្លើយតប — សាកម្តងទៀតបន្តិចទៀត។|产线计划视图无响应 — 请稍后重试。|Màn hình kế hoạch chuyền không phản hồi — thử lại sau.|Hindi sumagot ang line-planning — subukan muli.|Paparan perancangan talian tidak menjawab — cuba lagi.
Confirmed — sent to the 4DP line plan and the mechanic line plan.|បានបញ្ជាក់ — បានផ្ញើទៅផែនការខ្សែ 4DP និងផែនការខ្សែជាងម៉ាស៊ីន។|已确认 — 已发送至 4DP 产线计划和机修产线计划。|Đã xác nhận — gửi sang kế hoạch chuyền 4DP và kế hoạch cơ khí.|Kumpirmado — ipinadala sa 4DP at mechanic line plan.|Disahkan — dihantar ke pelan talian 4DP dan mekanik.
Draft saved.|បានរក្សាទុកសេចក្តីព្រាង។|草稿已保存。|Đã lưu nháp.|Na-save ang draft.|Draf disimpan.
Not saved.|មិនបានរក្សាទុក។|未保存。|Chưa lưu.|Hindi na-save.|Tidak disimpan.
Saving is unavailable right now — the layout stays on this screen.|ការរក្សាទុកមិនអាចប្រើបានពេលនេះ — ប្លង់នៅលើអេក្រង់នេះ។|暂时无法保存 — 布局保留在此页面。|Hiện không lưu được — bố trí vẫn ở màn hình này.|Hindi makapag-save — nananatili ang layout dito.|Simpanan tiada sekarang — susun atur kekal di skrin ini.
pick an order|ជ្រើសការបញ្ជាទិញ|选择订单|chọn đơn|pumili ng order|pilih pesanan
Drag to move it along the line|អូសដើម្បីផ្លាស់ទីតាមខ្សែ|拖动以沿产线移动|Kéo để di chuyển dọc chuyền|I-drag para ilipat sa linya|Seret untuk alih sepanjang talian
off-line|ក្រៅខ្សែ|线外|ngoài chuyền|off-line|luar talian
LED light needed|ត្រូវការពន្លឺ LED|需要 LED 灯|Cần đèn LED|Kailangan ng LED|Lampu LED diperlukan
Total SAM|SAM សរុប|总 SAM|Tổng SAM|Kabuuang SAM|Jumlah SAM
Placed|បានដាក់|已放置|Đã đặt|Nailagay|Diletak
Sewing operators (direct)|កម្មករដេរ (ផ្ទាល់)|车缝操作工（直接）|Công nhân may (trực tiếp)|Sewing operators (direkta)|Operator jahitan (langsung)
# workers|កម្មករ #|# 名工人|# công nhân|# manggagawa|# pekerja
Quality, compliance|គុណភាព អនុលោមភាព|质量、合规|Chất lượng, tuân thủ|Kalidad, compliance|Kualiti, pematuhan
No checks on this study.|គ្មានការពិនិត្យលើការសិក្សានេះ។|此研究无检查项。|Không có kiểm tra trong nghiên cứu này.|Walang check sa study na ito.|Tiada semakan untuk kajian ini.
Sitting vs standing|អង្គុយ ធៀប ឈរ|坐 vs 站|Ngồi so với đứng|Nakaupo vs nakatayo|Duduk vs berdiri
Posture & ergonomics|ឥរិយាបថ និងអ៊ែហ្គោណូមិក|姿势与人体工学|Tư thế & công thái học|Postura at ergonomics|Postur & ergonomik
Posture score|ពិន្ទុឥរិយាបថ|姿势评分|Điểm tư thế|Posture score|Skor postur
Ergonomic risk|ហានិភ័យអ៊ែហ្គោណូមិក|人体工学风险|Rủi ro công thái học|Ergonomic risk|Risiko ergonomik
Attention by hour band|ការយកចិត្តទុកដាក់តាមម៉ោង|按时段的专注度|Mức tập trung theo khung giờ|Atensyon bawat oras|Perhatian ikut jalur jam
No hourly data on this line.|គ្មានទិន្នន័យប្រចាំម៉ោងលើខ្សែនេះ។|此产线无小时数据。|Không có dữ liệu theo giờ cho chuyền này.|Walang hourly data sa linyang ito.|Tiada data sejam untuk talian ini.
Attention, fatigue & mood|ការយកចិត្តទុកដាក់ ភាពនឿយហត់ និងអារម្មណ៍|专注、疲劳与情绪|Tập trung, mệt mỏi & tâm trạng|Atensyon, pagod at mood|Perhatian, keletihan & mood
Attention|ការយកចិត្តទុកដាក់|专注度|Tập trung|Atensyon|Perhatian
AVMA data is unavailable right now. Please try again in a moment.|ទិន្នន័យ AVMA មិនមានពេលនេះទេ។ សូមសាកម្តងទៀត។|AVMA 数据暂不可用，请稍后重试。|Dữ liệu AVMA chưa có. Vui lòng thử lại sau.|Hindi available ang AVMA data. Subukan muli.|Data AVMA tiada sekarang. Cuba lagi.
Station Time Study — SMV / SAM|ការសិក្សាពេលវេលាស្ថានីយ៍ — SMV / SAM|工位工时研究 — SMV / SAM|Nghiên cứu thời gian trạm — SMV / SAM|Station Time Study — SMV / SAM|Kajian Masa Stesen — SMV / SAM
Element model|គំរូធាតុ|元素模型|Mô hình thao tác|Element model|Model elemen
In-page split|បំបែកក្នុងទំព័រ|页内拆分|Chia trong trang|In-page split|Pecahan dalam halaman
Teach mode|របៀបបង្រៀន|教学模式|Chế độ dạy|Teach mode|Mod ajar
Line balance|តុល្យភាពខ្សែ|产线平衡|Cân bằng chuyền|Line balance|Imbangan talian
Camera|កាមេរ៉ា|摄像头|Camera|Camera|Kamera
Back cam|កាមេរ៉ាក្រោយ|后置摄像头|Camera sau|Back cam|Kamera belakang
Mirror L/R|ឆ្លុះឆ្វេង/ស្តាំ|左右镜像|Lật trái/phải|Mirror L/R|Cermin K/K
Custom zones|តំបន់ផ្ទាល់ខ្លួន|自定义区域|Vùng tùy chỉnh|Custom zones|Zon tersuai
Recorded study|ការសិក្សាដែលបានថត|已录制的研究|Nghiên cứu đã quay|Na-record na study|Kajian dirakam
people in frame|មនុស្សក្នុងស៊ុម|画面中人数|người trong khung|tao sa frame|orang dalam bingkai
studied|បានសិក្សា|已研究|đã nghiên cứu|napag-aralan|telah dikaji
not studied|មិនទាន់សិក្សា|未研究|chưa nghiên cứu|hindi pa napag-aralan|belum dikaji
Station & SMV study|ការសិក្សាស្ថានីយ៍ និង SMV|工位与 SMV 研究|Nghiên cứu trạm & SMV|Station at SMV study|Kajian stesen & SMV
Recent studies|ការសិក្សាថ្មីៗ|最近的研究|Nghiên cứu gần đây|Mga bagong study|Kajian terkini
No studies yet.|មិនទាន់មានការសិក្សា។|暂无研究。|Chưa có nghiên cứu.|Wala pang study.|Belum ada kajian.
Build with Yai Ai|បង្កើតជាមួយ Yai Ai|用 Yai Ai 生成|Tạo với Yai Ai|Build with Yai Ai|Bina dengan Yai Ai
of the video).|នៃវីដេអូ)។|占视频时长)。|của video).|ng video).|daripada video).
measured so far, updating as the video plays.|បានវាស់រហូតមកដល់ពេលនេះ ធ្វើបច្ចុប្បន្នភាពពេលវីដេអូចាក់។|个已测得，视频播放时持续更新。|đã đo đến giờ, cập nhật khi video phát.|nasukat na, nag-a-update habang tumutugtog ang video.|diukur setakat ini, dikemas kini semasa video dimainkan.
measured in the saved study.|បានវាស់ក្នុងការសិក្សាដែលបានរក្សាទុក។|个已在保存的研究中测得。|đã đo trong nghiên cứu đã lưu.|nasukat sa naka-save na study.|diukur dalam kajian tersimpan.
GSD counts the busier hand's value-added elements per cycle; idle / delay is the gap.|GSD រាប់ធាតុបន្ថែមតម្លៃរបស់ដៃដែលរវល់ជាងក្នុងមួយវដ្ត · ទំនេរ / ពន្យារ គឺជាគម្លាត។|GSD 统计每个周期中较忙那只手的增值要素；空闲 / 延迟即为差距。|GSD tính các thao tác tạo giá trị của tay bận hơn mỗi chu kỳ; rảnh / trễ là phần chênh.|Binibilang ng GSD ang value-added na galaw ng mas abalang kamay bawat cycle; ang idle / delay ang agwat.|GSD mengira elemen nilai tambah tangan yang lebih sibuk setiap kitaran; melahu / lewat ialah jurangnya.
Pick / Grasping Material (拿料)|យក / ចាប់វត្ថុធាតុ|拿料 / 抓取物料|Lấy / Cầm vật liệu|Kuha / Paghawak ng materyal|Ambil / Pegang bahan
Adjust / Fabric Aligning (对位)|តម្រឹម / តម្រឹមក្រណាត់|对位 / 布片对齐|Chỉnh / Căn vải|Ayos / Pag-align ng tela|Laras / Jajar fabrik
Sew / Sewing Stitch (车缝)|ដេរ / ថ្នេរដេរ|车缝 / 缝纫线迹|May / Đường may|Tahi / Pananahi|Jahit / Jahitan
Place / Disposing Output (放料)|ដាក់ / ដាក់ផលិតផលចេញ|放料 / 放置成品|Đặt / Đưa thành phẩm ra|Lapag / Paglalagay ng output|Letak / Keluarkan hasil
by|ដោយ|由|bởi|ni|oleh
machine|ម៉ាស៊ីន|机器|máy|makina|mesin
person|មនុស្ស|人|người|tao|orang
fabric|ក្រណាត់|面料|vải|tela|fabrik
carton|ប្រអប់|纸箱|thùng|karton|karton
scissors|កន្ត្រៃ|剪刀|kéo|gunting|gunting
bottle|ដប|瓶子|chai|bote|botol
cup|ពែង|杯子|cốc|tasa|cawan
chair|កៅអី|椅子|ghế|upuan|kerusi
cell phone|ទូរស័ព្ទ|手机|điện thoại|cellphone|telefon
handbag|កាបូប|手提包|túi xách|bag|beg tangan
L/H reach|ដៃឆ្វេង លាត|左手 伸手|Tay trái với|Kaliwa abot|T/K capai
L/H grasp|ដៃឆ្វេង ចាប់|左手 抓取|Tay trái cầm|Kaliwa hawak|T/K pegang
L/H move|ដៃឆ្វេង ផ្លាស់ទី|左手 移动|Tay trái di chuyển|Kaliwa galaw|T/K gerak
L/H guide|ដៃឆ្វេង ណែនាំក្រណាត់|左手 导布|Tay trái dẫn vải|Kaliwa gabay|T/K pandu
L/H hold|ដៃឆ្វេង កាន់|左手 握持|Tay trái giữ|Kaliwa hawak|T/K tahan
L/H inspect|ដៃឆ្វេង ពិនិត្យ|左手 检查|Tay trái kiểm tra|Kaliwa suri|T/K periksa
L/H release|ដៃឆ្វេង លែង|左手 放开|Tay trái thả|Kaliwa bitaw|T/K lepas
R/H reach|ដៃស្តាំ លាត|右手 伸手|Tay phải với|Kanan abot|T/Kn capai
R/H grasp|ដៃស្តាំ ចាប់|右手 抓取|Tay phải cầm|Kanan hawak|T/Kn pegang
R/H move|ដៃស្តាំ ផ្លាស់ទី|右手 移动|Tay phải di chuyển|Kanan galaw|T/Kn gerak
R/H guide|ដៃស្តាំ ណែនាំក្រណាត់|右手 导布|Tay phải dẫn vải|Kanan gabay|T/Kn pandu
R/H hold|ដៃស្តាំ កាន់|右手 握持|Tay phải giữ|Kanan hawak|T/Kn tahan
R/H inspect|ដៃស្តាំ ពិនិត្យ|右手 检查|Tay phải kiểm tra|Kanan suri|T/Kn periksa
R/H release|ដៃស្តាំ លែង|右手 放开|Tay phải thả|Kanan bitaw|T/Kn lepas
on|នៅ|于|vào|noong|pada
L/H|ដៃឆ្វេង|左手|Tay trái|Kaliwa|T/K
R/H|ដៃស្តាំ|右手|Tay phải|Kanan|T/Kn
reach|លាត|伸手|với|abot|capai
grasp|ចាប់|抓取|cầm|hawak|pegang
move|ផ្លាស់ទី|移动|di chuyển|galaw|gerak
guide|ណែនាំក្រណាត់|导布|dẫn vải|gabay|pandu
release|លែង|放开|thả|bitaw|lepas
computer|កុំព្យូទ័រ|电脑车|máy vi tính|computer|komputer
Demo for training — TEST FACTORY CO LTD, made-up styles and people.|សាកល្បងសម្រាប់បណ្តុះបណ្តាល — TEST FACTORY CO LTD ម៉ូដ និងមនុស្សប្រឌិត។|培训演示 — TEST FACTORY CO LTD，款式与人员均为虚构。|Demo đào tạo — TEST FACTORY CO LTD, mã hàng và người đều giả lập.|Demo para sa training — TEST FACTORY CO LTD, gawa-gawang style at tao.|Demo latihan — TEST FACTORY CO LTD, gaya dan orang rekaan.
Live · TEST FACTORY demo|ដំណើរការ · សាកល្បង TEST FACTORY|已上线 · TEST FACTORY 演示|Đang chạy · demo TEST FACTORY|Live · demo ng TEST FACTORY|Langsung · demo TEST FACTORY
Critical path (T&A)|ផ្លូវសំខាន់ (T&A)|关键路径 (T&A)|Đường găng (T&A)|Critical path (T&A)|Laluan kritikal (T&A)
Cost per minute|ថ្លៃដើមក្នុងមួយនាទី|每分钟成本|Chi phí mỗi phút|Gastos bawat minuto|Kos seminit
CPM — Critical Path Management|CPM — ការគ្រប់គ្រងផ្លូវសំខាន់|CPM — 关键路径管理|CPM — Quản lý đường găng|CPM — Pamamahala ng critical path|CPM — Pengurusan laluan kritikal
CPM — Critical Path|CPM — ផ្លូវសំខាន់|CPM — 关键路径|CPM — Đường găng|CPM — Critical path|CPM — Laluan kritikal
Orders tracked|ការបញ្ជាទិញដែលតាមដាន|跟踪订单|Đơn hàng theo dõi|Mga order na sinusubaybayan|Pesanan dijejak
forecast after ship date|ព្យាករណ៍ក្រោយថ្ងៃដឹកជញ្ជូន|预计晚于船期|dự báo sau ngày giao|tantiya ay lampas sa ship date|ramalan selepas tarikh penghantaran
Tasks late now|ការងារយឺតឥឡូវ|当前延误任务|Công việc đang trễ|Mga gawaing late ngayon|Tugas lewat sekarang
Next ex-factory|ចេញពីរោងចក្របន្ទាប់|下一个出厂|Xuất xưởng kế tiếp|Susunod na ex-factory|Keluar kilang seterusnya
Orders|ការបញ្ជាទិញ|订单|Đơn hàng|Mga order|Pesanan
Order|ការបញ្ជាទិញ|订单|Đơn hàng|Order|Pesanan
Ship date|ថ្ងៃដឹកជញ្ជូន|船期|Ngày giao hàng|Ship date|Tarikh penghantaran
Forecast ex-factory|ព្យាករណ៍ចេញពីរោងចក្រ|预计出厂|Dự báo xuất xưởng|Tantiyang ex-factory|Ramalan keluar kilang
on time|ទាន់ពេល|准时|đúng hạn|on time|tepat masa
Shipped|បានដឹកជញ្ជូន|已出货|Đã giao|Naipadala na|Telah dihantar
Fabric in-house|ក្រណាត់មកដល់រោងចក្រ|面料到厂|Vải về xưởng|Dumating ang tela|Fabrik tiba di kilang
Trims in-house|គ្រឿងបន្សំមកដល់រោងចក្រ|辅料到厂|Phụ liệu về xưởng|Dumating ang trims|Aksesori tiba di kilang
PP sample|គំរូ PP|产前样|Mẫu PP|PP sample|Sampel PP
PP meeting|ប្រជុំ PP|产前会|Họp PP|PP meeting|Mesyuarat PP
Inline inspection|ត្រួតពិនិត្យលើខ្សែ|中查|Kiểm tra trên chuyền|Inline na inspeksyon|Pemeriksaan dalam talian
Final inspection|ត្រួតពិនិត្យចុងក្រោយ|尾查|Kiểm tra cuối|Final na inspeksyon|Pemeriksaan akhir
Ex-factory|ចេញពីរោងចក្រ|出厂|Xuất xưởng|Ex-factory|Keluar kilang
Done|រួចរាល់|完成|Xong|Tapos|Selesai
In progress|កំពុងដំណើរការ|进行中|Đang làm|Ginagawa|Dalam proses
Not started|មិនទាន់ចាប់ផ្តើម|未开始|Chưa bắt đầu|Hindi pa nasimulan|Belum bermula
critical|សំខាន់|关键|găng|kritikal|kritikal
clear my dates|លុបកាលបរិច្ឆេទរបស់ខ្ញុំ|清除我的日期|xóa ngày của tôi|burahin ang aking mga petsa|kosongkan tarikh saya
Critical path:|ផ្លូវសំខាន់៖|关键路径：|Đường găng:|Critical path:|Laluan kritikal:
Loading plan — 7 sewing lines, next 4 weeks|ផែនការផ្ទុកការងារ — ខ្សែដេរ 7 សប្តាហ៍ 4 ខាងមុខ|排产计划 — 7 条缝纫线，未来 4 周|Kế hoạch phân chuyền — 7 chuyền may, 4 tuần tới|Loading plan — 7 sewing line, susunod na 4 linggo|Pelan muatan — 7 talian jahitan, 4 minggu akan datang
drag a bar to another line to re-plan · red = finishes after the ship date|អូសរបារទៅខ្សែផ្សេងដើម្បីរៀបចំផែនការឡើងវិញ · ក្រហម = បញ្ចប់ក្រោយថ្ងៃដឹកជញ្ជូន|把条拖到其他产线重新排产 · 红色 = 晚于船期完成|kéo thanh sang chuyền khác để xếp lại · đỏ = xong sau ngày giao|i-drag ang bar sa ibang line para mag-replan · pula = tapos lampas sa ship date|seret bar ke talian lain untuk merancang semula · merah = siap selepas tarikh penghantaran
Reset plan|កំណត់ផែនការឡើងវិញ|重置计划|Đặt lại kế hoạch|I-reset ang plano|Set semula pelan
all on time|ទាន់ពេលទាំងអស់|全部准时|tất cả đúng hạn|lahat on time|semua tepat masa
loaded|បានផ្ទុក|负荷|tải|naka-load|dimuatkan
Move to line|ផ្លាស់ទៅខ្សែ|移到产线|Chuyển sang chuyền|Ilipat sa line|Pindah ke talian
Save costing|រក្សាទុកថ្លៃដើម|保存成本|Lưu giá thành|I-save ang costing|Simpan kos
Reset to standard|កំណត់ទៅស្តង់ដារវិញ|恢复标准|Về mặc định|Ibalik sa standard|Set semula ke piawai
Reset all|កំណត់ទាំងអស់ឡើងវិញ|全部重置|Đặt lại tất cả|I-reset lahat|Set semula semua
Fabric price (USD / kg)|តម្លៃក្រណាត់ (USD / គ.ក)|面料单价 (USD / kg)|Giá vải (USD / kg)|Presyo ng tela (USD / kg)|Harga fabrik (USD / kg)
Consumption (kg / dozen)|ការប្រើប្រាស់ (គ.ក / ឡូ)|单耗 (kg / 打)|Định mức (kg / tá)|Konsumo (kg / dosena)|Penggunaan (kg / dozen)
Trims (USD / pc)|គ្រឿងបន្សំ (USD / ដុំ)|辅料 (USD / 件)|Phụ liệu (USD / chiếc)|Trims (USD / piraso)|Aksesori (USD / helai)
Effective CPM (USD / min)|CPM ជាក់ស្តែង (USD / នាទី)|实际每分钟成本 (USD / 分)|CPM thực tế (USD / phút)|Epektibong CPM (USD / min)|CPM berkesan (USD / min)
Overhead %|% ចំណាយទូទៅ|管理费 %|% chi phí chung|% overhead|% overhed
Profit %|% ប្រាក់ចំណេញ|利润 %|% lợi nhuận|% tubo|% untung
Buyer price (USD / pc)|តម្លៃអ្នកទិញ (USD / ដុំ)|客户价 (USD / 件)|Giá khách hàng (USD / chiếc)|Presyo ng buyer (USD / piraso)|Harga pembeli (USD / helai)
edited|បានកែ|已修改|đã sửa|na-edit|disunting
Log stoppage|កត់ត្រាការឈប់|登记停机|Ghi dừng máy|Mag-log ng hinto|Log henti
Log a stoppage|កត់ត្រាការឈប់មួយ|登记一次停机|Ghi một lần dừng máy|Mag-log ng isang hinto|Log satu hentian
Edit stoppage|កែការឈប់|编辑停机|Sửa dừng máy|I-edit ang hinto|Sunting hentian
Minutes lost by line|នាទីបាត់បង់តាមខ្សែ|各产线损失分钟|Phút mất theo chuyền|Nawalang minuto bawat line|Minit hilang mengikut talian
Station · machine (YTM)|ស្ថានីយ · ម៉ាស៊ីន (YTM)|工位 · 机器 (YTM)|Trạm · máy (YTM)|Istasyon · makina (YTM)|Stesen · mesin (YTM)
Machine (YTM)|ម៉ាស៊ីន (YTM)|机器 (YTM)|Máy (YTM)|Makina (YTM)|Mesin (YTM)
Save changes|រក្សាទុកការផ្លាស់ប្តូរ|保存修改|Lưu thay đổi|I-save ang mga pagbabago|Simpan perubahan
Waiting for trims|រង់ចាំគ្រឿងបន្សំ|等辅料|Chờ phụ liệu|Naghihintay ng trims|Menunggu aksesori
No feeding (waiting cut panels)|គ្មានការផ្គត់ផ្គង់ (រង់ចាំបន្ទះកាត់)|无供料 (等裁片)|Không có hàng (chờ bán thành phẩm)|Walang feeding (naghihintay ng cut panels)|Tiada bekalan (menunggu panel potongan)
Slow-learner alerts|ការជូនដំណឹងអ្នករៀនយឺត|学习慢预警|Cảnh báo học chậm|Alerto sa mabagal matuto|Amaran pelajar lambat
more than 5 points behind the standard curve|យឺតជាងខ្សែកោងស្តង់ដារលើស 5 ពិន្ទុ|落后标准曲线 5 个百分点以上|chậm hơn đường chuẩn trên 5 điểm|higit 5 puntos sa likod ng standard curve|lebih 5 mata di belakang lengkung piawai
By operation|តាមប្រតិបត្តិការ|按工序|Theo công đoạn|Ayon sa operasyon|Mengikut operasi
average points vs the curve|ពិន្ទុមធ្យមធៀបនឹងខ្សែកោង|与曲线的平均差|điểm trung bình so với đường cong|average na puntos kumpara sa curve|purata mata berbanding lengkung
New ops|ប្រតិបត្តិករថ្មី|新员工|Công nhân mới|Bagong operator|Operator baharu
Everyone is on or above the curve.|ម្នាក់ៗស្ថិតលើ ឬលើសខ្សែកោង។|所有人都在曲线上或以上。|Mọi người đều đạt hoặc vượt đường cong.|Lahat ay nasa o lampas sa curve.|Semua orang pada atau melebihi lengkung.
Cost / standard minute|ថ្លៃដើម / នាទីស្តង់ដារ|每标准分钟成本|Chi phí / phút chuẩn|Gastos / standard minute|Kos / minit piawai
Total cost — 6-month trend|ថ្លៃដើមសរុប — និន្នាការ 6 ខែ|总成本 — 6 个月趋势|Tổng chi phí — xu hướng 6 tháng|Kabuuang gastos — trend ng 6 buwan|Jumlah kos — trend 6 bulan
Cost per standard minute — trend|ថ្លៃដើមក្នុងមួយនាទីស្តង់ដារ — និន្នាការ|每标准分钟成本 — 趋势|Chi phí mỗi phút chuẩn — xu hướng|Gastos bawat standard minute — trend|Kos seminit piawai — trend
Surplus|លើស|富余|Dư|Sobra|Lebihan
Have / need by type|មាន / ត្រូវការ តាមប្រភេទ|现有 / 需要（按类型）|Có / cần theo loại|Mayroon / kailangan ayon sa uri|Ada / perlu mengikut jenis
Play the story|ចាក់រឿងណែនាំ|播放讲解|Xem hướng dẫn|I-play ang kuwento|Mainkan cerita
Four steps of a style|ជំហាន ៤ នៃម៉ូដ|款式四步|Bốn bước của mã hàng|Apat na hakbang ng estilo|Empat langkah gaya
Guided story|រឿងណែនាំ|引导讲解|Câu chuyện hướng dẫn|Gabay na kuwento|Cerita berpandu
Sample approved|គំរូត្រូវបានអនុម័ត|样衣已批准|Mẫu đã duyệt|Aprobado ang sample|Sampel diluluskan
Round # of #|ជុំទី # នៃ #|第 # 轮，共 # 轮|Vòng # / #|Round # ng #|Pusingan # daripada #
$# a piece|$# ក្នុងមួយផលិតផល|每件 $#|$# mỗi sản phẩm|$# bawat piraso|$# sehelai
Functions|មុខងារ|工序功能|Chức năng|Mga function|Fungsi
Needs # more workers|ត្រូវការកម្មករ # នាក់ទៀត|还需 # 名工人|Cần thêm # công nhân|Kailangan pa ng # manggagawa|Perlu # pekerja lagi
Sample rounds|ជុំធ្វើគំរូ|样衣轮次|Các vòng mẫu|Mga round ng sample|Pusingan sampel
Cost of ten stages|ថ្លៃដើម ១០ វគ្គ|十个工段成本|Chi phí mười công đoạn|Gastos ng sampung yugto|Kos sepuluh peringkat
Sewing analysis|វិភាគការដេរ|缝制分析|Phân tích may|Pagsusuri ng tahi|Analisis jahitan
Stages and functions|វគ្គ និងមុខងារ|工段与功能|Công đoạn và chức năng|Mga yugto at function|Peringkat dan fungsi
Operations by style|ប្រតិបត្តិការតាមម៉ូដ|按款式的工序|Công đoạn theo mã hàng|Operasyon ayon sa estilo|Operasi mengikut gaya
People for the target|មនុស្សសម្រាប់គោលដៅ|目标所需人数|Số người cho mục tiêu|Tao para sa target|Orang untuk sasaran
Whole day balance|តុល្យភាពពេញមួយថ្ងៃ|全天平衡|Cân bằng cả ngày|Balanse ng buong araw|Imbangan sehari penuh
Whole day balance and Machine Layout|តុល្យភាពពេញមួយថ្ងៃ និងប្លង់ម៉ាស៊ីន|全天平衡与机器布局|Cân bằng cả ngày và bố trí máy|Balanse ng araw at Machine Layout|Imbangan sehari dan susun atur mesin
Merchandise|ផ្នែកទំនិញ|跟单部|Phòng đơn hàng|Merchandise|Merchandise
Sample room|បន្ទប់គំរូ|样衣间|Phòng mẫu|Sample room|Bilik sampel
Buyer documents|ឯកសាររបស់អ្នកទិញ|买家资料|Tài liệu của khách|Dokumento ng buyer|Dokumen pembeli
The buyer sends the style, the measurements and what the sample must look like.|អ្នកទិញផ្ញើម៉ូដ រង្វាស់ និងរូបរាងដែលគំរូត្រូវមាន។|买家发来款式、尺寸和样衣要求。|Khách gửi mã hàng, thông số và yêu cầu của mẫu.|Ipinapadala ng buyer ang estilo, sukat at itsura ng sample.|Pembeli menghantar gaya, ukuran dan rupa sampel.
Sample order and materials|បញ្ជាគំរូ និងសម្ភារៈ|样衣单与物料|Lệnh mẫu và nguyên liệu|Order ng sample at materyales|Pesanan sampel dan bahan
Merchandise writes the sample order and the list of materials.|ផ្នែកទំនិញសរសេរបញ្ជាគំរូ និងបញ្ជីសម្ភារៈ។|跟单部填写样衣单和物料清单。|Phòng đơn hàng viết lệnh mẫu và danh sách nguyên liệu.|Isinusulat ng Merchandise ang order ng sample at listahan ng materyales.|Merchandise menulis pesanan sampel dan senarai bahan.
Fabric to the cutting table|ក្រណាត់ទៅតុកាត់|面料送裁床|Vải ra bàn cắt|Tela sa mesa ng cutting|Kain ke meja potong
The sample room gives out the fabric and the trims.|បន្ទប់គំរូបើកក្រណាត់ និងគ្រឿងបន្សំ។|样衣间发放面料和辅料。|Phòng mẫu phát vải và phụ liệu.|Ibinibigay ng sample room ang tela at trims.|Bilik sampel mengeluarkan kain dan aksesori.
Pattern and cutting|ពុម្ព និងការកាត់|纸样与裁剪|Rập và cắt|Pattern at cutting|Corak dan potongan
The pattern is made and the sample panels are cut.|ធ្វើពុម្ព ហើយកាត់បំណែកគំរូ។|制作纸样并裁剪样衣裁片。|Làm rập và cắt chi tiết mẫu.|Ginagawa ang pattern at kinukut ang mga panel.|Corak dibuat dan panel sampel dipotong.
Sample sewing|ដេរគំរូ|样衣缝制|May mẫu|Pagtahi ng sample|Jahit sampel
The sample is sewn. IE writes down the operations and their time.|ដេរគំរូ។ IE កត់ត្រាប្រតិបត្តិការ និងពេលវេលា។|缝制样衣，IE 记录工序和时间。|May mẫu. IE ghi lại công đoạn và thời gian.|Tinatahi ang sample. Itinatala ng IE ang operasyon at oras.|Sampel dijahit. IE mencatat operasi dan masanya.
QA sample check|QA ពិនិត្យគំរូ|QA 样衣检查|QA kiểm tra mẫu|QA check ng sample|Semakan sampel QA
QA measures the sample against the buyer's sheet.|QA វាស់គំរូធៀបនឹងតារាងរបស់អ្នកទិញ។|QA 按买家尺寸表测量样衣。|QA đo mẫu theo bảng của khách.|Sinusukat ng QA ang sample ayon sa sheet ng buyer.|QA mengukur sampel mengikut helaian pembeli.
Send to the buyer|ផ្ញើទៅអ្នកទិញ|寄给买家|Gửi cho khách|Ipadala sa buyer|Hantar kepada pembeli
Merchandise sends the sample and its documents to the buyer.|ផ្នែកទំនិញផ្ញើគំរូ និងឯកសារទៅអ្នកទិញ។|跟单部把样衣和资料寄给买家。|Phòng đơn hàng gửi mẫu và tài liệu cho khách.|Ipinapadala ng Merchandise ang sample at dokumento sa buyer.|Merchandise menghantar sampel dan dokumen kepada pembeli.
Buyer comments|មតិអ្នកទិញ|买家意见|Ý kiến của khách|Komento ng buyer|Komen pembeli
The buyer looks at the sample and answers.|អ្នកទិញមើលគំរូ ហើយឆ្លើយតប។|买家查看样衣并回复。|Khách xem mẫu và trả lời.|Tinitingnan ng buyer ang sample at sumasagot.|Pembeli melihat sampel dan menjawab.
Proto sample|គំរូដំបូង|初样|Mẫu proto|Proto sample|Sampel proto
Fit sample|គំរូសាកទំហំ|试身样|Mẫu fit|Fit sample|Sampel fit
Pre-production sample|គំរូមុនផលិត|产前样|Mẫu trước sản xuất|Pre-production sample|Sampel praproduksi
Style drawing|គំនូរម៉ូដ|款式图|Bản vẽ mã hàng|Drowing ng estilo|Lukisan gaya
Stitching details|ព័ត៌មានថ្នេរ|车缝要求|Chi tiết đường may|Detalye ng tahi|Butiran jahitan
Thread colours|ពណ៌អំបោះ|线色|Màu chỉ|Kulay ng sinulid|Warna benang
Fabric details|ព័ត៌មានក្រណាត់|面料资料|Chi tiết vải|Detalye ng tela|Butiran kain
Sample quantity|ចំនួនគំរូ|样衣数量|Số lượng mẫu|Dami ng sample|Kuantiti sampel
Measurement sheet|តារាងរង្វាស់|尺寸表|Bảng thông số|Sheet ng sukat|Helaian ukuran
The waist is too tight. Make it 1 cm wider.|ចង្កេះតឹងពេក។ ធ្វើឱ្យធំជាង 1 cm។|腰围太紧，请放宽 1 cm。|Eo quá chật. Nới rộng 1 cm.|Masikip ang baywang. Luwagan ng 1 cm.|Pinggang terlalu ketat. Lebarkan 1 cm.
The neck is too tight. Make it 1 cm wider.|កតឹងពេក។ ធ្វើឱ្យធំជាង 1 cm។|领口太紧，请放宽 1 cm。|Cổ quá chật. Nới rộng 1 cm.|Masikip ang leeg. Luwagan ng 1 cm.|Leher terlalu ketat. Lebarkan 1 cm.
Use two needles on the bottom hem.|ប្រើម្ជុលពីរនៅជាយក្រោម។|下摆请用双针。|Dùng hai kim ở lai áo.|Gumamit ng dalawang karayom sa laylayan.|Guna dua jarum pada kelim bawah.
The sample is good. Go to production.|គំរូល្អ។ ចូលផលិតកម្ម។|样衣合格，可以投产。|Mẫu tốt. Đưa vào sản xuất.|Maayos ang sample. Ituloy sa produksyon.|Sampel baik. Teruskan pengeluaran.
Chest width|ទទឹងទ្រូង|胸宽|Rộng ngực|Lapad ng dibdib|Lebar dada
Body length|ប្រវែងខ្លួន|衣长|Dài áo|Haba ng katawan|Panjang badan
Shoulder width|ទទឹងស្មា|肩宽|Rộng vai|Lapad ng balikat|Lebar bahu
Sleeve length|ប្រវែងដៃ|袖长|Dài tay|Haba ng manggas|Panjang lengan
Neck width|ទទឹងក|领宽|Rộng cổ|Lapad ng leeg|Lebar leher
Bottom width|ទទឹងជាយ|下摆宽|Rộng lai|Lapad ng laylayan|Lebar bawah
Waist width|ទទឹងចង្កេះ|腰宽|Rộng eo|Lapad ng baywang|Lebar pinggang
Hip width|ទទឹងត្រគាក|臀宽|Rộng mông|Lapad ng balakang|Lebar pinggul
Thigh width|ទទឹងភ្លៅ|腿宽|Rộng đùi|Lapad ng hita|Lebar paha
Inside leg|ប្រវែងជើងក្នុង|内长|Dài đùi trong|Haba ng inseam|Panjang dalam kaki
Leg opening|មាត់ជើង|脚口|Rộng ống|Bukas ng laylayan|Bukaan kaki
Front rise|ប្រវែងមុខលើ|前浪|Đáy trước|Front rise|Rise depan
Main fabric|ក្រណាត់មេ|主面料|Vải chính|Pangunahing tela|Kain utama
Matched to the fabric|ត្រូវនឹងពណ៌ក្រណាត់|配面料颜色|Theo màu vải|Tugma sa tela|Sepadan dengan kain
Main label|ស្លាកមេ|主唛|Nhãn chính|Pangunahing label|Label utama
Buyer label|ស្លាកអ្នកទិញ|买家商标|Nhãn của khách|Label ng buyer|Label pembeli
Polybag|ថង់ប្លាស្ទិក|胶袋|Túi nilon|Polybag|Beg plastik
One a piece|មួយក្នុងមួយផលិតផល|每件一个|Một cái mỗi sản phẩm|Isa bawat piraso|Satu sehelai
Buttons|ឡេវ|纽扣|Nút|Mga butones|Butang
3 and 1 spare|3 និងបម្រុង 1|3 颗另加 1 颗备用|3 và 1 dự phòng|3 at 1 reserba|3 dan 1 simpanan
Zipper|រ៉ូត|拉链|Dây kéo|Zipper|Zip
Front zipper|រ៉ូតខាងមុខ|前拉链|Dây kéo trước|Zipper sa harap|Zip hadapan
Back to the current step|ត្រឡប់ទៅជំហានបច្ចុប្បន្ន|回到当前步骤|Về bước hiện tại|Bumalik sa kasalukuyang hakbang|Kembali ke langkah semasa
Start again from round 1|ចាប់ផ្តើមឡើងវិញពីជុំទី 1|从第 1 轮重新开始|Bắt đầu lại từ vòng 1|Magsimula muli sa round 1|Mula semula dari pusingan 1
Fix and sew again|កែ ហើយដេរឡើងវិញ|修改并重新缝制|Sửa và may lại|Ayusin at tahiin muli|Baiki dan jahit semula
Buyer asks for a change|អ្នកទិញសុំកែ|买家要求修改|Khách yêu cầu sửa|Humihingi ng pagbabago ang buyer|Pembeli minta perubahan
Buyer approves|អ្នកទិញអនុម័ត|买家批准|Khách duyệt|Aprobado ng buyer|Pembeli meluluskan
Next step|ជំហានបន្ទាប់|下一步|Bước tiếp theo|Susunod na hakbang|Langkah seterusnya
Buyer's change|ការកែរបស់អ្នកទិញ|买家修改|Yêu cầu sửa của khách|Pagbabago ng buyer|Perubahan pembeli
Amounts are for one piece.|ចំនួនគឺសម្រាប់មួយផលិតផល។|用量为每件。|Số lượng cho một sản phẩm.|Para sa isang piraso ang dami.|Jumlah untuk sehelai.
Measuring point|ចំណុចវាស់|测量点|Điểm đo|Punto ng sukat|Titik ukuran
Buyer's size|ទំហំអ្នកទិញ|买家尺寸|Thông số khách|Sukat ng buyer|Saiz pembeli
Allowed|អនុញ្ញាត|允许误差|Cho phép|Pinapayagan|Dibenarkan
Sample|គំរូ|样衣|Mẫu|Sample|Sampel
Too small|តូចពេក|偏小|Quá nhỏ|Masyadong maliit|Terlalu kecil
Not ready for the buyer. Fix the size and sew it again.|មិនទាន់រួចសម្រាប់អ្នកទិញទេ។ កែទំហំ ហើយដេរឡើងវិញ។|还不能寄给买家。请修改尺寸并重新缝制。|Chưa gửi khách được. Sửa kích thước và may lại.|Hindi pa handa para sa buyer. Ayusin ang sukat at tahiin muli.|Belum sedia untuk pembeli. Betulkan saiz dan jahit semula.
All sizes are right. The sample can go to the buyer.|ទំហំទាំងអស់ត្រឹមត្រូវ។ អាចផ្ញើគំរូទៅអ្នកទិញ។|所有尺寸正确，样衣可以寄给买家。|Mọi kích thước đều đúng. Có thể gửi mẫu cho khách.|Tama ang lahat ng sukat. Puwede nang ipadala ang sample.|Semua saiz betul. Sampel boleh dihantar kepada pembeli.
Sewing time|ពេលដេរ|缝制时间|Thời gian may|Oras ng tahi|Masa jahitan
Samples sewn|គំរូដែលបានដេរ|已缝样衣|Số mẫu đã may|Natahing sample|Sampel dijahit
The same operations go on to Garment Analysis and Line Balancing.|ប្រតិបត្តិការដដែលនេះបន្តទៅការវិភាគសម្លៀកបំពាក់ និងតុល្យភាពខ្សែ។|这些工序会继续用于成衣分析和生产线平衡。|Các công đoạn này chuyển tiếp sang Phân tích và Cân bằng chuyền.|Ang parehong operasyon ay gagamitin sa Garment Analysis at Line Balancing.|Operasi yang sama diteruskan ke Analisis Pakaian dan Imbangan Talian.
Sample with its label|គំរូជាមួយស្លាក|带标签的样衣|Mẫu có nhãn|Sample na may label|Sampel dengan label
Measurement report|របាយការណ៍រង្វាស់|尺寸报告|Báo cáo đo|Ulat ng sukat|Laporan ukuran
Material list|បញ្ជីសម្ភារៈ|物料清单|Danh sách nguyên liệu|Listahan ng materyales|Senarai bahan
Samples to make|គំរូត្រូវធ្វើ|需做样衣|Số mẫu cần làm|Gagawing sample|Sampel perlu dibuat
Rounds and sample cost|ជុំ និងថ្លៃគំរូ|轮次与样衣成本|Các vòng và chi phí mẫu|Mga round at gastos ng sample|Pusingan dan kos sampel
Only if the buyer asks|លុះត្រាតែអ្នកទិញសុំ|仅在买家要求时|Chỉ khi khách yêu cầu|Kung hihingi lang ang buyer|Hanya jika pembeli minta
Thread|អំបោះ|缝线|Chỉ|Sinulid|Benang
Sample work|ថ្លៃធ្វើគំរូ|样衣人工|Công làm mẫu|Trabaho sa sample|Kerja sampel
Courier|ថ្លៃផ្ញើ|快递费|Chuyển phát|Courier|Kurier
Spent on samples|ចំណាយលើគំរូ|样衣总花费|Đã chi cho mẫu|Nagastos sa sample|Dibelanjakan untuk sampel
Cost of one piece|ថ្លៃដើមមួយផលិតផល|每件成本|Chi phí một sản phẩm|Gastos ng isang piraso|Kos sehelai
Labour|ពលកម្ម|人工|Nhân công|Paggawa|Buruh
Paid by the piece|បង់តាមផលិតផល|按件付费|Trả theo sản phẩm|Bayad bawat piraso|Bayar sehelai
Loss and rework|ការខាតបង់ និងកែឡើងវិញ|损耗与返工|Hao hụt và làm lại|Lugi at rework|Kerugian dan kerja semula
Whole order|ការបញ្ជាទិញទាំងមូល|整张订单|Cả đơn hàng|Buong order|Seluruh pesanan
Cost per minute (CPM)|ថ្លៃក្នុងមួយនាទី (CPM)|每分钟成本 (CPM)|Chi phí mỗi phút (CPM)|Gastos bawat minuto (CPM)|Kos seminit (CPM)
Sewn again|ដេរឡើងវិញ|返工率|May lại|Tinahing muli|Dijahit semula
Fabric loss a piece|ខាតក្រណាត់ក្នុងមួយផលិតផល|每件面料损耗|Hao vải mỗi sản phẩm|Lugi sa tela bawat piraso|Kerugian kain sehelai
costs the most:|ចំណាយច្រើនជាងគេ៖|成本最高：|tốn nhiều nhất:|ang pinakamahal:|paling mahal:
Improve this stage first.|កែលម្អវគ្គនេះមុនគេ។|请先改善这个工段。|Cải thiện công đoạn này trước.|Unahing pagbutihin ang yugtong ito.|Perbaiki peringkat ini dahulu.
Ten stages|វគ្គទាំង ១០|十个工段|Mười công đoạn|Sampung yugto|Sepuluh peringkat
Minutes × cost per minute + paid by the piece + loss. Click a stage to see its steps.|នាទី × ថ្លៃក្នុងមួយនាទី + បង់តាមផលិតផល + ការខាតបង់។ ចុចវគ្គដើម្បីមើលជំហាន។|分钟 × 每分钟成本 + 按件付费 + 损耗。点击工段查看步骤。|Phút × chi phí mỗi phút + trả theo sản phẩm + hao hụt. Nhấp công đoạn để xem các bước.|Minuto × gastos bawat minuto + bayad bawat piraso + lugi. I-click ang yugto para sa mga hakbang.|Minit × kos seminit + bayar sehelai + kerugian. Klik peringkat untuk melihat langkahnya.
Loss|ការខាតបង់|损耗|Hao hụt|Lugi|Kerugian
Cost a piece|ថ្លៃមួយផលិតផល|每件成本|Chi phí mỗi sản phẩm|Gastos bawat piraso|Kos sehelai
Share|ចំណែក|占比|Tỷ lệ|Bahagi|Bahagian
Fabric becomes numbered bundles|ក្រណាត់ក្លាយជាដុំមានលេខ|面料裁成编号扎包|Vải thành bó có đánh số|Tela na naging bundle na may numero|Kain menjadi berkas bernombor
Numbered bundles|ដុំមានលេខ|编号扎包|Bó đã đánh số|Mga bundle na may numero|Berkas bernombor
Check the fabric and the marker|ពិនិត្យក្រណាត់ និងម៉ាកកឺ|检查面料和排料图|Kiểm tra vải và sơ đồ|Suriin ang tela at marker|Periksa kain dan marker
Do the work and check the first layer|ធ្វើការ ហើយពិនិត្យស្រទាប់ទីមួយ|操作并检查第一层|Làm và kiểm tra lớp đầu|Gawin at suriin ang unang patong|Buat kerja dan periksa lapisan pertama
Tie, number and pass on the bundle|ចង ដាក់លេខ ហើយបញ្ជូនដុំ|捆扎、编号并交出扎包|Buộc, đánh số và chuyển bó|Itali, lagyan ng numero at ipasa ang bundle|Ikat, nombor dan serahkan berkas
Print, embroidery and heat transfer on panels|បោះពុម្ព ប៉ាក់ និងអ៊ុតផ្ទេរលើបំណែក|裁片印花、绣花和热转印|In, thêu và ép nhiệt trên chi tiết|Print, burda at heat transfer sa panel|Cetak, sulam dan pindahan haba pada panel
Decorated panels|បំណែកតុបតែងរួច|已加工裁片|Chi tiết đã trang trí|Mga panel na may disenyo|Panel berhias
Receive and count the panels|ទទួល និងរាប់បំណែក|接收并清点裁片|Nhận và đếm chi tiết|Tanggapin at bilangin ang panel|Terima dan kira panel
Do the first piece and check it|ធ្វើមួយបំណែកដំបូង ហើយពិនិត្យ|做首件并检查|Làm cái đầu tiên và kiểm tra|Gawin at suriin ang unang piraso|Buat helai pertama dan periksa
Finish, count and send the bundle back|បញ្ចប់ រាប់ ហើយបញ្ជូនដុំត្រឡប់|完成、清点并送回扎包|Hoàn thành, đếm và trả bó|Tapusin, bilangin at ibalik ang bundle|Siapkan, kira dan pulangkan berkas
Panels are sewn into a garment|ដេរបំណែកជាសម្លៀកបំពាក់|裁片缝成成衣|May chi tiết thành sản phẩm|Tinatahi ang mga panel para maging damit|Panel dijahit menjadi pakaian
Sewn garments|សម្លៀកបំពាក់ដេររួច|已缝成衣|Sản phẩm đã may|Natahing damit|Pakaian siap dijahit
Pick up the parts|យកបំណែក|拿取裁片|Lấy chi tiết|Kunin ang mga parte|Ambil bahagian
Sew the seam by the standard|ដេរថ្នេរតាមស្តង់ដារ|按标准车缝|May theo tiêu chuẩn|Tahiin ayon sa standard|Jahit mengikut piawaian
Check and pass to the next worker|ពិនិត្យ ហើយបញ្ជូនទៅកម្មករបន្ទាប់|检查并传给下一位|Kiểm tra và chuyển cho người kế|Suriin at ipasa sa susunod|Periksa dan serah kepada pekerja seterusnya
Check on the sewing line|ពិនិត្យលើខ្សែដេរ|缝制线上检查|Kiểm tra trên chuyền may|Suri sa sewing line|Semakan di talian jahitan
Passed garments|សម្លៀកបំពាក់ឆ្លងកាត់|合格成衣|Sản phẩm đạt|Pasadong damit|Pakaian lulus
Take the piece from the line|យកផលិតផលពីខ្សែ|从生产线取件|Lấy sản phẩm từ chuyền|Kunin ang piraso sa linya|Ambil helai dari talian
Check it against the standard|ពិនិត្យធៀបនឹងស្តង់ដារ|对照标准检查|Kiểm tra theo tiêu chuẩn|Suriin ayon sa standard|Periksa mengikut piawaian
Pass it, or send it back for rework|ឱ្យឆ្លងកាត់ ឬបញ្ជូនត្រឡប់ទៅកែ|放行或退回返工|Cho qua hoặc trả lại sửa|Ipasa o ibalik para sa rework|Luluskan atau pulangkan untuk dibaiki
Wash, dry and check the colour|បោក សម្ងួត និងពិនិត្យពណ៌|水洗、烘干并检查颜色|Giặt, sấy và kiểm tra màu|Labhan, patuyuin at suriin ang kulay|Basuh, kering dan periksa warna
Washed garments|សម្លៀកបំពាក់បោករួច|已洗成衣|Sản phẩm đã giặt|Nalabhang damit|Pakaian telah dibasuh
Receive and weigh the garments|ទទួល និងថ្លឹងសម្លៀកបំពាក់|接收并称重|Nhận và cân sản phẩm|Tanggapin at timbangin ang damit|Terima dan timbang pakaian
Wash and dry by the recipe|បោក និងសម្ងួតតាមរូបមន្ត|按配方水洗和烘干|Giặt và sấy theo công thức|Labhan at patuyuin ayon sa recipe|Basuh dan kering mengikut resipi
Check shrinkage and shade|ពិនិត្យការរួញ និងពណ៌|检查缩水和色差|Kiểm tra độ co và màu|Suriin ang pag-urong at kulay|Periksa pengecutan dan warna
Repair and extra work by hand|ជួសជុល និងការងារបន្ថែមដោយដៃ|修补与手工加工|Sửa và làm thêm bằng tay|Kumpuni at dagdag na trabaho sa kamay|Baiki dan kerja tambahan tangan
Repaired garments|សម្លៀកបំពាក់ជួសជុលរួច|已修成衣|Sản phẩm đã sửa|Nakumpuning damit|Pakaian telah dibaiki
Receive the garment with its mark|ទទួលសម្លៀកបំពាក់ដែលមានសញ្ញា|接收带标记的成衣|Nhận sản phẩm có đánh dấu|Tanggapin ang damit na may marka|Terima pakaian bertanda
Repair or add the extra work|ជួសជុល ឬបន្ថែមការងារ|修补或加工|Sửa hoặc làm thêm|Kumpunihin o idagdag ang trabaho|Baiki atau tambah kerja
Check and hand back|ពិនិត្យ ហើយប្រគល់វិញ|检查并交回|Kiểm tra và trả lại|Suriin at ibalik|Periksa dan pulangkan
Press the garment flat and clean|អ៊ុតសម្លៀកបំពាក់ឱ្យរាប និងស្អាត|将成衣熨平整洁|Ủi phẳng và sạch|Plantsahin nang patag at malinis|Seterika rata dan bersih
Pressed garments|សម្លៀកបំពាក់អ៊ុតរួច|已熨成衣|Sản phẩm đã ủi|Naplantsang damit|Pakaian telah diseterika
Set the right temperature|កំណត់កម្តៅឱ្យត្រូវ|设定合适温度|Đặt đúng nhiệt độ|Itakda ang tamang init|Tetapkan suhu yang betul
Press without shine or burn|អ៊ុតកុំឱ្យរលោង ឬខ្លោច|熨烫不起亮、不烫焦|Ủi không bóng, không cháy|Plantsahin nang walang kintab o sunog|Seterika tanpa kilat atau hangus
Cool and hang|ធ្វើឱ្យត្រជាក់ ហើយព្យួរ|冷却并挂起|Làm nguội và treo|Palamigin at isabit|Sejukkan dan gantung
Last check before packing|ពិនិត្យចុងក្រោយមុនវេចខ្ចប់|包装前最后检查|Kiểm tra cuối trước khi đóng gói|Huling suri bago ang packing|Semakan akhir sebelum pembungkusan
Garments ready to pack|សម្លៀកបំពាក់រួចរាល់សម្រាប់វេចខ្ចប់|可包装的成衣|Sản phẩm sẵn sàng đóng gói|Damit na handang i-pack|Pakaian sedia dibungkus
Lay the garment on the table|ដាក់សម្លៀកបំពាក់លើតុ|将成衣平放在台上|Trải sản phẩm lên bàn|Ilatag ang damit sa mesa|Letak pakaian di atas meja
Check size, labels and cleanliness|ពិនិត្យទំហំ ស្លាក និងភាពស្អាត|检查尺寸、标签和清洁度|Kiểm tra cỡ, nhãn và độ sạch|Suriin ang sukat, label at kalinisan|Periksa saiz, label dan kebersihan
Pass, hold or reject|ឆ្លងកាត់ ទុកសិន ឬបដិសេធ|放行、暂扣或拒收|Đạt, giữ lại hoặc loại|Ipasa, i-hold o i-reject|Lulus, tahan atau tolak
Fold, bag and put into cartons|បត់ ដាក់ថង់ និងដាក់ប្រអប់|折叠、装袋并装箱|Gấp, vô túi và đóng thùng|Tupiin, isupot at ikahon|Lipat, beg dan masukkan kotak
Closed cartons|ប្រអប់បិទរួច|已封纸箱|Thùng đã đóng|Saradong karton|Kotak tertutup
Fold to the size|បត់តាមទំហំ|按尺码折叠|Gấp theo cỡ|Tupiin ayon sa sukat|Lipat mengikut saiz
Bag and put on the stickers|ដាក់ថង់ និងបិទស្ទីកឃ័រ|装袋并贴标|Vô túi và dán nhãn|Isupot at lagyan ng sticker|Beg dan lekat pelekat
Pack the carton by ratio|វេចប្រអប់តាមសមាមាត្រ|按配比装箱|Đóng thùng theo tỷ lệ|I-pack ang karton ayon sa ratio|Bungkus kotak mengikut nisbah
Scan cartons into finished goods|ស្កេនប្រអប់ចូលទំនិញសម្រេច|扫描纸箱入成品库|Quét thùng vào kho thành phẩm|I-scan ang karton sa finished goods|Imbas kotak ke barang siap
Finished goods list|បញ្ជីទំនិញសម្រេច|成品清单|Danh sách thành phẩm|Listahan ng finished goods|Senarai barang siap
Scan the barcode|ស្កេនបាកូដ|扫描条码|Quét mã vạch|I-scan ang barcode|Imbas kod bar
Check size, colour and carton|ពិនិត្យទំហំ ពណ៌ និងប្រអប់|检查尺码、颜色和纸箱|Kiểm tra cỡ, màu và thùng|Suriin ang sukat, kulay at karton|Periksa saiz, warna dan kotak
Send the data to the system|បញ្ជូនទិន្នន័យទៅប្រព័ន្ធ|将数据发送到系统|Gửi dữ liệu vào hệ thống|Ipadala ang data sa system|Hantar data ke sistem
Shipping|ដឹកជញ្ជូន|出货|Xuất hàng|Shipping|Penghantaran
Number, code or name|លេខ កូដ ឬឈ្មោះ|编号、代码或名称|Số, mã hoặc tên|Numero, code o pangalan|Nombor, kod atau nama
Function|មុខងារ|功能|Chức năng|Function|Fungsi
This style|ម៉ូដនេះ|本款|Mã hàng này|Estilong ito|Gaya ini
Used|បានប្រើ|已用|Đang dùng|Ginagamit|Digunakan
No function matches.|រកមិនឃើញមុខងារ។|没有匹配的功能。|Không có chức năng phù hợp.|Walang tugmang function.|Tiada fungsi sepadan.
The list has # functions in ten stages.|បញ្ជីមាន # មុខងារ ក្នុង ១០ វគ្គ។|清单共有 # 个功能，分十个工段。|Danh sách có # chức năng trong mười công đoạn.|May # function ang listahan sa sampung yugto.|Senarai mempunyai # fungsi dalam sepuluh peringkat.
Waiting for time study|រង់ចាំវាស់ពេល|等待工时测定|Chờ bấm giờ|Naghihintay ng time study|Menunggu kajian masa
Machine or tool|ម៉ាស៊ីន ឬឧបករណ៍|机器或工具|Máy hoặc dụng cụ|Makina o gamit|Mesin atau alat
# min or # days|# នាទី ឬ # ថ្ងៃ|# 分钟或 # 天|# phút hoặc # ngày|# min o # araw|# min atau # hari
# min or # day|# នាទី ឬ # ថ្ងៃ|# 分钟或 # 天|# phút hoặc # ngày|# min o # araw|# min atau # hari
Steps|ជំហាន|步骤|Các bước|Mga hakbang|Langkah
Change in Operation List|កែក្នុងបញ្ជីប្រតិបត្តិការ|在工序清单中修改|Sửa trong danh sách công đoạn|Baguhin sa Operation List|Ubah dalam Senarai Operasi
Remove from this style|ដកចេញពីម៉ូដនេះ|从本款移除|Bỏ khỏi mã hàng này|Alisin sa estilong ito|Buang dari gaya ini
Add to this style|បន្ថែមទៅម៉ូដនេះ|加入本款|Thêm vào mã hàng này|Idagdag sa estilong ito|Tambah ke gaya ini
Removed from this style|បានដកចេញពីម៉ូដនេះ|已从本款移除|Đã bỏ khỏi mã hàng này|Inalis sa estilong ito|Dibuang dari gaya ini
Added to this style|បានបន្ថែមទៅម៉ូដនេះ|已加入本款|Đã thêm vào mã hàng này|Naidagdag sa estilong ito|Ditambah ke gaya ini
Inspect fabric rolls|ពិនិត្យដុំក្រណាត់|检验布卷|Kiểm tra cuộn vải|Suriin ang mga rolyo ng tela|Periksa gulungan kain
Make marker|ធ្វើម៉ាកកឺ|制作排料图|Làm sơ đồ cắt|Gumawa ng marker|Buat marker
Relax fabric|ទុកក្រណាត់ឱ្យសម្រាក|松布|Xả vải|I-relax ang tela|Rehatkan kain
Spread fabric|ពង្រាយក្រណាត់|拉布|Trải vải|Ilatag ang tela|Hampar kain
Cut panels|កាត់បំណែក|裁片|Cắt chi tiết|Gupitin ang mga panel|Potong panel
Notch and drill marks|សញ្ញាកាត់ និងខួង|打剪口和钻孔|Bấm dấu và khoan|Notch at drill marks|Tanda takuk dan gerudi
Number and bundle panels|ដាក់លេខ និងចងដុំ|编号并捆扎|Đánh số và bó chi tiết|Lagyan ng numero at i-bundle|Nombor dan ikat panel
Check cut panels|ពិនិត្យបំណែកកាត់|检查裁片|Kiểm tra chi tiết cắt|Suriin ang mga nagupit na panel|Periksa panel dipotong
Screen print|បោះពុម្ពស៊ីលស្គ្រីន|丝网印花|In lụa|Screen print|Cetak skrin
Pleating|ធ្វើផ្នត់|打褶|Xếp ly|Pleating|Lipatan
Heat transfer print|អ៊ុតផ្ទេររូប|热转印|In chuyển nhiệt|Heat transfer print|Cetak pindahan haba
Applique|ដេរបិទរូប|贴布绣|Đắp vải|Applique|Aplik
Fusing|អ៊ុតស្អិត|粘衬|Ép keo|Fusing|Pelekatan
Laser cut|កាត់ឡាស៊ែរ|激光切割|Cắt laser|Laser cut|Potong laser
Quilting|ដេរក្រឡា|绗缝|Chần bông|Quilting|Kuilting
Check seams on the line|ពិនិត្យថ្នេរលើខ្សែ|线上检查缝线|Kiểm tra đường may trên chuyền|Suriin ang tahi sa linya|Periksa jahitan di talian
Measure on the line|វាស់លើខ្សែ|线上量尺寸|Đo trên chuyền|Sukatin sa linya|Ukur di talian
Check at line end|ពិនិត្យចុងខ្សែ|线尾检查|Kiểm tra cuối chuyền|Suriin sa dulo ng linya|Periksa di hujung talian
Count defects (DHU)|រាប់កំហុស (DHU)|统计疵点 (DHU)|Đếm lỗi (DHU)|Bilangin ang depekto (DHU)|Kira kecacatan (DHU)
Return for rework|បញ្ជូនត្រឡប់ទៅកែ|退回返工|Trả lại sửa|Ibalik para sa rework|Pulangkan untuk dibaiki
Sort colour shades|តម្រៀបពណ៌|分色差|Phân loại màu|Pagbukud-bukurin ang kulay|Asingkan warna
Check first piece|ពិនិត្យផលិតផលដំបូង|首件检查|Kiểm tra cái đầu tiên|Suriin ang unang piraso|Periksa helai pertama
Enzyme wash|បោកអង់ស៊ីម|酵素洗|Giặt enzyme|Enzyme wash|Basuh enzim
Stone wash|បោកថ្ម|石洗|Giặt đá|Stone wash|Basuh batu
Softener|ទឹកបន្ទន់|柔软剂|Làm mềm|Softener|Pelembut
Spin and dry|ក្រឡុក និងសម្ងួត|脱水烘干|Vắt và sấy|Pigain at patuyuin|Putar dan kering
Check shrinkage|ពិនិត្យការរួញ|检查缩水|Kiểm tra độ co|Suriin ang pag-urong|Periksa pengecutan
Check shade after wash|ពិនិត្យពណ៌ក្រោយបោក|洗后检查色差|Kiểm tra màu sau giặt|Suriin ang kulay pagkatapos labhan|Periksa warna selepas basuh
Repair open seams|ជួសជុលថ្នេរបើក|修补开线|Sửa đường may hở|Kumpunihin ang bukas na tahi|Baiki jahitan terbuka
Remove stains|លុបស្នាមប្រឡាក់|去污|Tẩy vết bẩn|Alisin ang mantsa|Buang kesan kotor
Alter size|កែទំហំ|改尺寸|Sửa kích thước|Baguhin ang sukat|Ubah saiz
Sew by hand|ដេរដោយដៃ|手缝|May tay|Tahiin sa kamay|Jahit tangan
Trim loose threads|កាត់ចុងអំបោះ|剪线头|Cắt chỉ thừa|Gupitin ang maluwag na sinulid|Gunting benang longgar
Return to line|ប្រគល់ទៅខ្សែវិញ|送回生产线|Trả về chuyền|Ibalik sa linya|Pulangkan ke talian
Set iron temperature|កំណត់កម្តៅឆ្នាំងអ៊ុត|设定熨斗温度|Đặt nhiệt độ bàn ủi|Itakda ang init ng plantsa|Tetapkan suhu seterika
Press seams|អ៊ុតថ្នេរ|熨烫缝线|Ủi đường may|Plantsahin ang tahi|Seterika jahitan
Press front and back|អ៊ុតមុខ និងក្រោយ|熨烫前后片|Ủi thân trước và sau|Plantsahin ang harap at likod|Seterika depan dan belakang
Press collar|អ៊ុតកអាវ|熨领|Ủi cổ|Plantsahin ang kuwelyo|Seterika kolar
Press sleeves|អ៊ុតដៃអាវ|熨袖|Ủi tay|Plantsahin ang manggas|Seterika lengan
Steam finish|បញ្ចប់ដោយចំហាយ|蒸汽整理|Hoàn tất bằng hơi|Steam finish|Kemasan stim
Final check|ពិនិត្យចុងក្រោយ|终检|Kiểm tra cuối|Huling suri|Semakan akhir
Final measurement|វាស់ចុងក្រោយ|最终量尺寸|Đo lần cuối|Huling sukat|Ukuran akhir
Check labels|ពិនិត្យស្លាក|检查标签|Kiểm tra nhãn|Suriin ang label|Periksa label
Check cleanliness|ពិនិត្យភាពស្អាត|检查清洁度|Kiểm tra độ sạch|Suriin ang kalinisan|Periksa kebersihan
Hold or reject|ទុកសិន ឬបដិសេធ|暂扣或拒收|Giữ lại hoặc loại|I-hold o i-reject|Tahan atau tolak
Metal detector|ម៉ាស៊ីនរាវរកលោហៈ|验针机|Máy dò kim loại|Metal detector|Pengesan logam
AQL sample check|ពិនិត្យគំរូ AQL|AQL 抽检|Kiểm mẫu AQL|AQL sample check|Semakan sampel AQL
Put in polybag|ដាក់ក្នុងថង់ប្លាស្ទិក|装胶袋|Cho vào túi nilon|Ilagay sa polybag|Masukkan beg plastik
Size sticker|ស្ទីកឃ័រទំហំ|尺码贴|Tem cỡ|Sticker ng sukat|Pelekat saiz
Price ticket|ស្លាកតម្លៃ|价格牌|Thẻ giá|Tag ng presyo|Tiket harga
Write carton information|សរសេរព័ត៌មានប្រអប់|填写箱唛|Ghi thông tin thùng|Isulat ang impormasyon ng karton|Tulis maklumat kotak
Pack by size ratio|វេចតាមសមាមាត្រទំហំ|按尺码配比装箱|Đóng theo tỷ lệ cỡ|I-pack ayon sa ratio ng sukat|Bungkus mengikut nisbah saiz
Put pieces into carton|ដាក់ផលិតផលក្នុងប្រអប់|装入纸箱|Cho sản phẩm vào thùng|Ilagay ang piraso sa karton|Masukkan helai ke kotak
Close carton|បិទប្រអប់|封箱|Đóng thùng|Isara ang karton|Tutup kotak
Dry garments before packing|សម្ងួតមុនវេចខ្ចប់|包装前烘干|Sấy trước khi đóng gói|Patuyuin bago i-pack|Kering sebelum bungkus
Scan piece barcode|ស្កេនបាកូដផលិតផល|扫描单件条码|Quét mã sản phẩm|I-scan ang barcode ng piraso|Imbas kod bar helai
Scan bundle|ស្កេនដុំ|扫描扎包|Quét bó|I-scan ang bundle|Imbas berkas
Scan carton|ស្កេនប្រអប់|扫描纸箱|Quét thùng|I-scan ang karton|Imbas kotak
Send data to system|បញ្ជូនទិន្នន័យទៅប្រព័ន្ធ|发送数据到系统|Gửi dữ liệu lên hệ thống|Ipadala ang data sa system|Hantar data ke sistem
Check size and colour|ពិនិត្យទំហំ និងពណ៌|检查尺码和颜色|Kiểm tra cỡ và màu|Suriin ang sukat at kulay|Periksa saiz dan warna
Print carton label|បោះពុម្ពស្លាកប្រអប់|打印箱标|In nhãn thùng|I-print ang label ng karton|Cetak label kotak
Inspection machine|ម៉ាស៊ីនពិនិត្យក្រណាត់|验布机|Máy kiểm vải|Makinang pang-inspeksyon|Mesin pemeriksaan
Rack|ធ្នើរ|架子|Giá|Rack|Rak
Spreading table|តុពង្រាយក្រណាត់|拉布台|Bàn trải vải|Mesa ng paglatag|Meja hamparan
Cutting machine|ម៉ាស៊ីនកាត់|裁剪机|Máy cắt|Makinang panggupit|Mesin potong
Notcher|ឧបករណ៍កាត់សញ្ញា|剪口机|Dụng cụ bấm dấu|Notcher|Alat takuk
Embroidery machine|ម៉ាស៊ីនប៉ាក់|绣花机|Máy thêu|Makina ng burda|Mesin sulam
Print table|តុបោះពុម្ព|印花台|Bàn in|Mesa ng print|Meja cetak
Pleating machine|ម៉ាស៊ីនធ្វើផ្នត់|打褶机|Máy xếp ly|Pleating machine|Mesin lipatan
Fusing machine|ម៉ាស៊ីនអ៊ុតស្អិត|粘合机|Máy ép keo|Fusing machine|Mesin pelekat
Laser machine|ម៉ាស៊ីនឡាស៊ែរ|激光机|Máy laser|Laser machine|Mesin laser
Quilting machine|ម៉ាស៊ីនដេរក្រឡា|绗缝机|Máy chần|Quilting machine|Mesin kuilting
Measuring tape|ម៉ែត្រវាស់|软尺|Thước dây|Medida|Pita ukur
Light table|តុភ្លើង|灯台|Bàn đèn|Light table|Meja lampu
Light box|ប្រអប់ភ្លើង|对色灯箱|Hộp đèn|Light box|Kotak lampu
Tablet|ថេប្លេត|平板电脑|Máy tính bảng|Tablet|Tablet
Washing machine|ម៉ាស៊ីនបោក|洗衣机|Máy giặt|Washing machine|Mesin basuh
Dryer|ម៉ាស៊ីនសម្ងួត|烘干机|Máy sấy|Dryer|Pengering
Spray gun|កាំភ្លើងបាញ់|喷枪|Súng phun|Spray gun|Pistol semburan
Steam tunnel|ផ្លូវរូងចំហាយ|蒸汽隧道|Hầm hơi|Steam tunnel|Terowong stim
Tag gun|កាំភ្លើងបាញ់ស្លាក|吊牌枪|Súng bắn thẻ|Tag gun|Pistol tag
Tape machine|ម៉ាស៊ីនបិទស្កុត|封箱机|Máy dán băng keo|Tape machine|Mesin pita
Scanner|ម៉ាស៊ីនស្កេន|扫描枪|Máy quét|Scanner|Pengimbas
Label printer|ម៉ាស៊ីនបោះពុម្ពស្លាក|标签打印机|Máy in nhãn|Label printer|Pencetak label
Example with 20 operations|ឧទាហរណ៍ 20 ប្រតិបត្តិការ|20 道工序示例|Ví dụ 20 công đoạn|Halimbawa na may 20 operasyon|Contoh 20 operasi
Target pieces|ផលិតផលគោលដៅ|目标件数|Số sản phẩm mục tiêu|Target na piraso|Helai sasaran
In minutes|ក្នុងនាទី|分钟内|Trong số phút|Sa minuto|Dalam minit
One worker each|កម្មករម្នាក់ក្នុងមួយកន្លែង|每道一人|Mỗi công đoạn một người|Isang manggagawa bawat isa|Seorang setiap operasi
Share small jobs|រួមការងារតូចៗ|合并小工序|Gộp việc nhỏ|Pagsamahin ang maliliit na trabaho|Kongsi kerja kecil
Fix the slowest|កែកន្លែងយឺតជាងគេ|解决最慢工序|Sửa công đoạn chậm nhất|Ayusin ang pinakamabagal|Baiki yang paling lambat
Balance the whole line|ធ្វើតុល្យភាពខ្សែទាំងមូល|平衡整条线|Cân bằng cả chuyền|Balansehin ang buong linya|Imbangkan seluruh talian
Time for one piece|ពេលសម្រាប់មួយផលិតផល|每件时间|Thời gian một sản phẩm|Oras para sa isang piraso|Masa untuk sehelai
minutes ÷ target|នាទី ÷ គោលដៅ|分钟 ÷ 目标|số phút ÷ mục tiêu|minuto ÷ target|minit ÷ sasaran
Workers on the line|កម្មករលើខ្សែ|线上工人|Công nhân trên chuyền|Manggagawa sa linya|Pekerja di talian
Workers needed|កម្មករត្រូវការ|所需工人|Công nhân cần có|Kailangang manggagawa|Pekerja diperlukan
The line makes|ខ្សែផលិតបាន|产线可做|Chuyền làm được|Nagagawa ng linya|Talian menghasilkan
Slowest operation|ប្រតិបត្តិការយឺតជាងគេ|最慢工序|Công đoạn chậm nhất|Pinakamabagal na operasyon|Operasi paling lambat
Line efficiency|ប្រសិទ្ធភាពខ្សែ|生产线效率|Hiệu suất chuyền|Kahusayan ng linya|Kecekapan talian
The line reaches the target. Every operation keeps up.|ខ្សែសម្រេចគោលដៅ។ គ្រប់ប្រតិបត្តិការដើរទាន់គ្នា។|生产线达到目标，每道工序都跟得上。|Chuyền đạt mục tiêu. Mọi công đoạn đều kịp.|Naaabot ng linya ang target. Nakakasabay ang lahat ng operasyon.|Talian mencapai sasaran. Semua operasi seiring.
makes # pieces, the target is #.|ធ្វើបាន # ផលិតផល គោលដៅគឺ #។|只能做 # 件，目标是 # 件。|làm được # sản phẩm, mục tiêu là #.|nakakagawa ng # piraso, ang target ay #.|membuat # helai, sasarannya #.
It needs # workers, it has #.|ត្រូវការកម្មករ # នាក់ មាន # នាក់។|需要 # 名工人，现有 # 名。|Cần # công nhân, hiện có #.|Kailangan ng # manggagawa, mayroon itong #.|Perlu # pekerja, ada #.
U-shaped line|ខ្សែរាងអក្សរ U|U 形生产线|Chuyền hình chữ U|Linyang hugis-U|Talian bentuk U
Start and finish are side by side. A dashed circle is a missing worker.|ចាប់ផ្តើម និងបញ្ចប់នៅក្បែរគ្នា។ រង្វង់ដាច់ៗ គឺខ្វះកម្មករ។|起点和终点相邻。虚线圆圈表示缺少工人。|Đầu và cuối nằm cạnh nhau. Vòng nét đứt là thiếu công nhân.|Magkatabi ang simula at dulo. Ang putol-putol na bilog ay kulang na manggagawa.|Mula dan tamat bersebelahan. Bulatan putus-putus ialah pekerja yang kurang.
Middle|កណ្តាល|中段|Giữa|Gitna|Tengah
Finish|បញ្ចប់|终点|Kết thúc|Dulo|Tamat
Screen|អេក្រង់|屏幕|Màn hình|Screen|Skrin
Run the line|ដំណើរការខ្សែ|运行产线|Chạy chuyền|Patakbuhin ang linya|Jalankan talian
Seconds for one piece at each operation|វិនាទីសម្រាប់មួយផលិតផល ក្នុងប្រតិបត្តិការនីមួយៗ|每道工序每件秒数|Số giây một sản phẩm ở mỗi công đoạn|Segundo bawat piraso sa bawat operasyon|Saat sehelai bagi setiap operasi
Every bar must stay under the line.|របារនីមួយៗត្រូវនៅក្រោមបន្ទាត់។|每根柱必须低于虚线。|Mỗi cột phải nằm dưới đường kẻ.|Dapat nasa ilalim ng linya ang bawat bar.|Setiap bar mesti di bawah garisan.
Too few workers|កម្មករតិចពេក|工人不足|Thiếu công nhân|Kulang ang manggagawa|Pekerja tidak cukup
Keeps up|ដើរទាន់|跟得上|Theo kịp|Nakakasabay|Seiring
Has spare time|នៅសល់ពេល|有空余|Còn dư thời gian|May sobrang oras|Ada masa lebih
One worker less|ដកកម្មករម្នាក់|减一人|Bớt một người|Bawas isang manggagawa|Kurang seorang pekerja
One worker more|បន្ថែមកម្មករម្នាក់|加一人|Thêm một người|Dagdag isang manggagawa|Tambah seorang pekerja
Work on one piece|ការងារលើមួយផលិតផល|每件工作量|Công việc một sản phẩm|Trabaho sa isang piraso|Kerja untuk sehelai
They make|ពួកគេធ្វើបាน|可做|Họ làm được|Nagagawa nila|Mereka hasilkan
The buyer sends the documents of a new style.|អ្នកទិញផ្ញើឯកសារម៉ូដថ្មី។|买家发来新款资料。|Khách gửi tài liệu của mã hàng mới.|Nagpapadala ang buyer ng dokumento ng bagong estilo.|Pembeli menghantar dokumen gaya baharu.
The sample room cuts and sews the first sample.|បន្ទប់គំរូកាត់ និងដេរគំរូដំបូង។|样衣间裁剪并缝制第一件样衣。|Phòng mẫu cắt và may mẫu đầu tiên.|Ginugupit at tinatahi ng sample room ang unang sample.|Bilik sampel memotong dan menjahit sampel pertama.
QA measures it. The neck is too small, so the sample is fixed first.|QA វាស់វា។ កតូចពេក ដូច្នេះត្រូវកែគំរូសិន។|QA 测量后发现领口太小，先修改样衣。|QA đo mẫu. Cổ quá nhỏ nên phải sửa trước.|Sinukat ito ng QA. Maliit ang leeg kaya inaayos muna.|QA mengukurnya. Leher terlalu kecil, jadi sampel dibaiki dahulu.
The buyer asks for a change, so a second round starts.|អ្នកទិញសុំកែ ដូច្នេះជុំទីពីរចាប់ផ្តើម។|买家要求修改，于是开始第二轮。|Khách yêu cầu sửa nên bắt đầu vòng hai.|Humingi ng pagbabago ang buyer kaya nagsimula ang ikalawang round.|Pembeli minta perubahan, jadi pusingan kedua bermula.
After three rounds the buyer approves the sample.|ក្រោយបីជុំ អ្នកទិញអនុម័តគំរូ។|三轮之后，买家批准样衣。|Sau ba vòng, khách duyệt mẫu.|Pagkatapos ng tatlong round, inaprobahan ng buyer ang sample.|Selepas tiga pusingan, pembeli meluluskan sampel.
Ten stages are timed and turned into the cost of one piece.|វាស់ពេល ១០ វគ្គ ហើយគណនាជាថ្លៃដើមមួយផលិតផល។|十个工段计时后换算成每件成本。|Mười công đoạn được đo giờ và tính thành chi phí một sản phẩm.|Inoorasan ang sampung yugto at ginagawang gastos ng isang piraso.|Sepuluh peringkat diukur masanya dan dijadikan kos sehelai.
Every stage has its own steps, and every step has a code.|វគ្គនីមួយៗមានជំហានផ្ទាល់ ហើយជំហាននីមួយៗមានកូដ។|每个工段都有自己的步骤，每个步骤都有代码。|Mỗi công đoạn có các bước riêng, mỗi bước có một mã.|May sariling hakbang ang bawat yugto, at may code ang bawat hakbang.|Setiap peringkat ada langkahnya, dan setiap langkah ada kod.
Open one code: time, price, machine and steps are in one place.|បើកកូដមួយ៖ ពេល តម្លៃ ម៉ាស៊ីន និងជំហាន នៅកន្លែងតែមួយ។|打开一个代码：时间、价格、机器和步骤都在一处。|Mở một mã: thời gian, giá, máy và các bước ở cùng một chỗ.|Buksan ang isang code: nasa iisang lugar ang oras, presyo, makina at hakbang.|Buka satu kod: masa, harga, mesin dan langkah di satu tempat.
Now the line. The target is 100 pieces in 10 minutes, with one worker at each operation.|ឥឡូវខ្សែផលិត។ គោលដៅ 100 ផលិតផលក្នុង 10 នាទី ដោយមានកម្មករម្នាក់ក្នុងប្រតិបត្តិការនីមួយៗ។|现在看产线。目标是 10 分钟 100 件，每道工序一名工人。|Giờ đến chuyền may. Mục tiêu 100 sản phẩm trong 10 phút, mỗi công đoạn một công nhân.|Ngayon ang linya. Ang target ay 100 piraso sa 10 minuto, isang manggagawa bawat operasyon.|Kini talian. Sasaran 100 helai dalam 10 minit, seorang pekerja setiap operasi.
Operation 5 was the slowest. With 5 workers it keeps up.|ប្រតិបត្តិការទី 5 យឺតជាងគេ។ មានកម្មករ 5 នាក់ វាដើរទាន់។|第 5 道工序最慢，配 5 名工人后就跟上了。|Công đoạn 5 chậm nhất. Có 5 công nhân thì theo kịp.|Pinakamabagal ang operasyon 5. Sa 5 manggagawa, nakakasabay na ito.|Operasi 5 paling lambat. Dengan 5 pekerja ia seiring.
Every operation has enough people now. The line makes 100 pieces.|ឥឡូវគ្រប់ប្រតិបត្តិការមានមនុស្សគ្រប់គ្រាន់។ ខ្សែផលិតបាន 100 ផលិតផល។|现在每道工序人手充足，产线可做 100 件。|Giờ mọi công đoạn đủ người. Chuyền làm được 100 sản phẩm.|Sapat na ang tao sa bawat operasyon. Gumagawa ang linya ng 100 piraso.|Kini setiap operasi cukup orang. Talian menghasilkan 100 helai.
In a U-shaped line one worker can do two small jobs, so fewer people are needed.|ក្នុងខ្សែរាង U កម្មករម្នាក់អាចធ្វើការងារតូចពីរ ដូច្នេះត្រូវការមនុស្សតិចជាង។|在 U 形线上，一名工人可做两道小工序，所需人数更少。|Trong chuyền chữ U, một công nhân làm được hai việc nhỏ nên cần ít người hơn.|Sa linyang hugis-U, kaya ng isang manggagawa ang dalawang maliit na trabaho, kaya mas kaunti ang kailangan.|Dalam talian bentuk U, seorang pekerja boleh buat dua kerja kecil, jadi kurang orang diperlukan.
working day|ថ្ងៃធ្វើការ|个工作日|ngày làm việc|araw ng trabaho|hari kerja
Next|បន្ទាប់|下一步|Tiếp|Susunod|Seterusnya
Buyer|អ្នកទិញ|买家|Khách hàng|Buyer|Pembeli
Ironing|អ៊ុត|熨烫|Ủi|Pagplantsa|Seterika
Scanning|ស្កេន|扫描|Quét mã|Pag-scan|Imbasan
Sewing thread|អំបោះដេរ|缝纫线|Chỉ may|Sinulid pantahi|Benang jahit
round-neck T-shirt front and back|អាវយឺតកមូល មុខ និងក្រោយ|圆领 T 恤正反面|Áo thun cổ tròn trước và sau|Round-neck na T-shirt harap at likod|Kemeja-T leher bulat depan dan belakang
One stage costs the most. The factory improves this stage first.|វគ្គមួយចំណាយច្រើនជាងគេ។ រោងចក្រកែលម្អវគ្គនេះមុនគេ។|有一个工段成本最高，工厂先改善它。|Có một công đoạn tốn nhiều nhất. Nhà máy cải thiện công đoạn này trước.|May isang yugtong pinakamahal. Ito ang unang pinapahusay ng pabrika.|Satu peringkat paling mahal. Kilang memperbaiki peringkat ini dahulu.
This style does not use this stage.|ម៉ូដនេះមិនប្រើវគ្គនេះទេ។|本款不使用此工段。|Mã hàng này không dùng công đoạn này.|Hindi ginagamit ng estilong ito ang yugtong ito.|Gaya ini tidak menggunakan peringkat ini.
Sewing operations come from the approved operation list of the style.|ប្រតិបត្តិការដេរមកពីបញ្ជីប្រតិបត្តិការដែលបានអនុម័តរបស់ម៉ូដ។|缝制工序来自本款已批准的工序清单。|Công đoạn may lấy từ danh sách công đoạn đã duyệt của mã hàng.|Galing ang mga operasyon ng tahi sa aprobadong listahan ng estilo.|Operasi jahitan datang daripada senarai operasi gaya yang diluluskan.
The approved operations of each style.|ប្រតិបត្តិការដែលបានអនុម័តនៃម៉ូដនីមួយៗ។|每款已批准的工序。|Các công đoạn đã duyệt của từng mã hàng.|Ang mga aprobadong operasyon ng bawat estilo.|Operasi yang diluluskan bagi setiap gaya.
SAM flow|លំហូរ SAM|SAM 流程|Luồng SAM|Daloy ng SAM|Aliran SAM
From the sales allocation to post costing. Click an order to open its page.|ពីការបែងចែកការលក់ ដល់ការគណនាថ្លៃដើមក្រោយផលិត។ ចុចលើការបញ្ជាទិញ ដើម្បីបើកទំព័ររបស់វា។|从销售分配到事后成本核算。点击订单即可打开其页面。|Từ phân bổ bán hàng đến tính giá thành sau sản xuất. Bấm vào một đơn hàng để mở trang của đơn đó.|Mula sa sales allocation hanggang post costing. I-click ang order para buksan ang page nito.|Daripada peruntukan jualan hingga kos selepas pengeluaran. Klik pesanan untuk membuka halamannya.
Click an order on the board. Its sample rounds open here.|ចុចលើការបញ្ជាទិញមួយនៅលើក្តារ។ ជុំគំរូរបស់វានឹងបើកនៅទីនេះ។|点击看板上的订单，其样衣轮次会在这里打开。|Bấm vào một đơn hàng trên bảng. Các vòng mẫu của đơn sẽ mở ở đây.|I-click ang isang order sa board. Dito magbubukas ang mga sample round nito.|Klik satu pesanan pada papan. Pusingan sampelnya dibuka di sini.
Find an order|ស្វែងរកការបញ្ជាទិញ|查找订单|Tìm đơn hàng|Maghanap ng order|Cari pesanan
Choose an order|ជ្រើសរើសការបញ្ជាទិញ|选择订单|Chọn đơn hàng|Pumili ng order|Pilih pesanan
Move orders|ផ្លាស់ទីការបញ្ជាទិញ|移动订单|Cho đơn chạy|Paandarin ang mga order|Gerakkan pesanan
Pause|ផ្អាក|暂停|Tạm dừng|I-pause|Jeda
Waiting|កំពុងរង់ចាំ|等待中|Đang chờ|Naghihintay|Menunggu
SAM in minutes|SAM គិតជានាទី|SAM（分钟）|SAM tính bằng phút|SAM sa minuto|SAM dalam minit
Show less|បង្ហាញតិចជាង|收起|Thu gọn|Ipakita ang mas kaunti|Tunjuk kurang
Sales allocation|ការបែងចែកការលក់|销售分配|Phân bổ bán hàng|Sales allocation|Peruntukan jualan
SAM requested|បានស្នើសុំ SAM|已申请 SAM|Đã yêu cầu SAM|Hiniling ang SAM|SAM diminta
SAM in process|កំពុងគណនា SAM|SAM 计算中|Đang tính SAM|Kinakalkula ang SAM|SAM sedang dikira
Sample testing|សាកល្បងគំរូ|样衣测试|Thử mẫu|Pagsubok ng sample|Ujian sampel
First quotation SAM|SAM ដេញថ្លៃលើកទី 1|首次报价 SAM|SAM báo giá lần đầu|Unang quotation SAM|SAM sebut harga pertama
Quotation revision|កែ SAM ដេញថ្លៃលើកទី|报价修订|Sửa báo giá lần|Rebisyon ng quotation|Semakan sebut harga
Pre-production SAM|SAM មុនផលិតកម្ម|产前 SAM|SAM tiền sản xuất|Pre-production SAM|SAM pra-pengeluaran
Production revision|កែ SAM ផលិតកម្មលើកទី|生产修订|Sửa SAM sản xuất lần|Rebisyon sa produksyon|Semakan pengeluaran
Confirmed production SAM|SAM ផលិតកម្មដែលបានបញ្ជាក់|已确认生产 SAM|SAM sản xuất đã xác nhận|Kumpirmadong production SAM|SAM pengeluaran disahkan
Post-costing SAM|SAM គណនាថ្លៃដើមក្រោយផលិត|事后成本 SAM|SAM giá thành sau sản xuất|Post-costing SAM|SAM kos selepas pengeluaran
Merchandise gives the order to the factory.|ផ្នែកទំនិញប្រគល់ការបញ្ជាទិញឱ្យរោងចក្រ។|跟单部把订单分配给工厂。|Phòng đơn hàng giao đơn cho nhà máy.|Ibinibigay ng Merchandise ang order sa pabrika.|Merchandise memberi pesanan kepada kilang.
Merchandise asks IE for the SAM.|ផ្នែកទំនិញស្នើសុំ SAM ពី IE។|跟单部向 IE 申请 SAM。|Phòng đơn hàng yêu cầu IE cung cấp SAM.|Humihingi ng SAM ang Merchandise sa IE.|Merchandise meminta SAM daripada IE.
IE is calculating the SAM.|IE កំពុងគណនា SAM។|IE 正在计算 SAM。|IE đang tính SAM.|Kinakalkula ng IE ang SAM.|IE sedang mengira SAM.
The sample is sewn and the time is tested.|គំរូត្រូវបានដេរ ហើយពេលវេលាត្រូវបានសាកល្បង។|缝制样衣并测试工时。|May mẫu và kiểm tra thời gian.|Tinatahi ang sample at sinusubok ang oras.|Sampel dijahit dan masanya diuji.
The first SAM for the buyer's price.|SAM ដំបូងសម្រាប់តម្លៃជូនអ្នកទិញ។|用于给买家报价的首个 SAM。|SAM đầu tiên để báo giá cho khách hàng.|Ang unang SAM para sa presyo ng buyer.|SAM pertama untuk harga pembeli.
The buyer asked for a change, so IE gives a new SAM.|អ្នកទិញស្នើសុំការកែប្រែ ដូច្នេះ IE ផ្តល់ SAM ថ្មី។|买家要求修改，因此 IE 给出新的 SAM。|Khách hàng yêu cầu thay đổi nên IE đưa ra SAM mới.|Humiling ng pagbabago ang buyer kaya nagbigay ang IE ng bagong SAM.|Pembeli meminta perubahan, jadi IE memberi SAM baharu.
The SMV is released to production.|SMV ត្រូវបានបញ្ចេញទៅផលិតកម្ម។|SMV 已发放给生产。|SMV được phát hành cho sản xuất.|Inilabas na ang SMV sa produksyon.|SMV dikeluarkan kepada pengeluaran.
The SAM is corrected after the line has started.|SAM ត្រូវបានកែតម្រូវ ក្រោយខ្សែផលិតចាប់ផ្តើម។|产线开始后修正 SAM。|SAM được chỉnh sau khi chuyền bắt đầu.|Itinatama ang SAM matapos magsimula ang linya.|SAM dibetulkan selepas barisan bermula.
The SAM is corrected a second time.|SAM ត្រូវបានកែតម្រូវលើកទីពីរ។|SAM 第二次修正。|SAM được chỉnh lần thứ hai.|Itinama ang SAM sa ikalawang pagkakataon.|SAM dibetulkan kali kedua.
The final SAM of the line.|SAM ចុងក្រោយរបស់ខ្សែផលិត។|产线的最终 SAM。|SAM cuối cùng của chuyền.|Ang huling SAM ng linya.|SAM muktamad barisan.
The real minutes are compared with the quotation.|នាទីជាក់ស្តែងត្រូវបានប្រៀបធៀបជាមួយការដេញថ្លៃ។|将实际工时与报价对比。|So sánh số phút thực tế với báo giá.|Ikinukumpara ang aktuwal na minuto sa quotation.|Minit sebenar dibandingkan dengan sebut harga.
Ask IE for the SAM|ស្នើសុំ SAM ពី IE|向 IE 申请 SAM|Yêu cầu IE cung cấp SAM|Humingi ng SAM sa IE|Minta SAM daripada IE
Start the SAM|ចាប់ផ្តើមគណនា SAM|开始计算 SAM|Bắt đầu tính SAM|Simulan ang SAM|Mula mengira SAM
Send to sample testing|បញ្ជូនទៅសាកល្បងគំរូ|送去样衣测试|Chuyển sang thử mẫu|Ipadala sa pagsubok ng sample|Hantar ke ujian sampel
Give the first quotation SAM|ផ្តល់ SAM ដេញថ្លៃលើកទី 1|给出首次报价 SAM|Đưa ra SAM báo giá lần đầu|Ibigay ang unang quotation SAM|Beri SAM sebut harga pertama
Buyer asks for a revision|អ្នកទិញស្នើសុំកែប្រែ|买家要求修订|Khách hàng yêu cầu sửa|Humihiling ng rebisyon ang buyer|Pembeli meminta semakan
Release SMV to production|បញ្ចេញ SMV ទៅផលិតកម្ម|向生产发放 SMV|Phát hành SMV cho sản xuất|Ilabas ang SMV sa produksyon|Keluarkan SMV kepada pengeluaran
Revise the production SAM|កែ SAM ផលិតកម្ម|修订生产 SAM|Sửa SAM sản xuất|I-rebisa ang production SAM|Semak SAM pengeluaran
Confirm production SAM|បញ្ជាក់ SAM ផលិតកម្ម|确认生产 SAM|Xác nhận SAM sản xuất|Kumpirmahin ang production SAM|Sahkan SAM pengeluaran
Go to post costing|ទៅការគណនាថ្លៃដើមក្រោយផលិត|进入事后成本核算|Chuyển sang giá thành sau sản xuất|Pumunta sa post costing|Pergi ke kos selepas pengeluaran
Close the order|បិទទំព័រការបញ្ជាទិញ|关闭订单页面|Đóng trang đơn hàng|Isara ang page ng order|Tutup halaman pesanan
Not needed|មិនចាំបាច់|不需要|Không cần|Hindi kailangan|Tidak perlu
Not yet|មិនទាន់ដល់|尚未|Chưa tới|Hindi pa|Belum
First quotation|ការដេញថ្លៃលើកទី 1|首次报价|Báo giá lần đầu|Unang quotation|Sebut harga pertama
Towers|ប៉ម|滚轮|Cột chọn|Mga tore|Menara
Table|តារាង|表格|Bảng|Talahanayan|Jadual
All styles|គ្រប់ម៉ូដ|全部款式|Tất cả kiểu|Lahat ng istilo|Semua gaya
Timed|បានវាស់ពេល|已测时|Đã đo giờ|Naorasan na|Sudah diukur
Search code, name, machine or style…|ស្វែងរកលេខកូដ ឈ្មោះ ម៉ាស៊ីន ឬម៉ូដ…|搜索编号、名称、机器或款式…|Tìm mã, tên, máy hoặc kiểu…|Hanapin ang code, pangalan, makina o istilo…|Cari kod, nama, mesin atau gaya…
No operation here. Try another category, style or search word.|គ្មានប្រតិបត្តិការនៅទីនេះទេ។ សាកប្រភេទ ម៉ូដ ឬពាក្យស្វែងរកផ្សេង។|这里没有工序。请换一个类别、款式或搜索词。|Không có công đoạn. Hãy thử danh mục, kiểu hoặc từ khóa khác.|Walang operasyon dito. Subukan ang ibang kategorya, istilo o salita.|Tiada operasi di sini. Cuba kategori, gaya atau kata carian lain.
Times on one garment|ចំនួនដងក្នុងមួយអាវ|每件次数|Số lần mỗi sản phẩm|Ilang beses sa isang damit|Kali bagi sehelai pakaian
Last timed|វាស់ចុងក្រោយ|上次测时|Đo lần cuối|Huling oras|Ukuran terakhir
time given by IE|ពេលវេលាកំណត់ដោយ IE|IE 给定时间|thời gian IE đưa ra|oras na bigay ng IE|masa yang diberi IE
time measured from the video|ពេលវេលាវាស់ពីវីដេអូ|从视频测得的时间|thời gian đo từ video|oras na sinukat sa video|masa diukur daripada video
Hand timing|វាស់ដោយដៃ|人工测时|Đo bằng tay|Mano-manong oras|Ukuran manual
time taken with the stopwatch|ពេលវេលាវាស់ដោយនាឡិកា|秒表测得的时间|thời gian đo bằng đồng hồ|oras mula sa stopwatch|masa diambil dengan jam randik
Waiting for the first AI study|រង់ចាំការសិក្សា AI លើកដំបូង|等待首次 AI 研究|Chờ nghiên cứu AI đầu tiên|Naghihintay sa unang AI study|Menunggu kajian AI pertama
pieces per hour|ផលិតផលក្នុងមួយម៉ោង|件/小时|sản phẩm mỗi giờ|piraso bawat oras|helai sejam
Pieces timed|ចំនួនដែលបានវាស់|测时件数|Số sản phẩm đã đo|Pirasong inorasan|Helai diukur
Observed time|ពេលវេលាសង្កេត|观测时间|Thời gian quan sát|Naobserbahang oras|Masa diperhati
Allowance|ពេលបន្ថែម|宽放|Bù hao|Palugit|Elaun
Pick for video analysis|ជ្រើសសម្រាប់វិភាគវីដេអូ|选入视频分析|Chọn để phân tích video|Piliin para sa video analysis|Pilih untuk analisis video
Pick operations that have videos first.|សូមជ្រើសប្រតិបត្តិការដែលមានវីដេអូជាមុនសិន។|请先选择有视频的工序。|Hãy chọn công đoạn có video trước.|Pumili muna ng operasyong may video.|Pilih operasi yang ada video dahulu.
Receiving|ការទទួល|收货|Nhận hàng|Pagtanggap|Penerimaan
Inspection|ការត្រួតពិនិត្យ|验货|Kiểm hàng|Inspeksyon|Pemeriksaan
Storing|ការទុកដាក់|存放|Lưu kho|Pag-iimbak|Penyimpanan
Issuing|ការបើកចេញ|发料|Cấp phát|Pagbibigay|Pengeluaran
Preparing|ការរៀបចំ|准备|Chuẩn bị|Paghahanda|Persediaan
Spreading|ការក្រាលក្រណាត់|拉布|Trải vải|Paglalatag|Hamparan kain
Panel check|ពិនិត្យផ្ទាំង|验片|Kiểm bán thành phẩm|Suri ng panel|Semakan panel
Bundling|ការចងបាច់|扎捆|Bó hàng|Pagbubungkos|Ikatan
Embroidering|ការប៉ាក់|绣花|Thêu|Pagbuburda|Menyulam
Cleaning|ការសម្អាត|清理|Làm sạch|Paglilinis|Pembersihan
Heat transfer|អ៊ុតបិទ|热转印|Ép nhiệt|Heat transfer|Pemindahan haba
Drying|ការសម្ងួត|烘干|Sấy khô|Pagpapatuyo|Pengeringan
Part making|ការធ្វើផ្នែក|做部件|May chi tiết|Paggawa ng bahagi|Buat bahagian
Topstitching|ការដេរពីលើ|压明线|May diễu|Topstitching|Jahitan atas
Buttons & holes|ឡេវ និងរន្ធឡេវ|钮扣与钮门|Nút và khuy|Butones at butas|Butang & lubang
Trimming|ការកាត់អំបោះ|剪线|Cắt chỉ|Paggupit ng sinulid|Potong benang
Spot cleaning|ការលុបស្នាម|去污|Tẩy vết bẩn|Pag-alis ng mantsa|Buang kotoran
Tagging|ការព្យួរស្លាក|挂牌|Gắn thẻ|Paglalagay ng tag|Pasang tag
Folding|ការបត់|折叠|Gấp|Pagtutupi|Lipatan
Bagging|ការដាក់ថង់|入袋|Vào bao|Pagsasako|Masuk beg
Needle check|ការរកម្ជុល|检针|Dò kim|Suri ng karayom|Semakan jarum
Cartons|កេស|纸箱|Thùng carton|Mga karton|Karton
Sorting|ការញែក|分类|Phân loại|Pag-uuri|Pengasingan
Measuring|ការវាស់|量尺寸|Đo thông số|Pagsukat|Ukuran
Final audit|ត្រួតពិនិត្យចុងក្រោយ|尾期查货|Kiểm cuối|Huling audit|Audit akhir
Hoodie|អាវមួក|连帽卫衣|Áo hoodie|Hoodie|Hoodie
Jogger|ខោជ័រជើង|束脚裤|Quần jogger|Jogger|Seluar jogger
Leggings|ខោជើងតឹង|紧身裤|Quần legging|Leggings|Legging
Forklift|រថយន្តលើកទំនិញ|叉车|Xe nâng|Forklift|Forklift
Trolley|រទេះរុញ|推车|Xe đẩy|Troli|Troli
Fabric inspection machine|ម៉ាស៊ីនពិនិត្យក្រណាត់|验布机|Máy kiểm vải|Makina sa pagsuri ng tela|Mesin periksa kain
Fabric relaxing machine|ម៉ាស៊ីនសម្រាកក្រណាត់|松布机|Máy xả vải|Makina sa pagrelaks ng tela|Mesin rehat kain
Spreading machine|ម៉ាស៊ីនក្រាលក្រណាត់|拉布机|Máy trải vải|Makina sa paglatag|Mesin hampar kain
Straight knife|ម៉ាស៊ីនកាត់កាំបិតត្រង់|直刀裁剪机|Máy cắt đứng|Straight knife|Pisau lurus
Auto cutter|ម៉ាស៊ីនកាត់ស្វ័យប្រវត្តិ|自动裁床|Máy cắt tự động|Awtomatikong pamutol|Pemotong automatik
Band knife|ម៉ាស៊ីនកាត់កាំបិតខ្សែ|带刀机|Máy cắt vòng|Band knife|Pisau jalur
Die cutter|ម៉ាស៊ីនកាត់ពុម្ព|冲裁机|Máy dập|Die cutter|Pemotong acuan
Rib cutter|ម៉ាស៊ីនកាត់កន្ដោប|罗纹裁剪机|Máy cắt bo|Pamutol ng rib|Pemotong rib
Screen print table|តុបោះពុម្ព|丝印台|Bàn in lụa|Mesa ng screen print|Meja cetak skrin
Pad printer|ម៉ាស៊ីនបោះពុម្ពស្លាក|移印机|Máy in tampon|Pad printer|Pencetak pad
Tunnel dryer|ឡសម្ងួត|隧道烘干机|Lò sấy hầm|Tunnel dryer|Pengering terowong
Industrial washer|ម៉ាស៊ីនបោកឧស្សាហកម្ម|工业洗衣机|Máy giặt công nghiệp|Pang-industriyang washer|Mesin basuh industri
Hydro extractor|ម៉ាស៊ីនពូតទឹក|脱水机|Máy vắt|Hydro extractor|Mesin pemerah air
Tumble dryer|ម៉ាស៊ីនសម្ងួត|烘干机|Máy sấy|Tumble dryer|Mesin pengering
Thread suction machine|ម៉ាស៊ីនបឺតអំបោះ|吸线机|Máy hút chỉ|Makinang panghigop ng sinulid|Mesin sedut benang
Spot cleaning gun|កាំភ្លើងលុបស្នាម|去污枪|Súng tẩy vết|Spot cleaning gun|Pistol pembersih
Form finisher|ម៉ាស៊ីនអ៊ុតរាងអាវ|人像整烫机|Máy ủi phom|Form finisher|Mesin bentuk pakaian
Dehumidifier|ម៉ាស៊ីនស្រូបសំណើម|抽湿机|Máy hút ẩm|Dehumidifier|Penyahlembap
Barcode scanner|ម៉ាស៊ីនស្កេនបាកូដ|条码扫描器|Máy quét mã vạch|Barcode scanner|Pengimbas kod bar
Carton sealer|ម៉ាស៊ីនបិទកេស|封箱机|Máy dán thùng|Carton sealer|Mesin tutup karton
`;

// lower-cased English → [km, zh, vi, tl, ms]
export const CE_DICT = (() => {
  const m = new Map();
  RAW.split("\n").forEach((line) => {
    const p = line.split("|");
    if (p.length < 3) return;
    m.set(p[0].trim().toLowerCase(), p.slice(1).map((s) => s.trim()));
  });
  return m;
})();
export const CE_LANG_COL = { km: 0, zh: 1, vi: 2, tl: 3, ms: 4 };
