/* HR demo home (Gamini 2026-12-28): the cards of the main page, in the order of the approved layout.
 * User (Employee) on the left, Admin (HR) on the right; each column has one colour.
 * `to` = the card opens an existing page of the demo; otherwise /dashboard/yhr/<id> (screens in this folder).
 * `full` = the older full page of the same function, with all its data (Gamini 2026-12-29: "all the function backup data old ui").
 *   The home opens it by default; "Quick demo" on the home opens the short screens of this folder instead.
 * The old functions that had no card (Benefit Profile … TOS, Permit Management) are back as cards on their own page.
 * Icons: no FileText / BookOpen / Video — TopbarPageControls takes those for a page's document / camera buttons and hides them. */
import {
  UsersRound, ScanFace, CalendarDays, CalendarPlus, ChartNoAxesColumn, ClockPlus, Wallet, UserPlus, DoorOpen,
  UserSearch, FilePenLine, GraduationCap, IdCard, Contact, ScanEye, Award, TriangleAlert, LogOut,
  Cctv, Fingerprint, ClipboardCheck, CalendarClock, PartyPopper, CalendarCheck2, Scale, AlarmClockPlus, HandCoins,
  Calculator, BadgeCheck, ShieldPlus, ChartColumn, Landmark, Activity, ListChecks, Network, Settings,
  HeartHandshake, ReceiptText, Trophy, BanknoteArrowUp, Percent, Stamp,
} from "lucide-react";

const FULL = {
  "my-team": "my-team", "daily-presence": "my-attendance", "working-calendar": "hr-calendar", "apply-leave": "hr-leave", "smart-payslip": "my-payslip",
  "temp-worker-request": "temp-worker-request/list", "request-resign": "my-resignation",
  recruitment: "recruitment", "contract-center": "onboarding?view=contracts", "training-management": "hr-training",
  "employee-center": "onboarding", "id-card-hub": "hr-idcards", "performance-evaluation": "hr-perf-eval", "resign-requests": "hr-resign?tab=requests",
  "attendance-hub": "attendance-hub", "attendance-review": "attendance-hub?view=review", "working-schedule": "hr-settings?tab=shifts", "public-holiday": "hr-leave?tab=hol",
  "leave-management": "hr-leave-management", "manage-al-balance": "hr-leave-management?tab=balances", "ot-management": "hr-ot-management",
  "benefit-deduction": "hr-benefit-deduction", payroll: "payroll", "payroll-approval": "payroll", "nssf-management": "nssf",
  report: "hr-reports", "structure-management": "org-chart-master", "yhr-settings": "hr-settings",
};

export const COLUMNS = [
  { id: "me", title: "Employee services", side: "user", color: "#9b8cff", cards: [
    ["my-team", "My Team", UsersRound], ["daily-presence", "Daily Presence", ScanFace], ["working-calendar", "Working Calendar", CalendarDays],
    ["apply-leave", "Apply Leave", CalendarPlus], ["leave-behavior", "Leave Behavior (AL)", ChartNoAxesColumn], ["ot-request", "OT Request", ClockPlus],
    ["smart-payslip", "Smart PaySlip", Wallet], ["temp-worker-request", "Temporary Worker Request", UserPlus], ["request-resign", "Request Resign", DoorOpen],
  ] },
  { id: "recruit", title: "Recruit", side: "admin", color: "#5c9dff", cards: [
    ["recruitment", "Recruitment", UserSearch], ["contract-center", "Contract Center", FilePenLine], ["training-management", "Training Management", GraduationCap],
  ] },
  { id: "employee", title: "Employee", side: "admin", color: "#2fc6ee", cards: [
    ["employee-center", "Employee Center", Contact], ["id-card-hub", "ID Card Hub", IdCard], ["face-id-center", "Face ID Center", ScanEye],
    ["performance-evaluation", "Performance Evaluation", Award], ["employee-warning", "Employee Warning", TriangleAlert], ["resign-requests", "Resign Requests", LogOut],
  ] },
  { id: "attendance", title: "Attendance", side: "admin", color: "#2ed8b6", cards: [
    ["ai-cam", "AI Cam", Cctv], ["attendance-hub", "Attendance Hub", Fingerprint], ["attendance-review", "Attendance Review Center", ClipboardCheck],
    ["working-schedule", "Working Schedule", CalendarClock], ["public-holiday", "Public Holiday", PartyPopper],
  ] },
  { id: "leave", title: "Leave & OT", side: "admin", color: "#74dd5c", cards: [
    ["leave-management", "Leave Management", CalendarCheck2], ["manage-al-balance", "Manage AL Balance", Scale], ["ot-management", "OT Management", AlarmClockPlus],
  ] },
  { id: "payroll", title: "Payroll", side: "admin", color: "#ffbf3f", cards: [
    ["benefit-deduction", "Benefit & Deduction Entry", HandCoins], ["payroll", "Payroll", Calculator], ["payroll-approval", "Payroll Approval", BadgeCheck], ["nssf-management", "NSSF Management", ShieldPlus],
    ["benefit-profile", "Benefit Profile", HeartHandshake, "/dashboard/benefit-profile"], ["payroll-bill", "Payroll Bill", ReceiptText, "/dashboard/payroll-bill"], ["incentive", "Incentive", Trophy, "/dashboard/weekly-incentive"],
    ["resign-payment", "Resign Payment", BanknoteArrowUp, "/dashboard/resign-payment"], ["tos", "TOS", Percent, "/dashboard/tax-on-salary"],
  ] },
  { id: "report", title: "Report & setup", side: "admin", color: "#ff7fb2", cards: [
    ["report", "Report", ChartColumn], ["hr-compliance-hub", "HR Compliance Hub", Landmark, "/dashboard/hr-compliance-hub"], ["activity-hub", "Activity Hub", Activity],
    ["approval-settings", "Approval Settings", ListChecks], ["structure-management", "Structure Management", Network], ["yhr-settings", "YHR Settings", Settings],
    ["permit-management", "Permit Management", Stamp, "/dashboard/permit-management"],
  ] },
].map((c) => ({ ...c, cards: c.cards.map(([id, title, icon, to]) => ({ id, title, icon, color: c.color, side: c.side, group: c.title, to: to || `/dashboard/yhr/${id}`, full: FULL[id] ? `/dashboard/${FULL[id]}` : "" })) }));

export const CARDS = Object.fromEntries(COLUMNS.flatMap((c) => c.cards).map((c) => [c.id, c]));
