/* Departments for HR (Gamini, 2026-12-16): each one is DIRECT (production) or
 * INDIRECT (office / corporate office), with optional teams (e.g.
 * Merchandising Team 1–3). Names match the job-title `dept`. Mongo
 * `hr_departments`; HR edits them in HR Settings → Job titles & departments.
 * Benefits Direct / Benefits Indirect and the induction "worker type" follow
 * the department by default.
 */
export type DeptGroup = "direct" | "indirect";
export type Department = { name: string; km: string; zh: string; group: DeptGroup; teams: string[]; order: number; unsure?: boolean; custom?: boolean };

const d = (order: number, name: string, km: string, zh: string, group: DeptGroup, teams: string[] = [], unsure = false): Department =>
  ({ name, km, zh, group, teams, order, ...(unsure ? { unsure: true } : {}) });

export const DEFAULT_DEPARTMENTS: Department[] = [
  // INDIRECT — the office / corporate office
  d(10, "Management", "គណៈគ្រប់គ្រង", "管理层", "indirect"),
  d(20, "Merchandising", "ផ្នែកតាមដានការបញ្ជាទិញ", "跟单部", "indirect", ["Team 1", "Team 2", "Team 3"]),
  d(30, "Planning", "ផ្នែកផែនការ", "计划部", "indirect"),
  d(40, "Quality", "ក្រុមធានាគុណភាព (QA)", "品质部 (QA)", "indirect", ["QA team"]),
  d(50, "Shipping", "ផ្នែកដឹកជញ្ជូន", "船务部", "indirect"),
  d(60, "Admin", "ផ្នែករដ្ឋបាល", "行政部", "indirect"),
  d(70, "HR", "ផ្នែកធនធានមនុស្ស", "人事部", "indirect"),
  d(80, "Compliance", "ផ្នែកអនុលោមភាព", "合规部", "indirect"),
  d(90, "Accounting", "ផ្នែកគណនេយ្យ", "财务部", "indirect"),
  d(100, "IT", "ផ្នែកព័ត៌មានវិទ្យា", "IT部", "indirect"),
  // Office teams of the production side (Gamini 12-16): managers, assistant managers and senior supervisors
  // above the production supervisor are office staff → Indirect payroll, paid once on the 10th.
  d(110, "Production Office", "ការិយាល័យផលិតកម្ម", "生产办公室", "indirect"),
  d(120, "Mechanic Office", "ការិយាល័យមេកានិក", "机修办公室", "indirect"),
  d(130, "Warehouse Office", "ការិយាល័យឃ្លាំង", "仓库办公室", "indirect"),
  d(140, "Packing Office", "ការិយាល័យវេចខ្ចប់", "包装办公室", "indirect"),
  // DIRECT — production: supervisors, leaders and workers (paid twice: $100 by the 25th, balance on the 10th)
  d(200, "Production", "ផ្នែកផលិតកម្ម", "生产部", "direct"),
  d(210, "Warehouse", "ឃ្លាំង", "仓库", "direct"),
  d(220, "Cutting", "ផ្នែកកាត់", "裁床部", "direct"),
  d(230, "Sewing", "ផ្នែកដេរ", "车缝部", "direct"),
  d(240, "Packing & Finishing", "ផ្នែកបញ្ចប់ និងវេចខ្ចប់", "后整包装部", "direct"),
  // Gamini 12-17: Maintenance workers, Security and the Mechanic office are all INDIRECT (office payroll, once on the 10th).
  d(150, "Maintenance", "ផ្នែកថែទាំ និងមេកានិក", "设备维修部", "indirect"),
  d(160, "Security", "ផ្នែកសន្តិសុខ", "保安部", "indirect"),
];

/* Old workforce `section` names → department name. */
export const SECTION_TO_DEPT: Record<string, string> = {
  finishing: "Packing & Finishing", packing: "Packing & Finishing", qc: "Quality", qa: "Quality",
  office: "Admin", management: "Management", hr: "HR",
};
