/* Is this sign-up someone who already has a seat on the same day?
 * "exact" — same name and no contact that disagrees: hand back their code.
 * "partial" — a contact matches but the name or another contact differs:
 *   ask the person before handing back the card.
 * A name alone never matches: that would give out a stranger's card. */

type Contacts = { email?: string; phone?: string; telegram?: string };
export type PriorReg = Contacts & { name?: string };

const nameKey = (v: unknown) => String(v || "").trim().toLowerCase().replace(/\s+/g, " ");

export function matchRegistration<T extends PriorReg>(name: string, given: Contacts, prior: T[]) {
  const g = { email: (given.email || "").toLowerCase(), phone: given.phone || "", telegram: (given.telegram || "").toLowerCase() };
  let best: { reg: T; nameSame: boolean; same: string[]; differ: string[]; score: number } | null = null;
  for (const reg of prior) {
    const st = { email: String(reg.email || "").toLowerCase(), phone: String(reg.phone || ""), telegram: String(reg.telegram || "").toLowerCase() };
    const same: string[] = [];
    const differ: string[] = [];
    for (const k of ["email", "phone", "telegram"] as const) {
      if (!g[k] || !st[k]) continue;
      (g[k] === st[k] ? same : differ).push(k);
    }
    if (!same.length) continue;
    const nameSame = nameKey(reg.name) === nameKey(name);
    const score = same.length * 2 + (nameSame ? 1 : 0) - differ.length;
    if (!best || score > best.score) best = { reg, nameSame, same, differ, score };
  }
  if (!best) return { kind: "none" as const };
  if (best.nameSame && best.differ.length === 0) return { kind: "exact" as const, reg: best.reg };
  return {
    kind: "partial" as const,
    reg: best.reg,
    matched: [...(best.nameSame ? ["name"] : []), ...best.same],
    differs: [...(best.nameSame ? [] : ["name"]), ...best.differ],
  };
}
