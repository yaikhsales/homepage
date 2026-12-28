/* HR demo home (Gamini 2026-12-28): the cards of the main page, in the order of the approved layout.
 * User (Employee) on the left, Admin (HR) on the right; each column has one colour.
 * `to` = the card opens an existing page of the demo; otherwise /dashboard/yhr/<id> (screens in this folder).
 * Icons: no FileText / BookOpen / Video — TopbarPageControls takes those for a page's document / camera buttons and hides them. */
import {
  UsersRound, ScanFace, CalendarDays, CalendarPlus, ChartNoAxesColumn, ClockPlus, Wallet, UserPlus, DoorOpen,
  UserSearch, FilePenLine, GraduationCap, IdCard, Contact, ScanEye, Award, TriangleAlert, LogOut,
  Cctv, Fingerprint, ClipboardCheck, CalendarClock, PartyPopper, CalendarCheck2, Scale, AlarmClockPlus, HandCoins,
  Calculator, BadgeCheck, ShieldPlus, ChartColumn, Landmark, Activity, ListChecks, Network, Settings,
} from "lucide-react";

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
  ] },
  { id: "report", title: "Report & setup", side: "admin", color: "#ff7fb2", cards: [
    ["report", "Report", ChartColumn], ["hr-compliance-hub", "HR Compliance Hub", Landmark, "/dashboard/hr-compliance-hub"], ["activity-hub", "Activity Hub", Activity],
    ["approval-settings", "Approval Settings", ListChecks], ["structure-management", "Structure Management", Network], ["yhr-settings", "YHR Settings", Settings],
  ] },
].map((c) => ({ ...c, cards: c.cards.map(([id, title, icon, to]) => ({ id, title, icon, color: c.color, side: c.side, group: c.title, to: to || `/dashboard/yhr/${id}` })) }));

export const CARDS = Object.fromEntries(COLUMNS.flatMap((c) => c.cards).map((c) => [c.id, c]));
