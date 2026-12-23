/* The time of a stored reading, on every screen (2026-12-23). When the M4 is slow our server answers a data request
 * (/api/m1/sim/view, /api/m1/pa/skills) at once with the last good reading of the day and says when it was read
 * (header x-yai-read-at), or with the saved sample (x-yai-host "snapshot"). The screens' own fetch calls stay as they
 * are: this file only looks at those headers. A small note then gives the time, and the PAs put it above their answer. */
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "./translate/TranslationContext";

const OLD_MS = 120e3;
const old = new Map(); // request → { at: when it was read (0 = saved sample), when: when it was handed out, screen }
const EVENT = "yai-old-reading";
if (typeof window !== "undefined" && window.fetch && !window.__yaiReadNote) {
  window.__yaiReadNote = true;
  const orig = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const r = await orig(input, init);
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (/\/(sim\/view|pa\/skills)$/.test(url)) {
      try {
        const body = String((init && init.body) || ""), host = r.headers.get("x-yai-host") || "", at = Number(r.headers.get("x-yai-read-at")) || 0;
        const key = `${url} ${body}`, had = old.has(key), stale = host === "snapshot" || (at > 0 && Date.now() - at > OLD_MS);
        // the CSR screens and Icom have their own line; chat questions and task feeds say it in the answer
        if (stale) old.set(key, { at: host === "snapshot" ? 0 : at, when: Date.now(), screen: /sim\/view$/.test(url) && !/"chat":true|"module":"(csr|icom)"/.test(body) });
        else if (r.ok) old.delete(key);
        if (old.size > 300) old.clear();
        if (stale || had) window.dispatchEvent(new Event(EVENT));
      } catch { /* a note is never worth a failed request */ }
    }
    return r;
  };
}
/** The oldest stored reading handed out since t0 (ms), or 0 when all were fresh. */
export const oldestReadSince = (t0) => { const xs = [...old.values()].filter((x) => x.when >= t0 && x.at); return xs.length ? Math.min(...xs.map((x) => x.at)) : 0; };

const T = {
  en: { at: "Figures read at {t}. A newer reading is on its way.", saved: "The live figures are not available now. This is a saved sample.", go: "Refresh" },
  km: { at: "តួលេខអាននៅម៉ោង {t}។ តួលេខថ្មីកំពុងមក។", saved: "តួលេខផ្ទាល់មិនទាន់មានទេឥឡូវនេះ។ នេះជាទិន្នន័យគំរូដែលបានរក្សាទុក។", go: "ផ្ទុកឡើងវិញ" },
  zh: { at: "数据读取于 {t}，新数据正在读取。", saved: "目前无法获取实时数据，这是已保存的示例。", go: "刷新" },
  vi: { at: "Số liệu đọc lúc {t}. Số mới đang được đọc.", saved: "Hiện chưa có số liệu trực tiếp. Đây là mẫu đã lưu.", go: "Tải lại" },
  tl: { at: "Binasa ang mga numero noong {t}. Paparating na ang bago.", saved: "Wala pang live na numero ngayon. Naka-save na sample ito.", go: "I-refresh" },
  ms: { at: "Angka dibaca pada {t}. Bacaan baharu sedang diambil.", saved: "Angka langsung tidak tersedia sekarang. Ini contoh yang disimpan.", go: "Muat semula" },
};
const clock = (at) => new Date(at + 7 * 3600e3).toISOString().slice(11, 16);
/** The note at the bottom of a screen that shows a stored reading. It goes when a fresh one arrives or the page changes. */
export default function SimReadNote() {
  const { pathname } = useLocation();
  const { language } = useTranslation();
  const [note, setNote] = useState(null);
  useEffect(() => {
    const t0 = Date.now(); setNote(null);
    const look = () => { const xs = [...old.values()].filter((x) => x.screen && x.when >= t0); setNote(xs.length ? { at: Math.min(...xs.map((x) => x.at)) } : null); };
    window.addEventListener(EVENT, look);
    return () => window.removeEventListener(EVENT, look);
  }, [pathname]);
  if (!note) return null;
  const L = T[{ kh: "km", ch: "zh" }[language] || language] || T.en;
  return (
    <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[92vw] flex items-center gap-3 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-[13px] text-amber-900 shadow-md print:hidden">
      <span>🕒 {note.at ? L.at.replace("{t}", clock(note.at)) : L.saved}</span>
      <button type="button" onClick={() => window.location.reload()} className="shrink-0 font-semibold underline">{L.go}</button>
    </div>
  );
}
