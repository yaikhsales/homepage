import "server-only";
/* The two mock exams: 60 questions each, written for Texlink from Anthropic's exam guide, with the real exam's share per
 * topic. None is copied from the guide or from the real exam, whose questions nobody may share. */
import d1 from "./exam-mock/d1.json";
import d2 from "./exam-mock/d2.json";
import d3 from "./exam-mock/d3.json";
import d4 from "./exam-mock/d4.json";
import d5 from "./exam-mock/d5.json";
import type { MockSet, Pair } from "./exam-training";

export type Question = { id: string; set: MockSet; d: number; task: string; q: Pair; a: Pair[]; right: number[]; why: Pair };
const ALL = [d1, d2, d3, d4, d5].flat() as unknown as Question[];

/** Topics mixed, in the same order for everyone: every k-th question instead of all of topic 1 first. */
export function questionsOf(set: MockSet): Question[] {
  const list = ALL.filter((q) => q.set === set);
  const step = 7; // no common factor with 60
  return list.map((_, i) => list[(i * step) % list.length]);
}
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

export function grade(set: MockSet, answers: Record<string, unknown>) {
  const topics: Record<string, [number, number]> = {};
  let right = 0;
  const review = questionsOf(set).map((q) => {
    const mine = Array.isArray(answers[q.id]) ? [...new Set((answers[q.id] as unknown[]).filter((x): x is number => Number.isInteger(x)))] : [];
    const ok = same(q.right, mine);
    const t = (topics[q.d] ??= [0, 0]);
    t[1]++;
    if (ok) { t[0]++; right++; }
    return { id: q.id, ok, right: q.right, why: q.why };
  });
  return { right, total: review.length, topics, review };
}
