// CE v2 · the standards an operation can be written in (Gamini, 2027-01-01: "we are not trying to copy anything, we are interpreting our own
// AI vision motion into other standards, so the industrial engineer understands: if I use GSD, this is what the code is").
// The Yai set is the dictionary: each line is a natural motion, `of` = the basic motions the AI sees in a video, with our own measured times.
// `as` = the name that motion has in another standard. For GSD only the code's name stands here, as a pointer: no time, no text and no table
// of it. A factory with a licence types or imports its own times. Nothing is filled in for a standard we do not know. Kept in this browser only.
import { useEffect, useState } from "react";
import { setCoder } from "./TwoHand";

export const GROUPS = ["Get / Pick", "Place / Align", "Sewing / Machine", "Machine control", "Trim / Cut", "Dispose / Aside", "Body / Move", "Other"];
// what the AI can see today, then the motions an IE adds by hand
export const AI_MOTIONS = [["reach", "Reach"], ["grasp", "Grasp"], ["move", "Move the part"], ["position", "Place the part"], ["guide", "Sew"], ["hold", "Hold"], ["inspect", "Check"], ["release", "Put aside"], ["idle", "Wait"]];
export const HAND_MOTIONS = [["cut", "Trim"], ["control", "Machine button"], ["body", "Move the body"]];
export const motionName = (k) => ([...AI_MOTIONS, ...HAND_MOTIONS].find((m) => m[0] === k) || [k, k])[1];
export const TMU_S = 0.036; // one TMU in seconds

// where a time comes from: measured in the videos, added up from basic motions (`of`), typed by a person, or a practice figure
export const SOURCES = { video: "AI video", built: "Built from motions", hand: "Entered by hand", sample: "Practice figure", none: "No time yet" };
const [GET, PLACE, SEW, CTRL, TRIM, AWAY, BODY, OTHER] = GROUPS;
const C = (code, desc, cat, k, tmu, src = "sample", more) => ({ id: code, code, desc, cat, k, tmu, src, active: true, ...more });
const Y = (code, desc, cat, k, of, GSD, OWN, more) => C(code, desc, cat, k, 0, "built", { of: of.split(" "), as: { ...(GSD && { GSD }), ...(OWN && { OWN }) }, ...more });
const Z = (code, desc, cat, k, tmu, src, GSD, OWN, more) => C(code, desc, cat, k, tmu, src, { as: { ...(GSD && { GSD }), ...(OWN && { OWN }) }, ...more });
const SEEN = { see: true }, BOTH = { see: true, both: true }; // `see`: the AI can tell this motion from the hands alone
/** The basic code of a motion: the one that is not itself built from others. */
export const baseOf = (set, k) => set.codes.find((c) => c.k === k && !c.of) || null;
export const addUp = (set, of) => of.reduce((t, k) => t + ((baseOf(set, k) || {}).tmu || 0), 0);
/** Codes built from motions follow their motions: a new time for Grasp goes into every code with a grasp in it. */
const follow = (set) => ({ ...set, codes: set.codes.map((c) => ({ ...c, active: true, ...(c.of && c.of.every((k) => baseOf(set, k)) && { tmu: addUp(set, c.of) }) })) });
const YAI = [
  Z("REACH", "Reach for the part", GET, "reach", 17, "video", "", "1010"), Z("GRASP", "Grasp the part", GET, "grasp", 11, "video", "GP1E", "1020"), Y("TAKE1", "Take one part with one hand", GET, "grasp", "reach grasp", "GP1H", "1020", SEEN), Y("TAKE2", "Take one part with both hands", GET, "grasp", "reach grasp", "GP2H", "1020", BOTH),
  Y("BRING1", "Pick up the garment and bring it to the table, one hand", GET, "move", "reach grasp move release", "AS1H", "1020 + 2010", SEEN), Y("BRING2", "Pick up the garment and bring it to the table, both hands", GET, "move", "reach grasp move release", "AS2H", "1020 + 2010", BOTH),
  Y("ADD1", "Take a part and add it to the work", GET, "grasp", "reach grasp move position", "MAP1", "1020 + 2020", SEEN), Y("PAIR", "Take two parts together and match them", GET, "grasp", "reach grasp move position", "MG2T", "1020 + 2030", BOTH), Y("PAIR2", "Take two parts one by one and match them", GET, "grasp", "reach grasp move reach grasp move position", "MG2S", "1020 + 1020 + 2030", SEEN),
  Z("MOVE", "Move the part", PLACE, "move", 15, "video", "PPAL", "2010"), Z("PLACE", "Place the part exactly", PLACE, "position", 10, "video", "PPL1", "2020"), Y("NEEDLE", "Bring the work to the needle", PLACE, "move", "move position", "FOOT", "2010", SEEN), Y("EDGE1", "Line up one edge", PLACE, "position", "grasp position", "AJPT", "2020", { ...SEEN, sure: true }), Y("EDGE2", "Line up two edges", PLACE, "position", "grasp position", "AM2P", "2030", { ...BOTH, sure: true }),
  Y("TURN", "Turn the work at the needle", PLACE, "move", "grasp move control", "APSH + F", ""), Y("RESET", "Lift the work and set it again", PLACE, "move", "grasp move position control", "ARPN", ""), Y("FOLD", "Fold the part", PLACE, "position", "grasp move position", "FFLD", ""), Y("FLAT", "Smooth the part flat", PLACE, "move", "grasp move", "APSH", ""),
  Z("SEW", "Sew one run without a stop", SEW, "guide", 64, "video", "S (cm)", "3010", { machine: true }), Z("HOLD", "Hold the part", SEW, "hold", 6, "video", "", "3020"), Y("START", "First stitches to hold the seam", SEW, "control", "control control", "MS1A", ""),
  Z("PEDAL", "Press the pedal or a button", CTRL, "control", 10, "sample", "F", "4010"), Y("BACK", "Backtack with the lever", CTRL, "control", "reach control control", "MBTB", ""), Y("WHEEL", "Turn the hand wheel", CTRL, "control", "reach grasp move release", "MHDW", ""),
  Z("TRIM", "Make one cut", TRIM, "cut", 20, "sample", "TCAT", "5010"), Y("SCISS", "Pick up scissors, cut, put them down", TRIM, "cut", "reach grasp position cut release", "TCUT", "5010"), Y("BLADE", "Pull the thread over a fixed blade", TRIM, "cut", "grasp move position", "TBLD", ""),
  Z("ASIDE", "Let go and put aside", AWAY, "release", 17, "video", "PPST", "6010"), Y("AWAY1", "Put the work away with one hand", AWAY, "release", "grasp move release", "AS1H", "6010", SEEN), Y("AWAY2", "Put the work away with both hands", AWAY, "release", "grasp move release", "AS2H", "6010", BOTH),
  Z("STEP", "One step or a turn of the body", BODY, "body", 25, "sample", "P", "7010"), Y("BEND", "Bend down and come up", BODY, "body", "body body", "B", ""), Y("STAND", "Stand up and sit down again", BODY, "body", "body body body", "STD + SIT", ""),
  Z("CHECK", "Look at the seam", OTHER, "inspect", 30, "sample", "E", "8010"), Z("WAIT", "Wait or lost time", OTHER, "idle", 0, "sample", "", "8090")];
/** Only the names of a standard's codes, each beside our own words; its times stay empty until the factory gives them. */
const names = (id) => { const seen = new Set(); return YAI.filter((c) => c.as[id] && !c.as[id].includes("+") && !seen.has(c.as[id]) && seen.add(c.as[id])).map((c) => C(c.as[id], c.desc, c.cat, c.k, null, "none", { machine: !!c.machine })); };
const seed = () => ({ main: "YAI", sets: [
  { id: "GSD", name: "GSD", note: "Code names only", ai: { grasp: "GP1E", move: "PPAL", position: "PPL1", guide: "S (cm)", release: "PPST", inspect: "E" }, codes: names("GSD") },
  { id: "QS", name: "Quick Sew", note: "", ai: {}, codes: [] },
  { id: "OWN", name: "TEST FACTORY", note: "The company's own standard", ai: { reach: "1010", grasp: "1020", move: "2010", position: "2020", guide: "3010", hold: "3020", inspect: "8010", release: "6010", idle: "8090" }, codes: [
    C("1010", "Reach for the part", GET, "reach", 11), C("1020", "Take one piece", GET, "grasp", 22), C("1030", "Take the bundle", GET, "grasp", 60), C("2010", "Bring it to the machine", PLACE, "move", 36), C("2020", "Put the edge in place", PLACE, "position", 26), C("2030", "Match the marks", PLACE, "position", 45), C("3010", "Sew", SEW, "guide", 52, "sample", { machine: true }), C("3020", "Hold the part while sewing", SEW, "hold", 12),
    C("4010", "Press the button", CTRL, "control", 19), C("5010", "Cut the thread by hand", TRIM, "cut", 17), C("6010", "Put it on the pile", AWAY, "release", 14), C("7010", "Turn to the next table", BODY, "body", 26), C("8010", "Check the work", OTHER, "inspect", 30), C("8090", "Wait or lost time", OTHER, "idle", 0)] },
  { id: "YAI", name: "Yai", note: "Built from what the AI sees", ai: { reach: "REACH", grasp: "GRASP", move: "MOVE", position: "PLACE", guide: "SEW", hold: "HOLD", inspect: "CHECK", release: "ASIDE", idle: "WAIT" }, codes: YAI.map((c) => ({ ...c, as: { ...c.as } })) },
] });
/** The dictionary: the natural motions, one line each. */
export const dictOf = (all) => all.sets.find((s) => s.id === "YAI") || all.sets[0];
/** The other standards, then our own. */
export const others = (all) => all.sets.filter((s) => s.id !== "YAI");
/** The time a standard gives to what is written for it ("1020 + 2010"), in TMU; null while a time is missing. */
export const timeIn = (set, txt) => { const l = (txt || "").split("+").map((x) => x.trim()).filter(Boolean).map((x) => set.codes.find((c) => c.code === x)); return l.length && l.every((c) => c && c.tmu != null) ? l.reduce((t, c) => t + c.tmu, 0) : null; };
/** Writes one motion's code in a standard; a code the standard does not have yet is added to it without a time. */
export const nameIn = (all, id, line, txt) => { const t = txt.toUpperCase().replace(/\s*\+\s*/g, " + ").replace(/^[\s+]+|[\s+]+$/g, "").slice(0, 40).replace("(CM)", "(cm)"), parts = t ? t.split(" + ") : [];
  return { ...all, sets: all.sets.map((s) => (s.id === "YAI" ? { ...s, codes: s.codes.map((c) => { if (c.id !== line.id) return c; const as = { ...c.as }; if (t) as[id] = t; else delete as[id]; return { ...c, as }; }) }
    : s.id === id ? { ...s, codes: [...s.codes, ...[...new Set(parts)].filter((x) => !s.codes.some((c) => c.code === x)).map((x) => C(x, line.desc, line.cat, line.k, null, "none"))] } : s)) }; };

const KEY = "yai-ce-code-sets-2", FIRST = "yai-ce-code-sets-1";
const good = (v) => v && Array.isArray(v.sets) && v.sets.length > 0 && v.sets.every((s) => s && s.id && s.name && s.ai && Array.isArray(s.codes)) && v.sets.some((s) => s.id === v.main);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return good(v) ? v : older(); } catch (e) { return null; } };
/** From the first version of this page: the sets a person made and the company's own set stay, its two sample sets are replaced. */
const older = () => { const v = JSON.parse(localStorage.getItem(FIRST) || "null"); if (!good(v)) return null; const kept = v.sets.filter((s) => s.id !== "GSD" && s.id !== "QS"), base = seed(), ids = kept.map((s) => s.id); return { main: ids.includes(v.main) ? v.main : base.main, sets: [...base.sets.filter((s) => !ids.includes(s.id)), ...kept] }; };
const ready = (v) => ({ ...v, sets: v.sets.map(follow) });
let NOW = ready(load() || seed());
const subs = new Set();
export const codeSets = () => NOW;
export const useCodeSets = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return NOW; };
export const putCodeSets = (v) => { NOW = ready(v || seed()); try { if (v) localStorage.setItem(KEY, JSON.stringify(NOW)); else { localStorage.removeItem(KEY); localStorage.removeItem(FIRST); } } catch (e) { /* storage closed */ } subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const putSet = (set) => putCodeSets({ ...NOW, sets: NOW.sets.map((s) => (s.id === set.id ? set : s)) });
export const setOf = (id) => NOW.sets.find((s) => s.id === id) || mainSet();
export const mainSet = () => NOW.sets.find((s) => s.id === NOW.main) || NOW.sets[0];
/** The code that stands for a motion in a set: the one chosen for the AI, else the first one with that meaning. */
export const codeOf = (set, k) => set.codes.find((c) => c.id === set.ai[k] && c.active) || set.codes.find((c) => c.k === k && c.active) || null;
setCoder((k) => codeOf(mainSet(), k)); // the two-hand chart writes its motions in the main set
