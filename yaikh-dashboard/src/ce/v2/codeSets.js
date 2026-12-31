// CE v2 · the motion code sets a company sets up in IE Master Settings, the way account codes are set up in bookkeeping
// (Gamini, 2026-12-31): one or more standards (GSD, Quick Sew, the company's own), each a list of codes in numbered groups. A code says
// which motion it stands for, so the motions the AI sees in a station video can be written in any of the sets.
// Every code and TMU here is a made-up sample for practice, not an official table: those belong to their owners, and a factory imports the one it has a licence for. Kept in this browser only.
import { useEffect, useState } from "react";
import { setCoder } from "./TwoHand";

export const GROUPS = ["Get / Pick", "Place / Align", "Sewing / Machine", "Machine control", "Trim / Cut", "Dispose / Aside", "Body / Move", "Other"];
// what the AI can see today, then the motions an IE adds by hand
export const AI_MOTIONS = [["reach", "Reach"], ["grasp", "Grasp"], ["move", "Move the part"], ["position", "Place the part"], ["guide", "Sew"], ["hold", "Hold"], ["inspect", "Check"], ["release", "Put aside"], ["idle", "Wait"]];
export const HAND_MOTIONS = [["cut", "Trim"], ["control", "Machine button"], ["body", "Move the body"]];
export const motionName = (k) => ([...AI_MOTIONS, ...HAND_MOTIONS].find((m) => m[0] === k) || [k, k])[1];
export const TMU_S = 0.036; // one TMU in seconds

const G = (code, desc, cat, k, tmu, verified, machine) => ({ id: code, code, desc, cat, k, tmu, verified: !!verified, machine: !!machine, active: true });
const [GET, PLACE, SEW, CTRL, TRIM, AWAY, BODY, OTHER] = GROUPS;
const seed = () => ({ main: "GSD", sets: [
  { id: "GSD", name: "GSD", note: "General sewing data", ai: { reach: "TZYW", grasp: "BF1S", move: "YZYJ", position: "DZ1W", guide: "GD1H", hold: "HD1W", inspect: "JC1S", release: "FP1S", idle: "IDLE" }, codes: [
    G("BF1S", "Pick panel with one hand", GET, "grasp", 23, 1), G("BF2S", "Pick panel with both hands", GET, "grasp", 42, 1), G("BF1B", "Pick bundle tie / ticket", GET, "grasp", 18), G("TZYW", "Move to hanger / another place", GET, "reach", 10),
    G("DZ1W", "Align parts to a position", PLACE, "position", 27, 1), G("DZ2W", "Align parts in two positions", PLACE, "position", 48, 1), G("TZFP", "Adjust panel / smooth", PLACE, "position", 22), G("YZYJ", "Move panel under presser foot", PLACE, "move", 38),
    G("F5LA", "Sewing machine operation (seam)", SEW, "guide", 54, 1, 1), G("F3SH", "Short seam, under 10 cm", SEW, "guide", 31, 0, 1), G("GD1H", "Guide fabric at needle (sewing)", SEW, "guide", 46, 0, 1), G("HD1W", "Hold panel", SEW, "hold", 12),
    G("KZAN", "Press control button", CTRL, "control", 20, 1), G("KZSJ", "Adjust needle by hand wheel", CTRL, "control", 47), G("JX1C", "Trim / cut with scissors", TRIM, "cut", 50), G("JX2T", "Trim thread with snips", TRIM, "cut", 16, 1),
    G("FZ1A", "Put part aside in stack", AWAY, "release", 14, 1), G("FP1S", "Release / aside finished part", AWAY, "release", 13), G("SW1B", "Turn body / step to the side", BODY, "body", 25), G("JC1S", "Inspect / check seam", OTHER, "inspect", 30), G("IDLE", "Idle / Delay", OTHER, "idle", 0)] },
  { id: "QS", name: "Quick Sew", note: "Short list for quick estimates", ai: { reach: "R1", grasp: "G1", move: "M1", position: "P1", guide: "S1", hold: "H1", inspect: "C1", release: "A1", idle: "W1" }, codes: [
    G("R1", "Reach, near", GET, "reach", 9), G("R2", "Reach, far", GET, "reach", 15), G("G1", "Pick one part", GET, "grasp", 21), G("G2", "Pick two parts together", GET, "grasp", 38), G("M1", "Bring the part to the needle", PLACE, "move", 34), G("P1", "Place one edge", PLACE, "position", 25), G("P2", "Match two edges", PLACE, "position", 44),
    G("S1", "Sew a straight seam", SEW, "guide", 50, 0, 1), G("S2", "Sew a curved seam", SEW, "guide", 66, 0, 1), G("H1", "Hold the part", SEW, "hold", 12), G("B1", "Press the machine button", CTRL, "control", 18), G("T1", "Cut the thread", TRIM, "cut", 17), G("A1", "Put the part aside", AWAY, "release", 15), G("Y1", "Turn or step", BODY, "body", 24), G("C1", "Look at the seam", OTHER, "inspect", 28), G("W1", "Waiting", OTHER, "idle", 0)] },
  { id: "OWN", name: "TEST FACTORY", note: "The company's own standard", ai: { reach: "1010", grasp: "1020", move: "2010", position: "2020", guide: "3010", hold: "3020", inspect: "8010", release: "6010", idle: "8090" }, codes: [
    G("1010", "Reach for the part", GET, "reach", 11, 1), G("1020", "Take one piece", GET, "grasp", 22, 1), G("1030", "Take the bundle", GET, "grasp", 60), G("2010", "Bring it to the machine", PLACE, "move", 36, 1), G("2020", "Put the edge in place", PLACE, "position", 26, 1), G("2030", "Match the marks", PLACE, "position", 45), G("3010", "Sew", SEW, "guide", 52, 1, 1), G("3020", "Hold the part while sewing", SEW, "hold", 12),
    G("4010", "Press the button", CTRL, "control", 19), G("5010", "Cut the thread by hand", TRIM, "cut", 17, 1), G("6010", "Put it on the pile", AWAY, "release", 14, 1), G("7010", "Turn to the next table", BODY, "body", 26), G("8010", "Check the work", OTHER, "inspect", 30), G("8090", "Wait or lost time", OTHER, "idle", 0)] },
] });

const KEY = "yai-ce-code-sets-1";
const good = (v) => v && Array.isArray(v.sets) && v.sets.length > 0 && v.sets.every((s) => s && s.id && s.name && s.ai && Array.isArray(s.codes)) && v.sets.some((s) => s.id === v.main);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return good(v) ? v : null; } catch (e) { return null; } };
let NOW = load() || seed();
const subs = new Set();
export const codeSets = () => NOW;
export const useCodeSets = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return NOW; };
export const putCodeSets = (v) => { NOW = v || seed(); try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* storage closed */ } subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const putSet = (set) => putCodeSets({ ...NOW, sets: NOW.sets.map((s) => (s.id === set.id ? set : s)) });
export const setOf = (id) => NOW.sets.find((s) => s.id === id) || mainSet();
export const mainSet = () => NOW.sets.find((s) => s.id === NOW.main) || NOW.sets[0];
/** The code that stands for a motion in a set: the one chosen for the AI, else the first one with that meaning. */
export const codeOf = (set, k) => set.codes.find((c) => c.id === set.ai[k] && c.active) || set.codes.find((c) => c.k === k && c.active) || null;
setCoder((k) => codeOf(mainSet(), k)); // the two-hand chart writes its motions in the main set
