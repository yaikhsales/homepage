// One rule for every Back on the demo (Gamini 2026-12-21):
//   function page → its module hub → the AGENT CLUSTER (/) → the Cover Page.
// Back is never "the previous browser page": a PA jump, a ?view= / tab switch, a redirect or a double click
// used to make it do nothing, bounce or loop. Every press now moves exactly one level UP:
//   1. a person / record opened inside a page (?emp=) closes first;
//   2. the hub this page was actually opened from (learned while the visitor drills down, kept per tab);
//   3. the module hub from the fixed map below (deep links, refreshes, shared links);
//   4. otherwise the agent cluster.
// From the agent cluster itself Back opens the Cover Page.
import { parentOf } from "./TopbarPageControls";

const KEY = "yai-up-parent";
// Addresses of one screen: Document Management is the home of the Compliance module (2026-12-29), so its long address
// (and the earlier one) counts as the hub itself — otherwise Back would only swap one address for the other.
const ALIAS = { "/dashboard/compliance/documents": "/dashboard/compliance", "/dashboard/compliance/audit-documents": "/dashboard/compliance" };
const strip = (p) => { const s = (p || "/").replace(/\/+$/, "") || "/"; return ALIAS[s] || s; };
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const write = (m) => { try { sessionStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };

// Fixed homes for families of pages that are opened from a sub-menu (deep links have no learned hub).
const FAMILY = [
  [/^\/dashboard\/fc\//, "/dashboard/submenu/fc"],
  [/^\/dashboard\/mrp\//, "/dashboard/submenu/mrp"],
  [/^\/dashboard\/ypi\//, "/dashboard/submenu/ypi"],
  [/^\/dashboard\/ywip\//, "/dashboard/ywip"],
  [/^\/dashboard\/yqms\/aquaboy\/./, "/dashboard/yqms/aquaboy"],
  [/^\/dashboard\/yqms\//, "/dashboard/submenu/yqms-workspace"],
  [/^\/dashboard\/submenu\/yqms-workspace$/, "/dashboard/submenu/yqms"],
  [/^\/dashboard\/(?:purchase-requisition-form|verify-pr|approval-pr|pay-pr|show-list-request|master-list|my-confirm-received)$/, "/dashboard/submenu/purchase-request"],
  [/^\/dashboard\/accounting\/(?:documents-joiner|purchase-requests)$/, "/dashboard/submenu/purchase-request"],
  [/^\/dashboard\/temp-worker-request\//, "/dashboard/submenu/temp-worker"],
  [/^\/dashboard\/(?:hr\/headcount|org-chart-master|hr\/sections|hr\/employees|hr\/org-chart)$/, "/dashboard/submenu/org-chart"],
  [/^\/dashboard\/training\/./, "/dashboard/submenu/training"],
  [/^\/dashboard\/(?:hr\/training)$/, "/dashboard/submenu/training"],
  [/^\/dashboard\/gatepass\/./, "/dashboard/gatepass"],
  [/^\/dashboard\/cctv\/./, "/dashboard/cctv"],
  [/^\/dashboard\/compliance\/./, "/dashboard/compliance"],
  [/^\/dashboard\/esg\/./, "/dashboard/esg"],
  [/^\/dashboard\/(?:checklist-6s|digital-audit-questions|compliance-certificate|audit-plan)$/, "/dashboard/compliance"],
  [/^\/dashboard\/(?:air|water|waste|energy|chemical|sensors)(?:\/|$)/, "/dashboard/esg"],
  [/^\/dashboard\/ce\/operation-video\/work-hours\/[^/]+\/pk$/, "/dashboard/ce/operation-video"],
  [/^\/dashboard\/yhr\/./, "/dashboard/yhr"],
  [/^\/dashboard\/ce\/./, "/dashboard/ce"],
  [/^\/dashboard\/ytm\/./, "/dashboard/ytm"],
  [/^\/dashboard\/4dp\/line/, "/dashboard/4dp/master-plan"],
];

// A page counts as a hub (a place one drills down FROM) when it is the cluster, a sub-menu, or a module home.
const HUBS = new Set(["/dashboard/yhr", "/dashboard/hr-settings", "/dashboard/compliance", "/dashboard/esg", "/dashboard/ce",
  "/dashboard/ytm", "/dashboard/4dp/master-plan", "/dashboard/gatepass", "/dashboard/cctv", "/dashboard/sales", "/dashboard/ywip",
  "/dashboard/salary-bill", "/dashboard/bill-claim", "/dashboard/shipping-bill", "/dashboard/yqms/aquaboy", "/dashboard/attendance-hub",
  "/dashboard/onboarding", "/dashboard/payroll"]);
export const isHub = (p) => p === "/" || p.startsWith("/dashboard/submenu/") || HUBS.has(p);

// Remember where a page was opened from — only when that is a hub or a page above it, so a PA jump or a
// link across modules never becomes "the way back".
export function learn(prevPath, prevSearch, curPath) {
  const prev = strip(prevPath);
  const cur = strip(curPath);
  if (prev === cur || cur === "/") return;
  const m = read();
  if (m[cur] && m[cur].split("?")[0] === prev) return;
  // never learn a loop: the page we came from must not itself sit below the page we open
  let up = m[prev] ? m[prev].split("?")[0] : null;
  for (let i = 0; up && i < 8; i += 1) { if (up === cur) return; up = m[up] ? m[up].split("?")[0] : null; }
  if (!(isHub(prev) || cur.startsWith(`${prev}/`))) return;
  const keepQuery = prev === "/dashboard/hr-settings" && prevSearch ? prevSearch : "";
  m[cur] = prev + keepQuery;
  write(m);
}

// Where one Back press from (pathname, search) lands. "cover" = open the Cover Page.
export function upTarget(pathname, search) {
  const p = strip(pathname);
  if (p === "/" || p === "/dashboard") return "cover";
  const sp = new URLSearchParams(search || "");
  if (sp.has("emp")) { // a person / record open inside the page: close it first
    ["emp", "mode"].forEach((k) => sp.delete(k));
    if (p === "/dashboard/onboarding") sp.delete("tab");
    const q = sp.toString();
    return p + (q ? `?${q}` : "");
  }
  if (p === "/dashboard/hr-compliance-hub" && (sp.has("part") || sp.has("ministry"))) return p; // one open point → all five points
  const learned = read()[p]; // the hub this page was really opened from
  if (learned && strip(learned.split("?")[0]) !== p) return learned;
  const fixed = parentOf(p); // explicit parents (YHR family, YQMS, 4DP…)
  if (fixed && fixed !== "/") return fixed;
  for (const [re, to] of FAMILY) if (re.test(p) && to !== p) return to;
  // a deeper page under a known module home
  const segs = p.split("/").filter(Boolean);
  if (segs.length > 2 && segs[0] === "dashboard" && isHub(`/dashboard/${segs[1]}`)) return `/dashboard/${segs[1]}`;
  return "/";
}
