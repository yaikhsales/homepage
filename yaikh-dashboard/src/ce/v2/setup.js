// CE v2 · the lists an admin sets first: the departments (in the order the garment goes through them), the kinds of work inside
// each one and the garment styles (Gamini, 2026-12-30: "in the setting, there should be a place to add the department and add the
// category and styles in the admin level; preset these first"). They come filled from opData. The Operation Library, the
// Operation Master and their forms all read DEPTS, catsOf and STYLES from here, so a change shows everywhere.
// Kept in this browser only (training demo).
import { useEffect, useState } from "react";
import { SEED_DEPTS, SEED_CATS, SEED_CODES, SEED_STYLES } from "./opData";
import { CE_DICT } from "./ceDict";

const KEY = "yai-ce-library-setup-1";
const DICT0 = new Map(CE_DICT);
const word = (name) => { const v = DICT0.get(name.toLowerCase()) || []; return { km: v[0] || "", zh: v[1] || "" }; };
// `id` never changes: a preset keeps its first name as id, so the demo's own operations still find it after a new name
const item = (name, more) => ({ id: name, name, ...word(name), active: true, ...more });
export const seedSetup = () => ({ depts: SEED_DEPTS.map((d) => item(d, { code: SEED_CODES[d], look: d, cats: SEED_CATS[d].map((c) => item(c)) })), styles: SEED_STYLES.map((s) => item(s, { look: s })) });

const good = (v) => v && Array.isArray(v.depts) && v.depts.length > 0 && v.depts.every((d) => d && d.id && d.name && d.code && Array.isArray(d.cats)) && Array.isArray(v.styles) && v.styles.every((s) => s && s.id && s.name);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return good(v) ? v : null; } catch (e) { return null; } };
const save = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* storage closed: kept while the tab is open */ } };

let NOW = null;
export let DEPTS = [], STYLES = [], CODE_OF = {};
const subs = new Set(), said = new Set();
const deptBy = (name) => NOW.depts.find((d) => d.name === name);
const apply = (v) => {
  NOW = v; DEPTS = v.depts.filter((d) => d.active).map((d) => d.name); STYLES = v.styles.filter((s) => s.active).map((s) => s.name); CODE_OF = Object.fromEntries(v.depts.map((d) => [d.name, d.code]));
  // the names go into the screens' dictionary, so the flags translate them like every other word; a changed name wins
  said.forEach((k) => (DICT0.has(k) ? CE_DICT.set(k, DICT0.get(k)) : CE_DICT.delete(k))); said.clear();
  [...v.depts, ...v.depts.flatMap((d) => d.cats), ...v.styles].forEach((x) => { const k = x.name.toLowerCase(), w = word(x.name), old = DICT0.get(k) || []; if (x.km === w.km && x.zh === w.zh) return; CE_DICT.set(k, [x.km, x.zh, ...old.slice(2)]); said.add(k); });
};
apply(load() || seedSetup());

export const setup = () => NOW;
export const useSetup = () => { const [, s] = useState(0); useEffect(() => { const f = () => s((x) => x + 1); subs.add(f); return () => subs.delete(f); }, []); return NOW; };
/** Use opStore.changeSetup from a screen: it moves the operations along with a new name. */
export const putSetup = (v) => { apply(v || seedSetup()); save(v); subs.forEach((f) => f()); };

export const catsOf = (dept) => [...((deptBy(dept) || {}).cats || []).filter((c) => c.active).map((c) => c.name), "Other"];
export const deptId = (name) => (deptBy(name) || { id: name }).id;
export const deptNow = (id) => (NOW.depts.find((d) => d.id === id) || { name: id }).name;
/** The department a new operation starts in. */
export const firstDept = () => { const s = deptNow("Sewing"); return DEPTS.includes(s) ? s : DEPTS[0] || s; };
export const lookOf = (name) => (deptBy(name) || { look: name }).look;
export const shapeOf = (name) => (NOW.styles.find((s) => s.name === name) || { look: name }).look;
/** Is this operation shown? Not when its department, its category or its style is hidden. */
export const isShown = (r) => { const d = deptBy(r.dept), c = d && d.cats.find((x) => x.name === r.cat), s = r.garment && NOW.styles.find((x) => x.name === r.garment); return !(d && !d.active) && !(c && !c.active) && !(s && !s.active); };
/** A preset operation under today's names; null when its department or style was deleted. */
export const underNow = (r) => { const d = NOW.depts.find((x) => x.id === r.dept), s = r.garment ? NOW.styles.find((x) => x.id === r.garment) : null; if (!d || (r.garment && !s && SEED_STYLES.includes(r.garment))) return null; const c = d.cats.find((x) => x.id === r.cat); return { ...r, dept: d.name, cat: c ? c.name : "Other", garment: s ? s.name : r.garment }; };
