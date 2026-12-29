// CE v2 language: the top-bar flags (EN · ខ្មែរ · 中文 · VI · TL · MS) change every interface word on the CE
// screens. Same approach as the YQMS screens: after each render, walk the CE page's text (and placeholders /
// titles) and swap English for the chosen language from ceDict, remembering the English so the next flag
// change starts from it. Inputs, typed values and demo data are left alone. In Khmer the small Khmer helper
// line above a title is hidden, because the title itself is then Khmer.
import { useEffect, useRef } from "react";
import { useTranslation } from "../../translate/TranslationContext";
import { CE_DICT, CE_LANG_COL } from "./ceDict";

const KH = /[\u1780-\u17FF]/;
const KH_ONLY = /^[\u1780-\u17FF\u200B\s·.,:()0-9–\-/]+$/;
// symbols / numbers around a phrase that should not stop a match ("⚡ Auto balance", "12 machines placed", "Open →")
const LEAD = /^[\s\d.,:;%×+\-−–—·•●○★☆⚡✓✎⚙⚖⬆⬇↺▶▦⏱ƒ❚\u2190-\u2BFF\uFE0F\u{1F000}-\u{1FAFF}#@"“'‘]*/u;
const TRAIL = /[\s\d.,:;%×\-−–—·•→›…!?"”'’)]*$/u;

const base = (lang, text) => {
  if (!text || lang === "en" || !(lang in CE_LANG_COL)) return text;
  const col = CE_LANG_COL[lang];
  const pick = (k) => { const v = CE_DICT.get(k.toLowerCase()); return v && v[col] ? v[col] : null; };
  const t = text.trim();
  if (!t || !/[A-Za-z]{2}/.test(t) || KH.test(t)) return text;
  const lead0 = text.slice(0, text.indexOf(t)), trail0 = text.slice(text.indexOf(t) + t.length);
  const whole = pick(t);
  if (whole) return lead0 + whole + trail0;
  const eg = t.match(/^e\.g\.\s+(.*)$/);
  if (eg) return lead0 + ["ឧ.", "例如", "VD:", "hal.", "cth."][col] + " " + eg[1] + trail0;
  const lead = (t.match(LEAD) || [""])[0];
  const rest = t.slice(lead.length);
  const restHit = lead && pick(rest);
  if (restHit) return lead0 + lead + restHit + trail0;
  const trail = (rest.match(TRAIL) || [""])[0];
  const core = rest.slice(0, rest.length - trail.length);
  if (!core || core === t) return text;
  const v = pick(core);
  if (!v) return text;
  const caps = core === core.toUpperCase() && /[A-Z]/.test(core) && !KH.test(v) && !/[\u4e00-\u9fff]/.test(v);
  return lead0 + lead + (caps ? v.toUpperCase() : v) + trail + trail0;
};

// Fallback for text built from pieces ("Live AI · 20 fps · GPU", "trunk 5° · neck 18°", "Object AI: ON"):
// try each " · " / " — " part on its own, numbers as "#" templates ("standing #s"), "Label: value" and a
// trailing "(…)" note.
const NUM = /\d+(?:[.,]\d+)*/g;
const tmpl = (col, s) => {
  const nums = s.match(NUM);
  if (!nums) return null;
  const v = CE_DICT.get(s.replace(NUM, "#").toLowerCase());
  if (!v || !v[col]) return null;
  let i = 0;
  return v[col].replace(/#/g, () => (i < nums.length ? nums[i++] : "#"));
};
const seg = (lang, col, s) => {
  const r = base(lang, s);
  if (r !== s) return r;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const core = m[2];
  if (!core || !/[A-Za-z]{2}/.test(core)) return s;
  const tp = tmpl(col, core);
  if (tp) return m[1] + tp + m[3];
  const c = core.match(/^([^:]{2,40}):\s*(.+)$/);
  if (c) {
    const a = base(lang, c[1]);
    const b0 = base(lang, c[2]);
    const b = b0 !== c[2] ? b0 : tmpl(col, c[2]) || c[2];
    if (a !== c[1] || b !== c[2]) return m[1] + a + ": " + b + m[3];
  }
  const p = core.match(/^(.*?)\s*(\([^()]*\))$/);
  if (p && p[1]) {
    const a = base(lang, p[1]);
    const a2 = a !== p[1] ? a : tmpl(col, p[1]);
    if (a2 && a2 !== p[1]) return m[1] + a2 + " " + p[2] + m[3];
  }
  return s;
};
export const ceTranslate = (lang, text) => {
  const out = base(lang, text);
  if (out !== text || !text || lang === "en" || !(lang in CE_LANG_COL)) return out;
  if (KH.test(text) || /[\u4e00-\u9fff]/.test(text)) return text;
  const col = CE_LANG_COL[lang];
  const parts = text.split(/(\s+[·—–|]\s+|^[·—–]\s+)/);
  if (parts.length === 1) return seg(lang, col, text);
  return parts.map((x, i) => (i % 2 ? x : seg(lang, col, x))).join("");
};

// call once per CE page with the ref of its root element
export const useCeI18n = (rootRef) => {
  const { language } = useTranslation();
  const orig = useRef(new WeakMap());
  const origAttr = useRef(new WeakMap());
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let frame = 0;
    const run = () => {
      frame = 0;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const tag = node.parentElement && node.parentElement.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") continue;
        if (node.parentElement.closest("[data-no-i18n]")) continue;
        const prev = orig.current.get(node);
        const cur = node.nodeValue || "";
        const src = prev && cur === prev.last ? prev.src : cur;
        if (tag === "OPTION" && !node.parentElement.hasAttribute("value")) node.parentElement.setAttribute("value", src.trim());
        const out = ceTranslate(language, src);
        orig.current.set(node, { src, last: out });
        if (out !== cur) node.nodeValue = out;
      }
      root.querySelectorAll("[placeholder], [title], [aria-label]").forEach((el) => {
        if (el.closest("[data-no-i18n]")) return;
        const e = origAttr.current.get(el) || {};
        ["placeholder", "title", "aria-label"].forEach((a) => {
          const cur = el.getAttribute(a);
          if (cur === null) return;
          const src = e[a] && cur === e[a].last ? e[a].src : cur;
          const out = ceTranslate(language, src);
          e[a] = { src, last: out };
          if (out !== cur) el.setAttribute(a, out);
        });
        origAttr.current.set(el, e);
      });
      // Khmer helper lines (Khmer-font text above an English title): hidden when the page itself is Khmer
      root.querySelectorAll('[style*="Battambang"]').forEach((el) => {
        const tx = (el.textContent || "").trim(); const only = el.children.length === 0 && (KH_ONLY.test(tx) || (KH.test(tx) && !/[a-z]{2}/.test(tx)));
        if (language === "km" && only) { if (el.style.display !== "none") { el.dataset.ceKmHidden = "1"; el.style.display = "none"; } }
        else if (el.dataset.ceKmHidden) { el.style.display = ""; delete el.dataset.ceKmHidden; }
      });
      document.documentElement.lang = language;
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(run); };
    const mo = new MutationObserver(schedule);
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
    schedule();
    return () => { mo.disconnect(); if (frame) window.cancelAnimationFrame(frame); };
  }, [rootRef, language]);
  return language;
};
