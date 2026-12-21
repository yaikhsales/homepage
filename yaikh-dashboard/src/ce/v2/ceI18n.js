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

export const ceTranslate = (lang, text) => {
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
      root.querySelectorAll('[style*="Kantumruy"]').forEach((el) => {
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
