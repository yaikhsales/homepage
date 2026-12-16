/* Job titles — the first HR setting when a package starts (Gamini, 2026-12-16).
 * Each title has three names: Khmer · English · Chinese. These defaults are
 * pre-loaded for the demo company TEST FACTORY CO LTD; users add their own.
 * Khmer and Chinese are drafts for HR to check.
 */
export type JobTitle = { key: string; dept: string; km: string; en: string; zh: string; custom?: boolean; active?: boolean };

const t = (dept: string, en: string, km: string, zh: string): JobTitle => ({
  key: en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  dept, en, km, zh,
});

export const DEFAULT_JOB_TITLES: JobTitle[] = [
  t("Management", "General Manager", "អ្នកគ្រប់គ្រងទូទៅ", "总经理"),
  t("Management", "Factory Manager", "អ្នកគ្រប់គ្រងរោងចក្រ", "厂长"),
  t("Production", "Production Manager", "អ្នកគ្រប់គ្រងផលិតកម្ម", "生产经理"),
  t("Production", "Assistant Production Manager", "ជំនួយការអ្នកគ្រប់គ្រងផលិតកម្ម", "生产经理助理"),
  t("Production", "Production Supervisor", "ប្រធានផ្នែកផលិតកម្ម", "生产主管"),
  t("Sewing", "Sewing Supervisor", "ប្រធានផ្នែកដេរ", "车缝主管"),
  t("Sewing", "Sewing Leader", "ប្រធានក្រុមដេរ", "车缝组长"),
  t("Sewing", "Sewing Operator", "ជាងដេរ", "车缝工"),
  t("Cutting", "Cutting Manager", "អ្នកគ្រប់គ្រងផ្នែកកាត់", "裁床经理"),
  t("Cutting", "Cutting Supervisor", "ប្រធានផ្នែកកាត់", "裁床主管"),
  t("Cutting", "Cutting Leader", "ប្រធានក្រុមកាត់", "裁床组长"),
  t("Cutting", "Cutter", "ជាងកាត់", "裁剪工"),
  t("Quality", "Quality Controller", "អ្នកត្រួតពិនិត្យគុណភាព", "品质控制员"),
  t("Quality", "QC Supervisor", "ប្រធានត្រួតពិនិត្យគុណភាព", "品质主管"),
  t("Warehouse", "Warehouse Supervisor", "ប្រធានឃ្លាំង", "仓库主管"),
  t("Warehouse", "Warehouse Leader", "ប្រធានក្រុមឃ្លាំង", "仓库组长"),
  t("Warehouse", "Warehouse Worker", "កម្មករឃ្លាំង", "仓库工"),
  t("Merchandising", "Merchandiser", "អ្នកតាមដានការបញ្ជាទិញ", "跟单员"),
  t("Merchandising", "Merchandising Clerk", "បុគ្គលិកការិយាល័យតាមដានការបញ្ជាទិញ", "跟单文员"),
  t("IT", "IT Manager", "អ្នកគ្រប់គ្រងព័ត៌មានវិទ្យា", "IT经理"),
  t("IT", "IT Executive", "បុគ្គលិកជាន់ខ្ពស់ព័ត៌មានវិទ្យា", "IT主任"),
  t("IT", "IT Officer", "មន្ត្រីព័ត៌មានវិទ្យា", "IT专员"),
  t("HR", "HR Manager", "អ្នកគ្រប់គ្រងធនធានមនុស្ស", "人事经理"),
  t("HR", "HR Officer", "មន្ត្រីធនធានមនុស្ស", "人事专员"),
  t("Compliance", "Compliance Manager", "អ្នកគ្រប់គ្រងអនុលោមភាព", "合规经理"),
  t("Compliance", "Compliance Supervisor", "ប្រធានផ្នែកអនុលោមភាព", "合规主管"),
  t("Compliance", "Compliance Officer", "មន្ត្រីអនុលោមភាព", "合规专员"),
  t("Admin", "Admin Manager", "អ្នកគ្រប់គ្រងរដ្ឋបាល", "行政经理"),
  t("Admin", "Admin Executive", "បុគ្គលិកជាន់ខ្ពស់រដ្ឋបាល", "行政主任"),
  t("Admin", "Admin Officer", "មន្ត្រីរដ្ឋបាល", "行政专员"),
  t("Maintenance", "Electrician", "ជាងអគ្គិសនី", "电工"),
  t("Maintenance", "Plumber", "ជាងទុយោទឹក", "水管工"),
  t("Maintenance", "Carpenter", "ជាងឈើ", "木工"),
  t("Maintenance", "Driver", "អ្នកបើកបរ", "司机"),
  t("Packing & Finishing", "Packing Manager", "អ្នកគ្រប់គ្រងផ្នែកវេចខ្ចប់", "包装经理"),
  t("Packing & Finishing", "Packing Supervisor", "ប្រធានផ្នែកវេចខ្ចប់", "包装主管"),
  t("Packing & Finishing", "Finishing Supervisor", "ប្រធានផ្នែកបញ្ចប់ផលិតផល", "后整主管"),
  t("Shipping", "Shipping Manager", "អ្នកគ្រប់គ្រងផ្នែកដឹកជញ្ជូន", "船务经理"),
  t("Shipping", "Shipping Officer", "មន្ត្រីដឹកជញ្ជូន", "船务专员"),
  t("Security", "Security In-charge", "អ្នកទទួលបន្ទុកសន្តិសុខ", "保安负责人"),
  t("Security", "Security Supervisor", "ប្រធានផ្នែកសន្តិសុខ", "保安主管"),
  t("Security", "Security Leader", "ប្រធានក្រុមសន្តិសុខ", "保安组长"),
  t("Security", "Security (Male)", "សន្តិសុខ (ប្រុស)", "保安（男）"),
  t("Security", "Security (Female)", "សន្តិសុខ (ស្រី)", "保安（女）"),
];
