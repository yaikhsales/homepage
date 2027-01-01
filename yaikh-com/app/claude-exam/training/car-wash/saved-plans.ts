/* The two plans of practice 3: the car wash and the student's own project. They stay on the student's device and are never sent to us.
 * The practices for Description, Discernment and Diligence open them again with readPlans(). */
import type { Place } from "./content";
import type { Plan } from "./night";

export type Upgrade = { when?: number; first?: number; who?: string };
export type OwnProject = { idea?: number; goal: string; success: string; jobs: { text: string; who?: Place; why: string }[]; reflect: string[] };
export type Plans = { carWash: Plan & { goal: string; ups: Record<string, Upgrade> }; own: OwnProject; /** The student pressed "Save my plan". */ saved?: boolean };
export const EMPTY_PROJECT: OwnProject = { goal: "", success: "", jobs: [{ text: "", why: "" }, { text: "", why: "" }, { text: "", why: "" }], reflect: ["", "", ""] };

const key = (no: string) => `practice-car-wash-3-${no}`;
/** Everything of the practice, with the place where the student stopped, or null. */
export function readPractice<T extends Plans>(no: string): T | null {
  try { const v = JSON.parse(localStorage.getItem(key(no)) || "null") as T | null; return v && Array.isArray(v.carWash?.order) && Array.isArray(v.own?.jobs) ? v : null; } catch { return null; }
}
export function savePractice(no: string, v: Plans) { try { localStorage.setItem(key(no), JSON.stringify(v)); } catch { /* not remembered */ } }
export const readPlans = (no: string): Plans | null => readPractice<Plans>(no);
