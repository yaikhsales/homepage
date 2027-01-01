import type { Quiz } from "./our-lessons";

export const shuffled = <X,>(list: X[]): X[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** The questions of a lesson in a new order, with their answers in a new order too (Gamini, 2026-12-31). "Right / Wrong" and
 *  "Yes / No" stay as they are written. Only the lesson is saved, never a place in the list, so the order can change each time. */
export const mixed = (quiz: Quiz[]): Quiz[] => shuffled(quiz).map((x) => {
  if (/^(Right|Correct|Yes)$/.test(x.a[0][0])) return x;
  const a = shuffled(x.a);
  return { ...x, a, right: a.indexOf(x.a[x.right]) };
});
