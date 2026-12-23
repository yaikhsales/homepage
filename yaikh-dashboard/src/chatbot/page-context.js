/* PA page context (Gamini 2026-12-17, "M4 method"): every PA knows which page the person is on and that page's
 * filters. A page may publish its own focus (month, group, section, a one-line summary of what is on screen) with
 * setPaPageContext(); otherwise the PA still knows the page from the route. Cleared when the page unmounts. */
import { useEffect } from "react";

let current = null;

const ROUTE_LABEL = {
  yhr: "YHR home", "my-team": "My Team", "my-payslip": "Payslip", "hr-leave": "Leave", "hr-leave-management": "Leave Management", "hr-ot-management": "OT Management", "hr-compliance-hub": "HR Compliance Hub", "my-resignation": "My Resignation", "my-attendance": "My Attendance",
  "hr-calendar": "HR Calendar", "hr-settings": "HR Settings", "hr-training": "Training Record", training: "Training Record",
  "hr-perf-eval": "Performance Evaluation", "hr-idcards": "ID Card", "hr-reports": "HR Reports", "hr-resign": "Resign",
  "visa-work-permit": "Visa & Work Permit", nssf: "NSSF", "benefit-profile": "Benefit Profile", "hr-benefit-deduction": "Benefit & Deduction Entry",
  payroll: "Payroll", "payroll-bill": "Payroll Bill", "weekly-incentive": "Incentive", "permit-management": "Permit Management",
  "resign-payment": "Resign Payment", "tax-on-salary": "TOS (Tax on Salary)", "salary-bill": "Salary Bill", "monthly-salary": "Monthly Salary",
  recruitment: "Recruitment", interview: "Interview", onboarding: "Employee Profile", lacms: "LACMS", fwcms: "FWCMS",
};

export const routeKey = (path = window.location.pathname) => {
  const parts = String(path).replace(/^\/experience/, "").split("/").filter(Boolean);
  const i = parts.indexOf("dashboard");
  return (i >= 0 ? parts[i + 1] : parts[0]) || "";
};
export const routeLabel = (key) => ROUTE_LABEL[key] || (key ? key.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Dashboard");

export function setPaPageContext(c) {
  current = c ? { ...c, path: window.location.pathname, at: Date.now() } : null;
  try { window.dispatchEvent(new CustomEvent("yai:pa-page", { detail: current })); } catch (e) { /* old browsers */ }
}

/** What the PA knows about the screen: { key, page, path, month?, group?, period?, section?, summary? }. */
export function getPaPageContext() {
  const path = window.location.pathname;
  const key = routeKey(path);
  const own = current && current.path === path ? current : null;
  return { key, page: own?.page || routeLabel(key), path, ...(own || {}) };
}

/** Hook for pages: publish while mounted, clear on leave. Pass a stable-ish object (deps = its JSON). */
export function usePaPageContext(c) {
  const sig = c ? JSON.stringify(c) : "";
  useEffect(() => {
    if (!c) return undefined;
    setPaPageContext(c);
    const mine = current;
    // Clear only what THIS page set — a second copy of the page mounting / unmounting must not wipe it.
    return () => { if (current === mine) current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
}
