/* Which screen a home card opens (Gamini 2026-12-29): the older full page with all its data, or the short "Quick demo" screen.
 * The choice is kept for this tab. The badges follow it: on "Full pages" they count what the full pages themselves show. */
import { useEffect, useState } from "react";
import { today, addDays } from "./store";

const KEY = "yai-yhr-mode";
export const readMode = () => { try { return sessionStorage.getItem(KEY) === "quick" ? "quick" : "full"; } catch { return "full"; } };
export const keepMode = (m) => { try { sessionStorage.setItem(KEY, m); } catch { /* private window */ } window.dispatchEvent(new CustomEvent("yai:pa-page")); }; // the HR PA follows

/** Requests made in this browser on a short screen and still waiting: HR must find them, so those cards open the short screen. */
export function waitingHere(s) {
  const own = (list) => list.some((x) => Number(String(x.id).split("-").pop()) > 5000 && x.status === "Pending"); // newId starts after 5000
  return { "leave-management": own(s.leave), "ot-management": own(s.ot), "attendance-review": own(s.missing), "resign-requests": own(s.resign) };
}

const wait = (x) => /^pending/.test(x.status);
const COUNTS = {
  recruitment: ["candidates", (j) => j.items.filter((c) => ["received", "interview", "onboarding"].includes(c.stage)).length],
  "contract-center": ["contracts", (j) => j.items.filter((c) => c.sign_state === "draft").length],
  "id-card-hub": ["hr-idcards", (j) => j.items.filter((c) => c.status === "requested" || c.status === "printed").length],
  "performance-evaluation": ["hr-perf-evals", (j) => j.items.filter(wait).length],
  "resign-requests": ["hr-resign-requests", (j) => j.items.filter(wait).length],
  "leave-management": ["hr-leave?inbox=all", (j) => j.items.length],
  "ot-management": ["hr-attendance?ot=1", (j) => j.kpi.pending],
  "attendance-review": [() => `hr-attendance?review=missed&from=${addDays(today(), -13)}&to=${today()}`, (j) => j.counts.missed.pending + j.counts.approval.pending],
  "nssf-management": ["workforce-master?status=active", (j) => j.items.filter((p) => !p.nssf_no).length],
};
let last = {}, at = 0;
/** Card → how many wait on its full page. A card without an answer yet has no number (never a wrong one). */
export function useFullCounts(on) {
  const [n, setN] = useState(last);
  useEffect(() => {
    if (!on || Date.now() - at < 20e3) return undefined;
    let live = true; at = Date.now();
    const todo = Object.entries(COUNTS);
    const next = async () => {
      const job = todo.shift();
      if (!job || !live) return;
      const [id, [url, count]] = job;
      try {
        const j = await fetch(`/api/${typeof url === "function" ? url() : url}`).then((r) => r.json());
        if (j.ok) { last = { ...last, [id]: count(j) }; if (live) setN(last); }
      } catch { /* no number on this card */ }
      await next();
    };
    next(); next(); next();
    return () => { live = false; if (todo.length) at = 0; };
  }, [on]);
  return n;
}
