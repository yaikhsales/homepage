// CE v2 · the operations of one garment, picked from the Operation Library in Garment Analysis (Gamini, 2026-12-31): the list goes from
// the warehouse to packing, each operation with the version of its time this garment uses. A draft can be changed freely;
// once confirmed it is the garment's list for the cost, the breakdown and the line. Kept in this browser only.
import { useEffect, useState } from "react";
import { lib, opOf, versionOf, mainOf } from "./opStore";
import { DEPTS, STYLES, catsOf, deptId } from "./setup";

const KEY = "yai-ce-garments-1";
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
let ALL = read(); // { [style no.]: { list, ok, v, date, by, meta, own } }
const subs = new Set(), past = {};
const put = (v) => { ALL = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage closed: kept while the tab is open */ } subs.forEach((f) => f()); try { window.dispatchEvent(new CustomEvent("yai:pa-page")); } catch (e) { /* old browsers */ } };
export const useGarments = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return ALL; };
export const garments = () => ALL;
/** The confirmed operations of a style, or null: then the other screens keep the style's earlier list. */
export const okOf = (fsn) => (ALL[fsn] && ALL[fsn].ok) || null;

/** The garment of a style order under the name the library uses. */
const KIN = { "Polo Shirt": "Polo", Trousers: "Pants", Outerwear: "Hoodie" };
export const styleFor = (g) => (STYLES.includes(g) ? g : STYLES.includes(KIN[g]) ? KIN[g] : "");

/** What the garment keeps of an operation, so it stays readable when the library record is deleted. */
const keep = (r) => ({ op: r.op, km: r.km, zh: r.zh, dept: r.dept, cat: r.cat, machine: r.machine, mc: r.mc, part: r.part });
export const itemOf = (r, v) => { const x = versionOf(r, v); return { code: r.code, v: x ? x.v : 1, smv: x ? x.smv : r.smv || r.std || 0, keep: keep(r) }; };
export const recOf = (it) => { const r = opOf(it.code) || { id: it.code, code: it.code, garment: "", ...it.keep }; return it.own ? { ...r, ...it.own } : r; };
/** What only this garment does differently: machine, attachment, needle or skill grade. The library record stays as it is. */
export const setIn = (style, code, own) => change(style, garmentOf(style).list.map((x) => (x.code === code ? { ...x, own: { ...x.own, ...own } } : x)));

// a first list to start from: the style's sewing operations and the usual work before and after the line
const USUAL = ["WH-0004", "WH-0008", "CT-0004", "CT-0001", "CT-0002", "CT-0003", "CT-0015", "WS-0001", "WS-0003", "WS-0006", "FN-0001", "FN-0010", "QC-0003", "QC-0004", "QC-0007", "PK-0005", "PK-0006", "PK-0003", "PK-0009"];
const seedOf = (style) => { const ops = ((style.versions || [])[(style.versions || []).length - 1] || { ops: [] }).ops, g = styleFor(style.garment), codes = new Set([...USUAL, ...ops.map((o) => o.code)]);
  return sorted(lib().filter((r) => codes.has(r.code) || (g && r.hand && r.garment === g && ["Cutting", "Embroidery", "Printing", "Finishing"].includes(deptId(r.dept)))).map((r) => itemOf(r)), ops.map((o) => o.code)); };
/** Groups by department, in the factory's order; inside a department the given order, then the order of the categories. */
const rank = (it) => { const i = DEPTS.indexOf(recOf(it).dept); return i < 0 ? 99 : i; };
const sorted = (list, order = []) => { const at = (it) => { const r = recOf(it), k = order.indexOf(it.code); return k >= 0 ? k : -100 + catsOf(r.dept).indexOf(r.cat); }; return list.map((it, i) => [it, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || at(a[0]) - at(b[0]) || a[1] - b[1]).map((x) => x[0]); };

const seeds = new Map();
export const garmentOf = (style) => { const g = ALL[style.fsn]; if (g) return g; if (!seeds.has(style.fsn)) seeds.set(style.fsn, { list: style.own ? [] : seedOf(style), ok: null, v: 0 }); return seeds.get(style.fsn); };
export const isOpen = (g) => !g.ok || !!g.edit;
const save = (style, g, back) => { const was = garmentOf(style); if (back !== false) (past[style.fsn] = past[style.fsn] || []).push(was.list); put({ ...ALL, [style.fsn]: g }); };
const change = (style, list) => save(style, { ...garmentOf(style), list });
export const canUndo = (fsn) => (past[fsn] || []).length > 0;
export const undo = (style) => { const l = (past[style.fsn] || []).pop(); if (l) save(style, { ...garmentOf(style), list: l }, false); };

/** Puts an operation in; `before` = the code it goes in front of. It always stays in its own department. */
export const addOp = (style, r, before) => { const { list } = garmentOf(style); if (list.some((x) => x.code === r.code)) return false; const it = itemOf(r), d = rank(it), mine = list.findIndex((x) => x.code === before), next = mine >= 0 && rank(list[mine]) === d ? mine : (() => { const j = list.findIndex((x) => rank(x) > d); return j < 0 ? list.length : j; })();
  change(style, [...list.slice(0, next), it, ...list.slice(next)]); return true; };
export const dropOp = (style, code) => change(style, garmentOf(style).list.filter((x) => x.code !== code));
export const moveOp = (style, code, before) => { if (code === before) return; const { list } = garmentOf(style), it = list.find((x) => x.code === code), rest = list.filter((x) => x.code !== code), to = rest.find((x) => x.code === before); if (!it) return;
  if (to && rank(to) !== rank(it)) return; const j = to ? rest.indexOf(to) : (() => { const k = rest.findIndex((x) => rank(x) > rank(it)); return k < 0 ? rest.length : k; })(); change(style, [...rest.slice(0, j), it, ...rest.slice(j)]); };
export const stepOp = (style, code, d) => { const { list } = garmentOf(style), i = list.findIndex((x) => x.code === code), j = i + d; if (i < 0 || !list[j] || rank(list[j]) !== rank(list[i])) return; const n = list.slice(); [n[i], n[j]] = [n[j], n[i]]; change(style, n); };
export const useVersionIn = (style, code, v) => { const g = garmentOf(style), was = g.list.find((x) => x.code === code); save(style, { ...g, list: g.list.map((x) => (x.code === code ? { ...itemOf(recOf(x), v), ...(x.own && { own: x.own }) } : x)) }, !!was && was.v !== v); }; // more changes to the same version are one step back
export const isMainIn = (it) => { const r = opOf(it.code); return !r || it.v === mainOf(r); };

const brief = (s) => { const { versions, ...m } = s; return m; }; // eslint-disable-line no-unused-vars
export const confirmGarment = (style, by) => { const g = garmentOf(style); past[style.fsn] = []; save(style, { ...g, ok: g.list, edit: false, v: (g.v || 0) + 1, by, date: new Date().toISOString().slice(0, 10), meta: brief(style) }, false); };
export const editGarment = (style) => { past[style.fsn] = []; save(style, { ...garmentOf(style), edit: true }, false); };
export const cancelEdit = (style) => { const g = garmentOf(style); past[style.fsn] = []; save(style, { ...g, list: g.ok, edit: false }, false); };

/** Styles made here; they join Product Development when their operations are confirmed. */
export const newStyle = (meta, from) => { const s = { ...meta, own: true }; put({ ...ALL, [meta.fsn]: { list: from ? garmentOf(from).list : [], ok: null, v: 0, own: true, meta: s } }); return s; };
export const ownStyles = (styles) => Object.values(ALL).filter((g) => g.own && g.meta && !styles.some((s) => s.fsn === g.meta.fsn)).map((g) => ({ versions: [], ...g.meta }));
/** The confirmed operations sewn or handled on the line, as the style records keep them. */
export const lineOpsOf = (list) => list.map((it) => ({ it, r: recOf(it) })).filter(({ r }) => deptId(r.dept) === "Sewing" || (/^(OP|TF-OP)-/.test(r.code) && !r.hand));
export const minutes = (list) => list.reduce((a, x) => a + (x.smv || 0), 0);
