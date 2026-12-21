// CE v2 · Work Hour Video — the data core (no React, no DOM; the same code runs in Node to write
// public/cv/ie/IE*.workhour.json). Every "video" of a process is one real work cycle found by the AI Motion
// engine (MediaPipe hands → motionCore.js) in the factory's own IE station clips IE17–IE21: the clip, the
// cycle's start / end inside it (the engine's cycle marks), and its Pick / Sew / Adjust / Place split taken
// from the engine's 4-action phase timeline. Nothing is random: same clips → same numbers for every visitor.
export const PHASES = ["pick", "sew", "adjust", "place"];
export const PH_COL = { pick: "#6366f1", sew: "#3b82f6", adjust: "#10b981", place: "#14b8a6" };
const MIN_BOX = 0.45; // s — shorter phase pieces are merged into their neighbour on the PK lanes

/** From an AI Motion study (IE*.study.json or the browser's own saved run) → the clip's cycles. */
export function cyclesFromStudy(clipId, study) {
  if (!study || !Array.isArray(study.cycleMarks) || study.cycleMarks.length < 2) return [];
  const marks = study.cycleMarks, segs = (study.segs || []).filter((s) => s.to > s.from);
  const out = [];
  for (let i = 0; i + 1 < marks.length; i++) {
    const from = marks[i], to = marks[i + 1];
    // phase pieces inside [from, to]; idle / delay time joins the action it interrupts (the previous one)
    const parts = [];
    segs.forEach((s) => {
      const a = Math.max(from, s.from), b = Math.min(to, s.to);
      if (b - a <= 0.01) return;
      let k = s.k;
      if (!PHASES.includes(k)) k = parts.length ? parts[parts.length - 1].k : "pick";
      const last = parts[parts.length - 1];
      if (last && last.k === k && a - last.to < 0.05) last.to = b; else parts.push({ k, from: a, to: b });
    });
    if (parts.length && parts[0].from > from + 0.01) parts[0].from = from;
    if (parts.length && parts[parts.length - 1].to < to - 0.01) parts[parts.length - 1].to = to;
    // lanes: merge pieces shorter than MIN_BOX into the previous box
    const boxes = [];
    parts.forEach((p) => {
      const last = boxes[boxes.length - 1];
      if (last && (last.k === p.k || p.to - p.from < MIN_BOX)) last.to = p.to;
      else if (last && last.to - last.from < MIN_BOX) { last.k = p.k; last.to = p.to; }
      else boxes.push({ ...p });
    });
    const split = PHASES.map((k) => parts.filter((p) => p.k === k).reduce((q, p) => q + p.to - p.from, 0));
    out.push({
      id: clipId + "-c" + (i + 1), clip: clipId, n: i + 1, from: +from.toFixed(3), to: +to.toFixed(3), cyc: +(to - from).toFixed(2),
      split: split.map((v) => +v.toFixed(2)),
      boxes: boxes.map((b) => ({ k: b.k, a: +(b.from - from).toFixed(2), b: +(b.to - from).toFixed(2) })),
    });
  }
  return out;
}

/** The workhour file for one clip: cycles + the engine's period and the study's provenance. */
export const workhourFile = (clipId, study) => ({
  clip: clipId, len: study.len, period: study.period, fps: study.fps, source: study.engine || "MediaPipe Hand Landmarker + motionCore.js",
  cycles: cyclesFromStudy(clipId, study),
});
