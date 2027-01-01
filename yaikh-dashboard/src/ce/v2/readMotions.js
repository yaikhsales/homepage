// CE v2 · reads a station video as natural motions. The video engine gives each hand as a row of basic motions (reach, grasp, move…); this
// finds the lines of the dictionary in them: reach + grasp + move + put aside = "Pick up the garment and bring it to the table". A line a
// person taught is looked for first. It is a rule, not a guess: the same motions always get the same name.
const join = (l) => l.filter((k, i) => k !== l[i - 1]);
/** Specks shorter than 0.15 s are noise; the same motion twice in a row is one motion. */
export const clean = (els) => { const out = []; (els || []).forEach((e) => { const last = out[out.length - 1]; if (e.to - e.from < 0.15) { if (last) last.to = e.to; } else if (last && last.k === e.k) last.to = e.to; else out.push({ ...e }); }); return out; };
/** How many of the motions from `i` on belong to the pattern. The fingers often hide a grasp, and the end of a pick-up is not always seen,
 *  so those two may be missing. A line marked `sure`, and every taught line, needs each of its motions. */
const fit = (line, els, i) => { const pat = join(line.of), strict = line.sure || line.taught; let j = i, missed = 0;
  for (let p = 0; p < pat.length; p += 1) { if (els[j] && els[j].k === pat[p]) j += 1; else if (!strict && (pat[p] === "grasp" || (p === pat.length - 1 && pat[p] === "release" && pat.length > 2 && pat[0] === "reach"))) missed += 1; else return null; }
  return j - i >= Math.min(2, pat.length) ? { n: j - i, missed } : null; };
const shape = (c) => join(c.of || [c.k]).join("+");
const hand = (els, lines, basic, side) => { const out = []; let i = 0;
  while (i < els.length) { let best = null, n = 1;
    lines.forEach((c) => { const f = fit(c, els, i); if (!f) return; const score = (c.taught ? 1000 : 0) + f.n * 10 - f.missed; if (!best || score > best.score) { best = { c, score }; n = f.n; } });
    const c = best ? best.c : basic[els[i].k]; if (c) out.push({ c, hand: side, from: els[i].from, to: els[i + n - 1].to, a: i, b: i + n - 1, els: els.slice(i, i + n).map((e) => e.k) }); i += n; }
  return out; };
/** The whole video: { L, R } the cleaned hands, `list` the named motions in order; what both hands do together is one line. */
export const read = (study, dict) => { const L = clean(study && study.lEl), R = clean(study && study.rEl), basic = {}; dict.codes.forEach((c) => { if (!c.of && !basic[c.k]) basic[c.k] = c; });
  const lines = dict.codes.filter((c) => c.of && c.see), l = hand(L, lines, basic, "L"), r = hand(R, lines, basic, "R"), used = new Set(), list = [];
  l.forEach((x) => { const y = r.find((z) => !used.has(z) && shape(z.c) === shape(x.c) && x.c.k !== "idle" && Math.min(x.to, z.to) - Math.max(x.from, z.from) > 0.5 * Math.max(x.to - x.from, z.to - z.from));
    if (!y) { list.push(x); return; } used.add(y); const two = lines.find((c) => c.both && shape(c) === shape(x.c)) || x.c; list.push({ ...x, c: two, hand: "B", from: Math.min(x.from, y.from), to: Math.max(x.to, y.to) }); });
  r.forEach((x) => { if (!used.has(x)) list.push(x); });
  const one = (x) => { if (x.hand === "B" || !x.c.both) return x; const c = lines.find((z) => !z.both && shape(z) === shape(x.c)); return c ? { ...x, c } : x; };
  return { L, R, list: list.map(one).sort((a, b) => a.from - b.from || a.to - b.to).map((x, i) => ({ ...x, i })) }; };
/** How often each line was found in the videos, and its average time in seconds. */
export const count = (reads) => { const by = {}; reads.forEach((x) => x.list.forEach((m) => { const b = (by[m.c.id] = by[m.c.id] || { n: 0, s: 0 }); b.n += 1; b.s += m.to - m.from; })); Object.values(by).forEach((b) => { b.avg = b.s / b.n; }); return by; };
