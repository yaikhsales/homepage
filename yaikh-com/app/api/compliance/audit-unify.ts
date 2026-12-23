/* One set of audit records (Gamini 2026-12-23).
 * Before v6 an audit could sit in two lists: `audit` (the older Audit Schedule) and `audit_sched` (the Audit program
 * tab), and a programme carried its own last / next dates. unifyAudits() turns them into one: kind `audit_sched`.
 *   • an old `audit` that is the same audit as an `audit_sched` row (same standard, dates ≤ 3 days apart) is folded
 *     into it (title, brand, building, notice, result) and kept as an `audit_merged` record that points to it;
 *   • every other old `audit` becomes an `audit_sched` row and keeps its id;
 *   • a programme's last / next audit that no row covers yet becomes a row, so no date is lost;
 *   • programmes get `std`, and findings get the `audit_id` of the audit they came from.
 * Pure: the seed and the migration of the stored records both use it, so they always agree. */
type R = Record<string, unknown>;

const num = (s: unknown) => (s ? Date.parse(String(s).slice(0, 10) + "T00:00:00Z") / 864e5 : NaN);
const near = (a: unknown, b: unknown) => Math.abs(num(a) - num(b)) <= 3;
const STD: Record<string, string> = { "amfori BSCI": "BSCI", WRAP: "WRAP", "C-TPAT": "C-TPAT", "Higg FEM": "HIGG", "Higg FSLM": "FSLM", "ISO 14001": "ISO 14001", "OEKO-TEX": "OEKO-TEX", SLCP: "SLCP" };
const stdFor = (scheme: unknown, name: unknown) => STD[String(scheme || "")] || (/fire|building/i.test(String(name || "")) ? "BPAF" : "6S");
const typeFor = (a: R) => {
  const s = `${a.title || ""}`.toLowerCase();
  if (a.brand && a.brand !== "—") return "2nd-party customer";
  if (/surveillance/.test(s)) return "Surveillance";
  if (/renewal|re-?cert/.test(s)) return "Re-certification";
  return a.scheme === "Internal" ? "Internal" : "3rd-party certification";
};
const repeatFor = (months: unknown) => ({ 1: "1m", 3: "3m", 6: "6m", 12: "yearly" } as Record<number, string>)[Number(months)] || "none";

export function unifyAudits(items: R[]): { changed: R[]; counts: Record<string, number> } {
  const of = (k: string) => items.filter((x) => x.kind === k);
  const old = of("audit"), progs = of("program"), finds = of("finding");
  const sched: R[] = of("audit_sched").map((x) => ({ ...x }));
  const touched = new Set<R>();
  const merged: R[] = [];
  const before = sched.length;

  for (const a of old) {
    const std = stdFor(a.scheme, a.title);
    const extra = { title: a.title || "", brand: a.brand === "—" ? "" : a.brand || "", building: a.building || "All", notice: a.type || "", result: a.result || "" };
    const twin = sched.find((s) => s.std === std && s.type !== "Internal" && !s.merged_from && near(s.date, a.date));
    if (twin) {
      Object.assign(twin, { ...extra, result: twin.result || extra.result, merged_from: a.id });
      touched.add(twin);
      merged.push({ ...a, kind: "audit_merged", merged_into: twin.id });
      continue;
    }
    const done = a.status === "Completed";
    const prog = progs.find((p) => stdFor(p.scheme, p.name) === std);
    const row: R = { ...a, ...extra, kind: "audit_sched", std, type: typeFor(a), end_date: a.end_date || a.date, owner: a.owner || prog?.owner || "", status: done ? "Done" : a.status || "Planned", repeat: a.repeat || "none", notes: a.notes || "" };
    delete row.scheme;
    sched.push(row); touched.add(row);
  }

  const programs = progs.map((p) => ({ ...p, std: stdFor(p.scheme, p.name) }) as R);
  for (const p of programs) {
    const add = (date: unknown, done: boolean) => {
      if (!date) return;
      const hit = sched.find((s) => s.std === p.std && near(s.date, date));
      if (hit) { if (done && p.score && !hit.score) { hit.score = p.score; touched.add(hit); } return; }
      const row: R = { id: `audit_sched-${p.id}-${done ? "last" : "next"}`, kind: "audit_sched", std: p.std, type: "Internal", title: p.name, date, end_date: date, auditor: "Internal audit team", owner: p.owner || "",
        status: done ? "Done" : "Planned", repeat: done ? "none" : repeatFor(p.frequency), notes: "", building: "All", score: done ? p.score || "" : "", result: "" };
      sched.push(row); touched.add(row);
    };
    add(p.last_audit, true); add(p.next_audit, false);
  }

  const linked = finds.map((f) => {
    if (f.audit_id) return f;
    const p = programs.find((x) => x.name === f.program);
    const a = p && sched.filter((s) => s.std === p.std && s.status === "Done").sort((x, y) => (near(y.date, p.last_audit) ? 1 : 0) - (near(x.date, p.last_audit) ? 1 : 0) || String(y.date).localeCompare(String(x.date)))[0];
    return { ...f, audit_id: a ? a.id : "" } as R;
  });
  // an audit whose corrective actions are all closed (or that passed with none) is closed; the others stay open at their step
  for (const s of sched) {
    if (s.status !== "Done") continue;
    const fs = linked.filter((f) => f.audit_id === s.id);
    if (fs.every((f) => f.status === "Closed")) { s.status = "Closed"; s.no_findings = !fs.length; touched.add(s); }
  }
  return {
    changed: [...sched.filter((s) => touched.has(s)), ...merged, ...programs, ...linked],
    counts: { audit_before: old.length, sched_before: before, sched_after: sched.length, merged: merged.length, moved: old.length - merged.length, from_programmes: sched.length - before - (old.length - merged.length), programmes: programs.length, findings: finds.length, findings_linked: linked.filter((f) => f.audit_id).length },
  };
}
