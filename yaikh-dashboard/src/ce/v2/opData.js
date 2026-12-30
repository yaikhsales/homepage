// CE v2 · the factory's departments in the order the garment goes through them, the kinds of work each one does, and the
// hand-timed operations outside the sewing line (Gamini, 2026-12-30: "warehouse, cutting, embroidery, printing, sewing,
// washing, finishing, packing, quality control — that's the sequence"; pressing is finishing, checking is quality control).
// These are the presets; an admin changes the lists in IE Master Settings (setup.js).
// Training demo: every code, name and time is made up. Khmer and Chinese names are workshop words, for IE to check.
export const SEED_DEPTS = ["Warehouse", "Cutting", "Embroidery", "Printing", "Sewing", "Washing", "Finishing", "Packing", "Quality Control"];
export const SEED_CATS = {
  Warehouse: ["Receiving", "Inspection", "Storing", "Issuing"],
  Cutting: ["Preparing", "Spreading", "Cutting", "Fusing", "Panel check", "Bundling"],
  Embroidery: ["Preparing", "Embroidering", "Cleaning", "Checking"],
  Printing: ["Preparing", "Printing", "Heat transfer", "Drying", "Checking"],
  Sewing: ["Part making", "Joining", "Attaching", "Hemming", "Topstitching", "Buttons & holes", "Bartack"],
  Washing: ["Preparing", "Washing", "Drying", "Checking"],
  Finishing: ["Trimming", "Spot cleaning", "Pressing", "Tagging"],
  Packing: ["Preparing", "Folding", "Bagging", "Needle check", "Cartons"],
  "Quality Control": ["Sorting", "Measuring", "Checking", "Final audit"],
};
export const SEED_CODES = { Warehouse: "WH", Cutting: "CT", Embroidery: "EM", Printing: "PR", Sewing: "OP", Washing: "WS", Finishing: "FN", Packing: "PK", "Quality Control": "QC" };
export const SEED_STYLES = ["T-Shirt", "Polo", "Hoodie", "Jacket", "Pants", "Jogger", "Leggings", "Shorts", "Dress"];

const T = "Manual / Table";
// code, English, Khmer, Chinese, kind of work, minutes, machine, style ("" = every style), part
const LIST = {
  Warehouse: [
    ["Unload fabric rolls", "ដាក់ក្រណាត់ចុះពីឡាន", "卸布", "Receiving", 0.04, "Forklift"], ["Count and label rolls", "រាប់ និងបិទលេខរមូរ", "点布贴标", "Receiving", 0.03, T],
    ["Count the trims", "រាប់គ្រឿងផ្សំ", "点辅料", "Receiving", 0.06, T], ["Inspect fabric", "ពិនិត្យក្រណាត់", "验布", "Inspection", 0.15, "Fabric inspection machine"],
    ["Check colour lots", "ពិនិត្យពណ៌តាមឡូត៍", "对色分缸", "Inspection", 0.04, "Light box"], ["Put rolls on the rack", "រៀបរមូរលើធ្នើ", "布卷上架", "Storing", 0.03, "Forklift"],
    ["Pack trims by order", "រៀបគ្រឿងផ្សំតាមការបញ្ជាទិញ", "按单配辅料", "Issuing", 0.08, T], ["Issue fabric to cutting", "បើកក្រណាត់ឱ្យផ្នែកកាត់", "发布到裁床", "Issuing", 0.04, "Trolley"]],
  Cutting: [
    ["Spread fabric", "", "", "Spreading", 0.28, "Spreading machine"], ["Cut panels", "", "", "Cutting", 0.34, "Straight knife"], ["Number and bundle panels", "", "", "Bundling", 0.22, T],
    ["Relax fabric rolls", "សម្រាកក្រណាត់មុនកាត់", "松布", "Preparing", 0.06, "Fabric relaxing machine"], ["Lay the marker", "ដាក់ក្រដាសពុម្ព", "铺唛架", "Preparing", 0.05, T],
    ["Cut with the auto cutter", "កាត់ដោយម៉ាស៊ីនស្វ័យប្រវត្តិ", "自动裁床裁剪", "Cutting", 0.12, "Auto cutter"], ["Cut small parts", "កាត់ផ្នែកតូចៗ", "带刀裁小件", "Cutting", 0.16, "Band knife"],
    ["Cut collar and cuff", "កាត់កអាវ និងកដៃ", "裁领和袖口", "Cutting", 0.09, "Die cutter", "Polo", "Collar"], ["Cut neck rib", "កាត់កន្ដោបក", "裁领口罗纹", "Cutting", 0.07, "Rib cutter", "T-Shirt", "Neck"],
    ["Cut hood panels", "កាត់ផ្ទាំងមួក", "裁帽片", "Cutting", 0.13, "Straight knife", "Hoodie", "Hood"], ["Cut pocket bags", "កាត់ថង់ហោប៉ៅ", "裁袋布", "Cutting", 0.08, "Band knife", "Jogger", "Pocket"],
    ["Cut jacket lining", "កាត់ក្រណាត់ទ្រនាប់អាវក្រៅ", "裁外套里布", "Cutting", 0.21, "Straight knife", "Jacket"], ["Mark and notch", "គូស និងកាត់សញ្ញា", "打孔剪口", "Cutting", 0.05, "Notcher"],
    ["Fuse the interlining", "អ៊ុតបិទកាវ", "粘衬", "Fusing", 0.11, "Fusing machine", "Polo", "Placket"], ["Check cut panels", "ពិនិត្យផ្ទាំងកាត់", "验裁片", "Panel check", 0.14, T],
    ["Replace faulty panels", "ប្ដូរផ្ទាំងខូច", "换片", "Panel check", 0.06, T], ["Send bundles to sewing", "បញ្ជូនបាច់ទៅផ្នែកដេរ", "裁片送车间", "Bundling", 0.05, "Trolley"]],
  Embroidery: [
    ["Put the panel in the hoop", "ដាក់ផ្ទាំងក្នុងស៊ុម", "上绷框", "Preparing", 0.22, T], ["Place the backing", "ដាក់ក្រដាសទ្រ", "放底衬", "Preparing", 0.08, T],
    ["Embroider chest logo", "ប៉ាក់ឡូហ្គោដើមទ្រូង", "胸前绣标", "Embroidering", 0.65, "Embroidery machine", "Polo", "Front"], ["Embroider hood text", "ប៉ាក់អក្សរលើមួក", "帽上绣字", "Embroidering", 0.8, "Embroidery machine", "Hoodie", "Hood"],
    ["Embroider jacket back", "ប៉ាក់ខ្នងអាវក្រៅ", "外套后背绣花", "Embroidering", 1.35, "Embroidery machine", "Jacket", "Back"], ["Tear off the backing", "ហែកក្រដាសទ្រចេញ", "撕底衬", "Cleaning", 0.1, T],
    ["Trim embroidery threads", "កាត់ចុងអំបោះប៉ាក់", "剪绣花线头", "Cleaning", 0.15, T], ["Check the embroidery", "ពិនិត្យការប៉ាក់", "检查绣花", "Checking", 0.12, T]],
  Printing: [
    ["Mix the colours", "លាយពណ៌", "调色", "Preparing", 0.05, T], ["Lay panels on the table", "ដាក់ផ្ទាំងលើតុ", "裁片上台", "Preparing", 0.09, "Screen print table"],
    ["Screen print the front", "បោះពុម្ពផ្នែកមុខ", "前片丝印", "Printing", 0.36, "Screen print table", "T-Shirt", "Front"], ["Print the hoodie back", "បោះពុម្ពខ្នងអាវមួក", "卫衣后背印花", "Printing", 0.44, "Screen print table", "Hoodie", "Back"],
    ["Print the size label", "បោះពុម្ពស្លាកទំហំ", "印尺码唛", "Printing", 0.08, "Pad printer"], ["Dry in the tunnel", "សម្ងួតក្នុងឡ", "隧道烘干", "Drying", 0.12, "Tunnel dryer"], ["Check the print", "ពិនិត្យការបោះពុម្ព", "检查印花", "Checking", 0.1, T]],
  Washing: [
    ["Sort by colour", "ញែកតាមពណ៌", "按色分类", "Preparing", 0.04, T], ["Load the washer", "ដាក់ចូលម៉ាស៊ីនបោក", "装机", "Preparing", 0.05, "Industrial washer"], ["Softener wash", "បោកជាមួយទឹកបន្ទន់", "柔软洗", "Washing", 0.18, "Industrial washer"],
    ["Enzyme wash", "បោកអង់ស៊ីម", "酵素洗", "Washing", 0.24, "Industrial washer", "Jogger"], ["Spin the water out", "បង្វិលពូតទឹក", "脱水", "Drying", 0.06, "Hydro extractor"], ["Tumble dry", "សម្ងួតក្នុងម៉ាស៊ីន", "烘干", "Drying", 0.2, "Tumble dryer"],
    ["Check colour after washing", "ពិនិត្យពណ៌ក្រោយបោក", "洗后对色", "Checking", 0.06, "Light box"]],
  Finishing: [
    ["Trim loose threads", "កាត់ចុងអំបោះ", "剪线头", "Trimming", 0.2, T], ["Suck off loose threads", "បឺតអំបោះចេញ", "吸线头", "Trimming", 0.07, "Thread suction machine"], ["Remove stains", "លុបស្នាមប្រឡាក់", "去污", "Spot cleaning", 0.12, "Spot cleaning gun"],
    ["Press the T-shirt", "អ៊ុតអាវយឺត", "熨 T 恤", "Pressing", 0.38, "Steam iron", "T-Shirt"], ["Press collar and placket", "អ៊ុតកអាវ និងផ្ទាំងឡេវ", "熨领和门襟", "Pressing", 0.3, "Steam iron", "Polo", "Collar"],
    ["Press the hoodie", "អ៊ុតអាវមួក", "熨卫衣", "Pressing", 0.48, "Steam iron", "Hoodie"], ["Press the jacket", "អ៊ុតអាវក្រៅ", "熨外套", "Pressing", 0.62, "Form finisher", "Jacket"],
    ["Press the legs", "អ៊ុតជើងខោ", "熨裤腿", "Pressing", 0.4, "Steam iron", "Jogger"], ["Press the leggings", "អ៊ុតខោជើងតឹង", "熨紧身裤", "Pressing", 0.27, "Steam iron", "Leggings"], ["Put on the hangtag", "ព្យួរស្លាក", "挂吊牌", "Tagging", 0.1, "Tag gun"]],
  Packing: [
    ["Write carton information", "", "", "Cartons", 0.08, T], ["Dry garments before packing", "", "", "Preparing", 0.07, "Dehumidifier"], ["Put pieces into carton", "", "", "Cartons", 0.18, T],
    ["Fold on the board", "បត់ជាមួយក្ដារ", "用板折衣", "Folding", 0.16, T], ["Put into the polybag", "ដាក់ចូលថង់ប្លាស្ទិក", "入胶袋", "Bagging", 0.1, T], ["Stick the barcode", "បិទបាកូដ", "贴条码", "Bagging", 0.05, T],
    ["Pass the metal detector", "ឆ្លងម៉ាស៊ីនរកលោហៈ", "过检针机", "Needle check", 0.04, "Metal detector"], ["Scan and count", "ស្កេន និងរាប់", "扫描点数", "Cartons", 0.04, "Barcode scanner"], ["Seal the carton", "បិទកេស", "封箱", "Cartons", 0.03, "Carton sealer"]],
  "Quality Control": [
    ["Sort colour shades", "", "", "Sorting", 0.08, "Light box"], ["Check seams on the line", "", "", "Checking", 0.18, T], ["Measure the size", "វាស់ទំហំ", "量尺寸", "Measuring", 0.35, T],
    ["Check the finished garment", "ពិនិត្យសម្លៀកបំពាក់សម្រេច", "成衣检验", "Checking", 0.5, T], ["Test the zipper", "សាកល្បងរូត", "测试拉链", "Checking", 0.12, T, "Jacket", "Front"],
    ["Check again after repair", "ពិនិត្យឡើងវិញក្រោយជួសជុល", "返修复检", "Checking", 0.15, T], ["Final audit (AQL)", "ត្រួតពិនិត្យចុងក្រោយ (AQL)", "尾期抽检 (AQL)", "Final audit", 0.18, T]],
};
export const HAND_OPS = Object.entries(LIST).flatMap(([dept, l]) => l.map(([op, km, zh, cat, smv, machine, garment = "", part = ""], i) => ({ code: SEED_CODES[dept] + "-" + String(i + 1).padStart(4, "0"), op, km, zh, cat, smv, machine, garment, part, dept, mc: machine === T ? "MAN" : "", hand: true })));
