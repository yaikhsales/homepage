/* "Still thinking…" under a PA / Big Brain typing indicator (Gamini 2026-12-21: a PA must never look stuck).
 * Silent for the first 8 s, then says the answer is on its way; after 40 s, that a short reply is coming. */
import React, { useEffect, useState } from "react";

const TXT = {
  en: ["Still thinking…", "The Yai Mac is busy — a short answer is on its way."],
  km: ["កំពុងគិតនៅឡើយ…", "ម៉ាស៊ីន Yai កំពុងរវល់ — ចម្លើយខ្លីនឹងមកដល់ឆាប់ៗ។"],
  zh: ["还在思考…", "Yai Mac 正忙 — 简短回答马上就到。"],
};
const uiLang = () => {
  try {
    const l = (localStorage.getItem("app-language") || "en").toLowerCase();
    return l.startsWith("k") ? "km" : l.startsWith("z") || l.startsWith("ch") ? "zh" : "en";
  } catch { return "en"; }
};

export default function StillThinking({ className = "", style }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  if (s < 8) return null;
  const t = TXT[uiLang()];
  return (
    <div className={`text-[11.5px] mt-1 opacity-80 ${className}`} style={style} aria-live="polite">
      {s < 40 ? t[0] : t[1]} <span className="tabular-nums">{s}s</span>
    </div>
  );
}
