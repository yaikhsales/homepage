"use client";

/* Photos of a finished session, one after another. Upright photos are shown whole on a blurred copy of themselves. */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "@/app/i18n";

export default function PhotoSlideshow({ photos, label }: { photos: string[]; label: string }) {
  const { t } = useLang();
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  const many = photos.length > 1;
  useEffect(() => {
    if (!many || hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAt((i) => (i + 1) % photos.length), 4500);
    return () => clearTimeout(id);
  }, [at, hold, many, photos.length]);
  const go = (step: number) => setAt((i) => (i + step + photos.length) % photos.length);
  const arrow = "absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-yai-navy/70 text-white transition hover:bg-yai-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div role="group" aria-roledescription="slideshow" aria-label={label} className="relative aspect-[4/3] overflow-hidden bg-yai-navy"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      {photos.map((src, i) => {
        // Only the photo on show, its neighbours and nothing else are loaded.
        const near = i === at || i === (at + 1) % photos.length || i === (at - 1 + photos.length) % photos.length;
        return near && (
          <div key={src} aria-hidden={i !== at} className={`absolute inset-0 transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${label} ${i + 1}/${photos.length}`} className="absolute inset-0 h-full w-full object-contain" />
          </div>
        );
      })}
      {many && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={t("ev.prev")} className={`${arrow} left-3`}><ChevronLeft size={24} aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label={t("ev.next")} className={`${arrow} right-3`}><ChevronRight size={24} aria-hidden /></button>
          <span className="absolute bottom-3 right-3 rounded-full bg-yai-navy/80 px-3 py-1 text-[13px] font-bold tabular-nums text-white">{at + 1} / {photos.length}</span>
        </>
      )}
    </div>
  );
}
