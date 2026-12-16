/* HR Settings → Skills: categories and the 21 standard skills — copied
 * EXACTLY from Yai Cloud's DEFAULT_SKILLS (mac.tl, 2026-12-16) so both systems
 * use the same words. A category's id is its English name.
 */
export type SkillCat = { id: string; en: string; km: string; zh: string };
export type Skill = { key: string; cat: string; en: string; km: string; zh: string };

export const SKILL_CATS: SkillCat[] = [
  { id: "Sewing machines", en: "Sewing machines", km: "ម៉ាស៊ីនដេរ", zh: "缝纫机" },
  { id: "Cutting", en: "Cutting", km: "ការកាត់", zh: "裁剪" },
  { id: "Quality", en: "Quality", km: "គុណភាព", zh: "品质" },
  { id: "Finishing", en: "Finishing", km: "ការបញ្ចប់ផលិតផល", zh: "后整" },
  { id: "Languages", en: "Languages", km: "ភាសា", zh: "语言" },
  { id: "Other", en: "Other", km: "ផ្សេងៗ", zh: "其他" },
];

export const DEFAULT_SKILLS: Skill[] = [
  { key: "single-needle-lockstitch", cat: "Sewing machines", en: "Single needle lockstitch", km: "ម៉ាស៊ីនដេរម្ជុលមួយ", zh: "单针平车" },
  { key: "double-needle", cat: "Sewing machines", en: "Double needle", km: "ម៉ាស៊ីនដេរម្ជុលពីរ", zh: "双针车" },
  { key: "overlock", cat: "Sewing machines", en: "Overlock", km: "ម៉ាស៊ីនអូវើឡុក", zh: "包缝机" },
  { key: "flatlock-coverstitch", cat: "Sewing machines", en: "Flatlock / coverstitch", km: "ម៉ាស៊ីនហ្វ្លាតឡុក", zh: "绷缝机" },
  { key: "multi-needle-kansai", cat: "Sewing machines", en: "Multi-needle (Kansai)", km: "ម៉ាស៊ីនច្រើនម្ជុល (កានសៃ)", zh: "多针车" },
  { key: "bartack", cat: "Sewing machines", en: "Bartack", km: "ម៉ាស៊ីនបាតាក់", zh: "打枣机" },
  { key: "buttonhole", cat: "Sewing machines", en: "Buttonhole", km: "ម៉ាស៊ីនចោះរន្ធឡេវ", zh: "锁眼机" },
  { key: "button-attach", cat: "Sewing machines", en: "Button attach", km: "ម៉ាស៊ីនដេរឡេវ", zh: "钉扣机" },
  { key: "fabric-spreading", cat: "Cutting", en: "Fabric spreading", km: "ការក្រាលក្រណាត់", zh: "拉布" },
  { key: "straight-knife-cutting", cat: "Cutting", en: "Straight knife cutting", km: "ការកាត់ដោយកាំបិតត្រង់", zh: "直刀裁剪" },
  { key: "inline-inspection", cat: "Quality", en: "Inline inspection", km: "ការត្រួតពិនិត្យក្នុងខ្សែ", zh: "中查" },
  { key: "final-inspection", cat: "Quality", en: "Final inspection", km: "ការត្រួតពិនិត្យចុងក្រោយ", zh: "尾查" },
  { key: "measurement-check", cat: "Quality", en: "Measurement check", km: "ការវាស់ខ្នាត", zh: "度尺寸" },
  { key: "ironing", cat: "Finishing", en: "Ironing", km: "ការអ៊ុត", zh: "烫衣" },
  { key: "packing", cat: "Finishing", en: "Packing", km: "ការវេចខ្ចប់", zh: "包装" },
  { key: "english", cat: "Languages", en: "English", km: "ភាសាអង់គ្លេស", zh: "英语" },
  { key: "chinese", cat: "Languages", en: "Chinese", km: "ភាសាចិន", zh: "中文" },
  { key: "khmer", cat: "Languages", en: "Khmer", km: "ភាសាខ្មែរ", zh: "高棉语" },
  { key: "forklift-driving", cat: "Other", en: "Forklift driving", km: "ការបើកបររថយន្តលើកទំនិញ", zh: "叉车驾驶" },
  { key: "first-aid", cat: "Other", en: "First aid", km: "ជំនួយសង្គ្រោះបឋម", zh: "急救" },
  { key: "computer-excel", cat: "Other", en: "Computer (Excel)", km: "កុំព្យូទ័រ (Excel)", zh: "电脑（Excel）" },
];
