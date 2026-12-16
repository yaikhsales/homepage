/* Sales module (Gamini 2026-12-17) — demo TEST FACTORY CO LTD. Built from a read-only sweep of the real system's
 * Sales (17 topics in 5 groups + calendar), adapted to Yaikh selling its system to factories; one data set with Sales Force. Routes:
 *   /dashboard/sales                       landing: Part 1 Sales Force · Part 2 Contracting & Subscriptions · dashboards · desk
 *   /dashboard/sales/force?tab=            board | list | meetings | domains | billing   (Sales Force, 5 stages)
 *   /dashboard/sales/contracting?tab=      contracts | institutional | renewals | subscriptions
 *   /dashboard/sales/overview              income KPIs + 4-year quarterly forecast
 *   /dashboard/sales/reports               income / sales costs / net by year and month
 *   /dashboard/sales/calendar              every dated sales item
 *   /dashboard/sales/clients?tab=          customers | main | group
 *   /dashboard/sales/pipeline?tab=         requests | meetings | followups | process
 *   /dashboard/sales/contracts?tab=        customer | generate | templates | packages
 *   /dashboard/sales/finance?tab=          records | invoices | reminders | expenses
 * One top bar on the site: no in-page back arrow (the round arrow by Home goes up to /dashboard/sales).
 * API /api/sales. Fake clients only.
 */
import React from "react";
import { useLocation } from "react-router-dom";
import SalesHome from "./Home";
import Overview from "./Overview";
import Reports from "./Reports";
import SalesCalendar from "./Calendar";
import Clients from "./Clients";
import Pipeline from "./Pipeline";
import Contracts from "./Contracts";
import Finance from "./Finance";
import SalesForce from "./SalesForce";
import Contracting from "./Contracting";

export default function SalesModule() {
  const { pathname } = useLocation();
  const sub = pathname.replace(/\/+$/, "").split("/dashboard/sales")[1]?.replace(/^\//, "").split("/")[0] || "";
  switch (sub) {
    case "overview": return <Overview />;
    case "reports": return <Reports />;
    case "calendar": return <SalesCalendar />;
    case "clients": return <Clients />;
    case "pipeline": return <Pipeline />;
    case "contracts": return <Contracts />;
    case "finance": return <Finance />;
    case "force": return <SalesForce />;
    case "contracting": return <Contracting />;
    default: return <SalesHome />;
  }
}

