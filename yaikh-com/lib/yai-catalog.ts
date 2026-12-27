/* What Yai is made of, as the website chat shows it: the agents, what each one does, its apps in the demo, the plans
 * and the partners. Used by the chat panel (cards) and by the server (facts for the M4), so both always say the same.
 * PUBLIC facts only: everything here can be told to any visitor. Every link opens the sample factory. */

/* Same order as LANGS in app/i18n.tsx, with Vietnamese last. */
export const CHAT_LANGS = ["en", "km", "zh", "ja", "ko", "bn", "hi", "vi"] as const;
export type ChatUiLang = (typeof CHAT_LANGS)[number];
export type T8 = [string, string, string, string, string, string, string, string];
export const tr = (row: readonly string[], lang: string) => row[Math.max(0, CHAT_LANGS.indexOf(lang as ChatUiLang))] || row[0];

export type Agent = {
  id: string; group: "office" | "factory" | "boss";
  name: T8; /** functions, split by "|" */ does: T8;
  /** app name (as on screen) and its page under /experience/dashboard */
  apps: Array<[string, string?]>;
  keys: RegExp;
};
const D = "/experience/dashboard/";
export const appHref = (path?: string) => (path ? D + path : "");

export const AGENTS: Agent[] = [
  {
    id: "hr", group: "office",
    name: ["HR", "ធនធានមនុស្ស", "人事", "人事", "인사", "এইচআর", "एचआर", "Nhân sự"],
    does: [
      "Employee records and contracts|Attendance, overtime and leave|Recruitment and training|Payslips, NSSF and work permits",
      "ឯកសារបុគ្គលិក និងកិច្ចសន្យា|វត្តមាន ថែមម៉ោង និងការឈប់សម្រាក|ការជ្រើសរើស និងការបណ្តុះបណ្តាល|ប័ណ្ណបើកប្រាក់ខែ ប.ស.ស. និងប័ណ្ណការងារ",
      "员工档案与合同|考勤、加班与请假|招聘与培训|工资单、NSSF 与工作许可",
      "従業員の記録と契約|勤怠・残業・休暇|採用と研修|給与明細・NSSF・労働許可",
      "직원 기록과 계약|근태, 초과근무, 휴가|채용과 교육|급여명세서, NSSF, 취업 허가",
      "কর্মীর তথ্য ও চুক্তি|হাজিরা, ওভারটাইম ও ছুটি|নিয়োগ ও প্রশিক্ষণ|পেস্লিপ, NSSF ও ওয়ার্ক পারমিট",
      "कर्मचारी रिकॉर्ड और अनुबंध|हाज़िरी, ओवरटाइम और छुट्टी|भर्ती और प्रशिक्षण|पेस्लिप, NSSF और वर्क परमिट",
      "Hồ sơ nhân viên và hợp đồng|Chấm công, tăng ca và nghỉ phép|Tuyển dụng và đào tạo|Phiếu lương, NSSF và giấy phép lao động",
    ],
    apps: [["YHR", "yhr"], ["Org Chart", "org-chart-master"], ["Training", "submenu/training"], ["Temporary Worker", "submenu/temp-worker"], ["Speak Up", "speak-up"]],
    keys: /\bhr\b|human resource|payroll|payslip|attendance|\bleave\b|overtime|recruit|ធនធានមនុស្ស|បុគ្គលិក|វត្តមាន|人事|人力|考勤|勤怠|인사|근태|এইচআর|হাজিরা|एचआर|हाज़िरी|nhân sự|chấm công/i,
  },
  {
    id: "accounting", group: "office",
    name: ["Accounting", "គណនេយ្យ", "会计", "会計", "회계", "হিসাব", "लेखा", "Kế toán"],
    does: [
      "Income, expenses and the books|Purchase requests and bill claims|Invoices, e-invoicing and tax|Salary and shipping bills",
      "ចំណូល ចំណាយ និងបញ្ជីគណនេយ្យ|សំណើទិញ និងការទាមទារសំណង|វិក្កយបត្រ វិក្កយបត្រអេឡិចត្រូនិក និងពន្ធ|វិក្កយបត្រប្រាក់ខែ និងដឹកជញ្ជូន",
      "收入、支出与账簿|采购申请与报销|发票、电子发票与税务|工资账单与运输账单",
      "収入・支出・帳簿|購入申請と経費精算|請求書・電子インボイス・税務|給与と輸送の支払い",
      "수입, 지출, 장부|구매 요청과 비용 청구|송장, 전자송장, 세금|급여와 운송 비용",
      "আয়, ব্যয় ও হিসাবের খাতা|ক্রয় অনুরোধ ও বিল দাবি|ইনভয়েস, ই-ইনভয়েস ও কর|বেতন ও শিপিং বিল",
      "आय, खर्च और बहीखाता|खरीद अनुरोध और बिल क्लेम|इनवॉइस, ई-इनवॉइस और टैक्स|वेतन और शिपिंग बिल",
      "Thu, chi và sổ sách|Đề nghị mua hàng và thanh toán chi phí|Hóa đơn, hóa đơn điện tử và thuế|Chi phí lương và vận chuyển",
    ],
    apps: [["i Accounting", "submenu/accountant"], ["Purchase Request", "submenu/purchase-request"], ["Bill Claim", "bill-claim"], ["Salary Bill", "salary-bill"], ["Shipping Bill", "shipping-bill"], ["IEWS ACC"]],
    keys: /account|bookkeep|\btax\b|invoice|voucher|expense|គណនេយ្យ|ពន្ធ|វិក្កយបត្រ|会计|财务|税|会計|회계|세금|হিসাব|लेखा|kế toán|thuế/i,
  },
  {
    id: "sales", group: "office",
    name: ["Sales", "ការលក់", "销售", "営業", "영업", "বিক্রয়", "बिक्री", "Bán hàng"],
    does: [
      "Quotations and customer orders|Sales invoices|Clients, contracts and follow-ups",
      "សម្រង់តម្លៃ និងការបញ្ជាទិញ|វិក្កយបត្រលក់|អតិថិជន កិច្ចសន្យា និងការតាមដាន",
      "报价与客户订单|销售发票|客户、合同与跟进",
      "見積もりと受注|売上請求書|顧客・契約・フォロー",
      "견적과 고객 주문|판매 송장|고객, 계약, 후속 관리",
      "কোটেশন ও গ্রাহকের অর্ডার|বিক্রয় ইনভয়েস|গ্রাহক, চুক্তি ও ফলো-আপ",
      "कोटेशन और ग्राहक ऑर्डर|बिक्री इनवॉइस|ग्राहक, अनुबंध और फ़ॉलो-अप",
      "Báo giá và đơn hàng|Hóa đơn bán hàng|Khách hàng, hợp đồng và theo dõi",
    ],
    apps: [["Sales", "sales"]],
    keys: /\bsales\b|quotation|ការលក់|销售|报价|営業|영업|বিক্রয়|बिक्री|bán hàng/i,
  },
  {
    id: "admin", group: "office",
    name: ["Admin", "រដ្ឋបាល", "行政", "総務", "총무", "অ্যাডমিন", "एडमिन", "Hành chính"],
    does: [
      "Support tickets|Gate passes for people and goods|Meeting rooms and company cars|Fire alarm and CCTV",
      "សំណើជំនួយ|ប័ណ្ណចេញចូលសម្រាប់មនុស្ស និងទំនិញ|បន្ទប់ប្រជុំ និងរថយន្តក្រុមហ៊ុន|ប្រព័ន្ធរោទ៍អគ្គិភ័យ និងកាមេរ៉ា CCTV",
      "内部支持工单|人员与货物出门证|会议室与公司用车|火警与监控",
      "社内サポート|人と荷物の入退場許可|会議室と社用車|火災報知と監視カメラ",
      "지원 요청|사람과 물품 출입증|회의실과 회사 차량|화재 경보와 CCTV",
      "সাপোর্ট টিকিট|মানুষ ও পণ্যের গেট পাস|মিটিং রুম ও কোম্পানির গাড়ি|ফায়ার অ্যালার্ম ও সিসিটিভি",
      "सपोर्ट टिकट|लोगों और सामान के गेट पास|मीटिंग रूम और कंपनी की कार|फ़ायर अलार्म और CCTV",
      "Yêu cầu hỗ trợ|Giấy ra vào cổng cho người và hàng|Phòng họp và xe công ty|Báo cháy và camera",
    ],
    apps: [["Support Ticket", "ticket"], ["Y Shop", "y-shop"], ["Gate Pass", "gatepass"], ["Meeting Room", "meeting-room"], ["Car Booking", "car-booking"], ["Fire Alarm", "fire-alarm"], ["CCTV", "cctv"]],
    keys: /\badmin\b|gate ?pass|meeting room|car booking|support ticket|cctv|fire alarm|រដ្ឋបាល|ប័ណ្ណចេញចូល|行政|出门证|会议室|総務|총무|অ্যাডমিন|एडमिन|hành chính/i,
  },
  {
    id: "csr", group: "office",
    name: ["CSR & AiOT", "CSR និង AiOT", "CSR 与 AiOT", "CSR・AiOT", "CSR · AiOT", "CSR ও AiOT", "CSR और AiOT", "CSR và AiOT"],
    does: [
      "Audit plans and certificates|Digital audits and the 6S checklist|Energy, air, water, waste and chemicals|Readings sent by AiOT sensors",
      "ផែនការសវនកម្ម និងវិញ្ញាបនបត្រ|សវនកម្មឌីជីថល និងបញ្ជី 6S|ថាមពល ខ្យល់ ទឹក កាកសំណល់ និងសារធាតុគីមី|ទិន្នន័យផ្ញើពីឧបករណ៍ AiOT",
      "审核计划与证书|数字化审核与 6S 检查表|能源、空气、用水、废弃物与化学品|AiOT 传感器自动上传读数",
      "監査計画と認証|デジタル監査と6Sチェック|エネルギー・空気・水・廃棄物・化学品|AiOTセンサーの計測値",
      "감사 계획과 인증서|디지털 감사와 6S 점검표|에너지, 공기, 물, 폐기물, 화학물질|AiOT 센서가 보내는 측정값",
      "অডিট পরিকল্পনা ও সার্টিফিকেট|ডিজিটাল অডিট ও 6S চেকলিস্ট|শক্তি, বাতাস, পানি, বর্জ্য ও রাসায়নিক|AiOT সেন্সরের রিডিং",
      "ऑडिट योजना और प्रमाणपत्र|डिजिटल ऑडिट और 6S चेकलिस्ट|ऊर्जा, हवा, पानी, कचरा और रसायन|AiOT सेंसर की रीडिंग",
      "Kế hoạch đánh giá và chứng nhận|Đánh giá số và bảng kiểm 6S|Năng lượng, không khí, nước, chất thải và hóa chất|Số đo từ cảm biến AiOT",
    ],
    apps: [["Compliance", "compliance"], ["AiOT", "esg"], ["Water", "water"], ["Chemical", "chemical"]],
    keys: /\bcsr\b|\besg\b|complian|audit|sustainab|ai ?ot|sensor|អនុលោម|សវនកម្ម|合规|审核|传感器|監査|センサー|감사|센서|অডিট|ऑडिट|đánh giá|cảm biến/i,
  },
  {
    id: "shipping", group: "office",
    name: ["Shipping", "ការដឹកជញ្ជូន", "船务", "出荷・輸送", "선적", "শিপিং", "शिपिंग", "Vận chuyển"],
    does: [
      "Import and export requests|Containers, FCL and LCL|Customs steps and deliveries",
      "សំណើនាំចូល និងនាំចេញ|កុងតឺន័រ FCL និង LCL|ជំហានគយ និងការដឹកជញ្ជូន",
      "进口与出口申请|集装箱：整柜与拼柜|清关步骤与交货",
      "輸入・輸出の依頼|コンテナ（FCL・LCL）|通関と配送",
      "수입과 수출 요청|컨테이너(FCL, LCL)|통관 단계와 배송",
      "আমদানি ও রপ্তানি অনুরোধ|কন্টেইনার, FCL ও LCL|কাস্টমস ধাপ ও ডেলিভারি",
      "आयात और निर्यात अनुरोध|कंटेनर, FCL और LCL|कस्टम्स के चरण और डिलीवरी",
      "Yêu cầu nhập và xuất khẩu|Container, FCL và LCL|Thủ tục hải quan và giao hàng",
    ],
    apps: [["Shipping", "shipping/request"], ["Shipping Bill", "shipping-bill"]],
    keys: /shipping|container|customs|\b[fl]cl\b|ដឹកជញ្ជូន|កុងតឺន័រ|គយ|船务|集装箱|清关|海关|通関|コンテナ|선적|통관|শিপিং|शिपिंग|vận chuyển|hải quan/i,
  },
  {
    id: "egov", group: "office",
    name: ["E-Government", "សេវារដ្ឋាភិបាល", "电子政务", "電子政府", "전자정부", "ই-গভর্নমেন্ট", "ई-गवर्नमेंट", "Chính phủ điện tử"],
    does: [
      "Tax, customs, labour and NSSF portals in one place|Which office handles which paper|CamDigiKey and Verify.gov.kh",
      "ប្រព័ន្ធពន្ធ គយ ការងារ និង ប.ស.ស. នៅកន្លែងតែមួយ|ឯកសារណា ទៅស្ថាប័នណា|CamDigiKey និង Verify.gov.kh",
      "税务、海关、劳工与 NSSF 门户集中在一处|哪份文件找哪个部门|CamDigiKey 与 Verify.gov.kh",
      "税務・税関・労働・NSSFの窓口を一か所に|どの書類がどの役所か|CamDigiKey と Verify.gov.kh",
      "세무, 세관, 노동, NSSF 포털을 한곳에|어떤 서류를 어느 기관에서|CamDigiKey와 Verify.gov.kh",
      "কর, কাস্টমস, শ্রম ও NSSF পোর্টাল এক জায়গায়|কোন কাগজ কোন দপ্তরে|CamDigiKey ও Verify.gov.kh",
      "टैक्स, कस्टम्स, श्रम और NSSF पोर्टल एक जगह|कौन सा काग़ज़ किस विभाग में|CamDigiKey और Verify.gov.kh",
      "Cổng thuế, hải quan, lao động và NSSF ở một nơi|Giấy tờ nào thuộc cơ quan nào|CamDigiKey và Verify.gov.kh",
    ],
    apps: [["E-Government", "submenu/e-government"]],
    keys: /e-?gov|government|ministry|camdigikey|verify\.gov|រដ្ឋាភិបាល|ក្រសួង|政府|政务|部委|政府|정부|সরকার|सरकार|chính phủ/i,
  },
  {
    id: "mrp", group: "factory",
    name: ["MRP · Materials", "MRP · សម្ភារៈ", "MRP · 物料", "MRP・資材", "MRP · 자재", "MRP · উপকরণ", "MRP · सामग्री", "MRP · Vật tư"],
    does: [
      "Suppliers and material orders|Packing lists and delivery orders|Ship, truck and customs tracking|Ordered against required",
      "អ្នកផ្គត់ផ្គង់ និងការបញ្ជាទិញសម្ភារៈ|បញ្ជីវេចខ្ចប់ និងបញ្ជាដឹកជញ្ជូន|តាមដាននាវា រថយន្ត និងគយ|ប្រៀបធៀបការបញ្ជាទិញ និងតម្រូវការ",
      "供应商与物料订单|装箱单与送货单|船、车与清关跟踪|订购量对比需求量",
      "仕入先と資材の発注|パッキングリストと納品書|船・トラック・通関の追跡|発注量と必要量の比較",
      "공급업체와 자재 주문|포장 명세서와 배송 지시서|선박, 트럭, 통관 추적|주문량과 필요량 비교",
      "সরবরাহকারী ও উপকরণের অর্ডার|প্যাকিং লিস্ট ও ডেলিভারি অর্ডার|জাহাজ, ট্রাক ও কাস্টমস ট্র্যাকিং|অর্ডার বনাম প্রয়োজন",
      "सप्लायर और सामग्री ऑर्डर|पैकिंग लिस्ट और डिलीवरी ऑर्डर|जहाज़, ट्रक और कस्टम्स ट्रैकिंग|ऑर्डर बनाम ज़रूरत",
      "Nhà cung cấp và đơn đặt vật tư|Phiếu đóng gói và lệnh giao hàng|Theo dõi tàu, xe và hải quan|So sánh đã đặt và cần dùng",
    ],
    apps: [["MRP", "submenu/mrp"]],
    keys: /\bmrp\b|material|supplier|សម្ភារៈ|អ្នកផ្គត់ផ្គង់|物料|供应商|資材|仕入|자재|공급업체|উপকরণ|सामग्री|vật tư|nhà cung cấp/i,
  },
  {
    id: "qa", group: "factory",
    name: ["QA · Quality", "QA · គុណភាព", "QA · 质量", "QA・品質", "QA · 품질", "QA · মান", "QA · गुणवत्ता", "QA · Chất lượng"],
    does: [
      "Fabric, cutting, sewing and final inspections|Defects and AQL|Buyer audits and corrective actions",
      "ត្រួតពិនិត្យក្រណាត់ ការកាត់ ការដេរ និងចុងក្រោយ|កំហុសផលិត និង AQL|សវនកម្មអ្នកទិញ និងវិធានការកែតម្រូវ",
      "面料、裁剪、车缝与终检|疵点与 AQL|买家审核与纠正措施",
      "生地・裁断・縫製・最終検査|不良とAQL|バイヤー監査と是正処置",
      "원단, 재단, 봉제, 최종 검사|불량과 AQL|바이어 감사와 시정 조치",
      "কাপড়, কাটিং, সেলাই ও ফাইনাল পরিদর্শন|ত্রুটি ও AQL|বায়ার অডিট ও সংশোধনমূলক ব্যবস্থা",
      "कपड़ा, कटिंग, सिलाई और फ़ाइनल जाँच|डिफ़ेक्ट और AQL|बायर ऑडिट और सुधारात्मक कदम",
      "Kiểm vải, cắt, may và kiểm cuối|Lỗi và AQL|Đánh giá của khách mua và hành động khắc phục",
    ],
    apps: [["YQMS", "submenu/yqms"], ["Quality Monitoring", "yqms/quality-monitoring"], ["Call Out", "call-out"]],
    keys: /\bqa\b|\bqc\b|yqms|quality|inspect|defect|\baql\b|គុណភាព|ត្រួតពិនិត្យ|质量|品质|检验|疵点|品質|検査|품질|검사|গুণমান|মান নিয়ন্ত্রণ|गुणवत्ता|chất lượng|kiểm hàng/i,
  },
  {
    id: "production", group: "factory",
    name: ["Production", "ផលិតកម្ម", "生产", "生産", "생산", "উৎপাদন", "उत्पादन", "Sản xuất"],
    does: [
      "Fabric and accessories warehouse|Quantities from roll to carton|Output by line",
      "ឃ្លាំងក្រណាត់ និងគ្រឿងបន្លាស់|បរិមាណពីរមូរក្រណាត់ដល់ប្រអប់|ទិន្នផលតាមខ្សែ",
      "面料与辅料仓库|从布卷到纸箱的数量|各产线产量",
      "生地と副資材の倉庫|反物からカートンまでの数量|ライン別の生産数",
      "원단과 부자재 창고|원단 롤부터 카톤까지 수량|라인별 생산량",
      "কাপড় ও অ্যাকসেসরিজ গুদাম|রোল থেকে কার্টন পর্যন্ত পরিমাণ|লাইনভিত্তিক উৎপাদন",
      "कपड़ा और एक्सेसरीज़ गोदाम|रोल से कार्टन तक की मात्रा|लाइन के हिसाब से उत्पादन",
      "Kho vải và phụ liệu|Số lượng từ cuộn vải đến thùng|Sản lượng theo chuyền",
    ],
    apps: [["FC", "submenu/fc"], ["YWIP", "ywip"]],
    keys: /production|warehouse|\bfc\b|ywip|\bwip\b|output|fabric|ផលិតកម្ម|ឃ្លាំង|ក្រណាត់|生产|仓库|面料|生産|倉庫|생산|창고|উৎপাদন|গুদাম|उत्पादन|गोदाम|sản xuất|kho vải/i,
  },
  {
    id: "ce", group: "factory",
    name: ["CE · Methods & cost", "CE · វិធីសាស្ត្រ និងថ្លៃដើម", "CE · 工时与成本", "CE・工程とコスト", "CE · 공정과 원가", "CE · পদ্ধতি ও খরচ", "CE · विधि और लागत", "CE · Phương pháp và chi phí"],
    does: [
      "Standard times and operation videos|Line balancing and machine layout|Efficiency and cost per style",
      "ពេលវេលាស្តង់ដារ និងវីដេអូប្រតិបត្តិការ|តុល្យភាពខ្សែ និងប្លង់ម៉ាស៊ីន|ប្រសិទ្ធភាព និងថ្លៃដើមតាមម៉ូដ",
      "标准工时与操作视频|产线平衡与机器布局|效率与单款成本",
      "標準時間と作業動画|ライン編成と機械レイアウト|効率とスタイル別コスト",
      "표준 시간과 작업 영상|라인 밸런싱과 기계 배치|효율과 스타일별 원가",
      "স্ট্যান্ডার্ড টাইম ও অপারেশন ভিডিও|লাইন ব্যালান্সিং ও মেশিন লেআউট|দক্ষতা ও স্টাইলভিত্তিক খরচ",
      "स्टैंडर्ड टाइम और ऑपरेशन वीडियो|लाइन बैलेंसिंग और मशीन लेआउट|दक्षता और स्टाइल की लागत",
      "Thời gian chuẩn và video thao tác|Cân bằng chuyền và bố trí máy|Hiệu suất và chi phí theo mã hàng",
    ],
    apps: [["CE", "ce"], ["Machine layout", "ce/machine-layout"], ["Operation video", "ce/operation-video"]],
    keys: /\bce\b|\bs(a|m)[mv]\b|standard time|line balanc|efficien|costing|ពេលវេលាស្តង់ដារ|工时|产线平衡|効率|標準時間|표준 시간|효율|দক্ষতা|दक्षता|hiệu suất|cân bằng chuyền/i,
  },
  {
    id: "ytm", group: "factory",
    name: ["YTM · Machines", "YTM · ម៉ាស៊ីន", "YTM · 设备", "YTM・機械", "YTM · 기계", "YTM · মেশিন", "YTM · मशीन", "YTM · Máy móc"],
    does: [
      "Machine repairs and requests|Routine maintenance calendar|Needles and spare parts|Machine layout by line",
      "ការជួសជុល និងសំណើម៉ាស៊ីន|ប្រតិទិនថែទាំប្រចាំ|ម្ជុល និងគ្រឿងបន្លាស់|ប្លង់ម៉ាស៊ីនតាមខ្សែ",
      "机器维修与申请|例行保养日历|机针与备件|各产线机器布局",
      "機械の修理と依頼|定期保全カレンダー|針と予備部品|ライン別の機械配置",
      "기계 수리와 요청|정기 점검 달력|바늘과 예비 부품|라인별 기계 배치",
      "মেশিন মেরামত ও অনুরোধ|নিয়মিত রক্ষণাবেক্ষণ ক্যালেন্ডার|সুই ও খুচরা যন্ত্রাংশ|লাইনভিত্তিক মেশিন লেআউট",
      "मशीन मरम्मत और अनुरोध|नियमित रखरखाव कैलेंडर|सुई और स्पेयर पार्ट्स|लाइन के हिसाब से मशीन लेआउट",
      "Sửa chữa và yêu cầu máy|Lịch bảo trì định kỳ|Kim và phụ tùng|Bố trí máy theo chuyền",
    ],
    apps: [["YTM", "ytm"], ["YTM Shop", "ytm-shop"]],
    keys: /\bytm\b|\btpm\b|machine|maintenance|repair|mechanic|needle|spare part|ម៉ាស៊ីន|ជួសជុល|ថែទាំ|机器|设备|维修|保养|機械|保全|修理|기계|수리|মেশিন|মেরামত|मशीन|मरम्मत|máy móc|bảo trì/i,
  },
  {
    id: "4dp", group: "factory",
    name: ["4DP · Planning", "4DP · ផែនការ", "4DP · 计划", "4DP・計画", "4DP · 계획", "4DP · পরিকল্পনা", "4DP · योजना", "4DP · Kế hoạch"],
    does: [
      "Master plan by line and day|Line capacity|Which order runs where, and when",
      "ផែនការមេតាមខ្សែ និងថ្ងៃ|សមត្ថភាពខ្សែផលិតកម្ម|ការបញ្ជាទិញណា ផលិតនៅណា និងពេលណា",
      "按产线与日期的总计划|产线产能|哪张订单在哪条线、什么时候做",
      "ライン・日別のマスタープラン|ラインの生産能力|どの注文をどこでいつ流すか",
      "라인과 날짜별 마스터 플랜|라인 생산 능력|어떤 주문을 어디서 언제 생산할지",
      "লাইন ও দিনভিত্তিক মাস্টার প্ল্যান|লাইনের সক্ষমতা|কোন অর্ডার কোথায়, কখন চলবে",
      "लाइन और दिन के हिसाब से मास्टर प्लान|लाइन की क्षमता|कौन सा ऑर्डर कहाँ और कब चलेगा",
      "Kế hoạch tổng theo chuyền và ngày|Năng lực chuyền|Đơn nào chạy ở đâu, khi nào",
    ],
    apps: [["4DP", "4dp/master-plan"]],
    keys: /\b4 ?dp\b|planning|master plan|capacity|schedule orders|ផែនការផលិត|ផែនការមេ|排产|总计划|产能|生産計画|생산 계획|উৎপাদন পরিকল্পনা|उत्पादन योजना|kế hoạch sản xuất/i,
  },
  {
    id: "ypi", group: "factory",
    name: ["YPI · Tech-packs", "YPI · ឯកសារបច្ចេកទេស", "YPI · 工艺包", "YPI・テックパック", "YPI · 테크팩", "YPI · টেক-প্যাক", "YPI · टेक-पैक", "YPI · Tech-pack"],
    does: [
      "Tech-packs in three languages or more|Sample development plan|Bill of materials, markers and cut plan",
      "ឯកសារបច្ចេកទេសជាបីភាសា ឬច្រើនជាងនេះ|ផែនការអភិវឌ្ឍគំរូ|បញ្ជីសម្ភារៈ ម៉ាកឃ័រ និងផែនការកាត់",
      "三种或更多语言的工艺包|样衣开发计划|物料清单、唛架与裁剪计划",
      "3言語以上のテックパック|サンプル開発計画|部品表・マーカー・裁断計画",
      "3개 이상 언어의 테크팩|샘플 개발 계획|자재 명세서, 마커, 재단 계획",
      "তিন বা তার বেশি ভাষায় টেক-প্যাক|স্যাম্পল পরিকল্পনা|উপকরণ তালিকা, মার্কার ও কাট প্ল্যান",
      "तीन या ज़्यादा भाषाओं में टेक-पैक|सैंपल योजना|सामग्री सूची, मार्कर और कट प्लान",
      "Tech-pack bằng ba ngôn ngữ trở lên|Kế hoạch phát triển mẫu|Định mức vật tư, sơ đồ và kế hoạch cắt",
    ],
    apps: [["YPI", "submenu/ypi"]],
    keys: /\bypi\b|tech.?pack|sample|marker|bill of material|\bbom\b|ឯកសារបច្ចេកទេស|គំរូ|工艺|样衣|唛架|テックパック|サンプル|테크팩|샘플|টেক.?প্যাক|टेक.?पैक|sơ đồ cắt/i,
  },
  {
    id: "social", group: "office",
    name: ["Social", "បណ្តាញសង្គម", "社交媒体", "SNS", "소셜", "সোশ্যাল", "सोशल", "Mạng xã hội"],
    does: [
      "The factory's social media posts", "ការបង្ហោះលើបណ្តាញសង្គមរបស់រោងចក្រ", "工厂的社交媒体发布", "工場のSNS投稿",
      "공장의 소셜 미디어 게시물", "কারখানার সোশ্যাল মিডিয়া পোস্ট", "फैक्ट्री के सोशल मीडिया पोस्ट", "Bài đăng mạng xã hội của nhà máy",
    ],
    apps: [],
    keys: /social (media|agent|pa)|បណ្តាញសង្គម|社交媒体|\bsns\b|소셜|সোশ্যাল|सोशल|mạng xã hội/i,
  },
  {
    id: "bigbrain", group: "boss",
    name: ["Big Brain", "Big Brain", "Big Brain", "Big Brain", "Big Brain", "Big Brain", "Big Brain", "Big Brain"],
    does: [
      "Answers for the boss across every department|Management dashboard|Work procedures (SOP) and system analysis",
      "ឆ្លើយសំណួរថ្នាក់ដឹកនាំពីគ្រប់ផ្នែក|ផ្ទាំងគ្រប់គ្រង|នីតិវិធីការងារ (SOP) និងការវិភាគប្រព័ន្ធ",
      "为老板回答所有部门的问题|管理看板|作业流程（SOP）与系统分析",
      "全部門について経営者の質問に答える|経営ダッシュボード|業務手順（SOP）とシステム分析",
      "모든 부서에 대한 경영자의 질문에 답변|경영 대시보드|업무 절차(SOP)와 시스템 분석",
      "সব বিভাগ নিয়ে মালিকের প্রশ্নের উত্তর|ম্যানেজমেন্ট ড্যাশবোর্ড|কাজের নিয়ম (SOP) ও সিস্টেম বিশ্লেষণ",
      "हर विभाग पर मालिक के सवालों के जवाब|मैनेजमेंट डैशबोर्ड|कार्य प्रक्रिया (SOP) और सिस्टम विश्लेषण",
      "Trả lời lãnh đạo về mọi phòng ban|Bảng điều hành quản lý|Quy trình làm việc (SOP) và phân tích hệ thống",
    ],
    apps: [["Management Dashboard", "management-dashboard"], ["SOP", "sop-map"], ["System Analysis", "system-analysis"]],
    keys: /big ?brain|general manager|management dashboard|\bsop\b|\bboss\b|ថ្នាក់ដឹកនាំ|老板|管理层|経営者|경영자|মালিক|मालिक|lãnh đạo/i,
  },
];
export const agentById = (id?: string) => AGENTS.find((a) => a.id === id);

export type PlanRow = { id: string; name: string; usd: number; users: string; once?: boolean };
export const PLANS: PlanRow[] = [
  { id: "starter", name: "Cloud Starter", usd: 120, users: "5" },
  { id: "growth", name: "Cloud Growth", usd: 750, users: "5–300" },
  { id: "enterprise", name: "Cloud Enterprise", usd: 1200, users: "300–1,000" },
  { id: "server", name: "Ai Server", usd: 2500, users: "1,000+", once: true },
];

/** What a chat answer can show under its text. */
export type Block =
  | { type: "products" } | { type: "agents" } | { type: "agent"; id: string } | { type: "prices"; plan?: string }
  | { type: "partners" } | { type: "demo" } | { type: "apps" } | { type: "person"; note?: string };
