// CE v2 · an operation written as motions: from the station video (the AI's two-hand elements of one average cycle) or, while there is
// no video, a sample list. A motion keeps its meaning (`k`), so it can be read in every code set (codeSets.js); times are TMU.
import { chartRows } from "./TwoHand";
import { codeOf, TMU_S } from "./codeSets";
import { deptId } from "./setup";

const ALLOW = 1.15; // allowance used in the CE module
export const CLIPS = { "TF-OP-0058": ["IE19", "IE20"], "TF-OP-0061": ["IE17"], "TF-OP-0064": ["IE21"] };
const PRIO = { guide: 7, position: 6, move: 5, reach: 5, grasp: 4, release: 4, inspect: 3, hold: 2, idle: 0 };
const PUB = process.env.PUBLIC_URL || "";
const cache = new Map();
export const loadStudy = (clip) => { if (!cache.has(clip)) cache.set(clip, fetch(PUB + "/cv/ie/" + clip + ".study.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("saved analysis " + r.status)))).catch((e) => { cache.delete(clip); throw e; })); return cache.get(clip); };

export const tmuOf = (smv) => (smv ? (smv * 60) / ALLOW / TMU_S : 0); // SMV in minutes → the TMU of one piece without the allowance
export const smvOf = (list) => (sum(list) * TMU_S * ALLOW) / 60;
export const sum = (list) => list.reduce((a, m) => a + m.tmu * m.n, 0);
let N = 0;
export const motion = (k, tmu, more) => ({ id: "m" + ++N, k, tmu: Math.max(0, Math.round(tmu)), n: 1, hand: "B", ...more });
/** Rounding leaves a few TMU; they go to the longest motion, so the list is exactly the time of the operation. */
const settle = (list, total) => { const rest = Math.round(total) - sum(list); if (!rest || !list.length) return list; const i = list.reduce((a, m, j) => (m.tmu > list[a].tmu ? j : a), 0); return list.map((m, j) => (j === i ? { ...m, tmu: Math.max(1, m.tmu + rest) } : m)); };

/** One work cycle of the video as motions, brought to the average cycle time of the operation. */
export const fromVideo = (study, total) => {
  if (!study || !(study.lEl || []).length || !(study.rEl || []).length) return null;
  const m = study.cycleMarks || [], per = study.period || study.len; let best = [0, study.len];
  if (m.length > 1) { let d = 1e9; for (let i = 0; i < m.length - 1; i += 1) { const x = Math.abs(m[i + 1] - m[i] - per); if (x < d) { d = x; best = [m[i], m[i + 1]]; } } }
  const [a, b] = best, raw = [];
  chartRows(study.lEl, study.rEl).forEach((r) => { const from = Math.max(a, r.from), to = Math.min(b, r.to); if (to - from < 0.02) return;
    const L = PRIO[r.lk] || 0, R = PRIO[r.rk] || 0, k = L >= R ? r.lk : r.rk, hand = r.lk === r.rk ? "B" : L >= R ? "L" : "R", last = raw[raw.length - 1];
    if (last && (last.k === k || to - from < 0.3)) { last.to = to; if (last.k === k && last.hand !== hand) last.hand = "B"; } else raw.push({ k, hand, from, to }); });
  if (raw.length > 1 && raw[0].to - raw[0].from < 0.3) { raw[1].from = raw[0].from; raw.shift(); }
  const secs = raw.reduce((x, r) => x + r.to - r.from, 0), scale = total / (secs / TMU_S);
  return { from: a, to: b, list: settle(raw.map((r) => motion(r.k, ((r.to - r.from) / TMU_S) * scale, { hand: r.hand, at: r.from, src: "ai" })), total) };
};

/** A sample list for an operation without a video, in the codes' own times; the main work takes what is left. */
export const sample = (r, set, total) => {
  const sewing = deptId(r.dept) === "Sewing" && r.mc !== "MAN", cut = deptId(r.dept) === "Cutting", check = deptId(r.dept) === "Quality Control";
  const main = sewing ? "guide" : cut ? "cut" : check ? "inspect" : "position";
  const t = (k) => { const c = codeOf(set, k); return c && c.tmu != null ? c.tmu : 20; };
  let list = (sewing ? ["reach", "grasp", "position", "move", main, "cut", "release"] : ["reach", "grasp", main, "release"]).map((k) => motion(k, k === main ? 0 : t(k), { src: "table" }));
  while (list.length > 2 && sum(list) > total * 0.7) list = list.filter((m, i) => i !== list.findIndex((x) => x.k !== main && x.k !== "grasp"));
  if (sum(list) > total * 0.7) list = list.map((m) => (m.k === main ? m : { ...m, tmu: Math.round(total * 0.3) }));
  return list.map((m) => (m.k === main ? { ...m, tmu: Math.max(1, Math.round(total) - sum(list)), src: "rest" } : m));
};
/** The motions written in a set: the code chosen by hand for that set, else the set's code for that motion. */
export const codeIn = (set, m) => (m.pick && set.codes.find((c) => c.id === m.pick[set.id])) || codeOf(set, m.k);
/** Same motions, not looking at their ids. */
export const same = (a, b) => JSON.stringify(a.map((m) => [m.k, m.tmu, m.n, m.hand, m.pick || 0])) === JSON.stringify(b.map((m) => [m.k, m.tmu, m.n, m.hand, m.pick || 0]));
/** The same motions with the times of a code set, to compare the standards. Machine time follows the seam, so it stays as measured. */
export const inSet = (set, list) => list.map((m) => { const c = codeIn(set, m); return !c || c.tmu == null || c.machine || m.k === "guide" ? m : { ...m, tmu: c.tmu, src: "table" }; });
