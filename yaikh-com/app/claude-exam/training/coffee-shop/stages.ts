/* What a step asks the student to do, one thing after the other. The texts are in content.ts. */
import type { Pair } from "@/lib/exam-training";
import { COFFEE, type Change, type Kind, type Question, type Step, type Who } from "./content";
import { UI } from "./words";

/** `by` is empty until the app asks "cash or KHQR?". */
export type Sale = { drink: number; by?: "cash" | "khqr" };
export type Prompt = { text: Pair; app: Kind; result: Pair; good?: boolean };
export type Stage =
  | ({ t: "choice" } & Question)
  | { t: "sort"; cards: { text: Pair; who: Who }[]; who: Record<Who, Pair> }
  | { t: "try"; prompts: Prompt[] }
  | { t: "qa" }
  | { t: "sales"; text: Pair; want: Sale[]; after?: Pair }
  /** The right prompt goes into the prompt box; the student sends it. */
  | ({ t: "prompt"; reply: Pair; app?: Kind } & Question)
  | { t: "changes"; text: Pair; list: Change[]; app: Kind };

const times = (n: number, s: Sale) => Array.from({ length: n }, () => s);
/** Step 4: 3 iced coffees, 2 iced milk coffees and 1 green tea. */
export const SALES = [...times(3, { drink: 0 }), ...times(2, { drink: 1 }), { drink: 2 }];
/** Step 5: 2 iced coffees with cash and 1 iced milk coffee with KHQR. */
const KHQR_SALES: Sale[] = [...times(2, { drink: 0, by: "cash" }), { drink: 1, by: "khqr" }];

export const tally = (sold: Sale[]) => { const m = new Map<string, number>(); for (const s of sold) { const k = `${s.drink} ${s.by || ""}`; m.set(k, (m.get(k) || 0) + 1); } return m; };
export const sameSales = (a: Sale[], b: Sale[]) => { const x = tally(a), y = tally(b); return x.size === y.size && [...x].every(([k, n]) => y.get(k) === n); };

export function stagesOf(s: Step): Stage[] {
  const who = { ...COFFEE.who, ...s.who };
  switch (s.id) {
    case "plan": return [{ t: "sort", cards: s.cards!, who }];
    case "full": return [{ t: "try", prompts: s.prompts as Prompt[] }];
    case "qa": return [{ t: "qa" }];
    case "check": return [
      { t: "choice", ...s.total! }, { t: "sales", text: s.task!, want: SALES }, { t: "choice", q: s.q!, a: s.a!, right: s.right! },
      { t: "prompt", ...s.fix!, reply: UI.fixed, app: "fixed" },
    ];
    case "forgot": return [
      { t: "choice", q: s.q!, a: s.a!, right: s.right! }, { t: "sort", cards: s.cards!, who }, { t: "prompt", ...(s.prompts as Question), reply: UI.three },
      { t: "changes", text: s.changesTask!, list: s.changes as Change[], app: s.app! }, { t: "sales", text: s.test!, want: KHQR_SALES, after: s.expect },
    ];
    default: return [];
  }
}
/** Parts 2 and 3 are not built yet. */
export const STEPS = COFFEE.steps.filter((s) => stagesOf(s).length);
